/** Recognition text cleanup shared by both Study Helper modules. */

import { cleanText } from './util.js';

/**
 * Normalize model-recognized text: remove CJK inter-glyph spaces that vision
 * models sometimes add, collapse horizontal whitespace and keep line breaks.
 */
export function normalizeOcrText(value) {
  let text = cleanText(String(value ?? ''), 60000).replace(/\r\n?/g, '\n');
  let previous;
  do {
    previous = text;
    text = text.replace(/([\u3400-\u9fff])[ \t]+(?=[\u3400-\u9fff])/g, '$1');
  } while (text !== previous);
  return text
    .replace(/([\u3400-\u9fff])[ \t]+([，。！？；：、）》」』】])/g, '$1$2')
    .replace(/([「『（【《：；，、])[ \t]+([\u3400-\u9fff0-9])/g, '$1$2')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n')
    .slice(0, 60000)
    .trim();
}
