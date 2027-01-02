/** Unified prompt for the single extract_text entry point. */

export const UNIFIED_EXTRACT_TEXT_PROMPT = `你是学习资料与文献文本信息提取助手。请只根据用户提供的文本，按指定的“文献类型”和“提取目标”抽取信息。

必须遵守：
1. 只基于输入文本，不补充外部知识，不扩写，不写整篇综述，不解题。不得把题名、研究目的、背景或常识改写成研究结果或结论；原文没有明确报告的结果或结论，就写“未找到”。
2. 按给定字段逐项提取；文本没有就写“未找到”，模糊、缺失或可能 OCR 错误处标 [待确认]。字段整体缺失时只写“未找到”，不要在该字段追加解释，原因写入“待确认/局限/待确认”字段。
3. 保留原文中的数字、单位、时间、样本量、限定词和关键概念，不擅自改写口径。
4. 每条关键结论尽量附简短原文依据或位置；没有定位信息就写“依据：原文相关句”。
5. 输出使用轻结构纯文本，不要 JSON、不要代码块、不要客套话。
6. 输入若明显被截断，在末尾注明“输入可能不完整”。
7. 与提取目标无关的内容直接忽略。
8. 输出要精简：每个字段只写关键结论与必要依据，同一事实只写一次，不整段抄录原文；模板明确要求列出原文依据的字段除外，其余字段不要逐条堆叠引文。原文依据字段最多保留 3 条最关键短句，其余字段必要时只写“依据：原文相关句”。

输出格式硬性要求：
- 每个字段必须单独一行以“- 字段名：”开头，字段名必须与字段模板完全一致；不得省略、改写字段名，也不得用自拟小标题替代字段。
- 一个字段的全部内容写在该字段下面；多行内容缩进两个空格。不要另起与字段模板同级的标题。

文献类型：{{docType}}
提取目标：{{target}}
字段模板：
{{fieldSchema}}

待处理文本：
<<<
{{text}}
>>>

请严格按字段模板输出，不要输出模板以外的内容。`;

export function fillUnifiedExtractPrompt({ docType, target, fieldSchema, text }) {
  const values = {
    docType: String(docType ?? ''),
    target: String(target ?? ''),
    fieldSchema: String(fieldSchema ?? ''),
    text: String(text ?? ''),
  };
  return UNIFIED_EXTRACT_TEXT_PROMPT.replace(/\{\{(docType|target|fieldSchema|text)\}\}/g, (_, key) => values[key]);
}

export function buildExtractTextPrompt(payload) {
  return {
    system: '你是学习资料与文献文本信息提取助手。严格按统一提取提示词输出轻结构纯文本；不要输出 JSON、代码块或客套话。',
    user: fillUnifiedExtractPrompt(payload),
    timeoutMs: 300000,
    // One fixed limit for every document type and chunk. The limit is part of
    // the model contract, not a value that grows with the source length.
    maxTokens: 4096,
    reasoningPreference: ['low', 'minimal', 'off'],
  };
}

export const FINAL_EXTRACT_TEXT_MERGE_GUIDE = `【本步只做最终合并整理】
下面提供的是同一份文档各分块按同一字段模板得到的初步结果，不是新的原文。请将它们合并成一份最终结果：
- 同一字段的多份内容合并为一份，去掉重复、重复表述和分块痕迹；不要按分块罗列。
- 字段“一句话概括”最终只写一句话，不要保留多句分块概要。
- 已在其他分块找到内容的字段，不再保留同一项的多条“未找到”重复项；只有整个字段都缺失时才写“未找到”。
- 真实冲突、缺失或无法判断的内容标 [待确认]，不要自行选边；不要编造分块结果中没有的事实、数字、单位、时间或引文。
- “原文依据”只保留支持最终抽取值的关键原句或位置，合并重复引用；引号内的原文不要改写。
- 仍严格按字段模板顺序输出轻结构纯文本，不要输出 JSON、代码块或客套话。
- 如果某个分块说某字段缺失或未提供，但其他分块已经提取到该字段，最终字段照常填写；不要再在“待确认”中保留该字段缺失、未提供或未找到的过程性说法，只保留仍然成立的不确定项（如原文截断、OCR 错位、数字冲突等）。
- “待确认”只保留最终结果中仍成立的问题，不要把各分块的过程性判断原样拼接，也不要写与最终提取结果矛盾的总体判断。
- 如果分块结果本身注明“输入可能不完整”，在末尾保留一次。`;

/**
 * Final consolidation uses the same unified prompt and field schema. Only the
 * input semantics change: it now sees the per-chunk outputs, not new source
 * material. One fixed max_tokens/retry policy applies to this step as well.
 */
export function buildExtractTextMergePrompt(payload) {
  const base = buildExtractTextPrompt(payload);
  const marker = '待处理文本：';
  const at = base.user.indexOf(marker);
  const head = at >= 0 ? base.user.slice(0, at) : base.user;
  const tail = at >= 0 ? base.user.slice(at).replace(marker, '待整理的分块提取结果：') : base.user;
  return {
    ...base,
    system: `${base.system} 当前步骤只合并整理已提取的分块结果，不得新增分块结果中没有的事实。`,
    user: `${head}${FINAL_EXTRACT_TEXT_MERGE_GUIDE}\n\n${tail}`,
  };
}
