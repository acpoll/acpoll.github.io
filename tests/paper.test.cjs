const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const script = fs.readFileSync('assets/js/paper.js', 'utf8');
function enter(address, hasReturnLink = true) {
  const link = { hidden: true };
  let replacement;
  vm.runInNewContext(script, {
    URL,
    document: { querySelector: () => hasReturnLink ? link : null },
    window: {
      location: { href: address },
      history: { replaceState: (_, __, url) => { replacement = url; } }
    }
  });
  return { hidden: link.hidden, replacement };
}
const path = '/research/learning-based-cost-functions/';
assert.deepEqual(enter('https://acpoll.github.io' + path), { hidden: true, replacement: undefined });
assert.deepEqual(enter('https://acpoll.github.io' + path + '?from=portfolio&clip=1#method'), {
  hidden: false, replacement: path + '?clip=1#method'
});
assert.equal(enter('https://acpoll.github.io' + path + '?from=elsewhere').hidden, true);
assert.equal(enter('https://acpoll.github.io' + path + '?from=portfolio', false).replacement, undefined);
assert.equal(enter('https://acpoll.github.io' + enter('https://acpoll.github.io' + path + '?from=portfolio').replacement).hidden, true);

const html = fs.readFileSync('_site' + path + 'index.html', 'utf8');
const home = fs.readFileSync('_site/index.html', 'utf8');
const title = 'Learning-Based Cost Functions for Improved Autonomous Navigation in Confined Terrains';
assert.ok(!html.includes('site-header') && !html.includes('site-footer'));
assert.match(html, /data-paper-return hidden/);
assert.match(html, /href="\/#gradient-planner"/);
assert.match(html, /arXiv <span>— coming soon/);
assert.match(html, /src="https:\/\/www.youtube-nocookie.com\/embed\/LRpyznBYqYU"/);
assert.equal((html.match(/<iframe/g) || []).length, 1, 'Only the configured overview video should render');
assert.ok(!html.includes('Overview video will be added here.'));
assert.ok(!html.includes('.pdf') && !html.includes('anonymized authors'));
assert.ok(html.includes('rel="canonical" href="https://acpoll.github.io' + path + '"'));
assert.equal(home.split(path + '?from=portfolio').length - 1, 2, 'Project and publication must both link to the paper');
const publication = home.match(/<article class="publication">[\s\S]*?<\/article>/g).filter(row => row.includes(title));
assert.equal(publication.length, 1);
assert.ok(publication[0].includes('Under review'));
for (const file of ['teaser', 'method', 'results', 'real-world', 'optimization']) {
  assert.ok(fs.existsSync('_site/assets/papers/learning-based-cost-functions/' + file + '.png'));
}
console.log('Paper navigation and built-page integration checks passed.');
