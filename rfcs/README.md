# RFCs

[中文版](README.zh.md)

Community specifications for the Shared RSI Community (Benchmarks, Evaluations, Plugins, Leaderboards, Quests, and Governance). Start new proposals from [TEMPLATE.md](TEMPLATE.md).

## RFC Metadata & Maintenance

- **Auto-generated index**: The RFC list on this page is generated automatically from `rfcs/RFC-*.md` and labeled pull requests — do not maintain an index table in `rfcs/README.md` by hand.
- **No hand-kept PR headers**: RFC files carry only immutable header lines (`Feature Name` and `Start Date`). Do not add `RFC PR` or `Updated by` lines.
- **Automated page header**: Each RFC page displays its **Current version** (highest SemVer `### vX.Y.Z` under `## Changes`), **Update time** (last date a related PR was opened or merged into `main`), and **Related PRs** (all PRs editing the RFC or carrying its `RFC-NNNN` label).
- **Labels**: Pull requests that edit `rfcs/RFC-*.md` are automatically labeled `request-for-comments` and `RFC-NNNN`. Implementation or follow-up PRs that do not touch the RFC file can add the `RFC-NNNN` label to appear under **Related PRs**.
- **Sections & CI checks**: `## Changes` (and `## 变更记录` in `.zh.md`) is required with matching SemVer `### vX.Y.Z` entries, and any PR changing an RFC's body must bump the version. `## Invariants` (`## 不变量`) is optional; when present, it sits immediately before `## Changes` (`## 变更记录`) and is validated by CI.
