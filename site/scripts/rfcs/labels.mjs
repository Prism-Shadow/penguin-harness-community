/**
 * Labels that tie pull requests to community RFC documents. Shared by the auto-labeling
 * workflow, the history backfill script, and the build-time PR status fetcher.
 *
 * - `request-for-comments`: a pull request that edits an RFC document (`rfcs/RFC-*.md`).
 * - `RFC-NNNN`: a pull request related to RFC-NNNN — either editing its document, or a
 *   follow-up / implementation pull request labeled `RFC-NNNN` (automatically when its title
 *   names an existing RFC, or manually by a maintainer).
 */

export const RFC_LABEL = "request-for-comments";
export const RFC_LABEL_COLOR = "1d76db";
export const RFC_NUMBER_LABEL_COLOR = "0e8a16";

const RFC_DOC_PATH = /^rfcs\/(RFC-\d+)-.+\.md$/;
const RFC_NUMBER_LABEL = /^RFC-\d{4,}$/;
const RFC_NUMBER_IN_TEXT = /\bRFC-(\d{4,})\b/gi;

/** Whether a label name is a per-RFC label (`RFC-0003`). */
export function isRfcNumberLabel(name) {
  return RFC_NUMBER_LABEL.test(name);
}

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
 * Labels a pull request should carry, given the paths it changes and (optionally) its title
 * matched against known RFC numbers.
 */
export function rfcLabelsFor({ paths = [], title = "", existingNumbers } = {}) {
  const docNumbers = rfcNumbersInPaths(paths);
  const labels = new Set(docNumbers);
  if (docNumbers.length > 0) labels.add(RFC_LABEL);

  if (title) {
    for (const match of title.matchAll(RFC_NUMBER_IN_TEXT)) {
      const number = `RFC-${match[1]}`;
      if (!existingNumbers || existingNumbers.has(number)) labels.add(number);
    }
  }
  return [...labels].sort();
}
