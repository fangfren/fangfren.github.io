'use strict';

(function () {
  const controls = document.querySelector('[data-reading-preferences]');
  const width = controls.querySelector('[data-reading-width]');
  const size = controls.querySelector('[data-reading-size]');
  const preferenceKey = 'renff-reading-preferences';

  function applyPreferences() {
    document.body.dataset.readingWidth = width.value;
    document.body.dataset.readingSize = size.value;
  }

  function restorePreferences() {
    try {
      const saved = JSON.parse(localStorage.getItem(preferenceKey) || '{}');

      for (const [control, value] of [[width, saved?.width], [size, saved?.size]]) {
        control.value = Array.from(control.options).some(option => option.value === value)
          ? value : control.options[0].value;
      }
    } catch {
      // The controls still work when browser storage is unavailable.
    }
    applyPreferences();
  }

  restorePreferences();
  window.addEventListener('pageshow', event => {
    if (event.persisted) restorePreferences();
  });
  window.addEventListener('storage', event => {
    if (event.key === preferenceKey || event.key === null) restorePreferences();
  });
  controls.hidden = false;
  controls.addEventListener('change', function () {
    applyPreferences();

    try {
      localStorage.setItem(preferenceKey, JSON.stringify({ width: width.value, size: size.value }));
    } catch {
      // The new settings still apply to the current article.
    }
  });

  const share = document.querySelector('[data-share-article]');
  const shareStatus = document.querySelector('[data-share-status]');
  const shareUrl = document.querySelector('[data-share-url]');
  const canonical = document.querySelector('link[rel="canonical"]').href;
  const blogLinks = document.querySelectorAll('[data-return-to-blog]');

  if (document.referrer && blogLinks.length) {
    const from = new URL(document.referrer);
    const blog = new URL(blogLinks[0].href);
    const siteRoot = new URL('.', blog);
    if (from.origin === blog.origin && (from.pathname === blog.pathname || from.pathname === siteRoot.pathname)) {
      blog.pathname = from.pathname;
      blog.search = from.search;
      for (const link of blogLinks) link.href = blog.href;
    }
  }

  share.hidden = false;

  share.addEventListener('click', async function () {
    const data = { title: document.querySelector('.blog-article-title').textContent, url: canonical };
    shareStatus.textContent = '';
    shareUrl.hidden = true;

    if (navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch (error) {
        if (error.name === 'AbortError') {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(canonical);
      shareStatus.textContent = '本文链接已复制。';
    } catch {
      shareStatus.textContent = '可手动复制本文链接。';
      shareUrl.value = canonical;
      shareUrl.hidden = false;
      shareUrl.select();
    }
  });

  const article = document.querySelector('.blog-article');
  const sections = article.querySelectorAll(':is(h2, h3)[id]');
  if (!sections.length) return;

  const status = document.createElement('span');
  status.className = 'sr-only';
  status.setAttribute('role', 'status');
  article.appendChild(status);

  const manualLink = document.createElement('input');
  manualLink.className = 'article-share-url article-section-url';
  manualLink.setAttribute('aria-label', '小节链接');
  manualLink.readOnly = true;
  manualLink.addEventListener('blur', () => manualLink.remove());

  for (const section of sections) {
    const link = document.createElement('a');
    link.className = 'article-section-link';
    link.setAttribute('aria-label', '复制「' + section.textContent.trim() + '」的小节链接');
    link.title = '复制小节链接';
    link.href = '#' + encodeURIComponent(section.id);
    for (const name of ['link-outline', 'checkmark-outline']) {
      const icon = document.createElement('ion-icon');
      icon.setAttribute('name', name);
      icon.setAttribute('aria-hidden', 'true');
      link.appendChild(icon);
    }
    section.appendChild(link);
  }

  let copiedLink;
  let resetLink;
  article.addEventListener('click', async event => {
    const link = event.target.closest('.article-section-link');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();

    const url = new URL(canonical);
    url.hash = link.hash;
    status.textContent = '';

    try {
      await navigator.clipboard.writeText(url.href);
      clearTimeout(resetLink);
      if (copiedLink) delete copiedLink.dataset.copied;
      copiedLink = link;
      copiedLink.dataset.copied = '';
      status.textContent = '已复制小节链接。';
      resetLink = setTimeout(() => {
        delete copiedLink.dataset.copied;
        copiedLink = null;
      }, 1800);
    } catch {
      status.textContent = '可手动复制小节链接。';
      manualLink.value = url.href;
      link.parentElement.after(manualLink);
      manualLink.focus({ preventScroll: true });
      manualLink.select();
    }
  });
}());
