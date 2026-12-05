export async function loadArticleText(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Article search index is unavailable');
  return response.json();
}

export function createSearch(items) {
  const index = items.map(item => ({
    item,
    fields: [item.title, item.tags.filter(Boolean).join(' '), item.summary, item.details]
      .map(value => value.toLocaleLowerCase('zh-CN'))
  }));
  const weights = [10, 6, 4, 1];

  return function search(query) {
    const terms = [...new Set(query.toLocaleLowerCase('zh-CN').split(/\s+/).filter(Boolean))];
    if (!terms.length) return { matches: [], pattern: null };

    const matches = [];
    for (const { item, fields } of index) {
      let score = 0;
      for (const term of terms) {
        const points = fields.reduce((sum, field, i) => sum + (field.includes(term) ? weights[i] : 0), 0);
        if (!points) {
          score = 0;
          break;
        }
        score += points;
      }
      if (score) matches.push({ item, score });
    }
    matches.sort((first, second) => second.score - first.score);

    const alternatives = terms.sort((first, second) => second.length - first.length)
      .map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return { matches, pattern: new RegExp(alternatives.join('|'), 'giu') };
  };
}

export function highlight(target, text, pattern) {
  if (!pattern) {
    target.textContent = text;
    return;
  }

  const content = document.createDocumentFragment();
  let offset = 0;
  for (const match of text.matchAll(pattern)) {
    content.append(text.slice(offset, match.index));
    const mark = document.createElement('mark');
    mark.textContent = match[0];
    content.append(mark);
    offset = match.index + match[0].length;
  }
  content.append(text.slice(offset));
  target.replaceChildren(content);
}

export function excerpt(item, pattern) {
  if (item.summary.search(pattern) >= 0) return item.summary;

  const text = item.details;
  const match = text.matchAll(pattern).next().value;
  if (!match) return item.summary;

  const position = match.index;
  const nearStart = Math.max(0, position - 40);
  const sentenceStart = text.lastIndexOf('。', position) + 1;
  const start = Math.max(nearStart, sentenceStart);
  const end = Math.min(Math.max(start + 155, position + match[0].length), text.length);
  return (start ? '…' : '') + text.slice(start, end).trim() + (end < text.length ? '…' : '');
}

async function renderSearchPage(page) {
  const input = page.querySelector('[data-search-page-input]');
  const status = page.querySelector('[data-search-page-status]');
  const results = page.querySelector('[data-search-page-results]');
  const query = (new URLSearchParams(location.search).get('q') || '').slice(0, input.maxLength).trim();
  input.value = query;

  if (!query) {
    status.textContent = '输入关键词，搜索文章或项目。';
    return;
  }

  status.textContent = '正在搜索…';
  const bodyText = await loadArticleText(page.dataset.searchIndexSrc).catch(() => ({}));
  const items = (window.RENFF_BLOG_POSTS || []).map(post => ({
    title: post.title,
    summary: post.summary || '',
    details: bodyText[post.slug] || post.searchText || '',
    tags: [post.category, ...(post.tags || [])],
    meta: ['文章', post.category, post.date, post.readingTime],
    url: post.url
  })).concat((window.RENFF_PROJECTS || []).map(project => ({
    title: project.title,
    summary: project.summary || project.description || '',
    details: [project.description, ...(project.highlights || [])].filter(Boolean).join(' '),
    tags: [project.categoryLabel, ...(project.tags || [])],
    meta: ['项目', project.categoryLabel, project.year],
    url: './projects.html#' + project.slug
  })));

  const { matches, pattern } = createSearch(items)(query);
  status.textContent = matches.length ? '找到 ' + matches.length + ' 条结果' : '找不到与「' + query + '」匹配的内容。';

  results.replaceChildren(...matches.map(({ item }) => {
    const row = document.createElement('li');
    const link = document.createElement('a');
    link.className = 'site-search-result';
    link.href = item.url;
    const title = document.createElement('strong');
    const meta = document.createElement('small');
    const summary = document.createElement('p');
    highlight(title, item.title, pattern);
    highlight(meta, item.meta.filter(Boolean).join(' · '), pattern);
    highlight(summary, excerpt(item, pattern), pattern);
    link.append(title, meta, summary);
    row.appendChild(link);
    return row;
  }));
}

const searchPage = document.querySelector('[data-search-page]');
if (searchPage) renderSearchPage(searchPage);
