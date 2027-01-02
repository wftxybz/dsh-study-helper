/** Field contracts and the two built-in narrow-scenario templates. */

import { ApiError, cleanText, isPlainObject } from './util.js';

export const EXTRACT_CONTRACT_VERSION = 1;
export const MAX_FIELDS = 16;
export const MAX_GOAL_CHARS = 300;
export const MAX_SUPPLEMENT_CHARS = 500;
export const FIELD_TYPES = ['text', 'number', 'date', 'enum', 'list', 'boolean'];
export const GRANULARITIES = ['document', 'section', 'item'];
export const OUTPUT_FORMATS = ['records', 'matrix'];

export const FIELD_TYPE_LABELS = {
  text: '文本',
  number: '数值',
  date: '日期',
  enum: '枚举',
  list: '列表',
  boolean: '是 / 否',
};

export const GRANULARITY_INFO = {
  document: {
    label: '整篇文档一条记录',
    description: '适合论文摘要卡片、研报要点卡：全篇汇总为目标字段各取一个结论。',
  },
  section: {
    label: '按章节逐条记录',
    description: '每个命中的章节生成一条记录，适合分章节摘录研究发现或要求。',
  },
  item: {
    label: '按原文独立条目逐条记录',
    description: '原文中每条独立的风险、结论、要求或数据各成一条记录，跨块去重。',
  },
};

export const OUTPUT_FORMAT_INFO = {
  records: { label: '条目卡片', description: '每条记录依次展示全部字段与原文依据，适合核对。' },
  matrix: { label: '字段对照表', description: '按字段纵向对照各条记录，适合快速横向检查遗漏和差异。' },
};

const paperFields = [
  { id: 'paper_title', label: '论文标题', type: 'text', required: true, description: '论文标题原文。', unit: '' },
  { id: 'authors', label: '作者', type: 'list', required: false, description: '作者姓名列表；只写原文署名。', unit: '' },
  { id: 'publication_date', label: '发表日期', type: 'date', required: false, description: '原文写明的发表日期；只有年份时写年份，不要推测月日。', unit: '' },
  { id: 'research_question', label: '研究问题', type: 'text', required: true, description: '论文直接陈述的研究问题或目标。', unit: '' },
  { id: 'research_method', label: '研究方法', type: 'text', required: true, description: '研究设计或方法名称及必要说明。', unit: '' },
  { id: 'data_or_sample', label: '数据或样本', type: 'text', required: true, description: '数据来源、样本量、研究对象和时间范围。', unit: '' },
  { id: 'main_findings', label: '主要发现', type: 'list', required: true, description: '原文明确陈述的主要结果或结论，逐条列出。', unit: '' },
  { id: 'limitations', label: '研究局限', type: 'list', required: false, description: '作者明确承认的局限；原文没有则视为未提及。', unit: '' },
];

const reportFields = [
  { id: 'report_title', label: '报告标题', type: 'text', required: true, description: '研报标题原文。', unit: '' },
  { id: 'publisher', label: '发布机构', type: 'text', required: true, description: '署名机构或作者团队。', unit: '' },
  { id: 'publish_date', label: '发布日期', type: 'date', required: true, description: '原文写明的发布日期。', unit: '' },
  { id: 'covered_entity', label: '研究对象', type: 'text', required: true, description: '报告覆盖的公司、行业或主题。', unit: '' },
  { id: 'core_view', label: '核心观点', type: 'text', required: true, description: '报告直接给出的核心判断，不做二次推断。', unit: '' },
  { id: 'key_figures', label: '关键数据', type: 'list', required: false, description: '包含数值、单位及对应指标名称的数据点。', unit: '' },
  { id: 'risks', label: '风险提示', type: 'list', required: false, description: '报告列出的风险因素。', unit: '' },
];

const paperKeyFields = [
  { id: 'paper_title', label: '论文标题', type: 'text', required: true, description: '论文标题原文。', unit: '' },
  { id: 'authors', label: '作者', type: 'list', required: false, description: '原文署名作者；未署名则不要补写。', unit: '' },
  { id: 'publication_date', label: '发表日期', type: 'date', required: true, description: '原文写明的发表日期。', unit: '' },
  { id: 'research_question', label: '研究问题', type: 'text', required: true, description: '论文直接陈述的研究问题。', unit: '' },
  { id: 'research_method', label: '研究方法', type: 'text', required: true, description: '研究设计或方法。', unit: '' },
  { id: 'sample_size', label: '有效样本量', type: 'number', required: true, description: '有效样本数量；没有写明时不得推算。', unit: '人' },
  { id: 'main_findings', label: '主要发现', type: 'list', required: true, description: '论文明确给出的主要结果，每项尽量为原文连续片段。', unit: '' },
  { id: 'limitations', label: '研究局限', type: 'list', required: false, description: '作者明确承认的局限。', unit: '' },
  { id: 'funding', label: '资助信息', type: 'text', required: false, description: '原文明确写出的资助情况；没写则 not_mentioned。', unit: '' },
];

export const EXTRACT_TEMPLATES = [
  {
    id: 'paper_brief',
    label: '论文粗加工卡片',
    description: '从论文中定向抽取标题、研究问题、方法、数据、主要发现与局限，适合先做人工核对。',
    goal: '从论文中定向抽取研究设计、数据与主要结论，供人工核对。',
    granularity: 'document',
    output_format: 'records',
    fields: paperFields,
  },
  {
    id: 'report_brief',
    label: '研报要点粗加工',
    description: '抽取研报的来源、研究对象、核心观点、关键数据与风险提示，不做投资建议或推断。',
    goal: '从研报中定向抽取来源、核心观点、关键数据与风险提示，供人工核对。',
    granularity: 'document',
    output_format: 'records',
    fields: reportFields,
  },
  {
    id: 'paper_key_fields',
    label: '论文关键信息（含样本量）',
    description: '面向论文摘要与结果粗加工，额外抽取有效样本量、主要发现、局限和资助信息；用于可核对的数值型摘要卡片。',
    goal: '从论文摘要与结果中定向抽取研究问题、方法、样本量、主要发现和局限，供人工核对。',
    granularity: 'document',
    output_format: 'records',
    fields: paperKeyFields,
  },
  {
    id: 'custom',
    label: '自定义字段契约',
    description: '自行定义目标、字段类型、必填项和条目粒度；没有明确目标时不会开始提取。',
    goal: '',
    granularity: 'document',
    output_format: 'records',
    fields: [
      { id: 'field_1', label: '字段一', type: 'text', required: true, description: '', unit: '' },
    ],
  },
];

function normalizeField(raw, index, usedIds) {
  if (!isPlainObject(raw)) return { error: `第 ${index + 1} 个字段必须是对象。` };
  const label = cleanText(typeof raw.label === 'string' ? raw.label : '', 80).trim();
  if (!label) return { error: `第 ${index + 1} 个字段缺少名称。` };
  let id = typeof raw.id === 'string' ? raw.id.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/^_+|_+$/g, '') : '';
  if (!id || !/^[a-z][a-z0-9_]{0,31}$/.test(id) || usedIds.has(id)) {
    let counter = index + 1;
    do { id = `field_${counter}`; counter += 1; } while (usedIds.has(id));
  }
  usedIds.add(id);
  const type = FIELD_TYPES.includes(raw.type) ? raw.type : raw.type == null ? 'text' : null;
  if (!type) return { error: `字段“${label}”的类型不受支持。` };
  const unit = cleanText(typeof raw.unit === 'string' ? raw.unit : '', 30).trim();
  const options = type === 'enum' && Array.isArray(raw.options)
    ? Array.from(new Set(raw.options.map((item) => cleanText(String(item ?? ''), 60).trim()).filter(Boolean))).slice(0, 20)
    : [];
  if (type === 'enum' && options.length === 0) return { error: `枚举字段“${label}”至少需要一个允许值。` };
  return {
    field: {
      id,
      label,
      type,
      required: Boolean(raw.required),
      description: cleanText(typeof raw.description === 'string' ? raw.description : '', 300).trim(),
      ...(type === 'number' && unit ? { unit } : {}),
      ...(type === 'enum' ? { options } : {}),
    },
  };
}

/**
 * Validate and normalize a field contract. Returns {ok, contract, errors}.
 * Unlike the run endpoint this is pure, so the UI and tests can show every
 * validation error at once.
 */
export function validateExtractContract(raw) {
  const errors = [];
  const warnings = [];
  if (!isPlainObject(raw)) return { ok: false, contract: null, errors: ['字段契约必须是对象。'], warnings };
  const goal = cleanText(typeof raw.goal === 'string' ? raw.goal : '', MAX_GOAL_CHARS + 1).trim();
  if (!goal) errors.push('提取目标不能为空：请先明确要围绕什么目标、从哪些字段做定向粗加工。');
  else if (goal.length > MAX_GOAL_CHARS) errors.push(`提取目标不能超过 ${MAX_GOAL_CHARS} 字。`);
  if (!Array.isArray(raw.fields) || raw.fields.length === 0) errors.push('至少需要定义一个提取字段。');
  if (Array.isArray(raw.fields) && raw.fields.length > MAX_FIELDS) errors.push(`最多定义 ${MAX_FIELDS} 个字段。`);
  const usedIds = new Set();
  const fields = [];
  (Array.isArray(raw.fields) ? raw.fields : []).slice(0, MAX_FIELDS).forEach((item, index) => {
    const normalized = normalizeField(item, index, usedIds);
    if (normalized.error) errors.push(normalized.error);
    else fields.push(normalized.field);
  });
  const labels = new Set();
  for (const field of fields) {
    const key = field.label.replace(/\s+/g, '').toLowerCase();
    if (labels.has(key)) warnings.push(`字段名称“${field.label}”重复，请确认是否需要合并。`);
    labels.add(key);
  }
  const granularity = GRANULARITIES.includes(raw.granularity) ? raw.granularity : 'document';
  if (raw.granularity != null && !GRANULARITIES.includes(raw.granularity)) errors.push('条目粒度不受支持。');
  const outputFormat = OUTPUT_FORMATS.includes(raw.output_format) ? raw.output_format : raw.output_format === 'table' ? 'matrix' : 'records';
  if (raw.output_format != null && !OUTPUT_FORMATS.includes(raw.output_format) && raw.output_format !== 'table') errors.push('输出格式不受支持。');
  const supplement = cleanText(typeof raw.supplement === 'string' ? raw.supplement : '', MAX_SUPPLEMENT_CHARS + 1).trim();
  if (supplement.length > MAX_SUPPLEMENT_CHARS) errors.push(`补充要求不能超过 ${MAX_SUPPLEMENT_CHARS} 字。`);
  if (errors.length) return { ok: false, contract: null, errors, warnings };
  return {
    ok: true,
    warnings,
    contract: {
      version: EXTRACT_CONTRACT_VERSION,
      template_id: cleanText(typeof raw.template_id === 'string' ? raw.template_id : 'custom', 40) || 'custom',
      goal,
      fields,
      granularity,
      output_format: outputFormat,
      supplement,
    },
  };
}

export function normalizeExtractContract(raw) {
  const result = validateExtractContract(raw);
  if (!result.ok) throw new ApiError('INVALID_CONTRACT', result.errors[0] || '字段契约无效。', 400, { errors: result.errors });
  return result.contract;
}

export function contractForPrompt(contract) {
  return contract.fields.map((field) => ({
    id: field.id,
    label: field.label,
    type: field.type,
    required: field.required,
    description: field.description || '',
    ...(field.unit ? { unit: field.unit } : {}),
    ...(field.options ? { allowed_values: field.options } : {}),
  }));
}
