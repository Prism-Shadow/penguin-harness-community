import { prs as rfcPrRecords } from "virtual:community-rfc-prs";
import { docDescription, docFile, repoHref, type DocFile } from "./docs";
import { STRINGS, localePath, type Locale } from "./i18n";
import { buildRfcIndexRows, buildRfcTree, rfcTreeMarkdown } from "./rfcs";
import { ALL_RFCS, RFC_INDEX, docHref, docPath, type DocLink } from "./site";

export function docMarkdown(locale: Locale, doc: DocLink, page: DocFile): Response {
  const site = import.meta.env.SITE;
  let body = docBody(locale, doc, page);
  if (doc === RFC_INDEX) {
    const rows = buildRfcIndexRows(
      ALL_RFCS.filter((item) => item !== RFC_INDEX),
      locale,
      (item) => docHref(locale, item as DocLink),
      (item) => docFile(locale, item as DocLink).rawContent(),
      (item) => (locale === "zh" ? docFile("en", item as DocLink).rawContent() : undefined),
      rfcPrRecords,
    );
    const tree = buildRfcTree(rows, locale);
    const indexMd = rfcTreeMarkdown(tree, STRINGS[locale].docs.rfcIndex.heading, site);
    const headingIdx = body.search(/^##\s/m);
    body =
      headingIdx >= 0
        ? `${body.slice(0, headingIdx).trimEnd()}\n\n${indexMd}\n\n${body.slice(headingIdx)}`
        : `${body}\n\n${indexMd}`;
  }
  const source = new URL(localePath(locale, docPath(doc)), site);
  const description = docDescription(locale, doc, page);
  const lede = description ? `${description}\n\n` : "";
  const text = `# ${doc.title[locale]}\n\n${lede}Source: ${source}\n\n${body}\n`;
  return new Response(text, { headers: { "content-type": "text/markdown; charset=utf-8" } });
}

export function docBody(locale: Locale, doc: DocLink, page: DocFile): string {
  const site = import.meta.env.SITE;
  const source = doc.source[locale];
  return page
    .rawContent()
    .replace(/^# .*\n+/, "")
    .replace(/^\[(?:中文版|English)\]\([^)]*\.md\)\n+/m, "")
    .replace(/<figure class="flowchart">[\s\S]*?<\/figure>/g, flowchartAsText)
    .split(/(`[^`\n]*`)/)
    .map((part, index) =>
      index % 2
        ? part
        : part.replace(/\]\(([^)\s]+)\)/g, (_, href: string) =>
            href.startsWith("#") ? `](${href})` : `](${new URL(repoHref(locale, source, href), site).href})`,
          ),
    )
    .join("")
    .trim();
}

function flowchartAsText(figure: string): string {
  const items = [...figure.matchAll(/<li>(.*?)<\/li>/g)].map((match) =>
    match[1].replace(/<code>(.*?)<\/code>/g, "`$1`").replace(/<[^>]+>/g, ""),
  );
  return items.map((item, index) => `${index + 1}. ${item}`).join("\n");
}
