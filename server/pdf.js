/** Save a compact, offline-readable PDF made from rasterized report pages. */

import { promises as fs, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { ApiError, safeFileName } from './util.js';

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MAX_PAGES = 100;
const MAX_PAGE_BYTES = 8 * 1024 * 1024;
const MAX_TOTAL_BYTES = 96 * 1024 * 1024;
const VERSION = '1.20.1';

export function exportDirectory() {
  const home = os.homedir();
  const desktop = path.join(home, 'Desktop');
  const documents = path.join(home, 'Documents');
  const parent = existsSync(desktop) ? desktop : existsSync(documents) ? documents : home;
  return path.join(parent, '学习助手导出');
}

function localStamp(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

function pdfDate(date = new Date()) {
  return `D:${date.toISOString().replace(/[-:T]/g, '').slice(0, 14)}Z`;
}

function jpegDimensions(bytes) {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('页面不是 JPEG 数据。');
  let offset = 2;
  while (offset + 8 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    let marker = bytes[offset + 1];
    while (marker === 0xff && offset + 2 < bytes.length) {
      offset += 1;
      marker = bytes[offset + 1];
    }
    offset += 2;
    if (marker === 0xd8 || marker === 0xd9) continue;
    if (marker === 0xda || marker === 0xd9) break;
    if (offset + 2 > bytes.length) break;
    const length = bytes.readUInt16BE(offset);
    if (length < 2 || offset + length > bytes.length) break;
    const isSOF = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isSOF && length >= 7) {
      return { height: bytes.readUInt16BE(offset + 3), width: bytes.readUInt16BE(offset + 5) };
    }
    offset += length;
  }
  throw new Error('无法读取 JPEG 页面尺寸。');
}

function decodeJpegPage(page) {
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/=\r\n]+)$/.exec(String(page?.dataUrl || ''));
  if (!match) throw new ApiError('INVALID_PDF_PAGE', 'PDF 页面必须是 JPEG data URL。', 400);
  const bytes = Buffer.from(match[1].replace(/\s+/g, ''), 'base64');
  if (bytes.length === 0 || bytes.length > MAX_PAGE_BYTES) {
    throw new ApiError('INVALID_PDF_PAGE', 'PDF 单页为空或超过 8 MB。', 413);
  }
  let dimensions;
  try { dimensions = jpegDimensions(bytes); } catch (error) { throw new ApiError('INVALID_PDF_PAGE', error.message, 400); }
  return { bytes, ...dimensions };
}

/**
 * Build a valid PDF 1.4 file with one full-page JPEG per page. No font or
 * external asset is embedded, so Chinese text and formula glyphs cannot turn
 * into missing-font boxes on another machine.
 */
export function buildJpegPdf(pages, meta = {}) {
  if (!Array.isArray(pages) || pages.length === 0) throw new ApiError('INVALID_PDF_PAGE', '没有可写入 PDF 的页面。', 400);
  if (pages.length > MAX_PAGES) throw new ApiError('TOO_MANY_PAGES', `报告超过 ${MAX_PAGES} 页，请减少题目数量后重试。`, 413);
  const decoded = pages.map(decodeJpegPage);
  const totalBytes = decoded.reduce((sum, page) => sum + page.bytes.length, 0);
  if (totalBytes > MAX_TOTAL_BYTES) throw new ApiError('PDF_TOO_LARGE', 'PDF 图片总大小超过 96 MB。', 413);

  const objects = new Map();
  const pageIds = [];
  const pageObjectCount = 3;
  for (let index = 0; index < decoded.length; index += 1) pageIds.push(4 + index * pageObjectCount);
  const size = 3 + decoded.length * pageObjectCount;
  const kids = pageIds.map((id) => `${id} 0 R`).join(' ');
  const title = String(meta.title || 'Study Helper Report')
    .replace(/[^\x20-\x7e]/g, ' ')
    .replace(/[()\\]/g, ' ')
    .slice(0, 120) || 'Study Helper Report';

  objects.set(1, Buffer.from('<< /Type /Catalog /Pages 2 0 R >>', 'ascii'));
  objects.set(2, Buffer.from(`<< /Type /Pages /Count ${decoded.length} /Kids [${kids}] >>`, 'ascii'));
  objects.set(3, Buffer.from(`<< /Title (${title}) /Producer (DSH Study Helper ${VERSION}) /CreationDate (${pdfDate()}) >>`, 'ascii'));

  decoded.forEach((page, index) => {
    const pageId = pageIds[index];
    const imageId = pageId + 1;
    const contentId = pageId + 2;
    const imageHeader = Buffer.from(
      `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.bytes.length} >>\nstream\n`,
      'ascii',
    );
    const imageObject = Buffer.concat([imageHeader, page.bytes, Buffer.from('\nendstream', 'ascii')]);
    const content = Buffer.from(
      `q\n${A4_WIDTH} 0 0 ${A4_HEIGHT} 0 0 cm\n/Im0 Do\nQ\n`,
      'ascii',
    );
    const contentObject = Buffer.concat([
      Buffer.from(`<< /Length ${content.length} >>\nstream\n`, 'ascii'),
      content,
      Buffer.from('endstream', 'ascii'),
    ]);
    objects.set(pageId, Buffer.from(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_WIDTH} ${A4_HEIGHT}] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`,
      'ascii',
    ));
    objects.set(imageId, imageObject);
    objects.set(contentId, contentObject);
  });

  const chunks = [Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', 'binary')];
  const offsets = new Map();
  let cursor = chunks[0].length;
  for (let id = 1; id <= size; id += 1) {
    const body = objects.get(id);
    if (!body) throw new Error(`PDF 对象 ${id} 缺失。`);
    const prefix = Buffer.from(`${id} 0 obj\n`, 'ascii');
    const suffix = Buffer.from('\nendobj\n', 'ascii');
    offsets.set(id, cursor);
    chunks.push(prefix, body, suffix);
    cursor += prefix.length + body.length + suffix.length;
  }
  const xrefOffset = cursor;
  const xrefLines = [`xref`, `0 ${size + 1}`, '0000000000 65535 f '];
  for (let id = 1; id <= size; id += 1) {
    xrefLines.push(`${String(offsets.get(id)).padStart(10, '0')} 00000 n `);
  }
  xrefLines.push('trailer', `<< /Size ${size + 1} /Root 1 0 R /Info 3 0 R >>`, 'startxref', String(xrefOffset), '%%EOF');
  const trailer = Buffer.from(`${xrefLines.join('\n')}\n`, 'ascii');
  chunks.push(trailer);
  return Buffer.concat(chunks);
}

export async function savePdfFile(pages, meta = {}) {
  const pdf = buildJpegPdf(pages, meta);
  const dir = exportDirectory();
  await fs.mkdir(dir, { recursive: true });
  const date = new Date();
  const id = randomBytes(5).toString('hex');
  const subject = safeFileName(String(meta.subject || '学习报告'), '学习报告', 24);
  const kind = safeFileName(String(meta.kind || '学习报告'), '学习报告', 12);
  const name = `${subject}-${kind}-${localStamp(date)}-${id}.pdf`;
  const filePath = path.join(dir, name);
  await fs.writeFile(filePath, pdf, { flag: 'wx' });
  return { id, name, path: filePath, bytes: pdf.length, pages: pages.length, directory: dir };
}

function assertId(id) {
  if (!/^[a-f0-9]{10}$/.test(String(id || ''))) throw new ApiError('INVALID_EXPORT_ID', '导出文件标识无效。', 400);
}

export async function findExportFile(id) {
  assertId(id);
  const dir = exportDirectory();
  let names = [];
  try { names = await fs.readdir(dir); } catch { throw new ApiError('EXPORT_NOT_FOUND', '找不到导出文件，可能已被移动或删除。', 404); }
  const name = names.find((entry) => entry.endsWith(`-${id}.pdf`));
  if (!name) throw new ApiError('EXPORT_NOT_FOUND', '找不到导出文件，可能已被移动或删除。', 404);
  return { path: path.join(dir, name), name };
}

export async function revealExportFile(id) {
  const file = await findExportFile(id);
  const command = process.platform === 'win32' ? 'explorer.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open';
  const args = process.platform === 'win32' ? ['/select,', file.path] : [path.dirname(file.path)];
  const child = spawn(command, args, { detached: true, stdio: 'ignore', windowsHide: false });
  child.unref();
  return { ok: true };
}
