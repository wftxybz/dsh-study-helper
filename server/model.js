/** Read DSH's configured model catalog and make one-shot structured-output calls. */

import { ApiError, shortError } from './util.js';

function defaultSelection(ctx) {
  try {
    const selection = ctx.get('agentDefaultModel')?.currentSelection?.();
    if (selection && typeof selection.provider === 'string' && typeof selection.model === 'string') {
      return { provider: selection.provider, model: selection.model };
    }
  } catch { /* optional service */ }
  return null;
}

export async function listModelCatalog(ctx) {
  const llm = ctx.get('llm');
  if (!llm || typeof llm.stream !== 'function') {
    return { available: false, providers: [], default: null, reason: '当前 DSH 组合未提供模型服务。' };
  }
  const fallback = defaultSelection(ctx);
  let providers = [];
  try {
    const rawProviders = await llm.listProviders();
    for (const entry of Array.isArray(rawProviders) ? rawProviders : []) {
      const id = typeof entry === 'string' ? entry : entry?.id;
      if (typeof id !== 'string' || !id) continue;
      const name = typeof entry === 'object' && entry?.name ? String(entry.name) : id;
      let models = [];
      try {
        const rawModels = await llm.listModels(id);
        models = (Array.isArray(rawModels) ? rawModels : [])
          .filter((model) => model && typeof model.id === 'string')
          .map((model) => ({
            id: model.id,
            name: typeof model.name === 'string' && model.name ? model.name : model.id,
            description: typeof model.description === 'string' ? model.description.slice(0, 240) : '',
            inputModalities: Array.isArray(model.inputModalities) ? model.inputModalities.slice(0, 4) : null,
          }));
      } catch { /* one provider may expose no catalog; other routes still work */ }
      providers.push({ id, name, models });
    }
  } catch (error) {
    return {
      available: false,
      providers: [],
      default: fallback,
      reason: `读取 DSH 模型目录失败：${shortError(error)}`,
    };
  }
  let resolvedDefault = fallback;
  if (resolvedDefault && !providers.some((provider) => provider.id === resolvedDefault.provider && provider.models.some((model) => model.id === resolvedDefault.model))) {
    // The route may still be directly callable, so keep the default advertised by DSH.
  }
  if (!resolvedDefault) {
    const first = providers.find((provider) => provider.models.length > 0);
    if (first) resolvedDefault = { provider: first.id, model: first.models[0].id };
  }
  const hasModels = providers.some((provider) => provider.models.length > 0) || Boolean(fallback);
  return {
    available: hasModels,
    providers,
    default: resolvedDefault,
    reason: hasModels ? null : 'DSH 当前没有已配置且可用的模型，请先在 DSH 中配置模型。',
  };
}

export async function resolveModel(ctx, requested) {
  const llm = ctx.get('llm');
  if (!llm || typeof llm.stream !== 'function') {
    throw new ApiError('MODEL_UNAVAILABLE', '当前 DSH 组合未提供模型服务。', 503);
  }
  const cleanProvider = typeof requested?.provider === 'string' ? requested.provider.trim().slice(0, 120) : '';
  const cleanModel = typeof requested?.model === 'string' ? requested.model.trim().slice(0, 160) : '';
  let selection = cleanProvider && cleanModel ? { provider: cleanProvider, model: cleanModel } : defaultSelection(ctx);
  if (!selection) {
    const catalog = await listModelCatalog(ctx);
    selection = catalog.default;
  }
  if (!selection) throw new ApiError('MODEL_UNAVAILABLE', '当前没有可用的 DSH 模型，请先在 DSH 中配置模型。', 503);
  return { llm, provider: selection.provider, model: selection.model };
}

/**
 * Run one provider attempt. Errors are normalized into readable ApiErrors and
 * the terminal finish chunk decides success, so a partial stream is never
 * treated as a complete structured answer.
 */
export async function callModel(ctx, route, prompt) {
  const startedAt = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), prompt.timeoutMs || 150000);
  let resultText = '';
  let finish = null;
  let usage = null;
  let requestId = null;
  let traceId = null;
  let thrown = null;
  try {
    const content = [{ type: 'text', text: prompt.user }];
    for (const attachment of Array.isArray(prompt.images) ? prompt.images : []) {
      content.push({ type: 'image', attachment });
    }
    let reasoningEffort = prompt.reasoningEffort;
    if (!reasoningEffort) {
      try {
        const info = await route.llm.resolveModelInfo?.(route.provider, route.model);
        const efforts = Array.isArray(info?.reasoning?.efforts) ? info.reasoning.efforts.map((item) => String(item?.id || '')) : [];
        const preferred = Array.isArray(prompt.reasoningPreference) && prompt.reasoningPreference.length > 0
          ? prompt.reasoningPreference.map((id) => String(id))
          : ['low', 'minimal', 'off'];
        reasoningEffort = preferred.find((id) => efforts.includes(id)) || (efforts.length > 0 ? efforts[0] : undefined);
      } catch { /* keep the provider default when capability lookup fails */ }
    }
    const options = {
      provider: route.provider,
      model: route.model,
      system: prompt.system,
      messages: [{ role: 'user', content }],
      ...(prompt.maxTokens ? { maxTokens: prompt.maxTokens } : {}),
      ...(reasoningEffort ? { reasoningEffort } : {}),
      signal: controller.signal,
    };
    for await (const chunk of route.llm.stream(options)) {
      if (chunk?.type === 'text-delta') resultText += String(chunk.text ?? '');
      else if (chunk?.type === 'usage') usage = chunk.usage || null;
      else if (chunk?.type === 'finish') {
        finish = chunk.reason || null;
        requestId = chunk.requestId || null;
        traceId = chunk.traceId || null;
      }
    }
  } catch (error) {
    thrown = error;
  } finally {
    clearTimeout(timeout);
  }
  const durationMs = Date.now() - startedAt;
  if (thrown) {
    throw new ApiError('MODEL_FAILED', `模型调用失败：${shortError(thrown)}`, 502, { provider: route.provider, model: route.model });
  }
  if (finish && (finish.kind === 'error' || finish.kind === 'aborted')) {
    const code = finish.failure?.code ? `（${finish.failure.code}）` : '';
    const reason = controller.signal.aborted ? '模型响应超时' : '模型调用未完成';
    throw new ApiError('MODEL_FAILED', `${reason}：${finish.kind}${code}`, controller.signal.aborted ? 504 : 502, {
      provider: route.provider,
      model: route.model,
      failure: finish.failure || null,
    });
  }
  if (finish?.kind === 'max-tokens') {
    throw new ApiError('MODEL_TRUNCATED', '模型服务商单次输出达到上限，JSON 可能不完整。请稍后重试；已完成的题目会保留。', 502, {
      provider: route.provider,
      model: route.model,
    });
  }
  if (!resultText.trim()) {
    throw new ApiError('MODEL_EMPTY', '模型没有返回可用文本。', 502, { provider: route.provider, model: route.model });
  }
  return {
    text: resultText.trim(),
    usage,
    durationMs,
    requestId,
    traceId,
    provider: route.provider,
    model: route.model,
  };
}
