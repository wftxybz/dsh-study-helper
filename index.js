/** Host half of Study Helper: model orchestration, document parsing, checks and PDF saving. */

import { promises as fs } from 'node:fs';
import { ApiError, isPlainObject, previewText, readJson, sanitizeDataForModel, sanitizePersonalData, sendBytes, sendJson, shortError } from './server/util.js';
import { listModelCatalog, callModel, resolveModel } from './server/model.js';
import { recognizeImageWithModel } from './server/vision.js';
import { STAGES, buildRepairPrompt, buildStagePrompt, buildVerifyPrompt } from './server/prompts.js';
import { auditProject, autoVerificationReasons, parseJsonObject, validateStage, validateVerification } from './server/validate.js';
import { exportDirectory, findExportFile, revealExportFile, savePdfFile } from './server/pdf.js';
import { runNotes, MAX_SOURCE_CHARS, MAX_REQUEST_CHARS } from './server/notes.js';
import { parseEditedText, parseExtractDocument } from './server/document-parse.js';
import { EXTRACT_TEMPLATES, FIELD_TYPES, GRANULARITIES, OUTPUT_FORMATS, validateExtractContract } from './server/extract-contract.js';
import { auditExtractExport, exportExtractJson, mergeExtractDraft, reviewExtractDraft, runExtract } from './server/extract.js';
import { DEFAULT_DOC_TYPE, publicDocTypes } from './server/extract-doctypes.js';
import { EXTRACT_TEXT_MAX_TOKENS, MAX_TEXT_ATTEMPTS, runConsolidateExtractText, runExtractText } from './server/extract-text.js';

export const inject = ['webServer'];

const NAME = 'study-helper';
const VERSION = '1.21.1';
const PREFIX = '/api/study-helper';
const MAX_JSON_BODY = 2 * 1024 * 1024;
const MAX_OCR_BODY = 40 * 1024 * 1024;
const MAX_PDF_BODY = 128 * 1024 * 1024;
const MAX_EXTRACT_BODY = 48 * 1024 * 1024;
const MAX_AUTO_VERIFICATIONS = 3;

function requestProxyKey(request) {
  const value = request.headers['x-study-proxy-key'];
  return typeof value === 'string' ? value.trim().slice(0, 300) : '';
}

function withProxyKey(body, request) {
  const proxyKey = requestProxyKey(request);
  return proxyKey ? { ...body, proxyKey } : body;
}

/**
 * Run one model stage and give the same model exactly one repair attempt when
 * JSON or rule checks fail. Outputs are always normalized to the fixed schema.
 */
async function runStage(ctx, body) {
  const stage = typeof body.stage === 'string' ? body.stage : '';
  if (!STAGES.includes(stage)) throw new ApiError('INVALID_STAGE', '未知的任务阶段。', 400);
  if (body.payload === null || typeof body.payload !== 'object' || Array.isArray(body.payload)) {
    throw new ApiError('INVALID_PAYLOAD', '任务输入格式无效。', 400);
  }
  const payload = sanitizeDataForModel(body.payload);
  if (stage === 'extract' && (typeof payload.ocrText !== 'string' || payload.ocrText.trim().length < 2)) {
    throw new ApiError('EMPTY_OCR', 'OCR 文本为空或太短，请先核对或粘贴题目文字。', 400);
  }
  if (stage !== 'extract') {
    if (!payload.question || typeof payload.question !== 'object') {
      throw new ApiError('INVALID_PAYLOAD', '缺少已确认的题目信息。', 400);
    }
    if (typeof payload.question.stem !== 'string' || payload.question.stem.trim() === '') {
      throw new ApiError('EMPTY_STEM', '题干为空，请先核对题目。', 400);
    }
  }
  const route = await resolveModel(ctx, body);
  const prompt = buildStagePrompt(stage, payload);
  const startedAt = Date.now();
  let repairs = 0;
  let totalDurationMs = 0;
  let lastUsage = null;
  let lastRequestId = null;
  let lastRaw = '';
  let lastText = '';
  let lastValidation = null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const activePrompt = attempt === 0
      ? prompt
      : buildRepairPrompt(prompt, lastText, lastValidation?.errors || ['输出不是合法 JSON 对象。']);
    const call = await callModel(ctx, route, activePrompt);
    repairs += attempt;
    totalDurationMs += call.durationMs;
    lastUsage = call.usage || lastUsage;
    lastRequestId = call.requestId || lastRequestId;
    lastRaw = call.text;
    lastText = call.text;
    const parsed = parseJsonObject(call.text);
    if (parsed === null) {
      lastValidation = {
        ok: false,
        output: null,
        errors: ['输出不是合法 JSON 对象；必须去掉 Markdown 围栏和多余文字，只返回一个 JSON 对象。'],
        warnings: [],
      };
    } else {
      lastValidation = validateStage(stage, parsed, payload);
    }
    if (lastValidation.ok) {
      return {
        ok: true,
        stage,
        output: lastValidation.output,
        check: {
          ok: true,
          errors: [],
          warnings: lastValidation.warnings || [],
          arithmetic: stage === 'example' || stage === 'solution' ? 'checked_simple_equalties' : 'not_applicable',
        },
        meta: {
          provider: route.provider,
          model: route.model,
          durationMs: totalDurationMs,
          usage: lastUsage,
          repairs,
          requestId: lastRequestId,
          generatedAt: new Date().toISOString(),
          engineVersion: VERSION,
        },
      };
    }
    lastText = call.text;
  }
  throw new ApiError(
    'MODEL_JSON_INVALID',
    '模型连续两次没有返回通过程序校验的 JSON，未保存为报告。可以重试、换一个模型，或返回核对题目。',
    422,
    {
      stage,
      validationErrors: lastValidation?.errors || [],
      warnings: lastValidation?.warnings || [],
      rawPreview: previewText(lastRaw, 1400),
    },
  );
}

/**
 * Optional independent review. This is the expensive stage, so auto mode is
 * strictly risk-gated and capped; strict mode is explicit user opt-in.
 */
export async function runVerification(ctx, body) {
  const mode = ['auto', 'strict', 'off'].includes(body.mode) ? body.mode : 'auto';
  if (mode === 'off') {
    return { mode, results: {}, skipped: [], calls: 0, autoLimit: MAX_AUTO_VERIFICATIONS, requestedAt: new Date().toISOString() };
  }
  const project = body.project;
  if (!isPlainObject(project) || !Array.isArray(project.questions)) {
    throw new ApiError('INVALID_PAYLOAD', '复核输入缺少题目。', 400);
  }
  const route = await resolveModel(ctx, body);
  const audit = isPlainObject(body.audit) ? body.audit : {};
  const candidates = [];
  const skipped = [];
  for (const question of project.questions.slice(0, 12)) {
    const qid = typeof question?.question_id === 'string' ? question.question_id : '';
    if (!qid) continue;
    const solutionWrapper = project.results?.solutions?.[qid];
    const innerSolution = isPlainObject(solutionWrapper?.solution) ? solutionWrapper.solution : null;
    if (!innerSolution) {
      skipped.push({ question_id: qid, reason: '尚无解析结果' });
      continue;
    }
    const reasons = mode === 'strict'
      ? ['用户选择严格模式：逐题复核']
      : autoVerificationReasons(question, solutionWrapper, audit);
    if (reasons.length === 0) {
      skipped.push({ question_id: qid, reason: '未命中自动复核条件' });
      continue;
    }
    candidates.push({ question, qid, innerSolution, reasons });
  }
  let selected = candidates;
  if (mode === 'auto' && candidates.length > MAX_AUTO_VERIFICATIONS) {
    selected = candidates.slice(0, MAX_AUTO_VERIFICATIONS);
    for (const extra of candidates.slice(MAX_AUTO_VERIFICATIONS)) {
      skipped.push({ question_id: extra.qid, reason: `自动复核最多 ${MAX_AUTO_VERIFICATIONS} 题，本题留待人工复核` });
    }
  }
  const results = {};
  let calls = 0;
  for (const candidate of selected) {
    const question = candidate.question;
    const qid = candidate.qid;
    const knowledge = project.results?.knowledge?.[qid] || {};
    const payload = sanitizeDataForModel({
      subject: project.subject || '待确认',
      documentType: project.documentType || '未知',
      question,
      knowledge,
      solution: candidate.innerSolution,
    });
    try {
      const prompt = buildVerifyPrompt(payload);
      const call = await callModel(ctx, route, prompt);
      calls += 1;
      const parsed = parseJsonObject(call.text);
      const validation = validateVerification(parsed, qid);
      if (!validation.ok) {
        results[qid] = {
          question_id: qid,
          error: `复核输出未通过结构校验：${validation.errors.slice(0, 4).join('；')}`,
          reasons: candidate.reasons,
          meta: { provider: route.provider, model: route.model, durationMs: call.durationMs, usage: call.usage, requestId: call.requestId },
        };
      } else {
        results[qid] = {
          ...validation.output,
          warnings: validation.warnings || [],
          reasons: candidate.reasons,
          meta: { provider: route.provider, model: route.model, durationMs: call.durationMs, usage: call.usage, requestId: call.requestId },
        };
      }
    } catch (error) {
      calls += 1;
      results[qid] = {
        question_id: qid,
        error: shortError(error, 300),
        reasons: candidate.reasons,
        meta: { provider: route.provider, model: route.model },
      };
    }
  }
  return { mode, results, skipped, calls, autoLimit: MAX_AUTO_VERIFICATIONS, requestedAt: new Date().toISOString() };
}

function methodNotAllowed(response, allow) {
  response.writeHead(405, {
    allow,
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  response.end(JSON.stringify({ ok: false, error: { code: 'METHOD_NOT_ALLOWED', message: '请求方法不受支持。' } }));
}

export function apply(ctx) {
  async function handle(request, response, peer) {
    const method = String(request.method || 'GET').toUpperCase();
    try {
      if (peer?.principal && peer.principal.kind !== 'owner') {
        throw new ApiError('FORBIDDEN', '仅 DSH 所有者可以使用学习助手。', 403);
      }
      const requestUrl = new URL(request.url || '/', 'http://localhost');
      const pathname = requestUrl.pathname;
      if (!pathname.startsWith(PREFIX)) throw new ApiError('NOT_FOUND', '接口不存在。', 404);
      if (pathname !== PREFIX && !pathname.startsWith(`${PREFIX}/`)) throw new ApiError('NOT_FOUND', '接口不存在。', 404);
      const route = pathname.slice(PREFIX.length) || '/';

      if (method === 'GET' || method === 'HEAD') {
        if (route === '/info') {
          return sendJson(response, 200, {
            ok: true,
            info: {
              name: NAME,
              version: VERSION,
              exportDir: exportDirectory(),
              ocr: { engine: 'model-vision', available: true, localOnly: false },
              limits: { maxImages: 4, maxImageBytes: 20 * 1024 * 1024, maxQuestions: 12 },
              review: { modes: ['auto', 'strict', 'off'], autoLimit: MAX_AUTO_VERIFICATIONS, default: 'auto' },
              notes: { maxImages: 8, maxSourceChars: MAX_SOURCE_CHARS, maxRequestChars: MAX_REQUEST_CHARS },
              extract: { maxDocumentBytes: 25 * 1024 * 1024, maxDocumentChars: 250000, maxFields: 16, maxChunks: 80, content: ['txt', 'md', 'docx', 'pdf', 'png', 'jpg', 'webp'] },
              extractText: {
                logic: 'extract_text',
                defaultDocType: DEFAULT_DOC_TYPE.code,
                docTypes: publicDocTypes().map((entry) => ({ code: entry.code, label: entry.label })),
                plainText: true,
                maxTokens: EXTRACT_TEXT_MAX_TOKENS,
                maxAttemptsPerChunk: MAX_TEXT_ATTEMPTS,
                pdfRerunsModel: false,
              },
            },
          }, method);
        }
        if (route === '/models') {
          return sendJson(response, 200, { ok: true, ...(await listModelCatalog(ctx, requestProxyKey(request))) }, method);
        }
        if (route === '/extract/templates') {
          return sendJson(response, 200, {
            ok: true,
            templates: EXTRACT_TEMPLATES,
            fieldTypes: FIELD_TYPES,
            granularities: GRANULARITIES,
            outputFormats: OUTPUT_FORMATS,
          }, method);
        }
        if (route === '/extract/text/doctypes') {
          return sendJson(response, 200, {
            ok: true,
            defaultDocType: DEFAULT_DOC_TYPE.code,
            docTypes: publicDocTypes(),
          }, method);
        }
        const fileMatch = /^\/export\/([a-f0-9]{10})\/file$/.exec(route);
        if (fileMatch) {
          const file = await findExportFile(fileMatch[1]);
          const bytes = await fs.readFile(file.path);
          return sendBytes(response, 200, method === 'HEAD' ? Buffer.alloc(0) : bytes, {
            'content-type': 'application/pdf',
            'content-disposition': `attachment; filename="study-report.pdf"; filename*=UTF-8''${encodeURIComponent(file.name)}`,
            'content-length': String(bytes.length),
          });
        }
        throw new ApiError('NOT_FOUND', '接口不存在。', 404);
      }

      if (method !== 'POST') {
        methodNotAllowed(response, 'GET, HEAD, POST');
        return;
      }
      if (request.headers['x-study-helper'] !== '1') {
        throw new ApiError('FORBIDDEN', '缺少学习助手请求标识。', 403);
      }

      if (route === '/ocr') {
        const body = await readJson(request, MAX_OCR_BODY);
        const result = await recognizeImageWithModel(ctx, withProxyKey(body, request), body.mode === 'notes' ? 'notes' : 'question');
        return sendJson(response, 200, { ok: true, ...result });
      }
      if (route === '/sanitize') {
        const body = await readJson(request, MAX_JSON_BODY);
        const original = typeof body.text === 'string' ? body.text : '';
        const cleaned = sanitizePersonalData(original);
        return sendJson(response, 200, {
          ok: true,
          text: cleaned,
          changed: cleaned !== original.replace(/\r\n?/g, '\n'),
        });
      }
      if (route === '/stage') {
        const body = await readJson(request, MAX_JSON_BODY);
        return sendJson(response, 200, await runStage(ctx, withProxyKey(body, request)));
      }
      if (route === '/audit') {
        const body = await readJson(request, MAX_JSON_BODY);
        return sendJson(response, 200, { ok: true, audit: auditProject(body.project) });
      }
      if (route === '/verify') {
        const body = await readJson(request, MAX_JSON_BODY);
        return sendJson(response, 200, { ok: true, verification: await runVerification(ctx, withProxyKey(body, request)) });
      }
      if (route === '/export') {
        const body = await readJson(request, MAX_PDF_BODY);
        const saved = await savePdfFile(body.pages, {
          title: typeof body.title === 'string' ? body.title : 'Study Report',
          subject: typeof body.subject === 'string' ? body.subject : '学习报告',
        });
        return sendJson(response, 200, { ok: true, export: saved });
      }
      if (route === '/export/reveal') {
        const body = await readJson(request, MAX_JSON_BODY);
        return sendJson(response, 200, await revealExportFile(body.id));
      }
      // ---- Board-knowledge module (knowledge output only; extraction is independent) ----
      if (route === '/notes/summarize') {
        const body = await readJson(request, MAX_JSON_BODY);
        return sendJson(response, 200, await runNotes(ctx, withProxyKey(body, request), 'auto'));
      }
      if (route === '/notes/export') {
        const body = await readJson(request, MAX_PDF_BODY);
        const saved = await savePdfFile(body.pages, {
          title: typeof body.title === 'string' ? body.title : '课堂总结',
          subject: typeof body.subject === 'string' ? body.subject : '课堂总结',
          kind: body.mode === 'custom' ? '信息提取' : '课堂总结',
        });
        return sendJson(response, 200, { ok: true, export: saved });
      }
      // ---- Text information extraction: independent first-class module ----
      if (route === '/extract/parse') {
        const body = await readJson(request, MAX_EXTRACT_BODY);
        return sendJson(response, 200, { ok: true, document: await parseExtractDocument(ctx, withProxyKey(body, request)) });
      }
      if (route === '/extract/parse-text') {
        const body = await readJson(request, MAX_JSON_BODY);
        return sendJson(response, 200, { ok: true, document: parseEditedText(body) });
      }
      if (route === '/extract/contract/validate') {
        const body = await readJson(request, MAX_JSON_BODY);
        return sendJson(response, 200, { ok: true, ...validateExtractContract(body.contract) });
      }
      if (route === '/extract/run') {
        const body = await readJson(request, MAX_EXTRACT_BODY);
        return sendJson(response, 200, await runExtract(ctx, withProxyKey(body, request)));
      }
      if (route === '/extract/text/run') {
        const body = await readJson(request, MAX_EXTRACT_BODY);
        return sendJson(response, 200, await runExtractText(ctx, withProxyKey(body, request)));
      }
      if (route === '/extract/text/consolidate') {
        const body = await readJson(request, MAX_EXTRACT_BODY);
        return sendJson(response, 200, await runConsolidateExtractText(ctx, withProxyKey(body, request)));
      }
      if (route === '/extract/review') {
        const body = await readJson(request, MAX_EXTRACT_BODY);
        return sendJson(response, 200, reviewExtractDraft(body));
      }
      if (route === '/extract/merge') {
        const body = await readJson(request, MAX_EXTRACT_BODY);
        return sendJson(response, 200, mergeExtractDraft(body));
      }
      if (route === '/extract/export/json') {
        const body = await readJson(request, MAX_EXTRACT_BODY);
        return sendJson(response, 200, exportExtractJson(body));
      }
      if (route === '/extract/export/pdf') {
        const body = await readJson(request, MAX_PDF_BODY);
        auditExtractExport(body);
        const saved = await savePdfFile(body.pages, {
          title: typeof body.title === 'string' ? body.title : '信息提取',
          subject: typeof body.subject === 'string' ? body.subject : '信息提取',
          kind: '信息提取',
        });
        return sendJson(response, 200, { ok: true, export: saved });
      }
      if (route === '/extract/text/export/pdf') {
        const body = await readJson(request, MAX_PDF_BODY);
        if (typeof body.text !== 'string' || !body.text.trim()) {
          throw new ApiError('EXTRACT_TEXT_REQUIRED', '没有可导出的提取文本。', 400);
        }
        const saved = await savePdfFile(body.pages, {
          title: typeof body.title === 'string' ? body.title : '信息提取',
          subject: typeof body.subject === 'string' ? body.subject : '信息提取',
          kind: '信息提取',
        });
        return sendJson(response, 200, { ok: true, export: saved });
      }
      throw new ApiError('NOT_FOUND', '接口不存在。', 404);
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 500;
      const code = error instanceof ApiError ? error.code : 'INTERNAL';
      const message = error instanceof ApiError
        ? error.message
        : `学习助手内部错误：${shortError(error, 300)}`;
      try { ctx.logger?.warn?.(`study-helper: ${code}: ${message.slice(0, 360)}`); } catch { /* logging must not hide the response */ }
      if (!response.headersSent) {
        try {
          sendJson(response, status, {
            ok: false,
            error: {
              code,
              message,
              ...(error instanceof ApiError && error.details !== undefined ? { details: error.details } : {}),
            },
          });
        } catch { try { response.end(); } catch { /* connection already ended */ } }
      } else {
        try { response.end(); } catch { /* connection already ended */ }
      }
    }
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: PREFIX,
    auth: 'required',
    handler: handle,
  }), 'study-helper: authenticated API');
}
