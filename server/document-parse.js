/**
 * First-class document intake for the Information Extractor.
 *
 * The parser keeps a block graph (headings, paragraphs, tables) with stable
 * block ids and page/section locators. Every later citation is verified
 * against these blocks, never against a model paraphrase.
 */

import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ApiError, cleanText, isPlainObject, safeFileName, shortError } from './util.js';
import { recognizeImageWithModel } from './vision.js';

export const DOCUMENT_VERSION = '1.0.0';
export const MAX_DOCUMENT_BYTES = 25 * 1024 * 1024;
export const MAX_DOCUMENT_CHARS = 250000;
export const MAX_PDF_PAGES = 40;
const MAX_BLOCKS = 8000;

const IMAGE_TYPES = new Map([
  ['png', 'image/png'],
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
  ['webp', 'image/webp'],
]);

/**
 * pdf.js needs its packaged character maps and font tables to decode CJK
 * text layers. Exported for the regression test because missing CMaps fail
 * silently by dropping Chinese glyphs rather than throwing.
 */
export function pdfJsResourceOptions() {
  try {
    const entry = fileURLToPath(import.meta.resolve('pdfjs-dist/legacy/build/pdf.mjs'));
    const packageRoot = path.resolve(path.dirname(entry), '..', '..');
    const resourceUrl = (name) => `${path.join(packageRoot, name).replace(/\\/g, '/')}/`;
    return {
      cMapUrl: resourceUrl('cmaps'),
      cMapPacked: true,
      standardFontDataUrl: resourceUrl('standard_fonts'),
      wasmUrl: resourceUrl('wasm'),
    };
  } catch {
    return {};
  }
}

function extensionOf(name) {
  const match = /\.([a-z0-9]+)$/i.exec(String(name || ''));
  return match ? match[1].toLowerCase() : '';
}

function decodeBase64Document(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new ApiError('EMPTY_DOCUMENT', '请选择要解析的文档或图片。', 400);
  }
  const cleaned = value.replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned)) throw new ApiError('INVALID_DOCUMENT', '文档内容不是有效的 Base64。', 400);
  const bytes = Buffer.from(cleaned, 'base64');
  if (bytes.length === 0) throw new ApiError('EMPTY_DOCUMENT', '文档为空。', 400);
  if (bytes.length > MAX_DOCUMENT_BYTES) {
    throw new ApiError('DOCUMENT_TOO_LARGE', `文档超过 ${Math.round(MAX_DOCUMENT_BYTES / 1024 / 1024)} MB，请先压缩或拆分。`, 413);
  }
  return bytes;
}

function decodeTextBytes(bytes) {
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return new TextDecoder('utf-8').decode(bytes.subarray(3));
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes.subarray(2));
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes.subarray(2));
  if (bytes.includes(0)) throw new ApiError('UNSUPPORTED_TEXT_ENCODING', '这个文本文件不是 UTF-8 / UTF-16 编码，请另存为 UTF-8 后再试。', 415);
  return new TextDecoder('utf-8').decode(bytes);
}

function decodeEntities(value) {
  return String(value || '')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      try { return String.fromCodePoint(parseInt(hex, 16)); } catch { return ''; }
    })
    .replace(/&#(\d+);/g, (_, num) => {
      try { return String.fromCodePoint(Number(num)); } catch { return ''; }
    })
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

function plainInline(value) {
  return decodeEntities(String(value || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)([^*_]+?)\1/g, '$2')
    .replace(/`([^`]+)`/g, '$1'))
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function htmlToRawBlocks(html) {
  const blocks = [];
  const pattern = /<h([1-6])[^>]*>([\s\S]*?)<\/h\1>|<p[^>]*>([\s\S]*?)<\/p>|<table[^>]*>([\s\S]*?)<\/table>|<(ul|ol)[^>]*>([\s\S]*?)<\/\5>/gi;
  let match;
  while ((match = pattern.exec(String(html || ''))) !== null) {
    if (match[1]) {
      const text = plainInline(match[2]);
      if (text) blocks.push({ type: 'heading', level: Number(match[1]), text });
    } else if (match[3] !== undefined) {
      const text = plainInline(match[3]);
      if (text) blocks.push({ type: 'paragraph', text });
    } else if (match[4] !== undefined) {
      const rows = [];
      const rowsHtml = match[4].match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) || [];
      rowsHtml.forEach((rowHtml) => {
        const cells = [];
        const cellPattern = /<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi;
        let cell;
        while ((cell = cellPattern.exec(rowHtml)) !== null) cells.push(plainInline(cell[1]).replace(/\n+/g, ' ').trim());
        if (cells.some(Boolean)) rows.push(cells);
      });
      if (rows.length) blocks.push({ type: 'table', rows });
    } else if (match[6] !== undefined) {
      const itemPattern = /<li[^>]*>([\s\S]*?)<\/li>/gi;
      let item;
      while ((item = itemPattern.exec(match[6])) !== null) {
        const text = plainInline(item[1]);
        if (text) blocks.push({ type: 'paragraph', text });
      }
    }
  }
  return blocks;
}

function splitTableRow(line) {
  let value = line.trim();
  if (value.startsWith('|')) value = value.slice(1);
  if (value.endsWith('|')) value = value.slice(0, -1);
  const cells = [];
  let current = '';
  let escaped = false;
  for (const char of value) {
    if (escaped) {
      current += char;
      escaped = false;
    } else if (char === '\\') {
      escaped = true;
    } else if (char === '|') {
      cells.push(plainInline(current));
      current = '';
    } else {
      current += char;
    }
  }
  cells.push(plainInline(current));
  return cells;
}

function isMarkdownTableSeparator(line) {
  const cells = splitTableRow(line);
  return cells.length >= 2 && cells.every((cell) => /^:?-{3,}:?$/.test(cell.replace(/\s+/g, '')));
}

const PLAIN_HEADING = /^(?:第[一二三四五六七八九十百零〇\d]+[章节部分篇]|[一二三四五六七八九十]+[、.]|（[一二三四五六七八九十\d]+）|\d+(?:\.\d+){0,4}[、.)]?\s+)\S+/;

function markdownToRawBlocks(text, options = {}) {
  const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  let paragraph = [];
  let inFence = false;
  let fenceLines = [];
  const flushParagraph = () => {
    if (!paragraph.length) return;
    const value = plainInline(paragraph.join('\n'));
    paragraph = [];
    if (!value) return;
    if (options.plain && value.length <= 90 && PLAIN_HEADING.test(value) && !/[。；;！？!?]$/.test(value)) {
      const depth = /^\d+\.\d+/.test(value) ? 2 : /^\d+\./.test(value) ? 2 : 1;
      blocks.push({ type: 'heading', level: depth, text: value });
    } else {
      blocks.push({ type: 'paragraph', text: value });
    }
  };
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const trimmed = line.trim();
    if (/^```/.test(trimmed)) {
      if (inFence) {
        const value = fenceLines.join('\n').trim();
        if (value) blocks.push({ type: 'paragraph', text: value });
        fenceLines = [];
        inFence = false;
      } else {
        flushParagraph();
        inFence = true;
      }
      continue;
    }
    if (inFence) {
      fenceLines.push(line);
      continue;
    }
    const heading = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(trimmed);
    if (heading && !options.plain) {
      flushParagraph();
      blocks.push({ type: 'heading', level: heading[1].length, text: plainInline(heading[2]) });
      continue;
    }
    if (!options.plain && trimmed.startsWith('|') && index + 1 < lines.length && isMarkdownTableSeparator(lines[index + 1])) {
      flushParagraph();
      const rows = [splitTableRow(trimmed)];
      index += 1;
      while (index + 1 < lines.length && lines[index + 1].trim().startsWith('|')) {
        rows.push(splitTableRow(lines[index + 1]));
        index += 1;
      }
      const width = Math.max(...rows.map((row) => row.length));
      if (width >= 2) blocks.push({ type: 'table', rows: rows.map((row) => row.concat(Array(Math.max(0, width - row.length)).fill(''))) });
      continue;
    }
    if (options.plain && trimmed.includes('\t')) {
      flushParagraph();
      const rows = [];
      while (index < lines.length && lines[index].includes('\t')) {
        rows.push(lines[index].split('\t').map((cell) => plainInline(cell)));
        index += 1;
      }
      index -= 1;
      const width = Math.max(...rows.map((row) => row.length));
      if (rows.length >= 2 && width >= 2) blocks.push({ type: 'table', rows: rows.map((row) => row.concat(Array(Math.max(0, row.length ? width - row.length : 0)).fill(''))) });
      else if (rows.length) blocks.push({ type: 'paragraph', text: rows.map((row) => row.join(' ')).join('\n') });
      continue;
    }
    if (trimmed === '') {
      flushParagraph();
      continue;
    }
    if (/^<!--\s*page:\s*\d+\s*-->$/i.test(trimmed)) {
      flushParagraph();
      continue;
    }
    if (!options.plain && /^([-*+]|\d+[.)])\s+/.test(trimmed)) {
      flushParagraph();
      blocks.push({ type: 'paragraph', text: plainInline(trimmed.replace(/^([-*+]|\d+[.)])\s+/, '')) });
      continue;
    }
    if (!options.plain && /^>\s?/.test(trimmed)) {
      flushParagraph();
      blocks.push({ type: 'paragraph', text: plainInline(trimmed.replace(/^>\s?/, '')) });
      continue;
    }
    paragraph.push(line);
  }
  if (inFence && fenceLines.length) {
    const value = fenceLines.join('\n').trim();
    if (value) blocks.push({ type: 'paragraph', text: value });
  }
  flushParagraph();
  return blocks;
}

function markdownTable(rows) {
  const width = Math.max(...rows.map((row) => row.length));
  const escape = (value) => String(value ?? '').replace(/\|/g, '\\|').replace(/\n+/g, ' ');
  const first = rows[0] || [];
  const output = [];
  output.push(`| ${Array.from({ length: width }, (_, i) => escape(first[i] ?? '')).join(' | ')} |`);
  output.push(`| ${Array.from({ length: width }, () => '---').join(' | ')} |`);
  for (const row of rows.slice(1)) output.push(`| ${Array.from({ length: width }, (_, i) => escape(row[i] ?? '')).join(' | ')} |`);
  return output.join('\n');
}

function blockPlainText(block) {
  if (block.type === 'table') return (block.rows || []).map((row) => row.join(' | ')).join('\n');
  return String(block.text || '');
}

function finalizeDocument(input) {
  const rawBlocks = (Array.isArray(input.rawBlocks) ? input.rawBlocks : [])
    .filter((block) => block && (block.type === 'table' ? Array.isArray(block.rows) && block.rows.length > 0 : String(block.text || '').trim() !== ''))
    .slice(0, MAX_BLOCKS);
  const paged = Boolean(input.paged);
  const blocks = [];
  const headingStack = [];
  const paragraphByPage = new Map();
  for (const raw of rawBlocks) {
    const page = paged ? Math.max(1, Number(raw.page) || 1) : null;
    const pageKey = page || 0;
    const paragraph = (paragraphByPage.get(pageKey) || 0) + 1;
    paragraphByPage.set(pageKey, paragraph);
    let text = raw.type === 'table' ? blockPlainText(raw) : String(raw.text || '').trim();
    text = cleanText(text, 60000);
    if (!text) continue;
    if (raw.type === 'heading') {
      const level = Math.min(6, Math.max(1, Number(raw.level) || 1));
      while (headingStack.length && headingStack[headingStack.length - 1].level >= level) headingStack.pop();
      headingStack.push({ level, text });
      blocks.push({
        id: `b${blocks.length + 1}`,
        order: blocks.length + 1,
        type: 'heading',
        level,
        text,
        page,
        paragraph,
        section: headingStack.map((item) => item.text).join(' › '),
        heading_path: headingStack.map((item) => item.text),
      });
      continue;
    }
    if (raw.type === 'table') {
      const rows = raw.rows.map((row) => row.map((cell) => cleanText(String(cell ?? ''), 2000))).filter((row) => row.some(Boolean));
      if (!rows.length) continue;
      const width = Math.max(...rows.map((row) => row.length));
      blocks.push({
        id: `b${blocks.length + 1}`,
        order: blocks.length + 1,
        type: 'table',
        rows: rows.map((row) => row.concat(Array(Math.max(0, width - row.length)).fill(''))),
        column_count: width,
        text,
        page,
        paragraph,
        section: headingStack.map((item) => item.text).join(' › '),
        heading_path: headingStack.map((item) => item.text),
      });
      continue;
    }
    blocks.push({
      id: `b${blocks.length + 1}`,
      order: blocks.length + 1,
      type: 'paragraph',
      text,
      page,
      paragraph,
      section: headingStack.map((item) => item.text).join(' › '),
      heading_path: headingStack.map((item) => item.text),
    });
  }

  const sections = [];
  for (const block of blocks) {
    const previous = sections[sections.length - 1];
    if (previous && previous.heading === block.section) {
      previous.block_ids.push(block.id);
      continue;
    }
    const path = block.heading_path || [];
    sections.push({
      id: `s${sections.length + 1}`,
      heading: block.section || '',
      heading_text: path.length ? path[path.length - 1] : '',
      level: path.length ? Math.max(1, block.type === 'heading' ? block.level : path.length) : 0,
      page: block.page,
      block_ids: [block.id],
      start_order: block.order,
    });
  }
  const tables = blocks.filter((block) => block.type === 'table').map((block, index) => ({
    id: `t${index + 1}`,
    block_id: block.id,
    page: block.page,
    paragraph: block.paragraph,
    section: block.section,
    rows: block.rows,
    column_count: block.column_count,
  }));

  let editableParts = [];
  let lastPage = null;
  for (const block of blocks) {
    if (paged && block.page !== lastPage) {
      editableParts.push(`<!-- page: ${block.page} -->`);
      lastPage = block.page;
    }
    if (block.type === 'heading') editableParts.push(`${'#'.repeat(block.level)} ${block.text}`);
    else if (block.type === 'table') editableParts.push(markdownTable(block.rows));
    else editableParts.push(block.text);
  }
  const editableText = editableParts.join('\n\n').trim();
  const textChars = blocks.reduce((sum, block) => sum + blockPlainText(block).length, 0);
  const pages = paged ? Array.from(new Set(blocks.map((block) => block.page).filter((page) => page != null))).sort((a, b) => a - b) : [];
  const hasTables = tables.length > 0;
  const ocr = input.sourceMode === 'vision' || input.sourceMode === 'mixed';
  const warnings = Array.from(new Set((input.warnings || []).filter(Boolean)));
  const limitations = Array.from(new Set((input.limitations || []).filter(Boolean)));
  if (ocr) {
    warnings.unshift('本文件含扫描页或图片，文字来自视觉模型识别，不是原始文本层；公式、小字、表格和数字可能有误，必须对照原件逐项核对。');
  }
  limitations.push('首版面向论文、研报等干净文本的定向粗加工；不承诺扫描件精度、复杂表格、公式、跨文档结论和预测。');
  if (input.kind === 'pdf') limitations.push('PDF 文本层按版面位置重建段落和简单表格；复杂表格、分栏、公式和图表内文字可能丢失或错位。');
  if (input.kind === 'docx') limitations.push('DOCX 保留段落、标题和表格结构，但没有固定分页；定位使用段落序号和章节。');
  if (input.kind === 'image') limitations.push('图片先由视觉模型转写，再进行字段提取；转写层与图片不一致时，以原始图片核对为准。');
  return {
    version: DOCUMENT_VERSION,
    id: input.id,
    name: safeFileName(input.name, '未命名文档', 120),
    kind: input.kind,
    media_type: input.mediaType || '',
    source_mode: input.sourceMode,
    paged,
    title: cleanText(input.title || '', 200),
    pages,
    page_count: paged ? Math.max(1, pages.length ? Math.max(...pages) : 1) : 1,
    blocks,
    sections,
    tables,
    editable_text: editableText,
    stats: {
      characters: textChars,
      paragraphs: blocks.filter((block) => block.type === 'paragraph').length,
      headings: blocks.filter((block) => block.type === 'heading').length,
      sections: sections.length,
      tables: tables.length,
      blocks: blocks.length,
      page_count: paged ? Math.max(1, pages.length ? Math.max(...pages) : pages.length) : 1,
    },
    capabilities: {
      text_layer: input.sourceMode === 'text-layer' || input.sourceMode === 'plain-text' || input.sourceMode === 'docx' || input.sourceMode === 'markdown',
      vision_used: ocr,
      structured_tables: hasTables && input.kind !== 'pdf',
      simple_tables: hasTables,
      complex_tables: false,
      formulas: false,
      cross_document: false,
      prediction: false,
      editable: true,
    },
    warnings,
    limitations,
    metadata: isPlainObject(input.metadata) ? input.metadata : {},
    parsed_at: new Date().toISOString(),
  };
}

async function parseDocx(buffer, base) {
  let mammoth;
  try { mammoth = (await import('mammoth')).default; } catch (error) { throw new ApiError('DOCX_UNAVAILABLE', `DOCX 解析组件不可用：${shortError(error, 200)}`, 500); }
  let result;
  try {
    result = await mammoth.convertToHtml({ buffer });
  } catch (error) {
    throw new ApiError('DOCX_INVALID', `无法解析这个 DOCX 文件：${shortError(error, 220)}`, 422);
  }
  const rawBlocks = htmlToRawBlocks(result.value);
  if (!rawBlocks.length) throw new ApiError('DOCUMENT_EMPTY', '这个 DOCX 中没有可提取的正文文本；请确认不是仅含图片或受保护的内容。', 422);
  return finalizeDocument({
    ...base,
    kind: 'docx',
    mediaType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    sourceMode: 'docx',
    paged: false,
    rawBlocks,
    warnings: [
      result.messages?.length ? `DOCX 解析产生了 ${result.messages.length} 条格式提示，复杂样式可能未完整保留。` : '',
    ],
  });
}

export function groupPdfRawLines(items) {
  const lines = [];
  for (const item of Array.isArray(items) ? items : []) {
    if (typeof item?.str !== 'string' || item.str.trim() === '') continue;
    const x = Number(item.transform?.[4]) || 0;
    const y = Number(item.transform?.[5]) || 0;
    const fontSize = Math.hypot(Number(item.transform?.[2]) || 0, Number(item.transform?.[3]) || 0) || Number(item.height) || 10;
    let line = lines.find((entry) => Math.abs(entry.y - y) <= Math.max(2, Math.min(entry.fontSize, fontSize) * 0.25));
    if (!line) {
      line = { y, fontSize, pieces: [] };
      lines.push(line);
    }
    line.fontSize = Math.max(line.fontSize, fontSize);
    line.pieces.push({ x, text: item.str, width: Number(item.width) || 0, fontSize });
  }
  for (const line of lines) line.pieces.sort((a, b) => a.x - b.x);
  return lines;
}

/**
 * Pick the font size that carries the most characters in the document. This
 * is intentionally character-weighted: short table cells, page numbers and
 * reference fragments must not outvote the body text just by line count.
 */
function dominantPdfFontSize(entries) {
  const counts = new Map();
  for (const entry of Array.isArray(entries) ? entries : []) {
    const text = typeof entry?.str === 'string'
      ? entry.str
      : typeof entry?.text === 'string' ? entry.text : '';
    if (!text.trim()) continue;
    const size = Math.round((Number(entry.fontSize)
      || Math.hypot(Number(entry.transform?.[2]) || 0, Number(entry.transform?.[3]) || 0)
      || Number(entry.height) || 10) * 10) / 10;
    counts.set(size, (counts.get(size) || 0) + text.replace(/\s+/g, '').length);
  }
  let best = 10;
  let bestCount = -1;
  for (const [size, count] of counts) {
    if (count > bestCount || (count === bestCount && size < best)) {
      best = size;
      bestCount = count;
    }
  }
  return best;
}

function pieceWidth(piece) {
  return piece.width || piece.text.length * piece.fontSize * 0.5;
}

function formatPdfLine(rawLine, pieces) {
  const cells = [];
  let current = '';
  let previousEnd = null;
  const lineFont = pieces.length
    ? Math.max(...pieces.map((piece) => Number(piece.fontSize) || 0), Number(rawLine.fontSize) || 0)
    : Number(rawLine.fontSize) || 10;
  // Table rows often use a smaller font and numeric columns. At the normal
  // 1.6em cell threshold, narrow columns such as "年产能/万吨" and adjacent
  // cells merge into one string. Only lower the threshold for small-font lines
  // that actually contain a standalone numeric cell, so prose and diagrams in
  // a small font are not turned into tables.
  const numericCell = pieces.some((piece) => /^\d+(?:[.\s]+\d+)*$/.test(String(piece.text || '').trim()));
  const denseTableRow = lineFont < 9 && numericCell && pieces.length >= 4;
  for (const piece of pieces) {
    const effectiveWidth = pieceWidth(piece);
    const gap = previousEnd == null ? 0 : piece.x - previousEnd;
    const cellGap = denseTableRow
      ? Math.max(lineFont * 0.5, 4)
      : Math.max(lineFont * 1.6, 10);
    if (previousEnd != null && gap > cellGap) {
      if (current.trim()) cells.push(current.trim());
      current = '';
    } else if (current && gap > Math.max(lineFont * 0.18, 1.2)) {
      const prevChar = current[current.length - 1];
      const nextChar = piece.text[0];
      if (/[A-Za-z0-9]/.test(prevChar) && /[A-Za-z0-9]/.test(nextChar)) current += ' ';
    }
    current += piece.text;
    previousEnd = piece.x + effectiveWidth;
  }
  if (current.trim()) cells.push(current.trim());
  const text = cells.join('  ');
  if (!text) return null;
  const xMin = pieces.length ? pieces[0].x : 0;
  const last = pieces[pieces.length - 1];
  const xMax = pieces.length ? last.x + pieceWidth(last) : 0;
  return { y: rawLine.y, fontSize: lineFont, cells, text, xMin, xMax };
}

function buildPdfLines(items) {
  return groupPdfRawLines(items)
    .map((line) => formatPdfLine(line, line.pieces))
    .filter(Boolean)
    .sort((a, b) => b.y - a.y);
}

/**
 * Split a raw baseline into independent horizontal segments where the gap is
 * wider than normal word spacing. Two-column PDFs commonly place a left-column
 * run and a right-column run on the same baseline; treating them as one line
 * interleaves the two columns and corrupts otherwise verbatim paragraphs.
 */
function detectPdfColumnStart(rawLines, pageWidth) {
  if (!(Number(pageWidth) > 0)) return null;
  const pageCenter = Number(pageWidth) / 2;
  const bandLow = pageWidth * 0.4;
  const bandHigh = pageWidth * 0.65;
  const counts = new Map();
  for (const line of rawLines) {
    let previousEnd = null;
    for (const piece of line.pieces) {
      const gap = previousEnd == null ? 0 : piece.x - previousEnd;
      if (previousEnd != null && gap > Math.max(line.fontSize * 0.8, 6) && piece.x >= bandLow && piece.x <= bandHigh) {
        const bucket = Math.round(piece.x / 4) * 4;
        counts.set(bucket, (counts.get(bucket) || 0) + 1);
      }
      previousEnd = piece.x + pieceWidth(piece);
    }
  }
  let best = null;
  let bestCount = 2;
  for (const [bucket, count] of counts) {
    if (count > bestCount || (count === bestCount && best != null && Math.abs(bucket - pageCenter) < Math.abs(best - pageCenter))) {
      best = bucket;
      bestCount = count;
    }
  }
  return best;
}

function pdfSegmentsByGap(line, pageWidth, gutterStart = null) {
  const groups = [];
  let current = [];
  let previousEnd = null;
  // Column gutters in compact journal layouts can be only ~1.4× the font
  // size, smaller than the table-cell gap used by formatPdfLine. A threshold
  // below one em separates column runs without splitting normal word spaces.
  const gapLimit = Math.max(line.fontSize * 0.8, 6);
  // A real two-column boundary starts at a right-column x that recurs across
  // many lines. Wide gaps inside tables have varying right endpoints, so they
  // must not split a table row before cell detection runs.
  const gutter = Number(pageWidth) > 0 ? Number(pageWidth) / 2 : null;
  for (const piece of line.pieces) {
    const gap = previousEnd == null ? 0 : piece.x - previousEnd;
    const nearDetectedStart = gutterStart != null && Math.abs(piece.x - gutterStart) <= 4;
    const crossesCenter = gutter == null || (previousEnd <= gutter && piece.x >= gutter);
    // Indented right-column headings may start a few points right of the
    // dominant column start, so accept either signature of the gutter.
    const crossesGutter = nearDetectedStart || crossesCenter;
    if (current.length && gap > gapLimit && crossesGutter) {
      groups.push(current);
      current = [];
    }
    current.push(piece);
    previousEnd = piece.x + pieceWidth(piece);
  }
  if (current.length) groups.push(current);
  return groups;
}

/**
 * Detect a page-wide two-column text layout and return lines in reading order:
 * full-width top material, left column top-to-bottom, right column
 * top-to-bottom, then full-width footer material. Single-column pages return
 * null so their original flow is untouched.
 */
export function splitPdfColumnLines(items, pageWidth) {
  if (!(pageWidth > 0)) return null;
  const segmentLines = [];
  const rawLines = groupPdfRawLines(items);
  const gutterStart = detectPdfColumnStart(rawLines, pageWidth);
  for (const rawLine of rawLines) {
    for (const pieces of pdfSegmentsByGap(rawLine, pageWidth, gutterStart)) {
      const line = formatPdfLine(rawLine, pieces);
      if (line) segmentLines.push(line);
    }
  }
  if (segmentLines.length < 6) return null;
  const middle = pageWidth / 2;
  const tolerance = Math.max(4, pageWidth * 0.012);
  const left = [];
  const right = [];
  const spanning = [];
  for (const line of segmentLines) {
    if (line.xMax <= middle + tolerance) left.push(line);
    else if (line.xMin >= middle - tolerance) right.push(line);
    else spanning.push(line);
  }
  const characters = (lines) => lines.reduce((sum, line) => sum + line.text.replace(/\s+/g, '').length, 0);
  if (left.length < 3 || right.length < 3 || characters(left) < 120 || characters(right) < 120) return null;
  const leftYMin = Math.min(...left.map((line) => line.y));
  const leftYMax = Math.max(...left.map((line) => line.y));
  const rightYMin = Math.min(...right.map((line) => line.y));
  const rightYMax = Math.max(...right.map((line) => line.y));
  const overlap = Math.min(leftYMax, rightYMax) - Math.max(leftYMin, rightYMin);
  const union = Math.max(leftYMax, rightYMax) - Math.min(leftYMin, rightYMin);
  if (!(overlap > 0) || overlap < union * 0.25) return null;
  return { left, right, spanning };
}

export function pdfPageToRawBlocksOrdered(items, pageWidth, bodyFont, pageHeight = 0) {
  const removeFurniture = (lineList) => {
    if (!(Number(pageHeight) > 0)) return lineList;
    const height = Number(pageHeight);
    return lineList.filter((line) => {
      const compact = String(line.text || '').replace(/\s+/g, '');
      // Running headers sit in the top band and carry a volume/issue/year or
      // journal masthead. Do not strip arbitrary short top lines: a simple
      // one-page document may legitimately start with its title there.
      if (line.y >= height * 0.9 && /(?:第\d+卷|第\d+期|Vol\.?\d+|No\.?\d+|\d{4}年\d{1,2}月|学报[^。]{0,16}年.{0,5}期|合成技术及应用)/i.test(compact)) return false;
      // Bare page numbers in the bottom band are never body text.
      if (line.y <= height * 0.07 && /^\d{1,3}$/.test(compact)) return false;
      return true;
    });
  };
  const split = splitPdfColumnLines(items, pageWidth);
  if (!split) return pdfPageToRawBlocks(removeFurniture(buildPdfLines(items)), 60000, bodyFont);
  const middleY = median([...split.left, ...split.right].map((line) => line.y));
  const byY = (a, b) => b.y - a.y;
  const topSpanning = split.spanning.filter((line) => line.y > middleY).sort(byY);
  const bottomSpanning = split.spanning.filter((line) => line.y <= middleY).sort(byY);
  return [
    ...pdfPageToRawBlocks(removeFurniture(topSpanning), 60000, bodyFont),
    ...pdfPageToRawBlocks(removeFurniture(split.left.sort(byY)), 60000, bodyFont),
    ...pdfPageToRawBlocks(removeFurniture(split.right.sort(byY)), 60000, bodyFont),
    ...pdfPageToRawBlocks(removeFurniture(bottomSpanning), 60000, bodyFont),
  ];
}

function median(values) {
  if (!values.length) return 10;
  const sorted = values.slice().sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function joinPdfLines(a, b) {
  if (!a) return b;
  if (!b) return a;
  const left = a[a.length - 1];
  const right = b[0];
  if (/[A-Za-z0-9,.;:!?)]/.test(left) && /[A-Za-z0-9(]/.test(right)) return `${a} ${b}`;
  if (/[。、；：！？）】》]/.test(left) || /[（【《]/.test(right)) return a + b;
  if (/[\u3400-\u9fff]/.test(left) && /[\u3400-\u9fff]/.test(right)) return a + b;
  return `${a} ${b}`;
}

function pdfPageToRawBlocks(lines, maxChars = 60000, bodyFontOverride = 0) {
  const blocks = [];
  if (!lines.length) return blocks;
  // A page can contain many short table cells or reference fragments in a
  // smaller font. An unweighted per-page median then falls below the real
  // body font, and ordinary body lines are mistaken for headings. Use the
  // character-weighted body font shared by the whole document instead.
  const bodyFont = Number(bodyFontOverride) > 0
    ? Number(bodyFontOverride)
    : dominantPdfFontSize(lines);
  const isHeading = (line) => {
    if (line.text.length > 120) return false;
    const compact = line.text.replace(/\s+/g, '');
    if (compact.length < 3) return false;
    const normalized = line.text.replace(/(\d)\s*[.．]\s*(?=\d)/g, '$1.');
    const numbered = /^\d{1,2}(?:\.\d{1,2}){0,4}[.、]?\s+\S/.test(normalized);
    // Numbered section titles are often the same size as body text. Accept
    // them when they are short and do not read like a prose sentence. This
    // also tolerates PDFs that emit "1. 2" for "1.2".
    if (numbered && normalized.length <= 60 && !/[，,；;。]/.test(normalized)) return true;
    return line.fontSize >= bodyFont * 1.28 && !/[，,；;。]/.test(compact);
  };
  let tableRun = [];
  const flushTable = () => {
    if (tableRun.length >= 2) {
      const rows = tableRun.map((line) => line.cells);
      const width = Math.max(...rows.map((row) => row.length));
      if (width >= 2) blocks.push({ type: 'table', rows: rows.map((row) => row.concat(Array(Math.max(0, width - row.length)).fill(''))) });
      else for (const line of tableRun) blocks.push({ type: 'paragraph', text: line.text });
    } else {
      for (const line of tableRun) blocks.push({ type: 'paragraph', text: line.text });
    }
    tableRun = [];
  };
  let paragraph = '';
  let paragraphFont = 0;
  let previous = null;
  const flushParagraph = () => {
    if (paragraph.trim()) blocks.push({ type: 'paragraph', text: paragraph.trim().slice(0, maxChars) });
    paragraph = '';
  };
  for (const line of lines) {
    if (line.cells.length >= 2) {
      flushParagraph();
      tableRun.push(line);
      previous = line;
      continue;
    }
    flushTable();
    if (isHeading(line)) {
      flushParagraph();
      const headingText = line.text.replace(/(\d)\s*[.．]\s*(?=\d)/g, '$1.');
      const looksNumbered = /^\d{1,2}(?:\.\d{1,2}){0,4}[.、]?\s+\S/.test(headingText);
      const numberLabel = looksNumbered ? headingText.split(/\s+/)[0].replace(/[.、]$/, '') : '';
      const level = looksNumbered ? Math.min(3, numberLabel.split('.').length) : line.fontSize >= bodyFont * 1.45 ? 1 : 2;
      blocks.push({ type: 'heading', level, text: headingText });
      previous = line;
      continue;
    }
    const gap = previous ? previous.y - line.y : 0;
    const close = previous && gap <= Math.max(previous.fontSize, line.fontSize) * 1.75 && Math.abs((previous.fontSize || line.fontSize) - line.fontSize) <= Math.max(2, line.fontSize * 0.22);
    if (!paragraph || close) {
      paragraph = joinPdfLines(paragraph, line.text);
      paragraphFont = Math.max(paragraphFont, line.fontSize);
    } else {
      flushParagraph();
      paragraph = line.text;
      paragraphFont = line.fontSize;
    }
    previous = line;
  }
  flushTable();
  flushParagraph();
  return blocks;
}

async function renderPdfPage(page, maxWidth = 1800) {
  let canvasModule;
  let pdfjs;
  try {
    canvasModule = await import('@napi-rs/canvas');
    pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  } catch (error) {
    throw new ApiError('PDF_RENDER_UNAVAILABLE', `扫描 PDF 渲染组件不可用：${shortError(error, 200)}`, 500);
  }
  if (!globalThis.DOMMatrix) globalThis.DOMMatrix = canvasModule.DOMMatrix;
  if (!globalThis.ImageData) globalThis.ImageData = canvasModule.ImageData;
  if (!globalThis.Path2D) globalThis.Path2D = canvasModule.Path2D;
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(1.6, maxWidth / Math.max(1, base.width));
  const viewport = page.getViewport({ scale });
  const canvas = canvasModule.createCanvas(Math.max(1, Math.ceil(viewport.width)), Math.max(1, Math.ceil(viewport.height)));
  const context = canvas.getContext('2d');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  try {
    await page.render({ canvasContext: context, viewport, canvas }).promise;
  } catch (error) {
    throw new ApiError('PDF_RENDER_FAILED', `扫描 PDF 页面渲染失败：${shortError(error, 220)}`, 500);
  }
  return `data:image/jpeg;base64,${canvas.toBuffer('image/jpeg', 86).toString('base64')}`;
}

async function parsePdf(ctx, buffer, base, body) {
  let pdfjs;
  try { pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs'); } catch (error) { throw new ApiError('PDF_UNAVAILABLE', `PDF 解析组件不可用：${shortError(error, 200)}`, 500); }
  // CJK PDFs commonly rely on predefined CMaps and standard font data. Without
  // these local assets pdf.js drops Chinese glyphs and "text extraction" can
  // silently return only Latin fragments and punctuation.
  const resourceOptions = pdfJsResourceOptions();
  let pdf;
  try {
    pdf = await pdfjs.getDocument({ data: new Uint8Array(buffer), useSystemFonts: true, isEvalSupported: false, disableFontFace: true, stopAtErrors: false, ...resourceOptions }).promise;
  } catch (error) {
    throw new ApiError('PDF_INVALID', `无法解析这个 PDF：${shortError(error, 240)}`, 422);
  }
  try {
    if (pdf.numPages > MAX_PDF_PAGES) throw new ApiError('PDF_TOO_MANY_PAGES', `PDF 超过 ${MAX_PDF_PAGES} 页，请先精简或拆分后再提取。`, 413);
    const pages = [];
    let metadata = {};
    try {
      const info = await pdf.getMetadata();
      const raw = info?.info || {};
      metadata = { title: typeof raw.Title === 'string' ? raw.Title : '', producer: typeof raw.Producer === 'string' ? raw.Producer : '' };
    } catch { /* metadata is optional */ }
    const scannedPages = [];
    let totalTextChars = 0;
    const pageLines = [];
    const allItems = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent({ normalizeWhitespace: true, disableCombineTextItems: false });
      const pageWidth = page.getViewport({ scale: 1 }).width;
      const pageHeight = page.getViewport({ scale: 1 }).height;
      const items = content.items || [];
      for (const item of items) allItems.push(item);
      pageLines.push({ pageNumber, page, pageWidth, pageHeight, items });
    }
    const bodyFont = dominantPdfFontSize(allItems);
    for (const entry of pageLines) {
      const rawBlocks = pdfPageToRawBlocksOrdered(entry.items, entry.pageWidth, bodyFont, entry.pageHeight);
      const chars = rawBlocks.reduce((sum, block) => sum + (block.type === 'table' ? block.rows.flat().join('').length : block.text.length), 0);
      totalTextChars += chars;
      pages.push({ pageNumber: entry.pageNumber, page: entry.page, rawBlocks, chars });
      if (chars < 12) scannedPages.push(entry.pageNumber);
    }
    const allScanned = pages.length > 0 && pages.every((entry) => entry.chars < 12);
    const visionAvailable = Boolean(body.provider && body.model);
    const needsVision = visionAvailable ? scannedPages : [];
    let visionCalls = 0;
    if (allScanned && !visionAvailable) {
      throw new ApiError('SCANNED_PDF_NEEDS_VISION', '这个 PDF 没有可提取的文本层，属于扫描 PDF。请选择一个支持图片输入的 DSH 视觉模型后再解析；首版扫描件识别仅为辅助，结果必须人工核对。', 422);
    }
    if (needsVision.length > 0) {
      for (const pageNumber of needsVision) {
        const entry = pages.find((item) => item.pageNumber === pageNumber);
        const dataUrl = await renderPdfPage(entry.page);
        const recognized = await recognizeImageWithModel(ctx, {
          name: `${base.name}-第${pageNumber}页.jpg`,
          dataUrl,
          provider: body.provider,
          model: body.model,
          proxyKey: body.proxyKey,
        }, 'document');
        visionCalls += 1;
        const blocks = markdownToRawBlocks(recognized.text || '', { plain: true }).map((block) => ({ ...block, page: pageNumber }));
        entry.rawBlocks = blocks;
        entry.chars = String(recognized.text || '').length;
      }
    }
    const rawBlocks = [];
    const warnings = [];
    const emptyPages = [];
    for (const entry of pages) {
      if (entry.chars < 12 && !rawBlocks.some((block) => block.page === entry.pageNumber)) {
        if (!needsVision.includes(entry.pageNumber)) {
          emptyPages.push(entry.pageNumber);
          continue;
        }
      }
      for (const block of entry.rawBlocks) rawBlocks.push({ ...block, page: entry.pageNumber });
    }
    if (emptyPages.length) warnings.push(`第 ${emptyPages.join('、')} 页没有可提取的文字，可能是空白页或未能识别；如含重要内容请改用图片方式单独识别。`);
    if (!rawBlocks.length) {
      throw new ApiError('DOCUMENT_EMPTY', allScanned ? '扫描 PDF 经视觉模型识别后仍没有可用文字，请改用清晰图片或直接粘贴文本。' : '这个 PDF 没有可提取的文本；如为扫描件，请选择支持图片输入的模型后重试。', 422);
    }
    if (totalTextChars < 12 && visionCalls === 0) {
      throw new ApiError('SCANNED_PDF_NEEDS_VISION', '这个 PDF 没有可提取的文本层，属于扫描 PDF。请选择一个支持图片输入的 DSH 模型后再解析。', 422);
    }
    const sourceMode = allScanned && visionCalls > 0 ? 'vision' : visionCalls > 0 ? 'mixed' : 'text-layer';
    return finalizeDocument({
      ...base,
      kind: 'pdf',
      mediaType: 'application/pdf',
      sourceMode,
      paged: true,
      rawBlocks,
      title: metadata.title || '',
      metadata,
      warnings,
    });
  } finally {
    try { await pdf.destroy(); } catch { /* cleanup is best-effort */ }
  }
}

async function parseImage(ctx, buffer, base, body) {
  const ext = extensionOf(base.name);
  const mediaType = IMAGE_TYPES.get(ext) || (buffer[0] === 0x89 && buffer[1] === 0x50 ? 'image/png' : buffer[0] === 0xff && buffer[1] === 0xd8 ? 'image/jpeg' : '');
  if (!mediaType) throw new ApiError('INVALID_IMAGE', '仅支持 PNG、JPEG 或 WebP 图片。', 415);
  if (!body.provider || !body.model) {
    throw new ApiError('IMAGE_NEEDS_VISION', '图片需要先用支持图片输入的 DSH 模型识别文字。请选择一个视觉模型后再试。', 422);
  }
  const recognized = await recognizeImageWithModel(ctx, {
    name: base.name,
    dataUrl: `data:${mediaType};base64,${buffer.toString('base64')}`,
    provider: body.provider,
    model: body.model,
    proxyKey: body.proxyKey,
  }, 'document');
  let rawBlocks = markdownToRawBlocks(recognized.text || '', { plain: true }).map((block) => ({ ...block, page: 1 }));
  if (!rawBlocks.length) throw new ApiError('DOCUMENT_UNREADABLE', '图片经视觉模型识别后没有可用文字，请换一张更清晰、正向的图片，或直接粘贴文本。', 422);
  return finalizeDocument({
    ...base,
    kind: 'image',
    mediaType,
    sourceMode: 'vision',
    paged: true,
    rawBlocks,
    warnings: Array.isArray(recognized.warnings) ? recognized.warnings : [],
  });
}

/**
 * Parse an uploaded document. Text-layer PDFs work without a model. Images and
 * scanned PDFs are explicitly routed through the selected vision model.
 */
export async function parseExtractDocument(ctx, body) {
  const payload = isPlainObject(body) ? body : {};
  const bytes = decodeBase64Document(payload.dataBase64);
  const name = cleanText(typeof payload.name === 'string' ? payload.name : '未命名文档', 160) || '未命名文档';
  const ext = extensionOf(name);
  const id = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  const base = { id, name };
  const isPdf = bytes.subarray(0, 5).toString('ascii') === '%PDF-';
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
  const isWebp = bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP';
  if (isPdf) return parsePdf(ctx, bytes, base, payload);
  if (isPng || isJpeg || isWebp) return parseImage(ctx, bytes, base, payload);
  if (isZip && (ext === 'docx' || String(payload.mimeType || '').includes('wordprocessingml'))) return parseDocx(bytes, base);
  if (ext === 'docx' && !isZip) throw new ApiError('DOCX_INVALID', '这个文件不是有效的 DOCX 压缩包。', 422);
  if (['txt', 'md', 'markdown'].includes(ext) || String(payload.mimeType || '').startsWith('text/')) {
    const text = decodeTextBytes(bytes).replace(/\r\n?/g, '\n').trim();
    if (!text) throw new ApiError('DOCUMENT_EMPTY', '文档为空。', 422);
    if (text.length > MAX_DOCUMENT_CHARS) throw new ApiError('DOCUMENT_TOO_LONG', `文档超过 ${MAX_DOCUMENT_CHARS} 字，请拆分后再提取。`, 413);
    const isMarkdown = ext === 'md' || ext === 'markdown' || /markdown/i.test(String(payload.mimeType || ''));
    const rawBlocks = markdownToRawBlocks(text, { plain: !isMarkdown });
    if (!rawBlocks.length) throw new ApiError('DOCUMENT_EMPTY', '文档没有可提取的文字。', 422);
    return finalizeDocument({
      ...base,
      kind: isMarkdown ? 'md' : 'txt',
      mediaType: isMarkdown ? 'text/markdown' : 'text/plain',
      sourceMode: isMarkdown ? 'markdown' : 'plain-text',
      paged: false,
      rawBlocks,
    });
  }
  throw new ApiError('UNSUPPORTED_DOCUMENT', '首版支持 TXT、Markdown、DOCX、PDF 文本层，以及 PNG / JPEG / WebP 图片。', 415);
}

/**
 * Reparse the learner-edited canonical Markdown text. Page markers and table
 * syntax are retained so citations continue to point at visible locations.
 */
export function parseEditedText(body) {
  const payload = isPlainObject(body) ? body : {};
  const text = cleanText(typeof payload.text === 'string' ? payload.text : '', 600000);
  if (text.length < 2) throw new ApiError('EMPTY_TEXT', '解析文本为空，无法确认。', 400);
  if (text.length > MAX_DOCUMENT_CHARS) throw new ApiError('DOCUMENT_TOO_LONG', `解析文本超过 ${MAX_DOCUMENT_CHARS} 字，请拆分后再提取。`, 413);
  const name = cleanText(typeof payload.name === 'string' ? payload.name : '未命名文档', 160) || '未命名文档';
  const originalKind = ['txt', 'md', 'docx', 'pdf', 'image'].includes(payload.kind) ? payload.kind : 'txt';
  const rawBlocks = [];
  let page = null;
  let pageSeen = false;
  for (const chunk of text.split(/\n{2,}/)) {
    const marker = /^<!--\s*page:\s*(\d+)\s*-->\s*$/i.exec(chunk.trim());
    if (marker) {
      page = Number(marker[1]);
      pageSeen = true;
      continue;
    }
    const withMarkers = chunk.split(/\n(?=<!--\s*page:\s*\d+\s*-->)/i);
    for (const piece of withMarkers) {
      const innerMarker = /^<!--\s*page:\s*(\d+)\s*-->[\s\S]*$/i.exec(piece);
      if (innerMarker) {
        page = Number(innerMarker[1]);
        pageSeen = true;
        const rest = piece.replace(/^<!--\s*page:\s*\d+\s*-->\s*/i, '').trim();
        if (!rest) continue;
        const parsed = markdownToRawBlocks(rest, { plain: false }).map((block) => ({ ...block, page: pageSeen ? page || 1 : undefined }));
        rawBlocks.push(...parsed);
        continue;
      }
      const parsed = markdownToRawBlocks(piece, { plain: false }).map((block) => ({ ...block, page: pageSeen ? page || 1 : undefined }));
      rawBlocks.push(...parsed);
    }
  }
  if (!rawBlocks.length) throw new ApiError('EMPTY_TEXT', '解析文本为空，无法确认。', 400);
  const id = createHash('sha256').update(text).digest('hex').slice(0, 16);
  return finalizeDocument({
    id,
    name,
    kind: originalKind,
    mediaType: typeof payload.mediaType === 'string' ? payload.mediaType : '',
    sourceMode: 'edited',
    paged: pageSeen,
    rawBlocks: pageSeen ? rawBlocks : rawBlocks.map((block) => ({ ...block, page: undefined })),
    title: typeof payload.title === 'string' ? payload.title : '',
    warnings: [],
  });
}

export function countDocumentPdfPages(document) {
  return Math.max(1, Number(document?.page_count) || 1);
}
