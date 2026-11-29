# RFCs

[English](README.md)

Shared RSI Community 的社区标准规范（覆盖 Benchmark、Evaluation、Plugin、Leaderboard、任务板与社区治理），由 [ArtificialSpectrum（`artspec`）](https://github.com/Prism-Shadow/artspec) 统一管理。撰写新提案请参考 [TEMPLATE.md](TEMPLATE.md)。

## 使用 Agent Skills 编写规范

本仓库已在 [`.agents/skills/`](../.agents/skills/)（并软链至 `.claude/skills/`）内置 `artspec-rfcs` 与 `artspec-changelog` 两个 Skill。**撰写、修订或校验 RFC 时请务必使用 `artspec-rfcs` Skill**，并在提交前运行本地校验：

```sh
# 运行与 CI 完全一致的 RFC 校验
npx --prefix site artspec check-rfcs --base origin/main
```

## RFC 元数据与维护规则

- **索引自动生成**：本页的 RFC 列表由 `rfcs/RFC-*.md` 与带标签的 PR 自动生成，无需在 `rfcs/README.md` 中手工维护索引表。
- **不手工维护 PR 页头**：RFC 文件头部仅保留不可变信息（`Feature Name` 与 `Start Date`），不再手写 `RFC PR` 或 `Updated by`。
- **页面头部与变更时间轴自动生成**：每个 RFC 页面会在头部 Frontmatter 卡片自动渲染 `Feature Name`、`Start Date`、**当前版本**、**更新时间** 与 **最新 PR**，并将 `## 变更记录` / `## Changes` 渲染为关联 PR 的版本时间轴。
- **单 PR 单 SemVer 与 PR 勾选框**：中英文须包含一致的 SemVer `### vX.Y.Z` 章节；**单个 PR 对每份 RFC 最多新增一个 SemVer**（评审期间请原地修改），且 PR 描述须勾选 `- [x] 已按照 artspec-rfcs 书写 RFC`。
- **记录不变量而非计划或代码链接**：RFC 讨论长期不变的设计概念与不变量，不记录实施计划、不整段照搬完整 `interface`，也不要引用 GitHub 代码永久链接（`/blob/`）。实现无需等待 RFC 合入，Open RFC 同样可作为实现参考。
- **标签机制**：修改 `rfcs/RFC-*.md` 的 PR 会自动打上 `request-for-comments` 标签。
