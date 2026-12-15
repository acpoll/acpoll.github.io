const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const path = '/research/learning-based-cost-functions/';
const html = fs.readFileSync('_site' + path + 'index.html', 'utf8');
const home = fs.readFileSync('_site/index.html', 'utf8');
const data = fs.readFileSync('_data/navigation_paper.yml', 'utf8');
const title = 'Learning-Based Cost Functions for Improved Autonomous Navigation in Confined Terrains';

// Template shell
assert.ok(html.startsWith('<!DOCTYPE html>'));
assert.ok(!/\{\{|\{%|@@/.test(html), 'No unrendered template code');
assert.ok(!html.includes('site-header') && !html.includes('site-footer'));
assert.ok(html.includes(`<h1 class="title is-1 publication-title">${title}</h1>`));
assert.match(html, /<footer[\s\S]*https:\/\/nerfies\.github\.io[\s\S]*creativecommons\.org\/licenses\/by-sa\/4\.0/);
assert.ok(!html.includes('googletagmanager'), "The template author's analytics must not be included");
assert.ok(html.includes('rel="canonical" href="https://acpoll.github.io' + path + '"'));
assert.match(html, /class="navbar-item" href="\/#gradient-planner"/);
for (const [, file] of html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)) {
  assert.ok(fs.existsSync('_site' + path + file), `Missing ${file}`);
}

// Content
assert.ok(html.includes('Under review'));
assert.match(html, /class="hero teaser"[\s\S]*id="abstract"[\s\S]*id="overview"[\s\S]*id="method"[\s\S]*id="results"[\s\S]*id="results-simulation"[\s\S]*Open-loop<\/h4>[\s\S]*Closed-loop<\/h4>[\s\S]*id="results-real-world"[\s\S]*id="results-ablations"[\s\S]*id="limitations"/);
if (/arxiv_url: ""/.test(data)) assert.ok(html.includes('arXiv (coming soon)'));
if (/github_url: ""/.test(data)) assert.ok(html.includes('Code (coming soon)'));

const videos = [...data.matchAll(/youtube_id: "([^"]+)"/g)].map(match => match[1]);
assert.equal((html.match(/<iframe/g) || []).length, videos.length);
for (const id of videos) assert.ok(html.includes(`src="https://www.youtube-nocookie.com/embed/${id}"`));

const figures = [...html.matchAll(/<a href="([^"]+)"[^>]*>\s*<img src="([^"]+)"/g)];
assert.equal(figures.length, 7);
for (const [, href, src] of figures) {
  assert.equal(href, src, 'Figures must link to their full-size images');
  assert.ok(fs.existsSync('_site' + href));
}

const script = fs.readFileSync('_site' + path + 'static/js/index.js', 'utf8');
assert.match(html, /<dialog[^>]*data-image-viewer/);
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
    querySelectorAll: selector => selector === 'a[href]' ? [figureLink] : [],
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

// Homepage links
assert.equal(home.split(`"${path}"`).length - 1, 3, 'Project text, teaser, and publication must link to the paper');
const projectCard = home.match(/<article class="project" id="gradient-planner">[\s\S]*?<\/article>/)[0];
assert.match(projectCard, /<a href="\/research\/learning-based-cost-functions\/"[^>]*>\s*<img [^>]*src="\/assets\/papers\/learning-based-cost-functions\/teaser\.png"/);
const publication = home.match(/<article class="publication">[\s\S]*?<\/article>/g).filter(row => row.includes(title));
assert.equal(publication.length, 1);
assert.ok(publication[0].includes('Under review'));
console.log('Paper page checks passed.');
