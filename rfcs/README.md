# RFCs

[中文版](README.zh.md)

Community specifications for the Shared RSI Community (Benchmarks, Evaluations, Plugins, Leaderboards, Quests, and Governance). Start new proposals from [TEMPLATE.md](TEMPLATE.md).

## RFC Index

| RFC | Title | Description |
| --- | --- | --- |
| [RFC-0001](RFC-0001-benchmark.md) | Benchmark | Standard Benchmark file structure |
| [RFC-0002](RFC-0002-evaluation.md) | Evaluation | Standard Evaluation data structure |
| [RFC-0003](RFC-0003-plugin.md) | Plugin | Standard Plugin package format and index workflow |
| [RFC-0004](RFC-0004-meeting.md) | Bi-weekly Meeting | Community bi-weekly meeting workflow |
| [RFC-0005](RFC-0005-leaderboard.md) | Leaderboard | Standard Leaderboard chart configuration format |
| [RFC-0006](RFC-0006-quests.md) | Quests | Community task board, standard Issue template format, and claiming workflow |
| [RFC-0007](RFC-0007-people.md) | People & Rewards | RSI Community Committee structure and monthly contributor reward rules |

## RFC Metadata & Maintenance

- **No hand-kept PR headers**: RFC files carry only immutable header lines (`Feature Name` and `Start Date`). Do not add `RFC PR` or `Updated by` lines.
- **Automated page header**: Each RFC page displays its **Current version** (highest SemVer `### vX.Y.Z` under `## Changes`), **Update time** (last date a related PR was opened or merged into `main`), and **Related PRs** (all PRs editing the RFC or carrying its `RFC-NNNN` label).
- **Labels**: Pull requests that edit `rfcs/RFC-*.md` are automatically labeled `request-for-comments` and `RFC-NNNN`. Implementation or follow-up PRs that do not touch the RFC file can add the `RFC-NNNN` label to appear under **Related PRs**.
- **Sections & CI checks**: `## Changes` (and `## 变更记录` in `.zh.md`) is required with matching SemVer `### vX.Y.Z` entries, and any PR changing an RFC's body must bump the version. `## Invariants` (`## 不变量`) is optional and validated when present.
