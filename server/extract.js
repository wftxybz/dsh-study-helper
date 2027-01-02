/**
 * Independent "Text Information Extraction" module.
 *
 * Pipeline: confirmed block document -> section/paragraph chunks -> one
 * structured call per chunk -> quote verification -> cross-chunk merge ->
 * typed review -> human confirmation -> export.
 */

import { ApiError, isPlainObject, safeFileName, shortError } from './util.js';
import { callModel, resolveModel } from './model.js';
import { buildRepairPrompt } from './prompts.js';
import { MAX_DOCUMENT_CHARS } from './document-parse.js';
import { normalizeExtractContract, validateExtractContract } from './extract-contract.js';
import { mergeNormalizedRecords, mergeSelectedRecords, parseExtractedRecords, reviewRecords, summarizeNotMentioned } from './extract-evidence.js';
import { buildExtractPrompt } from './extract-prompts.js';

export const EXTRACT_VERSION = '1.0.0';
export const EXTRACT_DISCLAIMER = 'AI 提取，需人工核对';
export const DEFAULT_CHUNK_CHARS = 5000;
export const MAX_CHUNKS = 80;
export const CHUNK_CONCURRENCY = 3;
export const MAX_RECORDS = 80;

export function assertDocument(document) {
  if (!isPlainObject(document) || !Array.isArray(document.blocks) || document.blocks.length === 0) {
    throw new ApiError('INVALID_DOCUMENT', '文档结构无效或尚未解析，请先上传并确认解析文本。', 400);
  }
  if (document.blocks.length > 8000) throw new ApiError('DOCUMENT_TOO_LARGE', '文档块过多，请拆分后再提取。', 413);
  const chars = Number(document.stats?.characters) || document.blocks.reduce((sum, block) => sum + String(block.text || '').length, 0);
  if (chars > MAX_DOCUMENT_CHARS) throw new ApiError('DOCUMENT_TOO_LONG', `文档超过 ${MAX_DOCUMENT_CHARS} 字，请拆分后再提取。`, 413);
  return document;
}

function blockTextLength(block) {
  if (block.type === 'table') return (block.rows || []).reduce((sum, row) => sum + row.join(' | ').length, 0);
  return String(block.text || '').length;
}

function splitLongParagraph(block, maxChars) {
  const text = String(block.text || '');
  if (text.length <= maxChars) return [block];
  const sentences = text.match(/[^。！？.!?\n]+[。！？.!?）)】”"']*|[。！？.!?\n]+/g) || [text];
  const pieces = [];
  let current = '';
  for (const sentence of sentences) {
    if (current && current.length + sentence.length > maxChars) {
      pieces.push(current);
      current = '';
    }
    if (sentence.length > maxChars) {
      for (let offset = 0; offset < sentence.length; offset += maxChars) pieces.push(sentence.slice(offset, offset + maxChars));
    } else {
      current += sentence;
    }
  }
  if (current.trim()) pieces.push(current);
  return pieces.filter((piece) => piece.trim()).map((piece) => ({ ...block, text: piece.trim() }));
}

function splitLongTable(block, maxChars) {
  const rows = Array.isArray(block.rows) ? block.rows : [];
  const header = rows[0] || [];
  const bodyRows = rows.slice(1);
  const headerSize = JSON.stringify(header).length;
  if (headerSize + bodyRows.reduce((sum, row) => sum + JSON.stringify(row).length, 0) <= maxChars) return [block];
  const pieces = [];
  let batch = [header];
  let size = headerSize;
  for (const row of bodyRows) {
    const rowSize = JSON.stringify(row).length;
    if (batch.length > 1 && size + rowSize > maxChars) {
      pieces.push({ ...block, rows: batch });
      batch = [header];
      size = headerSize;
    }
    batch.push(row);
    size += rowSize;
  }
  if (batch.length > 1) pieces.push({ ...block, rows: batch });
  return pieces.length ? pieces : [block];
}

/**
 * Split by consecutive section/paragraph blocks up to maxChars. A block is
 * never duplicated except that long paragraphs and wide tables are cut at
 * sentence/row boundaries while keeping their original block id.
 */
export function buildChunks(document, maxChars = DEFAULT_CHUNK_CHARS, options = {}) {
  const limit = Math.max(500, Number(maxChars) || DEFAULT_CHUNK_CHARS);
  // Structured extraction keeps a chunk inside one section by default.
  // extract_text opts out: a section-heavy paper can otherwise turn a few
  // thousand characters into dozens of tiny model calls.
  const respectSections = options?.respectSections !== false;
  const blocks = Array.isArray(document?.blocks) ? document.blocks : [];
  const chunks = [];
  let current = null;
  const flush = () => {
    if (!current || current.blocks.length === 0) return;
    current.chars = current.blocks.reduce((sum, block) => sum + blockTextLength(block), 0);
    current.block_ids = Array.from(new Set(current.blocks.map((block) => block.id)));
    current.pages = Array.from(new Set(current.blocks.map((block) => block.page).filter((page) => page != null)));
    chunks.push(current);
    current = null;
  };
  const append = (block, section) => {
    if (!current) {
      current = {
        id: `c${chunks.length + 1}`,
        index: chunks.length + 1,
        section: section || '',
        page_start: block.page ?? null,
        page_end: block.page ?? null,
        block_ids: [],
        pages: [],
        blocks: [],
        chars: 0,
      };
    }
    current.blocks.push(block);
    if (block.page != null) {
      current.page_start = current.page_start == null ? block.page : Math.min(current.page_start, block.page);
      current.page_end = current.page_end == null ? block.page : Math.max(current.page_end, block.page);
    }
  };
  for (const raw of blocks) {
    const section = raw.section || '';
    let pieces;
    if (raw.type === 'table') pieces = splitLongTable(raw, limit);
    else if (raw.type === 'paragraph') pieces = splitLongParagraph(raw, limit);
    else pieces = [raw];
    for (const block of pieces) {
      const blockSize = blockTextLength(block);
      if (current && ((respectSections && current.section !== section) || (current.blocks.length > 0 && current.chars + blockSize > limit))) flush();
      append(block, section);
      current.chars = current.blocks.reduce((sum, item) => sum + blockTextLength(item), 0);
      if (current.chars >= limit) flush();
    }
  }
  flush();
  if (chunks.length === 0) throw new ApiError('DOCUMENT_EMPTY', '解析文本没有可提取的正文块。', 422);
  if (chunks.length > MAX_CHUNKS) throw new ApiError('TOO_MANY_CHUNKS', `文档需要拆成 ${chunks.length} 个块，超过 ${MAX_CHUNKS} 块上限；请先精简或拆分文档。`, 413);
  return chunks;
}

async function runChunk(ctx, route, document, contract, chunk, chunkContract) {
  const startedAt = Date.now();
  let calls = 0;
  let repairs = 0;
  let lastErrors = [];
  let lastRaw = '';
  let best = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const original = buildExtractPrompt({ chunk_id: chunk.id, blocks: chunk.blocks, contract });
    const prompt = attempt === 0
      ? original
      : buildRepairPrompt(original, lastRaw, lastErrors.length ? lastErrors : ['输出不是合法 JSON 对象。']);
    const call = await callModel(ctx, route, prompt);
    calls += 1;
    lastRaw = call.text;
    const parsed = parseExtractedRecords(call.text);
    if (!parsed.ok) {
      lastErrors = [parsed.error || '输出不符合提取结构。'];
      continue;
    }
    if (parsed.records.length > MAX_RECORDS) {
      lastErrors = [`records 超过 ${MAX_RECORDS} 条，请合并为更少的记录。`];
      continue;
    }
    const reviewed = reviewRecords(parsed.records, chunkContract, document);
    const errors = reviewed.issues.filter((item) => item.severity === 'error').map((item) => item.message);
    best = reviewed;
    if (errors.length === 0) {
      return { records: reviewed.records, issues: reviewed.issues, calls, repairs, durationMs: Date.now() - startedAt };
    }
    lastErrors = errors.slice(0, 12);
    if (attempt === 0) repairs += 0;
  }
  if (best) {
    return { records: best.records, issues: best.issues, calls, repairs: Math.max(0, calls - 1), durationMs: Date.now() - startedAt };
  }
  throw new ApiError('EXTRACT_CHUNK_INVALID', `第 ${chunk.index} 块（${chunk.id}）模型连续返回无效结构，未生成完整结果。可以重试或调整字段契约。`, 422, {
    chunk_id: chunk.id,
    validationErrors: lastErrors.slice(0, 12),
  });
}

export async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const index = cursor;
      cursor += 1;
      if (index >= items.length) return;
      results[index] = await worker(items[index], index);
    }
  });
  await Promise.all(runners);
  return results;
}

function documentSummary(document) {
  return {
    id: document.id || '',
    name: document.name || '未命名文档',
    kind: document.kind || '',
    media_type: document.media_type || '',
    source_mode: document.source_mode || '',
    paged: Boolean(document.paged),
    page_count: Number(document.page_count) || 1,
    stats: isPlainObject(document.stats) ? document.stats : {},
    capabilities: isPlainObject(document.capabilities) ? document.capabilities : {},
    warnings: Array.isArray(document.warnings) ? document.warnings : [],
    limitations: Array.isArray(document.limitations) ? document.limitations : [],
    confirmed_at: document.confirmed_at || null,
  };
}

function draftFromReview(review, contract, document, meta, options = {}) {
  return {
    version: EXTRACT_VERSION,
    kind: 'extraction',
    goal: contract.goal,
    contract,
    document: documentSummary(document),
    records: review.records,
    issues: review.issues,
    review: review.review,
    computed: review.computed,
    not_mentioned: summarizeNotMentioned(review.records, contract),
    disclaimer: EXTRACT_DISCLAIMER,
    human_confirmed: Boolean(options.humanConfirmed && review.review.passed),
    confirmed_at: options.humanConfirmed && review.review.passed ? (options.confirmedAt || new Date().toISOString()) : null,
    meta: meta || options.meta || null,
  };
}

function normalizedMeta(raw, fallback = {}) {
  const meta = isPlainObject(raw) ? raw : {};
  return {
    provider: typeof meta.provider === 'string' ? meta.provider : fallback.provider || '',
    model: typeof meta.model === 'string' ? meta.model : fallback.model || '',
    durationMs: Number(meta.durationMs) || fallback.durationMs || 0,
    calls: Number(meta.calls) || fallback.calls || 0,
    chunks: Number(meta.chunks) || fallback.chunks || 0,
    generatedAt: typeof meta.generatedAt === 'string' ? meta.generatedAt : fallback.generatedAt || new Date().toISOString(),
    engineVersion: EXTRACT_VERSION,
  };
}

function validateProject(body) {
  const payload = isPlainObject(body) ? body : {};
  const document = assertDocument(payload.document);
  const contract = normalizeExtractContract(payload.contract);
  if (!isPlainObject(payload.draft) || !Array.isArray(payload.draft.records)) {
    throw new ApiError('INVALID_DRAFT', '缺少可复核的提取结果。', 400);
  }
  return { payload, document, contract, draft: payload.draft };
}

/** Run chunk-level extraction and merge all records into one reviewed draft. */
export async function runExtract(ctx, body) {
  const payload = isPlainObject(body) ? body : {};
  const document = assertDocument(payload.document);
  if (!document.confirmed_at) throw new ApiError('CONTRACT_NOT_CONFIRMED', '请先预览并确认解析文本，再开始提取。', 400);
  const contract = normalizeExtractContract(payload.contract);
  const chunks = buildChunks(document, Number(payload.chunkChars) || DEFAULT_CHUNK_CHARS);
  const route = await resolveModel(ctx, payload);
  const chunkContract = { ...contract, fields: contract.fields.map((field) => ({ ...field, required: false })) };
  const startedAt = Date.now();
  let calls = 0;
  let durationMs = 0;
  const chunkResults = await mapLimit(chunks, CHUNK_CONCURRENCY, async (chunk) => {
    const result = await runChunk(ctx, route, document, contract, chunk, chunkContract);
    calls += result.calls;
    durationMs += result.durationMs;
    return result;
  });
  const allRecords = [];
  for (const result of chunkResults) allRecords.push(...result.records);
  const merged = mergeNormalizedRecords(allRecords, contract, document, contract.granularity);
  const meta = {
    provider: route.provider,
    model: route.model,
    durationMs: durationMs || Date.now() - startedAt,
    calls,
    chunks: chunks.length,
    generatedAt: new Date().toISOString(),
    engineVersion: EXTRACT_VERSION,
  };
  return {
    ok: true,
    draft: draftFromReview(merged, contract, document, meta),
    meta,
    chunks: chunks.map((chunk) => ({ chunk_id: chunk.id, section: chunk.section, blocks: chunk.block_ids, characters: chunk.chars })),
  };
}

/** Re-run quote, type, required-field and computed checks after human edits. */
export function reviewExtractDraft(body) {
  const { document, contract, draft } = validateProject(body);
  const reviewed = reviewRecords(draft.records, contract, document);
  return {
    ok: true,
    draft: draftFromReview(reviewed, contract, document, normalizedMeta(draft.meta), {
      humanConfirmed: draft.human_confirmed === true,
      confirmedAt: draft.confirmed_at,
    }),
  };
}

/** Merge selected records and immediately re-review the result. */
export function mergeExtractDraft(body) {
  const { document, contract, draft, payload } = validateProject(body);
  const ids = Array.isArray(payload.record_ids) ? payload.record_ids.map(String) : [];
  if (ids.length < 2) throw new ApiError('MERGE_SELECTION', '请至少选择两条记录再合并。', 400);
  const merged = mergeSelectedRecords(draft.records, contract, document, ids);
  if (!merged) throw new ApiError('MERGE_SELECTION', '选中的记录不存在或少于两条。', 400);
  return {
    ok: true,
    draft: draftFromReview(merged, contract, document, normalizedMeta(draft.meta)),
  };
}

function assertExportable(body) {
  const { document, contract, draft } = validateProject(body);
  const reviewed = reviewRecords(draft.records, contract, document);
  if (reviewed.records.length === 0) {
    throw new ApiError('NO_RECORDS', '当前没有任何提取记录，无法导出。请重新提取或至少保留一条记录。', 409);
  }
  if (!reviewed.review.passed) {
    const errors = reviewed.issues.filter((item) => item.severity === 'error');
    throw new ApiError('EXPORT_BLOCKED', `复核未通过（${errors.length} 个阻断问题），不能导出。请修正依据或删除有问题的字段后重新校验。`, 409, {
      errors: errors.slice(0, 20),
      review: reviewed.review,
    });
  }
  if (draft.human_confirmed !== true) {
    throw new ApiError('HUMAN_CONFIRMATION_REQUIRED', '请逐条核对并点击“确认结果”后再导出。', 409);
  }
  return { document, contract, draft, reviewed };
}

function exportMeta(draft) {
  return normalizedMeta(draft.meta);
}

export function exportExtractJson(body) {
  const { document, contract, draft, reviewed } = assertExportable(body);
  const when = new Date();
  const stamp = `${when.getFullYear()}${String(when.getMonth() + 1).padStart(2, '0')}${String(when.getDate()).padStart(2, '0')}-${String(when.getHours()).padStart(2, '0')}${String(when.getMinutes()).padStart(2, '0')}${String(when.getSeconds()).padStart(2, '0')}`;
  const base = safeFileName(`${document.name || '文档'}-信息提取-${stamp}`, '信息提取', 80);
  const exported = {
    format: 'study-helper.extraction.v1',
    version: '1.0.0',
    disclaimer: EXTRACT_DISCLAIMER,
    exported_at: when.toISOString(),
    goal: contract.goal,
    contract,
    document: documentSummary(document),
    records: reviewed.records,
    computed: reviewed.computed,
    not_mentioned: summarizeNotMentioned(reviewed.records, contract),
    issues: reviewed.issues,
    review: reviewed.review,
    meta: exportMeta(draft),
    human_confirmed: true,
    confirmed_at: draft.confirmed_at || null,
  };
  return { ok: true, name: `${base}.json`, content: exported };
}

export function auditExtractExport(body) {
  const { document, contract, draft, reviewed } = assertExportable(body);
  return { ok: true, document, contract, draft, reviewed, meta: exportMeta(draft) };
}

export function inspectExtractContract(raw) {
  return validateExtractContract(raw);
}
