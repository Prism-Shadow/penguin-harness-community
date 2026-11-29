# RFCs

[English](README.md)

Shared RSI Community 的社区标准规范（覆盖 Benchmark、Evaluation、Plugin、Leaderboard、任务板与社区治理）。撰写新提案请参考 [TEMPLATE.md](TEMPLATE.md)。

## RFC 索引

| RFC | 标题 | 描述 |
| --- | --- | --- |
| [RFC-0001](RFC-0001-benchmark.zh.md) | Benchmark | 标准 Benchmark 文件结构 |
| [RFC-0002](RFC-0002-evaluation.zh.md) | Evaluation | 标准 Evaluation 数据结构 |
| [RFC-0003](RFC-0003-plugin.zh.md) | Plugin | 标准 Plugin 包格式与插件索引流程 |
| [RFC-0004](RFC-0004-meeting.zh.md) | 双周会 | 社区双周会流程规范 |
| [RFC-0005](RFC-0005-leaderboard.zh.md) | Leaderboard | 标准 Leaderboard 统计图配置格式 |
| [RFC-0006](RFC-0006-quests.zh.md) | 任务板 | 社区任务板、标准 Issue 模板格式与认领流程规范 |
| [RFC-0007](RFC-0007-people.zh.md) | 成员与激励 | RSI 社区委员会职责架构与贡献榜月度激励机制 |

## RFC 元数据与维护规则

- **不手工维护 PR 页头**：RFC 文件头部仅保留不可变信息（`Feature Name` 与 `Start Date`），不再手写 `RFC PR` 或 `Updated by`。
- **页面头部自动生成**：每个 RFC 页面自动展示 **当前版本**（取自 `## 变更记录` / `## Changes` 中最高的 SemVer `### vX.Y.Z`）、**更新时间**（最近一次相关 PR 创建或合入 `main` 的日期）以及 **相关 PR**（修改该 RFC 文档或带有对应 `RFC-NNNN` 标签的全部 PR）。
- **标签机制**：修改 `rfcs/RFC-*.md` 的 PR 会自动打上 `request-for-comments` 与 `RFC-NNNN` 标签；未修改 RFC 正文但与之相关的实现或配套 PR，只需添加对应的 `RFC-NNNN` 标签即可自动出现在 **相关 PR** 列表中。
- **章节与 CI 校验**：中文版须包含 `## 变更记录`（英文版须包含 `## Changes`）并保持中英文 SemVer `### vX.Y.Z` 版本号一致，凡修改 RFC 正文的 PR 须递增版本号。`## 不变量`（英文版 `## Invariants`）为可选章节，出现时按规范校验格式。
