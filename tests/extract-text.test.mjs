import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { parseExtractDocument } from '../server/document-parse.js';
import { apply } from '../index.js';
import { resolveDocType, publicDocTypes, defaultTargetFor, DEFAULT_DOC_TYPE, DOC_TYPES } from '../server/extract-doctypes.js';
import { FINAL_EXTRACT_TEXT_MERGE_GUIDE, UNIFIED_EXTRACT_TEXT_PROMPT, buildExtractTextPrompt } from '../server/extract-text-prompts.js';
import {
  EXTRACT_TEXT_MAX_TOKENS,
  MAX_MERGE_INPUT_CHARS,
  MAX_TEXT_ATTEMPTS,
  isMissingExtractText,
  mergeExtractTextChunks,
  parseExtractTextSections,
  renderExtractText,
  runConsolidateExtractText,
  runExtractText,
} from '../server/extract-text.js';

const TYPE_UNIQUE_FIELD = {
  J: '可引用原句',
  D: '章节骨架',
  C: '阶段性/差异点',
  R: '数据口径',
  N: '报纸名',
  S: '标准号',
  P: '专利号',
  G: '一句话概括',
};

function fakeCtx(outputs) {
  const queue = Array.isArray(outputs) ? outputs.slice() : [];
  const calls = [];
  const llm = {
    async *stream(options) {
      calls.push(options);
      const next = queue.shift();
      if (next === undefined) throw new Error('unexpected extra model call');
      if (next instanceof Error) throw next;
      const output = typeof next === 'function' ? next(options) : next;
      yield { type: 'text-delta', text: String(output ?? '') };
      yield { type: 'usage', usage: { inputTokens: 20, outputTokens: 10 } };
      yield { type: 'finish', reason: { kind: 'stop' }, requestId: `req-${calls.length}` };
    },
    async resolveModelInfo() {
      return {
        provider: 'fake', model: 'fake-vision', inputModalities: ['text', 'image'],
        reasoning: { efforts: [{ id: 'off' }, { id: 'low' }, { id: 'high' }], defaultEffort: 'high' },
      };
    },
  };
  const ctx = {
    get(name) {
      if (name === 'llm') return llm;
      if (name === 'agentDefaultModel') return { currentSelection: () => ({ provider: 'fake', model: 'fake-vision' }) };
      return undefined;
    },
  };
  return { ctx, calls };
}

async function makeDocument(text, name = 'paper.md') {
  const document = await parseExtractDocument({}, { name, dataBase64: Buffer.from(text).toString('base64') });
  document.confirmed_at = new Date().toISOString();
  return document;
}

function answerFor(entry, overrides = {}) {
  return entry.fields.map((field) => `- ${field.label}：${overrides[field.label] ?? `${field.label}的测试内容`}`).join('\n');
}

test('the document-type table defaults to journal papers, exposes all types and maps Y to R/Y', () => {
  assert.equal(DEFAULT_DOC_TYPE.code, 'J');
  assert.equal(resolveDocType(undefined).code, 'J');
  assert.equal(resolveDocType('').code, 'J');
  assert.equal(resolveDocType('期刊论文').code, 'J');
  assert.equal(resolveDocType('Y').code, 'R');
  assert.equal(resolveDocType('学位论文(D)').code, 'D');
  assert.equal(resolveDocType('custom').code, 'G');
  assert.deepEqual(publicDocTypes().map((entry) => entry.code), ['J', 'D', 'C', 'R', 'N', 'S', 'P', 'G']);
  assert.equal(defaultTargetFor('J').includes('研究问题'), true);
  assert.throws(() => resolveDocType('电影论文'), (error) => error.code === 'INVALID_DOC_TYPE' && error.status === 400);
});

test('every type keeps the requested field schema and the default J schema stays stable', () => {
  const expected = {
    J: ['研究问题', '理论/概念框架', '研究方法', '数据/样本', '核心发现', '结论与局限', '可引用原句', '待确认'],
    D: ['题目与作者', '摘要要点', '关键词', '章节骨架', '研究问题', '方法/数据', '核心结论', '局限/待确认'],
    C: ['会议信息', '研究问题', '方法/数据', '核心发现', '阶段性/差异点', '待确认'],
    R: ['主题/背景', '数据口径', '关键发现', '证据/原文依据', '建议/结论', '来源/时间', '待确认'],
    N: ['标题', '作者', '报纸名', '日期', '核心观点', '可引用句', '待确认'],
    S: ['标准号', '标准名称', '发布机构', '实施日期', '适用范围', '关键条款', '待确认'],
    P: ['专利名称', '专利号', '申请人', '申请日', '技术要点', '创新点', '待确认'],
    G: ['一句话概括', '按用户提取目标分项抽取', '原文依据', '未找到/待确认'],
  };
  for (const [code, labels] of Object.entries(expected)) {
    const entry = resolveDocType(code);
    assert.deepEqual(entry.fields.map((field) => field.label), labels);
    for (const label of labels) {
      assert.ok(entry.fieldSchema.includes(`- ${label}：`), `${code} fieldSchema must include ${label}`);
    }
  }
  assert.equal(resolveDocType('Y').fields.length, DOC_TYPES.find((entry) => entry.code === 'R').fields.length);
  assert.ok(resolveDocType('G').fields.find((field) => field.label === '原文依据').instruction.includes('最多3条'));
});

test('the single prompt keeps the seven rules, fills all placeholders and locks max_tokens', () => {
  const entry = resolveDocType('J');
  const target = '只看研究方法与样本';
  const prompt = buildExtractTextPrompt({ docType: entry.label, target, fieldSchema: entry.fieldSchema, text: '这里是原文' });
  assert.equal(prompt.maxTokens, EXTRACT_TEXT_MAX_TOKENS);
  assert.equal(prompt.maxTokens, 4096);
  assert.equal(prompt.system.includes('不要输出 JSON'), true);
  for (const phrase of [
    '1. 只基于输入文本，不补充外部知识，不扩写，不写整篇综述，不解题。',
    '2. 按给定字段逐项提取；文本没有就写“未找到”，模糊、缺失或可能 OCR 错误处标 [待确认]。',
    '3. 保留原文中的数字、单位、时间、样本量、限定词和关键概念，不擅自改写口径。',
    '4. 每条关键结论尽量附简短原文依据或位置；没有定位信息就写“依据：原文相关句”。',
    '5. 输出使用轻结构纯文本，不要 JSON、不要代码块、不要客套话。',
    '6. 输入若明显被截断，在末尾注明“输入可能不完整”。',
    '7. 与提取目标无关的内容直接忽略。',
  ]) assert.ok(UNIFIED_EXTRACT_TEXT_PROMPT.includes(phrase), `missing rule: ${phrase}`);
  assert.ok(UNIFIED_EXTRACT_TEXT_PROMPT.includes('8. 输出要精简'));
  assert.ok(UNIFIED_EXTRACT_TEXT_PROMPT.includes('每个字段必须单独一行以“- 字段名：”开头'));
  assert.equal(prompt.user.includes(`文献类型：${entry.label}`), true);
  assert.equal(prompt.user.includes(`提取目标：${target}`), true);
  assert.equal(prompt.user.includes(entry.fieldSchema), true);
  assert.equal(prompt.user.includes('这里是原文'), true);
  assert.equal(prompt.user.includes('{{'), false);
});

test('mock extraction switches field templates for J/D/C/R/N/S/P/G and uses one fixed limit', async () => {
  const document = await makeDocument('# 测试文稿\n\n这是一段用于类型切换测试的正文。');
  const entries = publicDocTypes();
  for (const entry of entries) {
    const fake = fakeCtx([answerFor(entry)]);
    const result = await runExtractText(fake.ctx, {
      document, docType: entry.code, target: '按类型测试提取目标', provider: 'fake', model: 'fake-vision',
    });
    assert.equal(result.ok, true);
    assert.equal(result.logic, 'extract_text');
    assert.equal(result.result.docType, entry.code);
    assert.equal(result.result.docTypeLabel, entry.label);
    assert.deepEqual(result.result.sections.map((section) => section.label), entry.fields.map((field) => field.label));
    assert.equal(result.result.sections.every((section) => section.status === 'found'), true);
    assert.equal(result.result.text.includes('```'), false);
    assert.equal(result.result.text.startsWith(`- ${entry.fields[0].label}：`), true);
    assert.equal(result.result.text.includes('{'), false);
    assert.equal(result.meta.maxTokens, 4096);
    assert.equal(result.meta.calls, 1);
    assert.equal(result.meta.maxAttemptsPerChunk, MAX_TEXT_ATTEMPTS);
    assert.equal(fake.calls.length, 1);
    assert.equal(fake.calls[0].maxTokens, 4096);
    const prompt = fake.calls[0].messages[0].content[0].text;
    assert.ok(prompt.includes(entry.fieldSchema));
    assert.ok(prompt.includes('按类型测试提取目标'));
    for (const [code, label] of Object.entries(TYPE_UNIQUE_FIELD)) {
      if (code === entry.code) assert.ok(prompt.includes(label));
      else assert.equal(prompt.includes(label), false, `${entry.code} prompt must not include ${code}'s ${label}`);
    }
  }
});

test('runExtractText defaults to J with its default target and refuses unknown types or a custom type without a target', async () => {
  const document = await makeDocument('# 默认类型\n\n正文。');
  const entry = resolveDocType('J');
  const fake = fakeCtx([answerFor(entry)]);
  const result = await runExtractText(fake.ctx, { document, provider: 'fake', model: 'fake-vision' });
  assert.equal(result.result.docType, 'J');
  assert.equal(result.result.target, entry.defaultTarget);
  assert.ok(fake.calls[0].messages[0].content[0].text.includes(entry.defaultTarget));

  const noCalls = fakeCtx([]);
  await assert.rejects(
    () => runExtractText(noCalls.ctx, { document, docType: 'G', provider: 'fake', model: 'fake-vision' }),
    (error) => error.code === 'TARGET_REQUIRED' && error.status === 400,
  );
  assert.equal(noCalls.calls.length, 0, 'a missing custom goal must not call the model');

  await assert.rejects(
    () => runExtractText(fakeCtx([]).ctx, { document, docType: '未知类型', provider: 'fake', model: 'fake-vision' }),
    (error) => error.code === 'INVALID_DOC_TYPE' && error.status === 400,
  );
});

test('plain-text parsing handles markdown labels, full-width colons, nested bullets, missing fields and truncation notes', () => {
  const entry = resolveDocType('J');
  const raw = [
    '提取结果',
    '1. **研究问题**：在线学习是否提高成绩？',
    '### 理论/概念框架',
    '- 自我调节学习理论',
    '研究方法: 随机对照实验。',
    '**数据/样本**：《测试报》中的 1200 名高中生，时间范围为 2025 年。',
    '核心发现：',
    '  - 成绩提高 6.5 分。',
    '  - 学习投入增加 2.1 小时。',
    '结论与局限：作者指出样本只来自城市学校。',
    '可引用原句：“平均成绩提高了 6.5 分。”',
    '注：输入可能不完整',
  ].join('\n');
  const parsed = parseExtractTextSections(raw, entry);
  const byLabel = Object.fromEntries(parsed.sections.map((section) => [section.label, section]));
  assert.equal(byLabel['研究问题'].content, '在线学习是否提高成绩？');
  assert.equal(byLabel['理论/概念框架'].content, '- 自我调节学习理论');
  assert.equal(byLabel['研究方法'].content, '随机对照实验。');
  assert.equal(byLabel['核心发现'].content, '- 成绩提高 6.5 分。\n- 学习投入增加 2.1 小时。');
  assert.equal(byLabel['待确认'].status, 'not_found');
  assert.equal(byLabel['待确认'].content, '未找到');
  assert.deepEqual(parsed.notes, ['输入可能不完整']);
  assert.equal(isMissingExtractText('未找到。'), true);
  assert.equal(isMissingExtractText('未找到，但正文另有一句。'), false);
  assert.equal(isMissingExtractText('未找到（摘要未给出具体数据）'), true);
  assert.equal(isMissingExtractText('未找到 [待确认]（摘要在此处截断）'), true);
  assert.equal(isMissingExtractText('未找到明确理论或模型；核心概念包括甲、乙'), false);
  assert.equal(isMissingExtractText('未找到。涉及核心概念包括甲、乙'), false);

  const custom = parseExtractTextSections([
    '一句话概括：一份访谈材料。',
    '按用户提取目标分项抽取：',
    '1. 访谈对象：三位新员工。',
    '2. 主要主题：入职培训。',
    '原文依据：“我觉得培训很有帮助。”',
    '未找到/待确认：[待确认]',
  ].join('\n'), resolveDocType('G'));
  assert.equal(custom.sections[1].content, '1. 访谈对象：三位新员工。\n2. 主要主题：入职培训。');
  assert.equal(custom.sections[3].content, '[待确认]');
});

test('explanatory missing wording marks substantive fields not_found but stays visible in the pending field', () => {
  const entry = resolveDocType('J');
  const parsed = parseExtractTextSections([
    '- 数据/样本：未找到（摘要未提供样本量）',
    '- 核心发现：未找到明确理论或模型；核心概念包括甲、乙',
    '- 待确认：未找到（摘要正文未提供，需核对原件）',
  ].join('\n'), entry);
  const byLabel = Object.fromEntries(parsed.sections.map((section) => [section.label, section]));
  assert.equal(byLabel['数据/样本'].status, 'not_found');
  assert.equal(byLabel['数据/样本'].content, '未找到');
  assert.equal(byLabel['核心发现'].status, 'found');
  assert.equal(byLabel['核心发现'].content, '未找到明确理论或模型；核心概念包括甲、乙');
  assert.equal(byLabel['待确认'].status, 'found');
  assert.ok(byLabel['待确认'].content.includes('摘要正文未提供'));
});

test('parser rejects JSON, empty output and output without any template field so the caller can retry', () => {
  const entry = resolveDocType('J');
  assert.throws(() => parseExtractTextSections('', entry), /空文本/);
  assert.throws(() => parseExtractTextSections('{"研究问题":"测试"}', entry), /JSON/);
  assert.throws(() => parseExtractTextSections('```json\n{"研究问题":"测试"}\n```', entry), /JSON/);
  assert.throws(() => parseExtractTextSections('这是一段没有字段标题的自由回答。', entry), /没有按字段模板/);
});

test('merging parsed chunks removes duplicate field blocks and duplicate lines, preserving first-seen order', () => {
  const entry = resolveDocType('J');
  const chunks = [
    parseExtractTextSections([
      '- 研究问题：问题甲',
      '- 数据/样本：未找到',
      '- 核心发现：',
      '  - 发现一',
      '  - 发现二',
      '- 待确认：[待确认]',
    ].join('\n'), entry),
    parseExtractTextSections([
      '- 研究问题：问题甲',
      '- 核心发现：',
      '  - 发现二',
      '  - 发现三',
      '- 数据/样本：样本乙',
    ].join('\n'), entry),
  ];
  const merged = mergeExtractTextChunks(chunks, entry);
  const byLabel = Object.fromEntries(merged.sections.map((section) => [section.label, section]));
  assert.equal(byLabel['研究问题'].content, '问题甲');
  assert.equal(byLabel['核心发现'].content, '- 发现一\n- 发现二\n- 发现三');
  assert.equal(byLabel['数据/样本'].content, '样本乙');
  assert.equal(byLabel['理论/概念框架'].content, '未找到');
  assert.equal(byLabel['待确认'].content, '[待确认]');
  const text = renderExtractText(merged.sections, merged.notes);
  assert.ok(text.includes('- 核心发现：\n  - 发现一\n  - 发现二\n  - 发现三'));
  assert.ok(text.includes('- 数据/样本：样本乙'));
  assert.equal(text.includes('JSON'), false);
});

test('long documents get one final consolidation call that turns per-chunk summaries into one clean field set', async () => {
  const entry = resolveDocType('J');
  const source = [
    '# 甲节',
    '',
    '甲节唯一标记，用于定位第一块正文。'.repeat(24),
    '',
    '# 乙节',
    '',
    '乙节唯一标记，用于定位第二块正文。'.repeat(24),
  ].join('\n');
  const document = await makeDocument(source, 'two-sections.md');
  const outputForChunk = (options) => {
    const prompt = options.messages[0].content[0].text;
    const first = prompt.includes('甲节唯一标记');
    return entry.fields.map((field) => {
      if (field.label === '研究问题') return `- 研究问题：${first ? '- 问题甲' : '- 问题甲\n- 问题乙'}`;
      if (field.label === '数据/样本') return `- 数据/样本：${first ? '未找到' : '样本乙'}`;
      return `- ${field.label}：未找到`;
    }).join('\n');
  };
  const consolidated = entry.fields.map((field) => {
    if (field.label === '研究问题') return '- 研究问题：甲乙两节合并后的问题。';
    if (field.label === '数据/样本') return '- 数据/样本：样本乙。';
    return `- ${field.label}：未找到`;
  }).join('\n');
  const fake = fakeCtx([outputForChunk, outputForChunk, consolidated]);
  const result = await runExtractText(fake.ctx, {
    document, docType: 'J', target: '测试跨块合并', provider: 'fake', model: 'fake-vision', chunkChars: 500,
  });
  assert.equal(result.meta.chunks, 2);
  assert.equal(fake.calls.length, 3, 'two chunk calls plus one final consolidation call');
  assert.equal(result.meta.chunkCalls, 2);
  assert.equal(result.meta.mergeCalls, 1);
  assert.equal(result.meta.calls, 3);
  assert.equal(result.meta.retries, 0);
  assert.equal(fake.calls.every((call) => call.maxTokens === 4096), true);
  assert.equal(result.meta.merge.attempted, true);
  assert.equal(result.meta.merge.applied, true);
  const mergePrompt = fake.calls[2].messages[0].content[0].text;
  assert.ok(mergePrompt.includes(FINAL_EXTRACT_TEXT_MERGE_GUIDE));
  assert.ok(mergePrompt.includes('不要把各分块的过程性判断原样拼接'));
  assert.ok(mergePrompt.includes('待整理的分块提取结果：'));
  assert.ok(mergePrompt.includes('问题甲'));
  assert.ok(mergePrompt.includes('问题乙'));
  const byLabel = Object.fromEntries(result.result.sections.map((section) => [section.label, section]));
  assert.equal(byLabel['研究问题'].content, '甲乙两节合并后的问题。');
  assert.equal(byLabel['数据/样本'].content, '样本乙。');
  assert.equal(byLabel['理论/概念框架'].status, 'not_found');
  assert.ok(result.result.text.includes('- 研究问题：甲乙两节合并后的问题。'));
  assert.equal(result.result.text.split('甲乙两节合并后的问题').length - 1, 1);
});

test('a malformed final merge is retried with format feedback instead of repeating the identical prompt', async () => {
  const entry = resolveDocType('J');
  const document = await makeDocument(`# 甲节\n\n${'甲节正文。'.repeat(80)}\n\n# 乙节\n\n${'乙节正文。'.repeat(80)}`, 'merge-repair.md');
  const fake = fakeCtx([answerFor(entry), answerFor(entry), '这是一段没有字段标签的自由回答。', answerFor(entry)]);
  const result = await runExtractText(fake.ctx, {
    document, docType: 'J', target: '测试合并格式修复', provider: 'fake', model: 'fake-vision', chunkChars: 500,
  });
  assert.equal(fake.calls.length, 4);
  assert.equal(result.meta.mergeCalls, 2);
  assert.equal(result.meta.retries, 1);
  assert.equal(result.meta.merge.applied, true);
  const repairPrompt = fake.calls[3].messages[0].content[0].text;
  assert.ok(repairPrompt.includes('上一次合并输出不合格'));
  assert.ok(repairPrompt.includes('没有字段标签的自由回答'));
});

test('final merge may not turn a previously found field into 未找到; the guard feeds the reason into the retry', async () => {
  const entry = resolveDocType('J');
  const document = await makeDocument(`# 甲节\n\n${'甲节正文。'.repeat(80)}\n\n# 乙节\n\n${'乙节正文。'.repeat(80)}`, 'merge-loss.md');
  const lostAnswer = entry.fields
    .map((field) => `- ${field.label}：${field.label === '研究方法' ? '未找到' : `${field.label}的测试内容`}`)
    .join('\n');
  const fake = fakeCtx([answerFor(entry), answerFor(entry), lostAnswer, answerFor(entry)]);
  const result = await runExtractText(fake.ctx, {
    document, docType: 'J', target: '测试合并字段防丢失', provider: 'fake', model: 'fake-vision', chunkChars: 500,
  });
  assert.equal(fake.calls.length, 4);
  assert.equal(result.meta.merge.applied, true);
  const repairPrompt = fake.calls[3].messages[0].content[0].text;
  assert.ok(repairPrompt.includes('原本有内容的字段写成了未找到'));
  assert.ok(repairPrompt.includes('研究方法'));
});

test('section-heavy extract_text documents pack short sections instead of calling the model once per heading', async () => {
  const entry = resolveDocType('J');
  const sections = Array.from({ length: 8 }, (_, index) => `## 第${index + 1}节\n\n${`第${index + 1}节正文说明一项研究发现。`.repeat(7)}`);
  const document = await makeDocument(`# 多节材料\n\n${sections.join('\n\n')}`, 'many-sections.md');
  const fake = fakeCtx([answerFor(entry), answerFor(entry), answerFor(entry)]);
  const result = await runExtractText(fake.ctx, {
    document, docType: 'J', target: '测试短节合并', provider: 'fake', model: 'fake-vision', chunkChars: 500,
  });
  assert.equal(result.meta.chunks, 2);
  assert.equal(result.meta.chunkCalls, 2);
  assert.equal(result.meta.mergeCalls, 1);
  assert.equal(result.meta.calls, 3);
  const firstPrompt = fake.calls[0].messages[0].content[0].text;
  assert.ok(firstPrompt.includes('第1节正文') && firstPrompt.includes('第2节正文'), 'multiple short sections share one call');
});

test('a failed final consolidation is retried once and falls back to the programmatic merge instead of losing content', async () => {
  const entry = resolveDocType('J');
  const document = await makeDocument(`# 甲节\n\n${'甲节正文。'.repeat(80)}\n\n# 乙节\n\n${'乙节正文。'.repeat(80)}`, 'fallback.md');
  const outputForChunk = (options) => {
    const prompt = options.messages[0].content[0].text;
    const first = prompt.includes('甲节正文');
    return entry.fields.map((field) => {
      if (field.label === '研究问题') return `- 研究问题：${first ? '问题甲' : '问题乙'}`;
      return `- ${field.label}：未找到`;
    }).join('\n');
  };
  const fake = fakeCtx([outputForChunk, outputForChunk, new Error('merge unavailable'), new Error('merge unavailable')]);
  const result = await runExtractText(fake.ctx, {
    document, docType: 'J', target: '测试合并失败回退', provider: 'fake', model: 'fake-vision', chunkChars: 500,
  });
  assert.equal(result.meta.chunks, 2);
  assert.equal(result.meta.merge.attempted, true);
  assert.equal(result.meta.merge.applied, false);
  assert.equal(result.meta.mergeCalls, 2);
  assert.equal(fake.calls.length, 4);
  assert.equal(result.meta.calls, 4);
  assert.equal(result.meta.retries, 1);
  assert.equal(result.result.sections.find((section) => section.label === '研究问题').content, '问题甲\n问题乙');
  assert.equal(result.result.notes.some((note) => note.includes('最终合并整理失败')), true);
});

test('a failed or empty chunk call is retried once with the same locked prompt and can recover', async () => {
  const entry = resolveDocType('J');
  const document = await makeDocument('# 重试\n\n短正文。');
  const fake = fakeCtx([new Error('temporary model failure'), answerFor(entry)]);
  const result = await runExtractText(fake.ctx, {
    document, docType: 'J', target: '测试重试', provider: 'fake', model: 'fake-vision',
  });
  assert.equal(fake.calls.length, 2);
  assert.equal(result.meta.calls, 2);
  assert.equal(result.meta.retries, 1);
  assert.equal(fake.calls[0].messages[0].content[0].text, fake.calls[1].messages[0].content[0].text);
  assert.equal(fake.calls.every((call) => call.maxTokens === 4096), true);

  const emptyThenSuccess = fakeCtx(['', answerFor(entry)]);
  const recovered = await runExtractText(emptyThenSuccess.ctx, {
    document, docType: 'J', target: '测试重试', provider: 'fake', model: 'fake-vision',
  });
  assert.equal(emptyThenSuccess.calls.length, 2);
  assert.equal(recovered.meta.calls, 2);
});

test('a warning already present in a field is not repeated as a standalone trailing note', () => {
  const sections = [
    { field: '研究问题', label: '研究问题', status: 'found', content: '测试问题。' },
    { field: '待确认', label: '待确认', status: 'found', content: '输入末尾截断。输入可能不完整' },
  ];
  const text = renderExtractText(sections, ['输入可能不完整']);
  assert.equal(text.split('输入可能不完整').length - 1, 1);
  const withoutFieldNote = renderExtractText([sections[0]], ['输入可能不完整']);
  assert.equal(withoutFieldNote.split('输入可能不完整').length - 1, 1, 'the standalone warning is still emitted when no field contains it');
});

test('two failed attempts stop after one retry and surface a chunk-specific error', async () => {
  const document = await makeDocument('# 失败重试\n\n短正文。');
  const fake = fakeCtx(['', '这是一段没有字段标题的自由回答。']);
  await assert.rejects(
    () => runExtractText(fake.ctx, { document, docType: 'J', target: '测试失败重试', provider: 'fake', model: 'fake-vision' }),
    (error) => error.code === 'EXTRACT_TEXT_FAILED' && error.status === 422 && error.details?.attempts === 2 && error.details?.chunk_id === 'c1',
  );
  assert.equal(fake.calls.length, 2, 'one initial call plus at most one retry');
  assert.equal(fake.calls.every((call) => call.maxTokens === 4096), true);
});

test('extract_text refuses an unconfirmed document before calling any model', async () => {
  const document = await makeDocument('# 未确认\n\n正文。');
  delete document.confirmed_at;
  const fake = fakeCtx([]);
  await assert.rejects(
    () => runExtractText(fake.ctx, { document, docType: 'J', target: '测试', provider: 'fake', model: 'fake-vision' }),
    (error) => error.code === 'CONTRACT_NOT_CONFIRMED' && error.status === 400,
  );
  assert.equal(fake.calls.length, 0);
});

function pluginContext(modelCtx) {
  const routes = [];
  return {
    routes,
    ctx: {
      ...modelCtx,
      effect(fn) { fn(); },
      webServer: { register(spec) { routes.push(spec); return () => {}; } },
      logger: { warn() {} },
    },
  };
}

async function callRoute(handler, method, route, payload, principal = { kind: 'owner' }) {
  const request = Readable.from(payload === undefined ? [] : [Buffer.from(JSON.stringify(payload))]);
  request.method = method;
  request.url = `/api/study-helper${route}`;
  request.headers = payload === undefined ? {} : { 'content-type': 'application/json', 'x-study-helper': '1' };
  const response = {
    headersSent: false, status: 0, headers: {}, body: Buffer.alloc(0),
    writeHead(status, headers) { this.status = status; this.headers = headers; this.headersSent = true; },
    end(body) { this.body = body === undefined ? Buffer.alloc(0) : Buffer.from(body); },
  };
  await handler(request, response, { principal });
  return {
    status: response.status,
    body: response.body.length ? JSON.parse(response.body.toString('utf8')) : null,
  };
}

test('the Host registers extract_text GET/POST routes and advertises the same eight document types', async () => {
  const { ctx, routes } = pluginContext(fakeCtx([]).ctx);
  apply(ctx);
  assert.equal(routes.length, 1);
  assert.equal(routes[0].path, '/api/study-helper');
  assert.equal(routes[0].auth, 'required');
  const handler = routes[0].handler;
  const info = await callRoute(handler, 'GET', '/info');
  assert.equal(info.status, 200);
  assert.equal(info.body.info.version, '1.21.0');
  assert.equal(info.body.info.extractText.logic, 'extract_text');
  assert.equal(info.body.info.extractText.defaultDocType, 'J');
  assert.equal(info.body.info.extractText.maxTokens, 4096);
  assert.equal(info.body.info.extractText.pdfRerunsModel, false);
  assert.equal(info.body.info.extractText.docTypes.length, 8);

  const types = await callRoute(handler, 'GET', '/extract/text/doctypes');
  assert.equal(types.status, 200);
  assert.equal(types.body.defaultDocType, 'J');
  assert.deepEqual(types.body.docTypes.map((entry) => entry.code), ['J', 'D', 'C', 'R', 'N', 'S', 'P', 'G']);
  assert.deepEqual(types.body.docTypes[0].fields.map((field) => field.label), [
    '研究问题', '理论/概念框架', '研究方法', '数据/样本', '核心发现', '结论与局限', '可引用原句', '待确认',
  ]);
});

test('POST /extract/text/run returns the plain-text result, while the PDF route rejects empty pages without another model call', async () => {
  const entry = resolveDocType('J');
  const fake = fakeCtx([answerFor(entry)]);
  const { ctx, routes } = pluginContext(fake.ctx);
  apply(ctx);
  const handler = routes[0].handler;
  const document = await makeDocument('# 路由测试\n\n这是一段最小的正文。');
  const response = await callRoute(handler, 'POST', '/extract/text/run', {
    document, docType: 'J', target: '测试路由', provider: 'fake', model: 'fake-vision',
  });
  assert.equal(response.status, 200);
  assert.equal(response.body.logic, 'extract_text');
  assert.equal(response.body.result.docType, 'J');
  assert.equal(response.body.result.meta.calls, 1);
  assert.equal(response.body.result.meta.maxTokens, 4096);
  assert.equal(response.body.result.text.startsWith('- 研究问题：'), true);
  assert.equal(fake.calls.length, 1);

  const pdf = await callRoute(handler, 'POST', '/extract/text/export/pdf', {
    text: '- 研究问题：最小正文', pages: [],
  });
  assert.equal(pdf.status, 400);
  assert.equal(pdf.body.error.code, 'INVALID_PDF_PAGE');
  assert.equal(fake.calls.length, 1, 'the PDF route never invokes the model');
});

test('manual consolidation reads only the current merged text and uses the same final-merge prompt without a document', async () => {
  const entry = resolveDocType('G');
  const rawText = [
    '- 一句话概括：分块一讲的是速度。',
    '- 一句话概括：分块二讲的是规模。',
    '- 按用户提取目标分项抽取：',
    '  - 发展速度：未找到',
    '  - 装机规模：已扩大',
  ].join('\n');
  const fake = fakeCtx([answerFor(entry)]);
  const result = await runConsolidateExtractText(fake.ctx, {
    text: rawText, docType: 'G', target: '只关注发展速度', provider: 'fake', model: 'fake-vision',
  });
  assert.equal(result.ok, true);
  assert.equal(result.logic, 'extract_text');
  assert.equal(result.meta.mergeOnly, true);
  assert.equal(result.meta.calls, 1);
  assert.equal(result.meta.retries, 0);
  assert.equal(result.meta.chunks, 0);
  assert.equal(result.meta.merge.applied, true);
  assert.equal(result.meta.maxTokens, 4096);
  assert.equal(fake.calls.length, 1);
  assert.equal(fake.calls[0].maxTokens, 4096);
  const prompt = fake.calls[0].messages[0].content[0].text;
  assert.ok(prompt.includes(FINAL_EXTRACT_TEXT_MERGE_GUIDE));
  assert.ok(prompt.includes('待整理的分块提取结果：'));
  assert.ok(prompt.includes(rawText));
  assert.ok(prompt.includes('只关注发展速度'));
  assert.ok(result.result.text.startsWith('- 一句话概括：'));
});

test('manual consolidation validates text length and the custom goal before calling a model', async () => {
  const fake = fakeCtx([]);
  await assert.rejects(
    () => runConsolidateExtractText(fake.ctx, { text: '   ', docType: 'J', provider: 'fake', model: 'fake-vision' }),
    (error) => error.code === 'EXTRACT_TEXT_REQUIRED' && error.status === 400,
  );
  await assert.rejects(
    () => runConsolidateExtractText(fake.ctx, { text: 'x'.repeat(MAX_MERGE_INPUT_CHARS + 1), docType: 'J', provider: 'fake', model: 'fake-vision' }),
    (error) => error.code === 'EXTRACT_TEXT_TOO_LONG' && error.status === 413,
  );
  await assert.rejects(
    () => runConsolidateExtractText(fake.ctx, { text: '- 一句话概括：测试', docType: 'G', provider: 'fake', model: 'fake-vision' }),
    (error) => error.code === 'TARGET_REQUIRED' && error.status === 400,
  );
  assert.equal(fake.calls.length, 0);
});

test('POST /extract/text/consolidate exposes the same consolidation without requiring the original document', async () => {
  const entry = resolveDocType('G');
  const fake = fakeCtx([answerFor(entry)]);
  const { ctx, routes } = pluginContext(fake.ctx);
  apply(ctx);
  const handler = routes[0].handler;
  const response = await callRoute(handler, 'POST', '/extract/text/consolidate', {
    text: '- 一句话概括：分块一。\n- 一句话概括：分块二。',
    docType: 'G', target: '整理成一句', provider: 'fake', model: 'fake-vision',
  });
  assert.equal(response.status, 200);
  assert.equal(response.body.logic, 'extract_text');
  assert.equal(response.body.result.meta.mergeOnly, true);
  assert.equal(response.body.result.meta.calls, 1);
  assert.equal(fake.calls.length, 1);
});
