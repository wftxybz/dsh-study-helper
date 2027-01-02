import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { publicDocTypes } from '../server/extract-doctypes.js';

/**
 * Load the browser bundle in a VM with a minimal fake React and a fake module
 * loader. This checks the client wiring (one sidebar entry, three module tabs,
 * per-module translators) without a browser.
 */
async function loadClient() {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8');
  let registration = null;
  const storage = new Map();
  const windowMock = {
    __ModuleLoader__: { load(definition) { registration = definition; } },
    localStorage: {
      getItem: (key) => (storage.has(key) ? storage.get(key) : null),
      setItem: (key, value) => { storage.set(key, String(value)); },
      removeItem: (key) => { storage.delete(key); },
    },
    setTimeout,
    clearTimeout,
  };
  const context = { window: windowMock, console, setTimeout, clearTimeout };
  vm.createContext(context);
  vm.runInContext(source, context, { filename: 'client.js' });
  assert.ok(registration, 'client module registers itself');
  assert.equal(registration.id, 'dsh-study-helper');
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
  return { bundle, windowMock, storage };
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
  return { localeDicts, slots, ctx };
}

test('the plugin registers a single sidebar entry and a single main panel', async () => {
  const { bundle } = await loadClient();
  const { localeDicts, slots } = applyWithFakes(bundle);
  assert.ok(localeDicts.studyHelper, 'question module locale registered');
  assert.ok(localeDicts.studyNotes, 'notes module locale registered');
  assert.ok(localeDicts.studyExtract, 'extraction module locale registered');
  const panels = slots.filter((entry) => entry.options.name === 'sidebar.panellist');
  assert.equal(panels.length, 1, 'only one sidebar entry remains');
  assert.equal(panels[0].options.id, 'study-helper');
  const mains = slots.filter((entry) => entry.options.name === 'main');
  assert.equal(mains.length, 1, 'only one main panel is registered');
  assert.equal(mains[0].options.key, 'study-helper');
  assert.equal(slots.some((entry) => entry.options.id === 'study-notes' || entry.options.key === 'study-notes'), false);
});

test('the unified panel exposes three parallel module tabs and remembers the active module', async () => {
  const { bundle, windowMock } = await loadClient();
  const { slots, localeDicts } = applyWithFakes(bundle);
  const main = slots.find((entry) => entry.options.name === 'main');
  const element = main.component({ t: (key) => localeDicts.studyHelper?.zh?.[key] ?? key });
  assert.equal(typeof element.type, 'function');
  assert.equal(typeof element.props.notesT, 'function', 'notes translator is passed to the shell');
  assert.equal(typeof element.props.extractT, 'function', 'extraction translator is passed to the shell');

  // Default module is the original question page, which receives the tab strip.
  const shell = new element.type(element.props);
  assert.equal(shell.state.module, 'questions');
  const questionTree = shell.render();
  assert.equal(typeof questionTree.props.moduleTabs, 'function');
  const tabs = questionTree.props.moduleTabs();
  assert.equal(tabs.props.className, 'sh-module-tabs');
  assert.equal(tabs.children.length, 3);
  assert.equal(tabs.children[0].props.role, 'tab');
  assert.equal(tabs.children[0].props['aria-selected'], true);
  assert.equal(tabs.children[1].props['aria-selected'], false);
  assert.equal(tabs.children[2].props['aria-selected'], false);
  assert.equal(tabs.children[1].children[0], '板书知识点');
  assert.equal(tabs.children[2].children[0], '文本信息提取');

  // Switching to notes persists the choice and swaps the translator.
  let nextState = null;
  shell.setState = (state) => { nextState = state; };
  shell.switchModule('notes');
  // The state object comes from the VM realm, so compare its fields rather than
  // its prototype-sensitive structure.
  assert.equal(nextState.module, 'notes');
  assert.equal(windowMock.localStorage.getItem('dsh.study-helper.active-module.v1'), 'notes');

  // A fresh shell restores the notes module and gives it its own translator.
  const restored = new element.type(element.props);
  assert.equal(restored.state.module, 'notes');
  const notesTree = restored.render();
  assert.equal(notesTree.props.t, element.props.notesT);
  assert.equal(typeof notesTree.props.moduleTabs, 'function');
  assert.equal(typeof notesTree.props.onOpenExtract, 'function');

  // The third tab is a first-class module, not a branch inside notes.
  let extractState = null;
  restored.setState = (state) => { extractState = state; };
  restored.switchModule('extract');
  assert.equal(extractState.module, 'extract');
  assert.equal(windowMock.localStorage.getItem('dsh.study-helper.active-module.v1'), 'extract');
  const restoredExtract = new element.type(element.props);
  assert.equal(restoredExtract.state.module, 'extract');
  const extractTree = restoredExtract.render();
  assert.equal(extractTree.props.t, element.props.extractT);
  assert.equal(typeof extractTree.props.moduleTabs, 'function');
});

test('a fresh notes draft opens on the hero home page and the text button opens the editor', async () => {
  const { bundle, windowMock } = await loadClient();
  windowMock.localStorage.setItem('dsh.study-helper.active-module.v1', 'notes');
  const { slots, localeDicts } = applyWithFakes(bundle);
  const main = slots.find((entry) => entry.options.name === 'main');
  const shellElement = main.component({ t: (key) => localeDicts.studyHelper?.zh?.[key] ?? key });
  const shell = new shellElement.type(shellElement.props);
  assert.equal(shell.state.module, 'notes');

  const notesRootElement = shell.render();
  const boundaryElement = notesRootElement.type(notesRootElement.props);
  const pageElement = boundaryElement.children[0];
  const page = new pageElement.type(pageElement.props);
  assert.equal(page.state.project.view, 'home', 'a fresh classroom-notes project starts on the home page');

  const tree = page.render();
  const scroller = tree.children.find((child) => child.props?.className === 'sh-main-scroll');
  const home = scroller.children[0];
  assert.equal(home.props.className, 'sh-hero-wrap sh-minimal-home');
  const copy = home.children[0];
  assert.equal(copy.props.className, 'sh-minimal-copy');
  const actions = copy.children.find((child) => child.props?.className === 'sh-hero-actions');
  assert.equal(actions.children.length, 2, 'home page offers photo upload and text entry');
  assert.equal(home.children.length, 1, 'the minimalist home shows only the title, copy and actions');

  // "Paste class text" moves to the editor and persists that view.
  page.openEditor();
  const saved = JSON.parse(windowMock.localStorage.getItem('dsh.study-helper.notes.v1'));
  assert.equal(saved.view, 'input');
  const editorTree = page.render();
  const editorScroller = editorTree.children.find((child) => child.props?.className === 'sh-main-scroll');
  assert.equal(editorScroller.children[0].props.className, 'sh-content');
});

test('text extraction is a first-class tab with its own home, upload intake and no classroom fallback prompt', async () => {
  const { bundle, windowMock } = await loadClient();
  windowMock.localStorage.setItem('dsh.study-helper.active-module.v1', 'extract');
  const { slots, localeDicts } = applyWithFakes(bundle);
  const main = slots.find((entry) => entry.options.name === 'main');
  const shellElement = main.component({ t: (key) => localeDicts.studyHelper?.zh?.[key] ?? key });
  const shell = new shellElement.type(shellElement.props);
  assert.equal(shell.state.module, 'extract');
  const extractRoot = shell.render();
  assert.equal(extractRoot.props.t, shellElement.props.extractT);
  const boundary = extractRoot.type(extractRoot.props);
  const pageElement = boundary.children[0];
  const page = new pageElement.type(pageElement.props);
  assert.equal(page.state.project.view, 'home', 'a fresh extraction project starts on its own home page');
  const tree = page.render();
  const scroller = tree.children.find((child) => child.props?.className === 'sh-main-scroll');
  const home = scroller.children[0];
  assert.equal(home.props.className, 'shx-home');
  const heading = home.children.find((child) => child.type === 'h1');
  assert.ok(heading.children[0].includes('轻结构文本'));
  const dropzone = home.children.find((child) => typeof child.props?.className === 'string' && child.props.className.startsWith('shx-dropzone'));
  assert.ok(dropzone, 'document upload intake is rendered');
  assert.equal(typeof dropzone.props.onDrop, 'function');

  // A legacy/not-knowledge classroom draft now points to the independent tab
  // instead of asking for a free-text extraction request inside notes.
  windowMock.localStorage.setItem('dsh.study-helper.active-module.v1', 'notes');
  windowMock.localStorage.setItem('dsh.study-helper.notes.v1', JSON.stringify({
    version: 1, view: 'ask', sourceText: '下周一交作业。', images: [], document: { kind: 'not_knowledge', classification_reason: '通知', knowledge_points: [], example: null },
  }));
  const restored = new shellElement.type(shellElement.props);
  const notesRoot = restored.render();
  const notesBoundary = notesRoot.type(notesRoot.props);
  assert.equal(typeof notesRoot.props.onOpenExtract, 'function');
  const notesPageElement = notesBoundary.children[0];
  const notesPage = new notesPageElement.type(notesPageElement.props);
  const notesTree = notesPage.render();
  const notesScroller = notesTree.children.find((child) => child.props?.className === 'sh-main-scroll');
  const content = notesScroller.children[0];
  const serialized = JSON.stringify(content);
  assert.ok(serialized.includes('文本信息提取'), 'not-knowledge state points at the independent extraction module');
  assert.equal(serialized.includes('shn-request'), false, 'the old fallback extraction textarea is gone');
});

test('the extraction setup defaults to a compact template, goal and field list with details and advanced options collapsed', async () => {
  const { bundle, windowMock } = await loadClient();
  windowMock.localStorage.setItem('dsh.study-helper.active-module.v1', 'extract');
  windowMock.localStorage.setItem('dsh.study-helper.extract.v1', JSON.stringify({
    version: 1,
    view: 'contract',
    extractMode: 'structured',
    editableText: '# 标题\n\n正文',
    document: {
      name: 'paper.md', kind: 'md', editable_text: '# 标题\n\n正文', blocks: [{ id: 'b1', type: 'paragraph', text: '正文' }],
      stats: { characters: 4, blocks: 2 }, confirmed_at: '2027-01-01T00:00:00.000Z',
    },
    selectedTemplate: 'paper_brief',
    contract: {
      template_id: 'paper_brief', goal: '抽取标题和作者', granularity: 'document', output_format: 'records', supplement: '',
      fields: [
        { id: 'title', label: '标题', type: 'text', required: true, description: '标题原文' },
        { id: 'authors', label: '作者', type: 'list', required: false, description: '作者列表' },
      ],
    },
  }));
  const { slots, localeDicts } = applyWithFakes(bundle);
  const main = slots.find((entry) => entry.options.name === 'main');
  const shellElement = main.component({ t: (key) => localeDicts.studyHelper?.zh?.[key] ?? key });
  const shell = new shellElement.type(shellElement.props);
  const root = shell.render();
  const boundary = root.type(root.props);
  const pageElement = boundary.children[0];
  const page = new pageElement.type(pageElement.props);
  page.setState = (update) => { Object.assign(page.state, typeof update === 'function' ? update(page.state) : update); };
  const walk = (node, callback) => {
    if (!node || typeof node !== 'object') return;
    callback(node);
    for (const child of node.children || []) {
      if (Array.isArray(child)) child.forEach((item) => walk(item, callback));
      else walk(child, callback);
    }
  };
  const collectClasses = (tree, name) => {
    const found = [];
    walk(tree, (node) => { if (typeof node.props?.className === 'string' && node.props.className.split(/\s+/).includes(name)) found.push(node); });
    return found;
  };
  const first = page.render();
  assert.equal(collectClasses(first, 'shx-setup').length, 1, 'three compact setup panels live in one column');
  assert.equal(collectClasses(first, 'shx-template-option').length, 4, 'templates are direct one-click options');
  assert.equal(collectClasses(first, 'shx-field-row').length, 2, 'fields are compact rows');
  assert.equal(collectClasses(first, 'shx-field-details').length, 0, 'field editors stay collapsed initially');
  assert.equal(collectClasses(first, 'shx-advanced-body').length, 0, 'granularity, format and supplement stay collapsed initially');
  const firstText = JSON.stringify(first);
  assert.ok(firstText.includes('开始提取'));
  assert.equal(firstText.includes('补充要求（可选）'), false);
  assert.equal(firstText.includes('字段说明（可选）'), false);

  page.setState({ expandedField: 'title' });
  const expanded = page.render();
  assert.equal(collectClasses(expanded, 'shx-field-details').length, 1, 'only the requested field expands');
  assert.ok(JSON.stringify(expanded).includes('标题原文'));

  page.setState({ expandedField: null, showAdvanced: true });
  const advanced = page.render();
  assert.equal(collectClasses(advanced, 'shx-advanced-body').length, 1);
  assert.ok(JSON.stringify(advanced).includes('补充要求（可选）'));
});

test('an empty draft saved on the editor is shown on the home page again, while real material keeps the editor', async () => {
  const { bundle, windowMock } = await loadClient();
  windowMock.localStorage.setItem('dsh.study-helper.active-module.v1', 'notes');
  const { slots, localeDicts } = applyWithFakes(bundle);
  const main = slots.find((entry) => entry.options.name === 'main');
  const shellElement = main.component({ t: (key) => localeDicts.studyHelper?.zh?.[key] ?? key });
  const shell = new shellElement.type(shellElement.props);
  const notesRootElement = shell.render();
  const boundaryElement = notesRootElement.type(notesRootElement.props);
  const pageElement = boundaryElement.children[0];

  windowMock.localStorage.setItem('dsh.study-helper.notes.v1', JSON.stringify({ version: 1, view: 'input', sourceText: '', images: [], document: null }));
  const emptyPage = new pageElement.type(pageElement.props);
  assert.equal(emptyPage.state.project.view, 'home', 'empty editor draft falls back to the home page');
  const emptyTree = emptyPage.render();
  const emptyScroller = emptyTree.children.find((child) => child.props?.className === 'sh-main-scroll');
  assert.equal(emptyScroller.children[0].props.className, 'sh-hero-wrap sh-minimal-home');

  windowMock.localStorage.setItem('dsh.study-helper.notes.v1', JSON.stringify({ version: 1, view: 'input', sourceText: '一元一次方程：ax+b=0（a≠0）', images: [], document: null }));
  const filledPage = new pageElement.type(pageElement.props);
  assert.equal(filledPage.state.project.view, 'input', 'real material keeps the editor page');
});

function openExtractPage(slots, localeDicts) {
  const main = slots.find((entry) => entry.options.name === 'main');
  const shellElement = main.component({ t: (key) => localeDicts.studyHelper?.zh?.[key] ?? key });
  const shell = new shellElement.type(shellElement.props);
  const root = shell.render();
  const boundary = root.type(root.props);
  const pageElement = boundary.children[0];
  const page = new pageElement.type(pageElement.props);
  page.setState = (update) => { Object.assign(page.state, typeof update === 'function' ? update(page.state) : update); };
  return page;
}

function walkExtractTree(node, callback) {
  if (!node || typeof node !== 'object') return;
  callback(node);
  for (const child of node.children || []) {
    if (Array.isArray(child)) child.forEach((item) => walkExtractTree(item, callback));
    else walkExtractTree(child, callback);
  }
}

function collectExtractClasses(tree, name) {
  const found = [];
  walkExtractTree(tree, (node) => {
    if (typeof node.props?.className === 'string' && node.props.className.split(/\s+/).includes(name)) found.push(node);
  });
  return found;
}

test('the extraction flow defaults to the unified text setup and switches type, default target and read-only field template together', async () => {
  const { bundle, windowMock } = await loadClient();
  windowMock.localStorage.setItem('dsh.study-helper.active-module.v1', 'extract');
  windowMock.localStorage.setItem('dsh.study-helper.extract.v1', JSON.stringify({
    version: 1,
    view: 'contract',
    editableText: '# 标题\n\n正文',
    document: {
      name: 'paper.md', kind: 'md', editable_text: '# 标题\n\n正文', blocks: [{ id: 'b1', type: 'paragraph', text: '正文' }],
      stats: { characters: 4, blocks: 2 }, confirmed_at: '2027-01-01T00:00:00.000Z',
    },
  }));
  const { slots, localeDicts } = applyWithFakes(bundle);
  const page = openExtractPage(slots, localeDicts);
  page.mounted = true;
  page.setState({
    docTypes: publicDocTypes(),
    docTypesBusy: false,
    docTypeError: '',
    catalog: {
      loading: false, available: true,
      providers: [{ id: 'fake', name: 'Fake', models: [{ id: 'text', name: 'Text' }] }],
      default: { provider: 'fake', model: 'text' }, reason: null,
    },
  });
  const first = page.render();
  const serialized = JSON.stringify(first);
  const select = collectExtractClasses(first, 'shx-doctype-select')[0];
  assert.ok(select, 'the new setup has a document-type selector');
  assert.equal(select.props.value, 'J');
  assert.equal(collectExtractClasses(first, 'shx-field-template').length, 1);
  assert.equal(collectExtractClasses(first, 'shx-template-option').length, 0, 'the old template cards are not the default setup');
  assert.ok(serialized.includes('研究问题'));
  assert.ok(serialized.includes('理论/概念框架'));
  assert.equal(serialized.includes('章节骨架'), false, 'journal fields do not leak into the J setup');
  assert.ok(page.projectState.target.includes('提取论文的研究问题'));
  assert.equal(page.projectState.extractMode, 'text');

  page.applyDocType('G');
  assert.equal(page.projectState.docType, 'G');
  assert.equal(page.projectState.target, '', 'switching to General/Custom starts from an empty goal');
  const custom = page.render();
  const customSerialized = JSON.stringify(custom);
  assert.equal(collectExtractClasses(custom, 'shx-doctype-select')[0].props.value, 'G');
  assert.ok(customSerialized.includes('一句话概括'));
  assert.ok(customSerialized.includes('按用户提取目标分项抽取'));
  assert.equal(customSerialized.includes('章节骨架'), false);
  assert.ok(collectExtractClasses(custom, 'shx-inline-error').length >= 1, 'an empty custom goal is called out');
  const customRunbar = collectExtractClasses(custom, 'shx-runbar')[0];
  assert.equal(customRunbar.children.find((child) => child?.type === 'button').props.disabled, true);

  page.updateTextTarget('提取访谈对象、主题与关键观点');
  assert.equal(page.projectState.target, '提取访谈对象、主题与关键观点');
  const filled = page.render();
  assert.equal(collectExtractClasses(filled, 'shx-inline-error').length, 0);
  const filledRunbar = collectExtractClasses(filled, 'shx-runbar')[0];
  assert.equal(filledRunbar.children.find((child) => child?.type === 'button').props.disabled, false);
});

test('the plain-text result page edits the current text and keeps JSON/old confirmation controls out of the new flow', async () => {
  const { bundle, windowMock } = await loadClient();
  windowMock.localStorage.setItem('dsh.study-helper.active-module.v1', 'extract');
  const text = '- 研究问题：在线学习是否提高成绩？\n- 理论/概念框架：未找到\n- 核心发现：\n  - 成绩提高 6.5 分。\n输入可能不完整';
  windowMock.localStorage.setItem('dsh.study-helper.extract.v1', JSON.stringify({
    version: 1,
    view: 'result',
    extractMode: 'text',
    docType: 'J',
    target: '提取研究问题、方法与结论',
    document: {
      name: 'paper.md', kind: 'md', editable_text: '# 标题\n\n正文',
      blocks: [{ id: 'b1', type: 'paragraph', text: '正文' }],
      stats: { characters: 20, blocks: 2 }, confirmed_at: '2027-01-01T00:00:00.000Z',
    },
    textResult: {
      docType: 'J', docTypeLabel: '期刊论文(J)', target: '提取研究问题、方法与结论',
      sections: [
        { field: '研究问题', label: '研究问题', status: 'found', content: '在线学习是否提高成绩？' },
        { field: '理论/概念框架', label: '理论/概念框架', status: 'not_found', content: '未找到' },
      ],
      text,
      notes: ['输入可能不完整'],
      meta: { provider: 'fake', model: 'text', chunks: 1, calls: 1, maxTokens: 4096, generatedAt: '2027-01-01T00:00:00.000Z' },
    },
  }));
  const { slots, localeDicts } = applyWithFakes(bundle);
  const page = openExtractPage(slots, localeDicts);
  page.mounted = true;
  const tree = page.render();
  const serialized = JSON.stringify(tree);
  const textarea = collectExtractClasses(tree, 'shx-text-result')[0];
  assert.ok(textarea, 'the new result page shows the plain-text editor');
  assert.equal(textarea.props.value, text);
  assert.ok(serialized.includes('复制文本'));
  assert.ok(serialized.includes('保存 PDF'));
  assert.ok(serialized.includes('文献类型：期刊论文(J)'));
  assert.ok(serialized.includes('未找到'));
  assert.equal(serialized.includes('导出 JSON'), false);
  assert.equal(serialized.includes('确认结果可导出'), false);
  assert.equal(serialized.includes('重新校验'), false);
  assert.equal(serialized.includes('整理当前结果'), false, 'a single-chunk result has nothing to consolidate');

  page.handleTextResultChange(`${text}\n- 待确认：[待确认]`);
  assert.equal(page.projectState.textResult.text.endsWith('- 待确认：[待确认]'), true);
  assert.equal(page.projectState.textResult.edited, true);
  const edited = JSON.stringify(page.render());
  assert.ok(edited.includes('文本已手动修改'));
  assert.ok(edited.includes('不会重新调用模型'));
});

test('a legacy chunk-concatenated result offers one explicit consolidation call instead of silently re-running extraction', async () => {
  const { bundle, windowMock } = await loadClient();
  windowMock.localStorage.setItem('dsh.study-helper.active-module.v1', 'extract');
  windowMock.localStorage.setItem('dsh.study-helper.extract.v1', JSON.stringify({
    version: 1,
    view: 'result',
    extractMode: 'text',
    docType: 'G',
    target: '只关注发展速度',
    document: { name: 'report.pdf', kind: 'pdf', editable_text: '正文', blocks: [{ id: 'b1', type: 'paragraph', text: '正文' }], stats: { characters: 2, blocks: 1 }, confirmed_at: '2027-01-01T00:00:00.000Z' },
    textResult: {
      docType: 'G', docTypeLabel: '通用文本/自定义', target: '只关注发展速度',
      sections: [{ field: '一句话概括', label: '一句话概括', status: 'found', content: '分块一。\n分块二。' }],
      text: '- 一句话概括：分块一。\n  分块二。',
      meta: { provider: 'fake', model: 'text', chunks: 11, calls: 11, maxTokens: 4096, generatedAt: '2027-01-02T05:48:00.000Z' },
    },
  }));
  const { slots, localeDicts } = applyWithFakes(bundle);
  const page = openExtractPage(slots, localeDicts);
  const serialized = JSON.stringify(page.render());
  assert.ok(serialized.includes('长文结果还没有最终合并'));
  assert.ok(serialized.includes('整理当前结果（再调用 1 次模型）'));
  assert.ok(serialized.includes('不重跑分块'));
  assert.ok(serialized.includes('PDF 导出本身不调用模型'));
});

test('a saved structured draft without extractMode still opens the legacy result instead of orphaning the user work', async () => {
  const { bundle, windowMock } = await loadClient();
  windowMock.localStorage.setItem('dsh.study-helper.active-module.v1', 'extract');
  windowMock.localStorage.setItem('dsh.study-helper.extract.v1', JSON.stringify({
    version: 1,
    view: 'result',
    document: {
      name: 'old-report.pdf', kind: 'pdf', editable_text: '正文', blocks: [{ id: 'b1', type: 'paragraph', text: '正文' }],
      stats: { characters: 2, blocks: 1 }, confirmed_at: '2027-01-01T00:00:00.000Z',
    },
    draft: {
      version: '1.0.0',
      contract: { template_id: 'report_brief', goal: '旧目标', granularity: 'document', output_format: 'records', fields: [] },
      records: [],
      issues: [],
      review: { passed: false, errors: 0, warnings: 0, citations: { total: 0, verified: 0, rate: 0 }, stats: {} },
      meta: { provider: 'fake', model: 'text', chunks: 1, calls: 1 },
    },
  }));
  const { slots, localeDicts } = applyWithFakes(bundle);
  const page = openExtractPage(slots, localeDicts);
  assert.equal(page.projectState.extractMode, 'structured');
  assert.equal(page.projectState.textResult, null);
  const serialized = JSON.stringify(page.render());
  assert.ok(serialized.includes('导出 JSON'));
  assert.ok(serialized.includes('确认结果可导出'));
  assert.ok(serialized.includes('旧目标'));
  assert.equal(serialized.includes('返回调整类型和目标'), false);
});
