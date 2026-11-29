#!/usr/bin/env node
/**
 * Add the existing `request-for-comments` label to a pull request when it edits a community RFC
 * document (`rfcs/RFC-*.md`). Invoked by `.github/workflows/label-rfc-prs.yml`. Never creates
 * new labels and only adds `request-for-comments`.
 *
 * Usage:
 *   node site/scripts/label-rfc-pr.mjs --pr <number> [--repo <owner/name>] [--dry-run]
 */
import { execFileSync } from "node:child_process";
import { rfcLabelsFor } from "./rfcs/labels.mjs";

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

const pr = ghJson(["api", `repos/${repo}/pulls/${prNumber}`]);
const files = ghJson(["api", "--paginate", `repos/${repo}/pulls/${prNumber}/files`]);
const paths = files.map((file) => file.filename);

const wanted = rfcLabelsFor({ paths });
const have = new Set((pr.labels ?? []).map((l) => l.name));
const missing = wanted.filter((label) => !have.has(label));

if (missing.length === 0) {
  console.log(`[label-rfc-pr] #${prNumber}: nothing to add`);
  process.exit(0);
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
