# RFC-0003 Plugin

- Feature Name: `plugin`
- Start Date: 2026-10-29

[English](RFC-0003-plugin.md)

Plugin 是由一组 PenguinHarness 模块组成的标准 **npm 包**（详见官方文档[插件](https://penguin.ooo/zh/docs/plugins)与[插件文件格式](https://penguin.ooo/zh/docs/skills#%E6%8F%92%E4%BB%B6%E6%96%87%E4%BB%B6%E6%A0%BC%E5%BC%8F)）。同一份包格式覆盖所有类型的插件，区别仅在于安装后包的内容落在哪里：

- **内容库插件（Library plugin）**：向 `PluginLibraryModule` 贡献卡片、Skills、钩子包、MCP Server 或 Workbenches，安装后进入 Agent 的 Agent State。只携带这些内容的包不需要运行时代码入口。
- **服务端插件（Server plugin）**：通过默认导出 `{ modules, replaces }` 声明服务端模块，安装后进入 PenguinHarness 服务端的模块树（例如 Agent Sandbox 后端或系统应用）。
- **混合插件**：同一个包可以同时携带内容库贡献与服务端模块。

借助这一可插拔架构，PenguinHarness 可以同时适配任意数量的 RSI 算法与功能扩展。按「**是否值得推送给每一位用户、是否值得随 PenguinHarness 同步发布与长期维护**」这一核心界限，贡献可以落在四个层级之一（参见官方文档[插件从哪里来](https://penguin.ooo/zh/docs/plugins#%E6%8F%92%E4%BB%B6%E4%BB%8E%E5%93%AA%E9%87%8C%E6%9D%A5)）：

## 插件归属与贡献界限

| 层级 | 所在位置 | 适用界限 |
| --- | --- | --- |
| **核心模块库（Library modules）** | 主仓 `library/*` | 构成 PenguinHarness 运行时底座的基础共享模块（如 `agent`、`session`、`auth`、`workbench`、`trace` 等）。仅当某项能力属于所有部署都依赖的平台级通用机制时，才应贡献到 `library/`。 |
| **内置插件（Built-in plugins）** | 主仓 `plugins/*`（或由主仓锁定发布的外部内置插件，如 `rsi-workbench`、`default-rsi-toolkit`） | 遵循标准插件包格式，但随 PenguinHarness 一同打包、发布与预置（如 `browser-automation`、`goal`、`plan`、`sandbox-*`）。**判定界限**：只有足够通用、稳定、值得推送给每一位 PenguinHarness 用户并随主仓节奏同步维护的插件，才适合合入主仓 `plugins/`。 |
| **社区 / 第三方插件** | 独立公开仓库 + [PenguinHarness Plugins 索引仓库](https://github.com/Prism-Shadow/penguin-harness-plugins) | 绝大多数 RSI 算法插件、细分领域工具包与外部产品封装的默认路径。源码托管在各自公开仓库中，按自身节奏发布 npm 包或 GitHub Release 压缩包，再向索引仓库提交版本条目；服务端会在**插件**页将其与内置插件合并展示，供用户按需安装。 |
| **私有 / 未收录插件** | 本机目录或直接 npm 包 | 实验性或团队内部插件无需进入索引：本地用 `penguin plugin link <path>` 原位链接，或按 npm 包名直接安装即可。 |

下文规定各层级插件通用的包格式规范，以及社区插件向索引仓库提交的流程。

## 包目录结构

每个插件存放在独立的包目录中（独立公开仓库或公开仓库中的子包）：

```text
<plugin-id>/
├── package.json                 # 仅含 npm 字段、构建脚本与 devDependencies
├── tsconfig.json                # 覆盖 src/ 的 TypeScript 配置
├── src/
│   └── index.ts                 # @Component 贡献声明 + 默认导出 { modules }
├── ifaces.json                  # 由 `penguin-gen-ifaces` 生成；随 `files` 发布
├── icon.svg                     # 可选纯 SVG 图标（<= 64 KiB，禁止脚本与外链）
├── README.md                    # 可选说明文档，展示在插件详情页
├── LICENSE                      # 与 package.json 一致的开源许可证文件
├── skills/
│   └── <skill-id>/
│       └── SKILL.md             # 可选技能定义（frontmatter 含 name、description、version）
├── hooks/
│   └── stop.mjs                 # 可选钩子脚本（纯 Node ESM，仅用内置模块）
└── workbenches/
    └── <workbench-id>/
        └── package.json         # 可选工作台应用（自带 penguin.modules 与日期版本）
```

实际 RSI 插件示例：[opro-rsi-toolkit](https://github.com/Prism-Shadow/penguin-harness-rsi-platform/tree/main/plugins/opro-rsi-toolkit)（[package.json](https://github.com/Prism-Shadow/penguin-harness-rsi-platform/blob/main/plugins/opro-rsi-toolkit/package.json)、[src/index.ts](https://github.com/Prism-Shadow/penguin-harness-rsi-platform/blob/main/plugins/opro-rsi-toolkit/src/index.ts)）。

## `package.json` 规范

`package.json` **只保留 npm 自身字段**。早期插件使用的 `package.json#penguin` 扩展块已废弃，PenguinHarness 不再读取；仅包含旧 `penguin` 块而缺少 `ifaces.json` 的包会被服务端跳过。

```json
{
  "name": "@penguinharness/<plugin-id>",
  "version": "0.1.0",
  "type": "module",
  "description": "English description of the RSI plugin.",
  "keywords": ["penguin-plugin", "penguinharness", "skills"],
  "license": "Apache-2.0",
  "author": {
    "name": "Your Name",
    "url": "https://github.com/<your-handle>"
  },
  "repository": {
    "type": "git",
    "url": "git+https://github.com/<owner>/<repo>.git"
  },
  "files": ["icon.svg", "skills", "hooks", "workbenches", "ifaces.json", "LICENSE"],
  "publishConfig": {
    "access": "public"
  },
  "scripts": {
    "build": "penguin-gen-ifaces --project tsconfig.json --out ifaces.json"
  },
  "devDependencies": {
    "@prismshadow/penguin-core": "^0.2.19",
    "typescript": "^5.6.0"
  }
}
```

| 字段 | 要求与说明 |
| --- | --- |
| `name` | 必填。合法的 npm 包名（`<plugin-id>` 或 `@<scope>/<plugin-id>`）；去掉 scope 后的名称即插件名，须匹配 `^[A-Za-z0-9_-]+$`。 |
| `version` | 必填。标准 SemVer `x.y.z` 包发行版本号（例如 `"0.1.0"`）。 |
| `type` | 提交到插件索引或包含 ESM 服务端模块的包须设为 `"module"`。 |
| `description` | 英文包描述，展示于插件详情页并在缺少简述时作为卡片回退文案。 |
| `keywords` | 选填；建议包含 `"penguin-plugin"` 便于在 npm 检索。 |
| `license` | 允许的开源 SPDX 标识（如 `"Apache-2.0"`、`"MIT"`），须与包内 `LICENSE` 文件一致。 |
| `author`、`homepage`、`repository` | 选填 npm 元数据，展示在插件详情页；提交至插件索引时须提供公开的 `repository`。 |
| `files` | 须包含 `"ifaces.json"`、`"LICENSE"` 以及插件实际携带的目录（如 `"icon.svg"`、`"skills"`、`"hooks"`、`"workbenches"`，服务端插件另含构建产物 `"dist"`）。 |
| `scripts.build` | 执行 `penguin-gen-ifaces --project tsconfig.json --out ifaces.json`（由 `@prismshadow/penguin-core` 提供）。 |

## 入口声明（`src/index.ts`）与 `ifaces.json`

插件携带的所有内容都在 `src/index.ts` 中通过 `@prismshadow/penguin-core/plugin` 导出的 `@Component` 与 `Plugin` 类型声明：

- 只携带内容库资源的插件只需声明一个空类 `@Component({ contributes: { ... } })` 并默认导出 `{ modules: [MyPlugin] } satisfies Plugin`，无需打包运行时代码入口。
- `contributes` 中的所有值必须直接写为**静态字面量**（不得引用外部常量、展开运算符或计算表达式），因为 `penguin-gen-ifaces` 在不运行包的情况下直接解析 TypeScript AST。每次修改 `src/index.ts` 后须重新运行 `npm run build` 更新 `ifaces.json`。
- 包的类型完全由 `ifaces.json` 决定，而非目录存在与否：向 `PluginLibraryModule` 贡献了 Skill、钩子、MCP Server 或 Workbench 的包属于内容库插件（仅有卡片不算）；具有代码入口且表中列出了服务端模块的包属于服务端插件。

### RSI 插件声明示例（`src/index.ts`）

```ts
import { Component } from "@prismshadow/penguin-core/plugin";
import type { Plugin } from "@prismshadow/penguin-core/plugin";

@Component({
  contributes: {
    "PluginLibraryModule.cards": [
      {
        id: "<plugin-id>.card",
        title: "Example RSI Toolkit",
        titleZh: "示例自进化工具包",
        descriptionZh: "示例 RSI 工具包：按论文方法执行迭代优化，算法与具体数据集解耦。",
        shortDescription: "Optimize agent prompts or skills from measured scores.",
        shortDescriptionZh: "依据评测分数迭代优化智能体提示词或技能。",
        category: "rsi",
        preinstall: false,
        icon: "icon.svg",
        quickStart: {
          prompt: "Use the `<plugin-id>` Skill to run a self-improvement loop on the target Benchmark.",
          promptZh: "使用 `<plugin-id>` 技能在目标 Benchmark 上运行一轮自进化优化。",
          skills: ["<plugin-id>"],
        },
        references: [
          "https://arxiv.org/abs/...",
          "https://github.com/...",
        ],
      },
    ],
    "PluginLibraryModule.skills": [
      {
        id: "<plugin-id>.skill.<plugin-id>",
        name: "<plugin-id>",
        path: "skills/<plugin-id>",
      },
    ],
  },
})
export class ExampleRsiToolkitPlugin {}

export default { modules: [ExampleRsiToolkitPlugin] } satisfies Plugin;
```

### `PluginLibraryModule` 贡献槽

每条贡献的 `id` 均须以插件名为前缀（例如 `<plugin-id>.card`、`<plugin-id>.skill.<skill-id>`、`<plugin-id>.hooks`）：

| 贡献槽 | 条目结构 | 说明 |
| --- | --- | --- |
| `PluginLibraryModule.cards` | 卡片对象（至多 1 条） | 插件在 PenguinHarness **插件**页的展示信息与快速开始配置（字段见下表）。 |
| `PluginLibraryModule.skills` | `{ id, name, path }` | 单个 Skill 目录（如 `path: "skills/<skill-id>"`、`name: "<skill-id>"`）；未被声明的目录不会安装。 |
| `PluginLibraryModule.hooks` | `{ id, version, path, stop?, pre_tool_use?, user_prompt? }`（至多 1 条） | 钩子包：日期版本 `YYYY.MM.DD.N`、脚本目录 `path`，以及各钩子点的命令列表 `[{ command, timeout, trigger? }]`。 |
| `PluginLibraryModule.mcpServers` | `{ id, name, config, setup? }` | 安装插件时写入 Agent `tools.mcpServers` 的 MCP Server 配置。 |
| `PluginLibraryModule.workbenches` | `{ id, name, path }` | 单个工作台应用目录（如 `path: "workbenches/<id>"`）。 |

### 卡片字段（`PluginLibraryModule.cards`）

所有卡片字段均采用 camelCase 且为可选（RSI 算法插件应完整填写 `title`、`shortDescription`、`category: "rsi"`、`preinstall: false`、`quickStart` 与 `references`）：

| 字段 | 说明 |
| --- | --- |
| `title` / `titleZh` | 英文 / 中文显示名称（缺省时显示插件名）。 |
| `descriptionZh` | 插件详情页展示的中文完整描述（英文描述取自 `package.json#description`）。 |
| `shortDescription` / `shortDescriptionZh` | 插件卡片上展示的英文 / 中文单行简介。 |
| `category` | 插件分类：RSI 算法插件固定填写 `"rsi"`。内置分类包括 `rsi`、`office-productivity`、`software-development`、`ai-app-development`、`utilities`、`entertainment` 与 `sandbox`；缺失或未知分类归入「其他」。 |
| `icon` | 包内纯 SVG 图标的相对路径（默认查找根目录 `icon.svg`，上限 64 KiB，禁止脚本、事件处理器、链接与外部引用）。 |
| `preinstall` | 社区插件设为 `false`，仅手动从插件库安装，不预装到 `default_agent`。 |
| `defaultInstall` | `true` 表示新建 Agent 时默认勾选安装（管理员从外部安装的第三方插件会忽略此字段）。 |
| `composerMode` | `true` 表示将包内 `"trigger": "host"` 的 `user_prompt` 钩子以开关形式呈现在输入框 **+** 菜单中。 |
| `quickStart` | 点击「快速开始」时预填到新对话草稿的运行示例（不会自动发送）：`{ prompt, promptZh?, skills?, goal? }`。RSI 插件应提供清晰可直接运行的调用提示词并预选主 Skill。 |
| `references` | 原始参考链接数组（论文地址、上游开源仓库或项目主页），会展示在官网的插件页面中。 |

### Skills、Hooks、MCP Servers 与 Workbenches

- **Skills（`skills/<skill-id>/SKILL.md`）**：目录名须匹配 `^[A-Za-z0-9_-]+$` 并作为权威 Skill 名称。`SKILL.md` 顶部 frontmatter 包含 `name`、`description`（注入系统提示词的英文单行描述）与 `version`（`YYYY.MM.DD.N`）。Skill 目录中仅文本文件会被安装。
- **Hooks（`hooks/*.mjs`）**：仅使用 Node.js 内置模块的纯 ESM 脚本（从 stdin 读入 JSON、向 stdout 输出 JSON）。在 `stop`、`pre_tool_use` 或 `user_prompt` 中声明命令，脚本路径不得越出 `path`，超时单位为秒。`user_prompt` 支持 `trigger: "prompt"`（默认，每次用户发送消息时运行）或 `"host"`（仅在宿主按名启动流程如 `composerMode` 或目标模式时运行）。
- **MCP Servers（`PluginLibraryModule.mcpServers`）**：`config` 与 `system_config.yaml` 的 `tools.mcpServers` 格式一致。切勿硬编码密钥——请用 `${KEY}` 引用 Agent 密钥库，并通过 `setup: [{ key, label, labelZh?, help? }]` 声明需要用户配置的键；随包分发的 stdio 命令以 `${PLUGIN_ROOT}` 定位包目录。
- **Workbenches（`workbenches/<workbench-id>/`）**：工作台目录自带的 `package.json` 声明 `penguin.modules` 与日期版本 `penguin.version`（`YYYY.MM.DD.N`）；不得打包 `state.json`、点文件或 `node_modules`。工作台页面同时支持纯 HTML/JS（`/workbench-ui.css`）与 TSX（`@prismshadow/penguin-ui`）。
- **服务端模块（可选）**：若插件同时扩展服务端，只能通过 `@prismshadow/penguin-server/plugin` 访问宿主接口（`AppData`、`AgentTasks`、`Access`、`AgentSkills`、`ProjectModels`、`ProjectMachines`、`WorkspaceFiles`），经 `WebModule.pages` 贡献系统应用页面（使用 `penguin:location` 与 `penguin:navigate` 消息协议），并在 `README.md` 中说明最低平台版本要求。完整契约见[插件 — 服务端模块能拿到什么](https://penguin.ooo/zh/docs/plugins#%E6%9C%8D%E5%8A%A1%E7%AB%AF%E6%A8%A1%E5%9D%97%E8%83%BD%E6%8B%BF%E5%88%B0%E4%BB%80%E4%B9%88)。

## 命名与版本规范

- **插件名**：去掉 npm scope 后的包名须匹配 `^[A-Za-z0-9_-]+$`。
- **RSI 工具包**：自进化算法插件名称以 `-rsi-toolkit` 结尾（如 `opro-rsi-toolkit`、`ape-rsi-toolkit`）；单 Skill 工具包的主 Skill 与插件同名。
- **第三方产品封装**：围绕外部产品打造的插件使用 `use-` 前缀（如 `use-firecrawl`）。
- **包版本号**：`package.json#version` 采用标准 SemVer（`x.y.z`）。
- **Skill 与钩子版本号**：每个 `SKILL.md` frontmatter 的 `version` 以及 `PluginLibraryModule.hooks` 条目的 `version` 采用日期版本 `YYYY.MM.DD.N`（日期加当日序号）。每当修改 Skill 或钩子脚本时递增对应日期版本，以便 PenguinHarness 识别 Agent 本地可编辑副本的更新。

## 本地测试与发布到插件索引

### 1. 本地构建与测试

1. 运行 `npm run build`，通过 `penguin-gen-ifaces` 生成或更新 `ifaces.json`（缺失或过期的 `ifaces.json` 会被服务端装载器拒绝）。
2. 使用 `penguin plugin link <path>` 将本机目录原位链接到服务端插件前缀（可配合独立 `PENGUIN_HOME` 隔离测试），或在 Project 的 `[plugins]` 表中声明该包。
3. 验证插件卡片、`quickStart` 快速开始示例、Skills 与钩子均能正常装载，并在不硬编码数据集的前提下端到端跑通 RSI 算法流程。

### 2. 发布并提交到插件索引

向 [PenguinHarness Plugins](https://github.com/Prism-Shadow/penguin-harness-plugins) 提交收录条目须遵循该仓库的权威指南 [CONTRIBUTING.md](https://github.com/Prism-Shadow/penguin-harness-plugins/blob/main/CONTRIBUTING.md)（当本 RFC 与 `CONTRIBUTING.md` 在提交流程细节上存在差异时，以 `CONTRIBUTING.md` 为准）：

1. 确认插件具有公开源码仓库、允许的开源 `LICENSE`、`"type": "module"`，且 `files` 中包含最新构建的 `ifaces.json`。
2. 将包发布到 npm（或将 `npm pack` 生成的压缩包附加到 GitHub Release）。
3. 在 `Prism-Shadow/penguin-harness-plugins` 克隆仓库中执行 `pnpm new-entry <name>@<version>`，自动生成 `packages/[<@scope>/]<bucket>/<name>/<version>/manifest.toml` 与 `package-lock.json`（内置 SHA-512 `integrity` 校验值）。
4. 在 `manifest.toml` 中补全 `categories`（含 `"rsi"`）与 `owners`（你的 GitHub 用户名）；如同时提供 GitHub Release 或镜像压缩包，可追加 `[[channels]]` 并确保压缩包哈希与 `integrity` 一致。
5. 本地运行 `pnpm validate && pnpm check-npm` 校验通过后，提交 Pull Request（**一条 PR 仅包含一个条目**；也可在 PenguinHarness 会话中直接使用 `penguin-plugin` 技能引导完成）。

## 不变量

- **算法与数据解耦**：RSI 算法插件只包含通用的**方法（Method）**本身（如提示词与技能演化、反思循环、经验归纳或轨迹优化等），**不得与具体的 Benchmark 数据集或特定任务硬编码绑定**。遵循本规范的任意 RSI 插件都应能直接应用于任意符合 [RFC-0001 Benchmark](RFC-0001-benchmark.zh.md) 的数据集。
- **基于 `ifaces.json` 的静态声明**：任何环节都不靠执行插件包来发现其能力。`package.json` 只承载 npm 自身字段（旧版 `package.json#penguin` 块已废弃且不再读取）；所有贡献都以静态字面量写在 `src/index.ts` 中，并在构建时经 `penguin-gen-ifaces` 生成 `ifaces.json`，服务端与插件索引 CI 均静态读取该文件。
- **索引与源码分离**：[PenguinHarness Plugins](https://github.com/Prism-Shadow/penguin-harness-plugins) 是社区**插件索引仓**（按版本存放不可变的 `manifest.toml` 与 `package-lock.json`，并以 SHA-512 `integrity` 锁定字节内容），而非插件源码单仓。社区与第三方插件的源码存放在各自公开仓库，从 npm 或条目指明的 Release 压缩包渠道安装；只有核心模块库（`library/*`）与值得随主仓同步发布给所有用户的内置插件（`plugins/*` 或主仓显式锁定的外部内置插件）才随 PenguinHarness 主仓一起分发。

## 变更记录

### v2.0.0

- 对齐新版 PenguinHarness 插件架构（[penguin.ooo/zh/docs/plugins](https://penguin.ooo/zh/docs/plugins) 与 [skills#插件文件格式](https://penguin.ooo/zh/docs/skills#%E6%8F%92%E4%BB%B6%E6%96%87%E4%BB%B6%E6%A0%BC%E5%BC%8F)）：
  - 废弃旧版 `package.json#penguin` 元数据块，改为纯 npm 字段 `package.json` 搭配 `src/index.ts` 中的静态 `@Component` 声明，并由 `penguin-gen-ifaces` 生成 `ifaces.json`。
  - 补充说明 `PluginLibraryModule` 全部五个贡献槽（`cards`、`skills`、`hooks`、`mcpServers`、`workbenches`）、camelCase 卡片字段（`quickStart`、`references`、`titleZh` 等）、Skill/钩子 `YYYY.MM.DD.N` 日期版本以及可选服务端模块接口。
  - 更新分发与提交流程，明确 `Prism-Shadow/penguin-harness-plugins` 为插件索引仓库（`pnpm new-entry`、`manifest.toml`、SHA-512 `integrity`、`[[channels]]`），并将示例链接更新为 `penguin-harness-rsi-platform` 中的 `opro-rsi-toolkit`。
- 新增「不变量」章节并移除手工维护的 PR 页头条目。

### v1.0.0

- 初始 RFC-0003 Plugin 规范，定义 npm 包结构、算法与数据解耦原则、旧版 `package.json#penguin` 字段（`quick_start`、`references`）及目录约定。
