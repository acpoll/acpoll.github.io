const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const script = fs.readFileSync('assets/js/paper.js', 'utf8');
function enter(address, hasReturnLink = true) {
  const link = { hidden: true };
  let replacement;
  vm.runInNewContext(script, {
    URL,
    document: { querySelector: selector => selector === '[data-paper-return]' && hasReturnLink ? link : null },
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

// Exercise the viewer's event handlers without adding a DOM dependency.
function eventTarget() {
  return { handlers: {}, addEventListener(type, handler) { this.handlers[type] = handler; } };
}
const thumbnail = { alt: 'Planner comparison' };
const figureLink = Object.assign(eventTarget(), {
  href: 'https://acpoll.github.io/assets/papers/learning-based-cost-functions/results.png',
  querySelector: () => thumbnail,
  focus() { this.focused = true; }
});
const enlarged = { removeAttribute(name) { delete this[name]; } };
const closeButton = eventTarget();
const viewer = Object.assign(eventTarget(), {
  querySelector: selector => selector === 'img' ? enlarged : closeButton,
  showModal() { this.open = true; },
  close() { this.open = false; this.handlers.close(); }
});
const classes = new Set();
vm.runInNewContext(script, {
  URL,
  document: {
    querySelector: selector => selector === '[data-image-viewer]' ? viewer : null,
    querySelectorAll: () => [figureLink],
    documentElement: { classList: { add: name => classes.add(name), remove: name => classes.delete(name) } }
  },
  window: { location: { href: 'https://acpoll.github.io' + path } }
});
const modifiedClick = { button: 0, ctrlKey: true, preventDefault() { assert.fail('Modifier-click should retain normal link behavior'); } };
figureLink.handlers.click(modifiedClick);
assert.ok(!viewer.open);
let intercepted = false;
figureLink.handlers.click({ button: 0, preventDefault() { intercepted = true; } });
assert.ok(intercepted && viewer.open);
assert.equal(enlarged.src, figureLink.href);
assert.equal(enlarged.alt, thumbnail.alt);
assert.ok(classes.has('image-viewer-open'));
viewer.handlers.click({ target: enlarged });
assert.ok(viewer.open, 'Clicking the enlarged image must not dismiss it');
viewer.handlers.click({ target: viewer });
assert.ok(!viewer.open && figureLink.focused && !classes.size);
assert.ok(!enlarged.src);
figureLink.handlers.click({ button: 0, preventDefault() {} });
closeButton.handlers.click();
assert.ok(!viewer.open && !classes.size);

const html = fs.readFileSync('_site' + path + 'index.html', 'utf8');
const home = fs.readFileSync('_site/index.html', 'utf8');
const title = 'Learning-Based Cost Functions for Improved Autonomous Navigation in Confined Terrains';
assert.ok(!html.includes('site-header') && !html.includes('site-footer'));
assert.match(html, /data-paper-return hidden/);
assert.match(html, /href="\/#gradient-planner"/);
assert.match(html, /<h1>[^<]+<\/h1>\s*<p class="paper-status">Under review<\/p>/);
assert.match(html, /href="#overview">[^\n]+ Video<\/a>/);
assert.match(html, /class="teaser"[\s\S]*id="abstract"[\s\S]*id="overview"[\s\S]*id="method"[\s\S]*id="results"[\s\S]*id="limitations"/);
assert.ok(!html.includes('class="paper-nav"'));
assert.match(html, /arXiv <span>— coming soon/);
assert.match(html, /<span class="resource-pending">[\s\S]*?Code <span>— coming soon<\/span><\/span>/);
assert.match(html, /src="https:\/\/www.youtube-nocookie.com\/embed\/LRpyznBYqYU"/);
assert.equal((html.match(/<iframe/g) || []).length, 3, 'The overview and both deployment videos should render');
assert.ok(!html.includes('Overview video will be added here.'));
assert.ok(!html.includes('.pdf') && !html.includes('anonymized authors'));
assert.ok(html.includes('rel="canonical" href="https://acpoll.github.io' + path + '"'));
assert.equal(home.split(path + '?from=portfolio').length - 1, 3, 'Project text, teaser, and publication must link to the paper');
const projectCard = home.match(/<article class="project" id="gradient-planner">[\s\S]*?<\/article>/)[0];
assert.match(projectCard, /<a href="\/research\/learning-based-cost-functions\/\?from=portfolio"[^>]*>\s*<img [^>]*src="\/assets\/papers\/learning-based-cost-functions\/teaser\.png"/);
assert.ok(!projectCard.includes('Paper website coming soon'));
const publication = home.match(/<article class="publication">[\s\S]*?<\/article>/g).filter(row => row.includes(title));
assert.equal(publication.length, 1);
assert.ok(publication[0].includes('Under review'));
assert.match(html, /<h3[^>]*>Simulation<\/h3>[\s\S]*?<h4[^>]*>Open-loop<\/h4>[\s\S]*?<h4[^>]*>Closed-loop<\/h4>/);
assert.match(html, /<h3[^>]*>Real-world Deployment<\/h3>/);
assert.match(html, /<h3[^>]*>Ablations<\/h3>/);
const closedLoop = html.match(/<section aria-labelledby="closed-loop-title">[\s\S]*?<\/section>/)[0];
assert.match(closedLoop, /src="https:\/\/www\.youtube-nocookie\.com\/embed\/E2M2JWlYwUA"/);
assert.ok(!closedLoop.includes('Closed-loop simulation video will be added here.'));
const realWorld = html.match(/<section id="results-real-world"[\s\S]*?<\/section>/)[0];
assert.match(realWorld, /src="https:\/\/www\.youtube-nocookie\.com\/embed\/8QTtRelN-DQ"/);
assert.ok(!realWorld.includes('Real-world deployment video will be added here.'));
assert.ok(!html.includes('Optimization behavior') && !html.includes('optimization.png'));
assert.ok(!html.includes('id="demonstrations"') && !html.includes('href="#demonstrations"'));
const ablationTable = html.match(/<table class="ablation-table">[\s\S]*?<\/table>/)[0];
assert.equal((ablationTable.match(/<th scope="col">/g) || []).length, 4);
const ablationImages = [...ablationTable.matchAll(/<a href="([^"]+)"[^>]*><img src="([^"]+)"/g)];
assert.equal(ablationImages.length, 4);
for (const [, href, src] of ablationImages) {
  assert.equal(href, src, 'Ablation thumbnails must link to their full-size images');
  assert.ok(fs.existsSync('_site' + href));
}
for (const file of ['teaser', 'method', 'results', 'real-world', 'ablation-sensitivity', 'ablation-optimizers', 'ablation-terrain', 'ablation-early-stage']) {
  assert.ok(fs.existsSync('_site/assets/papers/learning-based-cost-functions/' + file + '.png'));
}
console.log('Paper navigation and built-page integration checks passed.');
