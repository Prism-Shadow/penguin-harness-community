# RFC-NNNN Title

- Feature Name: `<feature-name>`
- Start Date: YYYY-MM-DD

[中文版](RFC-NNNN-slug.zh.md)

<!--
An RFC's header carries only immutable facts (`Feature Name` and `Start Date`).
Do NOT add hand-kept PR lines (`RFC PR`, `Updated by`, `PRFC PR`, `Implementation PR`):
the site computes the current version from `## Changes`, the update time from the last
related PR opened or merged into `main`, and the related PR list from `request-for-comments`
pull requests that edit this document.

Every RFC must keep an English file (`RFC-NNNN-slug.md`) and a Chinese pair
(`RFC-NNNN-slug.zh.md`) recording the same SemVer `### vX.Y.Z` versions under
`## Changes` (English) and `## 变更记录` (Chinese).
-->

One-paragraph summary of what this RFC specifies and why it exists.

## Specification

Detailed format, schema, workflow, and examples.

## Invariants

<!--
Optional. When present, place it immediately before `## Changes` (`## 变更记录` in `.zh.md`)
and list permanent properties that must always hold (one bullet per invariant, e.g.
`- **Name**: Statement of what must remain true.`).
-->

- **Invariant Name**: Statement of the property that must always hold across implementations and revisions.

## Changes

### v1.0.0

- Initial specification.

<!--
Every subsequent PR that edits the RFC body must add a new higher SemVer `### vX.Y.Z`
entry here (and the matching version under `## 变更记录` in the `.zh.md` pair):
- PATCH (`v1.0.1`): clarifications, typos, or non-breaking editorial fixes.
- MINOR (`v1.1.0`): backwards-compatible additions or refinements.
- MAJOR (`v2.0.0`): breaking schema or workflow changes.
-->
