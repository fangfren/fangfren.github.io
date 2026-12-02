'use strict';

(function () {
  const posts = window.RENFF_BLOG_POSTS || [];
  const projects = window.RENFF_PROJECTS || [];
  const input = document.querySelector('[data-search-page-input]');
  const status = document.querySelector('[data-search-page-status]');
  const results = document.querySelector('[data-search-page-results]');
  const query = (new URLSearchParams(location.search).get('q') || '').slice(0, input.maxLength).trim();
  input.value = query;

  if (!query) {
    status.textContent = '输入关键词，搜索文章或项目。';
    return;
  }

  const items = posts.map(post => ({
    title: post.title,
    summary: post.summary || '',
    details: post.searchText || '',
    tags: [post.category, ...(post.tags || [])],
    meta: ['文章', post.category, post.date, post.readingTime],
    url: post.url
  })).concat(projects.map(project => ({
    title: project.title,
    summary: project.summary || project.description || '',
    details: [project.description, ...(project.highlights || [])].filter(Boolean).join(' '),
    tags: [project.categoryLabel, ...(project.tags || [])],
    meta: ['项目', project.categoryLabel, project.year],
    url: './projects.html#' + project.slug
  })));

  const terms = Array.from(new Set(query.toLocaleLowerCase('zh-CN').split(/\s+/)));
  const matches = items.map(item => ({ item, score: score(item) }))
    .filter(result => result.score > 0)
    .sort((a, b) => b.score - a.score);

  status.textContent = matches.length ? '找到 ' + matches.length + ' 条结果' : '找不到与「' + query + '」匹配的内容。';

  function score(item) {
    const title = item.title.toLocaleLowerCase('zh-CN');
    const tags = item.tags.filter(Boolean).join(' ').toLocaleLowerCase('zh-CN');
    const summary = item.summary.toLocaleLowerCase('zh-CN');
    const details = item.details.toLocaleLowerCase('zh-CN');
    let total = 0;

    for (const term of terms) {
      const points = (title.includes(term) ? 10 : 0)
        + (tags.includes(term) ? 6 : 0)
        + (summary.includes(term) ? 4 : 0)
        + (details.includes(term) ? 1 : 0);
      if (!points) return 0;
      total += points;
    }
    return total;
  }

  function escapePattern(term) {
    return term.replace(/[^\p{L}\p{N}]/gu, character => {
      return '\\u{' + character.codePointAt(0).toString(16) + '}';
    });
  }

  const pattern = new RegExp(terms.slice().sort((a, b) => b.length - a.length).map(escapePattern).join('|'), 'giu');

  function emphasize(target, text) {
    let offset = 0;
    for (const match of text.matchAll(pattern)) {
      target.append(text.slice(offset, match.index));
      const mark = document.createElement('mark');
      mark.textContent = match[0];
      target.appendChild(mark);
      offset = match.index + match[0].length;
    }
    target.append(text.slice(offset));
  }

  function excerpt(item) {
    const found = item.details.match(pattern);
    if (item.summary.match(pattern) || !found) return item.summary;

    const position = item.details.toLocaleLowerCase('zh-CN').indexOf(found[0].toLocaleLowerCase('zh-CN'));
    const start = Math.max(0, position - 34);
    const end = Math.min(start + 155, item.details.length);
    return (start ? '…' : '') + item.details.slice(start, end) + (end < item.details.length ? '…' : '');
  }

  results.replaceChildren(...matches.map(({ item }) => {
    const row = document.createElement('li');
    const link = document.createElement('a');
    link.className = 'site-search-result';
    link.href = item.url;
    const title = document.createElement('strong');
    const meta = document.createElement('small');
    const summary = document.createElement('p');
    emphasize(title, item.title);
    emphasize(meta, item.meta.filter(Boolean).join(' · '));
    emphasize(summary, excerpt(item));
    link.append(title, meta, summary);
    row.appendChild(link);
    return row;
  }));
}());
