/** Tiny deterministic PDF writer used only by offline tests. */

function escapePdfText(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/**
 * Build a text-layer PDF with Helvetica. Each page is an array of lines; use
 * ASCII so the standard font can encode the text without an embedded font.
 */
export function buildTextPdf(pages) {
  const contents = pages.map((lines) => {
    const parts = ['BT', '/F1 12 Tf', '14 TL', '72 760 Td'];
    lines.forEach((line, index) => {
      if (index > 0) parts.push('T*');
      parts.push(`(${escapePdfText(line)}) Tj`);
    });
    parts.push('ET');
    return parts.join('\n');
  });
  return assemblePdf(contents, true);
}

export function buildBlankPdf(pageCount = 1) {
  return assemblePdf(Array.from({ length: pageCount }, () => ''), false);
}

function assemblePdf(contents, withFont) {
  const objects = new Map();
  const pageIds = contents.map((_, index) => 5 + index * 2);
  const fontId = withFont ? 3 : null;
  objects.set(1, Buffer.from('<< /Type /Catalog /Pages 2 0 R >>', 'ascii'));
  objects.set(2, Buffer.from(`<< /Type /Pages /Count ${contents.length} /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] >>`, 'ascii'));
  if (withFont) objects.set(3, Buffer.from('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', 'ascii'));
  contents.forEach((text, index) => {
    const pageId = pageIds[index];
    const contentId = pageId + 1;
    const body = Buffer.from(text, 'ascii');
    const resources = withFont ? ' /Resources << /Font << /F1 3 0 R >> >>' : '';
    objects.set(pageId, Buffer.from(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842]${resources} /Contents ${contentId} 0 R >>`, 'ascii'));
    objects.set(contentId, Buffer.concat([
      Buffer.from(`<< /Length ${body.length} >>\nstream\n`, 'ascii'),
      body,
      Buffer.from('\nendstream', 'ascii'),
    ]));
  });
  const maxId = Math.max(...objects.keys());
  const chunks = [Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', 'binary')];
  const offsets = new Map();
  let cursor = chunks[0].length;
  for (let id = 1; id <= maxId; id += 1) {
    const body = objects.get(id);
    if (!body) {
      objects.set(id, Buffer.from('null', 'ascii'));
    }
    const actual = objects.get(id);
    const prefix = Buffer.from(`${id} 0 obj\n`, 'ascii');
    const suffix = Buffer.from('\nendobj\n', 'ascii');
    offsets.set(id, cursor);
    chunks.push(prefix, actual, suffix);
    cursor += prefix.length + actual.length + suffix.length;
  }
  const xrefOffset = cursor;
  const xref = ['xref', `0 ${maxId + 1}`, '0000000000 65535 f '];
  for (let id = 1; id <= maxId; id += 1) xref.push(`${String(offsets.get(id)).padStart(10, '0')} 00000 n `);
  xref.push('trailer', `<< /Size ${maxId + 1} /Root 1 0 R >>`, 'startxref', String(xrefOffset), '%%EOF');
  chunks.push(Buffer.from(`${xref.join('\n')}\n`, 'ascii'));
  return Buffer.concat(chunks);
}
