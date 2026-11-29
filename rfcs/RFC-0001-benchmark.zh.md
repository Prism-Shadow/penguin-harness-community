# RFC-0001 Benchmark

- Feature Name: `benchmark`
- Start Date: 2026-10-29

[English](RFC-0001-benchmark.md)

Benchmark 是用来评估 Agent 的一组数据，不包含评估结果。Benchmark 包含多道题目，每道题目通常都包含题干（`statement`）和评分标准（`rubric`）。

我们构建了 [PenguinHarness Benchmark](https://github.com/Prism-Shadow/penguin-harness-benchmark) 开源仓库来整理所有的 Agent Benchmark。本标准定义的 Benchmark 格式旨在统一不同 Benchmark 的结构，从而让 Benchmark 的运行更加简易。我们采用 **Agent-driven** 的 Benchmark 组织形式，目的是让 Agent 可以自主运行 Benchmark、自动计算分数，并借助 [Harbor](https://github.com/harbor-framework/harbor) 等沙箱评估框架来防止评测作弊（Eval Hacking）。

## 目录结构

`penguin-harness-benchmark` 主仓库作为轻量索引仓，仅存放每个 Benchmark 的 `packages/<benchmark-id>` 元信息与描述文件；体积较大的原始任务数据则按 Benchmark 拆分到独立的外部 GitHub 仓库中。主仓库的文件组织格式如下：

```text
penguin-harness-benchmark/
└── packages/
    └── <benchmark-id>/
        ├── <task-id>/
        │   ├── statement/
        │   │   └── README.md
        │   ├── rubric/
        │   │   └── README.md
        │   └── task_config.toml
        └── benchmark_config.toml
```

- `packages/`：承载 Benchmark 的元信息和描述文件，轻量且便于在不同环境间快速迁移。如果任务体量较小，可以直接放在 `statement/`（题干）和 `rubric/`（评分标准）中；对于体量较大的任务，则将原始数据放到独立的外部数据仓库中。
- **外部数据仓库**：按需使用，存放 Harbor 格式的任务、Docker 环境或大型数据集等体积较大的原始数据文件。外部数据仓库以完整的 Benchmark 为单位进行维护，仓库以该 Benchmark 的完整名称命名并统一存放其全量数据，既可以由贡献者自行创建，也可以联系社区委员会创建。当同一个 Benchmark 衍生出全量集与子集等多个版本时，主仓库 `packages/` 下会对应多个并列的 `<benchmark-id>` 文件夹，它们的原始数据共用同一个外部数据仓库，具体使用其中的哪些数据以及如何获取和运行，直接在 `packages/<benchmark-id>/` 各题的 `statement/README.md` 中通过固定 Commit 的外部数据仓库链接来说明。

示例：[penguinharness-benchmark-sec-a](https://github.com/Prism-Shadow/penguin-harness-benchmark/tree/main/packages/penguinharness-benchmark-sec-a)

## 添加 Benchmark

要向仓库中添加一个新的 Benchmark，请按以下步骤组织文件：

1. 创建 `packages/<benchmark-id>` 文件夹，里面每道题使用 `<task-id>` 文件夹（例如 `CASE-001-<name>`）进行存放：
   - 与题目有关的部分放到 `statement/` 文件夹中（对被测 Agent 公开，描述任务目标、可用材料与交付要求）。
   - 与评测有关的部分放到 `rubric/` 文件夹中（仅对评测 Agent 可见，定义评分标准、分值与参考答案）。
   - `README.md` 是每个文件夹的入口文件（Agent 必读文件）。
2. 在 `packages/<benchmark-id>/` 下创建 `benchmark_config.toml` 配置文件：

```toml
id = "<benchmark-id>"                   # 必填。Benchmark 唯一标识，必须与文件夹名称一致
title = "Benchmark Title"               # 必填。Benchmark 的英文显示名称
title_zh = "Benchmark 标题"             # 选填。Benchmark 的中文显示名称
description = "..."                     # 必填。Benchmark 的英文简介
description_zh = "..."                  # 选填。Benchmark 的中文简介
version = "0.1.0"                       # 必填。版本号，采用标准的 x.y.z 格式
last_update = "2026-10-29T12:00:00Z"    # 必填。最后更新时间，精确到秒（ISO 8601）
status = "draft"                        # 必填。状态：提交时为 draft，审核通过后为 published
data_url = "https://github.com/Prism-Shadow/gdpevo-essential"  # 选填。外部数据仓库链接
references = [                          # 选填。原始引用链接列表（如数据来源、原论文或原仓库链接）
  "https://arxiv.org/abs/...",
  "https://github.com/..."
]

[author]                                # 必填。作者与维护者信息
name = "Author Name"                    # 必填。作者姓名或团队名称
email = "author@example.com"            # 选填。联系邮箱
homepage = "https://github.com/..."     # 选填。作者主页链接（默认可填 GitHub 主页）
```

### `benchmark_config.toml` 字段说明

必填字段：

- `id` — Benchmark 的唯一标识符，必须与所在的 `<benchmark-id>` 文件夹名称完全一致，仅允许包含字母、数字和连字符 `-`（不允许下划线）。
- `title` — Benchmark 的英文显示名称。
- `description` — Benchmark 的英文描述，简要说明评测目标、数据来源与评分方式。
- `version` — 版本号，采用标准的 `x.y.z` 语义化版本格式（例如 `"0.1.0"`）。
- `last_update` — 最后更新时间，精确到秒（ISO 8601 格式，例如 `"2026-10-29T12:00:00Z"`）。
- `status` — 当前状态，提交时默认为 `"draft"`，通过审核后为 `"published"`。
- `[author]` — 作者信息表，包含：
  - `name` — 作者姓名或团队名称。

选填字段：

- `title_zh` — Benchmark 的中文显示名称。
- `description_zh` — Benchmark 的中文描述。
- `data_url` — 存放该 Benchmark 原始数据的外部仓库链接。
- `references` — 原始引用链接列表（字符串数组），用于存放该 Benchmark 的数据来源、原始论文链接或上游开源仓库地址等。
- `author.email` — 作者联系邮箱。
- `author.homepage` — 作者主页链接（默认可填写 GitHub 主页链接）。

3. 在 `packages/<benchmark-id>/<task-id>/` 下创建 `task_config.toml` 配置文件：

```toml
id = "<task-id>"                        # 必填。题目唯一标识，必须与文件夹名称一致
title = "Task Title"                    # 必填。题目的英文显示名称
title_zh = "题目标题"                    # 选填。题目的中文显示名称
description = "..."                     # 必填。题目的英文简介
description_zh = "..."                  # 选填。题目的中文简介

[budget]                                # 选填。单题评测资源预算与运行限制（不填代表不限制）
timeout = 900                           # 选填。单次运行超时时间（单位：秒，不填代表不限制）
cpus = 4                                # 选填。CPU 核数限制（单位：核，不填代表不限制）
ram = 8                                 # 选填。内存大小限制（单位：GB，不填代表不限制）
disk = 20                               # 选填。磁盘空间限制（单位：GB，不填代表不限制）
gpus = 0                                # 选填。GPU 数量限制（单位：卡，0 表示不使用 GPU，不填代表不限制）
```

### `task_config.toml` 字段说明

必填字段：

- `id` — 题目的唯一标识符，必须与所在的 `<task-id>` 文件夹名称完全一致。
- `title` — 题目的英文显示名称。
- `description` — 题目的英文描述，简要说明单题评测目标与任务概要。

选填字段：

- `title_zh` — 题目的中文显示名称。
- `description_zh` — 题目的中文描述。
- `[budget]` — 单题评测预算与运行资源配置表（整个 `[budget]` 表及其中每一项均为选填，不填即代表对该项不设限制）：
  - `timeout` — 单次运行超时时间，单位为秒（例如 `900` 表示 15 分钟；不填代表不限制）。
  - `cpus` — 分配的 CPU 核数（例如 `4`；不填代表不限制）。
  - `ram` — 分配的内存大小，单位为 GB（例如 `8`；不填代表不限制）。
  - `disk` — 分配的磁盘空间，单位为 GB（例如 `20`；不填代表不限制）。
  - `gpus` — 分配的 GPU 数量（`0` 表示不使用 GPU，正整数表示卡数；不填代表不限制）。

4. 如果题目包含体积较大的原始数据或沙箱环境文件，请为该 Benchmark 准备一个独立的外部数据仓库，并在仓库中提供 `README.md` 说明文件。外部数据仓库既可以由贡献者自行创建，也可以联系社区委员会创建。同一个 Benchmark 的全量集与子集统一维护在同一个以该 Benchmark 完整名称命名的外部数据仓库中，仓库内部的数据组织形式不限。仓库地址可填在 `benchmark_config.toml` 的 `data_url` 中，论文等参考来源可填在 `references` 中。

   具体某个 `<benchmark-id>` 使用哪些外部数据、任务环境与评分文件，在 `statement/README.md` 或 `rubric/README.md` 中通过固定 Commit 链接与运行说明来指定。若涉及另行下载的数据集，请注明其上游版本。

   [共享 Harbor 运行说明](https://github.com/Prism-Shadow/penguin-harness-benchmark/blob/main/README.md#running-a-task-for-agents)和 [PenguinHarness 适配器](https://github.com/Prism-Shadow/penguin-harness-benchmark/tree/main/agents)直接链接到 Benchmark 仓库的 `main` 分支。实验开始时需要记录适配器的实际 commit。

## 训练数据与 GDPevo 评估方法

训练数据同样可以组织成标准的 Benchmark 形式：在 `packages/<benchmark-id>/` 下按每道题一个 `<task-id>` 文件夹进行存放，并与测试数据集相对应（例如 [GDPevo](https://arxiv.org/pdf/2608.03764) 的训练数据 [penguinharness-benchmark-gdpevo-essential-court-clerk-operations-train](https://github.com/Prism-Shadow/penguin-harness-benchmark/tree/main/packages/penguinharness-benchmark-gdpevo-essential-court-clerk-operations-train) 与测试数据 [penguinharness-benchmark-gdpevo-essential-court-clerk-operations-test](https://github.com/Prism-Shadow/penguin-harness-benchmark/tree/main/packages/penguinharness-benchmark-gdpevo-essential-court-clerk-operations-test)）。

在 [GDPevo](https://arxiv.org/pdf/2608.03764) 的自进化评估协议中，数据按不同业务场景划分为多个独立的**子基准 / 任务组（Sub-benchmark / Task Group）**（例如 `GDPevo-essential` 包含 `court-clerk-operations`、`coverage-review`、`engineering-portfolio-analytics`、`financial-control`、`portfolio-management`、`service-ticket-resolution` 六个子基准）：
1. **按子基准独立训练与评估**：Agent 在每个子基准的训练集（`*-train`）上独立进行自进化训练，随后冻结状态并在该子基准对应的测试集（`*-test`）上评估。在提交 Evaluation 时，**每个独立训练与评估的子基准必须拆分为单独的 `<experiment-id>` 文件夹**（参见 [penguin-harness-benchmark#18](https://github.com/Prism-Shadow/penguin-harness-benchmark/pull/18) 及 [RFC-0002 Evaluation](RFC-0002-evaluation.zh.md)）。
2. **在 Leaderboard 层聚合取平均**：所有子基准测试集结果的算术平均值与标准差通过 [RFC-0005 Leaderboard](RFC-0005-leaderboard.zh.md) 中的表达式统一聚合计算。

## 不变量

- **题目固定，Agent 与模型可变**：Benchmark 冻结题目内容、任务环境与评分标准，引用上游基准或外部数据仓库时必须注明固定 Commit 或版本。Benchmark 本身不绑定特定的被测 Agent、适配器或模型，这些配置在评测时可变并在 Evaluation 中记录（见 [RFC-0002 Evaluation](RFC-0002-evaluation.zh.md)）。

## 变更记录

### v1.3.2

- 新增「不变量」章节，明确 Benchmark 题目与上游引用固定不变，而使用该 Benchmark 的 Agent 与模型可变并在评测时记录。

### v1.3.1

- 明确外部任务文件使用固定 Commit 链接的范围，要求注明另行下载数据集的上游版本，并约定共享 Harbor 运行说明与 PenguinHarness 适配器链接至 `main` 且在实验开始时记录适配器的实际 commit。

### v1.3.0

- 在 `benchmark_config.toml` 中新增可选的 `data_url` 字段，用于指向外部托管的基准数据。

### v1.2.0

- 规范了将大型基准原始数据存放于独立外部仓库的做法。

### v1.1.0

- 新增 `references` 字段，并明确多数据集 / 子基准（如 GDPevo 任务组）的拆分规则。

### v1.0.0

- 初始 Benchmark 规范，定义 Agent-driven 目录结构、`benchmark_config.toml`、`task_config.toml` 与评分标准格式。
