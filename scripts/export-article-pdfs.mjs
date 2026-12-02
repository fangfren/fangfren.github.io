import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const fontDirectory = path.dirname(fileURLToPath(import.meta.resolve('@fontsource/noto-sans-sc')));
const fontRoute = '/__renff_pdf_fonts/';
const articleImages = '.blog-article-cover:not([hidden]) img, .blog-article img';
const fontStyle = `
  <link rel="stylesheet" href="${fontRoute}400.css">
  <link rel="stylesheet" href="${fontRoute}700.css">
  <style>
    body.article-view { font-family: "Noto Sans SC", "DejaVu Sans", sans-serif; }
    .blog-article code {
      font-family: "Liberation Mono", "DejaVu Sans Mono", "Noto Sans SC", monospace;
      font-variant-ligatures: none;
    }
    .blog-article .katex .cjk_fallback {
      font-family: "Noto Sans SC", "DejaVu Sans", sans-serif;
    }
    .pdf-artwork { display: block; width: 100%; height: auto; }
    .blog-article .pdf-artwork { max-height: 110mm; margin: 20px auto; }
    .pdf-artwork :is(text, tspan) { font-family: Arial, "Noto Sans SC", "DejaVu Sans", sans-serif; }
    .pdf-artwork :is(text, tspan)[font-family="monospace"] {
      font-family: "Liberation Mono", "DejaVu Sans Mono", "Noto Sans SC", monospace;
    }
  </style>`;

function safeAssetPath(root, resource) {
  const filename = path.resolve(root, decodeURIComponent(resource));
  return filename.startsWith(root + path.sep) ? filename : null;
}

async function embedArticleDiagrams(page, directory, origin) {
  const images = page.locator(articleImages);
  const sources = await images.evaluateAll(elements => elements.map(image => image.src));
  const diagrams = {};

  for (const source of new Set(sources)) {
    const url = new URL(source);
    if (url.origin !== origin || !url.pathname.endsWith('.svg')) continue;

    const file = safeAssetPath(directory, '.' + url.pathname);
    if (file) diagrams[source] = await fs.readFile(file, 'utf8');
  }

  // An SVG used as an image cannot see the fonts loaded in the article.
  await images.evaluateAll(async (elements, diagrams) => {
    const parser = new DOMParser();

    await Promise.all(elements.map(async (image, index) => {
      if (!diagrams[image.src]) {
        await image.decode().catch(() => {});
        return;
      }

      const parsed = parser.parseFromString(diagrams[image.src], 'image/svg+xml');
      if (parsed.documentElement.localName !== 'svg') {
        throw new Error('Invalid article SVG: ' + image.src);
      }

      const svg = document.importNode(parsed.documentElement, true);
      svg.classList.add('pdf-artwork');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', image.alt);
      svg.removeAttribute('aria-labelledby');

      // Keep paint and clip references local when multiple diagrams share an ID.
      const ids = new Map();
      for (const element of svg.querySelectorAll('[id]')) {
        const id = element.id;
        element.id = 'pdf-figure-' + index + '-' + id;
        ids.set(id, element.id);
      }
      if (ids.size) {
        for (const element of svg.querySelectorAll('*')) {
          for (const attribute of element.attributes) {
            if (attribute.localName === 'href' && ids.has(attribute.value.slice(1)) && attribute.value.startsWith('#')) {
              attribute.value = '#' + ids.get(attribute.value.slice(1));
            } else if (attribute.value.includes('url(#')) {
              attribute.value = attribute.value.replace(/url\(#([^)]*)\)/g, (ref, id) => {
                return ids.has(id) ? 'url(#' + ids.get(id) + ')' : ref;
              });
            }
          }
        }
      }

      image.replaceWith(svg);
    }));
  }, diagrams);
}

export async function exportArticlePdfs(posts, directory, siteUrl) {
  const htmlPosts = posts.filter(post => post.type !== 'pdf');
  if (!htmlPosts.length) {
    return;
  }

  const executablePath = process.env.RENFF_CHROMIUM_PATH;
  const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });

  try {
    await fs.mkdir(path.join(directory, 'files'), { recursive: true });
    const page = await browser.newPage({
      // A4 content area in CSS pixels after the margins in features.css.
      viewport: { width: 687, height: 1009 },
      colorScheme: 'light',
      javaScriptEnabled: false
    });
    await page.emulateMedia({ media: 'print' });
    const site = new URL(siteUrl);

    await page.route('**/*', async route => {
      const url = new URL(route.request().url());

      if (url.origin !== site.origin) {
        await route.abort();
        return;
      }

      const isFont = url.pathname.startsWith(fontRoute);
      const root = isFont ? fontDirectory : directory;
      const resource = isFont ? url.pathname.slice(fontRoute.length) : '.' + url.pathname;
      const file = safeAssetPath(root, resource);
      if (!file) {
        await route.abort();
        return;
      }

      const stat = await fs.stat(file).catch(() => null);
      if (!stat?.isFile()) {
        await route.fulfill({ status: 404, body: '' });
      } else if (route.request().isNavigationRequest()) {
        const html = await fs.readFile(file, 'utf8');
        await route.fulfill({
          contentType: 'text/html; charset=utf-8',
          body: html.replace('</head>', fontStyle + '</head>')
        });
      } else {
        await route.fulfill({ path: file });
      }
    });

    for (const post of htmlPosts) {
      const url = new URL('posts/' + post.slug + '.html', site);
      const response = await page.goto(url.href, { waitUntil: 'load' });
      if (!response?.ok()) {
        throw new Error('无法导出文章 PDF：' + post.slug);
      }

      await embedArticleDiagrams(page, directory, site.origin);
      await page.evaluate(async () => {
        document.body.getBoundingClientRect();
        await document.fonts.ready;

        // Only shrink blocks that would otherwise be clipped on an A4 page.
        for (const block of document.querySelectorAll('.blog-article .katex-display')) {
          const math = block.querySelector('.katex');
          const expression = math?.querySelector('.katex-html');
          if (!expression) continue;
          const ratio = block.clientWidth / expression.scrollWidth;
          if (ratio < 1) math.style.zoom = ratio * 0.98;
        }
      });

      await page.pdf({
        path: path.join(directory, 'files', post.slug + '.pdf'),
        preferCSSPageSize: true,
        printBackground: true,
        tagged: true,
        outline: true
      });
    }
  } finally {
    await browser.close();
  }
}
