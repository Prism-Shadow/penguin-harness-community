# 提交 Algorithm

[English](algorithm.md)

- 目标索引仓库：[PenguinHarness Plugins](https://github.com/Prism-Shadow/penguin-harness-plugins)（[CONTRIBUTING.md](https://github.com/Prism-Shadow/penguin-harness-plugins/blob/main/CONTRIBUTING.md)）
- 标准格式：[RFC-0003 Plugin](../rfcs/RFC-0003-plugin.zh.md)

## 提交流程

1. **学习 RFC 文件结构**：先阅读 [RFC-0003 Plugin](../rfcs/RFC-0003-plugin.zh.md)，了解新版 PenguinHarness 插件包目录结构（`package.json`、`tsconfig.json`、`src/index.ts`、构建生成的 `ifaces.json`、`skills/`、`hooks/`、`workbenches/`、`icon.svg`）、算法与数据解耦不变量，以及 `src/index.ts` 中 `@Component` 的贡献声明规范（含 `PluginLibraryModule.cards` 的 camelCase `quickStart` 与 `references`，以及 `skills` / `hooks` / `mcpServers` / `workbenches`）。
2. **提出 Issue**：在 [PenguinHarness Plugins Issues](https://github.com/Prism-Shadow/penguin-harness-plugins/issues)（或社区[任务板](/zh/quests/)）中搜索或新建 Issue，说明计划实现或复现的 RSI 算法、论文来源、公开源码仓库与插件组件构成。
3. **Issue 评论区占坑（可选）**：在 Issue 评论区留言认领（占坑是可选步骤，主要用于防止多人同时开发同一个 RSI 算法插件撞车）。
4. **开发、本地验证并发布插件包**：
   - 在独立的公开仓库中按 [RFC-0003 Plugin](../rfcs/RFC-0003-plugin.zh.md) 实现插件（`package.json` 仅保留 npm 字段，在 `src/index.ts` 中声明贡献并通过 `penguin-gen-ifaces` 生成 `ifaces.json`）。
   - 使用 `penguin plugin link <path>`（或 Project 的 `[plugins]` 表）在本地 PenguinHarness 中安装验证，并在真实 Benchmark 上完成效果实测。
   - 将构建好的插件包发布到 npm（或将 `npm pack` 压缩包发布到 GitHub Release）。
5. **提交插件索引条目 PR**：在 [PenguinHarness Plugins](https://github.com/Prism-Shadow/penguin-harness-plugins) 克隆仓库中运行 `pnpm new-entry <name>@<version>`，在生成的 `manifest.toml` 中补全 `categories`（含 `"rsi"`）与 `owners`，本地运行 `pnpm validate && pnpm check-npm` 通过后提交 Pull Request（一条 PR 仅包含一个条目）并关联 Issue 与评测记录。
6. **Maintainer 审核合并**：CI 通过并满足全部[算法 PR 合入标准](#算法-pr-合入标准)后合入。

## 算法 PR 合入标准

- **复现原方法**：附上论文或上游实现链接，指明原方法关键步骤对应的代码或 Skill。如有调整需说明具体差异；若改动了核心机制，应注明为原方法的变体。
- **插件可运行**。按文档方式（npm、Release 渠道或 `penguin plugin link`）安装后，能在 PenguinHarness 中用提供的 `quickStart` 示例运行算法。算法实现不得硬编码特定 Benchmark 数据集。
- **实测有提升**。在适合该方法的真实任务上，用相同的测试题目和评分规则比较本 PR 的插件与基线，报告至少一项实测提升。提升可以是相同预算下得分更高，也可以是得分相当时 Token 消耗更少或用时更短。说明比较条件和预算包含哪些阶段。如有训练或进化阶段，分别报告该阶段与测试阶段的开销。
- **结果可复核**。列出测试任务、关键配置和复现命令。使用子集时说明选取范围和依据。附上基线与插件的结构化运行记录，可链接到评测 PR 或其他可查阅的记录。

## 实现与测试指导

- **算法与数据解耦**：Plugin 的实现应只包含通用的 RSI 算法方法部分，不要与具体的 Benchmark 数据集绑定，以便插件能够直接迁移到不同 Benchmark 上运行。
- **使用 `src/index.ts` + `ifaces.json`（勿再写 `package.json#penguin`）**：将卡片信息与 Skills / Hooks / MCP / Workbenches 均作为静态字面量声明在 `src/index.ts` 的 `@Component({ contributes: ... })` 中，运行 `npm run build`（`penguin-gen-ifaces`）生成 `ifaces.json`，并在 `package.json#files` 中包含 `"ifaces.json"`。
- **完善 `quickStart` 快速调用案例**：在 `PluginLibraryModule.cards` 的 `quickStart` 中提供清晰、可直接运行的算法快速调用示例提示词（`prompt` / `promptZh`）与默认挂载的 `skills`。
- **推荐效果验证配置**：完成插件实现后，推荐使用 **DeepSeek Flash** 模型（注明具体版本号，如 `deepseek-flash-1017`）在 **[GDPevo](https://arxiv.org/pdf/2608.03764)（`GDPevo-essential`）** 数据集上进行测试（在各任务组的 `*-train` 上运行自进化，在对应的 `*-test` 上评估并取平均），验证该算法相比基线是否带来稳定的得分提升。

## 格式示例

### 1. Issue 示例

**标题**：`[Plugin] Add <plugin-id>: <RSI 算法名称>`

```markdown
### 算法插件简介
- **插件包名**: `@<scope>/<plugin-id>`（或 `<plugin-id>`）
- **对应论文 / 方法**: <论文标题与链接>
- **公开源码仓库**: <GitHub 公开仓库地址>
- **包含组件**: `skills/` / `hooks/` / `mcpServers` / `workbenches/`

### 开发计划
- [ ] 实现 `skills/<skill-id>/SKILL.md`（与具体数据集解耦，带日期 `version`）
- [ ] 在 `src/index.ts` 中声明 `PluginLibraryModule.{cards,skills,...}`（含 `quickStart` 与 `references`），并运行 `penguin-gen-ifaces` 生成 `ifaces.json`
- [ ] 本地通过 `penguin plugin link` 装载，并使用 `deepseek-flash-1017` 在 `GDPevo-essential` 上测试自进化是否有提升
- [ ] 发布 npm 包并在 `penguin-harness-plugins` 运行 `pnpm new-entry <name>@<version>` 提交索引条目
```

### 2. Issue 评论占坑示例（可选）

```markdown
我来认领该 RSI 算法插件的开发与复现，预计在 YYYY-MM-DD 前提交 PR。
```

### 3. PR 示例

**标题**：`feat(index): add <plugin-id>@<version>`

```markdown
Closes #<issue-number>

### 变更内容
- 通过 `pnpm new-entry` 新增索引条目 `packages/.../<plugin-id>/<version>/manifest.toml`（及 `package-lock.json`）
- 公开源码仓库：<GitHub 公开仓库地址>（实现 <RSI 算法名称>，算法与具体数据解耦）
- 在 `src/index.ts` 中声明 `PluginLibraryModule.cards`（`category: "rsi"`、`preinstall: false`、`quickStart`、`references`）与 `PluginLibraryModule.skills`，并构建生成 `ifaces.json`

### 效果验证
- **测试模型**: `deepseek/deepseek-flash-1017`
- **测试数据集**: `GDPevo-essential`
- **测试集提升**: 基线 `<base_score>` → 自进化后 `<evolved_score>`
- **运行记录**: <评测 PR 或结构化运行记录链接>

### 自查清单
- [x] 插件包结构、`src/index.ts` 与生成的 `ifaces.json` 符合 RFC-0003 Plugin 规范，且算法实现与数据解耦
- [x] 已在 `penguin-harness-plugins` 通过 `pnpm validate && pnpm check-npm` 校验
- [x] 已在本地 PenguinHarness 中通过 `penguin plugin link` 安装并用 `quickStart` 示例验证
- [x] 已使用 `deepseek-flash-1017` 在 `GDPevo-essential` 上测试并验证自进化效果
```
