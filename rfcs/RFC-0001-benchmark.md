# RFC-0001 Benchmark

- Feature Name: `benchmark`
- Start Date: 2026-10-29

[中文版](RFC-0001-benchmark.zh.md)

A Benchmark is a dataset used to evaluate an Agent and does not contain evaluation results. A Benchmark consists of multiple tasks, and each task typically includes a problem statement (`statement`) and a scoring rubric (`rubric`).

We built the open-source [PenguinHarness Benchmark](https://github.com/Prism-Shadow/penguin-harness-benchmark) repository to curate all Agent Benchmarks. The Benchmark format defined in this specification standardizes the structure across different Benchmarks to make running Benchmarks simpler. We adopt an **Agent-driven** Benchmark organization so that Agents can autonomously run Benchmarks, compute scores automatically, and leverage sandboxed evaluation frameworks such as [Harbor](https://github.com/harbor-framework/harbor) to prevent evaluation hacking.

## Directory Structure

The `penguin-harness-benchmark` main repository serves as a lightweight index that stores only `packages/<benchmark-id>` metadata and task descriptions; large raw task datasets are stored in separate external GitHub repositories. The file structure of the main repository is organized as follows:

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

- `packages/`: Holds the metadata and description files of the Benchmark, keeping packages lightweight for fast migration across environments. Lightweight tasks can be placed directly inside `statement/` (problem statement) and `rubric/` (scoring rubric), whereas larger tasks store their raw data in a dedicated external data repository.
- **External Data Repository**: Used when needed to store large raw task files such as Harbor tasks, Docker environments, or large datasets. An external data repository is maintained at the level of the whole Benchmark, named after the full Benchmark and holding all of its raw data, and can be created either by the contributor or by contacting the Community Committee. When a Benchmark has both a full set and a subset or multiple splits, they appear as parallel `<benchmark-id>` directories under `packages/` in the main repository while sharing the same external data repository. Which specific data each package uses and how to fetch and run it is specified directly in `packages/<benchmark-id>/` under each task's `statement/README.md` via a pinned-commit link to the external data repository.

Example: [penguinharness-benchmark-sec-a](https://github.com/Prism-Shadow/penguin-harness-benchmark/tree/main/packages/penguinharness-benchmark-sec-a)

## Adding a Benchmark

To add a new Benchmark to the repository, organize its files as follows:

1. Create a `packages/<benchmark-id>` directory, storing each task in its own `<task-id>` folder (e.g., `CASE-001-<name>`):
   - Place problem-related materials inside `statement/` (visible to the Test Agent; defines the objective, available materials, and required deliverables).
   - Place grading-related materials inside `rubric/` (visible only to the Evaluator Agent; defines the scoring rubric, point allocations, and reference answers).
   - `README.md` is the entrypoint file for each folder (mandatory reading for the Agent).
2. Create a `benchmark_config.toml` manifest inside `packages/<benchmark-id>/`:

```toml
id = "<benchmark-id>"                   # Required. Unique Benchmark ID (must match the folder name)
title = "Benchmark Title"               # Required. English display name for the Benchmark
title_zh = "Benchmark 标题"             # Optional. Chinese display name for the Benchmark
description = "..."                     # Required. Short English description of the Benchmark
description_zh = "..."                  # Optional. Short Chinese description of the Benchmark
version = "0.1.0"                       # Required. Version in standard x.y.z format
last_update = "2026-10-29T12:00:00Z"    # Required. Last update timestamp accurate to seconds (ISO 8601)
status = "draft"                        # Required. Status: draft when submitted, published after review
data_url = "https://github.com/Prism-Shadow/gdpevo-essential"  # Optional. External data repository URL
references = [                          # Optional. Array of original reference URLs (e.g., data source, paper, repo)
  "https://arxiv.org/abs/...",
  "https://github.com/..."
]

[author]                                # Required. Author and maintainer information
name = "Author Name"                    # Required. Author or team name
email = "author@example.com"            # Optional. Contact email
homepage = "https://github.com/..."     # Optional. Author homepage URL (defaults to GitHub profile)
```

### `benchmark_config.toml` Specification

Required fields:

- `id` — Unique identifier for the Benchmark. Must match the `<benchmark-id>` directory name and contain only letters, digits, and hyphens `-` (underscores are not allowed).
- `title` — English display name for the Benchmark.
- `description` — English description summarizing what the Benchmark measures, its data sources, and its scoring method.
- `version` — Version string in standard `x.y.z` format (e.g., `"0.1.0"`).
- `last_update` — Last updated timestamp accurate to seconds (ISO 8601 format, e.g., `"2026-10-29T12:00:00Z"`).
- `status` — Current status: defaults to `"draft"` upon submission and becomes `"published"` after passing review.
- `[author]` — Author metadata table containing:
  - `name` — Author or team name.

Optional fields:

- `title_zh` — Chinese display name for the Benchmark.
- `description_zh` — Chinese description of the Benchmark.
- `data_url` — URL of the external repository that hosts the Benchmark's raw data.
- `references` — List of original reference links (array of strings) recording where the Benchmark data comes from, such as the original paper, dataset homepage, or upstream repository URLs.
- `author.email` — Contact email address of the author.
- `author.homepage` — Author homepage link (can default to a GitHub profile URL).

3. Create a `task_config.toml` manifest inside `packages/<benchmark-id>/<task-id>/`:

```toml
id = "<task-id>"                        # Required. Unique task ID (must match the folder name)
title = "Task Title"                    # Required. English display name for the task
title_zh = "题目标题"                    # Optional. Chinese display name for the task
description = "..."                     # Required. Short English description of the task
description_zh = "..."                  # Optional. Short Chinese description of the task

[budget]                                # Optional. Per-task evaluation resource budget (omit for unlimited)
timeout = 900                           # Optional. Timeout per run in seconds (omit for unlimited)
cpus = 4                                # Optional. CPU core limit (omit for unlimited)
ram = 8                                 # Optional. Memory limit in GB (omit for unlimited)
disk = 20                               # Optional. Disk space limit in GB (omit for unlimited)
gpus = 0                                # Optional. GPU count limit (0 for CPU-only, omit for unlimited)
```

### `task_config.toml` Specification

Required fields:

- `id` — Unique identifier for the task. Must match the `<task-id>` directory name.
- `title` — English display name for the task.
- `description` — English description summarizing the task objective and overview.

Optional fields:

- `title_zh` — Chinese display name for the task.
- `description_zh` — Chinese description of the task.
- `[budget]` — Per-task evaluation budget and resource configuration table (both the `[budget]` table and each field inside it are optional; omitting any field means that resource is unlimited):
  - `timeout` — Timeout per run in seconds (e.g., `900` for 15 minutes; omit for unlimited).
  - `cpus` — Allocated CPU cores (e.g., `4`; omit for unlimited).
  - `ram` — Allocated memory limit in GB (e.g., `8`; omit for unlimited).
  - `disk` — Allocated disk space limit in GB (e.g., `20`; omit for unlimited).
  - `gpus` — Allocated GPU count (`0` for no GPU / CPU-only, positive integer for GPU count; omit for unlimited).

4. If the tasks include large raw datasets or sandbox environment files, place the raw data in a dedicated external GitHub repository for that Benchmark and provide a `README.md` entrypoint. The external data repository can be created either by the contributor or by contacting the Community Committee. Full sets and subsets of the same Benchmark are maintained together in a single external data repository named after the full Benchmark, with unrestricted internal layout. The repository URL can be listed in `data_url` and papers or other reference sources can be listed in `references` in `benchmark_config.toml`.

   Which external data, task environments, and grading files a given `<benchmark-id>` uses is specified in `statement/README.md` or `rubric/README.md` via pinned-commit links and execution instructions. If a task requires separately downloaded datasets, state their upstream version.

   Link the [shared Harbor execution guide](https://github.com/Prism-Shadow/penguin-harness-benchmark/blob/main/README.md#running-a-task-for-agents) and the [PenguinHarness adapter](https://github.com/Prism-Shadow/penguin-harness-benchmark/tree/main/agents) directly to the `main` branch of the Benchmark repository. Record the adapter's actual commit at the start of an experiment.

## Training Data & GDPevo Evaluation Protocol

Training datasets can also be organized in the standard Benchmark format—stored under `packages/<benchmark-id>/` with one `<task-id>` directory per task—and paired with their corresponding test datasets (for example, [GDPevo](https://arxiv.org/pdf/2608.03764)'s training split [penguinharness-benchmark-gdpevo-essential-court-clerk-operations-train](https://github.com/Prism-Shadow/penguin-harness-benchmark/tree/main/packages/penguinharness-benchmark-gdpevo-essential-court-clerk-operations-train) and test split [penguinharness-benchmark-gdpevo-essential-court-clerk-operations-test](https://github.com/Prism-Shadow/penguin-harness-benchmark/tree/main/packages/penguinharness-benchmark-gdpevo-essential-court-clerk-operations-test)).

Under the [GDPevo](https://arxiv.org/pdf/2608.03764) self-evolution evaluation protocol, tasks are organized into independent **Sub-benchmarks / Task Groups** across business domains (for example, `GDPevo-essential` comprises six sub-benchmarks: `court-clerk-operations`, `coverage-review`, `engineering-portfolio-analytics`, `financial-control`, `portfolio-management`, and `service-ticket-resolution`):
1. **Independent Per-Sub-Benchmark Training & Evaluation**: The Agent undergoes self-evolution training on each sub-benchmark's training split (`*-train`) independently, freezes its evolved state, and evaluates on the paired test split (`*-test`). When submitting Evaluations, **each independently trained and evaluated sub-benchmark must be recorded as its own separate `<experiment-id>` folder** (see [penguin-harness-benchmark#18](https://github.com/Prism-Shadow/penguin-harness-benchmark/pull/18) and [RFC-0002 Evaluation](RFC-0002-evaluation.md)).
2. **Macro-Averaging at the Leaderboard Layer**: Averaging scores and computing standard deviations across sub-benchmarks is performed declaratively via expressions in [RFC-0005 Leaderboard](RFC-0005-leaderboard.md).

## Invariants

- **Fixed Tasks, Variable Agents & Models**: A Benchmark freezes its tasks, environments, and grading rules—upstream benchmark and external data references must pin a commit hash or release version. It does not lock the evaluated Agent, adapter, or model; those may vary and are recorded when running an Evaluation (see [RFC-0002 Evaluation](RFC-0002-evaluation.md)).

## Changes

### v1.3.2

- Added the `Invariants` section stating that Benchmark tasks stay fixed (with pinned upstream commits/versions) while Agents and models may vary and are recorded in Evaluations.

### v1.3.1

- Clarified when to use pinned commit links for external task files, required upstream versions for separately downloaded datasets, and specified linking shared Harbor instructions and the PenguinHarness adapter to `main` while recording the adapter commit at the start of each experiment.

### v1.3.0

- Added an optional `data_url` field in `benchmark_config.toml` for referencing externally hosted benchmark data.

### v1.2.0

- Documented storing large benchmark raw datasets in dedicated external repositories.

### v1.1.0

- Added the `references` field and clarified multi-dataset / sub-benchmark splitting rules (such as GDPevo task groups).

### v1.0.0

- Initial Benchmark specification defining the Agent-driven directory structure, `benchmark_config.toml`, `task_config.toml`, and scoring rubric format.
