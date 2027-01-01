import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { answerMatches, markdownReport, scoreBenchmark, scorePrediction, stemSimilarity } from '../benchmark/scorer.mjs';

const dataset = JSON.parse(await readFile(new URL('../benchmark/questions.json', import.meta.url), 'utf8'));

test('benchmark dataset has 30 uniquely identified questions across six categories', () => {
  assert.equal(dataset.length, 30);
  assert.equal(new Set(dataset.map((item) => item.id)).size, 30);
  assert.deepEqual([...new Set(dataset.map((item) => item.category))].sort(), ['代数与函数', '几何', '化学', '物理', '方程', '计算'].sort());
  for (const question of dataset) {
    assert.ok(question.stem.length > 5, question.id);
    assert.ok(Array.isArray(question.expected.final_answers) && question.expected.final_answers.length > 0, question.id);
    assert.ok(Array.isArray(question.expected.required_concepts) && question.expected.required_concepts.length > 0, question.id);
  }
});

test('answer matching normalizes equations, units, fractions and approximations', () => {
  assert.equal(answerMatches('x = 6', ['6']), true);
  assert.equal(answerMatches('5 m/s', ['5m/s']), true);
  assert.equal(answerMatches('0.833333', ['5/6']), true);
  assert.equal(answerMatches('18.84', ['6π', '18.84']), true);
  assert.equal(answerMatches('40平方米', ['40']), false);
  assert.equal(answerMatches('x = 5', ['x = 6']), false);
});

test('stem similarity detects faithful and significantly altered stems', () => {
  assert.equal(stemSimilarity('解方程：2x + 5 = 17。', '解方程：2x + 5 = 17。'), 1);
  assert.ok(stemSimilarity('解方程：2x + 5 = 17。', '解方程 2x+5=17') >= 0.85);
  assert.ok(stemSimilarity('计算 2 + 3。', '求一个长方形的周长。') < 0.2);
});

test('scorer produces a full score for a synthetic perfect prediction set and exposes cost', () => {
  const predictions = dataset.map((question) => {
    const conceptText = question.expected.required_concepts.flat().join(' ');
    const conditionText = question.expected.required_conditions.flat().join(' ');
    return {
      id: question.id,
      extracted_stem: question.stem,
      final_answer: question.expected.final_answers[0],
      knowledge_points: [{ name: conceptText, definition: conditionText, formula: '', conditions: conditionText }],
      steps: [{ step: 1, content: conceptText, reason: conditionText }],
      brief_steps: ['step'],
      to_verify: [],
      calls: 4,
      usage: { inputTokens: 1000, outputTokens: 500, reasoningTokens: 100 },
    };
  });
  const result = scoreBenchmark(dataset, { predictions });
  assert.equal(result.overall.predicted, 30);
  assert.equal(result.overall.final_answer_accuracy, 1);
  assert.equal(result.overall.knowledge_coverage, 1);
  assert.equal(result.overall.condition_completeness, 1);
  assert.equal(result.overall.extraction_accuracy, 1);
  assert.equal(result.overall.error_rate, 0);
  assert.equal(result.overall.mean_calls, 4);
  assert.equal(result.overall.mean_input_tokens, 1000);
  assert.equal(result.overall.mean_output_tokens, 500);
  assert.notEqual(markdownReport(result).indexOf('Final answer accuracy'), -1);
});

test('scorer reports wrong answers, missing conditions and missing predictions', () => {
  const question = dataset.find((item) => item.id === 'phy-01');
  const row = scorePrediction(question, {
    final_answer: '20 m/s',
    knowledge_points: [{ name: '平均速度', definition: 'v=s/t' }],
    steps: [{ step: 1, content: '100 / 20', reason: 'v=s/t' }],
    to_verify: ['单位'],
  });
  assert.equal(row.answer_correct, false);
  assert.equal(row.knowledge_coverage, 1);
  assert.equal(row.condition_completeness, 1);
  assert.equal(row.strict_pass, false);
  const result = scoreBenchmark(dataset, { predictions: [{ id: 'phy-01', final_answer: '20 m/s' }] });
  assert.ok(result.missing_ids.length >= 20);
  assert.equal(result.overall.predicted, 1);
  assert.equal(result.overall.final_answer_error_rate, 1);
  assert.ok(markdownReport(result).includes('Questions needing attention'));
});
