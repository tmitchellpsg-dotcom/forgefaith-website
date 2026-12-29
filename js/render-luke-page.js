// Builds luke/index.html from luke/readings.json so the public page
// keeps the family reading text verbatim.
const fs = require('fs');
const path = require('path');

const APP_URL = 'https://apps.apple.com/us/app/id6781935591';
const APP_BADGE_SVG = '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" style="display:block;"><path d="M16.36 12.79c.02 2.5 2.2 3.33 2.23 3.35-.02.06-.35 1.2-1.15 2.38-.69 1.02-1.41 2.03-2.55 2.05-1.11.02-1.47-.66-2.75-.66-1.28 0-1.68.64-2.73.68-1.1.04-1.93-1.1-2.63-2.11-1.43-2.07-2.53-5.86-1.06-8.42.73-1.27 2.04-2.08 3.46-2.1 1.07-.02 2.09.72 2.75.72.66 0 1.89-.89 3.19-.76.54.02 2.07.22 3.05 1.65-.08.05-1.82 1.07-1.8 3.22M14.3 5.2c.59-.71.98-1.7.87-2.7-.84.03-1.86.56-2.47 1.27-.54.63-1.02 1.64-.89 2.6.94.07 1.9-.47 2.49-1.17"/></svg>';

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function paras(text) {
  return String(text).split(/\n\n+/).map(function (paragraph) {
    return '      <p>' + esc(paragraph) + '</p>';
  }).join('\n');
}

function renderChecklist(days) {
  return days.map(function (day) {
    const n = day.day;
    return [
      '        <label class="check">',
      '          <input type="checkbox" data-day="' + n + '" aria-label="' + esc(day.chapter) + ', ' + esc(day.date) + '">',
      '          <span class="ch">' + esc(day.chapter) + '</span>',
      '          <span class="dt">' + esc(day.date) + '</span>',
      '        </label>'
    ].join('\n');
  }).join('\n');
}

function renderDay(day) {
  const n = day.day;
  return [
    '    <article class="day" id="day-' + n + '" data-day="' + n + '">',
    '      <header class="day-head">',
    '        <p class="day-kicker">Day ' + n + ' <span aria-hidden="true">·</span> ' + esc(day.date) + '</p>',
    '        <h2><span class="ch-label">' + esc(day.chapter) + '</span>' + esc(day.title) + '</h2>',
    '      </header>',
    '      <p class="what"><span class="label">What happens</span>' + esc(day.what_happens) + '</p>',
    '      <blockquote>',
    '        <p>' + esc(day.key_verse) + '</p>',
    '        <cite>' + esc(day.reference) + '</cite>',
    '      </blockquote>',
    '      <div class="note">',
    '        <p class="label">Note</p>',
    paras(day.note).replace(/^      /gm, '        '),
    '      </div>',
    '      <div class="callout">',
    '        <p><span class="label">Christmas</span>' + esc(day.christmas_tie_in) + '</p>',
    '      </div>',
    '      <div class="callout">',
    '        <p><span class="label">Family challenge</span>' + esc(day.family_challenge) + '</p>',
    '      </div>',
    '      <div class="callout">',
    '        <p><span class="label">Talk About It</span>' + esc(day.talk_question) + '</p>',
    '      </div>',
    '    </article>'
  ].join('\n');
}

function renderJump(days) {
  const today = '    <a class="today-chip is-hidden" id="todayChip" href="#days">Today</a>';
  const links = days.map(function (day) {
    return '    <a href="#day-' + day.day + '" aria-label="' + esc(day.date) + ', ' + esc(day.chapter) + '"><span aria-hidden="true">' + day.day + '</span></a>';
  });
  return [today].concat(links).join('\n');
}

function renderPage(data) {
  if (!data || !Array.isArray(data.days) || data.days.length !== 24) {
    throw new Error('Read Luke content must include 24 days');
  }
  data.days.forEach(function (day, index) {
    if (day.day !== index + 1) throw new Error('Day numbers must be 1 through 24 in order');
    ['date', 'chapter', 'title', 'what_happens', 'key_verse', 'reference', 'note', 'christmas_tie_in', 'family_challenge', 'talk_question'].forEach(function (key) {
      if (!day[key] || !String(day[key]).trim()) throw new Error('Day ' + day.day + ' is missing ' + key);
    });
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Read Luke in December — Forge Faith</title>
<meta name="description" content="Read the Gospel of Luke with your family this December. One free chapter a day from December 1 to Christmas Eve. No sign-up and no paywall.">
<link rel="canonical" href="https://www.forgefaith.net/luke">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Forge Faith">
<meta property="og:title" content="Read Luke in December">
<meta property="og:description" content="Read the Gospel of Luke with your family this December. One free chapter a day from December 1 to Christmas Eve. No sign-up and no paywall.">
<meta property="og:url" content="https://www.forgefaith.net/luke">
<meta property="og:image" content="https://www.forgefaith.net/images/forge-faith-home-hero.webp">
<meta property="og:image:secure_url" content="https://www.forgefaith.net/images/forge-faith-home-hero.webp">
<meta property="og:image:type" content="image/webp">
<meta property="og:image:width" content="1672">
<meta property="og:image:height" content="941">
<meta property="og:image:alt" content="Forge Faith neon logo on a brick wall">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Read Luke in December">
<meta name="twitter:description" content="Read the Gospel of Luke with your family this December. One free chapter a day from December 1 to Christmas Eve. No sign-up and no paywall.">
<meta name="twitter:image" content="https://www.forgefaith.net/images/forge-faith-home-hero.webp">
<meta name="twitter:image:alt" content="Forge Faith neon logo on a brick wall">
<meta name="theme-color" content="#080808">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/style.css">
<link rel="stylesheet" href="/css/luke.css">
<script>
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
</script>
<script defer src="/_vercel/insights/script.js"></script>
</head>
<body class="luke">

<nav>
  <a href="/" class="nav-logo">
    <span class="ff-logo" role="img" aria-label="Forge Faith"></span>
  </a>
  <ul class="nav-links">
    <li><a href="/">Home</a></li>
    <li><a href="/pages/devotions.html">Devotions</a></li>
    <li><a href="/bible">Bible</a></li>
    <li><a href="/pages/prayer-wall.html">Prayer Wall</a></li>
    <li><a href="/pages/podcast.html">Podcast</a></li>
    <li><a href="/pages/merch.html">Merch</a></li>
    <li><a href="/pages/community.html">Nation</a></li>
    <li><a href="/pages/admin.html">Admin</a></li>
  </ul>
  <a href="${APP_URL}" target="_blank" rel="noopener" class="nav-cta">Download App</a>
  <button class="hamburger" id="hamburger" aria-label="Menu">
    <span></span><span></span><span></span>
  </button>
</nav>
<div class="mobile-menu" id="mobileMenu">
  <a href="/">Home</a>
  <a href="/pages/devotions.html">Devotions</a>
  <a href="/bible">Bible</a>
  <a href="/pages/prayer-wall.html">Prayer Wall</a>
  <a href="/pages/podcast.html">Podcast</a>
  <a href="/pages/merch.html">Merch</a>
  <a href="/pages/community.html">Nation</a>
  <a href="/pages/admin.html">Admin</a>
  <a href="${APP_URL}" target="_blank" rel="noopener" class="nav-cta">Download App</a>
</div>

<header class="page-hero luke-hero">
  <p class="hero-eyebrow">Free family challenge</p>
  <h1>Read Luke in December</h1>
  <p class="hero-when">December 1–24 · One chapter a day · No sign-up</p>
  <div class="hero-actions">
    <a class="btn-primary" href="#checklist">Printable checklist</a>
    <a class="btn-outline" href="#days">All 24 days</a>
  </div>
</header>

<main>
  <section class="intro" aria-label="About this challenge">
    <div class="wrap">
${paras(data.intro)}
    </div>
  </section>

  <section class="days" id="days" aria-label="Daily readings">
    <div class="day-jump" role="navigation" aria-label="Jump to a day">
${renderJump(data.days)}
    </div>
    <div class="wrap">
      <p class="days-lead" id="todayNote">Every chapter is open. Read Luke 1 on December 1 and finish on Christmas Eve, or start with whichever day your family is on.</p>
${data.days.map(renderDay).join('\n')}
    </div>
  </section>

  <section class="checklist" id="checklist" aria-labelledby="checklist-heading">
    <div class="print-sheet">
      <p class="print-kicker">Forge Faith · Free family challenge</p>
      <h2 id="checklist-heading">Reading checklist</h2>
      <p class="print-sub">Read Luke in December · one chapter a day · December 1–24 · forgefaith.net/luke</p>
      <p class="check-lead">Twenty-four boxes, one for each chapter. Check them on this device as you go, or print a one-page copy for the fridge.</p>
      <div class="print-actions">
        <button type="button" class="btn-primary" id="printChecklist">Print checklist</button>
      </div>
      <div class="check-grid">
${renderChecklist(data.days)}
      </div>
      <p class="print-foot">forgefaith.net/luke · Completely free. No sign-up.</p>
    </div>
  </section>

  <section class="closing-block" id="closing" aria-label="Closing">
    <div class="wrap">
      <div class="closing-copy">
${paras(data.closing)}
      </div>
      <div class="app-invite">
        <div class="app-badge-row">
          <a href="${APP_URL}" target="_blank" rel="noopener" class="app-badge" aria-label="Download Forge Faith on the App Store">
            <div class="app-badge-icon" aria-hidden="true">${APP_BADGE_SVG}</div>
            <div><small>Download on the</small><strong>App Store</strong></div>
          </a>
        </div>
      </div>
    </div>
  </section>
</main>

<footer>
  <div class="footer-inner">
    <div class="footer-grid">
      <div class="footer-brand">
        <div class="footer-brand-name">⚒ Forge Faith</div>
        <p>Daily devotions for men of purpose. Built by Forge Faith LLC.</p>
        <div class="footer-socials">
          <a href="#" title="Facebook">f</a>
          <a href="#" title="Instagram">ig</a>
          <a href="#" title="YouTube">yt</a>
        </div>
      </div>
      <div class="footer-col">
        <h6>App</h6>
        <ul>
          <li><a href="/pages/devotions.html">Devotions</a></li>
          <li><a href="${APP_URL}" target="_blank" rel="noopener">Download</a></li>
          <li><a href="/pages/podcast.html">Podcast</a></li>
          <li><a href="/pages/merch.html">Merch</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h6>Community</h6>
        <ul>
          <li><a href="/luke">Read Luke in December</a></li>
          <li><a href="/pages/prayer-wall.html">Prayer Wall</a></li>
          <li><a href="/pages/community.html">Nation</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h6>Company</h6>
        <ul>
          <li><a href="/pages/privacy.html">Privacy Policy</a></li>
          <li><a href="/pages/terms.html">Terms of Use</a></li>
          <li><a href="/pages/contact.html">Contact</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <p>© 2026 Forge Faith LLC. All rights reserved.</p>
      <p class="footer-verse">"As iron sharpens iron" — Prov 27:17</p>
      <p class="footer-legal">Scripture quotations taken from the (NASB&reg;) New American Standard Bible&reg;, Copyright &copy; 1960, 1971, 1977, 1995, 2020 by The Lockman Foundation. Used by permission. All rights reserved. <a href="https://www.lockman.org" target="_blank" rel="noopener">www.lockman.org</a></p>
    </div>
  </div>
</footer>

<script src="/js/luke-today.js"></script>
<script src="/js/main.js"></script>
<script>
(function () {
  var storageKey = window.ffLukeStorageKey || 'ff-luke-2026';
  var boxes = document.querySelectorAll('.check input[data-day]');
  function readSaved() {
    try {
      var raw = localStorage.getItem(storageKey);
      return window.ffLukeSavedChecks ? window.ffLukeSavedChecks(raw) : [];
    } catch (err) {
      return [];
    }
  }
  boxes.forEach(function (box) {
    var day = +box.getAttribute('data-day');
    box.checked = readSaved().indexOf(day) !== -1;
    box.addEventListener('change', function () {
      if (!window.ffLukeToggleCheck) return;
      try {
        localStorage.setItem(storageKey, JSON.stringify(window.ffLukeToggleCheck(readSaved(), day, box.checked)));
      } catch (err) {}
    });
  });

  var printBtn = document.getElementById('printChecklist');
  if (printBtn) printBtn.addEventListener('click', function () { window.print(); });

  if (!window.ffLukeTodayDay) return;
  var day = window.ffLukeTodayDay();
  if (!day) return;
  var card = document.getElementById('day-' + day);
  if (card) {
    card.classList.add('is-today');
    card.setAttribute('aria-current', 'date');
    var flag = document.createElement('p');
    flag.className = 'today-flag';
    flag.textContent = 'Today';
    card.insertBefore(flag, card.firstChild);
  }
  var chip = document.querySelector('.day-jump a[href="#day-' + day + '"]');
  if (chip) {
    chip.classList.add('is-today');
    chip.setAttribute('aria-current', 'date');
    var bar = chip.parentElement;
    if (bar) bar.scrollLeft = chip.offsetLeft - (bar.clientWidth / 2) + (chip.offsetWidth / 2);
  }
  var note = document.getElementById('todayNote');
  if (note) note.textContent = 'Today is December ' + day + '. Luke ' + day + ' is highlighted below, and the other days stay open.';
  var jump = document.getElementById('todayChip');
  if (jump) {
    jump.classList.remove('is-hidden');
    jump.href = '#day-' + day;
    jump.textContent = 'Today';
    jump.setAttribute('aria-label', 'Jump to today, Luke ' + day);
  }
})();
</script>
</body>
</html>
`;
}

function main() {
  const jsonPath = path.join(__dirname, '../luke/readings.json');
  const outPath = path.join(__dirname, '../luke/index.html');
  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  fs.writeFileSync(outPath, renderPage(data));
}

module.exports = { renderPage: renderPage, esc: esc, APP_URL: APP_URL };

if (require.main === module) main();
