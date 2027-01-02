/**
 * The single "extract_text" entry point.
 *
 * One prompt builder + one document-type table + one plain-text parser serve
 * every document type. Chunks reuse the already parsed document; results are
 * merged by deterministic code and never by another model call.
 */

import { ApiError, cleanText, isPlainObject, shortError } from './util.js';
import { callModel, resolveModel } from './model.js';
import {
  CHUNK_CONCURRENCY,
  DEFAULT_CHUNK_CHARS,
  EXTRACT_DISCLAIMER,
  assertDocument,
  buildChunks,
  mapLimit,
} from './extract.js';
import { resolveDocType } from './extract-doctypes.js';
import { buildExtractTextMergePrompt, buildExtractTextPrompt } from './extract-text-prompts.js';

export const EXTRACT_TEXT_VERSION = '1.0.0';
export const MAX_TEXT_ATTEMPTS = 2;
export const EXTRACT_TEXT_MAX_TOKENS = 4096;
export const MAX_MERGE_INPUT_CHARS = 60000;

const TRUNCATION_NOTE = /^(?:注[：:]\s*)?[（(\[]?\s*(?:输入|文本|内容)?(?:可能)?(?:不完整|被截断|截断)\s*[）)\]]?[。.]?$/;

function mustNotRetryProxyFailure(error) {
  return ['PROXY_KEY_MISSING', 'PROXY_KEY_INVALID', 'PROXY_BUDGET', 'PROXY_CHANNEL_CLOSED'].includes(error?.code);
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function fieldLabelPattern(label) {
  // Models commonly put spaces around "/" in labels such as "数据 / 样本".
  return String(label).split('/').map(escapeRegExp).join('\\s*/\\s*');
}

function fieldMatchers(entry) {
  const prefix = '(?:(?:#{1,6}\\s+)|(?:[-*+•]\\s+)|(?:\\d{1,2}[.、)]\\s*))?';
  return entry.fields
    .map((field, index) => {
      const label = fieldLabelPattern(field.label);
      const core = `(?:\\*\\*|__)?(?:【\\s*)?${label}(?:\\s*】)?(?:\\*\\*|__)?(?:\\s*[（(][^）)]{0,60}[）)])?`;
      return {
        index,
        inline: new RegExp(`^\\s*${prefix}${core}\\s*[:：]\\s*(.*)$`),
        heading: new RegExp(`^\\s*${prefix}${core}\\s*$`),
      };
    })
    .sort((a, b) => b.inline.source.length - a.inline.source.length);
}

function stripOuterFence(value) {
  let text = String(value ?? '').replace(/\r\n?/g, '\n').trim();
  if (!text) return '';
  const fenced = /^```[^\n]*\n([\s\S]*?)\n```$/.exec(text);
  if (fenced) text = fenced[1].trim();
  text = text.replace(/^```[^\n]*\n?/, '').replace(/\n?```$/, '').trim();
  return text;
}

function assertPlainTextNotJson(text) {
  if (!/^[\[{]/.test(text)) return;
  try {
    JSON.parse(text);
  } catch {
    return;
  }
  throw new Error('模型返回了 JSON，但该入口要求轻结构纯文本。');
}

function lineLooksMissing(line) {
  const token = String(line)
    .replace(/^\s*(?:[-*+•]\s+)?/, '')
    .replace(/[*_`【】]/g, '')
    .replace(/[。.\s]+$/g, '')
    .trim();
  if (token === '未找到') return true;
  // Models often add a short reason in brackets, e.g. "未找到（摘要未提供数据）".
  // Treat that as missing only when nothing but the absence wording and its
  // notes remain. A semicolon or a full stop followed by substantive content
  // ("未找到明确理论；核心概念包括…") still counts as a partially found field.
  return /^(?:未找到|未明确|未见)(?:明确[^；;。\n]*)?(?:\s*(?:\[[^\]\n]{1,12}\]|[（(][^）)\n]{0,200}[）)]))*[。.]?$/.test(token);
}

function normalizeFieldContent(raw) {
  const lines = String(raw ?? '').replace(/\r\n?/g, '\n').split('\n');
  const nonEmpty = lines.filter((line) => line.trim());
  const indent = nonEmpty.length
    ? Math.min(...nonEmpty.map((line) => (line.match(/^\s*/) || [''])[0].length))
    : 0;
  return lines.map((line) => line.slice(Math.min(indent, line.length))).join('\n').trim();
}

export function isMissingExtractText(content) {
  const lines = String(content ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.length === 0 || lines.every(lineLooksMissing);
}

function truncationNote(line) {
  return TRUNCATION_NOTE.test(String(line).replace(/^[\s\-*+•]+/, '').trim());
}

/**
 * Parse one model answer into the fields declared by the selected type.
 * Common Markdown decoration is accepted, but the final shape is always the
 * same ordered label list. An answer without any label (or a JSON answer) is
 * rejected so the caller can use its one retry.
 */
export function parseExtractTextSections(raw, entry) {
  const plain = stripOuterFence(raw);
  if (!plain) throw new Error('模型返回了空文本。');
  assertPlainTextNotJson(plain);
  const matchers = fieldMatchers(entry);
  const buckets = new Map();
  const notes = [];
  let current = null;
  let matched = false;
  const append = (index, line) => {
    if (!buckets.has(index)) buckets.set(index, []);
    buckets.get(index).push(line);
  };

  for (const line of plain.split('\n')) {
    let found = null;
    for (const matcher of matchers) {
      const inline = matcher.inline.exec(line);
      if (inline) {
        found = { index: matcher.index, content: inline[1] || '' };
        break;
      }
      if (matcher.heading.test(line)) {
        found = { index: matcher.index, content: '' };
        break;
      }
    }
    if (found) {
      matched = true;
      current = found.index;
      append(current, found.content);
      continue;
    }
    if (truncationNote(line)) {
      notes.push('输入可能不完整');
      continue;
    }
    // Text before the first label is preamble, not part of the requested
    // template. Content after a label belongs to that field, including
    // nested bullets under "按用户提取目标分项抽取".
    if (current != null) append(current, line);
  }

  if (!matched) throw new Error('模型输出没有按字段模板列出任何字段。');
  const sections = entry.fields.map((field, index) => {
    const content = normalizeFieldContent((buckets.get(index) || []).join('\n'));
    const diagnosticField = /待确认|^未找到\//.test(field.label);
    const bareMissing = /^(?:未找到|未明确|未见)(?:\s*\[待确认\])?[。.]?$/.test(content.trim());
    // A "待确认/未找到/待确认" field is a place to report gaps. Keep its short
    // explanation ("未找到（摘要未给出数据）") instead of collapsing it to a
    // bare 未找到; substantive fields still become not_found.
    if (isMissingExtractText(content) && !(diagnosticField && content.trim() && !bareMissing)) {
      return { field: field.label, label: field.label, status: 'not_found', content: '未找到' };
    }
    return { field: field.label, label: field.label, status: 'found', content };
  });
  return { sections, notes: Array.from(new Set(notes)) };
}

function mergeKey(content) {
  return String(content)
    .replace(/^[\s\-*+•]+/gm, '')
    .replace(/\s+/g, '')
    .replace(/[。.；;]+$/g, '');
}

/** Merge parsed chunk answers in model/output order, without another call. */
export function mergeExtractTextChunks(chunkResults, entry) {
  const notes = new Set();
  for (const result of chunkResults) {
    for (const note of Array.isArray(result?.notes) ? result.notes : []) notes.add(note);
  }
  const sections = entry.fields.map((field) => {
    const seenBlocks = new Set();
    const seenLines = new Set();
    const lines = [];
    for (const result of chunkResults) {
      const matches = (Array.isArray(result?.sections) ? result.sections : [])
        .filter((section) => (section.field || section.label) === field.label);
      for (const section of matches) {
        if (section.status === 'not_found' || isMissingExtractText(section.content)) continue;
        const content = String(section.content || '').trim();
        const blockKey = mergeKey(content);
        if (!blockKey || seenBlocks.has(blockKey)) continue;
        seenBlocks.add(blockKey);
        for (const rawLine of content.split('\n')) {
          const line = rawLine.trim();
          if (!line) continue;
          const key = mergeKey(line);
          if (!key || seenLines.has(key)) continue;
          seenLines.add(key);
          lines.push(line);
        }
      }
    }
    if (lines.length === 0) {
      return { field: field.label, label: field.label, status: 'not_found', content: '未找到' };
    }
    return { field: field.label, label: field.label, status: 'found', content: lines.join('\n') };
  });
  return { sections, notes: Array.from(notes) };
}

/** Render the lightweight, copy/PDF-friendly plain-text shape. */
export function renderExtractText(sections, notes = []) {
  const lines = sections.map((section) => {
    if (section.status === 'not_found') return `- ${section.label}：未找到`;
    const body = String(section.content || '').trim();
    if (!body) return `- ${section.label}：未找到`;
    const bodyLines = body.split('\n');
    if (/^\s*(?:[-*+•]|\d{1,2}[.、)])\s+/.test(bodyLines[0])) {
      return `- ${section.label}：\n${bodyLines.map((line) => `  ${line}`).join('\n')}`;
    }
    return `- ${section.label}：${bodyLines.map((line, index) => (index === 0 ? line : `  ${line}`)).join('\n')}`;
  });
  for (const note of Array.from(new Set(notes))) {
    if (!note) continue;
    // Do not print the same warning twice when a model already put it inside
    // the 待确认 field; the standalone note is only needed when no field says it.
    if (sections.some((section) => String(section.content || '').includes(note))) continue;
    if (!lines.includes(note)) lines.push(note);
  }
  return lines.join('\n');
}

function chunkText(chunk) {
  const parts = [];
  let lastPage = null;
  if (chunk.section) parts.push(`【章节：${chunk.section}】`);
  for (const block of chunk.blocks) {
    if (block.page != null && block.page !== lastPage) {
      parts.push(`【第 ${block.page} 页】`);
      lastPage = block.page;
    }
    if (block.type === 'heading') {
      parts.push(`${'#'.repeat(Math.max(1, Math.min(6, Number(block.level) || 1)))} ${block.text || ''}`);
    } else if (block.type === 'table') {
      parts.push((Array.isArray(block.rows) ? block.rows : []).map((row) => row.join(' | ')).join('\n'));
    } else if (String(block.text || '').trim()) {
      parts.push(String(block.text).trim());
    }
  }
  return parts.join('\n').trim();
}

function documentSummary(document) {
  return {
    id: document.id || '',
    name: document.name || '未命名文档',
    kind: document.kind || '',
    source_mode: document.source_mode || '',
    page_count: Number(document.page_count) || 1,
    stats: isPlainObject(document.stats) ? document.stats : {},
    confirmed_at: document.confirmed_at || null,
  };
}

function buildMergeRepairPrompt(basePrompt, previousOutput, reason) {
  const excerpt = String(previousOutput || '').trim().slice(0, 1200);
  return {
    ...basePrompt,
    user: `${basePrompt.user}

【上一次合并输出不合格，请重新输出】
上一次的问题：${reason}
${excerpt ? `上一次输出摘录（只用于说明格式问题，不要照抄）：\n<<<\n${excerpt}\n>>>\n` : ''}请严格按字段模板顺序输出纯文本，每个字段以“- 字段名：”开头；不要解释、不要代码块、不要客套话。原有内容已有值的字段不得改成“未找到”，每个字段尽量精简并合并重复内容。`,
  };
}

function resolveTextRequest(payload) {
  const entry = resolveDocType(payload.docType);
  let target = cleanText(payload.target ?? entry.defaultTarget, 500);
  if (!target && entry.code !== 'G') target = entry.defaultTarget;
  if (!target) throw new ApiError('TARGET_REQUIRED', '“通用文本/自定义”需要先填写提取目标，例如“提取访谈对象、主题和关键观点”。', 400);
  return { entry, target };
}

async function runChunk(ctx, route, entry, target, chunk) {
  const startedAt = Date.now();
  const prompt = buildExtractTextPrompt({
    docType: entry.label,
    target,
    fieldSchema: entry.fieldSchema,
    text: chunkText(chunk),
  });
  let calls = 0;
  let lastError = '';
  for (let attempt = 0; attempt < MAX_TEXT_ATTEMPTS; attempt += 1) {
    calls += 1;
    try {
      const call = await callModel(ctx, route, prompt);
      const parsed = parseExtractTextSections(call.text, entry);
      return {
        chunkId: chunk.id,
        chunkIndex: chunk.index,
        sections: parsed.sections,
        notes: parsed.notes,
        calls,
        durationMs: Date.now() - startedAt,
      };
    } catch (error) {
      if (mustNotRetryProxyFailure(error)) throw error;
      lastError = shortError(error, 300);
    }
  }
  throw new ApiError(
    'EXTRACT_TEXT_FAILED',
    `第 ${chunk.index} 块（${chunk.id}）连续两次未能生成有效的字段文本，未生成结果。请稍后重试或缩短文档。`,
    422,
    { chunk_id: chunk.id, chunk_index: chunk.index, attempts: calls, reason: lastError },
  );
}

async function runMergeStage(ctx, route, entry, target, pieceText) {
  const startedAt = Date.now();
  const basePrompt = buildExtractTextMergePrompt({
    docType: entry.label,
    target,
    fieldSchema: entry.fieldSchema,
    text: pieceText,
  });
  let expectedFoundLabels = [];
  try {
    expectedFoundLabels = parseExtractTextSections(pieceText, entry).sections
      .filter((section) => section.status === 'found')
      .map((section) => section.label);
  } catch { /* manual text may not follow the template */ }
  let calls = 0;
  let lastError = '';
  let lastOutput = '';
  for (let attempt = 0; attempt < MAX_TEXT_ATTEMPTS; attempt += 1) {
    calls += 1;
    const prompt = attempt === 0
      ? basePrompt
      : buildMergeRepairPrompt(basePrompt, lastOutput, lastError);
    try {
      const call = await callModel(ctx, route, prompt);
      lastOutput = call.text;
      const parsed = parseExtractTextSections(call.text, entry);
      const cleaned = mergeExtractTextChunks([{ sections: parsed.sections, notes: parsed.notes }], entry);
      if (!cleaned.sections.some((section) => section.status === 'found')) {
        throw new Error('最终合并整理没有保留任何已提取内容。');
      }
      const lost = expectedFoundLabels.filter((label) => {
        const section = cleaned.sections.find((item) => item.label === label);
        return !section || section.status !== 'found';
      });
      if (lost.length > 0) {
        throw new Error(`最终合并整理把原本有内容的字段写成了未找到：${lost.join('、')}。`);
      }
      return { ok: true, sections: cleaned.sections, notes: cleaned.notes, calls, durationMs: Date.now() - startedAt };
    } catch (error) {
      if (mustNotRetryProxyFailure(error)) throw error;
      lastError = shortError(error, 300);
    }
  }
  return { ok: false, calls, durationMs: Date.now() - startedAt, error: lastError };
}

/**
 * Run the unified plain-text extraction.
 *
 * body: { document, docType, target, provider, model, chunkChars? }
 */
export async function runExtractText(ctx, body) {
  const payload = isPlainObject(body) ? body : {};
  const document = assertDocument(payload.document);
  if (!document.confirmed_at) throw new ApiError('CONTRACT_NOT_CONFIRMED', '请先预览并确认解析文本，再开始提取。', 400);
  const { entry, target } = resolveTextRequest(payload);

  // Pack consecutive sections up to the character budget. A PDF with many
  // short headings must not trigger one model call per heading.
  const chunks = buildChunks(document, Number(payload.chunkChars) || DEFAULT_CHUNK_CHARS, { respectSections: false });
  const route = await resolveModel(ctx, payload);
  const startedAt = Date.now();
  const chunkResults = await mapLimit(chunks, CHUNK_CONCURRENCY, (chunk) => runChunk(ctx, route, entry, target, chunk));
  const merged = mergeExtractTextChunks(chunkResults, entry);
  const chunkCalls = chunkResults.reduce((sum, result) => sum + result.calls, 0);
  let sections = merged.sections;
  let notes = [...merged.notes];
  const mergeStage = { attempted: false, applied: false, skipped: '', calls: 0, error: '' };
  let mergeInputChars = 0;
  const chunksWithContent = chunkResults.filter((result) => result.sections.some((section) => section.status === 'found')).length;
  if (chunks.length > 1 && chunksWithContent > 1 && sections.some((section) => section.status === 'found')) {
    const pieceText = renderExtractText(sections, notes);
    mergeInputChars = pieceText.length;
    if (pieceText.length > MAX_MERGE_INPUT_CHARS) {
      mergeStage.skipped = 'MERGE_INPUT_TOO_LONG';
      notes.push('分块结果较长，未执行最终合并整理；以下保留分块合并结果。');
    } else {
      mergeStage.attempted = true;
      const consolidated = await runMergeStage(ctx, route, entry, target, pieceText);
      mergeStage.calls = consolidated.calls;
      if (consolidated.ok) {
        mergeStage.applied = true;
        sections = consolidated.sections;
        notes = Array.from(new Set([...notes, ...consolidated.notes]));
      } else {
        mergeStage.error = consolidated.error;
        notes.push('最终合并整理失败，已保留分块合并结果。');
      }
    }
  } else if (chunks.length > 1) {
    mergeStage.skipped = 'ONLY_ONE_CONTENT_CHUNK';
  }
  const calls = chunkCalls + mergeStage.calls;
  const meta = {
    provider: route.provider,
    model: route.model,
    durationMs: Date.now() - startedAt,
    calls,
    chunkCalls,
    mergeCalls: mergeStage.calls,
    retries: Math.max(0, chunkCalls - chunks.length) + (mergeStage.attempted ? Math.max(0, mergeStage.calls - 1) : 0),
    chunks: chunks.length,
    merge: {
      attempted: mergeStage.attempted,
      applied: mergeStage.applied,
      skipped: mergeStage.skipped,
      calls: mergeStage.calls,
      ...(mergeStage.error ? { error: mergeStage.error } : {}),
    },
    mergeInputChars,
    maxMergeInputChars: MAX_MERGE_INPUT_CHARS,
    maxTokens: EXTRACT_TEXT_MAX_TOKENS,
    maxAttemptsPerChunk: MAX_TEXT_ATTEMPTS,
    generatedAt: new Date().toISOString(),
    engineVersion: EXTRACT_TEXT_VERSION,
  };
  const result = {
    docType: entry.code,
    docTypeLabel: entry.label,
    target,
    fieldSchema: entry.fieldSchema,
    sections,
    text: renderExtractText(sections, notes),
    notes,
    disclaimer: EXTRACT_DISCLAIMER,
    document: documentSummary(document),
    meta,
  };
  return {
    ok: true,
    logic: 'extract_text',
    result,
    meta,
    chunks: chunks.map((chunk) => ({
      chunk_id: chunk.id,
      section: chunk.section,
      blocks: chunk.block_ids,
      characters: chunk.chars,
    })),
  };
}

/**
 * Consolidate an already extracted text result without re-reading the source
 * document. This is used by the result page to clean results produced by the
 * older per-chunk concatenation.
 *
 * body: { text, docType, target, provider, model }
 */
export async function runConsolidateExtractText(ctx, body) {
  const payload = isPlainObject(body) ? body : {};
  const rawText = typeof payload.text === 'string' ? payload.text.replace(/\r\n?/g, '\n').trim() : '';
  if (!rawText) throw new ApiError('EXTRACT_TEXT_REQUIRED', '没有可合并整理的提取文本。', 400);
  if (rawText.length > MAX_MERGE_INPUT_CHARS) {
    throw new ApiError('EXTRACT_TEXT_TOO_LONG', `当前文本超过 ${MAX_MERGE_INPUT_CHARS} 字，无法继续合并整理；请先缩短或重新提取。`, 413);
  }
  const { entry, target } = resolveTextRequest(payload);
  const route = await resolveModel(ctx, payload);
  const startedAt = Date.now();
  const consolidated = await runMergeStage(ctx, route, entry, target, rawText);
  if (!consolidated.ok) {
    throw new ApiError('EXTRACT_TEXT_MERGE_FAILED', '最终合并整理连续两次失败，原文本未被替换。可以稍后重试。', 422, {
      attempts: consolidated.calls,
      reason: consolidated.error,
    });
  }
  const meta = {
    provider: route.provider,
    model: route.model,
    durationMs: Date.now() - startedAt,
    calls: consolidated.calls,
    retries: Math.max(0, consolidated.calls - 1),
    chunks: 0,
    chunkCalls: 0,
    mergeCalls: consolidated.calls,
    merge: { attempted: true, applied: true, skipped: '', calls: consolidated.calls },
    mergeOnly: true,
    inputChars: rawText.length,
    maxTokens: EXTRACT_TEXT_MAX_TOKENS,
    maxAttemptsPerChunk: MAX_TEXT_ATTEMPTS,
    maxMergeInputChars: MAX_MERGE_INPUT_CHARS,
    generatedAt: new Date().toISOString(),
    engineVersion: EXTRACT_TEXT_VERSION,
  };
  const result = {
    docType: entry.code,
    docTypeLabel: entry.label,
    target,
    fieldSchema: entry.fieldSchema,
    sections: consolidated.sections,
    text: renderExtractText(consolidated.sections, consolidated.notes),
    notes: consolidated.notes,
    disclaimer: EXTRACT_DISCLAIMER,
    meta,
  };
  return { ok: true, logic: 'extract_text', result, meta };
}
