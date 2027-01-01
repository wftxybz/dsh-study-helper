# Study Helper 固定基准集

本目录用于用固定题目、固定格式和本地程序检查来评估“已确认题目之后”的分析质量。它不调用模型；只有你在 DSH 中生成新预测时才消耗 token。

## 内容

- `questions.json`：30 道固定题，数学 20 道（计算、方程、代数与函数、几何）及物理、化学各 5 道。
- `scorer.mjs`：离线评分程序，统计提取、最终答案、知识点覆盖、条件遗漏、严格通过率和 token 成本。

基准不评估拍照/OCR 环节；图片识别的端到端准确率需要另建带照片的测试集。本基准也不使用模型自动评分。

## 采集预测

每一道题只运行“已确认题目 → 知识点 → 解析”的分析阶段，不要为基准重复生成 AI 例题。把结果写成 JSON：

```json
{
  "model": "provider/model",
  "reasoning": "solution=medium",
  "predictions": [
    {
      "id": "eq-01",
      "extracted_stem": "解方程：2x + 5 = 17。",
      "final_answer": "x = 6",
      "brief_steps": ["移项得 2x = 12", "两边除以 2，得 x = 6"],
      "steps": [
        { "step": 1, "content": "2x = 12", "reason": "移项" },
        { "step": 2, "content": "x = 6", "reason": "等式性质" }
      ],
      "knowledge_points": [
        { "name": "一元一次方程", "definition": "...", "formula": "ax+b=0", "conditions": "a≠0" }
      ],
      "to_verify": [],
      "calls": 2,
      "usage": { "inputTokens": 0, "outputTokens": 0, "reasoningTokens": 0 }
    }
  ]
}
```

- `id` 必须对应 `questions.json`。
- `extracted_stem` 是可选的；提供后才会计算提取准确率。
- `knowledge_points` / `steps` / `brief_steps` / `to_verify` 可使用插件结果中的字段。
- `usage` 与 `calls` 用于统计每次分析成本；不提供时相应平均数显示为 `—`。

## 运行

```sh
node benchmark/scorer.mjs \
  --dataset benchmark/questions.json \
  --predictions benchmark/predictions.json \
  --out benchmark/report
```

程序只使用 Node.js 内置模块，零额外依赖，也不消耗模型 token。

## 指标口径

- **提取准确率**：`extracted_stem` 与原题干的字符二元组相似度 ≥ 0.85。
- **最终答案准确率**：与 `final_answers` 任一规范答案一致；支持简单数值和小数/分数等价，以及 `x=6` 与 `6` 的等价。
- **知识点覆盖率**：每组概念关键词至少命中一个；按组求平均。
- **条件完整率**：同一算法检查适用条件、已知量或公式条件关键词组。
- **错误率**：最终答案错误或条件组缺失的题目占比（同一题两项都错只计一次）。
- **严格通过率**：最终答案、知识点组、条件组及已提供的提取结果全部通过。

关键词匹配是保守的离线代理指标，不等同于人工判分。发现关键词口径不准时，应先修订 `questions.json` 的评分关键词，再比较不同模型/提示词版本，不能为了让当前模型通过而放宽标准。

## 运行纪律

1. 每次提示词、模型或解析阶段推理档位变化后先跑全部 30 题。
2. 将 `model`、`reasoning`、日期、提示词版本和结果一起保存；不同版本不能混在一个报告里。
3. 先看最终答案错误和条件遗漏，再看知识点覆盖率；平均分不能替代错题清单。
4. 将每题的 `usage` 写全，否则无法判断改动是否只是把错误换成了更高 token 成本。

当前这一版只提供基准集和评分器，尚未在真实模型上跑完 30 题，因此不能把任何“基准成绩”写进发布说明。
