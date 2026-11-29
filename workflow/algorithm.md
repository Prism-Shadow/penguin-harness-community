# Submit Algorithm

[中文版](algorithm.zh.md)

- Target Index Repository: [PenguinHarness Plugins](https://github.com/Prism-Shadow/penguin-harness-plugins) ([CONTRIBUTING.md](https://github.com/Prism-Shadow/penguin-harness-plugins/blob/main/CONTRIBUTING.md))
- Specification: [RFC-0003 Plugin](../rfcs/RFC-0003-plugin.md)

## Submission Workflow

1. **Learn the RFC File Structure**: Read [RFC-0003 Plugin](../rfcs/RFC-0003-plugin.md) to understand the modern PenguinHarness plugin package layout (`package.json`, `tsconfig.json`, `src/index.ts`, generated `ifaces.json`, `skills/`, `hooks/`, `workbenches/`, `icon.svg`), the algorithm–data decoupling invariant, and the `@Component` declaration (`PluginLibraryModule.cards` with camelCase `quickStart` and `references`, plus `PluginLibraryModule.skills` / `hooks` / `mcpServers` / `workbenches`).
2. **Open an Issue**: Search or open an Issue in [PenguinHarness Plugins Issues](https://github.com/Prism-Shadow/penguin-harness-plugins/issues) (or on the [Quests Board](/quests/)) describing the RSI algorithm, paper reference, public plugin repository, and planned components.
3. **Claim in Issue Comments (Optional)**: Leave a comment on the Issue to claim the plugin implementation (claiming is optional and prevents duplicate effort on the same algorithm).
4. **Build, Test, and Publish the Plugin Package**:
   - Implement the plugin in its own public repository following [RFC-0003 Plugin](../rfcs/RFC-0003-plugin.md) (keep `package.json` npm-only; declare contributions in `src/index.ts` and build `ifaces.json` via `penguin-gen-ifaces`).
   - Test locally with `penguin plugin link <path>` (or a Project `[plugins]` table) and verify measurable improvement on a real Benchmark.
   - Publish the package to npm (or publish the `npm pack` tarball to a GitHub Release).
5. **Submit an Index Entry PR**: In a clone of [PenguinHarness Plugins](https://github.com/Prism-Shadow/penguin-harness-plugins), run `pnpm new-entry <name>@<version>`, fill in `categories` (including `"rsi"`) and `owners` in `manifest.toml`, verify locally with `pnpm validate && pnpm check-npm`, and open a Pull Request (one entry per PR) linked to the Issue and your verification results.
6. **Maintainer Review & Merge**: Merge the PR once CI passes and it meets all [algorithm PR merge criteria](#algorithm-pr-merge-criteria).

## Algorithm PR Merge Criteria

- **Reproduce the original method**: Link to the paper or upstream implementation and identify the code or Skills for its key steps. Explain any differences. If the plugin changes a core mechanism, label it as a variant.
- **Runnable plugin.** After installing the plugin as documented (via npm, release channel, or `penguin plugin link`), run the algorithm in PenguinHarness using the provided `quickStart` example. Keep the algorithm independent of any hardcoded benchmark dataset.
- **Measured improvement.** Compare the plugin in this PR against a baseline on suitable real tasks. Use the same test tasks and grading rules and report at least one improvement, such as a higher score on the same budget or fewer tokens or a shorter runtime at a comparable score. State the comparison conditions and which phases the budget covers. If there is a training or evolution phase, report its overhead separately from the test phase.
- **Verifiable results.** List the test tasks, key settings, and reproduction commands. If you used a subset, explain what it covers and how you selected it. Provide structured run records for both the baseline and the plugin. You can link to an Evaluation PR or another accessible record.

## Implementation & Testing Guidelines

- **Decouple Algorithm from Data**: Keep the Plugin implementation focused purely on the RSI method itself without binding or hardcoding it to any specific Benchmark dataset.
- **Use `src/index.ts` + `ifaces.json` (Not `package.json#penguin`)**: Declare all card metadata and Skills/hooks/MCP/workbenches as static literals inside `@Component({ contributes: ... })` in `src/index.ts`, run `npm run build` (`penguin-gen-ifaces`) to generate `ifaces.json`, and include `"ifaces.json"` in `package.json#files`.
- **Provide a Clear `quickStart` Invocation Example**: Configure `quickStart` (`prompt`, optional `promptZh`, `skills`) on the `PluginLibraryModule.cards` entry so users can immediately invoke and test the algorithm from the Plugins page.
- **Recommended Verification Setup**: After implementing the Plugin, we recommend testing it with the **DeepSeek Flash** model (recording the explicit version suffix such as `deepseek-flash-1017`) on the **[GDPevo](https://arxiv.org/pdf/2608.03764) (`GDPevo-essential`)** dataset (training on each Task Group's `*-train` split, evaluating on its paired `*-test` split, and averaging across Task Groups) to verify whether the algorithm achieves a measurable improvement over the baseline.

## Format Examples

### 1. Issue Example

**Title**: `[Plugin] Add <plugin-id>: <RSI Algorithm Name>`

```markdown
### Plugin Overview
- **Plugin Package**: `@<scope>/<plugin-id>` (or `<plugin-id>`)
- **Paper / Method**: <Paper Title & URL>
- **Source Repository**: <Public GitHub repo URL>
- **Components**: `skills/` / `hooks/` / `mcpServers` / `workbenches/`

### Plan
- [ ] Implement `skills/<skill-id>/SKILL.md` (decoupled from specific datasets, dated `version`)
- [ ] Declare `PluginLibraryModule.{cards,skills,...}` in `src/index.ts` (including `quickStart` and `references`) and generate `ifaces.json` via `penguin-gen-ifaces`
- [ ] Test locally via `penguin plugin link` with `deepseek-flash-1017` on `GDPevo-essential` to verify performance lift
- [ ] Publish package to npm and submit index entry via `pnpm new-entry <name>@<version>`
```

### 2. Issue Claim Comment Example (Optional)

```markdown
I would like to claim this RSI algorithm plugin and plan to submit a PR by YYYY-MM-DD.
```

### 3. PR Example

**Title**: `feat(index): add <plugin-id>@<version>`

```markdown
Closes #<issue-number>

### Summary
- Added index entry `packages/.../<plugin-id>/<version>/manifest.toml` (+ `package-lock.json`) via `pnpm new-entry`
- Source repository: <Public GitHub repo URL> (implements <RSI Algorithm Name>, decoupled from specific datasets)
- Declared `PluginLibraryModule.cards` (`category: "rsi"`, `preinstall: false`, `quickStart`, `references`) and `PluginLibraryModule.skills` in `src/index.ts`, built into `ifaces.json`

### Verification on GDPevo-essential
- **Model**: `deepseek/deepseek-flash-1017`
- **Dataset**: `GDPevo-essential`
- **Test Lift**: Baseline `<base_score>` → Evolved `<evolved_score>`
- **Run Records**: <Link to Evaluation PR or structured run records>

### Checklist
- [x] Package layout, `src/index.ts`, and generated `ifaces.json` conform to RFC-0003 Plugin, with algorithm decoupled from data
- [x] Passed `pnpm validate && pnpm check-npm` in `penguin-harness-plugins`
- [x] Verified locally in PenguinHarness via `penguin plugin link` and the `quickStart` invocation example
- [x] Tested with `deepseek-flash-1017` on `GDPevo-essential` to verify self-evolution improvement
```
