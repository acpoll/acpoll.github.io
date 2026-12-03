import fs from 'node:fs';
import path from 'node:path';

const built = path.resolve('_site');
const page = path.join(built, 'research/learning-based-cost-functions/index.html');
if (!fs.existsSync(page)) throw new Error('Run bundle exec jekyll build before exporting.');
let html = fs.readFileSync(page, 'utf8');
const css = fs.readFileSync(path.join(built, 'assets/css/paper.css'), 'utf8');
const js = fs.readFileSync(path.join(built, 'assets/js/paper.js'), 'utf8');
html = html.replace(/<link rel="stylesheet"[^>]*paper\.css[^>]*>/, () => `<style>${css}</style>`);
html = html.replace(/<script src="[^"]*\/assets\/js\/paper\.js[^>]*><\/script>/, '');
// Inline scripts execute immediately, so initialize the viewer after its markup.
html = html.replace('</body>', () => `<script>${js}</script>\n</body>`);
html = html.replace(/<aside class="paper-return"[\s\S]*?<\/aside>/, '');

// Local files cannot reliably supply the referrer YouTube requires for embedding.
html = html.replace(/<iframe[^>]*src="https:\/\/www\.youtube-nocookie\.com\/embed\/([^"?]+)[^"]*"[^>]*><\/iframe>/g,
  (_, id) => `<figure class="review-video"><a href="https://www.youtube.com/watch?v=${encodeURIComponent(decodeURIComponent(id))}" target="_blank" rel="noopener"><img src="/assets/papers/learning-based-cost-functions/teaser.png" alt="Open video on YouTube"></a><figcaption><a href="https://www.youtube.com/watch?v=${encodeURIComponent(decodeURIComponent(id))}" target="_blank" rel="noopener">Watch video on YouTube</a> (internet required)</figcaption></figure>`);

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
if (/(?:src|href)="\/(?!\/)/.test(html)) throw new Error('Export still contains a root-relative file reference.');
if (/<link rel="stylesheet"|<script src="[^h]/.test(html)) throw new Error('Export still contains a local stylesheet or script.');
const output = 'exports/learning-based-cost-functions-review.html';
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, html);
console.log(`${output}: ${(fs.statSync(output).size / 1024 / 1024).toFixed(1)} MiB, ${images.size} embedded figures. Open directly in a browser.`);
