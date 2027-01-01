import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

/**
 * Load the browser bundle in a VM with a minimal fake React and a fake module
 * loader. This checks the client wiring (one sidebar entry, two module tabs,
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
  const panels = slots.filter((entry) => entry.options.name === 'sidebar.panellist');
  assert.equal(panels.length, 1, 'only one sidebar entry remains');
  assert.equal(panels[0].options.id, 'study-helper');
  const mains = slots.filter((entry) => entry.options.name === 'main');
  assert.equal(mains.length, 1, 'only one main panel is registered');
  assert.equal(mains[0].options.key, 'study-helper');
  assert.equal(slots.some((entry) => entry.options.id === 'study-notes' || entry.options.key === 'study-notes'), false);
});

test('the unified panel exposes the two module tabs and remembers the active module', async () => {
  const { bundle, windowMock } = await loadClient();
  const { slots } = applyWithFakes(bundle);
  const main = slots.find((entry) => entry.options.name === 'main');
  const element = main.component({ t: () => 'translated' });
  assert.equal(typeof element.type, 'function');
  assert.equal(typeof element.props.notesT, 'function', 'notes translator is passed to the shell');

  // Default module is the original question page, which receives the tab strip.
  const shell = new element.type(element.props);
  assert.equal(shell.state.module, 'questions');
  const questionTree = shell.render();
  assert.equal(typeof questionTree.props.moduleTabs, 'function');
  const tabs = questionTree.props.moduleTabs();
  assert.equal(tabs.props.className, 'sh-module-tabs');
  assert.equal(tabs.children.length, 2);
  assert.equal(tabs.children[0].props.role, 'tab');
  assert.equal(tabs.children[0].props['aria-selected'], true);
  assert.equal(tabs.children[1].props['aria-selected'], false);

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
