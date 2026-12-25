import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { TOPICS } = require(path.join(ROOT, 'assets/js/topics-data.js'));

const BANNED_PATTERNS = [
  /antigravity/i,
  /\borbitra\b/i,
  /empty\s+template/i,
  /download\s+code/i,
  /lorem\s+ipsum/i,
  /placeholder\s+text/i,
];

const JS_BANNED_PATTERNS = [
  /console\.log\s*\(/,
  /innerHTML\s*=/,
  /eval\s*\(/,
];

let checksPassed = 0;
function check(label, fn) {
  fn();
  checksPassed += 1;
  process.stdout.write(`PASS: ${label}\n`);
}

check('topics dataset contains 10 unique valid modules', () => {
  assert.equal(TOPICS.length, 10);
  const seen = new Set();
  for (const topic of TOPICS) {
    assert.ok(topic.id && !seen.has(topic.id), `Duplicate or missing id: ${topic.id}`);
    seen.add(topic.id);
    assert.ok(topic.title && topic.summary && topic.shortDesc);
    assert.ok(['Space & Physics', 'Earth & Life'].includes(topic.category));
    assert.ok(fs.existsSync(path.join(ROOT, topic.image)), `Missing image: ${topic.image}`);
    assert.equal(topic.stats.length, 3);
    assert.equal(topic.concepts.length, 4);
    assert.equal(topic.quiz.length, 3);
    for (const q of topic.quiz) {
      assert.equal(q.options.length, 4);
      assert.ok(q.answerIndex >= 0 && q.answerIndex < q.options.length);
      assert.ok(q.explanation.length > 10);
    }
  }
});

const htmlFiles = [
  path.join(ROOT, 'index.html'),
  ...TOPICS.map((t) => path.join(ROOT, 'topics', `${t.id}.html`)),
];

check('all 11 HTML pages exist with SEO, single h1, CSP, and favicon', () => {
  for (const file of htmlFiles) {
    assert.ok(fs.existsSync(file), `Missing HTML file: ${file}`);
    const content = fs.readFileSync(file, 'utf8');
    assert.match(content, /<title>[^<]+<\/title>/, `Missing title in ${file}`);
    assert.match(content, /<meta name="description" content="[^"]+"/, `Missing description in ${file}`);
    assert.match(content, /http-equiv="Content-Security-Policy"/, `Missing CSP in ${file}`);
    assert.ok(!/\sstyle="/i.test(content), `Inline style attribute blocked by strict CSP in ${path.relative(ROOT, file)}`);
    assert.match(content, /rel="icon"/, `Missing favicon in ${file}`);
    const h1Count = (content.match(/<h1\b/gi) || []).length;
    assert.equal(h1Count, 1, `Expected single h1 in ${file}, found ${h1Count}`);
  }
});

check('all local href/src targets resolve and images have alt/width/height', () => {
  const attrRegex = /\b(?:href|src)="([^"]+)"/g;
  const imgRegex = /<img\b[^>]*>/g;
  for (const file of htmlFiles) {
    const content = fs.readFileSync(file, 'utf8');
    const dir = path.dirname(file);

    for (const match of content.matchAll(attrRegex)) {
      const ref = match[1];
      if (/^(https?:|mailto:|tel:|#|data:)/i.test(ref)) continue;
      const cleanRef = ref.split('#')[0].split('?')[0];
      if (!cleanRef) continue;
      const resolved = path.resolve(dir, cleanRef);
      assert.ok(fs.existsSync(resolved), `Broken local ref "${ref}" in ${path.relative(ROOT, file)}`);
    }

    for (const match of content.matchAll(imgRegex)) {
      const tag = match[0];
      assert.match(tag, /\balt="[^"]+"/, `Missing alt in ${file}: ${tag}`);
      assert.match(tag, /\bwidth="\d+"/, `Missing width in ${file}: ${tag}`);
      assert.match(tag, /\bheight="\d+"/, `Missing height in ${file}: ${tag}`);
    }
  }
});

check('no banned branding, empty-template copy, or unsafe JS patterns remain', () => {
  const prodFiles = [
    ...htmlFiles,
    path.join(ROOT, 'styles.css'),
    path.join(ROOT, 'app.js'),
    path.join(ROOT, 'assets/css/topic.css'),
    path.join(ROOT, 'assets/js/topics-data.js'),
    path.join(ROOT, 'assets/js/topic-page.js'),
  ];

  for (const file of prodFiles) {
    const content = fs.readFileSync(file, 'utf8');
    for (const pat of BANNED_PATTERNS) {
      assert.ok(!pat.test(content), `Banned pattern ${pat} found in ${path.relative(ROOT, file)}`);
    }
    if (file.endsWith('.js')) {
      for (const pat of JS_BANNED_PATTERNS) {
        assert.ok(!pat.test(content), `Unsafe JS pattern ${pat} found in ${path.relative(ROOT, file)}`);
      }
    }
  }
});

process.stdout.write(`\nAll ${checksPassed} smoke test groups passed.\n`);
