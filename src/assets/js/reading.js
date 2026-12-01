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
}());
