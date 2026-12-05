const test = require('node:test');
const assert = require('node:assert/strict');
const api = require('./devotion-today.js');

// 2026-11-25 05:30 UTC is 11:30pm on Nov 24 in Chicago, and 12:30am on Nov 25
// in New York. The site must follow Chicago, which is what the app uses.
const NOV_24_CHICAGO = new Date('2026-11-25T05:30:00.000Z');
const DEC_1_CHICAGO = new Date('2026-12-01T06:30:00.000Z');

function row(fields) {
  return Object.assign({
    day_number: 1,
    month: 'November',
    title: 'Untitled',
    is_complete: true
  }, fields);
}

test('calendar date is America/Chicago, not the visitor zone or Eastern', function () {
  const parts = api.todayParts(NOV_24_CHICAGO);
  assert.equal(parts.year, 2026);
  assert.equal(parts.monthIndex, 10);
  assert.equal(parts.monthName, 'November');
  assert.equal(parts.day, 24);
  assert.equal(api.TZ, 'America/Chicago');
});

test('selects the published devotion whose day_number is today in the current month', function () {
  const picked = api.selectToday([
    row({ day_number: 1, title: 'Day One', month: 'November' }),
    row({ day_number: 2, title: 'Day Two', month: 'November' }),
    row({ day_number: 3, title: 'Day Three', month: 'November' }),
    row({ day_number: 23, title: 'Yesterday', month: 'November' }),
    row({ day_number: 24, title: 'November Twenty Four', month: 'November', theme: 'Courage' }),
    row({ day_number: 24, title: 'October Twenty Four', month: 'October' }),
    row({ day_number: 1, title: 'Emmanuel Begins', month: 'December', theme: 'Emmanuel', is_complete: false, devotion_body: 'unpublished body' }),
    row({ day_number: 24, title: 'Emmanuel Day', month: 'December', theme: 'Emmanuel', is_complete: false })
  ], NOV_24_CHICAGO);

  assert.equal(picked.devotion.title, 'November Twenty Four');
  assert.equal(picked.today.day, 24);
  assert.deepEqual(picked.monthDevotions.map(function (d) { return d.title; }), [
    'Day One', 'Day Two', 'Day Three', 'Yesterday', 'November Twenty Four'
  ]);
});

test('does not fall back to an earlier day or to an unpublished day 24', function () {
  const picked = api.selectToday([
    row({ day_number: 1, title: 'Day One' }),
    row({ day_number: 23, title: 'Yesterday' }),
    row({ day_number: 24, title: 'Unpublished Today', is_complete: false, devotion_body: 'full text' })
  ], NOV_24_CHICAGO);
  assert.equal(picked.devotion, null);
  assert.equal(picked.monthDevotions.length, 2);
});

test('hides December imports once that month arrives if they are still unpublished', function () {
  const picked = api.selectToday([
    row({
      day_number: 1,
      month: 'December',
      title: 'God With Us',
      theme: 'Emmanuel',
      is_complete: false,
      devotion_body: 'not ready'
    }),
    row({ day_number: 1, month: 'November', title: 'Last Month' })
  ], DEC_1_CHICAGO);
  assert.equal(picked.devotion, null);
  assert.equal(picked.monthDevotions.length, 0);
});

test('a public mirror row is shown only when is_complete is true', function () {
  const shown = api.selectToday([
    { day_number: '24', month: 'november', title: 'Public Mirror', verse_reference: 'John 1:1', verse_text: 'In the beginning', is_complete: true }
  ], NOV_24_CHICAGO);
  assert.equal(shown.devotion.title, 'Public Mirror');

  const missingFlag = api.selectToday([
    { day_number: 24, month: 'November', title: 'Old Mirror', verse_text: 'verse' }
  ], NOV_24_CHICAGO);
  assert.equal(missingFlag.devotion, null);

  const otherFlag = api.selectToday([
    row({ day_number: 24, title: 'Flagged', is_complete: undefined, published: true, devotion_body: 'body' })
  ], NOV_24_CHICAGO);
  assert.equal(otherFlag.devotion, null);
});

test('a full devotion with no published flag stays hidden', function () {
  const picked = api.selectToday([
    { day_number: 24, month: 'November', title: 'No Flag', devotion_body: 'secret' }
  ], NOV_24_CHICAGO);
  assert.equal(picked.devotion, null);
});

test('explicit is_complete false hides a row even if it was copied to the public mirror', function () {
  const picked = api.selectToday([
    { day_number: 24, month: 'November', title: 'Leaked', is_complete: false, verse_text: 'verse' }
  ], NOV_24_CHICAGO);
  assert.equal(picked.devotion, null);
});

test('a 2026 devotion is tagged NASB and a 2027 devotion is tagged BSB', function () {
  const nov = api.todayParts(NOV_24_CHICAGO);
  const before = api.todayBlockHtml(row({
    day_number: 31,
    month: 'December',
    year: 2026,
    title: 'Last of the Year',
    verse_reference: 'Psalm 90:12',
    verse_text: 'So teach us to number our days.'
  }), { monthName: 'December', day: 31, year: 2026 });
  assert.match(before, /Psalm 90:12 \(NASB\)/);
  assert.doesNotMatch(before, /BSB/);

  const after = api.todayBlockHtml(row({
    day_number: 1,
    month: 'January',
    year: 2027,
    title: 'First of the Year',
    verse_reference: 'John 1:1',
    verse_text: 'In the beginning was the Word.'
  }), { monthName: 'January', day: 1, year: 2027 });
  assert.match(after, /John 1:1 \(BSB\)/);
  assert.doesNotMatch(after, /NASB/);

  assert.equal(api.translationLabel(row({
    month: 'December', day_number: 31, unlock_date: '2026-12-31'
  }), 2027), 'NASB');
  assert.equal(api.translationLabel(row({
    month: 'January', day_number: 1, unlock_date: '2027-01-01'
  }), 2026), 'BSB');
  assert.equal(api.devotionIsoDate(row({ month: 'January', day_number: 3 }), 2027), '2027-01-03');
  assert.equal(api.devotionIsoDate(row({ month: 'November', day_number: 24 }), nov.year), '2026-11-24');
});

test('an explicit translation field wins over the devotion date', function () {
  const labeled = api.verseRefText(row({
    month: 'December',
    year: 2026,
    day_number: 4,
    verse_reference: 'Romans 8:28',
    translation: 'BSB'
  }), 2026);
  assert.equal(labeled, 'Romans 8:28 (BSB)');

  const kept = api.verseRefText(row({
    month: 'January',
    year: 2027,
    day_number: 2,
    verse_reference: 'Romans 8:28',
    translation: '(NASB)'
  }), 2027);
  assert.equal(kept, 'Romans 8:28 (NASB)');

  assert.equal(api.translationLabel(row({
    month: 'March', year: 2027, translation: 'Berean Standard Bible'
  }), 2027), 'BSB');
});

test('a reference that already names NASB or BSB is not tagged twice', function () {
  const nasb = api.verseRefText(row({
    month: 'November',
    day_number: 19,
    verse_reference: 'Genesis 50:20 (NASB)',
    verse_text: 'As for you, you meant evil against me.'
  }), 2026);
  assert.equal(nasb, 'Genesis 50:20 (NASB)');
  assert.equal((nasb.match(/\(NASB\)/g) || []).length, 1);

  const bsb = api.verseRefText(row({
    month: 'January',
    year: 2027,
    day_number: 8,
    verse_reference: 'John 1:1 (bsb)'
  }), 2027);
  assert.equal(bsb, 'John 1:1 (bsb)');
  assert.doesNotMatch(bsb, /\(BSB\)/);

  const block = api.todayBlockHtml(row({
    day_number: 19,
    month: 'November',
    title: 'Take the Rock Out of Your Boot',
    verse_reference: 'Genesis 50:20 (NASB)',
    verse_text: 'As for you, you meant evil against me.'
  }), { monthName: 'November', day: 19, year: 2026 });
  assert.equal((block.match(/\(NASB\)/g) || []).length, 1);
});

test('a Chicago timestamp on the cutover dates the devotion, and a missing date stays NASB', function () {
  // Noon Chicago on 1 Jan 2027 is 18:00 UTC. 05:30 UTC that morning is still 31 Dec in Chicago.
  const noon = { seconds: Date.parse('2027-01-01T18:00:00.000Z') / 1000 };
  const nye = { seconds: Date.parse('2027-01-01T05:30:00.000Z') / 1000 };
  assert.equal(api.translationLabel(row({ unlock_date: noon, month: 'December', year: 2026 }), 2026), 'BSB');
  assert.equal(api.translationLabel(row({ unlock_date: nye, month: 'January', year: 2027 }), 2027), 'NASB');
  // A date-only string is the calendar date as written.
  assert.equal(api.translationLabel(row({ unlock_date: '2026-12-31', month: 'January', year: 2027 }), 2027), 'NASB');
  assert.equal(api.translationLabel({ title: 'No date', verse_reference: 'Psalm 23:1' }, null), 'NASB');
  assert.equal(api.verseRefText(row({
    verse_reference: 'John 3:16 <script>'
  }), 2026), 'John 3:16 &lt;script&gt; (NASB)');
});

test('preview HTML is today\'s teaser and does not include another month', function () {
  const today = api.todayParts(NOV_24_CHICAGO);
  const devotion = row({
    day_number: 24,
    title: 'November Twenty Four',
    theme: 'Courage',
    verse_reference: 'Proverbs 27:17',
    verse_text: 'Iron sharpens iron, so one man sharpens another.',
    devotion_body: 'A long written devotion that stays truncated on the homepage so the rest remains in the app. '.repeat(4),
    challenge: 'Do the hard thing',
    prayer: 'Lord, help me'
  });
  const home = api.homePeekHtml(devotion, today);
  const block = api.todayBlockHtml(devotion, today);
  assert.match(home, /November Twenty Four/);
  assert.match(home, /November 24/);
  assert.match(home, /Day 24/);
  assert.match(home, /Pro/);
  assert.doesNotMatch(home, /Do the hard thing/);
  assert.doesNotMatch(home, /Lord, help me/);
  assert.match(block, /Today/);
  assert.match(block, /November Twenty Four/);
  assert.match(block, /Proverbs 27:17 \(NASB\)/);
  assert.doesNotMatch(block, /A long written devotion/);
  assert.doesNotMatch(block, /Emmanuel/);
});

test('a different year of the same month name is not this month\'s series', function () {
  const picked = api.selectToday([
    row({ day_number: 24, title: 'Next November', year: 2027 })
  ], NOV_24_CHICAGO);
  assert.equal(picked.devotion, null);
});
