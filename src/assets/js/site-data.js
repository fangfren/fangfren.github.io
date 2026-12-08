'use strict';

/*
 * 项目数据
 *
 * 项目卡片、站内搜索和独立项目页共用这份数据。
 * slug 必须唯一，并用于 projects.html#slug 锚点。
 */
window.RENFF_PROJECTS = [
  {
    slug: 'bigdog-woof-woof',
    title: 'BigDog Woof Woof',
    kicker: 'C / Windows shortcut tool',
    category: 'c',
    categoryLabel: 'C',
    year: '2026',
    status: '持续维护',
    role: '个人工具',
    featured: true,
    summary: '一个极轻量的 Windows Codex 完成提示音开关，无托盘、无常驻进程，通过桌面快捷方式快速开关。',
    description: '原生 C 程序，仅管理自己的 Codex Stop Hook；首次运行会创建桌面快捷方式和 Ctrl+Alt+B 快捷键，空闲资源占用为 0。',
    highlights: ['无托盘与常驻进程', '桌面快捷方式开关', 'Ctrl+Alt+B 快速切换'],
    cover: './assets/images/projects/project-bigdog.svg',
    coverAlt: 'BigDog Woof Woof 项目封面',
    demo: {
      audio: 'https://raw.githubusercontent.com/fangfren/BigDog-woof-woof/ace72c84898ad956dee1bf8fdfc4f728536a4ae2/assets/codex-complete.mp3'
    },
    repository: 'https://github.com/fangfren/BigDog-woof-woof',
    readme: 'https://github.com/fangfren/BigDog-woof-woof#readme',
    tags: ['C', 'Windows', 'Codex'],
    articleSlug: 'bigdog-woof-woof'
  },
  {
    slug: 'zotero-ai-organization',
    title: 'Zotero AI Organization',
    kicker: 'JavaScript / Zotero plugin',
    category: 'javascript',
    categoryLabel: 'JavaScript',
    year: '2026',
    status: '持续维护',
    role: '个人项目',
    featured: true,
    summary: '为 Zotero 增加内嵌 AI 对话，并调用本机 Codex CLI 辅助组织文献与关联说明文档。',
    description: '我把标签、笔记、AI 对话和关联文档放进 Zotero 的条目侧栏，打开同一篇文献就能接着整理。',
    highlights: ['右侧栏内嵌 AI 对话', '每篇文献独立多轮会话', 'README 导入与条目关联'],
    cover: './assets/images/projects/project-zotero-ai.svg',
    coverAlt: 'Zotero AI Organization 项目封面',
    demo: {
      before: './assets/images/projects/zotero-before.webp',
      after: './assets/images/projects/zotero-after.webp'
    },
    repository: 'https://github.com/fangfren/Zotero-ai-organization',
    readme: 'https://github.com/fangfren/Zotero-ai-organization#readme',
    tags: ['JavaScript', 'Zotero', 'Codex CLI']
  }
];
