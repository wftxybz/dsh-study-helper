import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { apply } from '../index.js';
import { callModel, listModelCatalog, resolveModel } from '../server/model.js';
import { recognizeImageWithModel } from '../server/vision.js';

const PROXY_URL = 'https://proxy.test';
const PROXY_KEY = `study-helper_${'a'.repeat(64)}`;
const DATA_URL = 'data:image/png;base64,iVBORw0KGgo=';

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

async function withProxyFetch(handler, run) {
  const previousUrl = process.env.STUDY_HELPER_PROXY_URL;
  const previousFetch = globalThis.fetch;
  process.env.STUDY_HELPER_PROXY_URL = PROXY_URL;
  globalThis.fetch = handler;
  try {
    return await run();
  } finally {
    globalThis.fetch = previousFetch;
    if (previousUrl === undefined) delete process.env.STUDY_HELPER_PROXY_URL;
    else process.env.STUDY_HELPER_PROXY_URL = previousUrl;
  }
}

function emptyCtx() {
  return {
    get() {
      return undefined;
    },
  };
}

test('无代理密钥时仍走原 DSH 模型路径，不读取代理设置', async () => {
  const fakeLlm = { stream() {} };
  const ctx = {
    get(name) {
      if (name === 'llm') return fakeLlm;
      if (name === 'agentDefaultModel') return { currentSelection: () => ({ provider: 'fake', model: 'fake-model' }) };
      return undefined;
    },
  };
  const route = await resolveModel(ctx, { provider: 'fake', model: 'fake-model' });
  assert.equal(route.llm, fakeLlm);
  assert.equal(route.provider, 'fake');
  assert.equal(route.mode, undefined);
});

test('有代理密钥时不经 DSH：模型目录与调用都发到固定代理地址并带 Bearer', async () => {
  const calls = [];
  await withProxyFetch(async (url, init) => {
    calls.push({ url, init });
    if (url === `${PROXY_URL}/v1/models`) return jsonResponse({ ok: true, provider: 'proxy', model: 'deepseek-chat' });
    if (url === `${PROXY_URL}/v1/chat`) {
      return jsonResponse({
        ok: true,
        text: '代理返回文本',
        usage: { promptTokens: 12, completionTokens: 3, totalTokens: 15 },
        finish: { kind: 'stop', reason: 'stop' },
        model: 'deepseek-chat',
        requestId: 'proxy-req-1',
        chargedYuan: 0.0001,
      });
    }
    throw new Error(`unexpected URL ${url}`);
  }, async () => {
    const route = await resolveModel(emptyCtx(), { proxyKey: PROXY_KEY, provider: 'proxy', model: 'deepseek-chat' });
    assert.equal(route.mode, 'proxy');
    assert.equal(route.provider, 'proxy');
    assert.equal(route.model, 'deepseek-chat');

    const catalog = await listModelCatalog(emptyCtx(), PROXY_KEY);
    assert.equal(catalog.available, true);
    assert.equal(catalog.default.provider, 'proxy');
    assert.equal(catalog.default.model, 'deepseek-chat');
    assert.equal(catalog.providers[0].models[0].id, 'deepseek-chat');
    assert.equal(calls[0].url, `${PROXY_URL}/v1/models`);
    assert.equal(calls[0].init.headers.authorization, `Bearer ${PROXY_KEY}`);

    const call = await callModel(emptyCtx(), route, {
      system: '系统提示',
      user: '用户提示',
      images: [{ dataUrl: DATA_URL }],
    });
    assert.equal(call.text, '代理返回文本');
    assert.equal(call.provider, 'proxy');
    assert.equal(call.model, 'deepseek-chat');
    assert.equal(call.usage.totalTokens, 15);
    assert.equal(calls[1].url, `${PROXY_URL}/v1/chat`);
    assert.equal(calls[1].init.headers.authorization, `Bearer ${PROXY_KEY}`);
    const body = JSON.parse(calls[1].init.body);
    assert.equal(body.system, '系统提示');
    assert.equal(body.messages[0].role, 'user');
    assert.deepEqual(body.messages[0].content[0], { type: 'text', text: '用户提示' });
    assert.deepEqual(body.messages[0].content[1], { type: 'image', dataUrl: DATA_URL });
    assert.equal('max_tokens' in body, false);
    assert.equal('maxTokens' in body, false);
  });
});

test('代理 401/403 统一文案；429/503/网络错误直接报错且只请求一次', async () => {
  const cases = [
    [401, 'PROXY_KEY_INVALID', '测试密钥无效或已关闭', 401],
    [403, 'PROXY_KEY_INVALID', '测试密钥无效或已关闭', 403],
    [429, 'PROXY_BUDGET', '测试额度已用完。', 429],
    [503, 'PROXY_CHANNEL_CLOSED', '测试通道已关闭。', 503],
    [500, 'UPSTREAM_HTTP', '模型服务暂时不可用。', 502],
  ];
  for (const [httpStatus, code, message, expectedStatus] of cases) {
    let calls = 0;
    await withProxyFetch(async () => {
      calls += 1;
      const body = httpStatus === 429
        ? { ok: false, error: { code: 'ACCOUNT_BUDGET', message: '测试额度已用完。' } }
        : httpStatus === 503
        ? { ok: false, error: { code: 'CHANNEL_CLOSED', message: '测试通道已关闭。' } }
        : httpStatus === 500
        ? { ok: false, error: { code: 'UPSTREAM_HTTP', message: '模型服务暂时不可用。' } }
        : { ok: false, error: { code: 'INVALID_PROXY_KEY', message: '测试密钥无效或已关闭' } };
      return jsonResponse(body, httpStatus);
    }, async () => {
      const route = { mode: 'proxy', proxyKey: PROXY_KEY, provider: 'proxy', model: 'deepseek-chat' };
      await assert.rejects(
        () => callModel(emptyCtx(), route, { system: 's', user: 'u' }),
        (error) => error.code === code && error.message === message && error.status === expectedStatus && !String(error.message).includes(PROXY_KEY),
      );
    });
    assert.equal(calls, 1, `${httpStatus} 不能自动重试`);
  }

  let networkCalls = 0;
  await withProxyFetch(async () => {
    networkCalls += 1;
    throw new TypeError('network down');
  }, async () => {
    await assert.rejects(
      () => callModel(emptyCtx(), { mode: 'proxy', proxyKey: PROXY_KEY }, { system: 's', user: 'u' }),
      (error) => error.code === 'PROXY_NETWORK' && error.status === 502,
    );
  });
  assert.equal(networkCalls, 1);
});

test('图片识别在代理模式下不需要 DSH 附件服务，图片作为 data URL 发出', async () => {
  let requestBody;
  await withProxyFetch(async (url, init) => {
    assert.equal(url, `${PROXY_URL}/v1/chat`);
    requestBody = JSON.parse(init.body);
    return jsonResponse({
      ok: true,
      text: '  3. 解 方 程 2x + 5 = 17  ',
      usage: { promptTokens: 100, completionTokens: 20, totalTokens: 120 },
      finish: { kind: 'stop', reason: 'stop' },
      model: 'deepseek-chat',
    });
  }, async () => {
    const result = await recognizeImageWithModel(emptyCtx(), {
      name: 'photo.png',
      dataUrl: DATA_URL,
      provider: 'proxy',
      model: 'deepseek-chat',
      proxyKey: PROXY_KEY,
    }, 'question');
    assert.equal(result.ok, true);
    assert.equal(result.engine, 'model-vision');
    assert.equal(result.text, '3. 解方程 2x + 5 = 17');
    assert.equal(result.meta.provider, 'proxy');
    assert.equal(result.meta.model, 'deepseek-chat');
  });
  const content = requestBody.messages[0].content;
  assert.equal(content[0].type, 'text');
  assert.equal(content[1].type, 'image');
  assert.equal(content[1].dataUrl, DATA_URL);
});

function pluginContext(ctxBase) {
  const routes = [];
  return {
    routes,
    ctx: {
      ...ctxBase,
      effect(fn) { fn(); },
      webServer: { register(spec) { routes.push(spec); return () => {}; } },
      logger: { warn() {} },
    },
  };
}

async function callRoute(handler, method, route, payload, headers = {}, principal = null) {
  const request = Readable.from(payload === undefined ? [] : [Buffer.from(JSON.stringify(payload))]);
  request.method = method;
  request.url = `/api/study-helper${route}`;
  request.headers = { ...(payload === undefined ? {} : { 'content-type': 'application/json', 'x-study-helper': '1' }), ...headers };
  const response = {
    headersSent: false, status: 0, headers: {}, body: Buffer.alloc(0),
    writeHead(status, responseHeaders) { this.status = status; this.headers = responseHeaders; this.headersSent = true; },
    end(body) { this.body = body === undefined ? Buffer.alloc(0) : Buffer.from(body); },
  };
  await handler(request, response, principal ? { principal } : {});
  return {
    status: response.status,
    body: response.body.length ? JSON.parse(response.body.toString('utf8')) : null,
  };
}

test('Host 路由把本地密钥头转成代理 Bearer；无密钥时不请求代理', async () => {
  const routes = [];
  const ctx = {
    get() { return undefined; },
    effect(fn) { fn(); },
    webServer: { register(spec) { routes.push(spec); return () => {}; } },
    logger: { warn() {} },
  };
  apply(ctx);
  const handler = routes[0].handler;
  const calls = [];
  await withProxyFetch(async (url, init) => {
    calls.push({ url, init });
    if (url.endsWith('/v1/models')) return jsonResponse({ ok: true, provider: 'proxy', model: 'deepseek-chat' });
    return jsonResponse({
      ok: true,
      text: '识别成功',
      usage: { promptTokens: 10, completionTokens: 5, totalTokens: 15 },
      finish: { kind: 'stop', reason: 'stop' },
      model: 'deepseek-chat',
    });
  }, async () => {
    const models = await callRoute(handler, 'GET', '/models', undefined, { 'x-study-proxy-key': PROXY_KEY });
    assert.equal(models.status, 200);
    assert.equal(models.body.default.provider, 'proxy');
    assert.equal(calls[0].url, `${PROXY_URL}/v1/models`);
    assert.equal(calls[0].init.headers.authorization, `Bearer ${PROXY_KEY}`);

    const ocr = await callRoute(handler, 'POST', '/ocr', {
      name: 'photo.png', dataUrl: DATA_URL, provider: 'proxy', model: 'deepseek-chat', mode: 'question',
    }, { 'x-study-proxy-key': PROXY_KEY });
    assert.equal(ocr.status, 200);
    assert.equal(ocr.body.text, '识别成功');
    assert.equal(calls[1].url, `${PROXY_URL}/v1/chat`);
    assert.equal(calls[1].init.headers.authorization, `Bearer ${PROXY_KEY}`);
    const body = JSON.parse(calls[1].init.body);
    assert.equal(body.messages[0].content[1].type, 'image');

    const beforeNoKey = calls.length;
    const withoutKey = await callRoute(handler, 'GET', '/models', undefined);
    assert.equal(withoutKey.status, 200);
    assert.equal(calls.length, beforeNoKey, '无密钥时 /models 不能请求代理');
    assert.equal(withoutKey.body.available, false, '无 DSH 模型时保持原状态');
  });
});
