/**
 * Build-time GitHub PR status fetcher and daily cache for the Shared RSI Community RFC pages
 * (`request-for-comments`).
 *
 * Optimization contract:
 * - Merged PRs (`status === "merged"` with timestamps populated) are immutable and are never
 *   queried again on subsequent refreshes.
 * - Open/draft PRs are refreshed at most once every 24 hours (`MAX_AGE_MS = 24 * 60 * 60 * 1000`)
 *   via a single batched GraphQL query using only the single `request-for-comments` label.
 * - When offline or unauthenticated, falls back to the cached or committed snapshot.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { RFC_LABEL } from "./labels.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const REPO_OWNER = "Prism-Shadow";
export const REPO_NAME = "penguin-harness-community";
export { RFC_LABEL };
export const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export const SEED_FILE = join(HERE, "..", "..", "src", "shared", "rfc-pr-status.json");
export const CACHE_FILE = join(
  HERE,
  "..",
  "..",
  "node_modules",
  ".cache",
  "community-rfcs",
  "pr-status.json",
);

const RFC_DOC_PATH = /^rfcs\/RFC-\d+-.+\.md$/;

export function normalizePrStatus(state, isDraft) {
  if (state === "MERGED") return "merged";
  if (state === "CLOSED") return "closed";
  return isDraft ? "draft" : "open";
}

export function extractH1Title(raw) {
  return raw?.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? undefined;
}

function parseSemverTuple(ver) {
  const m =
    /^v(0|[1-9]\d*)\.(0|[1-9]\d*)(?:\.(0|[1-9]\d*))?(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/.exec(
      ver ?? "",
    );
  if (!m) return null;
  const major = Number(m[1]);
  const minor = Number(m[2]);
  const patch = Number(m[3] ?? "0");
  if (major === 0 && minor === 0 && patch === 0) return null;
  return { major, minor, patch, pre: m[4] ?? "" };
}

function comparePreRelease(preA, preB) {
  const partsA = preA.split(".");
  const partsB = preB.split(".");
  const len = Math.max(partsA.length, partsB.length);
  for (let i = 0; i < len; i += 1) {
    const idA = partsA[i];
    const idB = partsB[i];
    if (idA === undefined) return -1;
    if (idB === undefined) return 1;
    if (idA === idB) continue;
    const numA = /^(?:0|[1-9]\d*)$/.test(idA);
    const numB = /^(?:0|[1-9]\d*)$/.test(idB);
    if (numA && numB) return Number(idA) - Number(idB);
    if (numA) return -1;
    if (numB) return 1;
    return idA < idB ? -1 : 1;
  }
  return 0;
}

export function compareSemver(a, b) {
  const ta = parseSemverTuple(a);
  const tb = parseSemverTuple(b);
  if (!ta && !tb) return 0;
  if (!ta) return -1;
  if (!tb) return 1;
  const core = ta.major - tb.major || ta.minor - tb.minor || ta.patch - tb.patch;
  if (core !== 0) return core;
  if (!ta.pre && !tb.pre) return 0;
  if (!ta.pre && tb.pre) return 1;
  if (ta.pre && !tb.pre) return -1;
  return comparePreRelease(ta.pre, tb.pre);
}

/** Extract the highest SemVer `### vX.Y.Z` under `## Changes` or `## 变更记录`. */
export function extractRfcVersion(raw) {
  if (!raw) return undefined;
  const cleaned = raw.replace(/<!--[\s\S]*?-->/g, "");
  const changesMatch = /^##\s+(?:Changes|变更记录)\s*$/m.exec(cleaned);
  if (!changesMatch || changesMatch.index === undefined) return undefined;
  const afterChanges = cleaned.slice(changesMatch.index + changesMatch[0].length);
  const nextSectionIdx = afterChanges.search(/\n##\s+/);
  const changesBlock = nextSectionIdx >= 0 ? afterChanges.slice(0, nextSectionIdx) : afterChanges;
  const candidates = [];
  for (const m of changesBlock.matchAll(/^###\s+(\S+)\s*$/gm)) {
    if (m[1] && parseSemverTuple(m[1])) {
      candidates.push(m[1]);
    }
  }
  if (candidates.length === 0) return undefined;
  return candidates.sort(compareSemver).at(-1);
}

export function runGithubGraphql(query) {
  const out = execFileSync("gh", ["api", "graphql", "-f", `query=${query}`], {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
  const parsed = JSON.parse(out);
  if (parsed.errors?.length) {
    throw new Error(parsed.errors.map((e) => e.message).join("; "));
  }
  return parsed.data;
}

const PR_FIELDS = `
  number
  title
  url
  state
  isDraft
  baseRefName
  headRefOid
  createdAt
  mergedAt
  closedAt
  files(first: 100) {
    pageInfo {
      hasNextPage
      endCursor
    }
    nodes {
      path
    }
  }
`;

function fetchRemainingPrFiles(prNumber, startCursor, graphql) {
  const paths = [];
  let cursor = startCursor;
  for (let page = 0; page < 20 && cursor; page += 1) {
    const data = graphql(`{
  repository(owner: ${JSON.stringify(REPO_OWNER)}, name: ${JSON.stringify(REPO_NAME)}) {
    pullRequest(number: ${prNumber}) {
      files(first: 100, after: ${JSON.stringify(cursor)}) {
        pageInfo { hasNextPage endCursor }
        nodes { path }
      }
    }
  }
}`);
    const conn = data?.repository?.pullRequest?.files;
    for (const f of conn?.nodes ?? []) {
      if (f?.path) paths.push(f.path);
    }
    if (!conn?.pageInfo?.hasNextPage) break;
    cursor = conn.pageInfo.endCursor;
  }
  return paths;
}

function fetchBlobMetadata(items, graphql = runGithubGraphql) {
  if (items.length === 0) return new Map();
  const aliases = items
    .map(
      (item, idx) =>
        `b_${idx}: object(expression: ${JSON.stringify(`${item.oid}:${item.path}`)}) { ... on Blob { text } }`,
    )
    .join("\n    ");
  const query = `{
  repository(owner: ${JSON.stringify(REPO_OWNER)}, name: ${JSON.stringify(REPO_NAME)}) {
    ${aliases}
  }
}`;
  const data = graphql(query);
  const repo = data?.repository ?? {};
  const result = new Map();
  items.forEach((item, idx) => {
    const text = repo[`b_${idx}`]?.text;
    const h1 = extractH1Title(text);
    const version = extractRfcVersion(text);
    if (h1 || version) result.set(item.key, { title: h1, version });
  });
  return result;
}

export function hydratePrRecords(nodes, cachedByNumber, graphql = runGithubGraphql) {
  const blobRequests = [];
  const pendingNodes = [];

  for (const node of nodes) {
    if (!node || typeof node.number !== "number") continue;
    const status = normalizePrStatus(node.state, node.isDraft);
    const cached = cachedByNumber.get(node.number);
    const rawPaths = (node.files?.nodes ?? []).map((f) => f.path);
    if (node.files?.pageInfo?.hasNextPage && node.files.pageInfo.endCursor) {
      rawPaths.push(...fetchRemainingPrFiles(node.number, node.files.pageInfo.endCursor, graphql));
    }
    const rfcPaths = rawPaths.filter((p) => RFC_DOC_PATH.test(p));
    const base = {
      number: node.number,
      title: node.title,
      url: node.url,
      status,
      baseRefName: node.baseRefName,
      headRefOid: node.headRefOid,
      createdAt: node.createdAt ?? cached?.createdAt ?? null,
      mergedAt: node.mergedAt ?? null,
      closedAt: node.closedAt ?? null,
    };

    if (
      cached &&
      cached.headRefOid === node.headRefOid &&
      Array.isArray(cached.rfcs) &&
      (rfcPaths.length === 0 || cached.rfcs.length > 0)
    ) {
      pendingNodes.push({ ...base, rfcs: cached.rfcs });
      continue;
    }

    const ids = [...new Set(rfcPaths.map((p) => p.slice(5).replace(/\.zh\.md$|\.md$/, "")))].sort();
    for (const id of ids) {
      const enPath = `rfcs/${id}.md`;
      const zhPath = `rfcs/${id}.zh.md`;
      if (rfcPaths.includes(enPath)) {
        blobRequests.push({ key: `${node.number}:${id}:en`, oid: node.headRefOid, path: enPath });
      }
      if (rfcPaths.includes(zhPath)) {
        blobRequests.push({ key: `${node.number}:${id}:zh`, oid: node.headRefOid, path: zhPath });
      }
    }
    pendingNodes.push({ ...base, ids });
  }

  const metaByKey = fetchBlobMetadata(blobRequests, graphql);

  return pendingNodes
    .map((item) => {
      if (item.rfcs) return item;
      const { ids, ...record } = item;
      const rfcs = (ids ?? []).map((id) => {
        const number = id.match(/^RFC-\d+/)?.[0] ?? id;
        const enMeta = metaByKey.get(`${item.number}:${id}:en`);
        const zhMeta = metaByKey.get(`${item.number}:${id}:zh`);
        const title = enMeta?.title ?? `${number} ${id.replace(/^RFC-\d+-/, "")}`;
        const titleZh = zhMeta?.title;
        const version = enMeta?.version ?? zhMeta?.version;
        return {
          id,
          number,
          title,
          ...(titleZh ? { titleZh } : {}),
          ...(version ? { version } : {}),
        };
      });
      return { ...record, rfcs };
    })
    .sort((a, b) => a.number - b.number);
}

export function refreshRfcPrStatusCache({
  cache = null,
  now = Date.now(),
  force = false,
  seedAll = false,
  graphql = runGithubGraphql,
} = {}) {
  const hasCache = Boolean(cache && Array.isArray(cache.prs) && cache.prs.length > 0);
  if (hasCache && !force && !seedAll && cache.updatedAt) {
    const age = now - Date.parse(cache.updatedAt);
    if (Number.isFinite(age) && age >= 0 && age < MAX_AGE_MS) {
      return { cache, fetched: false };
    }
  }

  const existingPrs = hasCache ? cache.prs : [];
  const cachedByNumber = new Map(existingPrs.map((p) => [p.number, p]));

  if (!hasCache || seedAll) {
    const nodes = [];
    let cursor = null;
    for (let page = 0; page < 50; page += 1) {
      const after = cursor ? `, after: ${JSON.stringify(cursor)}` : "";
      const data = graphql(`{
  repository(owner: ${JSON.stringify(REPO_OWNER)}, name: ${JSON.stringify(REPO_NAME)}) {
    pullRequests(states: [OPEN, MERGED, CLOSED], labels: [${JSON.stringify(RFC_LABEL)}], first: 100, orderBy: {field: CREATED_AT, direction: ASC}${after}) {
      pageInfo { hasNextPage endCursor }
      nodes { ${PR_FIELDS} }
    }
  }
}`);
      const conn = data?.repository?.pullRequests;
      nodes.push(...(conn?.nodes ?? []));
      if (!conn?.pageInfo?.hasNextPage) break;
      cursor = conn.pageInfo.endCursor;
    }
    const prs = hydratePrRecords(nodes, cachedByNumber, graphql);
    return {
      cache: { updatedAt: new Date(now).toISOString(), prs },
      fetched: true,
    };
  }

  const immutableMerged = existingPrs.filter(
    (p) => p.status === "merged" && typeof p.createdAt === "string",
  );
  const immutableNumbers = new Set(immutableMerged.map((p) => p.number));
  const previouslyOpen = existingPrs.filter(
    (p) => (p.status === "open" || p.status === "draft") && !immutableNumbers.has(p.number),
  );
  const previousClosed = existingPrs.filter(
    (p) => p.status === "closed" && !immutableNumbers.has(p.number),
  );

  const trackedAliases = previouslyOpen
    .map((p) => `pr_${p.number}: pullRequest(number: ${p.number}) { ${PR_FIELDS} }`)
    .join("\n    ");

  const data = graphql(`{
  repository(owner: ${JSON.stringify(REPO_OWNER)}, name: ${JSON.stringify(REPO_NAME)}) {
    openPrs: pullRequests(states: [OPEN], labels: [${JSON.stringify(RFC_LABEL)}], first: 100, orderBy: {field: CREATED_AT, direction: ASC}) {
      nodes { ${PR_FIELDS} }
    }
    mergedPrs: pullRequests(states: [MERGED], labels: [${JSON.stringify(RFC_LABEL)}], first: 100, orderBy: {field: CREATED_AT, direction: ASC}) {
      nodes { ${PR_FIELDS} }
    }
    ${trackedAliases}
  }
}`);

  const repo = data?.repository ?? {};
  const byNumber = new Map();
  for (const node of repo.openPrs?.nodes ?? []) {
    if (node && !immutableNumbers.has(node.number)) byNumber.set(node.number, node);
  }
  for (const node of repo.mergedPrs?.nodes ?? []) {
    if (node && !immutableNumbers.has(node.number) && !byNumber.has(node.number)) {
      byNumber.set(node.number, node);
    }
  }
  for (const p of previouslyOpen) {
    const node = repo[`pr_${p.number}`];
    if (node && !byNumber.has(node.number) && !immutableNumbers.has(node.number)) {
      byNumber.set(node.number, node);
    }
  }

  const refreshedRecords = hydratePrRecords([...byNumber.values()], cachedByNumber, graphql);
  const refreshedNumbers = new Set(refreshedRecords.map((r) => r.number));
  const keptClosed = previousClosed.filter((p) => !refreshedNumbers.has(p.number));

  const prs = [...immutableMerged, ...keptClosed, ...refreshedRecords].sort(
    (a, b) => a.number - b.number,
  );
  return {
    cache: { updatedAt: new Date(now).toISOString(), prs },
    fetched: true,
  };
}

function readJsonIfExists(file) {
  if (!existsSync(file)) return null;
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8"));
    return parsed && Array.isArray(parsed.prs) ? parsed : null;
  } catch {
    return null;
  }
}

export function loadRfcPrStatuses({
  cacheFile = CACHE_FILE,
  seedFile = SEED_FILE,
  now = Date.now(),
  force = false,
  offline = false,
  graphql = runGithubGraphql,
} = {}) {
  const seedNewer =
    existsSync(seedFile) &&
    existsSync(cacheFile) &&
    statSync(seedFile).mtimeMs >= statSync(cacheFile).mtimeMs;
  const cached = seedNewer
    ? (readJsonIfExists(seedFile) ?? readJsonIfExists(cacheFile))
    : (readJsonIfExists(cacheFile) ?? readJsonIfExists(seedFile));
  if (offline) {
    const offlineData = readJsonIfExists(seedFile) ?? readJsonIfExists(cacheFile);
    return offlineData ?? { updatedAt: new Date(now).toISOString(), prs: [] };
  }
  try {
    const { cache, fetched } = refreshRfcPrStatusCache({
      cache: cached,
      now,
      force,
      graphql,
    });
    if (fetched || !existsSync(cacheFile)) {
      mkdirSync(dirname(cacheFile), { recursive: true });
      writeFileSync(cacheFile, `${JSON.stringify(cache, null, 2)}\n`);
    }
    return cache;
  } catch {
    if (cached) return cached;
    return { updatedAt: new Date(now).toISOString(), prs: [] };
  }
}
