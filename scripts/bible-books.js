'use strict';

// Public URL slugs and display names for the 66 BSB books.
// Data uses "Psalm"; the site uses the more familiar "Psalms".

const DISPLAY_NAMES = {
  Psalm: 'Psalms'
};

const SLUG_ALIASES = {
  psalm: 'psalms',
  'song-of-songs': 'song-of-solomon',
  canticles: 'song-of-solomon'
};

function displayName(bookName) {
  return DISPLAY_NAMES[bookName] || bookName;
}

function slugify(bookName) {
  return displayName(bookName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function chapterPath(bookName, chapter) {
  return '/bible/' + slugify(bookName) + '/' + chapter;
}

function bookPath(bookName) {
  return '/bible/' + slugify(bookName);
}

module.exports = {
  DISPLAY_NAMES,
  SLUG_ALIASES,
  displayName,
  slugify,
  chapterPath,
  bookPath
};
