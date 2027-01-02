import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGold, scoreExtractionBenchmark, valueMatches } from '../benchmark/extraction/scorer.mjs';

function perfectPredictions(gold) {
  return {
    model: 'synthetic/perfect',
    reasoning: 'test',
    predictions: gold.documents.map((document) => ({
      id: document.id,
      records: [{
        record_key: 'document',
        fields: Object.fromEntries(gold.contract.fields.map((field) => {
          const expected = document.expected[field.id] || { value: null };
          if (expected.value == null) return [field.id, { status: 'not_mentioned', value: null, source_quote: null, sources: [] }];
          const quotes = Array.isArray(expected.quotes) ? expected.quotes : [expected.quote];
          return [field.id, {
            status: 'found',
            value: expected.value,
            source_quote: quotes[0],
            source_location: { block_id: 'b1' },
            sources: quotes.map((quote) => ({ source_quote: quote, source_location: { block_id: 'b1' } })),
          }];
        })),
      }],
    })),
  };
}

test('gold extraction benchmark loads three papers and scores a synthetic perfect prediction set', async () => {
  const gold = await loadGold();
  assert.equal(gold.documents.length, 3);
  assert.equal(gold.contract.fields.length, 9);
  assert.ok(gold.documents.every((document) => document.text.includes('##')));
  assert.equal(gold.documents[0].expected.sample_size.value, 240);
  assert.equal(gold.documents[1].expected.funding.value, null);
  assert.equal(gold.documents[2].expected.authors.value, null);
  const report = scoreExtractionBenchmark(gold, perfectPredictions(gold));
  assert.equal(report.summary.field_recall, 1);
  assert.equal(report.summary.grounded_field_recall, 1);
  assert.equal(report.summary.numeric_errors, 0);
  assert.equal(report.summary.citation_verifiability_rate, 1);
  assert.equal(report.summary.fabricated_fields, 0);
  assert.equal(report.summary.not_mentioned_accuracy, 1);
  assert.equal(report.summary.expected_fields, 24);
  assert.equal(report.summary.not_mentioned_total, 3);
  assert.equal(report.summary.numeric_fields_expected, 3);
});

test('the scorer counts a wrong number, unverifiable quote and fabricated not-mentioned field separately', async () => {
  const gold = await loadGold();
  const predictions = perfectPredictions(gold);
  const first = predictions.predictions[0].records[0].fields;
  first.sample_size.value = 250;
  first.paper_title.source_quote = '原文中不存在的标题引用';
  first.paper_title.sources = [{ source_quote: '原文中不存在的标题引用' }];
  const second = predictions.predictions[1].records[0].fields;
  second.funding = { status: 'found', value: '国家自然科学基金', source_quote: '国家自然科学基金', sources: [{ source_quote: '国家自然科学基金' }] };
  const report = scoreExtractionBenchmark(gold, predictions);
  assert.equal(report.summary.numeric_errors, 1);
  assert.equal(report.summary.fabricated_fields, 2, 'the wrong sample size and fabricated funding field');
  assert.equal(report.summary.matched_fields, 23);
  assert.ok(report.summary.field_recall < 1);
  assert.ok(report.summary.citation_verifiability_rate < 1);
  assert.equal(report.summary.not_mentioned_accuracy, 0.6667);
  const paper1 = report.documents.find((item) => item.id === 'paper-01');
  assert.equal(paper1.field_details.find((item) => item.field_id === 'sample_size').numeric_error, true);
  assert.equal(paper1.field_details.find((item) => item.field_id === 'paper_title').grounded, false);
});

test('value matching normalizes whitespace/punctuation, numbers and order-insensitive list items', () => {
  assert.equal(valueMatches({ type: 'text' }, '随机 对照实验', '随机对照实验。'), true);
  assert.equal(valueMatches({ type: 'number' }, 240, 240), true);
  assert.equal(valueMatches({ type: 'number' }, 240, 250), false);
  assert.equal(valueMatches({ type: 'list' }, ['甲', '乙'], ['乙', '甲']), true);
  assert.equal(valueMatches({ type: 'list' }, ['甲', '乙'], ['甲', '丙']), false);
  assert.equal(valueMatches({ type: 'date' }, '2025-03-18', '2025/03/18'), true);
});
