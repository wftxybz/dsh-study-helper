/** Client for the optional beta proxy. Real provider keys never enter this process. */

import { ApiError } from './util.js';

const DEFAULT_PROXY_URL = 'https://wftxybz-study-helper.pages.dev';
const PROXY_TIMEOUT_MS = 150000;

function proxyBaseUrl() {
  const configured = typeof process !== 'undefined' && process.env
    ? String(process.env.STUDY_HELPER_PROXY_URL || '').trim()
    : '';
  return (configured || DEFAULT_PROXY_URL).replace(/\/+$/, '');
}

async function proxyRequest(proxyKey, path, options = {}) {
  const key = typeof proxyKey === 'string' ? proxyKey.trim() : '';
  if (!key) throw new ApiError('PROXY_KEY_MISSING', '尚未配置代理密钥。', 400);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs || PROXY_TIMEOUT_MS);
  let response;
  try {
    response = await fetch(`${proxyBaseUrl()}${path}`, {
      method: options.method || 'GET',
      headers: {
        authorization: `Bearer ${key}`,
        ...(options.body !== undefined ? { 'content-type': 'application/json' } : {}),
      },
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
      signal: controller.signal,
    });
  } catch (error) {
    if (controller.signal.aborted) {
      throw new ApiError('PROXY_TIMEOUT', '测试代理响应超时，请稍后重试。', 504);
    }
    throw new ApiError('PROXY_NETWORK', '无法连接测试代理，请检查网络后重试。', 502);
  } finally {
    clearTimeout(timeout);
  }
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    // A non-JSON failure is normalized below without exposing the body.
  }
  if (response.status === 401 || response.status === 403) {
    throw new ApiError('PROXY_KEY_INVALID', '测试密钥无效或已关闭', response.status);
  }
  if (response.status === 429) {
    throw new ApiError('PROXY_BUDGET', payload?.error?.message || '测试额度已用完。', 429);
  }
  if (response.status === 503) {
    throw new ApiError('PROXY_CHANNEL_CLOSED', payload?.error?.message || '测试通道已关闭。', 503);
  }
  if (!response.ok || !payload?.ok) {
    const message = typeof payload?.error?.message === 'string' && payload.error.message
      ? payload.error.message
      : '测试代理暂时不可用，请稍后重试。';
    throw new ApiError(payload?.error?.code || 'PROXY_FAILED', message, response.status >= 500 ? 502 : response.status);
  }
  return payload;
}

export async function getProxyModelCatalog(proxyKey) {
  try {
    const payload = await proxyRequest(proxyKey, '/v1/models', { timeoutMs: 20000 });
    const model = typeof payload.model === 'string' && payload.model.trim() ? payload.model.trim() : 'deepseek';
    return {
      available: true,
      providers: [{
        id: 'proxy',
        name: '内测通道',
        models: [{
          id: model,
          name: `DeepSeek（内测通道：${model}）`,
          description: '通过临时测试代理调用，不占用 DSH 模型配置。',
          inputModalities: ['text', 'image'],
        }],
      }],
      default: { provider: 'proxy', model },
      reason: null,
    };
  } catch (error) {
    return {
      available: false,
      providers: [],
      default: null,
      reason: error instanceof ApiError ? error.message : '无法读取测试代理模型。',
    };
  }
}

export async function callProxyModel(proxyKey, prompt) {
  const content = [{ type: 'text', text: String(prompt.user || '') }];
  for (const image of Array.isArray(prompt.images) ? prompt.images : []) {
    if (typeof image?.dataUrl !== 'string' || !image.dataUrl) {
      throw new ApiError('PROXY_IMAGE_INVALID', '发送到测试代理的图片格式无效。', 400);
    }
    content.push({ type: 'image', dataUrl: image.dataUrl });
  }
  const startedAt = Date.now();
  const payload = await proxyRequest(proxyKey, '/v1/chat', {
    method: 'POST',
    timeoutMs: prompt.timeoutMs || PROXY_TIMEOUT_MS,
    body: {
      system: typeof prompt.system === 'string' ? prompt.system : '',
      messages: [{ role: 'user', content }],
    },
  });
  const durationMs = Date.now() - startedAt;
  const text = typeof payload.text === 'string' ? payload.text.trim() : '';
  if (payload.finish?.kind === 'max-tokens') {
    throw new ApiError('MODEL_TRUNCATED', '模型服务商单次输出达到上限，本次回答可能被截断。请稍后重试、缩小提取范围，或改用输出上限更高的模型。', 502);
  }
  if (payload.finish?.kind === 'error') {
    throw new ApiError('MODEL_FAILED', '模型调用未完成，请稍后重试。', 502);
  }
  if (!text) throw new ApiError('MODEL_EMPTY', '模型没有返回可用文本。', 502);
  return {
    text,
    usage: payload.usage || null,
    durationMs,
    requestId: payload.requestId || null,
    traceId: null,
    provider: 'proxy',
    model: payload.model || 'deepseek',
  };
}
