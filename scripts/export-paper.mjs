import fs from 'node:fs';
import path from 'node:path';

const built = path.resolve('_site');
const pageDir = path.join(built, 'research/learning-based-cost-functions');
const page = path.join(pageDir, 'index.html');
if (!fs.existsSync(page)) throw new Error('Run bundle exec jekyll build before exporting.');
let html = fs.readFileSync(page, 'utf8');

// Inline the template's local files. Fonts, Academicons, and MathJax stay on their CDNs.
html = html.replace(/<link rel="stylesheet" href="\.\/(static\/[^"]+)">/g,
  (_, file) => `<style>${fs.readFileSync(path.join(pageDir, file), 'utf8')}</style>`);
// Inline scripts execute immediately, so move them after the markup they use.
const scripts = [];
html = html.replace(/<script defer src="\.\/(static\/[^"]+)"><\/script>/g, (_, file) => {
  scripts.push(`<script>${fs.readFileSync(path.join(pageDir, file), 'utf8')}</script>`);
  return '';
});
html = html.replace('</body>', () => `${scripts.join('\n')}\n</body>`);
// The navbar only links back to the portfolio.
html = html.replace(/<nav class="navbar"[\s\S]*?<\/nav>/, '');

// Local files cannot reliably supply the referrer YouTube requires for embedding.
html = html.replace(/<div class="publication-video">\s*<iframe[^>]*src="https:\/\/www\.youtube-nocookie\.com\/embed\/([^"?]+)[^"]*"[^>]*><\/iframe>\s*<\/div>/g, (_, id) => {
  const url = `https://www.youtube.com/watch?v=${encodeURIComponent(decodeURIComponent(id))}`;
  return `<figure><a href="${url}" target="_blank" rel="noopener"><img src="/assets/papers/learning-based-cost-functions/teaser.png" alt="Open video on YouTube"></a><figcaption><a href="${url}" target="_blank" rel="noopener">Watch video on YouTube</a> (internet required)</figcaption></figure>`;
});

const images = new Map();
const mime = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml', webp: 'image/webp' };
html = html.replace(/(src|href)="(\/assets\/[^"?]+\.(png|jpe?g|svg|webp))"/gi, (_, attribute, src, extension) => {
  if (!images.has(src)) {
    const file = path.resolve(built, '.' + src);
    if (!file.startsWith(built + path.sep)) throw new Error(`Asset outside build directory: ${src}`);
    images.set(src, `data:${mime[extension.toLowerCase()]};base64,${fs.readFileSync(file).toString('base64')}`);
  }
  return `${attribute}="${images.get(src)}"`;
});
if (/(?:src|href)="(?:\/(?!\/)|\.\/)/.test(html)) throw new Error('Export still contains a local file reference.');
const output = 'exports/learning-based-cost-functions-review.html';
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, html);
console.log(`${output}: ${(fs.statSync(output).size / 1024 / 1024).toFixed(1)} MiB, ${images.size} embedded images. Open directly in a browser.`);
