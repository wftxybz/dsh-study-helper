import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { parseEditedText, parseExtractDocument, pdfJsResourceOptions, pdfPageToRawBlocksOrdered } from '../server/document-parse.js';
import { validateExtractContract } from '../server/extract-contract.js';
import { mergeNormalizedRecords, mergeSelectedRecords, normalizeFieldValue, reviewRecords, verifyQuote } from '../server/extract-evidence.js';
import { buildChunks, exportExtractJson, mergeExtractDraft, reviewExtractDraft, runExtract } from '../server/extract.js';
import { buildBlankPdf, buildTextPdf, buildTwoColumnPdf } from './make-pdf-fixture.mjs';

const PAPER_CONTRACT = {
  template_id: 'paper_brief',
  goal: '从论文中定向抽取研究设计、数据与主要结论，供人工核对。',
  granularity: 'document',
  output_format: 'records',
  fields: [
    { id: 'paper_title', label: '论文标题', type: 'text', required: true },
    { id: 'authors', label: '作者', type: 'list', required: false },
    { id: 'publication_date', label: '发表日期', type: 'date', required: false },
    { id: 'research_question', label: '研究问题', type: 'text', required: true },
    { id: 'research_method', label: '研究方法', type: 'text', required: true },
    { id: 'data_or_sample', label: '数据或样本', type: 'text', required: true },
    { id: 'main_findings', label: '主要发现', type: 'list', required: true },
    { id: 'limitations', label: '研究局限', type: 'list', required: false },
  ],
};

const PAPER_TEXT = [
  '# 数字学习报告',
  '',
  '作者：张三、李四',
  '发布日期：2025-03-18',
  '',
  '## 摘要',
  '',
  '本研究问题是在线学习是否提升成绩。方法采用随机对照实验，样本为 1200 名高中生。',
  '',
  '## 结果',
  '',
  '主要发现：在线学习组的平均成绩提高了 6.5 分。',
  '',
  '## 局限',
  '',
  '作者指出样本仅来自城市学校。',
].join('\n');

function fakeCtx(outputs) {
  const queue = Array.isArray(outputs) ? outputs.slice() : [];
  const calls = [];
  const saved = [];
  const llm = {
    async *stream(options) {
      calls.push(options);
      const next = queue.shift();
      if (next === undefined) throw new Error('unexpected extra model call');
      const output = typeof next === 'function' ? next(options) : next;
      yield { type: 'text-delta', text: typeof output === 'string' ? output : JSON.stringify(output) };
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
      if (name === 'attachments') return {
        async saveImage(input) {
          saved.push(input);
          return { attachmentId: 'sha256:test', mediaType: input.mediaType, bytes: input.data.length };
        },
      };
      return undefined;
    },
  };
  return { ctx, calls, saved };
}

async function makeDocument(text, name = 'paper.md') {
  const document = await parseExtractDocument({}, { name, dataBase64: Buffer.from(text).toString('base64') });
  document.confirmed_at = new Date().toISOString();
  return document;
}

function found(value, quote, blockId) {
  return { status: 'found', value, source_quote: quote, source_location: { block_id: blockId } };
}

function paperOutputs() {
  return [
    { chunk_id: 'c1', records: [{ record_key: 'document', label: '论文摘要卡片', fields: {
      paper_title: found('数字学习报告', '数字学习报告', 'b1'),
      authors: found(['张三', '李四'], '张三、李四', 'b2'),
      publication_date: found('2025-03-18', '2025-03-18', 'b2'),
    } }] },
    { chunk_id: 'c2', records: [{ record_key: 'document', label: '论文摘要卡片', fields: {
      research_question: found('在线学习是否提升成绩', '在线学习是否提升成绩', 'b4'),
      research_method: found('随机对照实验', '随机对照实验', 'b4'),
      data_or_sample: found('1200 名高中生', '1200 名高中生', 'b4'),
    } }] },
    { chunk_id: 'c3', records: [{ record_key: 'document', label: '论文摘要卡片', fields: {
      main_findings: found(['在线学习组的平均成绩提高了 6.5 分'], '在线学习组的平均成绩提高了 6.5 分', 'b6'),
    } }] },
    { chunk_id: 'c4', records: [{ record_key: 'document', label: '论文摘要卡片', fields: {
      limitations: found(['样本仅来自城市学校'], '样本仅来自城市学校', 'b8'),
    } }] },
  ];
}

// ---- contract ----

test('field contracts require an explicit goal and normalize types, enums, granularity and format', () => {
  const good = validateExtractContract({
    goal: '抽取论文样本量与评级', granularity: 'section', output_format: 'table',
    fields: [
      { label: '样本量', type: 'number', required: true, unit: '人', description: '有效样本' },
      { label: '评级', type: 'enum', required: false, options: ['买入', '中性', '买入', ''] },
      { label: '结论', type: 'list', required: false },
    ],
  });
  assert.equal(good.ok, true);
  assert.equal(good.contract.goal, '抽取论文样本量与评级');
  assert.equal(good.contract.granularity, 'section');
  assert.equal(good.contract.output_format, 'matrix');
  assert.equal(good.contract.fields[0].unit, '人');
  assert.deepEqual(good.contract.fields[1].options, ['买入', '中性']);

  const noGoal = validateExtractContract({ goal: '   ', fields: [{ label: '标题', type: 'text' }] });
  assert.equal(noGoal.ok, false);
  assert.ok(noGoal.errors.some((item) => item.includes('提取目标不能为空')));

  const badEnum = validateExtractContract({ goal: '测试', fields: [{ label: '评级', type: 'enum' }] });
  assert.equal(badEnum.ok, false);
  assert.ok(badEnum.errors.some((item) => item.includes('至少需要一个允许值')));

  const noFields = validateExtractContract({ goal: '测试', fields: [] });
  assert.equal(noFields.ok, false);
  assert.ok(noFields.errors.some((item) => item.includes('至少需要定义一个提取字段')));
});

// ---- document intake ----

test('Markdown parsing keeps headings, paragraphs, table structure, locators and a reparseable editable text', async () => {
  const text = '# 年度报告\n\n发布日期：2025-03-18。\n\n## 主要发现\n\n市场规模达到 125.5 亿元。\n\n| 指标 | 2024 | 2025 |\n| --- | --- | --- |\n| 收入 | 86.4 | 102.1 |\n\n## 风险\n\n数据依赖第三方调研。\n';
  const document = await parseExtractDocument({}, { name: 'sample.md', dataBase64: Buffer.from(text).toString('base64') });
  assert.equal(document.kind, 'md');
  assert.equal(document.stats.headings, 3);
  assert.equal(document.stats.tables, 1);
  assert.equal(document.tables[0].rows[1][2], '102.1');
  const tableBlock = document.blocks.find((block) => block.type === 'table');
  assert.equal(tableBlock.rows.length, 2);
  assert.ok(tableBlock.text.includes('收入 | 86.4 | 102.1'));
  assert.ok(document.blocks.some((block) => block.section === '年度报告 › 主要发现' && block.paragraph === 4));
  assert.ok(document.editable_text.includes('| 指标 | 2024 | 2025 |'));

  const reparsed = parseEditedText({ text: document.editable_text, name: 'sample.md', kind: 'md' });
  assert.equal(reparsed.stats.blocks, document.stats.blocks);
  assert.equal(reparsed.tables[0].rows[0][0], '指标');
  assert.equal(reparsed.source_mode, 'edited');

  const edited = parseEditedText({ text: document.editable_text.replace('125.5 亿元', '130.0 亿元'), name: 'sample.md', kind: 'md' });
  assert.ok(edited.blocks.some((block) => block.text === '市场规模达到 130.0 亿元。'));
});

test('DOCX parsing preserves headings and tables through mammoth', async () => {
  const bytes = await readFile(new URL('./fixtures/extract-sample.docx', import.meta.url));
  const document = await parseExtractDocument({}, { name: 'extract-sample.docx', dataBase64: bytes.toString('base64') });
  assert.equal(document.kind, 'docx');
  assert.equal(document.source_mode, 'docx');
  assert.equal(document.stats.headings, 2);
  assert.equal(document.stats.tables, 1);
  assert.equal(document.tables[0].rows[0][0], '指标');
  assert.equal(document.tables[0].rows[1][2], '102.1');
  assert.ok(document.blocks.some((block) => block.type === 'heading' && block.text === '主要发现'));
  assert.ok(document.limitations.some((item) => item.includes('没有固定分页')));
});

test('PDF text-layer parsing keeps page numbers; scanned PDFs need a vision model and are clearly flagged', async () => {
  const pdf = buildTextPdf([
    ['Annual Research Report 2025', 'Published 2025-03-18 by Star Institute', 'The market reached 125.5 billion yuan in 2025.'],
    ['Key Findings', 'Revenue grew to 102.1 in 2025.'],
  ]);
  const document = await parseExtractDocument({}, { name: 'paper.pdf', dataBase64: pdf.toString('base64') });
  assert.equal(document.kind, 'pdf');
  assert.equal(document.source_mode, 'text-layer');
  assert.equal(document.page_count, 2);
  assert.deepEqual(document.pages, [1, 2]);
  assert.equal(document.blocks[0].page, 1);
  assert.equal(document.blocks[1].page, 2);
  assert.ok(document.editable_text.includes('<!-- page: 2 -->'));
  assert.ok(document.blocks[0].text.includes('125.5'));

  const blank = buildBlankPdf(1);
  await assert.rejects(
    () => parseExtractDocument({}, { name: 'scanned.pdf', dataBase64: blank.toString('base64') }),
    (error) => error.code === 'SCANNED_PDF_NEEDS_VISION' && error.message.includes('视觉模型'),
  );

  const fake = fakeCtx(['Annual Report 2025\n\nRevenue reached 125.5 in 2025.']);
  const scanned = await parseExtractDocument(fake.ctx, { name: 'scanned.pdf', dataBase64: blank.toString('base64'), provider: 'fake', model: 'fake-vision' });
  assert.equal(scanned.source_mode, 'vision');
  assert.equal(scanned.capabilities.vision_used, true);
  assert.ok(scanned.warnings.some((item) => item.includes('视觉模型识别')));
  assert.equal(scanned.blocks[0].page, 1);
  assert.equal(fake.saved.length, 1);
  assert.equal(fake.saved[0].mediaType, 'image/jpeg');
  assert.equal(fake.calls.length, 1);
  assert.ok(fake.calls[0].messages[0].content[0].text.includes('文档图片'));
  assert.equal(fake.calls[0].messages[0].content[1].type, 'image');
});

test('pdf.js text-layer parsing loads packaged CJK CMaps and font data instead of silently dropping Chinese glyphs', () => {
  const options = pdfJsResourceOptions();
  assert.ok(options.cMapUrl && options.cMapUrl.endsWith('/'), 'cMapUrl uses a pdf.js-compatible trailing slash');
  assert.equal(options.cMapPacked, true);
  assert.ok(existsSync(`${options.cMapUrl}UniGB-UCS2-H.bcmap`), 'predefined Chinese CMap is present');
  assert.ok(existsSync(`${options.standardFontDataUrl}FoxitFixed.pfb`), 'standard font data directory is present');
  assert.ok(options.wasmUrl && options.wasmUrl.endsWith('/'));
});

test('two-column PDF text layers are read one column at a time instead of interleaving left and right runs', async () => {
  const pdf = buildTwoColumnPdf();
  const document = await parseExtractDocument({}, { name: 'two-column.pdf', dataBase64: pdf.toString('base64') });
  assert.equal(document.source_mode, 'text-layer');
  const blocks = document.blocks.map((block) => block.text);
  const combined = blocks.join('\n');
  assert.ok(combined.indexOf('Two Column Layout Test Report') < combined.indexOf('LEFT COLUMN HEADING'), 'full-width title is read first');
  assert.ok(combined.indexOf('LEFT COLUMN HEADING') < combined.indexOf('Right sentence one'), 'left column finishes before the right column starts');
  assert.ok(combined.indexOf('Left sentence five') < combined.indexOf('RIGHT COLUMN HEADING'), 'left column order is preserved');
  assert.ok(combined.indexOf('RIGHT COLUMN HEADING') < combined.indexOf('Right sentence five'), 'right column order is preserved');
  assert.equal(blocks.some((text) => text.includes('Left sentence') && text.includes('Right sentence')), false, 'a single block never mixes the two columns');
  assert.equal(document.tables.length, 0, 'column text is not misclassified as tables');
});

test('images are routed through the same vision path and flagged as non-text-layer input', async () => {
  const tinyPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=', 'base64');
  const fake = fakeCtx(['标题：年度报告\n\n发布日期：2025-03-18']);
  const document = await parseExtractDocument(fake.ctx, { name: 'report.png', dataBase64: tinyPng.toString('base64'), provider: 'fake', model: 'fake-vision' });
  assert.equal(document.kind, 'image');
  assert.equal(document.source_mode, 'vision');
  assert.ok(document.warnings.some((item) => item.includes('扫描页或图片')));
  assert.equal(fake.saved[0].mediaType, 'image/png');
});

// ---- chunking ----

test('chunking splits long paragraphs at sentence boundaries without crossing sections or losing block ids', async () => {
  const sectionOne = '第一句话说明研究问题。第二句话说明研究方法。'.repeat(40);
  const sectionTwo = '另一个章节的结论。'.repeat(20);
  const document = await makeDocument(`# 标题\n\n## 第一节\n\n${sectionOne}\n\n## 第二节\n\n${sectionTwo}`);
  const chunks = buildChunks(document, 500);
  assert.ok(chunks.length >= 3);
  for (const chunk of chunks) {
    const sections = new Set(chunk.blocks.map((block) => block.section || ''));
    assert.equal(sections.size, 1, 'one chunk never mixes different sections');
    for (const block of chunk.blocks) {
      assert.ok(document.blocks.some((original) => original.id === block.id), 'virtual split blocks keep an original block id');
    }
  }
  assert.ok(chunks.filter((chunk) => chunk.section.endsWith('第一节')).length >= 2);
  assert.ok(chunks.every((chunk) => chunk.chars <= 500 || chunk.blocks.length === 1));
});

test('packed extraction chunks combine short sections up to the character budget', async () => {
  const sections = Array.from({ length: 8 }, (_, index) => `## 第${index + 1}节\n\n${`第${index + 1}节正文说明一个独立事实。`.repeat(8)}`);
  const document = await parseExtractDocument({}, { name: 'sections.md', dataBase64: Buffer.from(`# 多节材料\n\n${sections.join('\n\n')}`).toString('base64') });
  const bySection = buildChunks(document, 500);
  const packed = buildChunks(document, 500, { respectSections: false });
  assert.equal(bySection.every((chunk) => new Set(chunk.blocks.map((block) => block.section)).size === 1), true);
  assert.ok(packed.length < bySection.length, 'packing must not create one call per tiny section');
  assert.ok(packed.length >= 2);
  assert.equal(packed.every((chunk) => chunk.chars <= 500), true);
  assert.equal(packed.some((chunk) => new Set(chunk.blocks.map((block) => block.section)).size > 1), true);
  const packedText = packed.map((chunk) => chunk.blocks.map((block) => block.text || '').join('\n')).join('\n');
  for (let index = 1; index <= 8; index += 1) assert.ok(packedText.includes(`第${index}节正文说明一个独立事实`));
});

test('PDF heading detection uses the character-weighted document body font and recognizes spaced numbered titles', () => {
  const items = [];
  // A block of many short small-font table/reference fragments used to drag
  // the per-page median below the real body font and turn every body line into
  // a heading (69 chunks for a four-page paper).
  for (let index = 0; index < 30; index += 1) {
    items.push({ str: `小字表格片段${index}`, transform: [7, 0, 0, 7, 60, 500 - index * 10], width: 45, height: 7 });
  }
  items.push({ str: '1. 2 研究方法', transform: [10.3, 0, 0, 10.3, 60, 760], width: 60, height: 10.3 });
  for (let index = 0; index < 8; index += 1) {
    items.push({ str: `普通正文第${index + 1}行说明研究设计`, transform: [10.3, 0, 0, 10.3, 60, 720 - index * 14], width: 150, height: 10.3 });
  }
  const blocks = pdfPageToRawBlocksOrdered(items, 600, 10.3);
  const headings = blocks.filter((block) => block.type === 'heading');
  const paragraphs = blocks.filter((block) => block.type === 'paragraph');
  assert.deepEqual(headings.map((block) => block.text), ['1.2 研究方法']);
  assert.equal(headings[0].level, 2);
  assert.equal(paragraphs.some((block) => block.text.includes('普通正文第1行') && block.text.includes('普通正文第8行')), true);
});

test('PDF parsing strips running headers and page numbers but keeps dense small-font table columns', () => {
  const item = (str, x, y, font = 7.8, width = 20) => ({ str, transform: [font, 0, 0, font, x, y], width, height: font });
  const items = [
    item('第40卷 第1期 合成技术及应用', 60, 760, 9, 160),
    item('3', 300, 30, 10, 6),
    item('生产厂家', 60, 650, 7.8, 34),
    item('主要下游薄膜产品', 99, 650, 7.8, 70),
    item('年产能/万吨', 200, 650, 7.8, 45),
    item('生产线/条', 255, 650, 7.8, 35),
    item('康辉新材', 60, 632, 7.8, 34),
    item('扩散膜/增亮膜/离型膜', 99, 632, 7.8, 70),
    item('30. 0', 200, 632, 7.8, 22),
    item('12', 260, 632, 7.8, 10),
    item('双星新材', 60, 614, 7.8, 34),
    item('高端离型膜', 106, 614, 7.8, 46),
    item('25. 0', 200, 614, 7.8, 22),
    item('10', 260, 614, 7.8, 10),
  ];
  const blocks = pdfPageToRawBlocksOrdered(items, 600, 10.3, 800);
  const tables = blocks.filter((block) => block.type === 'table');
  assert.equal(tables.length, 1);
  assert.deepEqual(tables[0].rows[1], ['康辉新材', '扩散膜/增亮膜/离型膜', '30. 0', '12']);
  assert.equal(blocks.some((block) => String(block.text || '').includes('合成技术及应用')), false);
  assert.equal(blocks.some((block) => String(block.text || '').trim() === '3'), false);
});

// ---- evidence, typing and merge ----

test('quotes are compared against the source; whitespace layout is ignored and wrong block ids are corrected', async () => {
  const document = await makeDocument('## 结果\n\n市场规模达到 125.5 亿元，同比增长 18.2%。');
  const exact = verifyQuote(document, '市场规模达到125.5亿元', 'b2');
  assert.equal(exact.verified, true);
  assert.equal(exact.block_id, 'b2');
  assert.equal(exact.relocated, false);

  const wrongBlock = verifyQuote(document, '同比增长 18.2%', 'b1');
  assert.equal(wrongBlock.verified, true);
  assert.equal(wrongBlock.block_id, 'b2');
  assert.equal(wrongBlock.relocated, true);
  assert.equal(wrongBlock.location.page, null);
  assert.equal(wrongBlock.location.paragraph, 2);

  const fabricated = verifyQuote(document, '同比增长 28.2%', 'b2');
  assert.equal(fabricated.verified, false);
  assert.ok(fabricated.reason.includes('依据待核实'));
});

test('typed values normalize numbers, dates, lists, enums and booleans and reject bad formats or units', () => {
  assert.equal(normalizeFieldValue({ type: 'number', unit: '亿元' }, '125.5 亿元').value, 125.5);
  assert.equal(normalizeFieldValue({ type: 'number', unit: '亿元' }, '约 125.5 亿元').ok, false);
  assert.equal(normalizeFieldValue({ type: 'number', unit: '亿元' }, '125.5 万元').ok, false);
  assert.equal(normalizeFieldValue({ type: 'date' }, '2025年3月18日').value, '2025-03-18');
  assert.equal(normalizeFieldValue({ type: 'date' }, '2025-02-30').ok, false);
  assert.equal(normalizeFieldValue({ type: 'date' }, '2025-03').value, '2025-03');
  assert.deepEqual(normalizeFieldValue({ type: 'list' }, ['a', 'b']).value, ['a', 'b']);
  assert.equal(normalizeFieldValue({ type: 'enum', options: ['买入', '中性'] }, '卖出').ok, false);
  assert.equal(normalizeFieldValue({ type: 'boolean' }, '是').value, true);
});

test('review fills not_mentioned, validates citations/types/units and computes numeric aggregates', async () => {
  const text = '标题：年度报告\n\n日期：2025年3月18日\n\n金额：125.5 亿元\n\n标签：增长、风险\n\n等级：A\n\n结论：是';
  const document = await makeDocument(text, 'facts.txt');
  const contract = {
    goal: '抽取全部类型字段', granularity: 'document', output_format: 'records',
    fields: [
      { id: 'title', label: '标题', type: 'text', required: true },
      { id: 'date', label: '日期', type: 'date', required: true },
      { id: 'amount', label: '金额', type: 'number', required: true, unit: '亿元' },
      { id: 'tags', label: '标签', type: 'list', required: false },
      { id: 'grade', label: '等级', type: 'enum', required: false, options: ['A', 'B'] },
      { id: 'flag', label: '结论', type: 'boolean', required: false },
      { id: 'missing', label: '原文没有的字段', type: 'text', required: false },
    ],
  };
  const blocks = document.blocks;
  const result = reviewRecords([{ record_key: 'document', label: '事实卡', fields: {
    title: found('年度报告', '标题：年度报告', blocks[0].id),
    date: found('2025年3月18日', '日期：2025年3月18日', blocks[1].id),
    amount: found('125.5 亿元', '金额：125.5 亿元', blocks[2].id),
    tags: found(['增长', '风险'], '标签：增长、风险', blocks[3].id),
    grade: found('A', '等级：A', blocks[4].id),
    flag: found(true, '结论：是', blocks[5].id),
  } }], contract, document);
  assert.equal(result.review.passed, true);
  const fields = result.records[0].fields;
  assert.equal(fields.date.value, '2025-03-18');
  assert.equal(fields.amount.value, 125.5);
  assert.deepEqual(fields.tags.value, ['增长', '风险']);
  assert.equal(fields.grade.value, 'A');
  assert.equal(fields.flag.value, true);
  assert.equal(fields.missing.status, 'not_mentioned');
  assert.equal(fields.missing.value, null);
  assert.equal(fields.missing.source_quote, null);
  assert.equal(result.computed.length, 1);
  assert.equal(result.computed[0].count, 1);
  assert.equal(result.computed[0].sum, 125.5);
  assert.equal(result.computed[0].average, 125.5);

  const missingRequired = reviewRecords([{ record_key: 'document', fields: { title: found('年度报告', '年度报告', blocks[0].id) } }], contract, document);
  assert.equal(missingRequired.review.passed, true, 'a required field absent from the source is a warning, not a fabricated value');
  assert.ok(missingRequired.issues.some((item) => item.code === 'REQUIRED_NOT_FOUND' && item.severity === 'warning'));

  const badFormat = reviewRecords([{ record_key: 'document', fields: { amount: found('大约一百', '金额：125.5 亿元', blocks[2].id) } }], contract, document);
  assert.equal(badFormat.review.passed, false);
  assert.equal(badFormat.records[0].fields.amount.status, 'invalid');
  assert.ok(badFormat.issues.some((item) => item.code === 'VALUE_FORMAT_INVALID' && item.severity === 'error'));

  const unitMissing = reviewRecords([{ record_key: 'document', fields: { amount: found(125.5, '金额：125.5', blocks[1].id) } }], contract, document);
  assert.equal(unitMissing.review.passed, false);
  assert.ok(unitMissing.issues.some((item) => item.code === 'UNIT_MISSING' && item.severity === 'error'));

  const peopleContract = { goal: '样本量', granularity: 'document', output_format: 'records', fields: [{ id: 'n', label: '有效样本量', type: 'number', required: true, unit: '人' }] };
  const peopleDoc = await makeDocument('有效样本为 240 名大二学生。');
  const aliasUnit = reviewRecords([{ record_key: 'document', fields: { n: found(240, '有效样本为 240 名大二学生。', 'b1') } }], peopleContract, peopleDoc);
  assert.equal(aliasUnit.review.passed, true, '名 is accepted as an equivalent unit for 人');
});

test('conflicting values are never overwritten: both sources stay attached and the field is pending review', async () => {
  const document = await makeDocument('收入：86.4 亿元。\n\n收入：90.0 亿元。');
  const contract = { goal: '抽取收入', granularity: 'document', output_format: 'records', fields: [{ id: 'revenue', label: '收入', type: 'number', required: true, unit: '亿元' }] };
  const result = reviewRecords([{ record_key: 'document', fields: { revenue: { status: 'conflict', candidates: [
    { value: 86.4, source_quote: '收入：86.4 亿元。', source_location: { block_id: 'b1' } },
    { value: 90.0, source_quote: '收入：90.0 亿元。', source_location: { block_id: 'b2' } },
  ] } } }], contract, document);
  assert.equal(result.review.passed, true);
  const field = result.records[0].fields.revenue;
  assert.equal(field.status, 'conflict');
  assert.equal(field.value, null);
  assert.equal(field.candidates.length, 2);
  assert.deepEqual(field.candidates.map((item) => item.value), [86.4, 90]);
  assert.ok(field.candidates.every((item) => item.citation_status === 'verified'));
  assert.ok(result.issues.some((item) => item.code === 'CONFLICT_PENDING' && item.severity === 'warning'));
});

test('empty found placeholders and blank conflict candidates are ignored instead of blocking a verified value', async () => {
  const document = await makeDocument('论文标题：生物质能源企业绿色发展路径与经营策略。\n\n作者：刘棋。');
  const contract = {
    goal: '抽取论文标题和样本', granularity: 'document', output_format: 'records',
    fields: [
      { id: 'paper_title', label: '论文标题', type: 'text', required: true },
      { id: 'data_or_sample', label: '数据或样本', type: 'text', required: true },
      { id: 'authors', label: '作者', type: 'list', required: false },
    ],
  };
  const result = reviewRecords([{ record_key: 'document', fields: {
    paper_title: { status: 'conflict', candidates: [
      { value: '生物质能源企业绿色发展路径与经营策略', source_quote: '生物质能源企业绿色发展路径与经营策略', source_location: { block_id: 'b1' } },
      { value: null, source_quote: '—', source_location: {} },
      { value: { malformed: true }, source_quote: '—', source_location: {} },
    ] },
    data_or_sample: { status: 'found', value: null, source_quote: null, source_location: null },
    authors: { status: 'found', value: [], source_quote: '', source_location: null },
  } }], contract, document);
  assert.equal(result.review.passed, true, 'junk placeholders must not create blocking errors for a valid field');
  assert.equal(result.records[0].fields.paper_title.status, 'found');
  assert.equal(result.records[0].fields.paper_title.value, '生物质能源企业绿色发展路径与经营策略');
  assert.equal(result.records[0].fields.paper_title.sources.length, 1);
  assert.equal(result.records[0].fields.data_or_sample.status, 'not_mentioned');
  assert.equal(result.records[0].fields.data_or_sample.value, null);
  assert.equal(result.records[0].fields.authors.status, 'not_mentioned');
  assert.equal(result.issues.some((item) => item.severity === 'error'), false);
  assert.equal(result.issues.some((item) => item.code === 'CONFLICT_PENDING'), false);
  assert.ok(result.issues.some((item) => item.code === 'REQUIRED_NOT_FOUND' && item.field_id === 'data_or_sample'));
  assert.ok(result.issues.some((item) => item.code === 'CANDIDATE_INVALID_IGNORED' && item.severity === 'warning'));
});

test('equivalent conflict candidates collapse into one verified finding with multiple sources', async () => {
  const document = await makeDocument('主要发现：成绩提高了 6.5 分。学习投入增加 2.1 小时。');
  const contract = { goal: '抽取主要发现', granularity: 'document', output_format: 'records', fields: [{ id: 'findings', label: '主要发现', type: 'list', required: true }] };
  const result = reviewRecords([{ record_key: 'document', fields: {
    findings: { status: 'conflict', candidates: [
      { value: ['成绩提高了 6.5 分。', '学习投入增加 2.1 小时。'], source_quote: '成绩提高了 6.5 分。', source_location: { block_id: 'b1' }, sources: [
        { source_quote: '成绩提高了 6.5 分。', source_location: { block_id: 'b1' } },
        { source_quote: '学习投入增加 2.1 小时。', source_location: { block_id: 'b1' } },
      ] },
      { value: ['学习投入增加 2.1 小时', '成绩提高了 6.5 分'], source_quote: '学习投入增加 2.1 小时。', source_location: { block_id: 'b1' } },
    ] },
  } }], contract, document);
  assert.equal(result.review.passed, true);
  const field = result.records[0].fields.findings;
  assert.equal(field.status, 'found');
  assert.deepEqual(field.value.map((item) => item.replace(/[。.]$/, '')).sort(), ['学习投入增加 2.1 小时', '成绩提高了 6.5 分'].sort());
  assert.ok(field.sources.length >= 2);
  assert.equal(result.issues.some((item) => item.code === 'CONFLICT_PENDING'), false);
});

test('a real conflict groups all supporting quotes under one candidate per distinct value', async () => {
  const document = await makeDocument('收入：86.4 亿元。\n\n另报收入：86.4 亿元。\n\n收入：90.0 亿元。');
  const contract = { goal: '抽取收入', granularity: 'document', output_format: 'records', fields: [{ id: 'revenue', label: '收入', type: 'number', required: true, unit: '亿元' }] };
  const result = reviewRecords([{ record_key: 'document', fields: { revenue: { status: 'conflict', candidates: [
    { value: 86.4, source_quote: '收入：86.4 亿元。', source_location: { block_id: 'b1' } },
    { value: 86.4, source_quote: '另报收入：86.4 亿元。', source_location: { block_id: 'b2' } },
    { value: 90, source_quote: '收入：90.0 亿元。', source_location: { block_id: 'b3' } },
  ] } } }], contract, document);
  assert.equal(result.review.passed, true);
  const field = result.records[0].fields.revenue;
  assert.equal(field.status, 'conflict');
  assert.equal(field.candidates.length, 2, 'one row per distinct value, not one row per quote');
  assert.equal(field.candidates[0].value, 86.4);
  assert.equal(field.candidates[0].sources.length, 2);
  assert.equal(field.candidates[1].value, 90);
  assert.equal(field.sources.length, 3, 'all original quotes are still kept for citation statistics and merging');
  assert.equal(result.review.citations.total, 3, 'citation statistics count original quotes, not grouped candidate rows');
  assert.equal(result.review.citations.verified, 3);
  assert.ok(result.issues.some((item) => item.code === 'CONFLICT_PENDING' && item.severity === 'warning'));
  const revalidated = reviewExtractDraft({ document, contract, draft: { version: '1.0.0', contract, records: result.records, meta: { provider: 'fake', model: 'fake' } } });
  assert.equal(revalidated.draft.records[0].fields.revenue.candidates.length, 2);
  assert.equal(revalidated.draft.records[0].fields.revenue.candidates[0].sources.length, 2, 'revalidating again must keep nested sources');
  assert.equal(revalidated.draft.review.citations.total, 3, 'revalidating again must not shrink citation statistics');
});

test('an extra unverifiable duplicate source is ignored with a warning when the same value already has a verified quote', async () => {
  const document = await makeDocument('报告指出：气电的系统调节价值日益凸显。\n\n补充：气电调节价值突出。');
  const contract = { goal: '抽取核心观点', granularity: 'document', output_format: 'records', fields: [{ id: 'view', label: '核心观点', type: 'text', required: true }] };
  const redundant = reviewRecords([{ record_key: 'document', fields: {
    view: { status: 'found', value: '气电的系统调节价值日益凸显', source_quote: '气电的系统调节价值日益凸显', source_location: { block_id: 'b1' }, sources: [
      { value: '气电的系统调节价值日益凸显', source_quote: '气电的系统调节价值日益凸显', source_location: { block_id: 'b1' } },
      { value: '气电的系统调节价值日益凸显', source_quote: '气电的系统调节价值日益凸显（原文没有的括注）', source_location: { block_id: 'b1' } },
    ] },
  } }], contract, document);
  assert.equal(redundant.review.passed, true);
  assert.equal(redundant.records[0].fields.view.status, 'found');
  assert.equal(redundant.records[0].fields.view.sources.length, 1, 'the redundant unverifiable quote is not exported as evidence');
  assert.ok(redundant.issues.some((item) => item.code === 'REDUNDANT_UNVERIFIED_SOURCE_IGNORED' && item.severity === 'warning'));
  assert.equal(redundant.issues.some((item) => item.severity === 'error'), false);

  const conflict = reviewRecords([{ record_key: 'document', fields: {
    view: { status: 'conflict', candidates: [
      { value: '气电的系统调节价值日益凸显', source_quote: '气电的系统调节价值日益凸显', source_location: { block_id: 'b1' }, sources: [
        { source_quote: '气电的系统调节价值日益凸显', source_location: { block_id: 'b1' } },
        { source_quote: '气电的系统调节价值日益凸显（模型改写的多余引用）', source_location: { block_id: 'b1' } },
      ] },
      { value: '气电调节价值突出', source_quote: '气电调节价值突出', source_location: { block_id: 'b2' } },
    ] },
  } }], contract, document);
  assert.equal(conflict.review.passed, true);
  assert.equal(conflict.records[0].fields.view.status, 'conflict');
  assert.equal(conflict.records[0].fields.view.candidates.length, 2);
  assert.equal(conflict.records[0].fields.view.candidates[0].sources.length, 1);
  assert.equal(conflict.records[0].fields.view.sources.length, 2);
  assert.ok(conflict.issues.some((item) => item.code === 'REDUNDANT_UNVERIFIED_SOURCE_IGNORED' && item.severity === 'warning'));
  assert.equal(conflict.issues.some((item) => item.severity === 'error'), false);
});

test('every list item must be verbatim in at least one verified quote; rewritten or merged-away items are blocking', async () => {
  const document = await makeDocument('主要发现：成绩提高了 6.5 分。\n\n收入为 86.4 亿元。');
  const contract = { goal: '抽取列表', granularity: 'document', output_format: 'records', fields: [{ id: 'findings', label: '主要发现', type: 'list', required: true }] };
  const ungrounded = reviewRecords([{ record_key: 'document', fields: { findings: found(['成绩提高了 6.5 分', '收入为 86.4 亿元'], '成绩提高了 6.5 分', 'b1') } }], contract, document);
  assert.equal(ungrounded.review.passed, false);
  assert.equal(ungrounded.records[0].fields.findings.status, 'unverified');
  assert.ok(ungrounded.issues.some((item) => item.code === 'LIST_ITEM_UNGROUNDED' && item.message.includes('逐字原文')));

  const withTwoSources = reviewRecords([{ record_key: 'document', fields: {
    findings: {
      status: 'found',
      value: ['成绩提高了 6.5 分', '收入为 86.4 亿元'],
      source_quote: '成绩提高了 6.5 分',
      source_location: { block_id: 'b1' },
      sources: [
        { source_quote: '成绩提高了 6.5 分', source_location: { block_id: 'b1' } },
        { source_quote: '收入为 86.4 亿元', source_location: { block_id: 'b2' } },
      ],
    },
  } }], contract, document);
  assert.equal(withTwoSources.review.passed, true);
  assert.equal(withTwoSources.records[0].fields.findings.sources.length, 2);
});

test('cross-chunk merging deduplicates equal evidence and turns different values into a conflict with all sources', async () => {
  const document = await makeDocument('费用A：10 元。\n\n费用A：20 元。\n\n费用A：10 元。');
  const contract = { goal: '按条目抽取费用', granularity: 'item', output_format: 'records', fields: [{ id: 'amount', label: '金额', type: 'number', required: true, unit: '元' }] };
  const one = reviewRecords([{ record_key: '费用A', label: '费用A', fields: { amount: found(10, '费用A：10 元。', 'b1') } }], contract, document).records[0];
  const two = reviewRecords([{ record_key: '费用A', label: '费用A', fields: { amount: found(20, '费用A：20 元。', 'b2') } }], contract, document).records[0];
  const three = reviewRecords([{ record_key: '费用 A', label: '费用 A', fields: { amount: found(10, '费用A：10 元。', 'b1') } }], contract, document).records[0];
  const merged = mergeNormalizedRecords([one, two, three], contract, document, 'item');
  assert.equal(merged.records.length, 1);
  const field = merged.records[0].fields.amount;
  assert.equal(field.status, 'conflict');
  assert.equal(field.candidates.length, 2, 'duplicate evidence from overlapping chunks is deduplicated');
  assert.deepEqual(field.candidates.map((item) => item.value).sort((a, b) => a - b), [10, 20]);
  assert.equal(merged.computed.length, 0, 'conflicting numbers do not feed program aggregates');

  const equalDocument = await makeDocument('费用A：10 元。');
  const a = reviewRecords([{ record_key: '费用A', fields: { amount: found(10, '费用A：10 元。', 'b1') } }], contract, equalDocument).records[0];
  const b = reviewRecords([{ record_key: '费用 A', fields: { amount: found(10, '费用A：10 元。', 'b1') } }], contract, equalDocument).records[0];
  const deduped = mergeNormalizedRecords([a, b], contract, equalDocument, 'item');
  assert.equal(deduped.records.length, 1);
  assert.equal(deduped.records[0].fields.amount.status, 'found');
  assert.equal(deduped.records[0].fields.amount.sources.length, 1);
});

test('program computes totals and averages across independent item records, excluding not_mentioned values', async () => {
  const document = await makeDocument('项目一：10 元。\n\n项目二：20 元。\n\n项目三：30 元。');
  const contract = { goal: '按条目抽取金额', granularity: 'item', output_format: 'records', fields: [{ id: 'amount', label: '金额', type: 'number', required: true, unit: '元' }] };
  const records = [1, 2, 3].map((value, index) => ({ record_key: `项目${index + 1}`, fields: { amount: found(value * 10, `项目${{ 1: '一', 2: '二', 3: '三' }[value]}：${value * 10} 元。`, `b${index + 1}`) } }));
  const reviewed = reviewRecords(records, contract, document);
  assert.equal(reviewed.review.passed, true);
  assert.equal(reviewed.computed[0].count, 3);
  assert.equal(reviewed.computed[0].sum, 60);
  assert.equal(reviewed.computed[0].average, 20);
  assert.equal(reviewed.computed[0].min, 10);
  assert.equal(reviewed.computed[0].max, 30);
});

test('merging selected human records keeps both evidence sets and exposes differing values as a conflict', async () => {
  const document = await makeDocument('甲说收入为 10 元。\n\n乙说收入为 20 元。');
  const contract = { goal: '合并条目', granularity: 'item', output_format: 'records', fields: [{ id: 'revenue', label: '收入', type: 'number', required: true, unit: '元' }] };
  const reviewed = reviewRecords([
    { record_key: '甲', fields: { revenue: found(10, '甲说收入为 10 元。', 'b1') } },
    { record_key: '乙', fields: { revenue: found(20, '乙说收入为 20 元。', 'b2') } },
  ], contract, document);
  const merged = mergeSelectedRecords(reviewed.records, contract, document, reviewed.records.map((item) => item.record_id));
  assert.equal(merged.records.length, 1);
  assert.equal(merged.records[0].fields.revenue.status, 'conflict');
  assert.equal(merged.records[0].fields.revenue.candidates.length, 2);
  assert.ok(merged.issues.some((item) => item.code === 'CONFLICT_PENDING'));
});

// ---- orchestration and export gate ----

test('runExtract merges chunks, keeps human confirmation pending and blocks JSON export until confirmed', async () => {
  const document = await makeDocument(PAPER_TEXT);
  const fake = fakeCtx(paperOutputs());
  const result = await runExtract(fake.ctx, {
    document, contract: { ...PAPER_CONTRACT, supplement: '只保留与成绩有关的发现。' },
    provider: 'fake', model: 'fake-vision',
  });
  assert.equal(fake.calls.length, 4, 'one model call per section chunk when no repair is needed');
  assert.ok(fake.calls.every((call) => call.system.includes('不得使用常识') && call.system.includes('source_quote')));
  assert.ok(fake.calls.every((call) => call.messages[0].content[0].text.includes('只保留与成绩有关的发现。')));
  assert.equal(fake.calls[0].reasoningEffort, 'low', 'extraction uses the lowest supported reasoning effort');
  assert.equal(result.draft.review.passed, true);
  assert.equal(result.draft.review.citations.rate, 1);
  assert.equal(result.draft.human_confirmed, false);
  assert.equal(result.draft.records.length, 1);
  const fields = result.draft.records[0].fields;
  assert.equal(fields.publication_date.value, '2025-03-18');
  assert.equal(fields.research_method.source_location.block_id, 'b4');
  assert.equal(fields.publication_date.source_quote, '2025-03-18');
  assert.equal(result.draft.disclaimer, 'AI 提取，需人工核对');
  assert.equal(result.meta.calls, 4);
  assert.equal(result.meta.chunks, 4);

  assert.throws(
    () => exportExtractJson({ document, contract: result.draft.contract, draft: result.draft }),
    (error) => error.code === 'HUMAN_CONFIRMATION_REQUIRED',
  );
  const exported = exportExtractJson({ document, contract: result.draft.contract, draft: { ...result.draft, human_confirmed: true, confirmed_at: new Date().toISOString() } });
  assert.equal(exported.ok, true);
  assert.equal(exported.content.format, 'study-helper.extraction.v1');
  assert.equal(exported.content.disclaimer, 'AI 提取，需人工核对');
  assert.equal(exported.content.records[0].fields.paper_title.value, '数字学习报告');
  assert.ok(exported.name.endsWith('.json'));
  assert.ok(!JSON.stringify(exported.content).includes('sourceText'), 'export contains only structured fields and document metadata');
});

test('a failed citation attempt is repaired once; a persistently unverifiable quote blocks export with 依据待核实', async () => {
  const document = await makeDocument('论文标题是数字学习报告。');
  const contract = { goal: '抽取论文标题', granularity: 'document', output_format: 'records', fields: [{ id: 'paper_title', label: '论文标题', type: 'text', required: true }] };
  const bad = { chunk_id: 'c1', records: [{ record_key: 'document', label: '论文', fields: { paper_title: found('数字学习报告', '原文找不到的引用', 'b1') } }] };
  const fake = fakeCtx([bad, bad]);
  const result = await runExtract(fake.ctx, { document, contract });
  assert.equal(fake.calls.length, 2, 'one repair attempt is made');
  assert.equal(result.draft.review.passed, false);
  assert.equal(result.draft.records[0].fields.paper_title.status, 'unverified');
  assert.equal(result.draft.records[0].fields.paper_title.citation_status, 'unverified');
  assert.ok(result.draft.issues.some((item) => item.code === 'CITATION_UNVERIFIED' && item.severity === 'error' && item.message.includes('依据待核实')));
  assert.throws(
    () => exportExtractJson({ document, contract: result.draft.contract, draft: { ...result.draft, human_confirmed: true } }),
    (error) => error.code === 'EXPORT_BLOCKED' && error.details.errors.some((item) => item.code === 'CITATION_UNVERIFIED'),
  );
});

test('malformed JSON gets one repair call and then succeeds; a second malformed answer fails the run', async () => {
  const document = await makeDocument('论文标题是数字学习报告。');
  const contract = { goal: '抽取论文标题', granularity: 'document', output_format: 'records', fields: [{ id: 'paper_title', label: '论文标题', type: 'text', required: true }] };
  const good = { chunk_id: 'c1', records: [{ record_key: 'document', fields: { paper_title: found('数字学习报告', '数字学习报告', 'b1') } }] };
  const repaired = fakeCtx(['not json at all', good]);
  const result = await runExtract(repaired.ctx, { document, contract });
  assert.equal(repaired.calls.length, 2);
  assert.equal(result.draft.records[0].fields.paper_title.status, 'found');

  const failed = fakeCtx(['not json', 'still not json']);
  await assert.rejects(() => runExtract(failed.ctx, { document, contract }), (error) => error.code === 'EXTRACT_CHUNK_INVALID');
});

test('human review re-verifies edited quotes and merge endpoint returns a reviewed draft', async () => {
  const document = await makeDocument('# 甲\n\n甲说收入为 10 元。\n\n# 乙\n\n乙说收入为 20 元。');
  const contract = { goal: '按条目抽取金额', granularity: 'item', output_format: 'records', fields: [{ id: 'amount', label: '金额', type: 'number', required: true, unit: '元' }] };
  const fake = fakeCtx([
    { chunk_id: 'c1', records: [{ record_key: '甲', label: '甲', fields: { amount: found(10, '甲说收入为 10 元。', 'b2') } }] },
    { chunk_id: 'c2', records: [{ record_key: '乙', label: '乙', fields: { amount: found(20, '乙说收入为 20 元。', 'b4') } }] },
  ]);
  const result = await runExtract(fake.ctx, { document, contract });
  assert.equal(result.draft.records.length, 2);
  const first = result.draft.records[0];
  const edited = { ...result.draft, records: result.draft.records.map((record) => record.record_id !== first.record_id ? record : { ...record, fields: { ...record.fields, amount: { ...record.fields.amount, value: 12, source_quote: '原文不存在的句子', sources: [{ value: 12, source_quote: '原文不存在的句子', source_location: record.fields.amount.source_location }] } } }) };
  const reviewed = reviewExtractDraft({ document, contract: result.draft.contract, draft: edited });
  assert.equal(reviewed.draft.review.passed, false);
  assert.equal(reviewed.draft.records[0].fields.amount.status, 'unverified');

  const merged = mergeExtractDraft({ document, contract: result.draft.contract, draft: result.draft, record_ids: result.draft.records.map((record) => record.record_id) });
  assert.equal(merged.draft.records.length, 1);
  assert.equal(merged.draft.records[0].fields.amount.status, 'conflict');
  assert.equal(merged.draft.human_confirmed, false);
});

test('runExtract refuses to start without a confirmed parsed text or an explicit goal', async () => {
  const document = await parseExtractDocument({}, { name: 'paper.md', dataBase64: Buffer.from(PAPER_TEXT).toString('base64') });
  const fake = fakeCtx([]);
  await assert.rejects(() => runExtract(fake.ctx, { document, contract: PAPER_CONTRACT }), (error) => error.code === 'CONTRACT_NOT_CONFIRMED');
  document.confirmed_at = new Date().toISOString();
  await assert.rejects(() => runExtract(fake.ctx, { document, contract: { ...PAPER_CONTRACT, goal: '' } }), (error) => error.code === 'INVALID_CONTRACT');
  assert.equal(fake.calls.length, 0, 'validation refuses to spend model calls without permission or goal');
});

test('reviewExtractDraft revalidates a previously stored dirty draft without calling the model', async () => {
  const document = await makeDocument('论文标题：生物质能源企业绿色发展路径与经营策略。');
  const contract = { goal: '抽取论文标题', granularity: 'document', output_format: 'records', fields: [
    { id: 'paper_title', label: '论文标题', type: 'text', required: true },
    { id: 'data_or_sample', label: '数据或样本', type: 'text', required: true },
  ] };
  const draft = {
    version: '1.0.0', goal: contract.goal, contract, meta: { provider: 'fake', model: 'fake', calls: 2, chunks: 1 },
    records: [{ record_key: 'document', label: '记录', fields: {
      paper_title: { status: 'conflict', candidates: [
        { value: '生物质能源企业绿色发展路径与经营策略', source_quote: '生物质能源企业绿色发展路径与经营策略', source_location: { block_id: 'b1' } },
        { value: null, source_quote: '—', source_location: {} },
      ] },
      data_or_sample: { status: 'invalid', value: null, source_quote: null, sources: [] },
    } }],
  };
  const result = reviewExtractDraft({ document, contract, draft });
  assert.equal(result.draft.review.passed, true);
  assert.equal(result.draft.records[0].fields.paper_title.status, 'found');
  assert.equal(result.draft.records[0].fields.data_or_sample.status, 'not_mentioned');
  assert.equal(result.draft.meta.calls, 2, 'program revalidation does not call the model');
  assert.equal(result.draft.human_confirmed, false);
});
