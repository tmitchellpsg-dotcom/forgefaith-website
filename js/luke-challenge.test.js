const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const today = require('./luke-today.js');
const page = require('./render-luke-page.js');

const root = path.join(__dirname, '..');
const readings = JSON.parse(fs.readFileSync(path.join(root, 'luke/readings.json'), 'utf8'));

// Chicago is UTC-6 in December. 05:30Z is still the previous evening there.
const NOV_30_CHICAGO = new Date('2026-12-01T05:30:00.000Z');
const DEC_1_CHICAGO = new Date('2026-12-01T06:30:00.000Z');
const DEC_12_CHICAGO = new Date('2026-12-12T18:00:00.000Z');
const DEC_24_CHICAGO = new Date('2026-12-25T05:30:00.000Z');
const DEC_25_CHICAGO = new Date('2026-12-25T06:30:00.000Z');

test('calendar date for the Luke challenge is America/Chicago in December 2026', function () {
  assert.equal(today.TZ, 'America/Chicago');
  assert.equal(today.YEAR, 2026);
  const parts = today.todayParts(DEC_1_CHICAGO);
  assert.equal(parts.year, 2026);
  assert.equal(parts.monthIndex, 11);
  assert.equal(parts.day, 1);
  assert.equal(today.todayParts(NOV_30_CHICAGO).day, 30);
  assert.equal(today.todayParts(NOV_30_CHICAGO).monthIndex, 10);
});

test('highlights only December 1 through 24, 2026', function () {
  assert.equal(today.todayDay(NOV_30_CHICAGO), null);
  assert.equal(today.todayDay(DEC_1_CHICAGO), 1);
  assert.equal(today.todayDay(DEC_12_CHICAGO), 12);
  assert.equal(today.todayDay(DEC_24_CHICAGO), 24);
  assert.equal(today.todayDay(DEC_25_CHICAGO), null);
  assert.equal(today.todayDay(new Date('2025-12-12T18:00:00.000Z')), null);
  assert.equal(today.todayDay(new Date('2027-12-12T18:00:00.000Z')), null);
});

test('checklist progress stays on the device and ignores bad values', function () {
  assert.equal(today.STORAGE_KEY, 'ff-luke-2026');
  assert.deepEqual(today.savedChecks('[1, 24, 24, 0, 25, "3", "no"]'), [1, 3, 24]);
  assert.deepEqual(today.savedChecks('not-json'), []);
  assert.deepEqual(today.toggleCheck([1], 2, true), [1, 2]);
  assert.deepEqual(today.toggleCheck([1, 2], 1, false), [2]);
});

test('the public page is the verbatim reading and stays free of a signup wall', function () {
  const html = page.renderPage(readings);
  const file = fs.readFileSync(path.join(root, 'luke/index.html'), 'utf8');
  assert.equal(file, html);

  function includesText(value) {
    String(value).split(/\n\n+/).forEach(function (paragraph) {
      assert.ok(html.includes(page.esc(paragraph)), paragraph.slice(0, 80));
    });
  }

  includesText(readings.intro);
  includesText(readings.closing);
  assert.equal(readings.days.length, 24);
  readings.days.forEach(function (day) {
    assert.equal(html.split('id="day-' + day.day + '"').length, 2);
    ['chapter', 'title', 'what_happens', 'key_verse', 'reference', 'note', 'christmas_tie_in', 'family_challenge', 'talk_question', 'date'].forEach(function (key) {
      includesText(day[key]);
    });
  });

  assert.equal((html.match(/Talk About It/g) || []).length, 24);
  assert.equal((html.match(/kids_question|Kids' question/g) || []).length, 0);

  assert.equal((html.match(/<input type="checkbox"/g) || []).length, 24);
  assert.equal((html.match(/type="email"/g) || []).length, 0);
  assert.equal((html.match(/<form/g) || []).length, 0);
  assert.ok(html.includes('https://apps.apple.com/us/app/id6781935591'));
  assert.ok(html.includes('Download on the'));
  assert.ok(html.includes('App Store'));
  assert.ok(html.includes('/_vercel/insights/script.js'));
  assert.ok(html.includes('id="printChecklist"'));
  assert.ok(html.includes('Lockman Foundation'));
  assert.ok(html.includes('NASB'));
  assert.ok(html.includes('property="og:title" content="Read Luke in December"'));
  assert.ok(html.includes('name="description"'));
  assert.equal((html.match(/thanksgiving/gi) || []).length, 0);
});

test('Thanksgiving permanently redirects to Luke and the homepage points there', function () {
  const config = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  const sources = config.redirects.map(function (rule) { return rule.source; });
  assert.ok(sources.includes('/thanksgiving'));
  assert.ok(sources.includes('/thanksgiving/'));
  config.redirects.forEach(function (rule) {
    if (rule.source.indexOf('/thanksgiving') === 0) {
      assert.equal(rule.destination, '/luke');
      assert.equal(rule.permanent, true);
    }
  });
  assert.equal(fs.existsSync(path.join(root, 'thanksgiving/index.html')), false);

  const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(home.includes('href="/luke"'));
  assert.ok(home.includes('Read Luke in December'));
  assert.equal((home.match(/thanksgiving/gi) || []).length, 0);
});
