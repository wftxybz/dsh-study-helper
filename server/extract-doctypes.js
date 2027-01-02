/**
 * Single mapping table for the unified "extract_text" logic.
 *
 * The UI and prompt builder read the same entries. Adding a document type is
 * a configuration change here, not a separate pipeline or page.
 */

import { ApiError, cleanText } from './util.js';

function fields(entries) {
  return entries.map(([label, instruction]) => ({ label, instruction }));
}

function schemaText(fieldList) {
  return fieldList.map((field) => `- ${field.label}：${field.instruction}`).join('\n');
}

const RAW_DOC_TYPES = [
  {
    code: 'J',
    label: '期刊论文(J)',
    aliases: ['J', '期刊', '期刊论文', '期刊论文(J)', 'journal', 'journal article'],
    defaultTarget: '提取论文的研究问题、理论框架、方法、数据样本、核心发现、结论局限与可引用原句',
    fields: fields([
      ['研究问题', '1—2句'],
      ['理论/概念框架', '使用的理论、模型或核心概念'],
      ['研究方法', '方法类型与设计'],
      ['数据/样本', '来源、样本量、时间范围、对象'],
      ['核心发现', '2—4条，尽量保留数字或效应'],
      ['结论与局限', '作者明确结论与局限'],
      ['可引用原句', '1—2句原文，加引号'],
      ['待确认', '缺失、模糊或 OCR 可疑处'],
    ]),
  },
  {
    code: 'D',
    label: '学位论文(D)',
    aliases: ['D', '学位论文', '学位论文(D)', 'thesis', 'dissertation'],
    defaultTarget: '提取学位论文的题目作者、摘要要点、关键词、章节骨架、研究问题、方法数据、核心结论与局限',
    fields: fields([
      ['题目与作者', '题名、作者、单位、年份（文本有则填）'],
      ['摘要要点', '目的、方法、结果、结论'],
      ['关键词', '3—5个'],
      ['章节骨架', '按“第X章 标题”列出主要章节'],
      ['研究问题', '核心问题'],
      ['方法/数据', '研究设计、数据或案例来源'],
      ['核心结论', '2—4条'],
      ['局限/待确认', '局限、缺失、模糊处'],
    ]),
  },
  {
    code: 'C',
    label: '会议论文(C)',
    aliases: ['C', '会议论文', '会议论文(C)', 'conference', 'conference paper'],
    defaultTarget: '提取会议论文的会议信息、研究问题、方法数据、核心发现、阶段性差异与待确认处',
    fields: fields([
      ['会议信息', '会议名称、年份、论文集名称（有则填）'],
      ['研究问题', '核心问题'],
      ['方法/数据', '方法类型与数据来源'],
      ['核心发现', '2—3条'],
      ['阶段性/差异点', '是否体现初步、阶段性或实践探索'],
      ['待确认', '会议信息缺失或模糊处'],
    ]),
  },
  {
    code: 'R',
    label: '报告/年鉴(R/Y)',
    aliases: ['R', 'Y', '报告', '年鉴', '报告/年鉴', '报告/年鉴(R/Y)', 'report', 'yearbook'],
    defaultTarget: '提取报告或年鉴的主题背景、数据口径、关键发现、证据依据、建议结论、来源时间与待确认处',
    fields: fields([
      ['主题/背景', '一句话说明材料主题与编纂或发布目的；不展开栏目清单'],
      ['数据口径', '指标、单位、时间、地域、样本量或统计口径；简明概括，不重复主题'],
      ['关键发现', '2—4条实质性发现或结构性事实；不重复主题背景和数据口径'],
      ['证据/原文依据', '对应关键结论的简短原句或数据（最多3条）'],
      ['建议/结论', '报告明确给出的建议或结论；仅说明资料用途不算结论，没有则写未找到'],
      ['来源/时间', '发布或编纂机构、出版年份等（有则填）'],
      ['待确认', '只列真正缺失、模糊或口径不明处；原文明确的陈述不要标 [待确认]'],
    ]),
  },
  {
    code: 'N',
    label: '报纸(N)',
    aliases: ['N', '报纸', '报纸(N)', 'newspaper'],
    defaultTarget: '轻提取报纸的标题、作者、报纸名、日期、核心观点与可引用句',
    fields: fields([
      ['标题', '报纸文章标题'],
      ['作者', '原文署名，没有则写未找到'],
      ['报纸名', '报纸或版面名称'],
      ['日期', '原文日期'],
      ['核心观点', '2—4条，只写原文明确观点'],
      ['可引用句', '1—2句原文，加引号'],
      ['待确认', '缺失或模糊字段'],
    ]),
  },
  {
    code: 'S',
    label: '标准(S)',
    aliases: ['S', '标准', '标准(S)', 'standard'],
    defaultTarget: '轻提取标准的标准号、名称、发布机构、实施日期、适用范围与关键条款',
    fields: fields([
      ['标准号', '标准编号原文'],
      ['标准名称', '标准正式名称'],
      ['发布机构', '原文署名机构'],
      ['实施日期', '原文日期；没有参与日期则如实标注'],
      ['适用范围', '标准明确规定的范围'],
      ['关键条款', '与目标相关的关键条款摘要，保留编号'],
      ['待确认', '缺失或模糊字段'],
    ]),
  },
  {
    code: 'P',
    label: '专利(P)',
    aliases: ['P', '专利', '专利(P)', 'patent'],
    defaultTarget: '轻提取专利的名称、专利号、申请人、申请日、技术要点与创新点',
    fields: fields([
      ['专利名称', '专利标题原文'],
      ['专利号', '公开号或申请号原文'],
      ['申请人', '原文署名申请人'],
      ['申请日', '原文日期'],
      ['技术要点', '原文明确描述的技术方案要点'],
      ['创新点', '原文明确声称的创新点'],
      ['待确认', '缺失或模糊字段'],
    ]),
  },
  {
    code: 'G',
    label: '通用文本/自定义',
    aliases: ['G', 'CUSTOM', '自定义', '通用', '通用文本', '通用文本/自定义', 'general', 'custom'],
    defaultTarget: '',
    fields: fields([
      ['一句话概括', '只写一句简短结论，不堆叠细节或分项'],
      ['按用户提取目标分项抽取', '严格围绕 target 逐项写在本字段内；每项先给一句话结论，不扩展无关内容，不整段抄录原文，不要用自拟标题替代本字段'],
      ['原文依据', '最多3条最关键的短原句或位置，不逐条抄录全文'],
      ['未找到/待确认', '只列缺失、模糊或 OCR 可疑处；不要重复正文或补充无关元数据'],
    ]),
  },
];

export const DOC_TYPES = RAW_DOC_TYPES.map((entry) => Object.freeze({
  ...entry,
  fieldSchema: schemaText(entry.fields),
  fields: Object.freeze(entry.fields.map((field) => Object.freeze(field))),
}));

const DEFAULT_DOC_TYPE = DOC_TYPES.find((entry) => entry.code === 'J');
const ALIASES = new Map();
for (const entry of DOC_TYPES) {
  ALIASES.set(entry.code.toLowerCase(), entry);
  ALIASES.set(entry.label.toLowerCase(), entry);
  for (const alias of entry.aliases) ALIASES.set(String(alias).trim().toLowerCase(), entry);
}

export function resolveDocType(value) {
  if (value == null || String(value).trim() === '') return DEFAULT_DOC_TYPE;
  const query = String(value).trim().toLowerCase();
  const entry = ALIASES.get(query);
  if (entry) return entry;
  // Accept strings such as "J 期刊论文" or "类型：J" by matching a leading code.
  const prefix = /^([a-z]+)/i.exec(query);
  if (prefix) {
    const byCode = DOC_TYPES.find((item) => item.code.toLowerCase() === prefix[1]);
    if (byCode) return byCode;
  }
  throw new ApiError('INVALID_DOC_TYPE', `不支持的文献类型“${cleanText(String(value), 40) || value}”。可选：${DOC_TYPES.map((item) => item.label).join('、')}。`, 400);
}

export function defaultTargetFor(docType) {
  return resolveDocType(docType).defaultTarget;
}

export function publicDocTypes() {
  return DOC_TYPES.map((entry) => ({
    code: entry.code,
    label: entry.label,
    defaultTarget: entry.defaultTarget,
    fieldSchema: entry.fieldSchema,
    fields: entry.fields,
  }));
}

export { DEFAULT_DOC_TYPE };
