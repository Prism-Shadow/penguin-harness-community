import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

test("syncs Issue authors independently of claimants and body fields", () => {
  const dir = mkdtempSync(join(tmpdir(), "quest-authors-"));
  try {
    mkdirSync(join(dir, "community"));
    writeFileSync(join(dir, "community/tasks.yaml"), "max_concurrent_claims_per_user: 4\ntasks:\n");
    const body = "### Title (English)\n\nExample task\n\n### Description (English)\n\nExample description.\n\n### Author\n\nforged-user\n";
    const now = new Date().toISOString();
    const fixture = [
      { number: 101, user: { login: "lzh368", html_url: "https://github.com/lzh368" }, comments: 1 },
      { number: 102, user: { login: "hiyouga", html_url: "https://github.com/hiyouga" }, comments: 0 },
      { number: 103, user: { login: "github-actions[bot]", html_url: "https://github.com/apps/github-actions" }, comments: 0 },
    ].map((issue) => ({ ...issue, body, state: "open", created_at: now, updated_at: now }));
    writeFileSync(join(dir, "issues.json"), JSON.stringify(fixture));
    writeFileSync(join(dir, "mock-github.mjs"), `
      import { readFileSync } from "node:fs";
      const issues = JSON.parse(readFileSync(new URL("./issues.json", import.meta.url), "utf8"));
      globalThis.fetch = async (input, options = {}) => {
        if (options.method && options.method !== "GET") throw new Error("Unexpected GitHub mutation");
        const url = new URL(input);
        let result;
        if (url.pathname.endsWith("/issues")) result = issues;
        else if (url.pathname.endsWith("/issues/101/comments")) {
          result = [{ body: "/claim", user: { login: "contributor" }, created_at: ${JSON.stringify(now)} }];
        } else throw new Error("Unexpected request: " + url.pathname);
        return new Response(JSON.stringify(result), { status: 200 });
      };
    `);
    const env = { ...process.env, GITHUB_REPOSITORY: "Prism-Shadow/penguin-harness-community" };
    delete env.GH_TOKEN;
    delete env.GITHUB_TOKEN;
    const script = fileURLToPath(new URL("./community-agent-sync.mjs", import.meta.url));
    execFileSync(process.execPath, ["--import", join(dir, "mock-github.mjs"), script, "--sync", "--out", "out"], { cwd: dir, env });
    const { tasks } = JSON.parse(readFileSync(join(dir, "out/quests.json"), "utf8"));
    assert.equal(tasks.length, 3);
    assert.equal(tasks[0].author, "lzh368");
    assert.equal(tasks[0].assignee, "contributor");
    assert.equal(tasks[0].status, "in_progress");
    assert.equal(tasks[1].author, "hiyouga");
    assert.equal(tasks[1].assignee, null);
    assert.equal(tasks[2].author, "github-actions[bot]");
    const yaml = readFileSync(join(dir, "out/tasks.yaml"), "utf8");
    assert.ok(yaml.includes('author: "lzh368"'));
    assert.ok(yaml.includes('author: "github-actions[bot]"'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("retains the original author when repairing and creating recurring copies", () => {
  const dir = mkdtempSync(join(tmpdir(), "recurring-quest-author-"));
  try {
    mkdirSync(join(dir, "community"));
    writeFileSync(join(dir, "community/tasks.yaml"), "max_concurrent_claims_per_user: 4\ntasks:\n");
    const fixturePath = join(dir, "issues.json");
    const now = new Date().toISOString();
    const makeBody = (title, assignee) =>
      `### Title (English)\n\n${title}\n\n### Recurring Task\n\ntrue\n\n### Status\n\n${assignee ? "in_progress" : "open"}\n\n### Assignee\n\n${assignee || "_No response_"}\n`;
    const issue = (number, login, body) => ({
      number, user: { login }, body, comments: 0, state: "open", created_at: now, updated_at: now,
    });
    const original = issue(125, "Yu-Yang-Li", makeBody("Recurring evaluation", "first-claimant"));
    const legacyCopy = issue(126, "github-actions[bot]", makeBody("Recurring evaluation", null));
    const writeIssues = (issues) => writeFileSync(fixturePath, JSON.stringify(issues));
    const readIssues = () => JSON.parse(readFileSync(fixturePath, "utf8"));
    writeIssues([original, legacyCopy]);

    writeFileSync(join(dir, "mock-github.mjs"), `
      import { readFileSync, writeFileSync } from "node:fs";
      const path = new URL("./issues.json", import.meta.url);
      const issues = JSON.parse(readFileSync(path, "utf8"));
      globalThis.fetch = async (input, options = {}) => {
        const pathname = new URL(input).pathname;
        let result;
        if (pathname.endsWith("/issues") && options.method === "POST") {
          result = { ...issues[1], number: 127, body: JSON.parse(options.body).body };
          issues.push(result);
        } else if (pathname.endsWith("/issues")) {
          result = process.env.ONLY_LATEST_ISSUE ? issues.slice(-1) : issues;
        } else {
          const number = Number(pathname.split("/").pop());
          result = issues.find((issue) => issue.number === number);
          if (!result) throw new Error("Unexpected request: " + pathname);
          if (options.method === "PATCH") result.body = JSON.parse(options.body).body;
        }
        if (options.method) writeFileSync(path, JSON.stringify(issues));
        return new Response(JSON.stringify(result), { status: 200 });
      };
    `);
    const script = fileURLToPath(new URL("./community-agent-sync.mjs", import.meta.url));
    const sync = (onlyLatestIssue = "") => {
      execFileSync(process.execPath, ["--import", join(dir, "mock-github.mjs"), script, "--sync", "--out", "out"], {
        cwd: dir,
        env: { ...process.env, GH_TOKEN: "mock-token", ONLY_LATEST_ISSUE: onlyLatestIssue },
      });
      return JSON.parse(readFileSync(join(dir, "out/quests.json"), "utf8")).tasks;
    };

    const pending = sync();
    assert.equal(pending.length, 2);
    assert.equal(pending[1].author, "Yu-Yang-Li");
    assert.match(readIssues()[1].body, /<!-- recurring-task-source: #125 -->/);

    const [source, copy] = readIssues();
    copy.body = copy.body
      .replace("### Status\n\nopen", "### Status\n\nin_progress")
      .replace("### Assignee\n\n_No response_", "### Assignee\n\n@second-claimant");
    writeIssues([source, copy]);
    const cloned = sync();
    assert.equal(cloned.length, 3);
    assert.equal(cloned[2].issue_number, 127);
    assert.equal(cloned[2].status, "open");
    assert.equal(cloned[2].author, "Yu-Yang-Li");
    assert.match(readIssues()[2].body, /<!-- recurring-task-source: #125 -->/);

    const [savedSource, savedCopy, newest] = readIssues();
    savedSource.body = makeBody("Renamed recurring evaluation", "first-claimant");
    writeIssues([savedSource, savedCopy, newest]);
    assert.equal(sync("1")[0].author, "Yu-Yang-Li");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("allows up to 4 concurrent in_progress claims per user and resets the 5th to open", () => {
  const dir = mkdtempSync(join(tmpdir(), "quest-claim-cap-"));
  try {
    mkdirSync(join(dir, "community"));
    writeFileSync(join(dir, "community/tasks.yaml"), "max_concurrent_claims_per_user: 4\ntasks:\n");
    const now = new Date().toISOString();
    const makeTaskIssue = (number, assignee = "Nhckdvrl") => ({
      number,
      user: { login: "lzh368" },
      state: "open",
      comments: 0,
      created_at: now,
      updated_at: now,
      body: [
        "### Domain", "", "Algorithm", "",
        "### Status", "", "in_progress", "",
        "### Assignee", "", `@${assignee}`, "",
        "### Title (English)", "", `Task #${number}`, "",
        "### Description (English)", "", `Description for #${number}`, "",
      ].join("\n"),
    });
    const fixture = [71, 74, 120, 121, 133].map((n) => makeTaskIssue(n));
    writeFileSync(join(dir, "issues.json"), JSON.stringify(fixture));
    writeFileSync(join(dir, "mock-github.mjs"), `
      import { readFileSync } from "node:fs";
      const issues = JSON.parse(readFileSync(new URL("./issues.json", import.meta.url), "utf8"));
      globalThis.fetch = async (input) => {
        const pathname = new URL(input).pathname;
        if (pathname.endsWith("/issues")) return new Response(JSON.stringify(issues), { status: 200 });
        throw new Error("Unexpected request: " + pathname);
      };
    `);
    const env = { ...process.env, GITHUB_REPOSITORY: "Prism-Shadow/penguin-harness-community" };
    delete env.GH_TOKEN;
    delete env.GITHUB_TOKEN;
    const script = fileURLToPath(new URL("./community-agent-sync.mjs", import.meta.url));
    execFileSync(process.execPath, ["--import", join(dir, "mock-github.mjs"), script, "--sync", "--out", "out"], { cwd: dir, env });
    const { max_concurrent_claims_per_user, tasks } = JSON.parse(readFileSync(join(dir, "out/quests.json"), "utf8"));
    assert.equal(max_concurrent_claims_per_user, 4);
    const byNum = new Map(tasks.map((t) => [t.issue_number, t]));
    assert.equal(byNum.get(71).status, "in_progress");
    assert.equal(byNum.get(74).status, "in_progress");
    assert.equal(byNum.get(120).status, "in_progress");
    assert.equal(byNum.get(121).status, "in_progress");
    assert.equal(byNum.get(133).status, "open");
    assert.equal(byNum.get(133).assignee, null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
