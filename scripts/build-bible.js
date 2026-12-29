#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { displayName, slugify, chapterPath, bookPath } = require('./bible-books');

const root = path.join(__dirname, '..');
const bibleDir = path.join(root, 'bible');
const SITE = 'https://www.forgefaith.net';
const APP_URL = 'https://apps.apple.com/us/app/forge-faith-mens-devotional/id6781935591';
const OFFER = 'Read your first full day free, no payment needed. Then try Forge Faith free for 7 days.';
const CREDIT = 'Scripture quotations are from the Holy Bible, Berean Standard Bible, BSB, produced in cooperation with Bible Hub, Discovery Bible, OpenBible.com, and the Berean Bible Translation Committee. This text of God\'s Word has been dedicated to the public domain.';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function writeFile(filePath, contents) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, contents);
}

function navHtml(active) {
  const bibleClass = active ? ' class="active"' : '';
  return `<nav>
  <a href="/" class="nav-logo">
    <span class="ff-logo" role="img" aria-label="Forge Faith"></span>
  </a>
  <ul class="nav-links">
    <li><a href="/">Home</a></li>
    <li><a href="/pages/devotions.html">Devotions</a></li>
    <li><a href="/bible"${bibleClass}>Bible</a></li>
    <li><a href="/pages/prayer-wall.html">Prayer Wall</a></li>
    <li><a href="/pages/podcast.html">Podcast</a></li>
    <li><a href="/pages/merch.html">Merch</a></li>
    <li><a href="/pages/community.html">Nation</a></li>
    <li><a href="/pages/admin.html">Admin</a></li>
  </ul>
  <a href="https://apps.apple.com/us/app/id6781935591" target="_blank" rel="noopener" class="nav-cta">Download App</a>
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
  <a href="https://apps.apple.com/us/app/id6781935591" target="_blank" rel="noopener" class="nav-cta">Download App</a>
</div>`;
}

function footerHtml() {
  return `<footer>
  <div class="footer-inner">
    <div class="footer-grid">
      <div class="footer-brand">
        <div class="footer-brand-name">⚒ Forge Faith</div>
        <p>Daily devotions for men of purpose. Built by Forge Faith LLC.</p>
      </div>
      <div class="footer-col">
        <h6>App</h6>
        <ul>
          <li><a href="/pages/devotions.html">Devotions</a></li>
          <li><a href="/bible">Bible</a></li>
          <li><a href="${APP_URL}" target="_blank" rel="noopener">Download</a></li>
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
      <p class="footer-legal"><span class="footer-legal-line">${escapeHtml(CREDIT)} <a href="https://berean.bible" target="_blank" rel="noopener">berean.bible</a></span></p>
    </div>
  </div>
</footer>`;
}

function ctaHtml() {
  return `<aside class="bible-cta">
  <h2>Forge Faith: Men's Devotional</h2>
  <p>${escapeHtml(OFFER)}</p>
  <a class="btn-primary" href="${APP_URL}" target="_blank" rel="noopener">Get it on the App Store</a>
</aside>`;
}

function creditHtml() {
  return `<p class="bible-credit">${escapeHtml(CREDIT)} <a href="https://berean.bible" target="_blank" rel="noopener">https://berean.bible</a></p>`;
}

function pickerHtml() {
  return `<section class="bible-picker" id="biblePicker" aria-label="Bible passage picker">
  <div class="bible-picker-grid">
    <label>Book
      <select id="bibleBook">
        <option value="">Select book</option>
      </select>
    </label>
    <label>Chapter
      <select id="bibleChapter" disabled>
        <option value="">Select chapter</option>
      </select>
    </label>
    <label>Beginning verse
      <select id="bibleFrom" disabled>
        <option value="">Whole chapter</option>
      </select>
    </label>
    <label>Ending verse
      <select id="bibleTo" disabled>
        <option value="">Whole chapter</option>
      </select>
    </label>
  </div>
  <div class="bible-picker-actions">
    <button class="btn-primary" type="button" id="bibleRead">Read</button>
    <button class="bible-clear" type="button" id="bibleClear">Clear</button>
  </div>
</section>`;
}

function chapterVerseNumbers(verses) {
  return verses
    .filter(function (verse) { return !verse.omitted && verse.text; })
    .map(function (verse) { return verse.verse; });
}

function pageShell(opts) {
  const canonical = SITE + opts.path;
  const bodyClass = opts.bodyClass || 'bible';
  const extraHead = opts.extraHead || '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>${escapeHtml(opts.title)}</title>
<meta name="description" content="${escapeHtml(opts.description)}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Forge Faith">
<meta property="og:title" content="${escapeHtml(opts.title)}">
<meta property="og:description" content="${escapeHtml(opts.description)}">
<meta property="og:url" content="${canonical}">
<meta name="theme-color" content="#080808">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/style.css">
<link rel="stylesheet" href="/css/bible.css">
${extraHead}
<script>
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
</script>
<script defer src="/_vercel/insights/script.js"></script>
</head>
<body class="${bodyClass}"${opts.bodyAttrs || ''}>
${navHtml(true)}
${opts.main}
${footerHtml()}
<script src="/js/main.js"></script>
<script src="/js/bible.js"></script>
</body>
</html>
`;
}

function loadData() {
  const bsb = JSON.parse(fs.readFileSync(path.join(root, 'data/bsb.json'), 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'data/bsb_audio_manifest.json'), 'utf8'));
  const audio = new Map();
  for (const row of manifest.audio) {
    audio.set(row.book + '|' + row.chapter, row.url);
  }
  return { bsb, audio };
}

function chapterNeighbors(books, bookIndex, chapter) {
  const book = books[bookIndex];
  let prev = null;
  let next = null;
  if (chapter > 1) {
    prev = { book: book, chapter: chapter - 1 };
  } else if (bookIndex > 0) {
    const prevBook = books[bookIndex - 1];
    prev = { book: prevBook, chapter: prevBook.chapter_count };
  }
  if (chapter < book.chapter_count) {
    next = { book: book, chapter: chapter + 1 };
  } else if (bookIndex < books.length - 1) {
    next = { book: books[bookIndex + 1], chapter: 1 };
  }
  return { prev, next };
}

function neighborLink(neighbor, label) {
  if (!neighbor) {
    return `<span class="bible-nav-btn" aria-disabled="true">${label}</span>`;
  }
  const href = chapterPath(neighbor.book.name, neighbor.chapter);
  const title = displayName(neighbor.book.name) + ' ' + neighbor.chapter;
  return `<a class="bible-nav-btn" href="${href}" aria-label="${escapeHtml(label + ' ' + title)}">${label}</a>`;
}

function verseHtml(verses) {
  return verses
    .filter(function (verse) { return !verse.omitted && verse.text; })
    .map(function (verse) {
      return `<p class="bible-verse" id="v${verse.verse}"><span class="bible-verse-num">${verse.verse}</span>${escapeHtml(verse.text)}</p>`;
    })
    .join('\n');
}

function firstVerseSnippet(verses) {
  const first = verses.find(function (verse) { return !verse.omitted && verse.text; });
  if (!first) return '';
  const text = first.text.replace(/\s+/g, ' ').trim();
  return text.length > 140 ? text.slice(0, 137) + '…' : text;
}

function buildIndex(books) {
  const ot = books.filter(function (book) { return book.testament === 'OT'; });
  const nt = books.filter(function (book) { return book.testament === 'NT'; });

  function cards(list) {
    return list.map(function (book) {
      const name = displayName(book.name);
      const search = [name, book.name, book.abbreviation, book.usfm, slugify(book.name)].join(' ');
      return `<a class="bible-book-card" href="${bookPath(book.name)}" data-search="${escapeHtml(search)}"><strong>${escapeHtml(name)}</strong><span>${book.chapter_count} chapter${book.chapter_count === 1 ? '' : 's'}</span></a>`;
    }).join('\n');
  }

  const main = `<main class="bible-main">
  <p class="bible-kicker">Berean Standard Bible</p>
  <h1>Read the Bible</h1>
  <p class="bible-lead">A free public-domain Bible with chapter audio. Choose a book, then a chapter, then an optional verse range. No account needed.</p>
  ${pickerHtml()}
  <div class="bible-continue" id="bibleContinue">
    <div>
      <span>Continue reading</span>
      <strong id="bibleContinueLabel">John 3</strong>
    </div>
    <a class="btn-outline" id="bibleContinueLink" href="/bible/john/3">Open</a>
  </div>
  <label class="bible-kicker" for="bibleSearch">Find a book</label>
  <input class="bible-search" id="bibleSearch" type="search" placeholder="Search books" autocomplete="off">
  <h2 class="bible-section-title">Old Testament</h2>
  <div class="bible-book-grid">${cards(ot)}</div>
  <h2 class="bible-section-title">New Testament</h2>
  <div class="bible-book-grid">${cards(nt)}</div>
  ${ctaHtml()}
  ${creditHtml()}
</main>`;

  writeFile(path.join(bibleDir, 'index.html'), pageShell({
    title: 'Bible (BSB) | Forge Faith',
    description: 'Read the Berean Standard Bible free, with chapter audio. A public-domain Bible from Forge Faith.',
    path: '/bible',
    main: main
  }));
}

function buildBookPage(book) {
  const name = displayName(book.name);
  const chapters = [];
  for (let i = 1; i <= book.chapter_count; i++) {
    chapters.push(`<a href="${chapterPath(book.name, i)}">${i}</a>`);
  }
  const main = `<main class="bible-main">
  <p class="bible-kicker"><a href="/bible">Bible</a> · ${book.testament === 'OT' ? 'Old Testament' : 'New Testament'}</p>
  <h1>${escapeHtml(name)}</h1>
  <p class="bible-lead">Choose a chapter. Each chapter includes the BSB text and Bob Souer audio.</p>
  ${pickerHtml()}
  <div class="bible-chapter-grid">${chapters.join('')}</div>
  ${ctaHtml()}
  ${creditHtml()}
</main>`;

  writeFile(path.join(bibleDir, slugify(book.name), 'index.html'), pageShell({
    title: name + ' (BSB) | Forge Faith',
    description: 'Read ' + name + ' in the Berean Standard Bible, with chapter audio. Free from Forge Faith.',
    path: bookPath(book.name),
    bodyAttrs: ` data-book="${escapeHtml(name)}" data-slug="${slugify(book.name)}"`,
    main: main
  }));
}

function buildChapterPage(books, bookIndex, chapterData, audioUrl) {
  const book = books[bookIndex];
  const name = displayName(book.name);
  const chapter = chapterData.chapter;
  const neighbors = chapterNeighbors(books, bookIndex, chapter);
  const snippet = firstVerseSnippet(chapterData.verses);
  const description = name + ' ' + chapter + ' in the Berean Standard Bible. ' + snippet;
  const pathName = chapterPath(book.name, chapter);

  const verseNumbers = chapterVerseNumbers(chapterData.verses);
  const main = `<main class="bible-main">
  <div class="bible-toolbar">
    ${neighborLink(neighbors.prev, 'Prev')}
    <p class="bible-crumb"><a href="/bible">Bible</a> · <a href="${bookPath(book.name)}">${escapeHtml(name)}</a></p>
    ${neighborLink(neighbors.next, 'Next')}
  </div>
  ${pickerHtml()}
  <p class="bible-kicker">Berean Standard Bible</p>
  <h1 id="bibleHeading">${escapeHtml(name)} ${chapter}</h1>
  <div class="bible-toolbar">
    <button class="bible-listen" type="button" data-bible-play aria-pressed="false">Listen</button>
  </div>
  <div class="bible-player" id="biblePlayer">
    <div class="bible-player-row">
      <span class="bible-player-time" id="bibleTime">0:00 / 0:00</span>
      <input id="bibleSeek" type="range" min="0" max="1000" value="0" aria-label="Seek chapter audio">
    </div>
    <p class="bible-player-note">Bob Souer narration of this chapter. A verse range still plays the chapter audio.</p>
  </div>
  <audio id="bibleAudio" preload="none" playsinline src="${escapeHtml(audioUrl)}"></audio>
  <div class="bible-verses">
    ${verseHtml(chapterData.verses)}
  </div>
  ${ctaHtml()}
  ${creditHtml()}
</main>
<div class="bible-dock">
  ${neighborLink(neighbors.prev, 'Prev')}
  <button class="bible-listen" type="button" data-bible-play aria-pressed="false">Listen</button>
  <button class="bible-clear" type="button" data-bible-clear>Clear</button>
  ${neighborLink(neighbors.next, 'Next')}
</div>`;

  writeFile(path.join(bibleDir, slugify(book.name), String(chapter), 'index.html'), pageShell({
    title: name + ' ' + chapter + ' (BSB) | Forge Faith',
    description: description,
    path: pathName,
    bodyClass: 'bible bible-chapter',
    bodyAttrs: ` data-book="${escapeHtml(name)}" data-slug="${slugify(book.name)}" data-chapter="${chapter}" data-verses="${verseNumbers.join(',')}"`,
    main: main
  }));
}

function buildSitemap(books) {
  const urls = [
    SITE + '/',
    SITE + '/bible',
    SITE + '/luke',
    SITE + '/pages/devotions.html',
    SITE + '/pages/prayer-wall.html',
    SITE + '/pages/podcast.html',
    SITE + '/pages/merch.html',
    SITE + '/pages/community.html'
  ];
  books.forEach(function (book) {
    urls.push(SITE + bookPath(book.name));
    for (let i = 1; i <= book.chapter_count; i++) {
      urls.push(SITE + chapterPath(book.name, i));
    }
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(function (url) { return '  <url><loc>' + url + '</loc></url>'; }).join('\n')}
</urlset>
`;
  writeFile(path.join(root, 'sitemap.xml'), xml);
}

function build() {
  const { bsb, audio } = loadData();
  if (!Array.isArray(bsb.books) || bsb.books.length !== 66) {
    throw new Error('Expected 66 BSB books');
  }

  fs.rmSync(bibleDir, { recursive: true, force: true });
  fs.mkdirSync(bibleDir, { recursive: true });

  buildIndex(bsb.books);
  writeFile(path.join(bibleDir, 'books.json'), JSON.stringify({
    books: bsb.books.map(function (book) {
      return {
        name: displayName(book.name),
        slug: slugify(book.name),
        testament: book.testament,
        chapter_count: book.chapter_count,
        chapters: book.chapters.map(function (chapterData) {
          return chapterVerseNumbers(chapterData.verses);
        })
      };
    })
  }));

  let chapters = 0;
  bsb.books.forEach(function (book, bookIndex) {
    buildBookPage(book);
    book.chapters.forEach(function (chapterData) {
      const url = audio.get(book.name + '|' + chapterData.chapter);
      if (!url) {
        throw new Error('Missing audio for ' + book.name + ' ' + chapterData.chapter);
      }
      buildChapterPage(bsb.books, bookIndex, chapterData, url);
      chapters += 1;
    });
  });

  if (chapters !== 1189) {
    throw new Error('Expected 1189 chapters, wrote ' + chapters);
  }

  buildSitemap(bsb.books);
  console.log('Wrote Bible reader: 66 books, ' + chapters + ' chapters');
}

if (require.main === module) {
  build();
}

module.exports = { build, escapeHtml, firstVerseSnippet };
