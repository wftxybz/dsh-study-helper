import test from 'node:test';
import assert from 'node:assert/strict';
import { runVerification } from '../index.js';

function makeQuestion(index, type = '计算题', stem = '计算 2 + 3。') {
  return {
    question_id: `q${index}`, question_number: String(index), question_type: type, stem,
    options: [], given: [], target: '求解', score: null, uncertain_fields: [], raw_ocr: stem,
  };
}

function makeProject(count, { type = '计算题', stem = '计算 2 + 3。', toVerify = [] } = {}) {
  const questions = Array.from({ length: count }, (_, index) => makeQuestion(index + 1, type, stem));
  const knowledge = {};
  const solutions = {};
  for (const question of questions) {
    knowledge[question.question_id] = { question_id: question.question_id, knowledge_points: [], to_verify: [] };
    solutions[question.question_id] = {
      question_id: question.question_id,
      solution: {
        knowledge_points: [], formulas: [], brief_steps: ['求和'], steps: [{ step: 1, content: '2 + 3 = 5', reason: '加法' }],
        final_answer: '5', common_mistakes: [], to_verify: toVerify,
      },
    };
  }
  return { subject: '数学', documentType: '试卷', questions, results: { knowledge, examples: {}, solutions } };
}

function makeCtx() {
  const calls = [];
  const llm = {
    async listProviders() { return [{ id: 'fake', name: 'Fake' }]; },
    async listModels() { return [{ id: 'fake-model', name: 'Fake Model' }]; },
    async resolveModelInfo() { return { reasoning: { efforts: [{ id: 'off' }, { id: 'low' }, { id: 'medium' }] } }; },
    async *stream(options) {
      calls.push(options);
      const prompt = options.messages?.[0]?.content?.[0]?.text || '';
      const qid = /"question_id":\s*"([^"]+)"/.exec(prompt)?.[1] || 'q1';
      const text = JSON.stringify({
        question_id: qid, verdict: 'pass',
        checks: { answer_consistent: true, conditions_complete: true, steps_sound: true, brief_steps_consistent: true },
        issues: [], summary: '通过',
      });
      yield { type: 'text-delta', index: 0, text };
      yield { type: 'finish', reason: { kind: 'stop' } };
    },
  };
  const ctx = {
    get(name) {
      if (name === 'llm') return llm;
      if (name === 'agentDefaultModel') return { currentSelection: () => ({ provider: 'fake', model: 'fake-model' }) };
      return undefined;
    },
  };
  return { ctx, calls };
}

test('auto verification makes no model call for simple arithmetic without risk signals', async () => {
  const { ctx, calls } = makeCtx();
  const result = await runVerification(ctx, { mode: 'auto', provider: 'fake', model: 'fake-model', project: makeProject(1), audit: { issues: [] } });
  assert.equal(result.calls, 0);
  assert.equal(calls.length, 0);
  assert.deepEqual(result.results, {});
  assert.equal(result.skipped[0].question_id, 'q1');
});

test('auto verification calls the model once for a risky geometry question and validates its JSON', async () => {
  const { ctx, calls } = makeCtx();
  const project = makeProject(1, { type: '几何计算题', stem: '直角三角形两条直角边为 3 和 4，求斜边。' });
  const result = await runVerification(ctx, { mode: 'auto', provider: 'fake', model: 'fake-model', project, audit: { issues: [] } });
  assert.equal(result.calls, 1);
  assert.equal(calls.length, 1);
  assert.equal(result.results.q1.verdict, 'pass');
  assert.equal(calls[0].reasoningEffort, 'low');
  assert.ok(calls[0].messages[0].content[0].text.includes('不重写全文'));
});

test('auto verification caps model calls at three questions and records the rest as skipped', async () => {
  const { ctx, calls } = makeCtx();
  const project = makeProject(5, { type: '几何计算题', stem: '直角三角形两条直角边为 3 和 4，求斜边。' });
  const result = await runVerification(ctx, { mode: 'auto', provider: 'fake', model: 'fake-model', project, audit: { issues: [] } });
  assert.equal(result.calls, 3);
  assert.equal(calls.length, 3);
  assert.equal(Object.keys(result.results).length, 3);
  assert.equal(result.skipped.length, 2);
  assert.ok(result.skipped.every((item) => item.reason.includes('最多 3 题')));
});

test('strict verification checks simple questions too when the user opts in', async () => {
  const { ctx, calls } = makeCtx();
  const result = await runVerification(ctx, { mode: 'strict', provider: 'fake', model: 'fake-model', project: makeProject(2), audit: { issues: [] } });
  assert.equal(result.calls, 2);
  assert.equal(calls.length, 2);
  assert.equal(Object.keys(result.results).length, 2);
});

test('off mode never calls the model', async () => {
  const { ctx, calls } = makeCtx();
  const result = await runVerification(ctx, { mode: 'off', provider: 'fake', model: 'fake-model', project: makeProject(1, { type: '几何计算题' }), audit: { issues: [] } });
  assert.equal(result.calls, 0);
  assert.equal(calls.length, 0);
});
