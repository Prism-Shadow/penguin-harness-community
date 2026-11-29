/**
 * Computed RFC header metadata for the Shared RSI Community site:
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

export interface RfcIndexRow {
  id: string;
  number: string;
  title: string;
  href: string;
  external: boolean;
  status: RfcStatus;
  version?: string;
  updatedAt?: string;
  prs: RfcRelatedPr[];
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
    const shortTitle = doc.title[locale].replace(/^RFC-\d+\s*/, "").trim() || doc.title[locale];
    rowsById.set(identity.id, {
      id: identity.id,
      number: identity.number,
      title: shortTitle,
      href: hrefOf(doc),
      external: false,
      status: "merged",
      ...(meta.version ? { version: meta.version } : {}),
      ...(meta.updatedAt ? { updatedAt: meta.updatedAt } : {}),
      prs: meta.prs,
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
        ...(ref.version ? { version: ref.version } : {}),
        ...(updatedAt ? { updatedAt } : {}),
        prs,
      });
    }
  }

  return [...rowsById.values()].sort(
    (a, b) => a.number.localeCompare(b.number) || a.id.localeCompare(b.id),
  );
}

/** Markdown representation of the auto-generated RFC index for `/rfcs/index.md`. */
export function rfcIndexMarkdown(
  rows: readonly RfcIndexRow[],
  heading: string,
  siteOrigin?: string,
): string {
  const lines = [`## ${heading}`, ""];
  for (const row of rows) {
    const url = row.external || !siteOrigin ? row.href : new URL(row.href, siteOrigin).href;
    const parts = [`[${row.number}](${url}) ${row.title}`];
    if (row.version) parts.push(`\`${row.version}\``);
    if (row.updatedAt) parts.push(`(${row.updatedAt})`);
    lines.push(`- ${parts.join(" ")}`);
  }
  return lines.join("\n");
}
