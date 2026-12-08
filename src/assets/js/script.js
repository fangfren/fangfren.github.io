'use strict';

const homeQuotes = [
  { text: '千里之行，始于足下。', source: '老子《道德经》' },
  { text: '认识你自己。', source: '德尔斐箴言' },
  { text: '未经审视的人生不值得过。', source: '柏拉图《苏格拉底的申辩》' },
  { text: '凡不能毁灭我的，必使我更强大。', source: '尼采《偶像的黄昏》' },
  { text: '知之为知之，不知为不知，是知也。', source: '《论语·为政》' },
  { text: '山重水复疑无路，柳暗花明又一村。', source: '陆游《游山西村》' },
  { text: '不积跬步，无以至千里。', source: '荀子《劝学》' },
  { text: '凡是过往，皆为序章。', source: '莎士比亚《暴风雨》' },
  { text: '知足不辱，知止不殆。', source: '老子《道德经》' },
  { text: '路漫漫其修远兮，吾将上下而求索。', source: '屈原《离骚》' },
  { text: '行到水穷处，坐看云起时。', source: '王维《终南别业》' },
  { text: '明月松间照，清泉石上流。', source: '王维《山居秋暝》' },
  { text: '纸上得来终觉浅，绝知此事要躬行。', source: '陆游《冬夜读书示子聿》' },
  { text: '人生到处知何似，应似飞鸿踏雪泥。', source: '苏轼《和子由渑池怀旧》' },
  { text: '回首向来萧瑟处，归去，也无风雨也无晴。', source: '苏轼《定风波》' },
  { text: '苟日新，日日新，又日新。', source: '《礼记·大学》' },
  { text: '学而不思则罔，思而不学则殆。', source: '《论语·为政》' },
  { text: '知者不惑，仁者不忧，勇者不惧。', source: '《论语·子罕》' },
  { text: '博学之，审问之，慎思之，明辨之，笃行之。', source: '《礼记·中庸》' },
  { text: '操千曲而后晓声，观千剑而后识器。', source: '刘勰《文心雕龙·知音》' },
  { text: '问渠那得清如许？为有源头活水来。', source: '朱熹《观书有感·其一》' },
  { text: '潮平两岸阔，风正一帆悬。', source: '王湾《次北固山下》' },
  { text: '海内存知己，天涯若比邻。', source: '王勃《送杜少府之任蜀州》' },
  { text: '采菊东篱下，悠然见南山。', source: '陶渊明《饮酒·其五》' },
  { text: '如果我看得更远，那是因为我站在巨人的肩膀上。', source: '牛顿致罗伯特·胡克的信' }
];
let homeQuote;

const homeBackdrop = document.querySelector('.home-backdrop');
const homeWallpaperImage = document.querySelector('[data-home-wallpaper]');
const homeWallpaperCredit = document.querySelector('[data-home-wallpaper-credit]');
const bingWallpaperEndpoint = 'https://bing.biturl.top/?resolution=1920&format=json&index=0&mkt=zh-CN';

function getSafeBingUrl(value, allowedPaths) {
  try {
    const bingUrl = new URL(value);
    const isBingHost = bingUrl.hostname === 'www.bing.com' || bingUrl.hostname === 'bing.com';

    if (bingUrl.protocol !== 'https:' || !isBingHost || !allowedPaths.includes(bingUrl.pathname)) {
      return '';
    }

    return bingUrl.href;
  } catch (error) {
    return '';
  }
}

function getSafeBingWallpaperUrl(value) {
  return getSafeBingUrl(value, ['/th']);
}

function getSafeBingCreditUrl(value) {
  return getSafeBingUrl(value, ['/search']);
}

function preloadImage(source) {
  return new Promise(function (resolve, reject) {
    const image = new Image();
    image.decoding = 'async';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('load', function () {
      resolve();
    }, { once: true });
    image.addEventListener('error', reject, { once: true });
    image.src = source;
  });
}

async function updateBingWallpaper() {
  if (!homeBackdrop || !homeWallpaperImage) {
    return;
  }

  try {
    const response = await fetch(bingWallpaperEndpoint, { cache: 'no-store' });

    if (!response.ok) {
      throw new Error('Bing wallpaper request failed');
    }

    const wallpaper = await response.json();
    const wallpaperUrl = getSafeBingWallpaperUrl(wallpaper.url);

    if (!wallpaperUrl) {
      throw new Error('Bing wallpaper URL is invalid');
    }

    await preloadImage(wallpaperUrl);

    homeWallpaperImage.src = wallpaperUrl;
    homeBackdrop.classList.add('has-bing-wallpaper');

    if (homeWallpaperCredit) {
      const creditUrl = getSafeBingCreditUrl(wallpaper.copyright_link) || 'https://www.bing.com/';
      homeWallpaperCredit.href = creditUrl;
      homeWallpaperCredit.textContent = wallpaper.copyright || '必应每日壁纸';
    }
  } catch (error) {
    homeBackdrop.classList.remove('has-bing-wallpaper');
  }
}

function updateHomeQuote() {
  if (homeQuote) return;

  try {
    const saved = sessionStorage.getItem('renff-home-quote');
    homeQuote = homeQuotes.find(quote => quote.text === saved);
  } catch {
    // A tab can still keep its quote in memory without browser storage.
  }

  if (!homeQuote) {
    homeQuote = homeQuotes[Math.floor(Math.random() * homeQuotes.length)];
    try {
      sessionStorage.setItem('renff-home-quote', homeQuote.text);
    } catch {}
  }
  document.querySelector('[data-home-quote]').textContent = homeQuote.text;
  document.querySelector('[data-home-quote-source]').textContent = homeQuote.source;
}

const avatarFlip = document.querySelector('.hero-avatar-flip');

if (avatarFlip) {
  avatarFlip.addEventListener('click', function () {
    const isFlipped = avatarFlip.classList.toggle('is-flipped');
    avatarFlip.setAttribute('aria-pressed', String(isFlipped));
  });
}

const rssModal = document.querySelector('[data-rss-modal]');
const rssOpenButtons = document.querySelectorAll('[data-rss-open]');
const rssCloseButtons = document.querySelectorAll('[data-rss-modal-close]');
const rssCloseButton = document.querySelector('.rss-modal-close');
let lastRssFocusedElement = null;

function openRssModal() {
  if (!rssModal) {
    return;
  }

  lastRssFocusedElement = document.activeElement;
  rssModal.classList.add('active');
  rssModal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('rss-modal-open');

  if (rssCloseButton) {
    rssCloseButton.focus();
  }
}

function closeRssModal() {
  if (!rssModal) {
    return;
  }

  rssModal.classList.remove('active');
  rssModal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('rss-modal-open');

  if (lastRssFocusedElement && document.contains(lastRssFocusedElement)) {
    lastRssFocusedElement.focus();
  }
}

rssOpenButtons.forEach(function (button) {
  button.addEventListener('click', openRssModal);
});

rssCloseButtons.forEach(function (button) {
  button.addEventListener('click', closeRssModal);
});

document.addEventListener('keydown', function (event) {
  if (event.key === 'Escape' && rssModal && rssModal.classList.contains('active')) {
    closeRssModal();
  }
});

const sidebar = document.querySelector('[data-sidebar]');
const sidebarButton = document.querySelector('[data-sidebar-btn]');

if (sidebar && sidebarButton) {
  sidebarButton.addEventListener('click', function () {
    const isActive = sidebar.classList.toggle('active');
    sidebarButton.setAttribute('aria-expanded', String(isActive));
  });
}

const blogList = document.querySelector('[data-blog-list]');
const blogEmpty = document.querySelector('[data-blog-empty]');
const blogTimeline = document.querySelector('[data-blog-timeline]');
const blogTimelineList = document.querySelector('[data-blog-timeline-list]');
const blogTimelinePanel = document.querySelector('[data-blog-timeline-panel]');
const blogTimelineToggle = document.querySelector('[data-blog-timeline-toggle]');
const blogTag = document.querySelector('[data-blog-tag]');
const blogSearchForm = document.querySelector('[data-blog-search]');
const blogSearchInput = blogSearchForm.elements.q;
const blogSearchStatus = document.querySelector('[data-blog-search-status]');
const clearBlogSearch = document.querySelector('[data-blog-clear-search]');
const blogReturnKey = 'renff-blog-return';
let blogItems;
let blogSearch;
let blogView;

function getBlogItems() {
  if (blogItems) return blogItems;

  const timelineEntries = new Map(Array.from(blogTimelineList.children, row => [
    row.firstElementChild.dataset.blogScrollTarget, row
  ]));
  blogItems = Array.from(blogList.children, row => {
    const link = row.firstElementChild;
    const slug = link.dataset.blogSlug;
    const titleNode = row.querySelector('.blog-item-title');
    const summaryNode = row.querySelector('.blog-text');
    const tagNodes = Array.from(row.querySelectorAll('.blog-card-tags li'));
    return {
      slug, row, link, titleNode, summaryNode, tagNodes,
      title: titleNode.textContent,
      summary: summaryNode.textContent,
      category: row.querySelector('.blog-category').textContent,
      tags: tagNodes.map(node => node.textContent),
      timeline: timelineEntries.get(slug)
    };
  });
  return blogItems;
}

function loadBlogSearch() {
  if (!blogSearch) {
    const moduleUrl = new URL(blogSearchForm.dataset.searchSrc, document.baseURI);
    blogSearch = import(moduleUrl.href).then(async search => {
      const bodyText = await search.loadArticleText(blogSearchForm.dataset.searchIndexSrc).catch(() => null);
      if (!bodyText) blogSearch = null;
      const items = getBlogItems().map(({ slug, title, summary, category, tags }) => ({
        slug, title, summary, details: bodyText?.[slug] || '', tags: [category, ...tags]
      }));
      return { ...search, find: search.createSearch(items), fullText: Boolean(bodyText) };
    }).catch(error => {
      blogSearch = null;
      throw error;
    });
  }
  return blogSearch;
}

function renderBlogView({ query, tag }, search) {
  const { matches, pattern } = search?.find(query) || {};
  const found = matches && new Map(matches.map(({ item }) => [item.slug, item]));
  let visibleCount = 0;

  for (const item of getBlogItems()) {
    const result = found?.get(item.slug);
    const show = (!tag || item.tags.includes(tag)) && (!found || Boolean(result));
    item.row.hidden = !show;
    item.timeline.hidden = !show;
    if (!show) continue;
    visibleCount += 1;

    if (result) {
      search.highlight(item.titleNode, item.title, pattern);
      search.highlight(item.summaryNode, search.excerpt(result, pattern), pattern);
      item.tagNodes.forEach((node, i) => search.highlight(node, item.tags[i], pattern));
    } else {
      item.titleNode.textContent = item.title;
      item.summaryNode.textContent = item.summary;
      item.tagNodes.forEach((node, i) => { node.textContent = item.tags[i]; });
    }
  }

  blogTimeline.hidden = visibleCount === 0;
  blogEmpty.hidden = visibleCount > 0;
  blogEmpty.textContent = query
    ? '没有匹配的文章，可以换个关键词或清除搜索。'
    : tag ? '这个标签下暂时没有文章。' : '还没有发布文章。';
  blogSearchStatus.textContent = query
    ? '找到 ' + visibleCount + ' 篇文章' + (search.fullText ? '' : ' · 当前搜索标题、摘要和标签')
    : '';
}

function restoreBlogScroll(state) {
  if (Number.isFinite(state?.scrollY)) {
    requestAnimationFrame(() => {
      if (document.body.dataset.page === 'blog') window.scrollTo({ top: state.scrollY, behavior: 'instant' });
    });
  }
}

async function showBlogView(returnState) {
  const params = new URLSearchParams(location.search);
  const query = (params.get('q') || '').slice(0, blogSearchInput.maxLength).trim();
  const tag = params.get('tag') || '';
  blogTag.value = tag;
  if (blogTag.selectedIndex === -1) blogTag.value = '';
  blogSearchInput.value = query;
  clearBlogSearch.hidden = !query;

  const view = { query, tag: blogTag.value };
  if (blogView?.query === query && blogView.tag === view.tag && !returnState) return;
  blogView = view;

  if (!query) {
    renderBlogView(view);
    restoreBlogScroll(returnState);
    return;
  }

  blogSearchStatus.textContent = '正在搜索…';
  try {
    const search = await loadBlogSearch();
    if (blogView !== view || document.body.dataset.page !== 'blog') return;
    renderBlogView(view, search);
    if (!search.fullText) blogView = null;
  } catch {
    if (blogView !== view || document.body.dataset.page !== 'blog') return;
    renderBlogView({ ...view, query: '' });
    blogView = null;
    blogSearchStatus.textContent = '暂时无法搜索，请重试。';
  }
  restoreBlogScroll(returnState);
}

function setBlogFilters(query, tag) {
  const url = new URL(location.href);
  if (query) url.searchParams.set('q', query);
  else url.searchParams.delete('q');
  if (tag) url.searchParams.set('tag', tag);
  else url.searchParams.delete('tag');
  if (url.href !== location.href) history.pushState(null, '', url);
  lastRouteUrl = location.href;
  showBlogView();
}

blogSearchForm.addEventListener('submit', event => {
  event.preventDefault();
  setBlogFilters(blogSearchInput.value.trim(), blogTag.value);
});
blogSearchInput.addEventListener('focus', () => {
  loadBlogSearch().catch(() => {});
});
blogSearchInput.addEventListener('input', () => {
  if (!blogSearchInput.value && !clearBlogSearch.hidden) setBlogFilters('', blogTag.value);
});
clearBlogSearch.addEventListener('click', () => {
  setBlogFilters('', blogTag.value);
  blogSearchInput.focus();
});
blogTag.addEventListener('change', () => {
  setBlogFilters(new URLSearchParams(location.search).get('q') || '', blogTag.value);
});

function setTimelineCollapsed(collapsed) {
  blogTimeline.classList.toggle('is-collapsed', collapsed);
  blogTimelineToggle.setAttribute('aria-expanded', String(!collapsed));
  blogTimelinePanel.setAttribute('aria-hidden', String(collapsed));
  blogTimelinePanel.toggleAttribute('inert', collapsed);
}

blogTimelineToggle.addEventListener('click', function () {
  setTimelineCollapsed(blogTimelineToggle.getAttribute('aria-expanded') === 'true');
});
blogTimelineList.addEventListener('click', function (event) {
  const button = event.target.closest('[data-blog-scroll-target]');
  if (!button) return;

  const card = getBlogItems().find(item => item.slug === button.dataset.blogScrollTarget)?.link;
  if (!card) return;

  card.focus({ preventScroll: true });
  card.scrollIntoView({ behavior: reduceMotion.matches ? 'instant' : 'smooth', block: 'center' });
  card.classList.remove('blog-post-highlight');
  requestAnimationFrame(() => card.classList.add('blog-post-highlight'));
  window.setTimeout(() => card.classList.remove('blog-post-highlight'), 1800);
});

function showBlogCoverFallback(image) {
  const banner = image.closest('.blog-banner-box');
  const marker = document.createElement('span');
  marker.className = 'blog-banner-marker';
  marker.textContent = banner.closest('[data-blog-slug]').querySelector('.blog-category').textContent;
  banner.classList.add('blog-banner-fallback');
  image.replaceWith(marker);
}

blogList.addEventListener('error', event => {
  if (event.target.matches('.blog-banner-box img')) showBlogCoverFallback(event.target);
}, true);
for (const image of blogList.querySelectorAll('img')) {
  if (image.complete && image.currentSrc && !image.naturalWidth) showBlogCoverFallback(image);
}

function takeBlogReturnState() {
  try {
    const saved = sessionStorage.getItem(blogReturnKey);
    sessionStorage.removeItem(blogReturnKey);
    const state = JSON.parse(saved);
    return state?.url === location.pathname + location.search + '#blog' ? state : null;
  } catch {
    return null;
  }
}

blogList.addEventListener('click', function (event) {
  const card = event.target.closest('[data-blog-slug]');
  if (!card || event.defaultPrevented || event.button !== 0 ||
    event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  try {
    sessionStorage.setItem(blogReturnKey, JSON.stringify({
      url: location.pathname + location.search + '#blog',
      collapsed: blogTimeline.classList.contains('is-collapsed'),
      scrollY: window.scrollY
    }));
  } catch {
    // Links and the current search still work without browser storage.
  }
});
window.addEventListener('pageshow', function (event) {
  if (event.persisted && document.body.dataset.page === 'blog') takeBlogReturnState();
});

const copyButtons = document.querySelectorAll('[data-copy-value]');

function copyText(value) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(value);
  }

  return new Promise(function (resolve, reject) {
    const input = document.createElement('textarea');
    input.value = value;
    input.setAttribute('readonly', '');
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();

    try {
      const copied = document.execCommand('copy');
      input.remove();
      copied ? resolve() : reject(new Error('Copy command failed'));
    } catch (error) {
      input.remove();
      reject(error);
    }
  });
}

function setCopyButtonState(button, copied) {
  const iconElement = button.querySelector('ion-icon');
  const labelElement = button.querySelector('span');

  button.classList.toggle('is-copied', copied);

  if (iconElement && window.RenffIcons) {
    iconElement.replaceChildren(window.RenffIcons.create(copied ? 'checkmark-outline' : 'copy-outline'));
  }

  if (labelElement) {
    labelElement.textContent = copied ? '已复制' : '复制地址';
  }
}

copyButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    copyText(button.dataset.copyValue).then(function () {
      setCopyButtonState(button, true);
      window.clearTimeout(Number(button.dataset.copyResetTimer));
      button.dataset.copyResetTimer = String(window.setTimeout(function () {
        setCopyButtonState(button, false);
      }, 1800));
    }).catch(function () {
      const labelElement = button.querySelector('span');

      if (labelElement) {
        labelElement.textContent = '复制失败';
      }
    });
  });
});

const navigationLinks = document.querySelectorAll('[data-nav-link]');
const pages = document.querySelectorAll('[data-page]');
let lastRouteUrl;

function showPage(target, updateHash, returnState) {
  let targetExists = false;

  navigationLinks.forEach(function (link) {
    const isActive = link.dataset.navTarget === target;
    link.classList.toggle('active', isActive);
    targetExists = targetExists || isActive;
  });

  if (!targetExists) {
    return false;
  }

  const fromHomeSlide = target === 'blog' && homeSlide?.entering === true;
  finishHomePress(false);
  resetHomeSlide();
  pages.forEach(function (page) {
    const active = page.dataset.page === target;
    page.classList.toggle('active', active);
    page.classList.toggle('from-home-slide', active && fromHomeSlide);
  });

  document.body.dataset.page = target;

  if (updateHash) {
    const url = new URL(location.href);
    url.searchParams.delete('q');
    url.searchParams.delete('tag');
    if (target !== 'home' || url.hash) url.hash = target;
    if (url.href !== location.href) history.pushState(null, '', url);
  }

  lastRouteUrl = location.href;
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (target === 'blog') {
    if (returnState) setTimelineCollapsed(returnState.collapsed === true);
    showBlogView(returnState);
  } else {
    blogView = null;
  }
  if (target === 'home') {
    updateHomeQuote();
    scheduleHomeWallpaper();
  }
  return true;
}

function getRouteFromHash() {
  const [page = 'home', anchor] = location.hash.slice(1).split('/').filter(Boolean);

  if (page === 'portfolio') {
    window.location.replace('./projects.html');
    return { page: 'home' };
  }

  return { page: page === 'about' ? 'home' : page, anchor };
}

function showRoute(route, returnState) {
  if (!showPage(route.page, false, returnState)) {
    showPage('home', false);
    return;
  }

  const anchor = route.anchor && document.getElementById(route.anchor);
  if (anchor?.closest('article[data-page]')?.dataset.page === route.page) {
    anchor.focus({ preventScroll: true });
    anchor.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
}

navigationLinks.forEach(function (link) {
  link.addEventListener('click', function (event) {
    if (this.matches('[data-home-blog]') && event.detail && this === cancelledHomeClick) {
      event.preventDefault();
      cancelledHomeClick = null;
      return;
    }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (this.matches('[data-home-blog]')) enterBlog();
    else showPage(this.dataset.navTarget, true);
  });
});

function followBrowserHistory() {
  if (location.href === lastRouteUrl) return;
  const route = getRouteFromHash();
  if (route.page === 'blog' && document.body.dataset.page === 'blog' && !route.anchor) {
    lastRouteUrl = location.href;
    showBlogView();
  } else {
    showRoute(route);
  }
}

window.addEventListener('popstate', followBrowserHistory);
window.addEventListener('hashchange', followBrowserHistory);

const homePage = document.querySelector('.home-page');
const blogPage = document.querySelector('[data-page="blog"]');
const siteShell = homePage.parentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const homeSwipeThreshold = 84;
let homeDrag = null;
let homeSlide = null;
let homePress = null;
let cancelledHomeClick = null;
let wheelDistance = 0;
let lastWheelTime = 0;

function homeCanSlide() {
  return homePage.classList.contains('active') && homePage.getBoundingClientRect().bottom <= innerHeight + 3;
}

function beginHomeSlide() {
  const bottom = homePage.getBoundingClientRect().bottom;
  const edge = Math.max(1, Math.min(bottom, innerHeight));
  homeSlide = { edge, distance: 0, animations: [] };
  siteShell.style.setProperty('--home-slide-edge', edge + 'px');
  siteShell.style.setProperty('--home-slide-clip', Math.max(0, bottom - edge) + 'px');
  siteShell.style.setProperty('--home-slide-distance', '0px');
  homePage.classList.add('is-sliding');
  blogPage.inert = true;
  blogPage.classList.add('is-home-preview');
  return homeSlide;
}

function resetHomeSlide() {
  homeDrag = null;
  if (!homeSlide) return;

  for (const animation of homeSlide.animations) animation.cancel();
  homeSlide = null;
  homePage.classList.remove('is-sliding', 'is-settling', 'is-slide-ready');
  blogPage.classList.remove('is-home-preview');
  blogPage.inert = false;
  for (const property of ['--home-slide-edge', '--home-slide-clip', '--home-slide-distance']) {
    siteShell.style.removeProperty(property);
  }
}

function openBlog() {
  showPage('blog', true);
  document.getElementById('blog-title')?.focus({ preventScroll: true });
}

function settleHomeSlide(entering) {
  if (reduceMotion.matches || typeof homePage.animate !== 'function') {
    if (entering) openBlog();
    else resetHomeSlide();
    return;
  }

  const slide = homeSlide || beginHomeSlide();
  if (slide.settling) return;
  slide.settling = true;
  slide.entering = entering;
  homePage.classList.add('is-settling');

  const end = entering ? slide.edge : 0;
  const settings = { duration: entering ? 290 : 210, easing: 'cubic-bezier(.25, .8, .25, 1)', fill: 'forwards' };
  const animate = (element, offset) => element.animate([
    { transform: 'translateY(' + (offset - slide.distance) + 'px)' },
    { transform: 'translateY(' + (offset - end) + 'px)' }
  ], settings);
  slide.animations = [animate(homePage, 0), animate(blogPage, slide.edge)];

  Promise.all(slide.animations.map(animation => animation.finished)).then(() => {
    if (homeSlide !== slide) return;
    if (entering) openBlog();
    else resetHomeSlide();
  }, () => {});
}

function enterBlog() {
  if (homePage.classList.contains('active')) settleHomeSlide(true);
}

function startHomeDrag(event, point) {
  if (homeSlide?.settling || !homeCanSlide() || event.target.closest('a, button, input, [contenteditable]')) return;
  homeDrag = { x: point.clientX, y: point.clientY, id: point.pointerId ?? point.identifier, distance: 0 };
}

function moveHomeDrag(event, point) {
  if (!homeDrag || homeDrag.id !== (point.pointerId ?? point.identifier)) return;

  const vertical = homeDrag.y - point.clientY;
  const horizontal = Math.abs(homeDrag.x - point.clientX);
  if (horizontal > 18 && horizontal > Math.max(0, vertical)) {
    finishHomeDrag(false);
    return;
  }
  homeDrag.distance = Math.max(0, vertical);
  if (vertical > 8 || homeSlide) {
    if (event.cancelable) event.preventDefault();
    if (reduceMotion.matches) return;

    const slide = homeSlide || beginHomeSlide();
    slide.distance = Math.min(homeDrag.distance, slide.edge);
    siteShell.style.setProperty('--home-slide-distance', slide.distance + 'px');
    homePage.classList.toggle('is-slide-ready', slide.distance >= homeSwipeThreshold);
  }
}

function finishHomeDrag(activate) {
  const distance = homeDrag?.distance || 0;
  homeDrag = null;
  if (activate && distance >= homeSwipeThreshold) enterBlog();
  else if (homeSlide && !homeSlide.settling) settleHomeSlide(false);
}

function finishHomePress(cancelled, event) {
  if (!homePress || (event && homePress.id !== event.pointerId)) return;

  const { link, bounds } = homePress;
  homePress = null;
  link.classList.remove('is-pressed');
  if (!cancelled) return;

  cancelledHomeClick = link;
  if (reduceMotion.matches || typeof link.animate !== 'function') return;
  const x = event ? Math.sign(event.clientX - bounds.x - bounds.width / 2) * 2 : 0;
  const y = event ? Math.sign(event.clientY - bounds.y - bounds.height / 2) * 2 : 0;
  link.animate([
    { transform: 'scale(.97, .94)' },
    { transform: 'translate(' + x + 'px, ' + y + 'px) scale(1.045, 1.025)', offset: .38 },
    { transform: 'scale(.987, .995)', offset: .68 },
    { transform: 'none' }
  ], { duration: 310, easing: 'ease-out' });
}

function pressInside(event) {
  const bounds = homePress.bounds;
  return event.clientX >= bounds.left && event.clientX <= bounds.right
    && event.clientY >= bounds.top && event.clientY <= bounds.bottom;
}

homePage.addEventListener('pointerdown', function (event) {
  if (event.button !== 0 || !event.isPrimary) return;
  const link = event.target.closest('[data-home-blog]');
  if (link) {
    cancelledHomeClick = null;
    homePress = { link, id: event.pointerId, bounds: link.getBoundingClientRect() };
    link.classList.add('is-pressed');
  } else if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
    startHomeDrag(event, event);
  }
});
window.addEventListener('pointermove', function (event) {
  if (homePress?.id === event.pointerId && !pressInside(event)) finishHomePress(true, event);
  if (event.pointerType !== 'touch') moveHomeDrag(event, event);
});
window.addEventListener('pointerup', function (event) {
  if (homePress?.id === event.pointerId) finishHomePress(!pressInside(event), event);
  if (event.pointerType !== 'touch' && homeDrag?.id === event.pointerId) finishHomeDrag(true);
});
window.addEventListener('pointercancel', function (event) {
  finishHomePress(true, event);
  if (event.pointerType !== 'touch' && homeDrag?.id === event.pointerId) finishHomeDrag(false);
});
window.addEventListener('blur', () => {
  finishHomePress(true);
  if (homeDrag) finishHomeDrag(false);
});

homePage.addEventListener('touchstart', function (event) {
  if (event.touches.length !== 1) {
    if (homeDrag) finishHomeDrag(false);
    return;
  }
  startHomeDrag(event, event.touches[0]);
}, { passive: true });
homePage.addEventListener('touchmove', function (event) {
  if (event.touches.length === 1) moveHomeDrag(event, event.touches[0]);
}, { passive: false });
homePage.addEventListener('touchend', function () {
  if (homeDrag) finishHomeDrag(true);
});
homePage.addEventListener('touchcancel', function () {
  if (homeDrag) finishHomeDrag(false);
});
homePage.addEventListener('dragstart', function (event) {
  if (homeDrag || homePress) event.preventDefault();
});
homePage.addEventListener('wheel', function (event) {
  if (homeDrag || homeSlide || !homeCanSlide() || event.ctrlKey || event.deltaY <= Math.abs(event.deltaX)) return;

  const time = performance.now();
  if (time - lastWheelTime > 200) wheelDistance = 0;
  lastWheelTime = time;
  wheelDistance += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);

  if (wheelDistance >= 90) {
    wheelDistance = 0;
    enterBlog();
  }
}, { passive: true });

let wallpaperScheduled = false;
function scheduleHomeWallpaper() {
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (wallpaperScheduled || connection?.saveData || /2g/.test(connection?.effectiveType || '')) return;

  wallpaperScheduled = true;
  const load = () => {
    if (document.body.dataset.page === 'home') updateBingWallpaper();
    else wallpaperScheduled = false;
  };
  if (window.requestIdleCallback) window.requestIdleCallback(load, { timeout: 3500 });
  else window.setTimeout(load, 1800);
}

const initialRoute = getRouteFromHash();
showRoute(initialRoute, initialRoute.page === 'blog' ? takeBlogReturnState() : null);
