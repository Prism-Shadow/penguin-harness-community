/**
 * Vite plugin exposing `virtual:community-rfc-prs`: GitHub PR status records for all
 * `request-for-comments` / `RFC-NNNN` PRs, cached locally for 24 hours with offline fallback to
 * the committed snapshot (`src/shared/rfc-pr-status.json`).
 */
import { loadRfcPrStatuses } from "./rfcs/pr-status.mjs";

const VIRTUAL_ID = "virtual:community-rfc-prs";
const RESOLVED_ID = `\0${VIRTUAL_ID}`;

export function rfcPrStatusPlugin() {
  let cachedModule;
  return {
    name: "community:rfcs",
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : null;
    },
    load(id) {
      if (id !== RESOLVED_ID) return null;
      if (cachedModule) return cachedModule;
      const offline =
        process.env.COMMUNITY_RFCS_OFFLINE === "1" || process.env.VITEST === "true";
      const force = process.env.COMMUNITY_RFCS_REFRESH === "1";
      const data = loadRfcPrStatuses({ offline, force });
      cachedModule = [
        `export const updatedAt = ${JSON.stringify(data.updatedAt)};`,
        `export const prs = ${JSON.stringify(data.prs)};`,
        `export default ${JSON.stringify(data)};`,
      ].join("\n");
      return cachedModule;
    },
  };
}
