import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  auditAnswerSubstitution, auditArithmetic, auditProject, autoVerificationReasons, parseJsonObject,
  validateExtract, validateExample, validateKnowledge, validateSolution, validateStage, validateVerification,
} from '../server/validate.js';
import { normalizeOcrText } from '../server/ocr.js';
import { sanitizePersonalData } from '../server/util.js';
import { buildJpegPdf } from '../server/pdf.js';
import { buildRepairPrompt, buildStagePrompt, buildVerifyPrompt, STAGES } from '../server/prompts.js';

const question = {
  question_id: 'q1', question_number: '3', question_type: '解答题', stem: '计算 2 + 3。',
  options: [], given: [], target: '求和', score: 5, uncertain_fields: [], raw_ocr: '计算 2 + 3。',
};

test('JSON parser accepts a fenced object with surrounding text', () => {
  assert.deepEqual(parseJsonObject('说明\n```json\n{"answer": 5, "note": "x } y"}\n```\n结束'), { answer: 5, note: 'x } y' });
  assert.equal(parseJsonObject('not json'), null);
});

test('OCR normalisation removes CJK spacing but preserves line breaks', () => {
  assert.equal(normalizeOcrText('班 级 ： 高 一\n数 学 练 习'), '班级：高一\n数学练习');
  assert.equal(normalizeOcrText('cos 30 的 值'), 'cos 30 的值');
});

test('labelled personal data is redacted before model use', () => {
  const cleaned = sanitizePersonalData('姓名：王小明\n学号：20240101\n班级：高一（3）班\n计算 2 + 3。');
  assert.ok(!cleaned.includes('王小明'));
  assert.ok(!cleaned.includes('20240101'));
  assert.ok(cleaned.includes('[已移除]'));
  assert.ok(cleaned.includes('计算 2 + 3。'));
});

test('extraction normalizes schema and removes placeholder options', () => {
  const result = validateExtract({
    document_type: '试卷', subject: '数学',
    questions: [{
      question_id: 'q1', question_number: '1', question_type: '计算题', stem: '计算 12 × 3 + 4。',
      options: ['A. ...', 'B. ...'], given: ['算式：12 × 3 + 4'], target: '计算结果', score: null,
      uncertain_fields: ['分值'], raw_ocr: '1. 计算：12 × 3 + 4。',
    }],
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.output.questions[0].options, []);
  assert.equal(result.output.questions[0].question_id, 'q1');
});

test('extraction rejects a fabricated raw_ocr excerpt', () => {
  const ocrText = '1. 计算 2 + 3。';
  const base = {
    document_type: '试卷', subject: '数学',
    questions: [{
      question_id: 'q1', question_number: '1', question_type: '计算题', stem: '计算 2 + 3。',
      options: [], given: [], target: '计算结果', score: null, uncertain_fields: [], raw_ocr: '2. 计算 5 + 7。',
    }],
  };
  const bad = validateExtract(base, { ocrText });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.some((item) => item.includes('raw_ocr')));
  const good = validateExtract({ ...base, questions: [{ ...base.questions[0], raw_ocr: '1. 计算 2 + 3。' }] }, { ocrText });
  assert.equal(good.ok, true);
});

test('knowledge sources outside the user input are forced to 待核实', () => {
  const result = validateKnowledge({
    question_id: 'q1',
    knowledge_points: [{
      name: '运算顺序', definition: '先乘除后加减。', formula: 'a×b+c=(a×b)+c', conditions: '只有四则运算',
      role_in_question: '确定计算顺序', common_mistakes: ['先加后乘'], source: '人教版七年级上册第 20 页', status: 'confirmed',
    }],
    to_verify: [],
  }, 'q1');
  assert.equal(result.ok, true);
  assert.equal(result.output.knowledge_points[0].source, '待核实');
  assert.equal(result.output.knowledge_points[0].status, '待核实');
  assert.ok(result.output.to_verify.some((item) => item.includes('来源未能在当前输入中核实')));
  assert.ok(result.warnings.length > 0);
});

test('user-provided sources are preserved', () => {
  const result = validateKnowledge({
    question_id: 'q1',
    knowledge_points: [{
      name: '运算顺序', definition: '先乘除后加减。', formula: '', conditions: '', role_in_question: '',
      common_mistakes: [], source: '用户提供：课堂笔记', status: 'confirmed',
    }],
    to_verify: [],
  }, 'q1');
  assert.equal(result.output.knowledge_points[0].status, 'confirmed');
  assert.equal(result.output.knowledge_points[0].source, '用户提供：课堂笔记');
});

test('knowledge generation requires a complete definition plus a plain-language explanation', () => {
  const point = {
    name: '运算顺序', definition: '先乘除后加减。', formula: 'a×b+c=(a×b)+c', conditions: '只有四则运算',
    role_in_question: '确定计算顺序', common_mistakes: [], source: '待核实', status: '待核实',
  };
  const missing = validateStage('knowledge', { question_id: 'q1', knowledge_points: [point], to_verify: [] }, { question });
  assert.equal(missing.ok, false);
  assert.ok(missing.errors.some((item) => item.includes('plain')));
  assert.ok(missing.errors.some((item) => item.includes('imagery')));

  const withIntuitive = validateStage('knowledge', {
    question_id: 'q1',
    knowledge_points: [{
      ...point,
      plain: '乘除先算、加减后算，就像排队时先来先办。',
      imagery: '把算式想成两条并排的队伍，乘除所在的队伍先走完，再轮到加减。',
    }],
    to_verify: [],
  }, { question });
  assert.equal(withIntuitive.ok, true);
  assert.equal(withIntuitive.output.knowledge_points[0].plain, '乘除先算、加减后算，就像排队时先来先办。');
  assert.equal(withIntuitive.output.knowledge_points[0].imagery, '把算式想成两条并排的队伍，乘除所在的队伍先走完，再轮到加减。');
});

test('AI example title and status are enforced', () => {
  const result = validateExample({
    question_id: 'q1',
    example: {
      title: '教材例题', stem: '计算 3 + 4。', target: '求和', given: ['3 和 4'], answer: '7',
      explanation: '3 + 4 = 7。', status: '真题',
    },
  }, 'q1');
  assert.equal(result.ok, true);
  assert.equal(result.output.example.title, 'AI 生成例题');
  assert.equal(result.output.example.status, '待核实');
  assert.ok(result.warnings.some((item) => item.includes('AI 生成例题')));
});

test('solution keeps ordered steps and rejects a wrong explicit equality', () => {
  const good = validateSolution({
    question_id: 'q1',
    solution: {
      knowledge_points: ['加法'], formulas: ['a + b = c'],
      brief_steps: ['2 和 3 相加得 5。'],
      steps: [{ step: 1, content: '2 + 3 = 5。', reason: '加法定义' }],
      final_answer: '5', common_mistakes: [], to_verify: [],
    },
  }, 'q1');
  assert.equal(good.ok, true);
  assert.deepEqual(good.output.solution.steps.map((step) => step.step), [1]);

  const wrong = validateStage('solution', {
    question_id: 'q1',
    solution: {
      knowledge_points: [], formulas: [], brief_steps: ['2 和 3 相加。'], steps: [{ step: 1, content: '2 + 3 = 6。', reason: '错误等式' }],
      final_answer: '6', common_mistakes: [], to_verify: [],
    },
  }, { question });
  assert.equal(wrong.ok, false);
  assert.ok(wrong.errors.some((item) => item.includes('计算验算不一致')));
});

test('arithmetic checker ignores symbolic equations and catches numeric mistakes', () => {
  assert.equal(auditArithmetic([{ where: 't', text: 'AB^2 = 3^2 + 4^2 = 5^2' }]).status, 'not_applicable');
  assert.equal(auditArithmetic([{ where: 't', text: '2x + 5 = 17' }]).status, 'not_applicable');
  assert.equal(auditArithmetic([{ where: 't', text: '3^2 + 4^2 = 5^2' }]).status, 'passed');
  assert.equal(auditArithmetic([{ where: 't', text: '2 + 3 = 6' }]).status, 'failed');
  assert.equal(auditArithmetic([{ where: 't', text: '2 + 3 = 5；3 × 4 = 12。' }]).checked.length, 2);
});

test('whole-project audit flags structural failure but permits labelled pending review', () => {
  const knowledge = {
    question_id: 'q1',
    knowledge_points: [{
      name: '加法', definition: '合并两个数。', formula: 'a+b', conditions: '本题', role_in_question: '求和',
      common_mistakes: [], source: '待核实', status: '待核实',
    }],
    to_verify: [],
  };
  const example = {
    question_id: 'q1',
    example: { title: 'AI 生成例题', stem: '计算 4+5。', target: '求和', given: ['4 和 5'], answer: '9', explanation: '4+5=9。', status: 'AI 生成' },
  };
  const solution = {
    question_id: 'q1',
    solution: {
      knowledge_points: ['加法'], formulas: [], steps: [{ step: 1, content: '2+3=5。', reason: '加法定义' }],
      final_answer: '5', common_mistakes: [], to_verify: [],
    },
  };
  const project = { subject: '数学', documentType: '试卷', questions: [question], knowledge: { q1: knowledge }, examples: { q1: example }, solutions: { q1: solution } };
  const audit = auditProject(project);
  assert.equal(audit.status, 'needs_review');
  assert.equal(audit.blocking, false);
  assert.equal(audit.stats.arithmetic_checked, 2);
  project.questions = [{ ...question, stem: '' }];
  assert.equal(auditProject(project).blocking, true);
});

test('all role prompts require strict JSON and key safety labels', () => {
  for (const stage of STAGES) {
    const prompt = buildStagePrompt(stage, stage === 'extract' ? { ocrText: '计算 2 + 3。' } : { question, subject: '数学', documentType: '试卷' });
    assert.ok(prompt.system.includes('只输出一个合法 JSON 对象'));
    assert.ok(prompt.system.includes('不得编造'));
  }
  assert.ok(buildStagePrompt('example', { question, subject: '数学', documentType: '试卷' }).system.includes('AI 生成例题'));
  assert.ok(buildStagePrompt('knowledge', { question, subject: '数学', documentType: '试卷' }).system.includes('待核实'));
});

test('PDF builder writes a valid multi-page PDF with the expected object count', async () => {
  const jpeg = await readFile(new URL('./fixtures/page.jpg', import.meta.url));
  const dataUrl = `data:image/jpeg;base64,${jpeg.toString('base64')}`;
  const pdf = buildJpegPdf([{ dataUrl }, { dataUrl }], { title: 'Test report' });
  assert.equal(pdf.subarray(0, 8).toString('latin1'), '%PDF-1.4');
  const text = pdf.toString('latin1');
  assert.ok(text.includes('/Type /Pages /Count 2'));
  assert.ok(text.includes('/MediaBox [0 0 595.28 841.89]'));
  assert.ok(text.includes('%%EOF'));
  const xref = /startxref\n(\d+)\n%%EOF/.exec(text);
  assert.ok(xref);
  assert.equal(text.slice(Number(xref[1]), Number(xref[1]) + 4), 'xref');
});

test('numeric back-substitution accepts correct roots and catches wrong final answers', () => {
  const linear = {
    solution: {
      final_answer: 'x = 6',
      steps: [{ step: 1, content: '2x + 5 = 17', reason: '原方程' }, { step: 2, content: 'x = 6', reason: '两边同除 2' }],
    },
  };
  const passed = auditAnswerSubstitution({ stem: '解方程 2x + 5 = 17。', given: [] }, linear);
  assert.equal(passed.status, 'passed');
  assert.ok(passed.checked >= 2);

  const wrong = auditAnswerSubstitution({ stem: '解方程 2x + 5 = 17。', given: [] }, {
    solution: { ...linear.solution, final_answer: 'x = 5' },
  });
  assert.equal(wrong.status, 'failed');
  assert.ok(wrong.failures.some((item) => item.message.includes('不相等')));

  const quadratic = auditAnswerSubstitution({ stem: '解方程 x^2 - 5x + 6 = 0。' }, {
    solution: { final_answer: 'x = 2 或 x = 3', steps: [{ step: 1, content: '(x - 2)(x - 3) = 0', reason: '因式分解' }] },
  });
  assert.equal(quadratic.status, 'not_applicable');

  const noAssignment = auditAnswerSubstitution({ stem: '求斜边长度。' }, {
    solution: { final_answer: '5', steps: [{ step: 1, content: '3^2 + 4^2 = 5^2', reason: '勾股定理' }] },
  });
  assert.equal(noAssignment.status, 'not_applicable');
});

test('solution validation rejects a wrong back-substituted final answer', () => {
  const result = validateStage('solution', {
    question_id: 'q1', solution: {
      knowledge_points: ['一元一次方程'], formulas: [], brief_steps: ['移项', '求解'],
      steps: [{ step: 1, content: '2x + 5 = 17', reason: '原方程' }, { step: 2, content: 'x = 5', reason: '错误求解' }],
      final_answer: 'x = 5', common_mistakes: [], to_verify: [],
    },
  }, { question: { ...question, stem: '解方程 2x + 5 = 17。', target: '求 x' } });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((item) => item.includes('答案回代验算不一致')));
});

test('independent verification schema normalizes issues and rejects invalid shapes', () => {
  const good = validateVerification({
    question_id: 'q1', verdict: 'revise',
    checks: { answer_consistent: true, conditions_complete: false, steps_sound: true, brief_steps_consistent: true },
    issues: [{ severity: 'warning', message: '函数定义域需要补充。' }], summary: '补一个条件。',
  }, 'q1');
  assert.equal(good.ok, true);
  assert.equal(good.output.verdict, 'revise');
  assert.equal(good.output.issues[0].severity, 'warning');

  const bad = validateVerification({ question_id: 'q1', verdict: 'maybe', checks: {}, issues: 'none' }, 'q1');
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.length >= 3);

  const contradictory = validateVerification({
    question_id: 'q1', verdict: 'pass',
    checks: { answer_consistent: false, conditions_complete: true, steps_sound: true, brief_steps_consistent: true },
    issues: [{ severity: 'error', message: '最终答案与步骤不一致。' }], summary: '',
  }, 'q1');
  assert.equal(contradictory.ok, true);
  assert.equal(contradictory.output.verdict, 'revise');
});

test('auto review gate skips simple arithmetic and triggers only on concrete risk signals', () => {
  const simple = {
    question: { question_id: 'q1', question_type: '计算题', stem: '计算 12 × 3 + 4。', target: '计算结果', uncertain_fields: [] },
    solution: { solution: { to_verify: [], final_answer: '40', steps: [{ step: 1, content: '12 × 3 = 36', reason: '乘法' }] } },
  };
  assert.deepEqual(autoVerificationReasons(simple.question, simple.solution, { issues: [] }), []);

  const equation = { question: { ...simple.question, question_type: '解方程题', stem: '解方程 x + 1 = 2。' }, solution: simple.solution };
  assert.deepEqual(autoVerificationReasons(equation.question, equation.solution, { issues: [] }), [], 'ordinary equations use local back-substitution instead of a paid review');
  const geometry = { question: { ...simple.question, question_type: '几何计算题', stem: '求直角三角形的斜边。' }, solution: simple.solution };
  assert.ok(autoVerificationReasons(geometry.question, geometry.solution, { issues: [] }).some((item) => item.includes('几何')));

  const uncertain = { question: { ...simple.question, uncertain_fields: ['题干中的符号'] }, solution: { solution: { ...simple.solution.solution, to_verify: ['角度单位'] } } };
  const reasons = autoVerificationReasons(uncertain.question, uncertain.solution, { issues: [{ level: 'error', scope: 'q1', message: '程序错误' }] });
  assert.ok(reasons.length >= 3);
});

test('verification prompt is compact, source-safe and requests structured issues', () => {
  const prompt = buildVerifyPrompt({
    subject: '数学', documentType: '试卷',
    question: { ...question, stem: '解方程 2x + 5 = 17。', target: '求 x' },
    knowledge: { knowledge_points: [{ name: '一元一次方程', definition: '...', formula: 'ax+b=0', conditions: 'a≠0' }] },
    solution: { final_answer: 'x = 6', steps: [{ step: 1, content: '2x + 5 = 17', reason: '原方程' }], brief_steps: ['移项', '求解'] },
  });
  assert.ok(prompt.system.includes('不重写全文'));
  assert.ok(prompt.system.includes('brief_steps'));
  assert.equal(prompt.maxTokens, undefined, 'verification leaves the output cap to the model default');
  assert.deepEqual(prompt.reasoningPreference, ['low', 'minimal', 'off']);
});

test('text stages let the model finish long output instead of enforcing small caps', () => {
  for (const stage of STAGES) {
    const prompt = buildStagePrompt(stage, stage === 'extract'
      ? { ocrText: '一、计算题\n1. 计算 2 + 3。\n2. 计算 4 + 5。' }
      : { question, subject: '数学', documentType: '试卷' });
    assert.equal(prompt.maxTokens, undefined, `${stage} does not cap the output budget`);
  }
  const verify = buildVerifyPrompt({
    question, subject: '数学', documentType: '试卷',
    knowledge: { knowledge_points: [] },
    solution: { final_answer: '5', steps: [{ step: 1, content: '2 + 3 = 5', reason: '加法' }] },
  });
  assert.equal(verify.maxTokens, undefined, 'verification does not stop at 1.8k tokens');
  const repair = buildRepairPrompt(
    buildStagePrompt('solution', { question, subject: '数学', documentType: '试卷' }),
    '{"solution":{"final_answer":"5"}}',
    ['solution 缺少字段 steps。'],
  );
  assert.equal(repair.maxTokens, undefined, 'structural repair keeps the same uncapped budget');
});

test('solution no longer asks the model to repeat knowledge names and formulas', () => {
  const prompt = buildStagePrompt('solution', { question, subject: '数学', documentType: '试卷' });
  assert.equal(prompt.system.includes('"knowledge_points"'), false);
  assert.equal(prompt.system.includes('"formulas"'), false);
  const result = validateSolution({
    question_id: 'q1',
    solution: {
      brief_steps: ['2 和 3 相加得 5。'],
      steps: [{ step: 1, content: '2 + 3 = 5。', reason: '加法定义' }],
      final_answer: '5', common_mistakes: [], to_verify: [],
    },
  }, 'q1');
  assert.equal(result.ok, true);
  assert.equal('knowledge_points' in result.output.solution, false);
  assert.equal('formulas' in result.output.solution, false);
});

test('stage inputs embed compact JSON to save tokens', () => {
  const knowledge = buildStagePrompt('knowledge', { question, subject: '数学', documentType: '试卷' });
  assert.ok(knowledge.user.includes('{"subject":"数学"'), 'question block is compact JSON');
  assert.equal(knowledge.user.includes('\n  "subject"'), false);
  const solution = buildStagePrompt('solution', {
    question, subject: '数学', documentType: '试卷',
    knowledge: { knowledge_points: [{ name: '加法', definition: '把两个数合起来。', formula: 'a + b = c', conditions: '均为数' }] },
  });
  assert.ok(solution.user.includes('{"knowledge_points":['), 'knowledge block is compact JSON');
});

test('stage reasoning preferences keep extraction low and raise solution to medium', () => {
  assert.ok(buildStagePrompt('extract', { ocrText: '2 + 3' }).reasoningPreference.includes('low'));
  assert.equal(buildStagePrompt('solution', { question, subject: '数学', documentType: '试卷' }).reasoningPreference[0], 'medium');
});
