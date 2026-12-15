import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync('exports/learning-based-cost-functions-review.html', 'utf8');
assert.ok(html.includes('<style>') && html.includes('viewer.showModal()'));
assert.ok(!html.includes('<nav class="navbar"'));
assert.ok(!/<iframe|(?:src|href)="(?:\/(?!\/)|\.\/)/.test(html));
assert.ok(html.includes('https://www.youtube.com/watch?v=LRpyznBYqYU'));
const figures = [...html.matchAll(/<a href="(data:image\/[^\"]+)"[^>]*>\s*<img src="([^\"]+)"/g)];
assert.ok(figures.length >= 7);
for (const [, href, src] of figures) {
  assert.equal(href, src, 'Full-size links must use the same embedded image as their thumbnails');
  const bytes = Buffer.from(src.split(',')[1], 'base64');
  assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
}
assert.ok(html.includes('https://cdn.jsdelivr.net/npm/mathjax@4/tex-svg.js'));
console.log('Single-file export checks passed.');
