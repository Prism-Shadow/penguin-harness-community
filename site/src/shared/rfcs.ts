/**
 * Computed RFC header metadata and Smartlog PR Stack Graph tree for the Shared RSI Community site:
 * - Current version: highest SemVer `### vX.Y.Z` under `## Changes` (EN) or `## 变更记录` (ZH)
 * - Update time: last date (`YYYY-MM-DD`) a related PR was opened or merged into `main`
 * - Related PRs: all PRs editing the RFC document or carrying its `RFC-NNNN` label
 */
import type { DocLink } from "./site";

export type RfcStatus = "merged" | "open" | "draft" | "closed";

export interface RfcPrDocRef {
  id: string;
  number: string;
  title: string;
  titleZh?: string;
  version?: string;
}

export interface RfcPrRecord {
  number: number;
  title: string;
  url: string;
  status: RfcStatus;
  baseRefName: string;
  headRefOid: string;
  createdAt?: string | null;
  mergedAt?: string | null;
  closedAt?: string | null;
  labels?: string[];
  rfcs: RfcPrDocRef[];
}

export interface RfcRelatedPr {
  number: number;
  title: string;
  url: string;
  status: RfcStatus;
  kind: "rfc" | "implementation";
  date?: string;
}

export interface RfcMeta {
  version?: string;
  updatedAt?: string;
  prs: RfcRelatedPr[];
}

export interface RfcEditionPr {
  number: number;
  title: string;
  url: string;
  status: RfcStatus;
  version?: string;
}

export interface RfcIndexRow {
  id: string;
  number: string;
  title: string;
  href: string;
  external: boolean;
  status: RfcStatus;
  prNumber?: number;
  prHref?: string;
  version?: string;
  updatedAt?: string;
  prs: RfcRelatedPr[];
  openEditions: RfcEditionPr[];
}

export interface RfcTreeNode {
  key: string;
  label?: string;
  entry?: RfcIndexRow;
  editionPr?: RfcEditionPr;
  children?: RfcTreeNode[];
}

const SEMVER_REGEX =
  /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;

export function isValidRfcSemver(version: string): boolean {
  const m = SEMVER_REGEX.exec(version.trim());
  if (!m) return false;
  return Number(m[1]) !== 0 || Number(m[2]) !== 0 || Number(m[3]) !== 0;
}

function comparePreRelease(a: string, b: string): number {
  const pa = a.split(".");
  const pb = b.split(".");
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const ia = pa[i];
    const ib = pb[i];
    if (ia === undefined) return -1;
    if (ib === undefined) return 1;
    if (ia === ib) continue;
    const na = /^(?:0|[1-9]\d*)$/.test(ia);
    const nb = /^(?:0|[1-9]\d*)$/.test(ib);
    if (na && nb) return Number(ia) - Number(ib);
    if (na) return -1;
    if (nb) return 1;
    return ia < ib ? -1 : 1;
  }
  return 0;
}

export function compareSemver(a: string, b: string): number {
  const ma = SEMVER_REGEX.exec(a.trim());
  const mb = SEMVER_REGEX.exec(b.trim());
  if (!ma && !mb) return 0;
  if (!ma) return -1;
  if (!mb) return 1;
  const core =
    Number(ma[1]) - Number(mb[1]) ||
    Number(ma[2]) - Number(mb[2]) ||
    Number(ma[3]) - Number(mb[3]);
  if (core !== 0) return core;
  const pa = ma[4] ?? "";
  const pb = mb[4] ?? "";
  if (!pa && !pb) return 0;
  if (!pa && pb) return 1;
  if (pa && !pb) return -1;
  return comparePreRelease(pa, pb);
}

/** Highest SemVer `### vX.Y.Z` heading under `## Changes` (EN) or `## 变更记录` (ZH). */
export function rfcDocVersion(raw: string): string | undefined {
  const text = raw.replace(/<!--[\s\S]*?-->/g, "");
  const changes = /^##\s+(?:Changes|变更记录)\s*$/m.exec(text);
  if (!changes) return undefined;
  const after = text.slice(changes.index + changes[0].length);
  const next = after.search(/\n##\s+/);
  const block = next >= 0 ? after.slice(0, next) : after;
  const versions = [...block.matchAll(/^###\s+(\S+)\s*$/gm)]
    .map((m) => m[1]!)
    .filter((v) => isValidRfcSemver(v));
  return versions.sort(compareSemver).at(-1);
}

function relatedPrDate(pr: RfcPrRecord): string | undefined {
  const mergedIntoMain = pr.status === "merged" && (!pr.baseRefName || pr.baseRefName === "main");
  const at = mergedIntoMain ? (pr.mergedAt ?? pr.createdAt) : pr.createdAt;
  return at ? at.slice(0, 10) : undefined;
}

/** Pull requests related to an RFC: those editing its document or carrying its `RFC-NNNN` label. */
export function relatedRfcPrs(
  rfcId: string,
  rfcNumber: string,
  records: readonly RfcPrRecord[],
): RfcRelatedPr[] {
  return records
    .flatMap((pr): RfcRelatedPr[] => {
      const edits = (pr.rfcs ?? []).some((ref) => ref.id === rfcId);
      const labeled = (pr.labels ?? []).includes(rfcNumber);
      if (!edits && !labeled) return [];
      const date = relatedPrDate(pr);
      return [
        {
          number: pr.number,
          title: pr.title,
          url: pr.url,
          status: pr.status,
          kind: edits ? "rfc" : "implementation",
          ...(date ? { date } : {}),
        },
      ];
    })
    .sort((a, b) => a.number - b.number);
}

/** Derive the canonical RFC ID (`RFC-0003-plugin`) and number (`RFC-0003`) from a `DocLink`. */
export function rfcIdentityOfDoc(doc: Pick<DocLink, "source">): { id: string; number: string } | null {
  const match = /^rfcs\/((RFC-\d+)-.+)\.md$/.exec(doc.source.en);
  if (!match) return null;
  return { id: match[1]!, number: match[2]! };
}

/**
 * Compute header metadata for an RFC page:
 * - `version`: highest SemVer under `## Changes` / `## 变更记录`
 * - `updatedAt`: last date (`YYYY-MM-DD`) a related PR was opened or merged into `main`
 *   (closed unmerged PRs do not count)
 * - `prs`: every related PR, oldest first
 */
export function rfcMetaForDoc(
  doc: Pick<DocLink, "source">,
  raw: string,
  fallbackRaw: string | undefined,
  records: readonly RfcPrRecord[],
): RfcMeta {
  const identity = rfcIdentityOfDoc(doc);
  const version = rfcDocVersion(raw) ?? (fallbackRaw ? rfcDocVersion(fallbackRaw) : undefined);
  const prs = identity ? relatedRfcPrs(identity.id, identity.number, records) : [];
  const updatedAt = prs
    .filter((pr) => pr.status !== "closed" && pr.date)
    .map((pr) => pr.date!)
    .sort()
    .at(-1);
  return {
    ...(version ? { version } : {}),
    ...(updatedAt ? { updatedAt } : {}),
    prs,
  };
}

/**
 * Build the auto-generated RFC index rows from landed `rfcs/RFC-*.md` docs plus any active
 * (`open` or `draft`) PRs introducing new RFCs not yet landed on `main`.
 */
export function buildRfcIndexRows(
  docs: readonly Pick<DocLink, "slug" | "title" | "source">[],
  locale: "en" | "zh",
  hrefOf: (doc: Pick<DocLink, "slug" | "title" | "source">) => string,
  rawOf: (doc: Pick<DocLink, "slug" | "title" | "source">) => string,
  fallbackRawOf: (doc: Pick<DocLink, "slug" | "title" | "source">) => string | undefined,
  records: readonly RfcPrRecord[],
): RfcIndexRow[] {
  const rowsById = new Map<string, RfcIndexRow>();

  for (const doc of docs) {
    const identity = rfcIdentityOfDoc(doc);
    if (!identity) continue;
    const meta = rfcMetaForDoc(doc, rawOf(doc), fallbackRawOf(doc), records);
    const docPrs = records.filter(
      (pr) =>
        (!pr.baseRefName || pr.baseRefName === "main") &&
        (pr.rfcs ?? []).some((ref) => ref.id === identity.id),
    );
    const mergedDocPrs = docPrs
      .filter((pr) => pr.status === "merged")
      .sort((a, b) => a.number - b.number);
    const mainPr = mergedDocPrs[0];
    const openEditions: RfcEditionPr[] = docPrs
      .filter((pr) => pr.status === "open" || pr.status === "draft")
      .sort((a, b) => a.number - b.number)
      .map((pr) => {
        const ref = pr.rfcs.find((r) => r.id === identity.id);
        return {
          number: pr.number,
          title: pr.title,
          url: pr.url,
          status: pr.status,
          ...(ref?.version ? { version: ref.version } : {}),
        };
      });
    const shortTitle = doc.title[locale].replace(/^RFC-\d+\s*/, "").trim() || doc.title[locale];
    rowsById.set(identity.id, {
      id: identity.id,
      number: identity.number,
      title: shortTitle,
      href: hrefOf(doc),
      external: false,
      status: "merged",
      ...(mainPr ? { prNumber: mainPr.number, prHref: mainPr.url } : {}),
      ...(meta.version ? { version: meta.version } : {}),
      ...(meta.updatedAt ? { updatedAt: meta.updatedAt } : {}),
      prs: meta.prs,
      openEditions,
    });
  }

  for (const pr of records) {
    if (pr.status !== "open" && pr.status !== "draft") continue;
    if (pr.baseRefName && pr.baseRefName !== "main") continue;
    for (const ref of pr.rfcs ?? []) {
      if (rowsById.has(ref.id)) continue;
      const prs = relatedRfcPrs(ref.id, ref.number, records);
      const updatedAt = prs
        .filter((item) => item.status !== "closed" && item.date)
        .map((item) => item.date!)
        .sort()
        .at(-1);
      const fullTitle = locale === "zh" ? (ref.titleZh ?? ref.title) : ref.title;
      const shortTitle = fullTitle.replace(/^RFC-\d+\s*/, "").trim() || fullTitle;
      rowsById.set(ref.id, {
        id: ref.id,
        number: ref.number,
        title: shortTitle,
        href: pr.url,
        external: true,
        status: pr.status,
        prNumber: pr.number,
        prHref: pr.url,
        ...(ref.version ? { version: ref.version } : {}),
        ...(updatedAt ? { updatedAt } : {}),
        prs,
        openEditions: [],
      });
    }
  }

  return [...rowsById.values()].sort(
    (a, b) => a.number.localeCompare(b.number) || a.id.localeCompare(b.id),
  );
}

interface RfcTreeSpec {
  key: string;
  label?: { en: string; zh: string };
  rfcId?: string;
  children?: RfcTreeSpec[];
}

const RFC_TREE_SPEC: readonly RfcTreeSpec[] = [
  {
    key: "rsi-standards",
    label: { en: "RSI Standards", zh: "RSI 标准" },
    children: [
      {
        key: "RFC-0001-benchmark",
        rfcId: "RFC-0001-benchmark",
        children: [
          { key: "RFC-0002-evaluation", rfcId: "RFC-0002-evaluation" },
          { key: "RFC-0005-leaderboard", rfcId: "RFC-0005-leaderboard" },
        ],
      },
      { key: "RFC-0003-plugin", rfcId: "RFC-0003-plugin" },
    ],
  },
  {
    key: "community",
    label: { en: "Community", zh: "社区治理" },
    children: [
      { key: "RFC-0004-meeting", rfcId: "RFC-0004-meeting" },
      { key: "RFC-0006-quests", rfcId: "RFC-0006-quests" },
      { key: "RFC-0007-people", rfcId: "RFC-0007-people" },
    ],
  },
];

/** Build the hierarchical Smartlog PR Stack Graph tree for `/rfcs/` and `/zh/rfcs/`. */
export function buildRfcTree(rows: readonly RfcIndexRow[], locale: "en" | "zh"): RfcTreeNode[] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const placed = new Set<string>();

  const buildNode = (spec: RfcTreeSpec): RfcTreeNode | null => {
    const entry = spec.rfcId ? byId.get(spec.rfcId) : undefined;
    if (spec.rfcId && !entry) return null;
    if (entry) placed.add(entry.id);
    const editionChildren: RfcTreeNode[] = (entry?.openEditions ?? []).map((editionPr) => ({
      key: `${entry!.id}:pr-${editionPr.number}`,
      editionPr,
    }));
    const specChildren = (spec.children ?? [])
      .map(buildNode)
      .filter((child): child is RfcTreeNode => child !== null);
    const children = [...editionChildren, ...specChildren];
    if (!entry && children.length === 0) return null;
    return {
      key: spec.key,
      ...(spec.label ? { label: spec.label[locale] } : {}),
      ...(entry ? { entry } : {}),
      ...(children.length > 0 ? { children } : {}),
    };
  };

  const tree = RFC_TREE_SPEC.map(buildNode).filter((node): node is RfcTreeNode => node !== null);
  const unplaced = rows.filter((row) => !placed.has(row.id));
  if (unplaced.length > 0) {
    const extraNodes: RfcTreeNode[] = unplaced.map((entry) => {
      const editionChildren: RfcTreeNode[] = entry.openEditions.map((editionPr) => ({
        key: `${entry.id}:pr-${editionPr.number}`,
        editionPr,
      }));
      return {
        key: entry.id,
        entry,
        ...(editionChildren.length > 0 ? { children: editionChildren } : {}),
      };
    });
    const target = tree.find((node) => node.key === "rsi-standards");
    if (target) {
      target.children = [...(target.children ?? []), ...extraNodes];
    } else {
      tree.push({
        key: "rsi-standards",
        label: locale === "zh" ? "RSI 标准" : "RSI Standards",
        children: extraNodes,
      });
    }
  }
  return tree;
}

export function countRfcTreeEntries(node: RfcTreeNode): number {
  let count = 0;
  for (const child of node.children ?? []) {
    if (child.entry) count += 1;
    count += countRfcTreeEntries(child);
  }
  return count;
}

function formatTreeLines(nodes: readonly RfcTreeNode[], siteOrigin?: string, depth = 0): string[] {
  const indent = "  ".repeat(depth);
  const lines: string[] = [];
  for (const node of nodes) {
    if (node.editionPr) {
      const pr = node.editionPr;
      const safeTitle = pr.title.replace(/([[\]])/g, "\\$1");
      lines.push(`${indent}- [#${pr.number} ${safeTitle}](${pr.url})`);
    } else if (!node.entry) {
      lines.push(`${indent}- **${node.label}**`);
    } else {
      const entry = node.entry;
      const url = entry.external || !siteOrigin ? entry.href : new URL(entry.href, siteOrigin).href;
      const prBadge =
        entry.prNumber && entry.prHref ? ` ([#${entry.prNumber}](${entry.prHref}))` : "";
      lines.push(`${indent}- [${entry.number}](${url}) ${entry.title}${prBadge}`);
    }
    if (node.children?.length) {
      lines.push(...formatTreeLines(node.children, siteOrigin, depth + 1));
    }
  }
  return lines;
}

/** Markdown representation of the auto-generated RFC tree for `/rfcs/index.md`. */
export function rfcTreeMarkdown(
  nodes: readonly RfcTreeNode[],
  heading: string,
  siteOrigin?: string,
): string {
  return [`## ${heading}`, "", ...formatTreeLines(nodes, siteOrigin)].join("\n");
}
