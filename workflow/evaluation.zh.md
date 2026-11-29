# 提交 Evaluation

[English](evaluation.md)

- 目标仓库：[PenguinHarness Benchmark](https://github.com/Prism-Shadow/penguin-harness-benchmark)
- 标准格式：[RFC-0002 Evaluation](../rfcs/RFC-0002-evaluation.zh.md)

## 提交流程

1. **学习 RFC 数据结构**：先阅读 [RFC-0002 Evaluation](../rfcs/RFC-0002-evaluation.zh.md)，了解 `experiments/<leaderboard-id>/<experiment-id>/` 下 `meta_info.yaml` 以及各实验阶段（`train-<n>/`、`val-<n>/`、`test/`，其中 `train` 和 `val` 后必须跟数字，`test` 后一定不能跟数字）中 `summary.yaml` 和 `attempt-<n>.yaml` 的字段规范。
2. **提出 Issue**：在 [PenguinHarness Benchmark Issues](https://github.com/Prism-Shadow/penguin-harness-benchmark/issues) 中创建 Issue，说明计划评测的 Benchmark、基座模型、Harness 与 RSI 算法组合。
3. **Issue 评论区占坑（可选）**：在 Issue 评论区留言认领该组实验（占坑是可选步骤，主要用于防止多人跑完全相同的实验配置撞车）。
4. **提交 PR**：完成评测实验后，按 `RFC-0002` 整理好 `experiments/<leaderboard-id>/<experiment-id>/` 下的 `meta_info.yaml`（`status` 设为 `"draft"`）、各阶段 `summary.yaml` 与 `attempt-<n>.yaml`，提交 Pull Request。
5. **Maintainer 审核合并**：按 [Evaluation PR 合入标准](#evaluation-pr-合入标准)审核，通过后将 `status` 更新为 `"published"` 并合并入库。

## Evaluation PR 合入标准

- **配置可复现**。记录并保持全过程固定不变的四项评测输入——Benchmark 版本/commit（`benchmark_commit`）、Harness 版本、适配器版本/commit（`adapter_version`）与模型版本，并在 PR 说明中补充测试范围、运行预算、关键配置和复现命令。
- **评测口径一致**。涉及对比时，使用相同的测试题目和评分规则，说明各组配置的差异及其对结论的影响。涉及训练或调参时，说明数据划分，确保测试题目独立于训练和调参。
- **运行记录完整**。每次试验都在 `attempt-<n>.yaml` 中记录事先声明的测试范围内的全部题目。Agent 失败或超时按评分规则计入并说明。若环境故障导致结果缺失，说明原因并补齐结果后再汇总。
- **汇总结果可复核**。用 `attempt-<n>.yaml` 核对 `summary.yaml` 的分数、耗时、Token 和费用。耗时以毫秒计，费用以美元计并按 MMSP 模型目录价核算。说明汇总覆盖的阶段与运行范围。单次试验填写 `score_std: null`，`pass@k` 选填。

## 推荐实验指导与例子

- **自进化（RSI）算法推荐配置**：对于自进化算法的评估，推荐使用 **DeepSeek Flash** 模型配合 **[GDPevo](https://arxiv.org/pdf/2608.03764)（`GDPevo-essential`）** 数据集进行实验：
  - `GDPevo-essential` 分为六个独立的子基准（Sub-benchmark）：`court-clerk-operations`、`coverage-review`、`engineering-portfolio-analytics`、`financial-control`、`portfolio-management`、`service-ticket-resolution`。
  - 因为不同子基准需分别独立训练和评估（不能合并在一起训练），**每个子基准必须拆分为独立的 `<experiment-id>` 文件夹提交**（参考 [penguin-harness-benchmark#18](https://github.com/Prism-Shadow/penguin-harness-benchmark/pull/18)），再通过 [RFC-0005 Leaderboard](../rfcs/RFC-0005-leaderboard.zh.md) 将六个子基准的结果平均汇总。
- **通用 Benchmark 推荐配置**：对于常规 Benchmark（如 `penguinharness-benchmark-sec-a` 至 `sec-e`），推荐使用 **DeepSeek Flash** 模型运行 3 次重复实验（`n_attempt: 3`），同时记录 `score_mean`、`score_std`，可选报告 `pass@k`。
- **模型版本号要求**：若使用 `deepseek-flash` 这类模型，必须在 `meta_info.yaml` 的 `model_name` 字段中写明具体版本号，例如填写 `deepseek-flash-1017`。

## 格式示例

### 1. Issue 示例

**标题**：`[Evaluation] <experiment-id>: deepseek-flash-1017 + <Algorithm> on GDPevo-essential`

```markdown
### 实验配置
- **Experiment ID**: `<experiment-id>`
- **Harness**: `PenguinHarness` (`v0.2.16`)
- **Model**: `deepseek/deepseek-flash-1017` (`thinking_level: high`)
- **RSI Algorithm**: `<plugin-id>`（或无）
- **训练集 / 验证集**: `GDPevo-essential` 各任务组 `*-train`（如 `penguinharness-benchmark-gdpevo-crm-train`）
- **测试集**: `GDPevo-essential` 各任务组 `*-test`（如 `penguinharness-benchmark-gdpevo-crm-test`）
```

### 2. Issue 评论占坑示例（可选）

```markdown
我来认领这组评测实验，预计在 YYYY-MM-DD 前跑完并提交结果 PR。
```

### 3. PR 示例

**标题**：`feat(evaluation): add <experiment-id>`

```markdown
Closes #<issue-number>

### 实验结果摘要
- **Experiment ID**: `<experiment-id>`
- **Model**: `deepseek/deepseek-flash-1017`
- **测试集 (`test`) 平均分**: `<score_mean> ± <score_std>`，`pass@k`（选填）: `<pass@k>`（`n_attempt: 3`）
- **单次实验成本 / 耗时**: `$<cost>` / `<duration_ms> ms`

### 自查清单
- [x] 目录结构与 YAML 字段符合 RFC-0002 Evaluation 规范
- [x] `train-<n>` / `val-<n>` 后均跟数字，包含 `test/` 测试阶段（后不跟数字），且 `meta_info.yaml` 中 `status` 已设为 `"draft"`
- [x] `benchmark_commit`、Harness 版本、`adapter_version`（若使用适配器）与含具体版本号的 `model_name`（如 `deepseek-flash-1017`）均已记录且在全部试验中保持不变，费用成本已按 MMSP 模型目录价核算
```
