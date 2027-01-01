import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_SOURCE_CHARS, NOTES_VERSION, runNotes, validateNotesExtraction, validateNotesSummary,
} from '../server/notes.js';
import { buildCustomPrompt, buildReviewPrompt, buildSummaryPrompt } from '../server/notes-prompts.js';

const knowledge = {
  is_knowledge: true,
  classification_reason: '讲解了一元一次方程的定义和求解方法。',
  title: '一元一次方程',
  subject: '数学',
  knowledge_points: [{
    name: '一元一次方程',
    definition: '只含一个未知数，且未知数的次数为 1 的整式方程。',
    key_points: ['一般形式为 ax + b = 0', '两边同除系数时要求 a ≠ 0'],
    formula: 'ax + b = 0',
    conditions: 'a ≠ 0',
    common_mistakes: ['忽略 a ≠ 0 的条件'],
  }],
  example: {
    stem: '解方程 2x + 3 = 7。',
    given: ['2x + 3 = 7'],
    target: '求 x 的值',
    steps: [
      { content: '2x = 7 − 3', reason: '移项' },
      { content: 'x = 4 ÷ 2 = 2', reason: '两边同除以 2' },
    ],
    answer: 'x = 2',
  },
};

const notKnowledge = {
  is_knowledge: false,
  classification_reason: '内容是课堂通知与作业安排，不含学科知识。',
  title: '',
  subject: '待确认',
  knowledge_points: [],
  example: null,
};

const extraction = {
  title: '作业要求提取',
  subject: '数学',
  request: '提取作业要求和截止日期',
  summary: '本次作业为练习册第 12 页，周五放学前提交。',
  sections: [
    { heading: '作业内容', content: '完成练习册第 12 页。', bullets: [] },
    { heading: '截止时间', content: '周五放学前。', bullets: [] },
  ],
  unavailable: [],
};

function fakeCtx(outputs) {
  let index = 0;
  const calls = [];
  const llm = {
    async *stream(options) {
      calls.push(options);
      const output = outputs[index++];
      if (output === undefined) throw new Error('unexpected extra model call');
      yield { type: 'text-delta', text: typeof output === 'string' ? output : JSON.stringify(output) };
      yield { type: 'usage', usage: { inputTokens: 10, outputTokens: 10 } };
      yield { type: 'finish', reason: { kind: 'stop' }, requestId: `req-${index}` };
    },
  };
  const ctx = {
    get(name) {
      if (name === 'llm') return llm;
      if (name === 'agentDefaultModel') return { currentSelection: () => ({ provider: 'fake', model: 'fake-model' }) };
      return undefined;
    },
  };
  return { ctx, calls, count: () => index };
}

// ---- deterministic validation ----

test('knowledge summary is normalized and the example is forced to AI-generated', () => {
  const result = validateNotesSummary({
    ...knowledge,
    example: { ...knowledge.example, title: '教材例题', status: '真题' },
  });
  assert.equal(result.ok, true);
  assert.equal(result.output.kind, 'knowledge');
  assert.equal(result.output.example.title, 'AI 生成例题');
  assert.equal(result.output.example.status, 'AI 生成');
  assert.equal(result.output.example.steps.length, 2);
  assert.equal(result.output.knowledge_points.length, 1);
});

test('user-chosen subject overrides the model subject', () => {
  const result = validateNotesSummary(knowledge, { subject: '物理' });
  assert.equal(result.ok, true);
  assert.equal(result.output.subject, '物理');
});

test('non-knowledge content needs a reason and produces no points or example', () => {
  const ok = validateNotesSummary(notKnowledge);
  assert.equal(ok.ok, true);
  assert.equal(ok.output.kind, 'not_knowledge');
  assert.deepEqual(ok.output.knowledge_points, []);
  assert.equal(ok.output.example, null);

  const missing = validateNotesSummary({ ...notKnowledge, classification_reason: '' });
  assert.equal(missing.ok, false);
  assert.ok(missing.errors.some((item) => item.includes('classification_reason')));
});

test('knowledge content without an example or with a wrong equality is rejected', () => {
  const noExample = validateNotesSummary({ ...knowledge, example: null });
  assert.equal(noExample.ok, false);
  assert.ok(noExample.errors.some((item) => item.includes('example')));

  const wrong = validateNotesSummary({
    ...knowledge,
    example: {
      ...knowledge.example,
      steps: [{ content: '2 + 3 = 6', reason: '错误等式' }],
      answer: '6',
    },
  });
  assert.equal(wrong.ok, false);
  assert.ok(wrong.errors.some((item) => item.includes('计算验算不一致')));
});

test('custom extraction must contain at least one complete section', () => {
  const ok = validateNotesExtraction(extraction, { subject: '数学', request: '提取作业要求和截止日期' });
  assert.equal(ok.ok, true);
  assert.equal(ok.output.kind, 'custom');
  assert.equal(ok.output.request, '提取作业要求和截止日期');
  assert.equal(ok.output.sections.length, 2);

  const empty = validateNotesExtraction({ ...extraction, sections: [] }, { request: '提取作业要求' });
  assert.equal(empty.ok, false);
  assert.ok(empty.errors.some((item) => item.includes('sections')));

  const blank = validateNotesExtraction({ ...extraction, sections: [{ heading: '作业', content: '', bullets: [] }] });
  assert.equal(blank.ok, false);
});

// ---- prompts ----

test('prompts ask for classification, a labelled original example and an internal review', () => {
  const summary = buildSummaryPrompt({ sourceText: '一元一次方程：ax+b=0', sourceType: '板书', subject: '数学' });
  assert.ok(summary.system.includes('is_knowledge'));
  assert.ok(summary.system.includes('AI 原创例题'));
  assert.ok(summary.user.includes('source_type="板书"'));
  assert.ok(summary.user.includes('用户指定的学科：数学'));

  const custom = buildCustomPrompt({ sourceText: '周五交作业', sourceType: '文本', request: '提取截止时间' });
  assert.ok(custom.system.includes('sections'));
  assert.ok(custom.user.includes('提取截止时间'));

  const review = buildReviewPrompt({ sourceText: '原文内容', sourceType: 'PPT', candidate: knowledge }, 'auto');
  assert.ok(review.system.includes('passed'));
  assert.ok(review.user.includes('待复核文档'));
  assert.ok(review.user.includes('一元一次方程'));
});

// ---- orchestration with a fake model ----

test('knowledge input returns reviewed knowledge points with the example', async () => {
  const fake = fakeCtx([knowledge, { passed: true, issues: [], corrected: null }]);
  const result = await runNotes(fake.ctx, { sourceText: '一元一次方程：形如 ax+b=0（a≠0）的方程。', sourceType: '板书' }, 'auto');
  assert.equal(result.ok, true);
  assert.equal(result.document.kind, 'knowledge');
  assert.equal(result.document.knowledge_points.length, 1);
  assert.equal(result.document.example.status, 'AI 生成');
  assert.equal(result.meta.calls, 2);
  assert.equal(result.meta.engineVersion, NOTES_VERSION);
  assert.equal(fake.calls.length, 2);
  assert.ok(fake.calls[1].system.includes('内容复核'));
  assert.equal('review' in result, false, 'review details are not exposed at the top level');
});

test('non-knowledge input returns a classification instead of a knowledge report', async () => {
  const fake = fakeCtx([notKnowledge, { passed: true, issues: [], corrected: null }]);
  const result = await runNotes(fake.ctx, { sourceText: '下周一交作业，周五下午考试。', sourceType: '文本' }, 'auto');
  assert.equal(result.document.kind, 'not_knowledge');
  assert.deepEqual(result.document.knowledge_points, []);
  assert.equal(result.document.example, null);
  assert.ok(result.document.classification_reason.includes('通知'));
});

test('a review rejection with a corrected document is re-reviewed and accepted', async () => {
  const wrong = { ...knowledge, example: { ...knowledge.example, answer: 'x = 3' } };
  const fixed = { ...knowledge, example: { ...knowledge.example, answer: 'x = 2' } };
  const fake = fakeCtx([
    wrong,
    { passed: false, issues: ['答案与步骤不一致'], corrected: fixed },
    { passed: true, issues: [], corrected: null },
  ]);
  const result = await runNotes(fake.ctx, { sourceText: '一元一次方程。', sourceType: 'PPT' }, 'auto');
  assert.equal(result.document.example.answer, 'x = 2');
  assert.equal(result.meta.calls, 3);
});

test('a failed review blocks the report and does not leak review details in the message', async () => {
  const fake = fakeCtx([
    knowledge,
    { passed: false, issues: ['示例中的内部问题'], corrected: null },
  ]);
  await assert.rejects(
    () => runNotes(fake.ctx, { sourceText: '一元一次方程。', sourceType: '文本' }, 'auto'),
    (error) => error.code === 'NOTES_REVIEW_FAILED' && !error.message.includes('内部问题'),
  );
});

test('the model gets one repair attempt when its JSON fails validation', async () => {
  const fake = fakeCtx(['这不是 JSON', knowledge, { passed: true, issues: [], corrected: null }]);
  const result = await runNotes(fake.ctx, { sourceText: '一元一次方程。', sourceType: '文本' }, 'auto');
  assert.equal(result.document.kind, 'knowledge');
  assert.equal(fake.calls.length, 3);
  assert.ok(fake.calls[1].messages[0].content[0].text.includes('程序校验发现的问题'));
});

test('custom extraction follows the learner request and is reviewed', async () => {
  const fake = fakeCtx([extraction, { passed: true, issues: [], corrected: null }]);
  const result = await runNotes(fake.ctx, {
    sourceText: '本周作业：完成练习册第 12 页，周五放学前交给课代表。',
    sourceType: '文本', subject: '数学', request: '提取作业要求和截止日期',
  }, 'custom');
  assert.equal(result.document.kind, 'custom');
  assert.equal(result.document.title, '作业要求提取');
  assert.equal(result.document.sections.length, 2);
  assert.equal(fake.calls[0].system.includes('按用户要求提取课堂文本中的信息'), true);
});

test('input validation rejects empty text, oversized text and empty extraction requests', async () => {
  const fake = fakeCtx([]);
  await assert.rejects(() => runNotes(fake.ctx, { sourceText: ' ' }, 'auto'), (error) => error.code === 'EMPTY_SOURCE');
  const tooLong = 'a'.repeat(MAX_SOURCE_CHARS + 50);
  await assert.rejects(() => runNotes(fake.ctx, { sourceText: tooLong }, 'auto'), (error) => error.code === 'SOURCE_TOO_LONG');
  await assert.rejects(
    () => runNotes(fake.ctx, { sourceText: '下周一交作业，请按时提交。', request: '' }, 'custom'),
    (error) => error.code === 'EMPTY_REQUEST',
  );
  assert.equal(fake.calls.length, 0);
});
