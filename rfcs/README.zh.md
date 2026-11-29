# RFCs

[English](README.md)

Shared RSI Community 的社区标准规范（覆盖 Benchmark、Evaluation、Plugin、Leaderboard、任务板与社区治理）。撰写新提案请参考 [TEMPLATE.md](TEMPLATE.md)。

## RFC 元数据与维护规则

- **索引自动生成**：本页的 RFC 列表由 `rfcs/RFC-*.md` 与带标签的 PR 自动生成，无需在 `rfcs/README.md` 中手工维护索引表。
- **不手工维护 PR 页头**：RFC 文件头部仅保留不可变信息（`Feature Name` 与 `Start Date`），不再手写 `RFC PR` 或 `Updated by`。
- **页面头部自动生成**：每个 RFC 页面自动展示 **当前版本**（取自 `## 变更记录` / `## Changes` 中最高的 SemVer `### vX.Y.Z`）、**更新时间**（最近一次相关 PR 创建或合入 `main` 的日期）以及 **相关 PR**（修改该 RFC 文档或带有对应 `RFC-NNNN` 标签的全部 PR）。
- **标签机制**：修改 `rfcs/RFC-*.md` 的 PR 会自动打上 `request-for-comments` 与 `RFC-NNNN` 标签；未修改 RFC 正文但与之相关的实现或配套 PR，只需添加对应的 `RFC-NNNN` 标签即可自动出现在 **相关 PR** 列表中。
- **章节与 CI 校验**：中文版须包含 `## 变更记录`（英文版须包含 `## Changes`）并保持中英文 SemVer `### vX.Y.Z` 版本号一致，凡修改 RFC 正文的 PR 须递增版本号。`## 不变量`（英文版 `## Invariants`）为可选章节，出现时须紧位于 `## 变更记录`（`## Changes`）之前并由 CI 校验格式。
