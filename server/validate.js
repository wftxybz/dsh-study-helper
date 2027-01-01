/** Strict JSON parsing, schema normalisation, source guards and arithmetic checks. */

import { cleanText, isPlainObject, shortError } from './util.js';

const DOCUMENT_TYPES = new Set(['试卷', '课本', '板书', '未知']);
const KNOWLEDGE_STATUS = new Set(['confirmed', '待核实']);
const EXAMPLE_STATUS = new Set(['AI 生成', '待核实']);

function strings(value, maxItems = 24, maxLength = 3000) {
  if (typeof value === 'string') return value.trim() ? [cleanText(value, maxLength)] : [];
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, maxItems)
    .map((item) => cleanText(String(item ?? ''), maxLength))
    .filter(Boolean);
}

function realOptions(items) {
  // Models sometimes fill an empty options array with “A. ...” placeholders.
  // Those are not original question content and must not enter the report.
  return items.filter((item) => !/^[A-HＡ-Ｈ]\s*[.．、:：]?\s*(?:\.{2,}|…+|待补充|待定|略)\s*$/i.test(item));
}

function text(value, maxLength = 12000) {
  return cleanText(typeof value === 'string' ? value : String(value ?? ''), maxLength);
}

/** Parse the first complete JSON object, tolerating a Markdown fence or a short preamble. */
export function parseJsonObject(raw) {
  const input = String(raw ?? '').replace(/^\uFEFF/, '').trim();
  if (!input) return null;
  try {
    const direct = JSON.parse(input);
    return isPlainObject(direct) ? direct : null;
  } catch { /* scan for an embedded object */ }

  let start = -1;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === '{') {
      if (depth === 0) start = index;
      depth += 1;
      continue;
    }
    if (char === '}' && depth > 0) {
      depth -= 1;
      if (depth === 0 && start >= 0) {
        try {
          const candidate = JSON.parse(input.slice(start, index + 1));
          if (isPlainObject(candidate)) return candidate;
        } catch { /* try the next balanced object */ }
        start = -1;
      }
    }
  }
  return null;
}

function compactForMatch(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/\\[a-z]+/g, '')
    .replace(/[{}$\\]/g, '')
    .replace(/\s+/g, '')
    .replace(/[，。；：、,.!?！？;:'"“”‘’（）()\[\]【】《》<>]/g, '');
}

function groundedRatio(stem, source) {
  if (!stem || !source) return 1;
  let matched = 0;
  let total = 0;
  for (let index = 0; index < stem.length - 1; index += 1) {
    total += 1;
    if (source.includes(stem.slice(index, index + 2))) matched += 1;
  }
  return total === 0 ? 1 : matched / total;
}

export function validateExtract(output, payload = {}) {
  const errors = [];
  const warnings = [];
  if (!isPlainObject(output)) {
    return { ok: false, output: null, errors: ['输出不是 JSON 对象。'], warnings };
  }
  let documentType = text(output.document_type, 20);
  if (!DOCUMENT_TYPES.has(documentType)) {
    if (documentType) warnings.push(`文档类型“${documentType}”不在允许值内，已改为“未知”。`);
    documentType = '未知';
  }
  const subject = text(output.subject, 40) || '待确认';
  const ocrCompact = compactForMatch(typeof payload?.ocrText === 'string' ? payload.ocrText : '');
  const rawQuestions = Array.isArray(output.questions) ? output.questions.slice(0, 30) : [];
  if (rawQuestions.length === 0) errors.push('questions 必须是非空数组。');
  const questions = [];
  const seen = new Set();
  rawQuestions.forEach((raw, index) => {
    if (!isPlainObject(raw)) {
      errors.push(`questions[${index}] 不是对象。`);
      return;
    }
    let questionId = text(raw.question_id, 40) || `q${index + 1}`;
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(questionId) || seen.has(questionId)) {
      warnings.push(`questions[${index}] 的 question_id 缺失、格式异常或重复，已改为 q${index + 1}。`);
      questionId = `q${index + 1}`;
    }
    seen.add(questionId);
    const stem = text(raw.stem, 12000);
    if (!stem) errors.push(`题目 ${questionId} 缺少题干 stem。`);
    let score = raw.score;
    if (typeof score === 'string' && score.trim() !== '' && Number.isFinite(Number(score))) score = Number(score);
    if (typeof score !== 'number' || !Number.isFinite(score) || score < 0) score = null;
    const uncertainFields = strings(raw.uncertain_fields, 20, 160);
    if (uncertainFields.length > 0) {
      warnings.push(`题目 ${questionId} 标记了 ${uncertainFields.length} 个待确认字段：${uncertainFields.join('、')}。`);
    }
    const rawOcr = text(raw.raw_ocr, 20000);
    if (!rawOcr) warnings.push(`题目 ${questionId} 没有保留 raw_ocr 原文片段。`);
    if (ocrCompact && rawOcr) {
      const rawCompact = compactForMatch(rawOcr);
      if (rawCompact && !ocrCompact.includes(rawCompact)) {
        errors.push(`题目 ${questionId} 的 raw_ocr 不是 OCR 原文片段（可能被改写、拼接或编造），请按 OCR 原文原样填写。`);
      }
    }
    const stemCompact = compactForMatch(stem);
    if (ocrCompact && stemCompact.length >= 8) {
      const ratio = groundedRatio(stemCompact, ocrCompact);
      if (ratio < 0.3) warnings.push(`题目 ${questionId} 的题干与 OCR 原文重合度较低（${Math.round(ratio * 100)}%），可能被改写或补全，请对照原图核对。`);
    }
    questions.push({
      question_id: questionId,
      question_number: text(raw.question_number, 80),
      question_type: text(raw.question_type, 80),
      stem,
      options: realOptions(strings(raw.options, 20, 4000)),
      given: strings(raw.given, 24, 4000),
      target: text(raw.target, 8000),
      score,
      uncertain_fields: uncertainFields,
      raw_ocr: rawOcr,
    });
  });
  return {
    ok: errors.length === 0,
    output: { document_type: documentType, subject, questions },
    errors,
    warnings,
  };
}

function normalizeSourceAndStatus(point, questionId, warnings, toVerify) {
  let source = text(point.source, 300) || '待核实';
  let status = text(point.status, 20);
  const userProvided = /^用户提供\s*[:：]/.test(source);
  const sourceIsPending = source === '待核实' || source === '';
  if (!userProvided && !sourceIsPending) {
    warnings.push(`题目 ${questionId} 的知识点“${text(point.name, 120) || '未命名'}”来源不在当前用户输入中，已改为“待核实”。`);
    toVerify.push(`知识点“${text(point.name, 120) || '未命名'}”的来源未能在当前输入中核实，已改为“待核实”。`);
    source = '待核实';
  }
  if (source === '待核实') status = '待核实';
  else if (!KNOWLEDGE_STATUS.has(status)) {
    status = '待核实';
    warnings.push(`题目 ${questionId} 有知识点状态无效，已改为“待核实”。`);
  }
  if (status === 'confirmed' && source === '待核实') status = '待核实';
  return { source, status };
}

export function validateKnowledge(output, expectedQuestionId, options = {}) {
  const errors = [];
  const warnings = [];
  if (!isPlainObject(output)) {
    return { ok: false, output: null, errors: ['输出不是 JSON 对象。'], warnings };
  }
  const questionId = text(output.question_id, 40) || expectedQuestionId;
  if (expectedQuestionId && questionId !== expectedQuestionId) {
    errors.push(`question_id 应为 ${expectedQuestionId}，实际为 ${questionId}。`);
  }
  const rawPoints = Array.isArray(output.knowledge_points) ? output.knowledge_points.slice(0, 8) : [];
  if (rawPoints.length === 0) errors.push('knowledge_points 必须是非空数组。');
  const toVerify = strings(output.to_verify, 30, 2000);
  const knowledgePoints = [];
  rawPoints.forEach((raw, index) => {
    if (!isPlainObject(raw)) {
      errors.push(`knowledge_points[${index}] 不是对象。`);
      return;
    }
    for (const key of ['name', 'definition', 'formula', 'conditions', 'role_in_question', 'common_mistakes', 'source', 'status']) {
      if (!(key in raw)) errors.push(`knowledge_points[${index}] 缺少字段 ${key}。`);
    }
    const name = text(raw.name, 200);
    const definition = text(raw.definition, 6000);
    const legacyIntuitive = text(raw.intuitive, 6000);
    const plain = text(raw.plain, 6000) || legacyIntuitive;
    const imagery = text(raw.imagery, 6000) || legacyIntuitive;
    if (!name) errors.push(`knowledge_points[${index}] 缺少知识点名称。`);
    if (!definition) errors.push(`knowledge_points[${index}] 缺少定义。`);
    if (options.requireExplanations && !plain) errors.push(`knowledge_points[${index}]（${name || '未命名'}）缺少 plain（通俗易懂版解释）。`);
    if (options.requireExplanations && !imagery) errors.push(`knowledge_points[${index}]（${name || '未命名'}）缺少 imagery（依据定义的形象描述）。`);
    const normalizedSource = normalizeSourceAndStatus(raw, questionId, warnings, toVerify);
    knowledgePoints.push({
      name,
      definition,
      plain,
      imagery,
      formula: text(raw.formula, 6000),
      conditions: text(raw.conditions, 6000),
      role_in_question: text(raw.role_in_question, 4000),
      common_mistakes: strings(raw.common_mistakes, 16, 2000),
      source: normalizedSource.source,
      status: normalizedSource.status,
    });
  });
  return {
    ok: errors.length === 0,
    output: { question_id: questionId, knowledge_points: knowledgePoints, to_verify: Array.from(new Set(toVerify)) },
    errors,
    warnings,
  };
}

export function validateExample(output, expectedQuestionId) {
  const errors = [];
  const warnings = [];
  if (!isPlainObject(output)) {
    return { ok: false, output: null, errors: ['输出不是 JSON 对象。'], warnings };
  }
  const questionId = text(output.question_id, 40) || expectedQuestionId;
  if (expectedQuestionId && questionId !== expectedQuestionId) {
    errors.push(`question_id 应为 ${expectedQuestionId}，实际为 ${questionId}。`);
  }
  const raw = output.example;
  if (!isPlainObject(raw)) {
    return { ok: false, output: null, errors: ['example 必须是对象。'], warnings };
  }
  for (const key of ['title', 'stem', 'target', 'given', 'answer', 'explanation', 'status']) {
    if (!(key in raw)) errors.push(`example 缺少字段 ${key}。`);
  }
  if (text(raw.title, 80) !== 'AI 生成例题') {
    warnings.push('例题标题不是“AI 生成例题”，已由程序强制标注。');
  }
  const stem = text(raw.stem, 12000);
  const target = text(raw.target, 8000);
  const answer = text(raw.answer, 10000);
  const explanation = text(raw.explanation, 16000);
  if (!stem) errors.push('例题缺少题干。');
  if (!target) errors.push('例题缺少求解目标。');
  if (!answer) errors.push('例题缺少参考答案。');
  if (!explanation) errors.push('例题缺少解析。');
  let status = text(raw.status, 20);
  if (!EXAMPLE_STATUS.has(status)) {
    warnings.push('例题状态无效，已改为“待核实”。');
    status = '待核实';
  }
  return {
    ok: errors.length === 0,
    output: {
      question_id: questionId,
      example: {
        title: 'AI 生成例题',
        stem,
        target,
        given: strings(raw.given, 24, 3000),
        answer,
        explanation,
        status,
      },
    },
    errors,
    warnings,
  };
}

export function validateSolution(output, expectedQuestionId, options = {}) {
  const errors = [];
  const warnings = [];
  if (!isPlainObject(output)) {
    return { ok: false, output: null, errors: ['输出不是 JSON 对象。'], warnings };
  }
  const questionId = text(output.question_id, 40) || expectedQuestionId;
  if (expectedQuestionId && questionId !== expectedQuestionId) {
    errors.push(`question_id 应为 ${expectedQuestionId}，实际为 ${questionId}。`);
  }
  const raw = output.solution;
  if (!isPlainObject(raw)) {
    return { ok: false, output: null, errors: ['solution 必须是对象。'], warnings };
  }
  for (const key of ['steps', 'final_answer', 'common_mistakes', 'to_verify']) {
    if (!(key in raw)) errors.push(`solution 缺少字段 ${key}。`);
  }
  const rawSteps = Array.isArray(raw.steps) ? raw.steps.slice(0, 40) : [];
  if (rawSteps.length === 0) errors.push('solution.steps 必须是非空数组。');
  const steps = [];
  rawSteps.forEach((step, index) => {
    if (!isPlainObject(step)) {
      errors.push(`solution.steps[${index}] 不是对象。`);
      return;
    }
    const content = text(step.content, 10000);
    const reason = text(step.reason, 5000);
    if (!content) errors.push(`第 ${index + 1} 步缺少 content。`);
    if (!reason) errors.push(`第 ${index + 1} 步缺少 reason。`);
    if (Number(step.step) !== index + 1) warnings.push(`第 ${index + 1} 步的 step 序号不连续，已由程序重排。`);
    steps.push({ step: index + 1, content, reason });
  });
  const finalAnswer = text(raw.final_answer, 12000);
  if (!finalAnswer) errors.push('solution.final_answer 不能为空。');
  const briefSteps = strings(raw.brief_steps, 6, 200);
  if (options.requireBriefSteps && briefSteps.length === 0) {
    errors.push('solution 缺少 brief_steps（由模型提炼的精简关键步骤，1–4 条短句）。');
  }
  const solution = {
    brief_steps: briefSteps,
    steps,
    final_answer: finalAnswer,
    common_mistakes: strings(raw.common_mistakes, 20, 3000),
    to_verify: strings(raw.to_verify, 30, 2000),
  };
  return {
    ok: errors.length === 0,
    output: { question_id: questionId, solution },
    errors,
    warnings,
  };
}

/* ----------------------------- arithmetic audit ---------------------------- */

function tokenize(expression) {
  const source = expression.replace(/\s+/g, '');
  const tokens = [];
  let index = 0;
  while (index < source.length) {
    const char = source[index];
    if (/[0-9.]/.test(char)) {
      let end = index + 1;
      while (end < source.length && /[0-9.]/.test(source[end])) end += 1;
      const number = source.slice(index, end);
      if (!/^(?:\d+\.?\d*|\.\d+)$/.test(number)) throw new Error('bad number');
      tokens.push({ type: 'number', value: Number(number) });
      index = end;
      continue;
    }
    if ('+-*/^()'.includes(char)) {
      tokens.push({ type: char });
      index += 1;
      continue;
    }
    throw new Error('unsupported character');
  }
  return tokens;
}

/** Evaluate a side of a simple numeric equation; throws when it is not supported. */
export function evaluateArithmetic(expression) {
  const normalized = String(expression)
    .replace(/[−–—]/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/');
  const tokens = tokenize(normalized);
  let position = 0;
  const peek = () => tokens[position];
  const consume = (type) => {
    if (peek()?.type !== type) throw new Error('unexpected token');
    position += 1;
  };
  function parseExpression() {
    let value = parseTerm();
    while (peek()?.type === '+' || peek()?.type === '-') {
      const operator = tokens[position++].type;
      const right = parseTerm();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  }
  function parseTerm() {
    let value = parseUnary();
    while (peek()?.type === '*' || peek()?.type === '/') {
      const operator = tokens[position++].type;
      const right = parseUnary();
      value = operator === '*' ? value * right : value / right;
    }
    return value;
  }
  function parseUnary() {
    if (peek()?.type === '+' || peek()?.type === '-') {
      const operator = tokens[position++].type;
      const value = parseUnary();
      return operator === '-' ? -value : value;
    }
    return parsePower();
  }
  function parsePower() {
    const base = parsePrimary();
    if (peek()?.type === '^') {
      position += 1;
      const exponent = parseUnary();
      return base ** exponent;
    }
    return base;
  }
  function parsePrimary() {
    const token = peek();
    if (token?.type === 'number') {
      position += 1;
      return token.value;
    }
    if (token?.type === '(') {
      position += 1;
      const value = parseExpression();
      consume(')');
      return value;
    }
    throw new Error('expected value');
  }
  if (tokens.length === 0) throw new Error('empty expression');
  const result = parseExpression();
  if (position !== tokens.length || !Number.isFinite(result)) throw new Error('unsupported expression');
  return result;
}

const ARITHMETIC_ATOM = String.raw`(?:[-−–—]\s*)?(?:\([0-9+\-−–—*/^().×÷\s]{1,100}\)|\d+(?:\.\d+)?)`;
const ARITHMETIC_OPERATOR = String.raw`[+\-−–—*/^×÷]`;
const ARITHMETIC_EXPRESSION = `${ARITHMETIC_ATOM}(?:\\s*${ARITHMETIC_OPERATOR}\\s*${ARITHMETIC_ATOM})*`;
const ARITHMETIC_EQUATION = new RegExp(
  `(${ARITHMETIC_EXPRESSION})\\s*=\\s*(${ARITHMETIC_EXPRESSION})`,
  'g',
);

function hasEquationBoundary(content, start, end) {
  const before = content.slice(0, start).replace(/\s+$/, '');
  const previous = before.slice(-1);
  if (previous && /[A-Za-z0-9_^+\-*/×÷=.({\[\\%√]/.test(previous)) return false;
  const after = content.slice(end).replace(/^\s+/, '');
  const next = after.slice(0, 1);
  if (next && /[A-Za-z0-9_^(.\[]/.test(next)) return false;
  return true;
}

/**
 * Check explicit simple numeric equalities in free text. It deliberately skips
 * symbolic algebra and LaTeX fragments; unsupported work remains for a human.
 */
export function auditArithmetic(sources) {
  const checked = [];
  const failures = [];
  const seen = new Set();
  for (const source of sources) {
    const content = typeof source === 'string' ? source : source?.text;
    if (typeof content !== 'string' || !content) continue;
    const where = typeof source === 'object' && source?.where ? source.where : '解答';
    ARITHMETIC_EQUATION.lastIndex = 0;
    for (const match of content.matchAll(ARITHMETIC_EQUATION)) {
      // Skip fragments inside a symbolic equation such as “AB^2 = 3^2 + 4^2”.
      // Only equalities that start and end on their own term boundaries are
      // safe to evaluate as standalone arithmetic claims.
      if (!hasEquationBoundary(content, match.index, match.index + match[0].length)) continue;
      const equation = `${match[1]} = ${match[2]}`.replace(/\s+/g, ' ').trim();
      const key = `${where}|${equation}`;
      if (seen.has(key)) continue;
      seen.add(key);
      let left;
      let right;
      try {
        left = evaluateArithmetic(match[1]);
        right = evaluateArithmetic(match[2]);
      } catch {
        continue; // symbolic, malformed or unsupported expression: do not guess
      }
      const tolerance = 1e-9 * Math.max(1, Math.abs(left), Math.abs(right));
      const ok = Math.abs(left - right) <= tolerance;
      checked.push({ where, equation, left, right, ok });
      if (!ok) failures.push({ where, equation, left, right, message: `${where}中的等式“${equation}”不成立（左边约 ${left}，右边约 ${right}）。` });
    }
  }
  return {
    status: failures.length > 0 ? 'failed' : checked.length > 0 ? 'passed' : 'not_applicable',
    checked,
    failures,
    note: checked.length === 0
      ? '未发现可直接验算的简单数值等式；复杂代数、几何与实验推导仍需人工复核。'
      : `已程序验算 ${checked.length} 条简单的四则/乘方等式。`,
  };
}

export function stageArithmeticIssues(stage, output) {
  if (!output || !['example', 'solution'].includes(stage)) return [];
  const sources = [];
  if (stage === 'example') {
    const example = output.example || {};
    sources.push({ where: '例题答案', text: example.answer }, { where: '例题解析', text: example.explanation });
  } else {
    const solution = output.solution || {};
    sources.push({ where: '解析', text: solution.final_answer });
    for (const step of solution.steps || []) {
      sources.push({ where: `解析第 ${step.step} 步`, text: step.content });
      if (step.reason) sources.push({ where: `解析第 ${step.step} 步依据`, text: step.reason });
    }
  }
  return auditArithmetic(sources).failures.map((failure) => `计算验算不一致：${failure.message}`);
}

/* --------------------- numeric back-substitution audit -------------------- */

function normalizeAlgebraText(value) {
  return String(value ?? '')
    .replace(/[−–—]/g, '-')
    .replace(/[×·]/g, '*')
    .replace(/÷/g, '/')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4')
    .replace(/\s+/g, '');
}

function algebraTokens(expression) {
  const source = normalizeAlgebraText(expression);
  const tokens = [];
  let index = 0;
  while (index < source.length) {
    const char = source[index];
    if (/[0-9.]/.test(char)) {
      let end = index + 1;
      while (end < source.length && /[0-9.]/.test(source[end])) end += 1;
      const literal = source.slice(index, end);
      if (!/^(?:\d+\.?\d*|\.\d+)$/.test(literal)) throw new Error('bad number');
      tokens.push({ type: 'number', value: Number(literal) });
      index = end;
      continue;
    }
    if (/[A-Za-z]/.test(char)) {
      tokens.push({ type: 'variable', value: char });
      index += 1;
      continue;
    }
    if ('+-*/^()'.includes(char)) {
      tokens.push({ type: char });
      index += 1;
      continue;
    }
    throw new Error('unsupported character');
  }
  return tokens;
}

/** Evaluate a simple one-variable algebra expression at a numeric assignment. */
export function evaluateAlgebraAt(expression, values) {
  const tokens = algebraTokens(expression);
  let position = 0;
  const peek = () => tokens[position];
  const parseExpression = () => {
    let value = parseTerm();
    while (peek()?.type === '+' || peek()?.type === '-') {
      const operator = tokens[position++].type;
      const right = parseTerm();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  };
  const parseTerm = () => {
    let value = parseUnary();
    while (true) {
      const next = peek();
      if (!next) break;
      if (next.type === '*' || next.type === '/') {
        position += 1;
        const right = parseUnary();
        value = next.type === '*' ? value * right : value / right;
      } else if (next.type === 'number' || next.type === 'variable' || next.type === '(') {
        // Implicit multiplication: 2x, 3(x-2), x(x-5).
        value *= parseUnary();
      } else {
        break;
      }
    }
    return value;
  };
  const parseUnary = () => {
    if (peek()?.type === '+' || peek()?.type === '-') {
      const operator = tokens[position++].type;
      const value = parseUnary();
      return operator === '-' ? -value : value;
    }
    return parsePower();
  };
  const parsePower = () => {
    const base = parsePrimary();
    if (peek()?.type === '^') {
      position += 1;
      return base ** parseUnary();
    }
    return base;
  };
  const parsePrimary = () => {
    const token = peek();
    if (token?.type === 'number') {
      position += 1;
      return token.value;
    }
    if (token?.type === 'variable') {
      if (!(token.value in values)) throw new Error('unknown variable');
      position += 1;
      return values[token.value];
    }
    if (token?.type === '(') {
      position += 1;
      const value = parseExpression();
      if (peek()?.type !== ')') throw new Error('missing parenthesis');
      position += 1;
      return value;
    }
    throw new Error('expected value');
  };
  if (tokens.length === 0) throw new Error('empty expression');
  const result = parseExpression();
  if (position !== tokens.length || !Number.isFinite(result)) throw new Error('unsupported expression');
  return result;
}

function finalAssignments(finalAnswer) {
  const text = normalizeAlgebraText(finalAnswer);
  const found = [];
  const seen = new Set();
  const pattern = /(?<![A-Za-z0-9_])([A-Za-z])=([+-]?(?:\d+(?:\.\d+)?)(?:\/\d+(?:\.\d+)?)?)/g;
  for (const match of text.matchAll(pattern)) {
    let value;
    try { value = evaluateAlgebraAt(match[2], {}); } catch { continue; }
    const key = `${match[1]}=${value}`;
    if (seen.has(key)) continue;
    seen.add(key);
    found.push({ variable: match[1], value });
  }
  return found;
}

function simpleEquationsFromText(value) {
  const text = String(value ?? '').replace(/[−–—]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/\s+/g, ' ');
  const found = [];
  for (const part of text.split(/[。；;！？!?\n]/)) {
    if (!part.includes('=')) continue;
    const matches = part.matchAll(/([A-Za-z0-9()+\-*/^.\s]{1,90}?)\s*=\s*([A-Za-z0-9()+\-*/^.\s]{1,90})/g);
    for (const match of matches) {
      const left = match[1].trim();
      const right = match[2].trim();
      if (!left || !right) continue;
      if (!/[A-Za-z]/.test(left + right) || !/[0-9]/.test(left + right)) continue;
      if (/[，,。；;]/.test(left + right)) continue;
      found.push(`${left} = ${right}`);
    }
  }
  return found;
}

/**
 * Check final assignments such as x = 6 by substituting them into equations
 * found in the confirmed question and solution steps. It is intentionally
 * conservative: unsupported forms, other variables and general geometry are
 * skipped rather than guessed.
 */
export function auditAnswerSubstitution(question, solution) {
  const sol = solution?.solution && isPlainObject(solution.solution) ? solution.solution : (solution || {});
  const allAssignments = finalAssignments(sol.final_answer);
  const valuesByVariable = new Map();
  for (const item of allAssignments) {
    if (!valuesByVariable.has(item.variable)) valuesByVariable.set(item.variable, new Set());
    valuesByVariable.get(item.variable).add(item.value);
  }
  // Multiple roots or a ± answer need a real CAS; checking each branch against
  // every intermediate equation produces false positives, so stay conservative.
  const assignments = allAssignments.filter((item) => valuesByVariable.get(item.variable)?.size === 1);
  if (assignments.length === 0) {
    return { status: 'not_applicable', checked: 0, failures: [], note: '最终答案中没有可解析的单变量数值赋值。' };
  }
  const equations = [];
  const sources = [
    question?.stem,
    ...(Array.isArray(question?.given) ? question.given : []),
    ...(Array.isArray(sol.steps) ? sol.steps.flatMap((step) => [step?.content, step?.reason]) : []),
  ];
  for (const source of sources) equations.push(...simpleEquationsFromText(source));
  const uniqueEquations = Array.from(new Set(equations));
  const failures = [];
  let checked = 0;
  for (const equation of uniqueEquations) {
    const split = equation.split('=');
    if (split.length !== 2) continue;
    const [left, right] = split;
    const variables = Array.from(new Set((left + right).match(/[A-Za-z]/g) || []));
    if (variables.length !== 1) continue;
    const variable = variables[0];
    const matchingAssignments = assignments.filter((item) => item.variable === variable);
    if (matchingAssignments.length === 0) continue;
    for (const assignment of matchingAssignments) {
      let leftValue;
      let rightValue;
      try {
        leftValue = evaluateAlgebraAt(left, { [variable]: assignment.value });
        rightValue = evaluateAlgebraAt(right, { [variable]: assignment.value });
      } catch {
        continue;
      }
      checked += 1;
      const tolerance = 1e-8 * Math.max(1, Math.abs(leftValue), Math.abs(rightValue));
      if (Math.abs(leftValue - rightValue) > tolerance) {
        failures.push({
          equation,
          assignment: `${variable}=${assignment.value}`,
          leftValue,
          rightValue,
          message: `把 ${variable}=${assignment.value} 代入“${equation}”后两边不相等（${leftValue} ≠ ${rightValue}）。`,
        });
      }
    }
  }
  return {
    status: failures.length > 0 ? 'failed' : checked > 0 ? 'passed' : 'not_applicable',
    checked,
    failures,
    note: checked > 0 ? `已把最终答案回代到 ${checked} 个可解析的等式。` : '未找到可回代的单变量等式。',
  };
}

export function validateStage(stage, parsed, payload) {
  let result;
  if (stage === 'extract') result = validateExtract(parsed, payload);
  else if (stage === 'knowledge') result = validateKnowledge(parsed, payload?.question?.question_id, { requireExplanations: true });
  else if (stage === 'example') result = validateExample(parsed, payload?.question?.question_id);
  else if (stage === 'solution') result = validateSolution(parsed, payload?.question?.question_id, { requireBriefSteps: true });
  else return { ok: false, output: null, errors: [`未知任务阶段：${stage}`], warnings: [] };
  if (result.ok) {
    const arithmeticErrors = stageArithmeticIssues(stage, result.output);
    const substitution = stage === 'solution'
      ? auditAnswerSubstitution(payload?.question, result.output)
      : { failures: [] };
    const substitutionErrors = substitution.failures.map((failure) => `答案回代验算不一致：${failure.message}`);
    if (arithmeticErrors.length > 0 || substitutionErrors.length > 0) {
      result.ok = false;
      result.errors = [...result.errors, ...arithmeticErrors, ...substitutionErrors];
    }
  }
  return result;
}

const VERIFICATION_VERDICTS = new Set(['pass', 'revise', 'reject']);
const VERIFICATION_ISSUE_LEVELS = new Set(['error', 'warning']);

/** Validate the compact result of the optional independent-review stage. */
export function validateVerification(parsed, expectedQuestionId) {
  const errors = [];
  const warnings = [];
  if (!isPlainObject(parsed)) {
    return { ok: false, output: null, errors: ['复核输出不是 JSON 对象。'], warnings };
  }
  const questionId = text(parsed.question_id, 40) || expectedQuestionId;
  if (expectedQuestionId && questionId !== expectedQuestionId) {
    errors.push(`复核 question_id 应为 ${expectedQuestionId}，实际为 ${questionId}。`);
  }
  let verdict = text(parsed.verdict, 20);
  if (!VERIFICATION_VERDICTS.has(verdict)) errors.push('复核 verdict 只能是 pass、revise 或 reject。');
  if (!VERIFICATION_VERDICTS.has(verdict)) verdict = 'revise';
  if (!isPlainObject(parsed.checks)) {
    errors.push('复核 checks 必须是包含四项布尔值的对象。');
  }
  const rawChecks = isPlainObject(parsed.checks) ? parsed.checks : {};
  const checks = {};
  for (const key of ['answer_consistent', 'conditions_complete', 'steps_sound', 'brief_steps_consistent']) {
    if (typeof rawChecks[key] !== 'boolean') errors.push(`复核 checks.${key} 必须是布尔值。`);
    checks[key] = rawChecks[key] === true;
  }
  const issues = [];
  if (Array.isArray(parsed.issues)) {
    for (const [index, issue] of parsed.issues.slice(0, 12).entries()) {
      if (!isPlainObject(issue)) {
        warnings.push(`复核 issues[${index}] 不是对象，已忽略。`);
        continue;
      }
      const severity = text(issue.severity, 20);
      const message = text(issue.message, 2000);
      if (!VERIFICATION_ISSUE_LEVELS.has(severity) || !message) {
        warnings.push(`复核 issues[${index}] 的 level 或 message 无效，已忽略。`);
        continue;
      }
      issues.push({ severity, message });
    }
  } else {
    errors.push('复核 issues 必须是数组（没有问题时用空数组）。');
  }
  if (verdict === 'pass' && issues.some((issue) => issue.severity === 'error')) {
    warnings.push('复核 verdict=pass 但包含 error issue，已改为 revise。');
    verdict = 'revise';
  }
  return {
    ok: errors.length === 0,
    output: {
      question_id: questionId,
      verdict,
      checks,
      issues,
      summary: text(parsed.summary, 2000),
    },
    errors,
    warnings,
  };
}

/**
 * Auto-review is a cost gate: only questions with concrete risk signals go to
 * the extra model call. Simple, fully checked arithmetic questions stay out.
 */
export function autoVerificationReasons(question, solution, audit) {
  const reasons = [];
  if (Array.isArray(question?.uncertain_fields) && question.uncertain_fields.some((field) => text(field, 100))) {
    reasons.push('题干含待确认字段');
  }
  const sol = solution?.solution && isPlainObject(solution.solution) ? solution.solution : {};
  if (Array.isArray(sol.to_verify) && sol.to_verify.some((item) => text(item, 100))) {
    reasons.push('解析含待核实项');
  }
  const textForRisk = `${question?.question_type || ''} ${question?.stem || ''} ${question?.target || ''}`;
  if (/(证明|求证|几何|作图|实验|探究|电路|受力分析|最值|参数范围|开放题)/.test(textForRisk)) {
    reasons.push('证明、几何、作图或实验探究等高风险内容');
  }
  if (Array.isArray(audit?.issues) && audit.issues.some((issue) => issue?.level === 'error' && String(issue?.scope || '').includes(String(question?.question_id || '')))) {
    reasons.push('程序校验发现该题阻断问题');
  }
  return Array.from(new Set(reasons));
}

/**
 * Whole-project audit used after generation. Warnings do not block export;
 * structural errors and failed arithmetic do.
 */
export function auditProject(project) {
  const issues = [];
  const calculations = [];
  const questions = Array.isArray(project?.questions) ? project.questions : [];
  const subject = text(project?.subject, 40);
  if (!subject || subject === '待确认') {
    issues.push({ level: 'error', scope: '文档', message: '学科尚未经用户确认。' });
  }
  if (questions.length === 0) {
    issues.push({ level: 'error', scope: '文档', message: '没有已确认的题目。' });
  }
  let pointsCount = 0;
  let pendingCount = 0;
  let substitutionChecked = 0;
  let substitutionFailed = 0;
  const sources = [];
  questions.forEach((question, index) => {
    const qid = question?.question_id || `q${index + 1}`;
    if (!text(question?.stem, 20)) {
      issues.push({ level: 'error', scope: qid, message: '已确认题目的题干为空。' });
    }
    const knowledgeResult = validateKnowledge(project?.knowledge?.[qid], qid);
    const exampleResult = project?.examples?.[qid]
      ? validateExample(project.examples[qid], qid)
      : { ok: true, output: null, errors: [], warnings: [] };
    const solutionResult = validateSolution(project?.solutions?.[qid], qid);
    for (const [label, result] of [['知识点', knowledgeResult], ['例题', exampleResult], ['解析', solutionResult]]) {
      for (const error of result.errors) issues.push({ level: 'error', scope: `${qid} ${label}`, message: error });
      for (const warning of result.warnings) issues.push({ level: 'warning', scope: `${qid} ${label}`, message: warning });
    }
    const points = knowledgeResult.output?.knowledge_points || [];
    pointsCount += points.length;
    for (const point of points) {
      if (point.status === '待核实') pendingCount += 1;
      sources.push({ question_id: qid, name: point.name, source: point.source, status: point.status });
    }
    const verify = [
      ...(question?.uncertain_fields || []).map((field) => `题干字段待确认：${field}`),
      ...(knowledgeResult.output?.to_verify || []),
      ...(solutionResult.output?.solution?.to_verify || []),
    ];
    for (const item of verify) {
      pendingCount += 1;
      issues.push({ level: 'warning', scope: qid, message: item });
    }
    const arithmetic = auditArithmetic([
      { where: `${qid} 例题答案`, text: exampleResult.output?.example?.answer },
      { where: `${qid} 例题解析`, text: exampleResult.output?.example?.explanation },
      { where: `${qid} 最终答案`, text: solutionResult.output?.solution?.final_answer },
      ...(solutionResult.output?.solution?.steps || []).flatMap((step) => [
        { where: `${qid} 解析第 ${step.step} 步`, text: step.content },
        { where: `${qid} 解析第 ${step.step} 步依据`, text: step.reason },
      ]),
    ]);
    calculations.push(...arithmetic.checked.map((entry) => ({ ...entry, question_id: qid })));
    for (const failure of arithmetic.failures) {
      const message = `${failure.message}（${failure.where}）`;
      if (!issues.some((issue) => issue.level === 'error' && issue.message.includes(failure.equation))) {
        issues.push({ level: 'error', scope: qid, message });
      }
    }
    const substitution = auditAnswerSubstitution(question, solutionResult.output);
    substitutionChecked += substitution.checked;
    substitutionFailed += substitution.failures.length;
    for (const failure of substitution.failures) {
      if (!issues.some((issue) => issue.level === 'error' && issue.message.includes(failure.equation))) {
        issues.push({ level: 'error', scope: qid, message: `答案回代验算不一致：${failure.message}` });
      }
    }
    calculations.push(...substitution.failures.map((failure) => ({
      where: `${qid} 答案回代`,
      equation: failure.equation,
      left: failure.leftValue,
      right: failure.rightValue,
      ok: false,
      question_id: qid,
    })));
  });
  const errors = issues.filter((issue) => issue.level === 'error');
  const warnings = issues.filter((issue) => issue.level === 'warning');
  return {
    status: errors.length > 0 ? 'failed' : (warnings.length > 0 || pendingCount > 0) ? 'needs_review' : 'passed',
    blocking: errors.length > 0,
    issues,
    stats: {
      questions: questions.length,
      knowledge_points: pointsCount,
      pending_items: pendingCount,
      arithmetic_checked: calculations.length,
      arithmetic_failed: calculations.filter((entry) => !entry.ok).length,
      substitution_checked: substitutionChecked,
      substitution_failed: substitutionFailed,
    },
    calculations,
    sources,
    scope: '程序仅检查 JSON 结构、明确的 AI 标注、来源字段防护、简单数值等式与可解析的单变量答案回代；不验证学科结论的真实性，也不替代独立人工复核。',
  };
}

export function describeValidationError(error) {
  return shortError(error, 300);
}
