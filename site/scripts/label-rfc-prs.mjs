#!/usr/bin/env node
/**
 * Label every pull request that edits a community RFC document (`rfcs/RFC-*.md`) with
 * `request-for-comments` and its per-RFC labels (`RFC-NNNN`), then refresh the offline PR status
 * snapshot (`site/src/shared/rfc-pr-status.json` + local cache).
 *
 * Usage:
 *   node site/scripts/label-rfc-prs.mjs [--dry-run]
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import {
  RFC_LABEL,
  RFC_LABEL_COLOR,
  RFC_NUMBER_LABEL_COLOR,
  rfcLabelsFor,
} from "./rfcs/labels.mjs";
import {
  CACHE_FILE,
  refreshRfcPrStatusCache,
  REPO_NAME,
  REPO_OWNER,
  runGithubGraphql,
  SEED_FILE,
} from "./rfcs/pr-status.mjs";

const dryRun = process.argv.includes("--dry-run");
const repoSlug = `${REPO_OWNER}/${REPO_NAME}`;

function ensureLabel(name, existing) {
  if (existing.has(name)) return;
  existing.add(name);
  const isDoc = name === RFC_LABEL;
  if (dryRun) {
    console.log(`[dry-run] create label '${name}' on ${repoSlug}`);
    return;
  }
  execFileSync(
    "gh",
    [
      "label",
      "create",
      name,
      "--repo",
      repoSlug,
      "--color",
      isDoc ? RFC_LABEL_COLOR : RFC_NUMBER_LABEL_COLOR,
      "--description",
      isDoc ? "Pull request that edits an RFC document" : `Related to ${name}`,
    ],
    { stdio: "ignore" },
  );
}

function findRfcPrsToLabel() {
  let cursor = null;
  const toLabel = [];
  for (;;) {
    const after = cursor ? `, after: ${JSON.stringify(cursor)}` : "";
    const query = `{
      repository(owner: ${JSON.stringify(REPO_OWNER)}, name: ${JSON.stringify(REPO_NAME)}) {
        pullRequests(states: [OPEN, MERGED, CLOSED], first: 100, orderBy: {field: CREATED_AT, direction: DESC}${after}) {
          pageInfo { hasNextPage endCursor }
          nodes {
            number
            labels(first: 30) { nodes { name } }
            files(first: 100) { nodes { path } }
          }
        }
      }
    }`;
    const data = runGithubGraphql(query);
    const conn = data?.repository?.pullRequests;
    for (const pr of conn?.nodes ?? []) {
      const wanted = rfcLabelsFor({ paths: (pr.files?.nodes ?? []).map((f) => f.path) });
      const have = new Set((pr.labels?.nodes ?? []).map((l) => l.name));
      const missing = wanted.filter((label) => !have.has(label));
      if (missing.length > 0) toLabel.push({ number: pr.number, missing });
    }
    if (!conn?.pageInfo?.hasNextPage) break;
    cursor = conn.pageInfo.endCursor;
  }
  return toLabel.sort((a, b) => a.number - b.number);
}

const existing = new Set(
  JSON.parse(
    execFileSync("gh", ["label", "list", "--repo", repoSlug, "--limit", "500", "--json", "name"], {
      encoding: "utf8",
    }),
  ).map((label) => label.name),
);
const toLabel = findRfcPrsToLabel();
console.log(`[label-rfc-prs] ${repoSlug}: ${toLabel.length} pull requests to label`);

for (const { number, missing } of toLabel) {
  for (const label of missing) ensureLabel(label, existing);
  if (dryRun) {
    console.log(`[dry-run] add ${missing.join(", ")} to #${number}`);
    continue;
  }
  execFileSync(
    "gh",
    [
      "api",
      "-X",
      "POST",
      `repos/${repoSlug}/issues/${number}/labels`,
      ...missing.flatMap((l) => ["-f", `labels[]=${l}`]),
    ],
    { stdio: "ignore" },
  );
  console.log(`[label-rfc-prs] labeled #${number}: ${missing.join(", ")}`);
}

if (!dryRun) {
  const { cache } = refreshRfcPrStatusCache({ force: true, seedAll: true });
  mkdirSync(dirname(SEED_FILE), { recursive: true });
  writeFileSync(SEED_FILE, `${JSON.stringify(cache, null, 2)}\n`);
  mkdirSync(dirname(CACHE_FILE), { recursive: true });
  writeFileSync(CACHE_FILE, `${JSON.stringify(cache, null, 2)}\n`);
  console.log(
    `[label-rfc-prs] wrote ${cache.prs.length} PR status records to src/shared/rfc-pr-status.json`,
  );
}
