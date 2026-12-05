// Shared "today's devotion" selection for the public site.
// The iOS app source is not in this repo. The site follows the same rule the
// owner confirmed: America/Chicago calendar date, day_number equal to that
// day of the month, current month's series, and only published devotions.
// Bulk-imported rows are stored with is_complete: false (the admin
// "Mark as Published" checkbox) and must not be shown.
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (!root) return;
  root.ffTodayParts = function (date) { return api.todayParts(date); };
  root.ffSelectTodayDevotion = function (devotions, date) { return api.selectToday(devotions, date); };
  root.ffPublishedThisMonth = function (devotions, date) { return api.publishedThisMonth(devotions, date); };
  root.ffTodayBlockHtml = function (devotion, today) { return api.todayBlockHtml(devotion, today); };
  root.ffHomePeekHtml = function (devotion, today) { return api.homePeekHtml(devotion, today); };
  root.ffVerseRefText = function (devotion, fallbackYear) { return api.verseRefText(devotion, fallbackYear); };
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function () {
  var TZ = 'America/Chicago';
  var MONTHS = ['January','February','March','April','May','June',
                'July','August','September','October','November','December'];
  var APP_URL = 'https://apps.apple.com/us/app/id6781935591';

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function clip(value, max) {
    var text = String(value == null ? '' : value);
    if (text.length <= max) return esc(text);
    return esc(text.slice(0, max)) + '\u2026';
  }

  function todayParts(date) {
    var p = {};
    new Intl.DateTimeFormat('en-US', {
      timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric'
    }).formatToParts(date || new Date()).forEach(function (part) {
      p[part.type] = part.value;
    });
    var monthIndex = +p.month - 1;
    return {
      year: +p.year,
      monthIndex: monthIndex,
      monthName: MONTHS[monthIndex],
      day: +p.day
    };
  }

  // The admin "Mark as Published" checkbox is is_complete. A public-mirror
  // row copied before that flag was stored has no is_complete, and an
  // unpublished import has is_complete false. Both stay off the site.
  function isShownOnSite(d) {
    return !!(d && typeof d === 'object' && d.is_complete === true);
  }

  function inCurrentMonth(d, today) {
    var month = String(d.month == null ? '' : d.month).trim().toLowerCase();
    if (month !== today.monthName.toLowerCase()) return false;
    if (d.year != null && d.year !== '' && Number(d.year) !== today.year) return false;
    return true;
  }

  function byDay(a, b) {
    return (Number(a.day_number) || 0) - (Number(b.day_number) || 0);
  }

  function publishedThisMonth(devotions, date) {
    var today = todayParts(date);
    return (devotions || []).filter(function (d) {
      return isShownOnSite(d) && inCurrentMonth(d, today);
    }).sort(byDay);
  }

  function selectToday(devotions, date) {
    var today = todayParts(date);
    var monthDevotions = publishedThisMonth(devotions, date);
    var devotion = null;
    for (var i = 0; i < monthDevotions.length; i++) {
      if (Number(monthDevotions[i].day_number) === today.day) {
        devotion = monthDevotions[i];
        break;
      }
    }
    return { today: today, devotion: devotion, monthDevotions: monthDevotions };
  }

  // January 2027 is the first BSB series. Anything dated before that stays NASB.
  var BSB_START = '2027-01-01';

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function monthIndexOf(name) {
    var key = String(name == null ? '' : name).trim().toLowerCase();
    if (!key) return -1;
    for (var i = 0; i < MONTHS.length; i++) {
      if (MONTHS[i].toLowerCase() === key) return i;
    }
    return -1;
  }

  function chicagoIsoFromDate(date) {
    var p = {};
    new Intl.DateTimeFormat('en-US', {
      timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(date).forEach(function (part) {
      p[part.type] = part.value;
    });
    if (!p.year || !p.month || !p.day) return '';
    return p.year + '-' + p.month + '-' + p.day;
  }

  // Calendar date only. A YYYY-MM-DD string is used as written so a date-only
  // value does not shift across the Chicago/UTC line. Timestamps and Dates
  // are read in America/Chicago, the same zone as the devotion calendar.
  function calendarIso(value) {
    if (value == null || value === '') return '';
    if (typeof value === 'string') {
      var match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
      return match ? match[1] + '-' + match[2] + '-' + match[3] : '';
    }
    var date = null;
    if (typeof value.toDate === 'function') date = value.toDate();
    else if (Object.prototype.toString.call(value) === '[object Date]') date = value;
    else if (typeof value === 'object') {
      var seconds = value.seconds != null ? value.seconds : value._seconds;
      if (seconds != null && isFinite(Number(seconds))) date = new Date(Number(seconds) * 1000);
    }
    if (!date || isNaN(date.getTime())) return '';
    return chicagoIsoFromDate(date);
  }

  function devotionIsoDate(devotion, fallbackYear) {
    if (!devotion || typeof devotion !== 'object') return '';
    var fromUnlock = calendarIso(devotion.unlock_date);
    if (fromUnlock) return fromUnlock;
    var monthIndex = monthIndexOf(devotion.month);
    if (monthIndex < 0) return '';
    var day = Number(devotion.day_number);
    if (!day || day < 1 || day > 31) day = 1;
    var yearSource = (devotion.year != null && String(devotion.year).trim() !== '')
      ? devotion.year
      : fallbackYear;
    var year = Number(yearSource);
    if (!year || !isFinite(year)) return '';
    return year + '-' + pad2(monthIndex + 1) + '-' + pad2(day);
  }

  function explicitTranslation(value) {
    if (value == null) return '';
    var text = String(value).replace(/^\(+/, '').replace(/\)+$/, '').trim();
    if (!text) return '';
    if (/^nasb\b/i.test(text)) return 'NASB';
    if (/^bsb\b/i.test(text) || /berean/i.test(text)) return 'BSB';
    return text;
  }

  // A translation field on the devotion wins. Otherwise the devotion date
  // decides: before 2027-01-01 is NASB, and that day onward is BSB. When the
  // row has no year and no unlock date, fallbackYear is the series year the
  // page is showing (America/Chicago). An undatable row stays NASB.
  function translationLabel(devotion, fallbackYear) {
    var explicit = explicitTranslation(devotion && devotion.translation);
    if (explicit) return explicit;
    var iso = devotionIsoDate(devotion, fallbackYear);
    if (!iso) return 'NASB';
    return iso >= BSB_START ? 'BSB' : 'NASB';
  }

  function referenceHasTranslationTag(ref, tag) {
    var text = String(ref || '');
    if (/\(\s*nasb\s*\)/i.test(text) || /\(\s*bsb\s*\)/i.test(text)) return true;
    if (!tag) return false;
    var escaped = String(tag).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp('\\(\\s*' + escaped + '\\s*\\)', 'i').test(text);
  }

  // Escaped reference, with one translation tag. A reference that already
  // says (NASB) or (BSB) is left alone so the tag is not doubled.
  function verseRefText(devotion, fallbackYear) {
    var ref = devotion && devotion.verse_reference != null ? String(devotion.verse_reference) : '';
    if (!ref) return '';
    var tag = translationLabel(devotion, fallbackYear);
    if (referenceHasTranslationTag(ref, tag)) return esc(ref);
    if (!tag) return esc(ref);
    return esc(ref) + ' (' + esc(tag) + ')';
  }

  function todayBlockHtml(devotion, today) {
    if (!devotion || !today) return '';
    return '<section class="today-dev">' +
      '<div class="today-dev-head">' +
        '<span class="today-dev-eyebrow">Today&rsquo;s Devotion</span>' +
        '<span class="today-dev-date">' + esc(today.monthName) + ' ' + today.day + ', ' + today.year + '</span>' +
      '</div>' +
      '<p class="today-dev-day">Day ' + esc(devotion.day_number) + (devotion.theme ? ' &middot; ' + esc(devotion.theme) : '') + '</p>' +
      '<h2 class="today-dev-title">' + esc(devotion.title || 'Untitled') + '</h2>' +
      (devotion.verse_text ? '<blockquote class="today-dev-verse">&ldquo;' + esc(devotion.verse_text) + '&rdquo;</blockquote>' : '') +
      (devotion.verse_reference ? '<p class="today-dev-ref">&mdash; ' + verseRefText(devotion, today.year) + '</p>' : '') +
      '<p class="today-dev-note">The written devotion, audio version, reflection questions and prayer are in the app.</p>' +
      '<a class="btn-primary" href="' + APP_URL + '" target="_blank" rel="noopener">Read the Full Devotion</a>' +
    '</section>';
  }

  function homePeekHtml(devotion, today) {
    if (!devotion || !today) return '';
    var free = Number(devotion.day_number) === 1;
    var body = devotion.devotion_body || devotion.body_1 || '';
    var access = free ? 'Free' : 'Pro';
    return '<div class="peek-card fade-in visible">' +
      '<p class="peek-day">Today &middot; ' + esc(today.monthName) + ' ' + today.day + ' &middot; Day ' + esc(devotion.day_number) + ' &mdash; ' + access + '</p>' +
      '<h3>' + esc(devotion.title || '') + '</h3>' +
      (devotion.verse_text
        ? '<p class="peek-verse">&ldquo;' + clip(devotion.verse_text, 80) + '&rdquo;' +
          (devotion.verse_reference ? ' &mdash; ' + esc(devotion.verse_reference) : '') + '</p>'
        : '') +
      (body ? '<p>' + clip(body, 140) + '</p>' : '') +
      '<div class="peek-cta"><a href="pages/devotions.html" class="btn-ghost">Read Full Devotion</a></div>' +
    '</div>';
  }

  return {
    TZ: TZ,
    MONTHS: MONTHS,
    todayParts: todayParts,
    isShownOnSite: isShownOnSite,
    publishedThisMonth: publishedThisMonth,
    selectToday: selectToday,
    todayBlockHtml: todayBlockHtml,
    homePeekHtml: homePeekHtml,
    translationLabel: translationLabel,
    verseRefText: verseRefText,
    devotionIsoDate: devotionIsoDate
  };
});
