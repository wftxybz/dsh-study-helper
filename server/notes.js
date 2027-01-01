/**
 * Classroom-notes module: summarize blackboard / PPT / pasted text into
 * knowledge points plus one AI example, or (when it is not knowledge) extract
 * whatever the learner asks for. Every document passes an internal AI review
 * before it is returned; review details are not part of the response.
 */

import { ApiError, cleanText, isPlainObject, sanitizeDataForModel, shortError } from './util.js';
import { auditArithmetic, parseJsonObject } from './validate.js';
import { callModel, resolveModel } from './model.js';
import { buildRepairPrompt } from './prompts.js';
import { buildCustomPrompt, buildReviewPrompt, buildSummaryPrompt } from './notes-prompts.js';

export const NOTES_VERSION = '1.0.0';
export const MAX_SOURCE_CHARS = 20000;
export const MAX_REQUEST_CHARS = 500;
const SOURCE_TYPES = ['板书', 'PPT', '文本', '混合'];

function text(value, maxLength = 6000) {
  return cleanText(typeof value === 'string' ? value : String(value ?? ''), maxLength);
}

function stringList(value, maxItems = 16, maxLength = 600) {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, maxItems)
    .map((item) => text(item, maxLength))
    .filter(Boolean);
}

function subjectOf(parsed, expectedSubject) {
  const forced = text(expectedSubject, 40);
  if (forced && forced !== '待确认') return forced;
  return text(parsed?.subject, 40) || '待确认';
}

function arithmeticErrors(sources) {
  return auditArithmetic(sources).failures.map((failure) => `计算验算不一致：${failure.message}`);
}

function normalizeKnowledgePoint(item, index) {
  const errors = [];
  if (!isPlainObject(item)) {
    errors.push(`knowledge_points[${index}] 必须是对象。`);
    return { errors, point: null };
  }
  const name = text(item.name, 80);
  const definition = text(item.definition, 1600);
  if (!name) errors.push(`knowledge_points[${index}] 缺少 name。`);
  if (!definition) errors.push(`knowledge_points[${index}]（${name || '未命名'}）缺少 definition。`);
  const point = {
    name,
    definition,
    key_points: stringList(item.key_points, 12, 500),
    formula: text(item.formula, 600),
    conditions: text(item.conditions, 600),
    common_mistakes: stringList(item.common_mistakes, 10, 400),
  };
  return { errors, point };
}

function normalizeExample(raw) {
  const errors = [];
  if (!isPlainObject(raw)) {
    return { errors: ['知识类内容缺少 example（一道 AI 原创例题）。'], example: null };
  }
  const stem = text(raw.stem, 2000);
  const answer = text(raw.answer, 1200);
  const steps = [];
  if (!Array.isArray(raw.steps) || raw.steps.length === 0) {
    errors.push('example.steps 至少需要一步。');
  } else {
    raw.steps.slice(0, 16).forEach((step, index) => {
      const content = isPlainObject(step) ? text(step.content, 1500) : text(step, 1500);
      if (!content) {
        errors.push(`example.steps[${index}] 缺少 content。`);
        return;
      }
      steps.push({ content, reason: isPlainObject(step) ? text(step.reason, 600) : '' });
    });
  }
  if (!stem) errors.push('example 缺少 stem。');
  if (!answer) errors.push('example 缺少 answer。');
  return {
    errors,
    example: {
      title: 'AI 生成例题',
      status: 'AI 生成',
      stem,
      given: stringList(raw.given, 12, 500),
      target: text(raw.target, 600),
      steps,
      answer,
    },
  };
}

/**
 * Validate and normalize the auto-classification result. Knowledge documents
 * must contain at least one complete knowledge point and a complete example;
 * non-knowledge documents carry only the classification reason.
 */
export function validateNotesSummary(parsed, expected = {}) {
  const errors = [];
  const warnings = [];
  if (!isPlainObject(parsed)) return { ok: false, output: null, errors: ['输出不是 JSON 对象。'], warnings };
  if (typeof parsed.is_knowledge !== 'boolean') {
    errors.push('is_knowledge 必须是 true 或 false。');
    return { ok: false, output: null, errors, warnings };
  }
  const subject = subjectOf(parsed, expected.subject);
  if (!parsed.is_knowledge) {
    const reason = text(parsed.classification_reason, 600);
    if (!reason) errors.push('非知识类内容需要在 classification_reason 中说明原因。');
    if (errors.length) return { ok: false, output: null, errors, warnings };
    return {
      ok: true,
      warnings,
      output: {
        kind: 'not_knowledge',
        is_knowledge: false,
        classification_reason: reason,
        title: '',
        subject,
        knowledge_points: [],
        example: null,
      },
    };
  }
  const title = text(parsed.title, 80);
  if (!title) errors.push('知识类内容缺少 title（课堂主题）。');
  const rawPoints = Array.isArray(parsed.knowledge_points) ? parsed.knowledge_points : [];
  if (rawPoints.length === 0) errors.push('知识类内容至少需要一条 knowledge_points。');
  const knowledgePoints = [];
  rawPoints.slice(0, 12).forEach((item, index) => {
    const { errors: pointErrors, point } = normalizeKnowledgePoint(item, index);
    errors.push(...pointErrors);
    if (point && point.name && point.definition) knowledgePoints.push(point);
  });
  const { errors: exampleErrors, example } = normalizeExample(parsed.example);
  errors.push(...exampleErrors);
  if (errors.length) return { ok: false, output: null, errors, warnings };

  const sources = [];
  knowledgePoints.forEach((point, index) => {
    sources.push({ where: `知识点 ${index + 1}`, text: point.definition });
    for (const item of point.key_points) sources.push({ where: `知识点 ${index + 1} 要点`, text: item });
    if (point.formula) sources.push({ where: `知识点 ${index + 1} 公式`, text: point.formula });
    if (point.conditions) sources.push({ where: `知识点 ${index + 1} 条件`, text: point.conditions });
  });
  sources.push({ where: '例题题干', text: example.stem });
  example.steps.forEach((step, index) => {
    sources.push({ where: `例题第 ${index + 1} 步`, text: step.content });
    if (step.reason) sources.push({ where: `例题第 ${index + 1} 步依据`, text: step.reason });
  });
  sources.push({ where: '例题答案', text: example.answer });
  const calcErrors = arithmeticErrors(sources);
  if (calcErrors.length) return { ok: false, output: null, errors: calcErrors, warnings };

  return {
    ok: true,
    warnings,
    output: {
      kind: 'knowledge',
      is_knowledge: true,
      classification_reason: text(parsed.classification_reason, 600),
      title,
      subject,
      knowledge_points: knowledgePoints,
      example,
    },
  };
}

/** Validate a user-requested extraction document (non-knowledge follow-up). */
export function validateNotesExtraction(parsed, expected = {}) {
  const errors = [];
  const warnings = [];
  if (!isPlainObject(parsed)) return { ok: false, output: null, errors: ['输出不是 JSON 对象。'], warnings };
  const title = text(parsed.title, 80) || '信息提取';
  const sections = [];
  const rawSections = Array.isArray(parsed.sections) ? parsed.sections : [];
  if (rawSections.length === 0) errors.push('信息提取结果至少需要一个 sections 条目。');
  rawSections.slice(0, 12).forEach((section, index) => {
    if (!isPlainObject(section)) {
      errors.push(`sections[${index}] 必须是对象。`);
      return;
    }
    const heading = text(section.heading, 100);
    const content = text(section.content, 3000);
    const bullets = stringList(section.bullets, 20, 800);
    if (!heading) errors.push(`sections[${index}] 缺少 heading。`);
    if (!content && bullets.length === 0) errors.push(`sections[${index}]（${heading || '未命名'}）没有 content 或 bullets。`);
    if (heading && (content || bullets.length)) sections.push({ heading, content, bullets });
  });
  const summary = text(parsed.summary, 1200);
  const unavailable = stringList(parsed.unavailable, 12, 500);
  if (errors.length) return { ok: false, output: null, errors, warnings };

  const sources = [{ where: '提取概述', text: summary }];
  sections.forEach((section) => {
    sources.push({ where: `“${section.heading}”`, text: section.content });
    section.bullets.forEach((item) => sources.push({ where: `“${section.heading}”要点`, text: item }));
  });
  if (summary) sources.push({ where: '提取标题', text: title });
  const calcErrors = arithmeticErrors(sources);
  if (calcErrors.length) return { ok: false, output: null, errors: calcErrors, warnings };

  return {
    ok: true,
    warnings,
    output: {
      kind: 'custom',
      is_knowledge: false,
      title,
      subject: subjectOf(parsed, expected.subject),
      request: text(expected.request, MAX_REQUEST_CHARS) || text(parsed.request, MAX_REQUEST_CHARS),
      summary,
      sections,
      unavailable,
    },
  };
}

function validateCandidate(mode, parsed, expected) {
  if (mode === 'custom') return validateNotesExtraction(parsed, expected);
  return validateNotesSummary(parsed, expected);
}

function validateReview(parsed) {
  if (!isPlainObject(parsed)) return { ok: false, errors: ['复核结果不是 JSON 对象。'] };
  if (typeof parsed.passed !== 'boolean') return { ok: false, errors: ['复核结果缺少布尔字段 passed。'] };
  const issues = stringList(parsed.issues, 20, 600);
  const corrected = isPlainObject(parsed.corrected) ? parsed.corrected : null;
  if (parsed.corrected !== null && parsed.corrected !== undefined && !isPlainObject(parsed.corrected)) {
    return { ok: false, errors: ['复核字段 corrected 必须是对象或 null。'] };
  }
  return { ok: true, passed: parsed.passed, issues, corrected };
}

function preparePayload(body, mode) {
  const payload = sanitizeDataForModel(isPlainObject(body) ? body : {});
  const sourceText = text(payload.sourceText, MAX_SOURCE_CHARS + 1);
  if (sourceText.length < 2) {
    throw new ApiError('EMPTY_SOURCE', '课堂材料为空或太短，请先上传照片识别或粘贴文本。', 400);
  }
  if (sourceText.length > MAX_SOURCE_CHARS) {
    throw new ApiError('SOURCE_TOO_LONG', `课堂材料过长（最多 ${MAX_SOURCE_CHARS} 字），请分批整理或精简后再试。`, 400);
  }
  const sourceType = SOURCE_TYPES.includes(payload.sourceType) ? payload.sourceType : '文本';
  const subject = text(payload.subject, 40) || '待确认';
  const request = mode === 'custom' ? text(payload.request, MAX_REQUEST_CHARS + 1) : '';
  if (mode === 'custom') {
    if (!request) throw new ApiError('EMPTY_REQUEST', '请先告诉学习助手你想提取文本中的什么信息。', 400);
    if (request.length > MAX_REQUEST_CHARS) {
      throw new ApiError('REQUEST_TOO_LONG', `提取要求过长（最多 ${MAX_REQUEST_CHARS} 字），请精简后再试。`, 400);
    }
  }
  return { payload, sourceText, sourceType, subject, request };
}

async function generateDocument(ctx, route, mode, expected) {
  const started = { durationMs: 0, calls: 0 };
  const promptFor = () => (mode === 'custom'
    ? buildCustomPrompt({ sourceText: expected.sourceText, sourceType: expected.sourceType, subject: expected.subject, request: expected.request })
    : buildSummaryPrompt({ sourceText: expected.sourceText, sourceType: expected.sourceType, subject: expected.subject }));
  let lastErrors = [];
  let lastRaw = '';
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const prompt = attempt === 0
      ? promptFor()
      : buildRepairPrompt(promptFor(), lastRaw, lastErrors.length ? lastErrors : ['输出不是合法 JSON 对象。']);
    const call = await callModel(ctx, route, prompt);
    started.durationMs += call.durationMs;
    started.calls += 1;
    lastRaw = call.text;
    const parsed = parseJsonObject(call.text);
    if (parsed === null) {
      lastErrors = ['输出不是合法 JSON 对象；必须去掉 Markdown 围栏和多余文字，只返回一个 JSON 对象。'];
      continue;
    }
    const validation = validateCandidate(mode, parsed, expected);
    if (validation.ok) return { document: validation.output, ...started };
    lastErrors = validation.errors;
  }
  throw new ApiError(
    'NOTES_INVALID',
    '模型连续两次没有返回通过检查的整理结果，未生成报告。可以重试或调整课堂文本。',
    422,
    { validationErrors: lastErrors.slice(0, 12) },
  );
}

async function reviewDocument(ctx, route, mode, expected, candidate, counters) {
  let document = candidate;
  for (let round = 0; round < 2; round += 1) {
    const buildPrompt = () => buildReviewPrompt({
      sourceText: expected.sourceText,
      sourceType: expected.sourceType,
      request: expected.request,
      candidate: document,
    }, mode);
    let lastErrors = [];
    let lastRaw = '';
    let review = null;
    for (let attempt = 0; attempt < 2 && review === null; attempt += 1) {
      const prompt = attempt === 0
        ? buildPrompt()
        : buildRepairPrompt(buildPrompt(), lastRaw, lastErrors.length ? lastErrors : ['输出不是合法 JSON 对象。']);
      const call = await callModel(ctx, route, prompt);
      counters.durationMs += call.durationMs;
      counters.calls += 1;
      lastRaw = call.text;
      const parsed = parseJsonObject(call.text);
      if (parsed === null) {
        lastErrors = ['复核输出不是合法 JSON 对象；只返回一个 JSON 对象。'];
        continue;
      }
      const verdict = validateReview(parsed);
      if (!verdict.ok) {
        lastErrors = verdict.errors;
        continue;
      }
      review = verdict;
    }
    if (!review) {
      throw new ApiError('NOTES_REVIEW_FAILED', '整理结果未通过内容核查，请重试或调整课堂文本。', 502);
    }
    if (review.passed) {
      return { document, rounds: round + 1 };
    }
    if (!review.corrected) {
      throw new ApiError('NOTES_REVIEW_FAILED', '整理结果未通过内容核查，请重试或调整课堂文本。', 422);
    }
    const fixed = validateCandidate(mode, review.corrected, expected);
    if (!fixed.ok) {
      throw new ApiError('NOTES_REVIEW_FAILED', '整理结果未通过内容核查，请重试或调整课堂文本。', 422);
    }
    document = fixed.output;
  }
  throw new ApiError('NOTES_REVIEW_FAILED', '整理结果未通过内容核查，请重试或调整课堂文本。', 422);
}

/**
 * Run one classroom-notes request. mode 'auto' classifies the material and
 * summarizes knowledge (or reports it as non-knowledge); mode 'custom' obeys
 * the learner's explicit extraction request. A separate, internally-run AI
 * review must pass before the document is returned.
 */
export async function runNotes(ctx, body, mode = 'auto') {
  const { sourceText, sourceType, subject, request } = preparePayload(body, mode);
  const expected = { sourceText, sourceType, subject, request };
  const route = await resolveModel(ctx, isPlainObject(body) ? body : {});
  const counters = { durationMs: 0, calls: 0 };
  try {
    const generated = await generateDocument(ctx, route, mode, expected);
    counters.durationMs += generated.durationMs;
    counters.calls += generated.calls;
    const reviewed = await reviewDocument(ctx, route, mode, expected, generated.document, counters);
    return {
      ok: true,
      document: reviewed.document,
      meta: {
        provider: route.provider,
        model: route.model,
        durationMs: counters.durationMs,
        calls: counters.calls,
        generatedAt: new Date().toISOString(),
        engineVersion: NOTES_VERSION,
      },
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError('NOTES_FAILED', `课堂总结失败：${shortError(error, 300)}`, 500);
  }
}
