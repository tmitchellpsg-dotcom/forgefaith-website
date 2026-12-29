const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const OFFER = 'Read your first full day free, no payment needed. Then try Forge Faith free for 7 days.';
const APP_URL = 'https://apps.apple.com/us/app/forge-faith-mens-devotional/id6781935591';

test('podcast page features the newest episode, testimony, and app offer', function () {
  const html = fs.readFileSync(path.join(root, 'pages/podcast.html'), 'utf8');
  const featuredStart = html.indexOf('<!-- FEATURED: LATEST EPISODE -->');
  const moreStart = html.indexOf('<!-- MORE EPISODES');
  assert.ok(featuredStart >= 0);
  assert.ok(moreStart > featuredStart);

  const featured = html.slice(featuredStart, moreStart);
  assert.match(featured, /New Year's Eve: God Is Doing a New Thing/);
  assert.match(featured, /December 29, 2026/);
  assert.match(featured, /Isaiah 43:18-19/);
  assert.match(featured, /11:39/);
  assert.match(featured, /https:\/\/www\.youtube-nocookie\.com\/embed\/smBnNXbu280/);
  assert.match(featured, /loading="lazy"/);
  assert.match(featured, /https:\/\/youtu\.be\/smBnNXbu280/);
  assert.match(featured, /Watch on YouTube/);
  assert.match(featured, /Tim closes out 2026 with Isaiah 43:18-19/);

  assert.match(html, /My Heart Attack, Heaven &amp; the Moment Fear Turned into Faith/);
  assert.match(html, /youtube-nocookie\.com\/embed\/pby00aL_Axk/);
  assert.match(html, new RegExp(OFFER.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(html, new RegExp(APP_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(html, /href="podcast\.html" class="active">Podcast/);
  assert.doesNotMatch(html, /Coming Soon/);
});

test('nav podcast links and /podcast redirects stay pointed at the podcast page', function () {
  const pages = [
    'index.html',
    'pages/devotions.html',
    'pages/prayer-wall.html',
    'pages/podcast.html',
    'pages/merch.html',
    'pages/community.html',
    'pages/privacy.html',
    'pages/terms.html',
    'pages/contact.html',
    'luke/index.html'
  ];
  for (const file of pages) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    assert.match(html, /href="(?:\/pages\/|pages\/)?podcast\.html">Podcast/, file);
  }

  const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  const podcastRedirects = vercel.redirects.filter(function (rule) {
    return rule.source === '/podcast' || rule.source === '/podcast/';
  });
  assert.equal(podcastRedirects.length, 2);
  for (const rule of podcastRedirects) {
    assert.equal(rule.destination, '/pages/podcast.html');
  }
});
