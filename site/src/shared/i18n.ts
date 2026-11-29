export type Locale = "en" | "zh";

export const LOCALES: Locale[] = ["en", "zh"];

export function localePath(locale: Locale, path: string): string {
  return locale === "zh" ? `/zh${path}` : path;
}

export function localeOf(pathname: string): Locale {
  return pathname === "/zh" || pathname.startsWith("/zh/") ? "zh" : "en";
}

export function stripLocale(pathname: string): string {
  return pathname.replace(/^\/zh(?=\/|$)/, "") || "/";
}

export const STRINGS = {
  en: {
    htmlLang: "en",
    siteTitle: "Shared RSI Community",
    description: "Shared RSI Community — RSI Benchmark × Evaluation × Algorithm",
    nav: {
      overview: "Overview",
      roadmap: "Roadmap",
      workflow: "Workflow",
      rfc: "RFCs",
      quests: "Quests",
      people: "People",
      github: "GitHub",
    },
    theme: { label: "Theme", light: "Light", dark: "Dark", system: "Follow system" },
    lang: { label: "Language", en: "English", zh: "中文", switch: "Switch to 中文" },
    docs: {
      title: "Community Docs",
      onThisPage: "On this page",
      previous: "Previous",
      next: "Next",
      edit: "Edit this page on GitHub",
      copy: "Copy Markdown",
      copied: "Copied",
      copyFailed: "Copy failed",
      markdown: "Open as Markdown",
      rfcMeta: {
        version: "Current version",
        updated: "Updated",
        prs: "Related PRs",
        noPrs: "None yet",
        kindRfc: "RFC",
        kindImplementation: "Implementation",
      },
      rfcIndex: {
        heading: "The RFCs",
        expandAll: "Expand all",
        collapseAll: "Collapse all",
        statusOpen: "Open PR",
        statusDraft: "Draft PR",
        notes: [
          "<strong>Pull Request</strong>: Each entry shows the <code>request-for-comments</code> PR carrying it (with GitHub's Merged, Open, or Draft status icon and <code>#PR</code>); merged RFCs in <code>rfcs/</code> link to their in-site page.",
          "<strong>Single source of truth</strong>: The tree above is generated at build time from <code>rfcs/</code> and labeled GitHub PR statuses.",
          "<strong>Labels, not hand-kept metadata</strong>: Each RFC page lists PRs labeled <code>request-for-comments</code> (editing the doc) or <code>RFC-NNNN</code> (implementing it), and dates the document by the last PR opened or merged into <code>main</code>.",
        ],
      },
    },
    search: {
      label: "Search",
      placeholder: "Search Roadmap, Workflows, and RFCs…",
      noMatch: "No match.",
      close: "Close",
      keys: { move: "Move", open: "Open", close: "Close" },
    },
    footer: {
      license: "Shared RSI Community is open source under the MIT License, by Prism Shadow.",
      licenseLink: "License",
    },
    externalLink: {
      title: "You're about to open an external link",
      body: "This link goes to a site outside Shared RSI Community and opens in a new tab:",
      cancel: "Cancel",
      open: "Open link",
    },
    wechatModal: {
      title: "Join RSI Community WeChat Group",
      subtitle: "Scan the QR code with WeChat to join",
      close: "Close",
    },
  },
  zh: {
    htmlLang: "zh-CN",
    siteTitle: "Shared RSI Community",
    description: "Shared RSI Community — RSI Benchmark × Evaluation × Algorithm",
    nav: {
      overview: "概览",
      roadmap: "路线图",
      workflow: "流程",
      rfc: "标准文件",
      quests: "任务板",
      people: "成员",
      github: "GitHub",
    },
    theme: { label: "主题", light: "亮色", dark: "暗色", system: "跟随系统" },
    lang: { label: "语言", en: "English", zh: "中文", switch: "切换到 English" },
    docs: {
      title: "社区文档",
      onThisPage: "本页目录",
      previous: "上一页",
      next: "下一页",
      edit: "在 GitHub 上编辑本页",
      copy: "复制 Markdown",
      copied: "已复制",
      copyFailed: "复制失败",
      markdown: "以 Markdown 打开",
      rfcMeta: {
        version: "当前版本",
        updated: "更新时间",
        prs: "相关 PR",
        noPrs: "暂无",
        kindRfc: "RFC",
        kindImplementation: "实现",
      },
      rfcIndex: {
        heading: "全部 RFC",
        expandAll: "全部展开",
        collapseAll: "全部折叠",
        statusOpen: "进行中 PR",
        statusDraft: "草稿 PR",
        notes: [
          "<strong>Pull Request</strong>：每篇 RFC 后附承载它的 <code>request-for-comments</code> PR（图标对应 GitHub PR 的 Merged、Open、Draft 状态，后接 <code>#PR</code>）；已合入 <code>rfcs/</code> 的文档点击标题进入站内正文。",
          "<strong>唯一索引</strong>：上方树图由 <code>rfcs/</code> 目录与带标签的 GitHub PR 状态在构建期自动生成。",
          "<strong>标签而非手写元数据</strong>：RFC 页面列出带 <code>request-for-comments</code>（修改该文档）或 <code>RFC-NNNN</code>（实现该 RFC）标签的 PR，更新时间取其中最近一次开启或合并到 <code>main</code> 的日期。",
        ],
      },
    },
    search: {
      label: "搜索",
      placeholder: "搜索 Roadmap、流程与 RFC…",
      noMatch: "没有匹配的内容。",
      close: "关闭",
      keys: { move: "移动", open: "打开", close: "关闭" },
    },
    footer: {
      license: "Shared RSI Community 由 Prism Shadow 开源，采用 MIT 许可证。",
      licenseLink: "许可证",
    },
    externalLink: {
      title: "即将打开外部链接",
      body: "这个链接指向 Shared RSI Community 之外的网站，会在新标签页中打开：",
      cancel: "取消",
      open: "继续打开",
    },
    wechatModal: {
      title: "加入 RSI 社区微信群",
      subtitle: "使用微信扫描下方二维码加入交流群",
      close: "关闭",
    },
  },
} as const;

export type Strings = (typeof STRINGS)[Locale];
