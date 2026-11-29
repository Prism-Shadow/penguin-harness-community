/**
 * Computed RFC header metadata, pretty release changes, and Smartlog PR Stack Graph tree
 * for the Shared RSI Community site — powered by `artspec`.
 */
import {
  compareSemver,
  computeRfcMeta,
  countRfcTreeEntries,
  extractRfcChanges,
  extractRfcHeaderFields,
  isSemver as isValidRfcSemver,
  relatedRfcPrs,
  rfcDocVersion,
  type RfcChangesSection,
  type RfcEditionPr,
  type RfcHeaderField,
  type RfcIndexRow,
  type RfcMeta,
  type RfcPrDocRef,
  type RfcPrRecord,
  type RfcRelatedPr,
  type RfcStatus,
  type RfcTreeNode,
} from "artspec";
import type { DocLink } from "./site";

export {
  compareSemver,
  computeRfcMeta,
  countRfcTreeEntries,
  extractRfcChanges,
  extractRfcHeaderFields,
  isValidRfcSemver,
  relatedRfcPrs,
  rfcDocVersion,
  type RfcChangesSection,
  type RfcEditionPr,
  type RfcHeaderField,
  type RfcIndexRow,
  type RfcMeta,
  type RfcPrDocRef,
  type RfcPrRecord,
  type RfcRelatedPr,
  type RfcStatus,
  type RfcTreeNode,
};

/** Extract `{ id, number }` from a `DocLink` pointing at `rfcs/RFC-NNNN-slug.md`. */
export function rfcIdentityOfDoc(doc: Pick<DocLink, "source">): { id: string; number: string } | null {
  const m = /(?:^|\/)(RFC-(\d{4})-[a-z0-9-]+)\.md$/i.exec(doc.source.en);
  if (!m) return null;
  return { id: m[1]!, number: `RFC-${m[2]!}` };
}

/** Compute `RfcMeta` for one landed RFC document from its raw Markdown and PR records. */
export function rfcMetaForDoc(
  doc: Pick<DocLink, "source">,
  rawMarkdown: string,
  fallbackMarkdown: string | undefined,
  records: readonly RfcPrRecord[],
): RfcMeta {
  const identity = rfcIdentityOfDoc(doc);
  if (!identity) {
    const version = rfcDocVersion(rawMarkdown) ?? (fallbackMarkdown ? rfcDocVersion(fallbackMarkdown) : undefined);
    const fields = extractRfcHeaderFields(rawMarkdown);
    return {
      ...(fields.length > 0 ? { fields } : {}),
      ...(version ? { version } : {}),
      prs: [],
    };
  }
  return computeRfcMeta(identity.id, identity.number, rawMarkdown, records, fallbackMarkdown);
}

/** Extract structured `## Changes` / `## 变更记录` linked with per-version PRs for one landed RFC. */
export function rfcChangesForDoc(
  doc: Pick<DocLink, "source">,
  rawMarkdown: string,
  records: readonly RfcPrRecord[],
): RfcChangesSection | undefined {
  const identity = rfcIdentityOfDoc(doc);
  if (!identity) return undefined;
  return extractRfcChanges(rawMarkdown, identity.id, identity.number, records);
}

/**
 * Strip leading header metadata bullet list (e.g. Feature Name / Start Date) and the trailing
 * `## Changes` / `## 变更记录` section from compiled RFC HTML when rendered by `<RfcMeta>` and `<RfcChanges>`.
 */
export function stripRfcRenderedMetaAndChanges(
  html: string,
  hasFields: boolean,
  hasChanges: boolean,
): string {
  let out = html;
  if (hasFields) {
    out = out.replace(
      /^\s*(?:<p>(?:<a[^>]*>(?:中文版|English)<\/a>)<\/p>\s*)?<ul\b[^>]*>[\s\S]*?<\/ul>\s*/i,
      "",
    );
  }
  if (hasChanges) {
    out = out.replace(/<h2\b[^>]*>\s*(?:Changes|变更记录)\s*<\/h2>[\s\S]*$/i, "");
  }
  return out;
}

/** Combine landed RFC pages with open/draft RFC PRs into sorted index rows. */
export function buildRfcIndexRows(
  landedDocs: readonly Pick<DocLink, "slug" | "title" | "source">[],
  locale: "en" | "zh",
  hrefFor: (doc: Pick<DocLink, "slug" | "title" | "source">) => string,
  rawFor: (doc: Pick<DocLink, "slug" | "title" | "source">) => string,
  fallbackRawFor: (doc: Pick<DocLink, "slug" | "title" | "source">) => string | undefined,
  records: readonly RfcPrRecord[],
): RfcIndexRow[] {
  const rowsById = new Map<string, RfcIndexRow>();

  for (const doc of landedDocs) {
    const identity = rfcIdentityOfDoc(doc);
    if (!identity) continue;
    const meta = rfcMetaForDoc(doc, rawFor(doc), fallbackRawFor(doc), records);
    const shortTitle = doc.title[locale].replace(/^RFC-\d+\s*/, "").trim() || doc.title[locale];
    const mainPr =
      meta.prs.find((pr) => pr.status === "merged") ??
      meta.prs.find((pr) => pr.status === "open" || pr.status === "draft") ??
      meta.prs[0];
    const openEditions: RfcEditionPr[] = [];
    for (const pr of records) {
      if (pr.status !== "open" && pr.status !== "draft") continue;
      if (pr.baseRefName && pr.baseRefName !== "main") continue;
      const match = (pr.rfcs ?? []).find(
        (ref) => ref.id === identity.id || ref.number === identity.number,
      );
      if (!match) continue;
      openEditions.push({
        number: pr.number,
        title: pr.title,
        url: pr.url,
        status: pr.status,
        ...(match.version ? { version: match.version } : {}),
      });
    }
    rowsById.set(identity.id, {
      id: identity.id,
      number: identity.number,
      title: shortTitle,
      href: hrefFor(doc),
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
