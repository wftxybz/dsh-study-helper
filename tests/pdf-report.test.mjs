import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

/**
 * Load the browser bundle in a VM with a fake canvas/document so the PDF
 * renderer can be exercised without a browser. Every fillText call is recorded
 * per canvas, which lets the test assert what actually ends up in the PDF.
 */
async function loadClient() {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8');
  let registration = null;
  const storage = new Map();
  const canvases = [];
  const noop = () => {};
  const context2d = (canvas) => ({
    measureText: (text) => ({ width: String(text).length * 14 }),
    fillText: (text) => { canvas.texts.push(String(text)); },
    fillRect: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    arcTo: noop,
    arc: noop,
    closePath: noop,
    fill: noop,
    stroke: noop,
    save: noop,
    restore: noop,
    translate: noop,
    quadraticCurveTo: noop,
    ellipse: noop,
    clearRect: noop,
  });
  const createCanvas = () => {
    const canvas = {
      width: 0,
      height: 0,
      texts: [],
      getContext: () => context2d(canvas),
      toDataURL: () => 'data:image/jpeg;base64,AAAA',
    };
    canvases.push(canvas);
    return canvas;
  };
  const documentMock = {
    createElement: (tag) => {
      if (tag !== 'canvas') throw new Error(`unexpected element: ${tag}`);
      return createCanvas();
    },
  };
  const fetches = [];
  const windowMock = {
    __ModuleLoader__: { load(definition) { registration = definition; } },
    localStorage: {
      getItem: (key) => (storage.has(key) ? storage.get(key) : null),
      setItem: (key, value) => { storage.set(key, String(value)); },
      removeItem: (key) => { storage.delete(key); },
    },
    setTimeout,
    clearTimeout,
    fetch: async (url, options = {}) => {
      fetches.push({ url, body: options.body ? JSON.parse(options.body) : null });
      if (String(url).endsWith('/export')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ ok: true, export: { id: 'abc1234567', pages: 1, path: 'C:/tmp/report.pdf', name: 'report.pdf' } }),
        };
      }
      throw new Error(`unexpected fetch: ${url}`);
    },
  };
  const context = { window: windowMock, document: documentMock, console, setTimeout, clearTimeout };
  vm.createContext(context);
  vm.runInContext(source, context, { filename: 'client.js' });
  assert.ok(registration, 'client module registers itself');
  class FakeComponent {
    constructor(props) { this.props = props; }
  }
  const React = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
    Component: FakeComponent,
    Fragment: 'Fragment',
    createRef: () => ({ current: null }),
  };
  const bundle = registration.factory((name) => {
    if (name === 'react') return React;
    throw new Error(`unexpected require: ${name}`);
  });
  return { bundle, windowMock, storage, canvases, fetches };
}

function applyWithFakes(bundle) {
  const localeDicts = {};
  const slots = [];
  const ctx = {
    effect(fn) {
      const dispose = fn();
      if (typeof dispose === 'function') dispose();
    },
    locale: {
      register(ns, dicts) { localeDicts[ns] = dicts; },
      bind(ns) { return (key) => localeDicts[ns]?.zh?.[key] ?? key; },
    },
    slots: {
      inject(_name, callback) { return callback(); },
      register(options, component) { slots.push({ options, component }); return () => {}; },
    },
  };
  bundle.apply(ctx);
  return { localeDicts, slots };
}

function sampleProject() {
  const question = {
    question_id: 'q1', question_number: '12', question_type: '解答题',
    stem: '解方程 2x + 5 = 17。', options: [], given: ['2x + 5 = 17'], target: '求 x 的值',
    score: 5, uncertain_fields: ['分值'], raw_ocr: '12. 解方程 2x + 5 = 17。',
  };
  const knowledge = {
    question_id: 'q1',
    knowledge_points: [{
      name: '一元一次方程', definition: '只含一个未知数且未知数次数为 1 的整式方程。',
      plain: '只有一个未知数，而且这个未知数最高只到一次方。',
      imagery: '像一架天平：两边同时加、减或同乘除同一个数，左右仍然平衡。',
      formula: 'ax + b = c（a ≠ 0）', conditions: 'a ≠ 0',
      role_in_question: '识别方程类型', common_mistakes: ['移项不变号'],
      source: '待核实', status: '待核实',
    }],
    to_verify: ['来源待核实'],
  };
  const example = {
    question_id: 'q1',
    example: {
      title: 'AI 生成例题', stem: '解方程 3x + 2 = 11。', target: '求 x 的值', given: ['3x + 2 = 11'],
      answer: 'x = 3', explanation: '3x = 9，所以 x = 3。', status: 'AI 生成',
    },
  };
  const solution = {
    question_id: 'q1',
    solution: {
      knowledge_points: ['一元一次方程'], formulas: ['ax + b = c'],
      steps: [
        { step: 1, content: '移项得 2x = 17 - 5 = 12。', reason: '等式两边同时减去 5' },
        { step: 2, content: '两边同除以 2，得 x = 6。', reason: '等式两边同时除以 2' },
      ],
      brief_steps: ['移项得 2x = 12。', '两边同除以 2，得 x = 6。'],
      final_answer: 'x = 6',
      common_mistakes: ['移项不变号'],
      to_verify: ['无'],
    },
  };
  return {
    version: 1, id: 'study-test', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
    generatedAt: '2026-01-01T00:00:00.000Z', images: [], ocrText: '12. 解方程 2x + 5 = 17。',
    extraction: { document_type: '试卷', subject: '数学', questions: [question] },
    subject: '数学', documentType: '试卷', questions: [question], confirmed: true, stage: 6, viewStep: 6,
    results: { knowledge: { q1: knowledge }, examples: { q1: example }, solutions: { q1: solution } },
    tasks: [{ task_id: 'task_001', question_id: 'document', agent: 'question_extractor', module: 'extract', meta: { provider: 'fake', model: 'fake-model' } }],
    audit: { status: 'needs_review', blocking: false, issues: [], stats: {}, calculations: [] },
    pipelineError: null, exportInfo: null,
  };
}

test('question PDF keeps only question, solution and knowledge points', async () => {
  const { bundle, windowMock, canvases, fetches } = await loadClient();
  const { slots } = applyWithFakes(bundle);
  windowMock.localStorage.setItem('dsh.study-helper.project.v1', JSON.stringify(sampleProject()));
  const main = slots.find((entry) => entry.options.name === 'main');
  const shellElement = main.component({ t: (key) => key });
  const shell = new shellElement.type(shellElement.props);
  const rootElement = shell.render();
  const boundaryElement = rootElement.type(rootElement.props);
  const pageElement = boundaryElement.children[0];
  const page = new pageElement.type(pageElement.props);
  page.setState = () => {};

  await page.handleExportPdf();

  const exportCall = fetches.find((call) => call.url.endsWith('/export'));
  assert.ok(exportCall, 'PDF export request was sent');
  assert.ok(Array.isArray(exportCall.body.pages) && exportCall.body.pages.length >= 1);

  const text = canvases.map((canvas) => canvas.texts.join('\n')).join('\n');
  // Core content is present.
  assert.ok(text.includes('数学 · 学习报告'));
  assert.ok(text.includes('第 12 题 · 题目'));
  assert.ok(text.includes('解方程 2x + 5 = 17。'));
  assert.ok(text.includes('第 12 题 · 解析'));
  assert.ok(text.includes('移项得 2x = 12。'));
  assert.ok(text.includes('x = 6'));
  assert.ok(text.includes('第 12 题 · 知识点'));
  assert.ok(text.includes('一元一次方程'));
  assert.ok(text.includes('[待核实]'));
  assert.equal(text.includes('公式 / 定理'), false, 'standard style omits formula blocks');
  // Compact pending-field hint is kept when the question has uncertain fields.
  assert.ok(text.includes('待确认：分值'));

  // Non-essential sections are gone from the PDF.
  for (const removed of [
    '照片识别说明', 'OCR 原文摘录', '学科与题型', '公式、定理及适用条件',
    'AI 生成例题', '例题解析', '用到的知识点', '用到的公式与定理',
    '常见错误', '易错点', '待核实内容', '来源', '使用前请知悉',
    '这份报告是怎样形成的', '“AI 解析仅供参考”提示',
  ]) {
    assert.equal(text.includes(removed), false, `PDF should not contain: ${removed}`);
  }
  // Compact header, footer disclaimer and correct 1-based page numbering remain.
  assert.ok(text.includes('生成时间：'));
  assert.ok(text.includes('AI 解析仅供参考 · 复杂题和实验题仍需人工复核'));
  assert.match(text, /第 1 \/ \d+ 页/);
  assert.equal(/(第 \d+ \/ \d+ 页)/.exec(text)?.[1]?.startsWith('第 2 /'), false);
});

test('the user-facing stepper shows only upload, select and PDF steps', async () => {
  const { bundle, windowMock } = await loadClient();
  const { slots } = applyWithFakes(bundle);
  const project = sampleProject();
  project.confirmed = false;
  project.stage = 2;
  project.viewStep = 2;
  project.audit = null;
  project.generatedAt = null;
  project.questions = project.questions.map((question) => ({ ...question, selected: false }));
  windowMock.localStorage.setItem('dsh.study-helper.project.v1', JSON.stringify(project));
  const main = slots.find((entry) => entry.options.name === 'main');
  const shellElement = main.component({ t: (key) => key });
  const shell = new shellElement.type(shellElement.props);
  const rootElement = shell.render();
  const boundaryElement = rootElement.type(rootElement.props);
  const pageElement = boundaryElement.children[0];
  const page = new pageElement.type(pageElement.props);
  page.setState = () => {};

  const stepper = page.renderStepper();
  const buttons = stepper.children.find((child) => Array.isArray(child));
  assert.equal(buttons.length, 3, 'only three user-facing steps are rendered');
  assert.deepEqual(
    Array.from(buttons, (button) => String(button.children[1].children[0])),
    ['上传照片', '勾选题目', '输出 PDF'],
  );

  // The second step shows a tick box for each question (here: unticked).
  const trees = [];
  const walk = (node) => {
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    if (!node || typeof node !== 'object') return;
    if (node.props?.className === 'sh-qcheck') trees.push(node);
    for (const child of node.children || []) walk(child);
  };
  walk(page.renderStep2());
  assert.equal(trees.length, 1);
  assert.equal(trees[0].children.find((child) => child.type === 'input').props.checked, false);
  assert.ok(page.renderStep1(), 'the upload step still renders');
  assert.ok(page.renderPipeline(), 'the PDF progress step still renders');

  // Without a ticked question the flow stops with a short, friendly prompt.
  let message = null;
  page.toast = (value) => { message = value; };
  await page.handleConfirmAndGenerate();
  assert.equal(message, '请至少勾选一道题目。');
});

test('unclear OCR characters are highlighted and the original photo can be enlarged', async () => {
  const { bundle, windowMock } = await loadClient();
  const { slots } = applyWithFakes(bundle);
  const raw = {
    version: 1,
    id: 'study-zoom',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    generatedAt: null,
    images: [{
      id: 'img1', name: 'photo.png', size: 1024,
      thumb: 'data:image/jpeg;base64,THUMB', preview: 'data:image/jpeg;base64,PREVIEW',
      quality: { blurScore: 20, blurry: true },
      ocr: { status: 'done', text: '1. 计算 □ + 2。\n2. 求 ??? 的值', raw: '1. 计算 □ + 2。\n2. 求 ??? 的值' },
    }],
    ocrText: '1. 计算 □ + 2。\n2. 求 ??? 的值',
    extraction: null, subject: '待确认', documentType: '未知', questions: [], confirmed: false,
    stage: 1, viewStep: 1,
    results: { knowledge: {}, examples: {}, solutions: {} },
    tasks: [], audit: null, pipelineError: null, exportInfo: null,
  };
  windowMock.localStorage.setItem('dsh.study-helper.project.v1', JSON.stringify(raw));
  const main = slots.find((entry) => entry.options.name === 'main');
  const shellElement = main.component({ t: (key) => key });
  const shell = new shellElement.type(shellElement.props);
  const rootElement = shell.render();
  const boundaryElement = rootElement.type(rootElement.props);
  const pageElement = boundaryElement.children[0];
  const page = new pageElement.type(pageElement.props);
  page.setState = (update) => { page.state = { ...page.state, ...(typeof update === 'function' ? update(page.state) : update) }; };
  page.mounted = true;

  const texts = [];
  const marks = [];
  const buttons = [];
  const walk = (node) => {
    if (Array.isArray(node)) { node.forEach(walk); return; }
    if (typeof node === 'string') { texts.push(node); return; }
    if (!node || typeof node !== 'object') return;
    if (node.type === 'mark') marks.push((node.children || []).join(''));
    if (node.type === 'button') buttons.push(node);
    for (const child of node.children || []) walk(child);
  };
  walk(page.renderStep1());
  assert.deepEqual(marks, ['□', '???'], 'both unclear characters are highlighted');
  const text = texts.join('\n');
  assert.ok(text.includes('待核对字符'), 'a counter names the characters to check');
  assert.ok(text.includes('照片可能偏模糊'), 'blurry photos are flagged in the photo list');

  const zoomButton = buttons.find((button) => button.props?.className === 'sh-photo-zoom');
  assert.ok(zoomButton, 'the thumbnail opens the original photo');
  zoomButton.props.onClick();
  assert.equal(page.state.zoom.src, 'data:image/jpeg;base64,PREVIEW', 'zoom uses the higher-resolution preview');
  assert.ok(buttons.length > 0);

  page.openImageForQuestion({ raw_ocr: '1. 计算 □ + 2。' });
  assert.equal(page.state.zoom.imageId, 'img1', 'a question matches its source photo');

  const modal = page.renderZoomModal();
  const classes = [];
  const collect = (node) => {
    if (Array.isArray(node)) { node.forEach(collect); return; }
    if (!node || typeof node !== 'object') return;
    if (node.props?.className) classes.push(node.props.className);
    for (const child of node.children || []) collect(child);
  };
  collect(modal);
  assert.ok(classes.includes('sh-zoom-backdrop'));
  assert.ok(classes.includes('sh-zoom-selection') === false, 'no selection is drawn before dragging');

  page.projectRef.images[0].preview = '';
  page.openImageZoom('data:image/jpeg;base64,THUMB', 'photo.png', 'img1');
  assert.equal(page.state.zoom.lowRes, true, 'projects saved before previews existed warn about blurry zoom');
});

test('both module home pages accept photo files dropped anywhere', async () => {
  const { bundle, windowMock } = await loadClient();
  const { slots } = applyWithFakes(bundle);
  const main = slots.find((entry) => entry.options.name === 'main');
  const shellElement = main.component({ t: (key) => key });
  const shell = new shellElement.type(shellElement.props);
  const rootElement = shell.render();
  const boundaryElement = rootElement.type(rootElement.props);
  const pageElement = boundaryElement.children[0];
  const page = new pageElement.type(pageElement.props);
  page.setState = (update) => { page.state = { ...page.state, ...(typeof update === 'function' ? update(page.state) : update) }; };

  // Question module home page: full-page handlers and overlay.
  let root = page.render();
  assert.equal(typeof root.props.onDrop, 'function');
  assert.equal(typeof root.props.onDragOver, 'function');
  let prevented = false;
  page.homeDragOver({ dataTransfer: { types: ['Files'] }, preventDefault: () => { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(page.state.dragOver, true);
  root = page.render();
  const questionOverlay = root.children.find((child) => child?.props?.className === 'sh-drop-overlay');
  assert.ok(questionOverlay, 'question home shows a drop overlay');
  assert.equal(questionOverlay.children[0].children[1].children[0], '松开以添加题目照片');
  await page.homeDrop({ preventDefault: () => {}, dataTransfer: { files: [] } });
  assert.equal(page.state.dragOver, false);

  // Classroom-notes home page: same full-page behaviour.
  windowMock.localStorage.setItem('dsh.study-helper.active-module.v1', 'notes');
  const shell2 = new shellElement.type(shellElement.props);
  const notesRootElement = shell2.render();
  const notesBoundary = notesRootElement.type(notesRootElement.props);
  const notesPageElement = notesBoundary.children[0];
  const notesPage = new notesPageElement.type(notesPageElement.props);
  notesPage.setState = (update) => { notesPage.state = { ...notesPage.state, ...(typeof update === 'function' ? update(notesPage.state) : update) }; };
  let notesRoot = notesPage.render();
  assert.equal(typeof notesRoot.props.onDrop, 'function');
  assert.equal(typeof notesRoot.props.onDragOver, 'function');
  notesPage.homeDragOver({ dataTransfer: { types: ['Files'] }, preventDefault: () => {} });
  assert.equal(notesPage.state.dragOver, true);
  notesRoot = notesPage.render();
  const notesOverlay = notesRoot.children.find((child) => child?.props?.className === 'sh-drop-overlay');
  assert.ok(notesOverlay, 'notes home shows a drop overlay');
  assert.equal(notesOverlay.children[0].children[1].children[0], '松开以添加板书 / PPT 照片');
  await notesPage.homeDrop({ preventDefault: () => {}, dataTransfer: { files: [] } });
  assert.equal(notesPage.state.dragOver, false);
});

test('an empty OCR result is shown clearly instead of looking like a stall', async () => {
  const { bundle, windowMock } = await loadClient();
  const { slots } = applyWithFakes(bundle);
  const raw = {
    version: 1,
    id: 'study-empty-ocr',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    generatedAt: null,
    images: [{
      id: 'img1', name: 'photo.png', size: 1024, thumb: '',
      ocr: { status: 'done', language: 'zh-Hans', text: '', raw: '', warnings: ['识别出的文字很少，照片可能过暗、过糊或没有完整入镜。'] },
    }],
    ocrText: '--- photo.png ---',
    extraction: null, subject: '待确认', documentType: '未知', questions: [], confirmed: false,
    stage: 1, viewStep: 1,
    results: { knowledge: {}, examples: {}, solutions: {} },
    tasks: [], audit: null, pipelineError: null, exportInfo: null,
  };
  windowMock.localStorage.setItem('dsh.study-helper.project.v1', JSON.stringify(raw));
  const main = slots.find((entry) => entry.options.name === 'main');
  const shellElement = main.component({ t: (key) => key });
  const shell = new shellElement.type(shellElement.props);
  const rootElement = shell.render();
  const boundaryElement = rootElement.type(rootElement.props);
  const pageElement = boundaryElement.children[0];
  const page = new pageElement.type(pageElement.props);
  page.setState = () => {};

  // A marker left over from an empty OCR run is cleaned on load.
  assert.equal(page.projectState.ocrText, '');

  const texts = [];
  const buttons = [];
  const walk = (node) => {
    if (Array.isArray(node)) { node.forEach(walk); return; }
    if (typeof node === 'string') { texts.push(node); return; }
    if (!node || typeof node !== 'object') return;
    if (node.type === 'button') buttons.push(node);
    for (const child of node.children || []) walk(child);
  };
  walk(page.renderStep1());
  const allText = texts.join('\n');
  assert.ok(allText.includes('未识别到文字'));
  assert.ok(allText.includes('没有识别到文字。请换一张清晰、正向、裁剪到题目的照片，或直接粘贴题目文字。'));
  const nextButton = buttons.find((button) => (button.children || []).some((child) => typeof child === 'string' && child.includes('下一步：勾选题目')));
  assert.ok(nextButton, 'next button exists');
  assert.equal(nextButton.props.disabled, true, 'next stays disabled while OCR text is empty');
});

test('PDF styles and content toggles change what is printed', async () => {
  const exportText = async (pdfOptions) => {
    const { bundle, windowMock, canvases } = await loadClient();
    const { slots } = applyWithFakes(bundle);
    const project = sampleProject();
    project.pdfOptions = pdfOptions;
    windowMock.localStorage.setItem('dsh.study-helper.project.v1', JSON.stringify(project));
    const main = slots.find((entry) => entry.options.name === 'main');
    const shellElement = main.component({ t: (key) => key });
    const shell = new shellElement.type(shellElement.props);
    const rootElement = shell.render();
    const boundaryElement = rootElement.type(rootElement.props);
    const pageElement = boundaryElement.children[0];
    const page = new pageElement.type(pageElement.props);
    page.setState = () => {};
    await page.handleExportPdf();
    return canvases.map((canvas) => canvas.texts.join('\n')).join('\n');
  };

  const listOnlyKnowledge = await exportText({ style: 'list', includeSolution: false, includeKnowledge: true, knowledgeMode: 'plain' });
  assert.ok(listOnlyKnowledge.includes('简洁清单版'));
  assert.ok(listOnlyKnowledge.includes('第 12 题 · 知识点'));
  assert.ok(listOnlyKnowledge.includes('一元一次方程'));
  assert.ok(listOnlyKnowledge.includes('通俗易懂：只有一个未知数，而且这个未知数最高只到一次方。'));
  assert.equal(listOnlyKnowledge.includes('形象描述：'), false);
  assert.equal(listOnlyKnowledge.includes('第 12 题 · 解析'), false);
  assert.equal(listOnlyKnowledge.includes('最终答案'), false);
  assert.equal(listOnlyKnowledge.includes('AI 生成例题'), false);

  const standard = await exportText({ style: 'standard', includeSolution: true, includeKnowledge: true, knowledgeMode: 'imagery' });
  assert.ok(standard.includes('普通标准版'));
  assert.ok(standard.includes('第 12 题 · 解析'));
  assert.ok(standard.includes('最终答案'));
  assert.ok(standard.includes('第 12 题 · 知识点'));
  assert.ok(standard.includes('形象描述：像一架天平：两边同时加、减或同乘除同一个数，左右仍然平衡。'));
  assert.equal(standard.includes('通俗易懂：'), false);
  assert.equal(standard.includes('依据：'), false, 'standard steps omit the reason lines');
  assert.equal(standard.includes('公式 / 定理'), false, 'standard knowledge points omit formula blocks');
  assert.equal(standard.includes('AI 生成例题'), false);

  const standardWithExample = await exportText({ style: 'standard', includeSolution: true, includeKnowledge: true, knowledgeMode: 'plain', includeExample: true });
  assert.ok(standardWithExample.includes('第 12 题 · AI 生成例题'), 'every style can include the AI example');
  assert.ok(standardWithExample.includes('普通标准版'));

  const advanced = await exportText({ style: 'advanced', includeSolution: true, includeKnowledge: true, knowledgeMode: 'definition', includeExample: true });
  assert.ok(advanced.includes('进阶拓展版'));
  assert.ok(advanced.includes('第 12 题 · 知识点'));
  assert.ok(advanced.includes('第 12 题 · 解析'));
  assert.ok(advanced.includes('第 12 题 · AI 生成例题'));
  assert.ok(advanced.includes('第 12 题 · 易错点'));
  assert.ok(advanced.includes('全定义：只含一个未知数且未知数次数为 1 的整式方程。'));
  assert.equal(advanced.includes('通俗易懂：'), false);

  const advancedWithoutExample = await exportText({ style: 'advanced', includeSolution: true, includeKnowledge: true, knowledgeMode: 'definition' });
  assert.equal(advancedWithoutExample.includes('AI 生成例题'), false, 'the AI example is opt-in even in advanced style');
});

test('standard style falls back to the original steps when brief_steps is missing', async () => {
  const { bundle, windowMock, canvases } = await loadClient();
  const { slots } = applyWithFakes(bundle);
  const project = sampleProject();
  delete project.results.solutions.q1.solution.brief_steps;
  windowMock.localStorage.setItem('dsh.study-helper.project.v1', JSON.stringify(project));
  const main = slots.find((entry) => entry.options.name === 'main');
  const shellElement = main.component({ t: (key) => key });
  const shell = new shellElement.type(shellElement.props);
  const rootElement = shell.render();
  const boundaryElement = rootElement.type(rootElement.props);
  const pageElement = boundaryElement.children[0];
  const page = new pageElement.type(pageElement.props);
  page.setState = () => {};
  await page.handleExportPdf();
  const text = canvases.map((canvas) => canvas.texts.join('\n')).join('\n');
  assert.ok(text.includes('移项得 2x = 17 - 5 = 12。'));
  assert.ok(text.includes('两边同除以 2，得 x = 6。'));
});

test('the full report reuses knowledge points and formulas instead of asking the solution to repeat them', async () => {
  const { bundle, windowMock } = await loadClient();
  const { slots } = applyWithFakes(bundle);
  const project = sampleProject();
  delete project.results.solutions.q1.solution.knowledge_points;
  delete project.results.solutions.q1.solution.formulas;
  windowMock.localStorage.setItem('dsh.study-helper.project.v1', JSON.stringify(project));
  const main = slots.find((entry) => entry.options.name === 'main');
  const shellElement = main.component({ t: (key) => key });
  const shell = new shellElement.type(shellElement.props);
  const rootElement = shell.render();
  const boundaryElement = rootElement.type(rootElement.props);
  const pageElement = boundaryElement.children[0];
  const page = new pageElement.type(pageElement.props);
  page.setState = () => {};

  const texts = [];
  const walk = (node) => {
    if (Array.isArray(node)) { node.forEach(walk); return; }
    if (typeof node === 'string') { texts.push(node); return; }
    if (!node || typeof node !== 'object') return;
    for (const child of node.children || []) walk(child);
  };
  walk(page.renderQuestionSections(
    project.questions[0],
    project.results.knowledge.q1,
    project.results.examples.q1,
    project.results.solutions.q1,
  ));
  const text = texts.join('\n');
  assert.ok(text.includes('用到的知识点'), 'the solution section still lists knowledge points');
  assert.ok(text.includes('用到的公式与定理'), 'the solution section still lists formulas');
  assert.ok(text.includes('ax + b = c（a ≠ 0）'));
});

test('generation runs independent question stages concurrently', async () => {
  const { bundle, windowMock } = await loadClient();
  const { slots } = applyWithFakes(bundle);
  const project = sampleProject();
  const baseQuestion = project.questions[0];
  project.questions = [
    baseQuestion,
    { ...baseQuestion, question_id: 'q2', question_number: '7', stem: '7', raw_ocr: '7' },
    { ...baseQuestion, question_id: 'q3', question_number: '13', stem: '计算 3 + 4 并说明理由。', raw_ocr: '13. 计算 3 + 4 并说明理由。' },
  ];
  project.results = { knowledge: {}, examples: {}, solutions: {} };
  project.tasks = [];
  project.confirmed = true;
  project.viewStep = 3;
  project.stage = 3;
  project.audit = null;
  project.exportInfo = null;
  windowMock.localStorage.setItem('dsh.study-helper.project.v1', JSON.stringify(project));
  const main = slots.find((entry) => entry.options.name === 'main');
  const shellElement = main.component({ t: (key) => key });
  const shell = new shellElement.type(shellElement.props);
  const rootElement = shell.render();
  const boundaryElement = rootElement.type(rootElement.props);
  const pageElement = boundaryElement.children[0];
  const page = new pageElement.type(pageElement.props);
  page.setState = (update) => { page.state = { ...page.state, ...(typeof update === 'function' ? update(page.state) : update) }; };
  page.mounted = true;
  page.state.catalog = {
    loading: false, available: true, reason: null,
    providers: [{ id: 'fake', name: 'Fake', models: [{ id: 'fake-vision', name: 'Fake Vision' }] }],
    default: { provider: 'fake', model: 'fake-vision' },
  };
  let active = 0;
  let maxActive = 0;
  const stages = [];
  windowMock.fetch = async (url, options = {}) => {
    const body = options.body ? JSON.parse(options.body) : {};
    if (String(url).endsWith('/stage')) {
      stages.push(body.stage);
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((resolve) => setTimeout(resolve, 25));
      active -= 1;
      return {
        ok: true, status: 200,
        json: async () => ({
          ok: true,
          output: { question_id: body.payload.question.question_id },
          check: { ok: true, warnings: [], errors: [], arithmetic: 'not_applicable' },
          meta: { provider: 'fake', model: 'fake-vision', durationMs: 25 },
        }),
      };
    }
    if (String(url).endsWith('/audit')) {
      return {
        ok: true, status: 200,
        json: async () => ({
          ok: true,
          audit: { status: 'passed', blocking: false, issues: [], stats: { questions: 1, knowledge_points: 0, pending_items: 0, arithmetic_checked: 0, arithmetic_failed: 0 }, calculations: [] },
        }),
      };
    }
    if (String(url).endsWith('/verify')) {
      return { ok: true, status: 200, json: async () => ({ ok: true, verification: { mode: body.mode, results: {}, skipped: [], calls: 0 } }) };
    }
    throw new Error(`unexpected fetch: ${url}`);
  };

  const running = page.runPipeline(project, { resume: false });
  await new Promise((resolve) => setTimeout(resolve, 5));
  page.componentWillUnmount();
  const page2 = new pageElement.type(pageElement.props);
  page2.setState = (update) => { page2.state = { ...page2.state, ...(typeof update === 'function' ? update(page2.state) : update) }; };
  page2.mounted = true;
  assert.equal(page2.state.busy, 'pipeline', 'a newly opened panel reconnects to the running pipeline');
  await running;
  assert.equal(page2.state.project.audit.status, 'passed', 'the pipeline keeps running after the panel unmounts');
  assert.ok(maxActive >= 2, 'knowledge for two questions runs together');
  assert.deepEqual(stages.slice().sort(), ['knowledge', 'knowledge', 'solution', 'solution']);
  assert.equal(page.projectState.viewStep, 6);
  assert.equal(page.projectState.audit.status, 'passed');
  const generationTasks = page.projectState.tasks.filter((task) => ['knowledge', 'example', 'solution'].includes(task.module));
  assert.equal(generationTasks.length, 4);
  assert.ok(generationTasks.every((task) => task.status === 'done'));
  assert.equal(page.projectState.questions.length, 2, 'a question whose stem is only a number is skipped');
  assert.equal(page.projectState.questions[0].question_id, 'q1');
  assert.equal(page.projectState.tasks.some((task) => task.module === 'example'), false, 'AI examples are generated only on demand');
});

test('a failed model stage is retried automatically', async () => {
  const { bundle, windowMock } = await loadClient();
  const { slots } = applyWithFakes(bundle);
  const project = sampleProject();
  project.results = { knowledge: {}, examples: {}, solutions: {} };
  project.tasks = [];
  project.confirmed = true;
  project.viewStep = 3;
  project.stage = 3;
  project.audit = null;
  project.exportInfo = null;
  windowMock.localStorage.setItem('dsh.study-helper.project.v1', JSON.stringify(project));
  const main = slots.find((entry) => entry.options.name === 'main');
  const shellElement = main.component({ t: (key) => key });
  const shell = new shellElement.type(shellElement.props);
  const rootElement = shell.render();
  const boundaryElement = rootElement.type(rootElement.props);
  const pageElement = boundaryElement.children[0];
  const page = new pageElement.type(pageElement.props);
  page.setState = (update) => { page.state = { ...page.state, ...(typeof update === 'function' ? update(page.state) : update) }; };
  page.mounted = true;
  page.state.catalog = {
    loading: false, available: true, reason: null,
    providers: [{ id: 'fake', name: 'Fake', models: [{ id: 'fake-vision', name: 'Fake Vision' }] }],
    default: { provider: 'fake', model: 'fake-vision' },
  };
  let stageCalls = 0;
  let failedOnce = false;
  windowMock.fetch = async (url, options = {}) => {
    const body = options.body ? JSON.parse(options.body) : {};
    if (String(url).endsWith('/stage')) {
      stageCalls += 1;
      if (body.stage === 'knowledge' && !failedOnce) {
        failedOnce = true;
        return { ok: false, status: 502, json: async () => ({ ok: false, error: { code: 'MODEL_FAILED', message: '第一次临时失败' } }) };
      }
      return {
        ok: true, status: 200,
        json: async () => ({
          ok: true, output: { question_id: body.payload.question.question_id },
          check: { ok: true, warnings: [], errors: [], arithmetic: 'not_applicable' },
          meta: { provider: 'fake', model: 'fake-vision', durationMs: 5 },
        }),
      };
    }
    if (String(url).endsWith('/audit')) {
      return { ok: true, status: 200, json: async () => ({ ok: true, audit: { status: 'passed', blocking: false, issues: [], stats: {}, calculations: [] } }) };
    }
    if (String(url).endsWith('/verify')) {
      return { ok: true, status: 200, json: async () => ({ ok: true, verification: { mode: body.mode, results: {}, skipped: [], calls: 0 } }) };
    }
    throw new Error(`unexpected fetch: ${url}`);
  };
  await page.runPipeline(project, { resume: false });
  assert.ok(stageCalls >= 3, 'the failed stage plus two successful stages');
  assert.equal(page.projectState.audit.status, 'passed');
  assert.equal(page.projectState.pipelineError, null);
});
