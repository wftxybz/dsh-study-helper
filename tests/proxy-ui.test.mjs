import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

async function loadClient() {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8');
  let registration = null;
  const storage = new Map();
  const listeners = new Map();
  const events = [];
  const windowMock = {
    __ModuleLoader__: { load(definition) { registration = definition; } },
    localStorage: {
      getItem: (key) => (storage.has(key) ? storage.get(key) : null),
      setItem: (key, value) => { storage.set(key, String(value)); },
      removeItem: (key) => { storage.delete(key); },
    },
    setTimeout,
    clearTimeout,
    addEventListener(name, listener) {
      if (!listeners.has(name)) listeners.set(name, []);
      listeners.get(name).push(listener);
    },
    removeEventListener(name, listener) {
      listeners.set(name, (listeners.get(name) || []).filter((item) => item !== listener));
    },
    dispatchEvent(event) {
      events.push(event.type);
      for (const listener of listeners.get(event.type) || []) listener(event);
      return true;
    },
  };
  class FakeCustomEvent {
    constructor(type) { this.type = type; }
  }
  const context = { window: windowMock, CustomEvent: FakeCustomEvent, console, setTimeout, clearTimeout };
  vm.createContext(context);
  vm.runInContext(source, context, { filename: 'client.js' });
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
  return { bundle, windowMock, storage, events, listeners };
}

function applyWithFakes(bundle) {
  const slots = [];
  const ctx = {
    effect(fn) { fn(); },
    locale: {
      register() {},
      bind() { return (key) => key; },
    },
    slots: {
      inject(_name, callback) { return callback(); },
      register(options, component) { slots.push({ options, component }); return () => {}; },
    },
  };
  bundle.apply(ctx);
  return { slots };
}

function findButton(node, label) {
  if (!node || typeof node !== 'object') return null;
  if (node.type === 'button' && node.children.includes(label)) return node;
  for (const child of node.children || []) {
    const found = findButton(child, label);
    if (found) return found;
  }
  return null;
}

test('代理密钥控件：保存后只存本机、输入框不保留明文；清除后移出存储并通知模型目录刷新', async () => {
  const { bundle, storage, events, listeners } = await loadClient();
  const { slots } = applyWithFakes(bundle);
  const main = slots.find((entry) => entry.options.name === 'main');
  const shellElement = main.component({ t: (key) => key });
  const shell = new shellElement.type(shellElement.props);
  const pageTree = shell.render();
  assert.equal(typeof pageTree.props.proxyKeyControl, 'function');
  const controlElement = pageTree.props.proxyKeyControl();
  const control = new controlElement.type(controlElement.props);
  control.setState = (update, callback) => {
    control.state = { ...control.state, ...(typeof update === 'function' ? update(control.state) : update) };
    if (callback) callback();
  };

  const key = `study-helper_${'b'.repeat(64)}`;
  assert.equal(control.state.hasKey, false);
  let tree = control.render();
  assert.equal(tree.type, 'button');
  assert.equal(tree.props.className, 'sh-proxy-key-trigger');
  assert.equal(tree.props['aria-haspopup'], 'dialog');
  assert.equal(tree.children.some((child) => child.children?.includes('代理密钥')), true);

  control.openDialog();
  assert.equal(control.state.open, true);
  tree = control.render();
  assert.equal(tree.type, 'Fragment');
  let modal = tree.children[1].children[0];
  let input = modal.children[2];
  assert.equal(input.props.type, 'password');
  assert.equal(input.props.value, '');
  input.props.onChange({ target: { value: key } });
  tree = control.render();
  modal = tree.children[1].children[0];
  const save = findButton(modal, '保存');
  assert.ok(save);
  save.props.onClick();
  assert.equal(storage.get('dsh.study-helper.proxy-key.v1'), key);
  assert.equal(control.state.hasKey, true);
  assert.equal(control.state.value, '', '保存后不在输入框保留明文');
  assert.deepEqual(events, ['study-helper:proxy-key-changed']);
  assert.equal((listeners.get('study-helper:proxy-key-changed') || []).length, 0, '这里只验证事件已发出');

  tree = control.render();
  modal = tree.children[1].children[0];
  input = modal.children[2];
  assert.equal(input.props.value, '');
  assert.match(input.props.placeholder, /已保存/);
  const clear = findButton(modal, '清除已保存');
  assert.ok(clear);
  clear.props.onClick();
  assert.equal(storage.has('dsh.study-helper.proxy-key.v1'), false);
  assert.equal(control.state.hasKey, false);
  assert.equal(control.state.value, '');
  assert.deepEqual(events, ['study-helper:proxy-key-changed', 'study-helper:proxy-key-changed']);
});

test('插件界面没有管理入口，项目存储键与代理密钥存储键分离', async () => {
  const { bundle } = await loadClient();
  const { slots } = applyWithFakes(bundle);
  const main = slots.find((entry) => entry.options.name === 'main');
  const shellElement = main.component({ t: (key) => key });
  const shell = new shellElement.type(shellElement.props);
  const tree = shell.render();
  const control = tree.props.proxyKeyControl();
  assert.equal(control.type.name, 'ProxyKeyControl');
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8');
  assert.equal(source.includes('管理后台'), false);
  assert.equal(source.includes('dsh.study-helper.project.v1') && source.includes('dsh.study-helper.proxy-key.v1'), true);
});
