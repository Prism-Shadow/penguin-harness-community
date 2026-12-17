# RFCs

[中文版](README.zh.md)

Community specifications for the Shared RSI Community (Benchmarks, Evaluations, Plugins, Leaderboards, Quests, and Governance), managed with [ArtificialSpectrum (`artspec`)](https://github.com/Prism-Shadow/artspec). Start new proposals from [TEMPLATE.md](TEMPLATE.md).

## Authoring with Agent Skills

This repository ships the `artspec-rfcs` and `artspec-changelog` skills under [`.agents/skills/`](../.agents/skills/) (symlinked from `.claude/skills/`). **Use the `artspec-rfcs` skill** whenever drafting, revising, or validating an RFC so your proposal follows every design and CI convention automatically:

```sh
# Validate RFCs locally with the exact rules enforced by CI
npx --prefix site artspec check-rfcs --base origin/main
```

## RFC Metadata & Maintenance

- **Auto-generated index**: The RFC list on this page is generated automatically from `rfcs/RFC-*.md` and labeled pull requests — do not maintain an index table in `rfcs/README.md` by hand.
- **No hand-kept PR headers**: RFC files carry only immutable header lines (`Feature Name` and `Start Date`). Do not add `RFC PR` or `Updated by` lines.
- **Automated page header & Changes timeline**: Each RFC page renders `Feature Name`, `Start Date`, **Version** (highest SemVer `### vX.Y.Z` under `## Changes`), **Updated**, and **Latest PR** in its frontmatter card, plus a versioned `## Changes` timeline linking each release to its pull request(s).
- **One SemVer per PR & PR checklist**: `## Changes` (`## 变更记录`) is required with matching SemVer `### vX.Y.Z` entries across EN/ZH. A single PR may introduce **at most one** new SemVer entry per RFC (update it in place during review) and must include a checked `- [x] I have written/updated this RFC in accordance with artspec-rfcs.` box in the PR description.
- **Design invariants, not plans or code links**: Focus on durable concepts and invariants — do not write rollout plans, paste full interfaces verbatim, or link GitHub `/blob/` code permalinks. Remember implementation does not have to wait for an RFC PR to merge.
- **Label**: Pull requests that edit `rfcs/RFC-*.md` are automatically labeled with `request-for-comments`.
