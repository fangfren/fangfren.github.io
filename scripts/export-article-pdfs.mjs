import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright-core';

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
      viewport: { width: 794, height: 1123 },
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

      const file = path.resolve(directory, '.' + decodeURIComponent(url.pathname));
      if (!file.startsWith(directory + path.sep)) {
        await route.abort();
        return;
      }

      const stat = await fs.stat(file).catch(() => null);
      if (stat?.isFile()) {
        await route.fulfill({ path: file });
      } else {
        await route.fulfill({ status: 404, body: '' });
      }
    });

    for (const post of htmlPosts) {
      const url = new URL('posts/' + post.slug + '.html', site);
      const response = await page.goto(url.href, { waitUntil: 'load' });
      if (!response?.ok()) {
        throw new Error('无法导出文章 PDF：' + post.slug);
      }

      await page.locator('.blog-article img').evaluateAll(images => {
        return Promise.all(images.map(image => image.decode().catch(() => {})));
      });
      await page.evaluate(async () => {
        await document.fonts.ready;

        // Only shrink blocks that would otherwise be clipped on an A4 page.
        for (const block of document.querySelectorAll('.blog-article .katex-display')) {
          const math = block.firstElementChild;
          const ratio = block.clientWidth / math.scrollWidth;
          if (ratio < 1) {
            math.style.zoom = ratio * 0.98;
          }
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
