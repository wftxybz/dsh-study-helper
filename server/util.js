/** Small HTTP, text and privacy helpers shared by the Study Helper Host modules. */

export class ApiError extends Error {
  constructor(code, message, status = 400, details = undefined) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function sendJson(response, status, payload, method = 'GET') {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body, 'utf8'),
    'cache-control': 'no-store, max-age=0',
    'pragma': 'no-cache',
    'x-content-type-options': 'nosniff',
  });
  response.end(method === 'HEAD' ? undefined : body);
}

export function sendBytes(response, status, bytes, headers = {}) {
  response.writeHead(status, {
    'content-length': bytes.length,
    'cache-control': 'private, no-store',
    'x-content-type-options': 'nosniff',
    ...headers,
  });
  response.end(bytes);
}

export function readJson(request, limit = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let size = 0;
    const chunks = [];
    const fail = (error) => {
      if (settled) return;
      settled = true;
      reject(error);
    };
    request.on('data', (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > limit) {
        fail(new ApiError('PAYLOAD_TOO_LARGE', '请求内容过大。', 413));
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      if (settled) return;
      settled = true;
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (raw === '') {
        resolve({});
        return;
      }
      try {
        const value = JSON.parse(raw);
        if (value === null || typeof value !== 'object' || Array.isArray(value)) {
          reject(new ApiError('BAD_REQUEST', '请求格式无效。', 400));
          return;
        }
        resolve(value);
      } catch {
        reject(new ApiError('BAD_REQUEST', '请求不是有效的 JSON。', 400));
      }
    });
    request.on('error', (error) => fail(error));
  });
}

export function cleanText(value, maxLength = 500) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/\u0000/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLength);
}

export function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function shortError(error, maxLength = 280) {
  return String(error?.message || error || '未知错误').replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

export function nowIso() {
  return new Date().toISOString();
}

/**
 * Remove labelled personal details before any text reaches a model. Images are
 * never sent to a model, so this sanitizer only has to cover OCR text. The UI
 * additionally lets the learner review and redact the text by hand.
 */
export function sanitizePersonalData(input) {
  if (typeof input !== 'string') return '';
  return input
    .replace(/((?:姓名|学生姓名|考生姓名|Name)\s*[:：]\s*)[^\n，,;；]{1,32}/gi, '$1[已移除]')
    .replace(/((?:学号|考号|准考证号|考生号|Student\s*ID|Student\s*Number)\s*[:：]?\s*)[A-Za-z0-9_-]{4,}/gi, '$1[已移除]')
    .replace(/((?:班级|年级|学校|所在学校|School|Class)\s*[:：]\s*)[^\n，,;；]{1,48}/gi, '$1[已移除]')
    .replace(/((?:电话|手机号|联系方式|Tel|Phone)\s*[:：]\s*)[+\d][\d\s-]{5,}/gi, '$1[已移除]');
}

export function sanitizeDataForModel(value, depth = 0, maxStringLength = 60000) {
  if (depth > 8) return '';
  if (typeof value === 'string') return sanitizePersonalData(cleanText(value, maxStringLength));
  if (Array.isArray(value)) return value.slice(0, 60).map((item) => sanitizeDataForModel(item, depth + 1, maxStringLength));
  if (isPlainObject(value)) {
    const result = {};
    for (const [key, entry] of Object.entries(value).slice(0, 80)) {
      result[key] = sanitizeDataForModel(entry, depth + 1, maxStringLength);
    }
    return result;
  }
  if (typeof value === 'number' || typeof value === 'boolean' || value === null) return value;
  return undefined;
}

export function safeFileName(name, fallback = '学习报告', maxLength = 60) {
  let value = String(name ?? '')
    .normalize('NFC')
    .replace(/[\u0000-\u001f<>:"/\\|?*]/g, '_')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, maxLength)
    .trim();
  const reserved = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
  if (value === '' || reserved.test(value) || /^[._\s]+$/.test(value)) value = fallback;
  return value;
}

export function previewText(value, maxLength = 1200) {
  const text = cleanText(String(value ?? ''), maxLength + 1);
  return text.length > maxLength ? `${text.slice(0, maxLength)}\n…（内容已截断）` : text;
}
