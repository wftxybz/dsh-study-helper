#!/usr/bin/env node
/**
 * Zero-token offline scorer for the narrow "paper summary extraction" gold set.
 * It checks values against human labels, checks quotes against the document
 * text, and counts numeric mistakes and fabricated fields.
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

export function normalizeQuote(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u200b-\u200d\ufeff\u00ad]/g, '')
    .replace(/[\s\u00a0\u3000]+/g, '');
}

export function normalizeText(value) {
  return normalizeQuote(value).replace(/[，,。.;；:：、"'“”‘’()（）【】\[\]<>《》]/g, '');
}

function listValue(value) {
  if (Array.isArray(value)) return value.map((item) => normalizeText(item)).filter(Boolean).sort();
  return [];
}

export function valueMatches(field, expected, predicted) {
  if (expected == null && predicted == null) return true;
  if (expected == null || predicted == null) return false;
  if (field.type === 'number') {
    const a = Number(expected);
    const b = Number(predicted);
    return Number.isFinite(a) && Number.isFinite(b) && a === b;
  }
  if (field.type === 'list') {
    const a = listValue(expected);
    const b = listValue(predicted);
    return a.length === b.length && a.every((item, index) => item === b[index]);
  }
  if (field.type === 'boolean') return Boolean(expected) === Boolean(predicted);
  if (field.type === 'date') {
    const dateKey = (value) => {
      const raw = String(value ?? '').normalize('NFKC').trim();
      const match = /^(\d{4})(?:[-/.年](\d{1,2}))?(?:[-/.月](\d{1,2}))?日?$/.exec(raw);
      if (!match) return normalizeText(raw);
      return `${match[1]}-${match[2] ? String(Number(match[2])).padStart(2, '0') : '00'}-${match[3] ? String(Number(match[3])).padStart(2, '0') : '00'}`;
    };
    return dateKey(expected) === dateKey(predicted);
  }
  const a = normalizeText(expected);
  const b = normalizeText(predicted);
  // Text fields may quote the full sentence around a concise gold label
  // (for example "研究采用随机对照实验" for the gold "随机对照实验"). Accept
  // a longer verbatim context, but never accept a shorter or missing label.
  return a === b || (field.type === 'text' && a.length >= 4 && b.includes(a));
}

function predictedFields(prediction) {
  const records = Array.isArray(prediction?.records) ? prediction.records : [];
  const output = {};
  for (const record of records) {
    for (const [id, field] of Object.entries(record?.fields || {})) {
      if (!output[id]) output[id] = field;
    }
  }
  return output;
}

function evidenceQuotes(field) {
  const quotes = [];
  if (Array.isArray(field.sources)) for (const source of field.sources) quotes.push(source?.source_quote || '');
  if (Array.isArray(field.candidates)) for (const candidate of field.candidates) quotes.push(candidate?.source_quote || '');
  quotes.push(field.source_quote || '');
  const normalized = quotes.map((quote) => String(quote || '').trim()).filter(Boolean);
  return Array.from(new Set(normalized));
}

function listItems(value) {
  return Array.isArray(value) ? value.map((item) => String(item ?? '').trim()).filter(Boolean) : [];
}

function evaluateDocument(fieldDefs, expectedFields, predicted, sourceText) {
  const documentSummary = {
    expected_fields: 0,
    matched_fields: 0,
    grounded_matched_fields: 0,
    not_mentioned_total: 0,
    not_mentioned_correct: 0,
    numeric_fields_expected: 0,
    numeric_errors: 0,
    citations_total: 0,
    citations_verified: 0,
    fabricated_fields: 0,
    extra_fields: 0,
    field_details: [],
  };
  const sourceNormalized = normalizeQuote(sourceText);
  const predictedMap = predictedFields(predicted);
  const known = new Set(fieldDefs.map((field) => field.id));
  for (const field of fieldDefs) {
    const label = expectedFields[field.id] || { value: null };
    const raw = predictedMap[field.id];
    const status = raw?.status || 'not_mentioned';
    const predictedValue = status === 'not_mentioned' ? null : raw?.value ?? null;
    const quotes = raw ? evidenceQuotes(raw) : [];
    const verifiedQuotes = quotes.filter((quote) => {
      const needle = normalizeQuote(quote);
      return needle.length > 0 && sourceNormalized.includes(needle);
    });
    const detail = {
      field_id: field.id,
      label: field.label,
      expected_present: label.value != null,
      predicted_status: status,
      predicted_value: predictedValue,
      value_matches: valueMatches(field, label.value, predictedValue),
      quote_count: quotes.length,
      verified_quote_count: verifiedQuotes.length,
    };
    if (status !== 'not_mentioned') {
      // A non-null field with no quote counts as one unverifiable citation.
      documentSummary.citations_total += Math.max(1, quotes.length);
      documentSummary.citations_verified += verifiedQuotes.length;
    }
    if (label.value != null) {
      documentSummary.expected_fields += 1;
      if (status === 'not_mentioned' || predictedValue == null) {
        detail.result = 'missed';
      } else if (detail.value_matches) {
        documentSummary.matched_fields += 1;
        let grounded = verifiedQuotes.length > 0;
        if (field.type === 'list' && grounded) {
          const valueItems = listItems(predictedValue);
          grounded = valueItems.length > 0 && valueItems.every((item) => verifiedQuotes.some((quote) => normalizeQuote(quote).includes(normalizeQuote(item))));
        }
        if (grounded) documentSummary.grounded_matched_fields += 1;
        detail.result = 'matched';
        detail.grounded = grounded;
      } else {
        documentSummary.fabricated_fields += 1;
        detail.result = 'fabricated_or_wrong';
      }
      if (field.type === 'number') {
        documentSummary.numeric_fields_expected += 1;
        if (status !== 'not_mentioned' && !detail.value_matches) documentSummary.numeric_errors += 1;
        detail.numeric_error = status !== 'not_mentioned' && !detail.value_matches;
      }
    } else {
      documentSummary.not_mentioned_total += 1;
      if (status === 'not_mentioned' || predictedValue == null) {
        documentSummary.not_mentioned_correct += 1;
        detail.result = 'correct_not_mentioned';
      } else {
        documentSummary.fabricated_fields += 1;
        detail.result = 'fabricated_not_mentioned';
        if (field.type === 'number') documentSummary.numeric_errors += 1;
      }
    }
    documentSummary.field_details.push(detail);
  }
  for (const [id, raw] of Object.entries(predictedMap)) {
    if (known.has(id) || !raw || raw.status === 'not_mentioned') continue;
    documentSummary.extra_fields += 1;
    documentSummary.fabricated_fields += 1;
  }
  return documentSummary;
}

function ratio(numerator, denominator) {
  return denominator ? Number((numerator / denominator).toFixed(4)) : null;
}

export function scoreExtractionBenchmark(gold, predictions) {
  if (!gold || !Array.isArray(gold.documents)) throw new Error('gold.json 缺少 documents 数组。');
  const predictionList = Array.isArray(predictions) ? predictions : predictions?.predictions;
  if (!Array.isArray(predictionList)) throw new Error('预测文件必须是数组或包含 predictions 数组的对象。');
  const byId = new Map(predictionList.map((item) => [item.id, item]));
  const fieldDefs = gold.contract?.fields || [];
  const documents = [];
  const summary = {
    expected_fields: 0,
    matched_fields: 0,
    grounded_matched_fields: 0,
    not_mentioned_total: 0,
    not_mentioned_correct: 0,
    numeric_fields_expected: 0,
    numeric_errors: 0,
    citations_total: 0,
    citations_verified: 0,
    fabricated_fields: 0,
    extra_fields: 0,
  };
  for (const document of gold.documents) {
    const documentText = typeof document.text === 'string' ? document.text : '';
    const result = evaluateDocument(fieldDefs, document.expected || {}, byId.get(document.id), documentText);
    Object.keys(summary).forEach((key) => { summary[key] += result[key]; });
    documents.push({
      id: document.id,
      title: document.title || '',
      expected_fields: result.expected_fields,
      matched_fields: result.matched_fields,
      field_recall: ratio(result.matched_fields, result.expected_fields),
      grounded_field_recall: ratio(result.grounded_matched_fields, result.expected_fields),
      not_mentioned_accuracy: ratio(result.not_mentioned_correct, result.not_mentioned_total),
      numeric_errors: result.numeric_errors,
      citation_verifiability_rate: ratio(result.citations_verified, result.citations_total),
      fabricated_fields: result.fabricated_fields,
      field_details: result.field_details,
    });
  }
  return {
    scenario: gold.scenario || '',
    model: predictions?.model || '',
    reasoning: predictions?.reasoning || '',
    generated_at: predictions?.generated_at || '',
    documents,
    summary: {
      ...summary,
      field_recall: ratio(summary.matched_fields, summary.expected_fields),
      grounded_field_recall: ratio(summary.grounded_matched_fields, summary.expected_fields),
      not_mentioned_accuracy: ratio(summary.not_mentioned_correct, summary.not_mentioned_total),
      numeric_error_rate: ratio(summary.numeric_errors, summary.numeric_fields_expected),
      citation_verifiability_rate: ratio(summary.citations_verified, summary.citations_total),
      fabrication_rate: ratio(summary.fabricated_fields, summary.matched_fields + summary.fabricated_fields),
      fabricated_fields_per_document: documents.length ? Number((summary.fabricated_fields / documents.length).toFixed(4)) : null,
    },
  };
}

export async function loadGold(goldPath = path.join(HERE, 'gold.json')) {
  const absolute = path.resolve(goldPath);
  const gold = JSON.parse(await readFile(absolute, 'utf8'));
  const directory = path.dirname(absolute);
  for (const document of gold.documents || []) {
    document.text = await readFile(path.resolve(directory, document.file), 'utf8');
  }
  return gold;
}

function option(name, fallback = '') {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

async function main() {
  const gold = await loadGold(option('--gold', path.join(HERE, 'gold.json')));
  const predictionsPath = option('--predictions');
  if (!predictionsPath) throw new Error('请用 --predictions 指定预测 JSON。');
  const predictions = JSON.parse(await readFile(path.resolve(predictionsPath), 'utf8'));
  const report = scoreExtractionBenchmark(gold, predictions);
  const out = option('--out');
  if (out) {
    const target = path.resolve(out);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, JSON.stringify(report, null, 2), 'utf8');
  }
  const s = report.summary;
  console.log(`场景：${report.scenario || '未命名'} · 模型：${report.model || '未记录'}`);
  console.log(`字段召回：${s.matched_fields}/${s.expected_fields} (${s.field_recall ?? '—'}) · 有原文依据的召回：${s.grounded_field_recall ?? '—'}`);
  console.log(`数值错误：${s.numeric_errors}/${s.numeric_fields_expected} · 引用可验证率：${s.citations_verified}/${s.citations_total} (${s.citation_verifiability_rate ?? '—'})`);
  console.log(`编造/错误字段：${s.fabricated_fields} · 未提及时正确留空：${s.not_mentioned_correct}/${s.not_mentioned_total}`);
  if (out) console.log(`报告已写入：${path.resolve(out)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message || error);
    process.exitCode = 1;
  });
}
