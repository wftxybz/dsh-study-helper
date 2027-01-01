#!/usr/bin/env node
/**
 * Offline scorer for fixed Study Helper predictions.
 *
 * Usage:
 *   node benchmark/scorer.mjs --dataset benchmark/questions.json \
 *     --predictions benchmark/predictions.json [--out benchmark/report]
 *
 * The scorer is deterministic. It never calls a model and consumes no tokens.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export function normalizeText(value) {
  return String(value ?? '').normalize('NFKC').toLowerCase();
}

export function normalizeAnswer(value) {
  let text = normalizeText(value)
    .replace(/^(?:答|答案|final answer)\s*[:：]\s*/i, '')
    .replace(/[。.!！;；]+$/g, '')
    .replace(/\s+/g, '');
  // For a single-variable equation, "x=6" and "6" are the same final value.
  if (/^[a-z]=[+-]?(?:\d+(?:\.\d+)?)(?:\/\d+(?:\.\d+)?)?$/.test(text)) text = text.slice(2);
  return text;
}

function simpleNumber(text) {
  const normalized = normalizeAnswer(text);
  if (/^[+-]?\d+(?:\.\d+)?$/.test(normalized)) return Number(normalized);
  const fraction = /^([+-]?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(normalized);
  if (fraction && Number(fraction[2]) !== 0) return Number(fraction[1]) / Number(fraction[2]);
  return null;
}

export function answerMatches(actual, accepted) {
  const got = normalizeAnswer(actual);
  if (!got) return false;
  for (const candidate of accepted || []) {
    const expected = normalizeAnswer(candidate);
    if (!expected) continue;
    if (got === expected) return true;
    const a = simpleNumber(actual);
    const b = simpleNumber(candidate);
    if (a !== null && b !== null && Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b))) return true;
  }
  return false;
}

function compactForSimilarity(value) {
  return normalizeText(value).replace(/[^\p{L}\p{N}]+/gu, '');
}

export function stemSimilarity(actual, expected) {
  const a = compactForSimilarity(actual);
  const b = compactForSimilarity(expected);
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const bigrams = (text) => {
    const map = new Map();
    for (let index = 0; index < text.length - 1; index += 1) {
      const key = text.slice(index, index + 2);
      map.set(key, (map.get(key) || 0) + 1);
    }
    return map;
  };
  const left = bigrams(a);
  const right = bigrams(b);
  let overlap = 0;
  for (const [key, count] of left) overlap += Math.min(count, right.get(key) || 0);
  return (2 * overlap) / (Math.max(0, a.length - 1) + Math.max(0, b.length - 1));
}

function flattenText(value, parts = []) {
  if (typeof value === 'string') parts.push(value);
  else if (Array.isArray(value)) value.forEach((item) => flattenText(item, parts));
  else if (value && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) {
      if (['status', 'id', 'title'].includes(key)) continue;
      flattenText(entry, parts);
    }
  }
  return parts;
}

export function predictionCorpus(prediction) {
  const parts = [];
  flattenText(prediction?.steps, parts);
  flattenText(prediction?.brief_steps, parts);
  flattenText(prediction?.solution_text, parts);
  flattenText(prediction?.final_answer, parts);
  flattenText(prediction?.knowledge_points, parts);
  flattenText(prediction?.knowledge, parts);
  flattenText(prediction?.to_verify, parts);
  return normalizeText(parts.join('\n')).replace(/\s+/g, '');
}

function keywordGroupsCoverage(groups, corpus) {
  const normalizedGroups = Array.isArray(groups) ? groups : [];
  if (normalizedGroups.length === 0) return { coverage: 1, missing: [] };
  const missing = [];
  let hit = 0;
  for (const group of normalizedGroups) {
    const keywords = (Array.isArray(group) ? group : [group]).map((keyword) => normalizeText(keyword).replace(/\s+/g, '')).filter(Boolean);
    if (keywords.some((keyword) => corpus.includes(keyword))) hit += 1;
    else missing.push(keywords);
  }
  return { coverage: hit / normalizedGroups.length, missing };
}

function usageOf(prediction) {
  const usage = prediction?.usage && typeof prediction.usage === 'object' ? prediction.usage : {};
  const numeric = (value) => Number.isFinite(Number(value)) ? Number(value) : 0;
  return {
    input: numeric(usage.inputTokens ?? usage.input_tokens ?? usage.promptTokens),
    output: numeric(usage.outputTokens ?? usage.output_tokens ?? usage.completionTokens ?? usage.totalTokens),
    reasoning: numeric(usage.reasoningTokens ?? usage.reasoning_tokens),
    calls: numeric(prediction?.calls ?? usage.calls),
    hasUsage: Object.keys(usage).length > 0,
  };
}

export function scorePrediction(question, prediction) {
  const expected = question.expected || {};
  const answerCorrect = answerMatches(prediction?.final_answer, expected.final_answers || []);
  const corpus = predictionCorpus(prediction);
  const concepts = keywordGroupsCoverage(expected.required_concepts, corpus);
  const conditions = keywordGroupsCoverage(expected.required_conditions, corpus);
  let extraction = null;
  if (typeof prediction?.extracted_stem === 'string' && prediction.extracted_stem.trim()) {
    extraction = stemSimilarity(prediction.extracted_stem, question.stem);
  }
  const extractionCorrect = extraction === null ? null : extraction >= 0.85;
  const strictPass = answerCorrect && concepts.coverage === 1 && conditions.coverage === 1 && extractionCorrect !== false;
  const usage = usageOf(prediction);
  return {
    id: question.id,
    category: question.category,
    subject: question.subject,
    answer_correct: answerCorrect,
    extraction_similarity: extraction,
    extraction_correct: extractionCorrect,
    knowledge_coverage: concepts.coverage,
    missing_concepts: concepts.missing,
    condition_completeness: conditions.coverage,
    missing_conditions: conditions.missing,
    strict_pass: strictPass,
    to_verify_count: Array.isArray(prediction?.to_verify) ? prediction.to_verify.length : 0,
    usage,
  };
}

function emptyStats() {
  return {
    total: 0, predicted: 0, extraction_total: 0, extraction_correct: 0,
    answer_correct: 0, knowledge_coverage_sum: 0, condition_completeness_sum: 0,
    strict_pass: 0, answer_error: 0, condition_omission: 0, knowledge_gap: 0,
    error_union: 0,
    to_verify_sum: 0, calls_sum: 0, input_tokens: 0, output_tokens: 0, reasoning_tokens: 0,
    usage_rows: 0,
  };
}

function addStats(stats, row) {
  stats.total += 1;
  if (row.missing_prediction) return;
  stats.predicted += 1;
  if (row.extraction_correct !== null) {
    stats.extraction_total += 1;
    if (row.extraction_correct) stats.extraction_correct += 1;
  }
  if (row.answer_correct) stats.answer_correct += 1;
  else stats.answer_error += 1;
  stats.knowledge_coverage_sum += row.knowledge_coverage;
  stats.condition_completeness_sum += row.condition_completeness;
  if (row.condition_completeness < 1) stats.condition_omission += 1;
  if (row.knowledge_coverage < 1) stats.knowledge_gap += 1;
  if (!row.answer_correct || row.condition_completeness < 1) stats.error_union += 1;
  if (row.strict_pass) stats.strict_pass += 1;
  stats.to_verify_sum += row.to_verify_count;
  stats.calls_sum += row.usage.calls;
  if (row.usage.hasUsage) {
    stats.usage_rows += 1;
    stats.input_tokens += row.usage.input;
    stats.output_tokens += row.usage.output;
    stats.reasoning_tokens += row.usage.reasoning;
  }
}

function formatStats(stats) {
  return {
    questions: stats.total,
    predicted: stats.predicted,
    extraction_accuracy: stats.extraction_total > 0 ? stats.extraction_correct / stats.extraction_total : null,
    final_answer_accuracy: stats.predicted > 0 ? stats.answer_correct / stats.predicted : null,
    knowledge_coverage: stats.predicted > 0 ? stats.knowledge_coverage_sum / stats.predicted : null,
    condition_completeness: stats.predicted > 0 ? stats.condition_completeness_sum / stats.predicted : null,
    strict_pass_rate: stats.predicted > 0 ? stats.strict_pass / stats.predicted : null,
    final_answer_error_rate: stats.predicted > 0 ? stats.answer_error / stats.predicted : null,
    condition_omission_rate: stats.predicted > 0 ? stats.condition_omission / stats.predicted : null,
    knowledge_gap_rate: stats.predicted > 0 ? stats.knowledge_gap / stats.predicted : null,
    error_rate: stats.predicted > 0 ? stats.error_union / stats.predicted : null,
    to_verify_rate: stats.predicted > 0 ? stats.to_verify_sum / stats.predicted : null,
    mean_calls: stats.predicted > 0 ? stats.calls_sum / stats.predicted : null,
    mean_input_tokens: stats.usage_rows > 0 ? stats.input_tokens / stats.usage_rows : null,
    mean_output_tokens: stats.usage_rows > 0 ? stats.output_tokens / stats.usage_rows : null,
    mean_reasoning_tokens: stats.usage_rows > 0 ? stats.reasoning_tokens / stats.usage_rows : null,
    token_rows_provided: stats.usage_rows,
    dataset_questions: stats.total,
  };
}

export function scoreBenchmark(dataset, predictions) {
  const list = Array.isArray(predictions) ? predictions : (Array.isArray(predictions?.predictions) ? predictions.predictions : []);
  const byId = new Map();
  for (const prediction of list) {
    if (prediction && typeof prediction.id === 'string') byId.set(prediction.id, prediction);
  }
  const rows = [];
  const overall = emptyStats();
  const categories = new Map();
  for (const question of dataset) {
    const prediction = byId.get(question.id);
    let row;
    if (!prediction) {
      row = {
        id: question.id, category: question.category, subject: question.subject, missing_prediction: true,
        answer_correct: false, extraction_correct: null, knowledge_coverage: 0, condition_completeness: 0,
        strict_pass: false, to_verify_count: 0, usage: { input: 0, output: 0, reasoning: 0, calls: 0, hasUsage: false },
        missing_concepts: question.expected?.required_concepts || [], missing_conditions: question.expected?.required_conditions || [],
      };
    } else {
      row = scorePrediction(question, prediction);
      row.missing_prediction = false;
    }
    rows.push(row);
    addStats(overall, row);
    if (!categories.has(question.category)) categories.set(question.category, emptyStats());
    addStats(categories.get(question.category), row);
  }
  const extraIds = [...byId.keys()].filter((id) => !dataset.some((question) => question.id === id));
  const categorySummary = Object.fromEntries([...categories.entries()].map(([category, stats]) => [category, formatStats(stats)]));
  return {
    overall: formatStats(overall),
    by_category: categorySummary,
    rows,
    extra_prediction_ids: extraIds,
    missing_ids: rows.filter((row) => row.missing_prediction).map((row) => row.id),
  };
}

function percent(value) {
  return value === null || value === undefined ? '—' : `${(value * 100).toFixed(1)}%`;
}

function numberOrDash(value, digits = 1) {
  return value === null || value === undefined ? '—' : Number(value).toFixed(digits);
}

export function markdownReport(result, meta = {}) {
  const lines = ['# Study Helper benchmark', ''];
  if (meta.model) lines.push(`- Model: \`${meta.model}\``);
  if (meta.date) lines.push(`- Date: ${meta.date}`);
  if (meta.dataset) lines.push(`- Dataset: ${meta.dataset}`);
  lines.push('', '## Overall', '');
  lines.push('| Metric | Value |', '|---|---:|');
  const overall = result.overall;
  lines.push(`| Questions | ${overall.questions} |`);
  lines.push(`| Predictions | ${overall.predicted} |`);
  lines.push(`| Extraction accuracy | ${percent(overall.extraction_accuracy)} |`);
  lines.push(`| Final answer accuracy | ${percent(overall.final_answer_accuracy)} |`);
  lines.push(`| Knowledge coverage | ${percent(overall.knowledge_coverage)} |`);
  lines.push(`| Condition completeness | ${percent(overall.condition_completeness)} |`);
  lines.push(`| Strict pass rate | ${percent(overall.strict_pass_rate)} |`);
  lines.push(`| Final answer error rate | ${percent(overall.final_answer_error_rate)} |`);
  lines.push(`| Condition omission rate | ${percent(overall.condition_omission_rate)} |`);
  lines.push(`| Error rate (answer error or omitted condition) | ${percent(overall.error_rate)} |`);
  lines.push(`| Mean model calls / question | ${numberOrDash(overall.mean_calls)} |`);
  lines.push(`| Mean input tokens / question | ${numberOrDash(overall.mean_input_tokens, 0)} |`);
  lines.push(`| Mean output tokens / question | ${numberOrDash(overall.mean_output_tokens, 0)} |`);
  lines.push(`| Mean reasoning tokens / question | ${numberOrDash(overall.mean_reasoning_tokens, 0)} |`);
  lines.push('', '## By category', '', '| Category | Questions | Answer accuracy | Knowledge coverage | Condition completeness | Error rate | Mean calls |', '|---|---:|---:|---:|---:|---:|---:|');
  for (const [category, item] of Object.entries(result.by_category)) {
    lines.push(`| ${category} | ${item.questions} | ${percent(item.final_answer_accuracy)} | ${percent(item.knowledge_coverage)} | ${percent(item.condition_completeness)} | ${percent(item.error_rate)} | ${numberOrDash(item.mean_calls)} |`);
  }
  if (result.missing_ids.length) lines.push('', `Missing predictions: ${result.missing_ids.join(', ')}`);
  if (result.extra_prediction_ids.length) lines.push('', `Unknown prediction ids ignored: ${result.extra_prediction_ids.join(', ')}`);
  const failed = result.rows.filter((row) => !row.missing_prediction && !row.strict_pass);
  if (failed.length) {
    lines.push('', '## Questions needing attention', '');
    for (const row of failed) {
      const reasons = [];
      if (!row.answer_correct) reasons.push('wrong final answer');
      if (row.knowledge_coverage < 1) reasons.push('knowledge gap');
      if (row.condition_completeness < 1) reasons.push('condition gap');
      if (row.extraction_correct === false) reasons.push('extraction mismatch');
      lines.push(`- ${row.id}: ${reasons.join(', ')}`);
    }
  }
  lines.push('', 'Error rate counts a question when the final answer is wrong or a required condition group is missing. Knowledge coverage and extraction accuracy are reported separately. Token values are averaged only over predictions that supply usage.', '');
  return lines.join('\n');
}

async function main() {
  const args = process.argv.slice(2);
  const valueOf = (flag) => {
    const index = args.indexOf(flag);
    return index >= 0 ? args[index + 1] : undefined;
  };
  const datasetPath = valueOf('--dataset') || 'benchmark/questions.json';
  const predictionsPath = valueOf('--predictions');
  if (!predictionsPath) {
    console.error('Usage: node benchmark/scorer.mjs --dataset <questions.json> --predictions <predictions.json> [--out <prefix>]');
    process.exitCode = 2;
    return;
  }
  const dataset = JSON.parse(await readFile(datasetPath, 'utf8'));
  const predictions = JSON.parse(await readFile(predictionsPath, 'utf8'));
  const result = scoreBenchmark(dataset, predictions);
  const meta = {
    model: predictions.model || '',
    date: predictions.date || new Date().toISOString(),
    dataset: datasetPath,
  };
  const markdown = markdownReport(result, meta);
  console.log(markdown);
  const outPrefix = valueOf('--out');
  if (outPrefix) {
    const jsonPath = outPrefix.endsWith('.json') ? outPrefix : `${outPrefix}.json`;
    const mdPath = outPrefix.endsWith('.md') ? outPrefix : `${outPrefix}.md`;
    await writeFile(jsonPath, `${JSON.stringify({ meta, ...result }, null, 2)}\n`, 'utf8');
    await writeFile(mdPath, markdown, 'utf8');
    console.log(`\nWrote ${jsonPath} and ${mdPath}`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await main();
}
