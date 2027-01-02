/**
 * Program-side evidence checks for extracted fields.
 *
 * Models may only copy values and quotes; this module decides whether the
 * quote really exists, normalizes typed values, merges duplicate records and
 * produces the blocking/warning issue list used by the export gate.
 */

import { isPlainObject } from './util.js';
import { parseJsonObject } from './validate.js';

const MAX_RECORDS = 80;
const MAX_SOURCES = 24;
const MAX_STRING = 6000;

/** Parse the small, fixed shape returned for one chunk. */
export function parseExtractedRecords(rawText) {
  const parsed = parseJsonObject(rawText);
  if (!isPlainObject(parsed)) return { ok: false, error: '输出不是合法 JSON 对象；必须去掉 Markdown 围栏和额外文字。' };
  if (!Array.isArray(parsed.records)) return { ok: false, error: '输出缺少 records 数组。' };
  const records = [];
  for (const item of parsed.records) {
    if (!isPlainObject(item)) return { ok: false, error: 'records 中每一项都必须是对象。' };
    if (item.fields != null && !isPlainObject(item.fields)) return { ok: false, error: 'records[].fields 必须是字段对象。' };
    records.push({
      record_key: typeof item.record_key === 'string' ? item.record_key : '',
      label: typeof item.label === 'string' ? item.label : '',
      fields: isPlainObject(item.fields) ? item.fields : {},
    });
  }
  return { ok: true, records };
}

export function normalizeForQuote(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u200b-\u200d\ufeff\u00ad]/g, '')
    .replace(/[\s\u00a0\u3000]+/g, '');
}

function blockText(block) {
  if (!block) return '';
  if (block.type === 'table') return (block.rows || []).map((row) => row.join(' | ')).join('\n');
  return String(block.text || '');
}

function locationOf(block, document) {
  if (!block) return null;
  return {
    block_id: block.id,
    page: block.page ?? null,
    paragraph: block.paragraph ?? null,
    section: block.section || '',
    heading_path: Array.isArray(block.heading_path) ? block.heading_path : [],
  };
}

/** Check whether a quote exists verbatim (ignoring only layout whitespace). */
export function verifyQuote(document, quote, claimedBlockId = '') {
  const rawQuote = typeof quote === 'string' ? quote.trim() : '';
  const needle = normalizeForQuote(rawQuote);
  const blocks = Array.isArray(document?.blocks) ? document.blocks : [];
  if (!needle) return { verified: false, reason: '缺少原文引用 source_quote。', block_id: '', location: null, relocated: false };
  const byId = blocks.find((block) => block.id === claimedBlockId);
  if (byId && normalizeForQuote(blockText(byId)).includes(needle)) {
    return { verified: true, block_id: byId.id, location: locationOf(byId, document), relocated: false, reason: '' };
  }
  const matches = blocks.filter((block) => normalizeForQuote(blockText(block)).includes(needle));
  if (matches.length > 0) {
    const chosen = matches[0];
    return {
      verified: true,
      block_id: chosen.id,
      location: locationOf(chosen, document),
      relocated: true,
      ambiguous: matches.length > 1,
      reason: claimedBlockId && claimedBlockId !== chosen.id
        ? `引用不在模型声称的 ${claimedBlockId}，但确实存在于 ${chosen.id}；位置已按程序比对修正。`
        : `引用未绑定有效位置，但确实存在于 ${chosen.id}；位置已按程序比对修正。`,
    };
  }
  return { verified: false, reason: 'source_quote 在原文任何块中都找不到完全一致的文本；依据待核实。', block_id: claimedBlockId || '', location: null, relocated: false };
}

function normalizeList(value) {
  const items = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/\n+/).map((item) => item.replace(/^[-*•]\s*/, '')) : null;
  if (!items) return { ok: false, error: '列表字段必须是数组。' };
  const result = [];
  for (const item of items.slice(0, 50)) {
    if (item == null) continue;
    const textValue = String(item).trim().slice(0, 2000);
    if (textValue) result.push(textValue);
  }
  if (result.length === 0) return { ok: false, error: '列表字段不能为空数组。' };
  return { ok: true, value: result };
}

const UNIT_SUFFIX = /^([-+]?\d[\d,]*(?:\.\d+)?)\s*(.*)$/;
const UNIT_ALIASES = {
  '人': ['人', '名', '位'],
  '名': ['名', '人', '位'],
  '亿元': ['亿元', '亿'],
  '万元': ['万元', '万'],
  '元': ['元', '块', '人民币'],
  '小时': ['小时', '时'],
  '天': ['天', '日'],
  '年': ['年', '载'],
  '岁': ['岁', '周岁'],
  '%': ['%', '百分之'],
  '％': ['%', '百分之'],
};

function quoteHasUnit(quote, unit) {
  const aliases = UNIT_ALIASES[String(unit).trim()] || [String(unit).trim()];
  return aliases.some((alias) => normalizeForQuote(alias) && normalizeForQuote(quote).includes(normalizeForQuote(alias)));
}

/** Validate and canonicalize a field value according to its contract type. */
export function normalizeFieldValue(field, value) {
  const type = field?.type || 'text';
  if (type === 'list') return normalizeList(value);
  if (type === 'boolean') {
    if (typeof value === 'boolean') return { ok: true, value };
    const lower = String(value ?? '').trim().toLowerCase();
    if (['true', '是', 'yes', '1'].includes(lower)) return { ok: true, value: true };
    if (['false', '否', 'no', '0'].includes(lower)) return { ok: true, value: false };
    return { ok: false, error: '布尔字段必须是 true / false（或 是 / 否）。' };
  }
  if (type === 'number') {
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) return { ok: false, error: '数值字段不是有限数字。' };
      return { ok: true, value };
    }
    const raw = String(value ?? '').normalize('NFKC').trim();
    if (!raw) return { ok: false, error: '数值字段为空。' };
    if (typeof value !== 'string') return { ok: false, error: '数值字段格式无效。' };
    const match = UNIT_SUFFIX.exec(raw);
    if (!match) return { ok: false, error: '数值字段格式无效，应只包含数字（可在末尾带契约单位）。' };
    const number = Number(match[1].replace(/,/g, ''));
    if (!Number.isFinite(number)) return { ok: false, error: '数值字段不是有限数字。' };
    const suffix = match[2].trim();
    if (suffix) {
      const expected = String(field.unit || '').normalize('NFKC').trim();
      const actual = suffix.normalize('NFKC').trim();
      if (!expected || actual !== expected) return { ok: false, error: `数值字段带了未预期的单位“${suffix}”；契约单位为“${expected || '无'}”。` };
    }
    return { ok: true, value: number };
  }
  if (type === 'date') {
    const raw = String(value ?? '').normalize('NFKC').trim();
    if (!raw) return { ok: false, error: '日期字段为空。' };
    const match = /^(\d{4})(?:[-/.年](\d{1,2}))?(?:[-/.月](\d{1,2}))?日?$/.exec(raw);
    if (!match) return { ok: false, error: '日期格式无效，应为 YYYY、YYYY-MM 或 YYYY-MM-DD（也接受年月日写法）。' };
    const year = Number(match[1]);
    const month = match[2] ? Number(match[2]) : null;
    const day = match[3] ? Number(match[3]) : null;
    if (year < 1000 || year > 2999) return { ok: false, error: '日期年份超出合理范围。' };
    if (month != null && (month < 1 || month > 12)) return { ok: false, error: '日期月份无效。' };
    if (day != null) {
      if (month == null || day < 1) return { ok: false, error: '日期日份无效。' };
      const check = new Date(Date.UTC(year, month - 1, day));
      if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return { ok: false, error: '日期不存在。' };
      return { ok: true, value: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` };
    }
    if (month != null) return { ok: true, value: `${year}-${String(month).padStart(2, '0')}` };
    return { ok: true, value: String(year) };
  }
  if (type === 'enum') {
    const raw = String(value ?? '').trim();
    const options = Array.isArray(field.options) ? field.options : [];
    if (!options.includes(raw)) return { ok: false, error: `枚举字段值必须是允许值之一：${options.join(' / ')}。` };
    return { ok: true, value: raw };
  }
  if (typeof value !== 'string') return { ok: false, error: '文本字段必须是字符串。' };
  const textValue = value.trim().slice(0, MAX_STRING);
  if (!textValue) return { ok: false, error: '文本字段不能为空字符串；未提及应使用 not_mentioned。' };
  return { ok: true, value: textValue };
}

function valueKey(field, value) {
  if (field.type === 'number') return `n:${Number(value)}`;
  if (field.type === 'boolean') return `b:${value ? '1' : '0'}`;
  if (field.type === 'list') return `l:${value.map((item) => comparableValueText(item)).filter(Boolean).sort().join('\u0001')}`;
  return `s:${comparableValueText(value)}`;
}

/**
 * Compare extracted text/list values without layout whitespace, case or
 * surrounding punctuation. Two chunks quoting the same sentence with a
 * trailing full stop or different quote marks are the same finding, not a
 * conflict.
 */
function comparableValueText(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\u3000]+/g, '')
    .replace(/[，,。.;；:：、"'“”‘’()（）【】\[\]<>《》!！?？]/g, '');
}

function isEmptyFieldValue(field, value) {
  if (value == null) return true;
  if (typeof value === 'string' && value.trim() === '') return true;
  if (field.type === 'list' && Array.isArray(value)) return value.every((item) => item == null || String(item).trim() === '');
  return false;
}

function evidenceKey(evidence) {
  return `${String(evidence.value ?? '').replace(/\s+/g, ' ').trim()}\u0002${normalizeForQuote(evidence.source_quote)}\u0002${evidence.source_location?.block_id || ''}`;
}

function dedupeEvidence(items) {
  const seen = new Set();
  const output = [];
  for (const item of items) {
    const key = evidenceKey(item);
    if (seen.has(key)) continue;
    seen.add(key);
    output.push(item);
  }
  return output;
}

function claimedLocation(location, document) {
  if (isPlainObject(location) && typeof location.block_id === 'string') {
    const block = (document?.blocks || []).find((item) => item.id === location.block_id);
    if (block) return locationOf(block, document);
    return { block_id: location.block_id, page: location.page ?? null, paragraph: location.paragraph ?? null, section: location.section || '', heading_path: Array.isArray(location.heading_path) ? location.heading_path : [] };
  }
  return null;
}

function notMentionedField(field) {
  return {
    id: field.id,
    label: field.label,
    type: field.type,
    required: field.required,
    status: 'not_mentioned',
    value: null,
    source_quote: null,
    source_location: null,
    citation_status: 'not_applicable',
    sources: [],
  };
}

function issue(issues, severity, code, message, record, field) {
  issues.push({
    severity,
    code,
    message,
    record_id: record?.record_id || '',
    record_label: record?.label || record?.record_key || '',
    field_id: field?.id || '',
    field_label: field?.label || '',
  });
}

function verifyEvidenceList(document, field, records, list, record, issues) {
  const verified = [];
  const unverified = [];
  for (const raw of list.slice(0, MAX_SOURCES)) {
    if (!isPlainObject(raw)) continue;
    const quote = typeof raw.source_quote === 'string' ? raw.source_quote.trim().slice(0, 4000) : '';
    const claimed = raw.source_location || (typeof raw.block_id === 'string' ? { block_id: raw.block_id } : {});
    const result = verifyQuote(document, quote, claimed?.block_id || '');
    if (result.verified) {
      if (result.relocated) issue(issues, 'warning', 'LOCATION_CORRECTED', result.reason, record, field);
      verified.push({
        value: raw.value,
        source_quote: quote,
        source_location: result.location,
        citation_status: 'verified',
      });
    } else {
      const location = claimedLocation(claimed, document);
      unverified.push({
        value: raw.value,
        source_quote: quote,
        source_location: location,
        citation_status: 'unverified',
        reason: result.reason,
      });
    }
  }
  return { verified: dedupeEvidence(verified), unverified: dedupeEvidence(unverified) };
}

function normalizeFoundInstance(document, field, instance, record, issues) {
  const rawValue = instance.value;
  const valueCheck = normalizeFieldValue(field, rawValue);
  const rawSources = Array.isArray(instance.sources) && instance.sources.length
    ? instance.sources
    : [{ value: rawValue, source_quote: instance.source_quote, source_location: instance.source_location }];
  const topQuote = typeof instance.source_quote === 'string' ? instance.source_quote.trim().slice(0, 4000) : '';
  if (topQuote && !rawSources.some((source) => source?.source_quote === topQuote)) rawSources.unshift({ value: rawValue, source_quote: topQuote, source_location: instance.source_location });
  const verified = verifyEvidenceList(document, field, record, rawSources, record, issues);
  const supports = verified.verified.length ? verified.verified : verified.unverified;
  const fallbackLocation = supports[0]?.source_location || claimedLocation(instance.source_location, document);
  const base = {
    id: field.id,
    label: field.label,
    type: field.type,
    required: field.required,
    value: valueCheck.ok ? valueCheck.value : rawValue ?? null,
    source_quote: supports[0]?.source_quote || topQuote || '',
    source_location: fallbackLocation,
    sources: supports,
  };
  if (!valueCheck.ok) {
    issue(issues, 'error', 'VALUE_FORMAT_INVALID', `字段“${field.label}”的值格式无效：${valueCheck.error}`, record, field);
    return { ...base, status: 'invalid', citation_status: 'unverified' };
  }
  if (field.type === 'number' && field.unit) {
    for (const source of supports) {
      if (!quoteHasUnit(source.source_quote, field.unit)) {
        issue(issues, 'error', 'UNIT_MISSING', `数值字段“${field.label}”的引用中没有出现契约单位“${field.unit}”或其等价表述。请让引用包含单位，或改成无单位字段。`, record, field);
      }
    }
  }
  let listCoverageError = false;
  if (field.type === 'list' && valueCheck.ok && verified.verified.length > 0) {
    const quotePool = verified.verified.map((source) => normalizeForQuote(source.source_quote));
    const ungrounded = valueCheck.value.filter((item) => !quotePool.some((quote) => quote.includes(normalizeForQuote(item))));
    if (ungrounded.length > 0) {
      listCoverageError = true;
      issue(issues, 'error', 'LIST_ITEM_UNGROUNDED', `列表字段“${field.label}”有 ${ungrounded.length} 个条目在已核实引用中找不到逐字原文（例如“${String(ungrounded[0]).slice(0, 80)}”）；列表条目必须原文可引用，不能改写或补写。`, record, field);
    }
  }
  if (verified.verified.length === 0) {
    for (const source of verified.unverified) issue(issues, 'error', 'CITATION_UNVERIFIED', `字段“${field.label}”的原文引用找不到：${source.reason || '缺少可在原文中逐字核对的引用。'}`, record, field);
    return { ...base, status: 'unverified', citation_status: 'unverified' };
  }
  if (verified.unverified.length > 0) {
    issue(issues, 'warning', 'REDUNDANT_UNVERIFIED_SOURCE_IGNORED', `字段“${field.label}”有 ${verified.unverified.length} 条额外来源找不到原文，已忽略；该值仍由其余可核实引用支持。`, record, field);
  }
  if (listCoverageError) return { ...base, status: 'unverified', citation_status: 'partial' };
  return {
    ...base,
    status: 'found',
    citation_status: 'verified',
  };
}

function normalizeConflictInstance(document, field, instance, record, issues) {
  const candidates = Array.isArray(instance.candidates) ? instance.candidates : [];
  const normalizedCandidates = [];
  const invalidCandidates = [];
  for (const candidate of candidates.slice(0, MAX_SOURCES)) {
    if (!isPlainObject(candidate)) continue;
    // Models sometimes emit a null/empty "conflict placeholder" next to the
    // real value. It is not a competing value and must not poison the field.
    if (isEmptyFieldValue(field, candidate.value)) continue;
    const check = normalizeFieldValue(field, candidate.value);
    if (!check.ok) {
      invalidCandidates.push({ candidate, error: check.error });
      continue;
    }
    // A candidate produced by program-side grouping can carry several quotes
    // supporting the same value. Flatten those sources on every review so a
    // later revalidation does not lose the extra evidence.
    const candidateSources = Array.isArray(candidate.sources) && candidate.sources.length ? candidate.sources : [candidate];
    const candidateVerified = [];
    const candidateUnverified = [];
    for (const evidence of candidateSources.slice(0, MAX_SOURCES)) {
      if (!isPlainObject(evidence)) continue;
      const quote = String(evidence.source_quote || candidate.source_quote || '').trim();
      const claimed = evidence.source_location || candidate.source_location || {};
      const verification = verifyQuote(document, quote, claimed.block_id || '');
      if (verification.verified) {
        if (verification.relocated) issue(issues, 'warning', 'LOCATION_CORRECTED', verification.reason, record, field);
        candidateVerified.push({ value: check.value, source_quote: quote, source_location: verification.location, citation_status: 'verified' });
      } else {
        candidateUnverified.push({ value: check.value, source_quote: quote, source_location: claimedLocation(claimed, document), citation_status: 'unverified', reason: verification.reason });
      }
    }
    if (candidateVerified.length > 0) {
      normalizedCandidates.push(...candidateVerified);
      if (candidateUnverified.length > 0) issue(issues, 'warning', 'REDUNDANT_UNVERIFIED_SOURCE_IGNORED', `字段“${field.label}”有 ${candidateUnverified.length} 条额外来源找不到原文，已忽略；该候选值仍由其余可核实引用支持。`, record, field);
    } else {
      normalizedCandidates.push(...candidateUnverified);
      for (const source of candidateUnverified) issue(issues, 'error', 'CITATION_UNVERIFIED', `字段“${field.label}”的一个冲突来源找不到原文引用：${source.reason || '缺少可在原文中逐字核对的引用。'}`, record, field);
    }
  }
  for (const invalid of invalidCandidates) {
    const severity = normalizedCandidates.length === 0 ? 'error' : 'warning';
    const code = severity === 'error' ? 'VALUE_FORMAT_INVALID' : 'CANDIDATE_INVALID_IGNORED';
    issue(issues, severity, code, severity === 'error'
      ? `字段“${field.label}”的冲突候选值格式无效：${invalid.error}`
      : `字段“${field.label}”有一个格式无效的冲突候选已忽略：${invalid.error}`, record, field);
  }
  if (normalizedCandidates.length === 0) return notMentionedField(field);
  const unique = dedupeEvidence(normalizedCandidates);
  const cleanCandidates = unique.map((candidate) => {
    const valueCheck = normalizeFieldValue(field, candidate.value);
    return valueCheck.ok ? { ...candidate, value: valueCheck.value } : candidate;
  });
  const groups = new Map();
  for (const candidate of cleanCandidates) {
    const key = valueKey(field, candidate.value);
    if (!groups.has(key)) groups.set(key, { value: candidate.value, items: [] });
    groups.get(key).items.push(candidate);
  }
  // If every usable candidate carries the same normalized value (possibly with
  // different quote/location or trailing punctuation), this is one verified
  // finding with multiple sources, not a conflict.
  if (groups.size === 1) {
    const group = Array.from(groups.values())[0];
    return normalizeFoundInstance(document, field, {
      status: 'found',
      value: group.value,
      source_quote: group.items[0]?.source_quote || '',
      source_location: group.items[0]?.source_location || null,
      sources: group.items,
    }, record, issues);
  }
  const groupedCandidates = Array.from(groups.values()).map((group) => {
    const verifiedItems = group.items.filter((item) => item.citation_status === 'verified');
    const chosen = verifiedItems[0] || group.items[0];
    return {
      value: group.value,
      source_quote: chosen?.source_quote || '',
      source_location: chosen?.source_location || null,
      citation_status: verifiedItems.length === group.items.length ? 'verified' : verifiedItems.length > 0 ? 'partial' : 'unverified',
      sources: group.items,
    };
  });
  return {
    id: field.id,
    label: field.label,
    type: field.type,
    required: field.required,
    status: 'conflict',
    value: null,
    source_quote: groupedCandidates[0]?.source_quote || '',
    source_location: groupedCandidates[0]?.source_location || null,
    citation_status: cleanCandidates.every((item) => item.citation_status === 'verified') ? 'verified' : 'partial',
    candidates: groupedCandidates,
    sources: cleanCandidates,
  };
}

function isNotFoundInstance(instance) {
  return !isPlainObject(instance) || instance.status === 'not_mentioned' || !instance.status;
}

/**
 * Normalize every record to the whole field contract, verify every attached
 * citation and collect blocking errors / warnings. This is also the review
 * pass used after human edits and before export.
 */
export function reviewRecords(rawRecords, contract, document) {
  const issues = [];
  const fieldsById = new Map(contract.fields.map((field) => [field.id, field]));
  const records = [];
  const rawList = Array.isArray(rawRecords) ? rawRecords.slice(0, MAX_RECORDS) : [];
  rawList.forEach((rawRecord, index) => {
    if (!isPlainObject(rawRecord)) return;
    const recordKey = String(rawRecord.record_key ?? rawRecord.label ?? `记录 ${index + 1}`).trim().slice(0, 200) || `记录 ${index + 1}`;
    const record = {
      record_id: `r${records.length + 1}`,
      record_key: recordKey,
      label: String(rawRecord.label || recordKey).trim().slice(0, 200),
      fields: {},
    };
    records.push(record);
    const rawFields = isPlainObject(rawRecord.fields) ? rawRecord.fields : {};
    for (const [key, instance] of Object.entries(rawFields)) {
      if (!fieldsById.has(key) && !isNotFoundInstance(instance)) {
        issue(issues, 'warning', 'UNKNOWN_FIELD', `模型返回了契约外的字段“${key}”，已忽略。`, record, { id: key, label: key });
      }
    }
    for (const field of contract.fields) {
      const instance = rawFields[field.id];
      const emptyFound = isPlainObject(instance) && instance.status !== 'conflict' && isEmptyFieldValue(field, instance.value);
      if (isNotFoundInstance(instance) || emptyFound) {
        record.fields[field.id] = notMentionedField(field);
        if (field.required) issue(issues, 'warning', 'REQUIRED_NOT_FOUND', `必填字段“${field.label}”在原文中未找到（not_mentioned）；请核对是否遗漏，或确认原文确实没有。`, record, field);
      } else if (instance.status === 'conflict') {
        const normalized = normalizeConflictInstance(document, field, instance, record, issues);
        record.fields[field.id] = normalized;
        if (normalized.status === 'conflict') issue(issues, 'warning', 'CONFLICT_PENDING', `字段“${field.label}”存在多个不同值，未自动覆盖，已标记“待核实”并保留全部来源。`, record, field);
        else if (normalized.status === 'not_mentioned' && field.required) issue(issues, 'warning', 'REQUIRED_NOT_FOUND', `必填字段“${field.label}”在原文中未找到（not_mentioned）；请核对是否遗漏，或确认原文确实没有。`, record, field);
      } else {
        const normalized = normalizeFoundInstance(document, field, instance, record, issues);
        record.fields[field.id] = normalized;
        if (normalized.status === 'invalid') {
          // The error was already recorded while validating the value.
        } else if (normalized.status === 'unverified') {
          // The error was already recorded while verifying the quote.
        }
      }
    }
  });

  // Deduplicate identical issues (for example the same location warning).
  const seenIssues = new Set();
  const uniqueIssues = [];
  for (const item of issues) {
    const key = `${item.code}\u0002${item.record_id}\u0002${item.field_id}\u0002${item.message}`;
    if (seenIssues.has(key)) continue;
    seenIssues.add(key);
    uniqueIssues.push(item);
  }
  const stats = { records: records.length, fields: records.length * contract.fields.length, found: 0, not_mentioned: 0, conflict: 0, unverified: 0, invalid: 0 };
  let total = 0;
  let verified = 0;
  for (const record of records) {
    for (const field of Object.values(record.fields)) {
      if (field.status === 'found') stats.found += 1;
      else if (field.status === 'conflict') stats.conflict += 1;
      else if (field.status === 'unverified') stats.unverified += 1;
      else if (field.status === 'invalid') stats.invalid += 1;
      else stats.not_mentioned += 1;
      const evidence = field.sources || [];
      for (const item of evidence) {
        total += 1;
        if (item.citation_status === 'verified') verified += 1;
      }
    }
  }
  const errors = uniqueIssues.filter((item) => item.severity === 'error');
  const warnings = uniqueIssues.filter((item) => item.severity === 'warning');
  return {
    records,
    issues: uniqueIssues,
    review: {
      passed: errors.length === 0,
      errors: errors.length,
      warnings: warnings.length,
      citations: { total, verified, unverified: total - verified, rate: total ? Number((verified / total).toFixed(4)) : 1 },
      stats,
    },
    computed: computeNumericFields(records, contract),
  };
}

function computeNumericFields(records, contract) {
  const output = [];
  for (const field of contract.fields) {
    if (field.type !== 'number') continue;
    const values = [];
    for (const record of records) {
      const item = record.fields?.[field.id];
      if (item?.status === 'found' && typeof item.value === 'number' && Number.isFinite(item.value)) values.push(item.value);
    }
    if (!values.length) continue;
    const sum = values.reduce((acc, value) => acc + value, 0);
    output.push({
      field_id: field.id,
      label: field.label,
      unit: field.unit || '',
      count: values.length,
      sum: Number(sum.toPrecision(15)),
      average: Number((sum / values.length).toPrecision(15)),
      min: Math.min(...values),
      max: Math.max(...values),
      computed_by: 'program',
      note: '程序仅对已核实（found）的数值条目计算；未提及、冲突或未核实项不参与。',
    });
  }
  return output;
}

function combineFieldInstances(field, instances) {
  const evidence = [];
  for (const instance of instances) {
    if (!instance || instance.status === 'not_mentioned') continue;
    if (instance.status === 'conflict') {
      for (const candidate of instance.candidates || []) {
        const sources = Array.isArray(candidate.sources) && candidate.sources.length ? candidate.sources : [candidate];
        for (const source of sources) evidence.push({ ...source, value: candidate.value });
      }
    } else {
      const list = Array.isArray(instance.sources) && instance.sources.length
        ? instance.sources
        : [{ value: instance.value, source_quote: instance.source_quote, source_location: instance.source_location, citation_status: instance.citation_status }];
      for (const source of list) {
        evidence.push({ ...source, value: instance.value });
      }
    }
  }
  const unique = dedupeEvidence(evidence);
  if (!unique.length) return notMentionedField(field);
  const groups = new Map();
  for (const item of unique) {
    const check = normalizeFieldValue(field, item.value);
    const key = check.ok ? valueKey(field, check.value) : `invalid:${String(item.value)}`;
    if (!groups.has(key)) groups.set(key, { value: check.ok ? check.value : item.value, items: [] });
    groups.get(key).items.push(item);
  }
  if (groups.size > 1) {
    const candidates = unique.map((item) => {
      const check = normalizeFieldValue(field, item.value);
      return { ...item, value: check.ok ? check.value : item.value };
    });
    return {
      id: field.id,
      label: field.label,
      type: field.type,
      required: field.required,
      status: 'conflict',
      value: null,
      source_quote: candidates[0]?.source_quote || '',
      source_location: candidates[0]?.source_location || null,
      citation_status: candidates.every((item) => item.citation_status === 'verified') ? 'verified' : 'partial',
      candidates,
      sources: candidates,
    };
  }
  const group = Array.from(groups.values())[0];
  const chosen = group.items.find((item) => item.citation_status === 'verified') || group.items[0];
  const anyUnverified = group.items.some((item) => item.citation_status !== 'verified');
  const hasInvalid = group.items.some((item) => !normalizeFieldValue(field, item.value).ok);
  return {
    id: field.id,
    label: field.label,
    type: field.type,
    required: field.required,
    status: hasInvalid ? 'invalid' : anyUnverified && !group.items.some((item) => item.citation_status === 'verified') ? 'unverified' : 'found',
    value: group.value,
    source_quote: chosen?.source_quote || '',
    source_location: chosen?.source_location || null,
    citation_status: anyUnverified ? 'partial' : 'verified',
    sources: group.items,
  };
}

function normalizedRecordKey(value) {
  return String(value || '').normalize('NFKC').toLowerCase().replace(/[\s\u3000]+/g, '').replace(/[，,。.;；:：、（）()【】\[\]]/g, '');
}

/**
 * Merge normalized chunk records. Different values for the same field and
 * record become a conflict with every source retained; equal values are
 * deduplicated across overlapping chunks.
 */
export function mergeNormalizedRecords(records, contract, document, granularity) {
  const groups = new Map();
  for (const record of records) {
    const key = granularity === 'document' ? 'document' : normalizedRecordKey(record.record_key || record.label) || '未命名条目';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(record);
  }
  if (groups.size === 0) {
    const fields = {};
    for (const field of contract.fields) fields[field.id] = notMentionedField(field);
    groups.set('document', [{ record_key: '整篇文档', label: '整篇文档', fields }]);
  }
  const merged = [];
  for (const [, group] of groups) {
    const label = granularity === 'document' ? (contract.template_id === 'custom' ? '整篇文档' : group[0].label || group[0].record_key) : group[0].label || group[0].record_key;
    const fields = {};
    for (const field of contract.fields) {
      fields[field.id] = combineFieldInstances(field, group.map((record) => record.fields?.[field.id]).filter(Boolean));
    }
    merged.push({
      record_key: granularity === 'document' ? 'document' : group[0].record_key,
      label: granularity === 'document' && label === 'document' ? '整篇文档' : label,
      fields,
    });
  }
  return reviewRecords(merged, contract, document);
}

/** Merge explicitly selected human records; conflicts are preserved as above. */
export function mergeSelectedRecords(records, contract, document, recordIds) {
  const ids = Array.isArray(recordIds) ? recordIds : [];
  const selected = records.filter((record) => ids.includes(record.record_id));
  if (selected.length < 2) return null;
  const combinedFields = {};
  for (const field of contract.fields) {
    combinedFields[field.id] = combineFieldInstances(field, selected.map((record) => record.fields?.[field.id]).filter(Boolean));
  }
  const mergedRecord = {
    record_id: selected[0].record_id,
    record_key: selected[0].record_key,
    label: selected.map((record) => record.label).join(' + ').slice(0, 180),
    fields: combinedFields,
  };
  const firstId = selected[0].record_id;
  const next = [];
  for (const record of records) {
    if (record.record_id === firstId) next.push(mergedRecord);
    else if (!ids.includes(record.record_id)) next.push(record);
  }
  return reviewRecords(next, contract, document);
}

export function summarizeNotMentioned(records, contract) {
  const labels = new Map(contract.fields.map((field) => [field.id, field.label]));
  const output = [];
  for (const record of records) {
    for (const field of Object.values(record.fields || {})) {
      if (field.status === 'not_mentioned') output.push({ record_id: record.record_id, record_label: record.label, field_id: field.id, label: labels.get(field.id) || field.label });
    }
  }
  return output;
}

export const EVIDENCE_VERSION = '1.0.0';
