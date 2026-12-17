# Contributing to Shared RSI Community

Thanks for contributing to Shared RSI Community!

## Agent Skills

This repository ships [ArtificialSpectrum (`artspec`)](https://github.com/Prism-Shadow/artspec) agent skills under [`.agents/skills/`](.agents/skills/) (symlinked at `.claude/skills/`):

- **[`artspec-rfcs`](.agents/skills/artspec-rfcs/SKILL.md)** — use when drafting, revising, or checking community specifications under `rfcs/`.
- **[`artspec-changelog`](.agents/skills/artspec-changelog/SKILL.md)** — use whenever authoring zero-conflict changelog entries.

Both human contributors and coding agents should consult `artspec-rfcs` before opening or updating an RFC pull request.

## Design RFCs

1. Read [`.agents/skills/artspec-rfcs/SKILL.md`](.agents/skills/artspec-rfcs/SKILL.md) and [`rfcs/README.md`](rfcs/README.md).
2. Add paired `rfcs/RFC-NNNN-<slug>.md` and `rfcs/RFC-NNNN-<slug>.zh.md` files (using the next unused 4-digit number across landed RFCs and open `request-for-comments` PRs).
3. Keep headers immutable (`Feature Name`, `Start Date` only), include `## Invariants` / `## 不变量` immediately before `## Changes` / `## 变更记录` when permanent properties apply, and introduce **at most one** new SemVer entry per RFC per PR.
4. Run `npx --prefix site artspec check-rfcs --base origin/main` locally and check `- [x] I have written/updated this RFC in accordance with artspec-rfcs.` in your PR description.

## Site Development

```sh
cd site
npm ci
npm test
npm run build
```
