# 文本信息提取固定基准：论文摘要关键信息粗加工

这个窄场景用 **3 篇固定论文材料**检查“按字段契约提取”是否真的可靠，而不是评价自由总结能力。材料是人工合成文本，金标准逐字段标注了应提取的值、原文引用以及应保持未提及的字段。

## 契约与指标

- 字段：论文标题、作者、发表日期、研究问题、研究方法、有效样本量、主要发现、研究局限、资助信息。
- 字段召回 `field_recall`：金标准中有值的字段，被预测为 present 且值匹配的比例。
- 有依据召回 `grounded_field_recall`：在值匹配的基础上，引用还必须能在原文逐字找到；列表字段要求每一项都出现在至少一段可验证引用中。
- 数值错误 `numeric_errors`：金标准中应存在的数值字段，被预测为非空但类型或数值不一致的字段数；也统计对空字段编造数值。
- 引用可验证率 `citation_verifiability_rate`：所有非 not_mentioned 字段附带引用中，能在原文文本层直接找到的比例；非空字段没有引用按一个不可验证引用计。
- 编造数量 `fabricated_fields`：金标准为未提及却给出值、给出与金标准不一致的值、或返回契约外字段的数量。它是保守的自动代理指标，列表或近义改写可能被误判，发现口径问题应先修订金标准而不是放宽评分。
- `not_mentioned_accuracy`：金标准中应为空的字段，被正确保留为 not_mentioned 的比例。

## 预测格式

预测文件可以直接使用插件“导出 JSON”的 `records`，按文档组装：

```json
{
  "model": "provider/model",
  "reasoning": "extraction=low",
  "generated_at": "2027-01-01T00:00:00Z",
  "predictions": [
    {
      "id": "paper-01",
      "records": [
        {
          "record_key": "document",
          "fields": {
            "sample_size": {
              "status": "found",
              "value": 240,
              "source_quote": "有效样本为 240 名大二学生",
              "source_location": { "block_id": "b6" }
            }
          }
        }
      ]
    }
  ]
}
```

`value` 必须是提取后的值；`status`、`sources`、`candidates` 与插件导出结构一致。评分器只读取 `records[].fields`，不调用模型。

## 运行

在插件目录执行：

```sh
node benchmark/extraction/scorer.mjs \
  --gold benchmark/extraction/gold.json \
  --predictions benchmark/extraction/predictions.<run>.json \
  --out benchmark/extraction/reports/<run>.json
```

`--out` 可省略。评分只使用 Node.js 内置模块，不消耗 token。

## 验收纪律

1. 用真实运行得到的预测文件评分，并同时记录模型、推理档位、日期、文档解析模式与字段契约版本。
2. 首先看 `numeric_errors`、`fabricated_fields`、`citation_verifiability_rate`，再看字段召回；不允许为了召回而补写。
3. 2027-01-01 已用 `deepseek-account/deepseek-flash`（界面显示 DeepSeek-V4.1-Flash）完成一次真实运行，预测与报告在 `reports/2027-01-01-deepseek-flash/`。摘要：字段召回 24/24，有原文依据召回 23/24，数值错误 0/3，引用可验证率 33/34（97.06%），编造/错误字段 0，未提及正确 3/3。**paper-01 的原始结果有一条不可验证引用**（模型给样本量引用插入了原文没有的“（240 人）”），被程序阻断；为通过导出闸门，人工只修正了这条引用，随后把预测文件中的该引用还原为原始未核实文本；字段值和其它引用未改。paper-02/03 为原始确认导出。该结果只代表三篇合成短文本，不能外推为真实论文或扫描件的总体准确率；自动化测试里的合成预测成绩也不得当作模型成绩。
4. 若改变字段契约或文本解析方式，应另起预测文件，不把不同版本混在同一报告里。
