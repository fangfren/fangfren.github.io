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

  try {
    const saved = JSON.parse(localStorage.getItem(preferenceKey) || '{}');

    for (const [control, value] of [[width, saved.width], [size, saved.size]]) {
      if (Array.from(control.options).some(function (option) {
        return option.value === value;
      })) {
        control.value = value;
      }
    }
  } catch {
    // The controls also work when browser storage is unavailable.
  }

  applyPreferences();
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
}());
