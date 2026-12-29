const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { build } = require('../scripts/build-bible');
const { slugify, displayName, rangeLabel, rangePath } = require('../scripts/bible-books');

const root = path.join(__dirname, '..');
const OFFER = 'Read your first full day free, no payment needed. Then try Forge Faith free for 7 days.';
const APP_URL = 'https://apps.apple.com/us/app/forge-faith-mens-devotional/id6781935591';

test('book slugs and display names', function () {
  assert.equal(slugify('John'), 'john');
  assert.equal(slugify('1 Samuel'), '1-samuel');
  assert.equal(slugify('Song of Solomon'), 'song-of-solomon');
  assert.equal(slugify('Psalm'), 'psalms');
  assert.equal(displayName('Psalm'), 'Psalms');
  assert.equal(rangeLabel('John', 3, 16, 21), 'John 3:16-21');
  assert.equal(rangeLabel('Psalms', 23, 1, 6), 'Psalms 23:1-6');
  assert.equal(rangePath('John', 3, 16, 21), '/bible/john/3?from=16&to=21');
});

test('build writes picker, chapter pages, audio, CTA, and SEO', function () {
  build();

  const index = fs.readFileSync(path.join(root, 'bible/index.html'), 'utf8');
  assert.match(index, /Read the Bible/);
  assert.match(index, /id="bibleClear"/);
  assert.match(index, /Beginning verse/);
  assert.match(index, /href="\/bible\/john"/);
  assert.match(index, /href="\/bible\/psalms"/);
  assert.match(index, new RegExp(OFFER.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(index, /Forge Faith: Men/);
  assert.match(index, /berean\.bible/);

  const john = fs.readFileSync(path.join(root, 'bible/john/index.html'), 'utf8');
  assert.match(john, /<title>John \(BSB\) \| Forge Faith<\/title>/);
  assert.match(john, /href="\/bible\/john\/3"/);

  const john3 = fs.readFileSync(path.join(root, 'bible/john/3/index.html'), 'utf8');
  assert.match(john3, /<title>John 3 \(BSB\) \| Forge Faith<\/title>/);
  assert.match(john3, /id="bibleHeading"/);
  assert.match(john3, /data-bible-clear/);
  assert.match(john3, /For God so loved the world/);
  assert.match(john3, /firebasestorage\.googleapis\.com/);
  assert.match(john3, /data-bible-play/);
  assert.match(john3, new RegExp(APP_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(john3, new RegExp(OFFER.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(john3, /openbible\.com\/audio/);

  const matthew17 = fs.readFileSync(path.join(root, 'bible/matthew/17/index.html'), 'utf8');
  assert.doesNotMatch(matthew17, /id="v21"/);
  assert.match(matthew17, /id="v20"/);
  assert.match(matthew17, /id="v22"/);

  const psalm23 = fs.readFileSync(path.join(root, 'bible/psalms/23/index.html'), 'utf8');
  assert.match(psalm23, /<title>Psalms 23 \(BSB\) \| Forge Faith<\/title>/);
  assert.match(psalm23, /data-verses="1,2,3,4,5,6"/);

  const books = JSON.parse(fs.readFileSync(path.join(root, 'bible/books.json'), 'utf8'));
  const johnBook = books.books.find(function (book) { return book.slug === 'john'; });
  assert.deepEqual(johnBook.chapters[2].slice(0, 3), [1, 2, 3]);
  assert.equal(johnBook.chapters[2][johnBook.chapters[2].length - 1], 36);

  const chapterCount = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'index.html' && /\/\d+\/index\.html$/.test(full)) chapterCount.push(full);
    }
  }
  walk(path.join(root, 'bible'));
  assert.equal(chapterCount.length, 1189);

  const terms = fs.readFileSync(path.join(root, 'pages/terms.html'), 'utf8');
  assert.doesNotMatch(terms, /KJV|King James/i);
  assert.match(terms, /Berean Standard Bible, BSB/);
  assert.match(terms, /Need Encouragement feature is from the Holy Bible, Berean Standard Bible/);
  assert.match(terms, /NASB/);
});
