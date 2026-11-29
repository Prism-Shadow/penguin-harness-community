import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { rfcLabelsFor } from "../../scripts/rfcs/labels.mjs";
import {
  buildRfcIndexRows,
  buildRfcTree,
  compareSemver,
  isValidRfcSemver,
  relatedRfcPrs,
  rfcDocVersion,
  rfcIdentityOfDoc,
  rfcMetaForDoc,
  rfcTreeMarkdown,
  type RfcPrRecord,
} from "./rfcs.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const COMMITTED_SNAPSHOT = JSON.parse(
  readFileSync(join(HERE, "rfc-pr-status.json"), "utf8"),
) as { updatedAt: string; prs: RfcPrRecord[] };

test("rfcDocVersion reads highest SemVer under ## Changes and ## 变更记录, ignoring HTML comments", () => {
  const en = [
    "# RFC-0003 Plugin",
    "",
    "## Changes",
    "",
    "<!--",
    "### v9.9.9",
    "-->",
    "",
    "### v1.0.0",
    "- Initial.",
    "",
    "### v2.0.0",
    "- Align with new plugin design.",
  ].join("\n");
  const zh = [
    "# RFC-0003 Plugin",
    "",
    "## 变更记录",
    "",
    "### v1.0.0",
    "- 初始版本。",
    "",
    "### v2.0.0",
    "- 对齐新版插件设计。",
  ].join("\n");

  assert.equal(rfcDocVersion(en), "v2.0.0");
  assert.equal(rfcDocVersion(zh), "v2.0.0");
  assert.equal(rfcDocVersion("# No Changes section"), undefined);
  assert.equal(isValidRfcSemver("v1.0.0"), true);
  assert.equal(isValidRfcSemver("v0.0.0"), false);
  assert.equal(compareSemver("v1.2.0", "v2.0.0") < 0, true);
});

test("relatedRfcPrs and rfcMetaForDoc compute version, update date, and related PRs", () => {
  const records: RfcPrRecord[] = [
    {
      number: 14,
      title: "feat: initial RFCs",
      url: "https://github.com/Prism-Shadow/penguin-harness-community/pull/14",
      status: "merged",
      baseRefName: "main",
      headRefOid: "a1",
      createdAt: "2026-10-29T00:00:00Z",
      mergedAt: "2026-10-30T10:00:00Z",
      closedAt: "2026-10-30T10:00:00Z",
      labels: ["RFC-0003"],
      rfcs: [{ id: "RFC-0003-plugin", number: "RFC-0003", title: "RFC-0003 Plugin" }],
    },
    {
      number: 50,
      title: "feat: implement RFC-0003 helper",
      url: "https://github.com/Prism-Shadow/penguin-harness-community/pull/50",
      status: "merged",
      baseRefName: "main",
      headRefOid: "a2",
      createdAt: "2026-11-10T00:00:00Z",
      mergedAt: "2026-11-12T00:00:00Z",
      closedAt: "2026-11-12T00:00:00Z",
      labels: ["RFC-0003"],
      rfcs: [],
    },
    {
      number: 80,
      title: "docs: abandoned draft",
      url: "https://github.com/Prism-Shadow/penguin-harness-community/pull/80",
      status: "closed",
      baseRefName: "main",
      headRefOid: "a3",
      createdAt: "2026-11-28T00:00:00Z",
      mergedAt: null,
      closedAt: "2026-11-29T00:00:00Z",
      labels: ["RFC-0003"],
      rfcs: [{ id: "RFC-0003-plugin", number: "RFC-0003", title: "RFC-0003 Plugin" }],
    },
  ];

  const doc = { source: { en: "rfcs/RFC-0003-plugin.md", zh: "rfcs/RFC-0003-plugin.zh.md" } };
  assert.deepEqual(rfcIdentityOfDoc(doc), { id: "RFC-0003-plugin", number: "RFC-0003" });

  const prs = relatedRfcPrs("RFC-0003-plugin", "RFC-0003", records);
  assert.deepEqual(
    prs.map((p) => ({ number: p.number, kind: p.kind, date: p.date })),
    [
      { number: 14, kind: "rfc", date: "2026-10-30" },
      { number: 50, kind: "implementation", date: "2026-11-12" },
      { number: 80, kind: "rfc", date: "2026-11-28" },
    ],
  );

  const meta = rfcMetaForDoc(doc, "## Changes\n\n### v2.0.0\n- New format.", undefined, records);
  assert.equal(meta.version, "v2.0.0");
  // Closed unmerged PR #80 does not move the update date.
  assert.equal(meta.updatedAt, "2026-11-12");
  assert.equal(meta.prs.length, 3);
});

test("committed PR snapshot links historical PRs for RFC-0001..RFC-0007", () => {
  assert.ok(COMMITTED_SNAPSHOT.prs.length >= 15);
  const rfc3 = relatedRfcPrs("RFC-0003-plugin", "RFC-0003", COMMITTED_SNAPSHOT.prs);
  assert.deepEqual(
    rfc3.map((p) => p.number),
    [14, 15, 17, 21],
  );
});

test("rfcLabelsFor assigns request-for-comments and RFC-NNNN labels", () => {
  assert.deepEqual(
    rfcLabelsFor({ paths: ["rfcs/RFC-0003-plugin.md", "rfcs/RFC-0003-plugin.zh.md"] }),
    ["RFC-0003", "request-for-comments"],
  );
  assert.deepEqual(
    rfcLabelsFor({
      paths: ["site/src/shared/rfcs.ts"],
      title: "feat: implement RFC-0003 plugin index helper and RFC-9999",
      existingNumbers: new Set(["RFC-0003"]),
    }),
    ["RFC-0003"],
  );
});

test("buildRfcIndexRows combines landed RFCs with open/draft PRs and formats Markdown", () => {
  const docs = [
    {
      slug: "rfc-0003-plugin",
      title: { en: "RFC-0003 Plugin", zh: "RFC-0003 Plugin" },
      source: { en: "rfcs/RFC-0003-plugin.md", zh: "rfcs/RFC-0003-plugin.zh.md" },
    },
  ];
  const records: RfcPrRecord[] = [
    {
      number: 14,
      title: "initial",
      url: "https://github.com/Prism-Shadow/penguin-harness-community/pull/14",
      status: "merged",
      baseRefName: "main",
      headRefOid: "a1",
      createdAt: "2026-10-29T00:00:00Z",
      mergedAt: "2026-10-30T00:00:00Z",
      closedAt: "2026-10-30T00:00:00Z",
      labels: ["RFC-0003"],
      rfcs: [{ id: "RFC-0003-plugin", number: "RFC-0003", title: "RFC-0003 Plugin" }],
    },
    {
      number: 200,
      title: "draft RFC-0008",
      url: "https://github.com/Prism-Shadow/penguin-harness-community/pull/200",
      status: "open",
      baseRefName: "main",
      headRefOid: "a2",
      createdAt: "2026-11-29T00:00:00Z",
      mergedAt: null,
      closedAt: null,
      labels: ["RFC-0008"],
      rfcs: [
        {
          id: "RFC-0008-draft",
          number: "RFC-0008",
          title: "RFC-0008 New Proposal",
          titleZh: "RFC-0008 新提案",
          version: "v1.0.0",
        },
      ],
    },
  ];

  const rows = buildRfcIndexRows(
    docs,
    "en",
    (d) => `/rfcs/${d.slug}/`,
    () => "## Changes\n\n### v2.0.0\n- Update.",
    () => undefined,
    records,
  );
  assert.equal(rows.length, 2);
  assert.deepEqual(
    rows.map((r) => ({ number: r.number, title: r.title, version: r.version, external: r.external })),
    [
      { number: "RFC-0003", title: "Plugin", version: "v2.0.0", external: false },
      { number: "RFC-0008", title: "New Proposal", version: "v1.0.0", external: true },
    ],
  );

  const tree = buildRfcTree(rows, "en");
  assert.equal(tree.length, 1);
  assert.equal(tree[0]!.label, "RSI Standards");
  assert.equal(tree[0]!.children?.length, 2);

  const md = rfcTreeMarkdown(tree, "The RFCs", "https://club.penguin.ooo");
  assert.match(md, /## The RFCs/);
  assert.match(md, /- \*\*RSI Standards\*\*/);
  assert.match(
    md,
    /\[RFC-0003\]\(https:\/\/club\.penguin\.ooo\/rfcs\/rfc-0003-plugin\/\) Plugin \(\[#14\]\(https:\/\/github\.com\/Prism-Shadow\/penguin-harness-community\/pull\/14\)\)/,
  );
  assert.match(
    md,
    /\[RFC-0008\]\(https:\/\/github\.com\/Prism-Shadow\/penguin-harness-community\/pull\/200\) New Proposal \(\[#200\]\(https:\/\/github\.com\/Prism-Shadow\/penguin-harness-community\/pull\/200\)\)/,
  );
});
