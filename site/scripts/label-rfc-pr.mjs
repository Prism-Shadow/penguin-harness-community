#!/usr/bin/env node
/**
 * Label one pull request with `request-for-comments` (when it edits an RFC document) and its
 * per-RFC labels (`RFC-NNNN`), creating any missing label first. Invoked by
 * `.github/workflows/label-rfc-prs.yml`.
 *
 * Usage:
 *   node site/scripts/label-rfc-pr.mjs --pr <number> [--repo <owner/name>] [--dry-run]
 */
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  isRfcNumberLabel,
  RFC_LABEL,
  RFC_LABEL_COLOR,
  RFC_NUMBER_LABEL_COLOR,
  rfcLabelsFor,
} from "./rfcs/labels.mjs";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

function arg(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const prNumber = Number(arg("--pr"));
if (!Number.isInteger(prNumber) || prNumber <= 0) {
  console.error("Usage: label-rfc-pr.mjs --pr <number> [--repo <owner/name>] [--dry-run]");
  process.exit(2);
}
const repo = arg("--repo") ?? process.env.GITHUB_REPOSITORY ?? "Prism-Shadow/penguin-harness-community";
const dryRun = process.argv.includes("--dry-run");

function ghJson(args) {
  return JSON.parse(execFileSync("gh", args, { encoding: "utf8" }));
}

function knownRfcNumbers(existingLabels) {
  const known = new Set();
  for (const name of existingLabels) {
    if (isRfcNumberLabel(name)) known.add(name);
  }
  for (const file of readdirSync(join(REPO_ROOT, "rfcs"))) {
    const match = /^(RFC-\d+)-/.exec(file);
    if (match?.[1]) known.add(match[1]);
  }
  return known;
}

const pr = ghJson(["api", `repos/${repo}/pulls/${prNumber}`]);
const files = ghJson(["api", "--paginate", `repos/${repo}/pulls/${prNumber}/files`]);
const paths = files.map((file) => file.filename);
const existingLabels = new Set(
  ghJson(["label", "list", "--repo", repo, "--limit", "500", "--json", "name"]).map((l) => l.name),
);

const wanted = rfcLabelsFor({
  paths,
  title: pr.title ?? "",
  existingNumbers: knownRfcNumbers(existingLabels),
});
const have = new Set((pr.labels ?? []).map((l) => l.name));
const missing = wanted.filter((label) => !have.has(label));

if (missing.length === 0) {
  console.log(`[label-rfc-pr] #${prNumber}: nothing to add`);
  process.exit(0);
}

for (const label of missing) {
  if (existingLabels.has(label)) continue;
  const isDoc = label === RFC_LABEL;
  if (dryRun) {
    console.log(`[dry-run] create label '${label}' on ${repo}`);
    continue;
  }
  execFileSync(
    "gh",
    [
      "label",
      "create",
      label,
      "--repo",
      repo,
      "--color",
      isDoc ? RFC_LABEL_COLOR : RFC_NUMBER_LABEL_COLOR,
      "--description",
      isDoc ? "Pull request that edits an RFC document" : `Related to ${label}`,
    ],
    { stdio: "ignore" },
  );
}

if (dryRun) {
  console.log(`[dry-run] add ${missing.join(", ")} to #${prNumber}`);
  process.exit(0);
}

// REST endpoint rather than `gh pr edit` to avoid Projects (classic) GraphQL deprecation errors.
execFileSync(
  "gh",
  [
    "api",
    "-X",
    "POST",
    `repos/${repo}/issues/${prNumber}/labels`,
    ...missing.flatMap((label) => ["-f", `labels[]=${label}`]),
  ],
  { stdio: "ignore" },
);
console.log(`[label-rfc-pr] #${prNumber}: added ${missing.join(", ")}`);
