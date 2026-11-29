/**
 * The single label that marks a pull request editing a community RFC document (`rfcs/RFC-*.md`).
 * Per-RFC labels (`RFC-NNNN`) are intentionally not created: each `request-for-comments` PR's
 * changed files already identify which RFC document(s) it touches.
 */

export const RFC_LABEL = "request-for-comments";

const RFC_DOC_PATH = /^rfcs\/(RFC-\d+)-.+\.md$/;

/** Distinct `RFC-NNNN` numbers among the paths a pull request edits, sorted. */
export function rfcNumbersInPaths(paths) {
  const numbers = new Set();
  for (const path of paths ?? []) {
    const match = RFC_DOC_PATH.exec(path);
    if (match?.[1]) numbers.add(match[1]);
  }
  return [...numbers].sort();
}

/**
 * The label(s) a pull request should carry, given the paths it changes: the existing
 * `request-for-comments` label whenever it touches an RFC document under `rfcs/`.
 */
export function rfcLabelsFor({ paths = [] } = {}) {
  return rfcNumbersInPaths(paths).length > 0 ? [RFC_LABEL] : [];
}
