import assert from "node:assert/strict";
import test from "node:test";
import { checkRfcs, compareSemver, isSemver, versionsOf } from "./check-rfcs.mjs";

const enValid = `# RFC-0001 Example

- Feature Name: \`example\`
- Start Date: 2026-10-29

[中文版](RFC-0001-example.zh.md)

Overview paragraph.

## Specification

Details.

## Changes

### v1.0.0

- Initial specification.
`;

const zhValid = `# RFC-0001 示例

- Feature Name: \`example\`
- Start Date: 2026-10-29

[English](RFC-0001-example.md)

概述段落。

## 规范

细节。

## 变更记录

### v1.0.0

- 初始规范。
`;

test("well-formed pair passes without optional Invariants", () => {
  const files = new Map([
    ["RFC-0001-example.md", enValid],
    ["RFC-0001-example.zh.md", zhValid],
  ]);
  assert.deepEqual(checkRfcs(files), []);
});

test("hand-kept PR header lines are rejected", () => {
  const bad = enValid.replace(
    "- Start Date: 2026-10-29",
    "- Start Date: 2026-10-29\n- RFC PR: [#14](https://example.com/14)\n- Updated by: [#15](https://example.com/15)",
  );
  const errors = checkRfcs(
    new Map([
      ["RFC-0001-example.md", bad],
      ["RFC-0001-example.zh.md", zhValid],
    ]),
  );
  assert.equal(errors.length, 2);
  assert.match(errors[0], /kept by hand/);
});

test("Changes / 变更记录 are required and must match across languages", () => {
  const zhMismatch = zhValid.replace("### v1.0.0", "### v1.1.0");
  const errors = checkRfcs(
    new Map([
      ["RFC-0001-example.md", enValid],
      ["RFC-0001-example.zh.md", zhMismatch],
    ]),
  );
  assert.equal(errors.length, 1);
  assert.match(errors[0], /versions differ/);

  const missingChanges = zhValid.replace(/## 变更记录[\s\S]*$/, "");
  const missingErrors = checkRfcs(
    new Map([
      ["RFC-0001-example.md", enValid],
      ["RFC-0001-example.zh.md", missingChanges],
    ]),
  );
  assert.ok(missingErrors.some((e) => e.includes("missing section ## 变更记录")));
});

test("optional Invariants / 不变量 are validated when present, paired, and immediately before Changes", () => {
  const enWithInv = enValid.replace(
    "## Changes",
    "## Invariants\n\n- **Decoupling**: Must not hardcode datasets.\n\n## Changes",
  );
  const zhWithInv = zhValid.replace(
    "## 变更记录",
    "## 不变量\n\n- **解耦**：不得硬编码数据集。\n\n## 变更记录",
  );
  assert.deepEqual(
    checkRfcs(
      new Map([
        ["RFC-0001-example.md", enWithInv],
        ["RFC-0001-example.zh.md", zhWithInv],
      ]),
    ),
    [],
  );

  // Placed before other sections instead of immediately before Changes -> rejected
  const wrongOrderEn = enValid.replace(
    "## Specification",
    "## Invariants\n\n- **Decoupling**: Must not hardcode datasets.\n\n## Specification",
  );
  const wrongOrderZh = zhValid.replace(
    "## 规范",
    "## 不变量\n\n- **解耦**：不得硬编码数据集。\n\n## 规范",
  );
  const orderErrors = checkRfcs(
    new Map([
      ["RFC-0001-example.md", wrongOrderEn],
      ["RFC-0001-example.zh.md", wrongOrderZh],
    ]),
  );
  assert.equal(orderErrors.length, 2);
  assert.match(orderErrors[0], /immediately before ## Changes/);
  assert.match(orderErrors[1], /immediately before ## 变更记录/);

  // Missing in Chinese pair is flagged
  const unpaired = checkRfcs(
    new Map([
      ["RFC-0001-example.md", enWithInv],
      ["RFC-0001-example.zh.md", zhValid],
    ]),
  );
  assert.equal(unpaired.length, 1);
  assert.match(unpaired[0], /不变量/);

  // Empty invariants section is flagged
  const emptyInv = enValid.replace("## Changes", "## Invariants\n\n## Changes");
  const emptyZh = zhValid.replace("## 变更记录", "## 不变量\n\n## 变更记录");
  const emptyErrors = checkRfcs(
    new Map([
      ["RFC-0001-example.md", emptyInv],
      ["RFC-0001-example.zh.md", emptyZh],
    ]),
  );
  assert.equal(emptyErrors.length, 2);
});

test("body edits require bumping the highest SemVer version; header-only edits do not", () => {
  const base = new Map([
    ["RFC-0001-example.md", enValid],
    ["RFC-0001-example.zh.md", zhValid],
  ]);

  // Body changed without version bump -> rejected
  const editedNoBump = new Map([
    ["RFC-0001-example.md", enValid.replace("Details.", "Updated details.")],
    ["RFC-0001-example.zh.md", zhValid.replace("细节。", "更新后的细节。")],
  ]);
  assert.equal(checkRfcs(editedNoBump, base).length, 2);

  // Body changed with version bump -> passes
  const editedWithBump = new Map([
    [
      "RFC-0001-example.md",
      enValid
        .replace("Details.", "Updated details.")
        .replace("### v1.0.0", "### v1.1.0\n\n- Updated details.\n\n### v1.0.0"),
    ],
    [
      "RFC-0001-example.zh.md",
      zhValid
        .replace("细节。", "更新后的细节。")
        .replace("### v1.0.0", "### v1.1.0\n\n- 更新细节。\n\n### v1.0.0"),
    ],
  ]);
  assert.deepEqual(checkRfcs(editedWithBump, base), []);

  // Header-only change without version bump -> passes
  const headerOnly = new Map([
    ["RFC-0001-example.md", enValid.replace("Overview paragraph.", "Refined overview.")],
    ["RFC-0001-example.zh.md", zhValid.replace("概述段落。", "优化后的概述。")],
  ]);
  assert.deepEqual(checkRfcs(headerOnly, base), []);
});

test("SemVer helpers and HTML comment stripping", () => {
  assert.equal(isSemver("v1.0.0"), true);
  assert.equal(isSemver("v0.0.0"), false);
  assert.equal(compareSemver("v1.0.0-rc.2", "v1.0.0-rc.10") < 0, true);
  assert.deepEqual(
    versionsOf("## Changes\n\n<!--\n### v9.9.9\n-->\n\n### v1.0.0\n- Init", "Changes"),
    ["v1.0.0"],
  );
});
