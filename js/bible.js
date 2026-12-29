(function () {
  var LAST_KEY = 'ff-bible-last';
  var books = [];

  function $(id) { return document.getElementById(id); }

  function saveLast(state) {
    try {
      localStorage.setItem(LAST_KEY, JSON.stringify(state));
    } catch (err) {}
  }

  function readLast() {
    try {
      var raw = localStorage.getItem(LAST_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  function clearLast() {
    try { localStorage.removeItem(LAST_KEY); } catch (err) {}
  }

  function formatTime(seconds) {
    if (!isFinite(seconds) || seconds < 0) return '0:00';
    var m = Math.floor(seconds / 60);
    var s = Math.floor(seconds % 60);
    return m + ':' + String(s).padStart(2, '0');
  }

  function queryRange() {
    var params = new URLSearchParams(window.location.search);
    var from = Number(params.get('from'));
    var to = Number(params.get('to'));
    return {
      from: from > 0 ? from : null,
      to: to > 0 ? to : null
    };
  }

  function rangeLabel(book, chapter, from, to) {
    if (!from && !to) return book + ' ' + chapter;
    var start = from || to;
    var end = to || from;
    if (start === end) return book + ' ' + chapter + ':' + start;
    return book + ' ' + chapter + ':' + start + '-' + end;
  }

  function passageUrl(slug, chapter, from, to) {
    var url = '/bible/' + slug + '/' + chapter;
    if (from || to) {
      var start = from || to;
      var end = to || from;
      if (end < start) end = start;
      url += '?from=' + start + '&to=' + end;
    }
    return url;
  }

  function findBook(slug) {
    for (var i = 0; i < books.length; i++) {
      if (books[i].slug === slug) return books[i];
    }
    return null;
  }

  function fillSelect(select, values, placeholder, selected) {
    if (!select) return;
    select.innerHTML = '';
    var first = document.createElement('option');
    first.value = '';
    first.textContent = placeholder;
    select.appendChild(first);
    values.forEach(function (value) {
      var option = document.createElement('option');
      option.value = String(value);
      option.textContent = String(value);
      if (String(selected) === String(value)) option.selected = true;
      select.appendChild(option);
    });
  }

  function stopAudio() {
    var audio = $('bibleAudio');
    if (!audio) return;
    audio.pause();
    try { audio.currentTime = 0; } catch (err) {}
    var player = $('biblePlayer');
    if (player) player.classList.remove('show');
    document.querySelectorAll('[data-bible-play]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', 'false');
      btn.textContent = 'Listen';
    });
  }

  function clearAll() {
    stopAudio();
    clearLast();
    var search = $('bibleSearch');
    if (search) {
      search.value = '';
      search.dispatchEvent(new Event('input'));
    }
    window.location.href = '/bible';
  }

  function applyRangeToChapter() {
    var root = document.body;
    if (!root.classList.contains('bible-chapter')) return;
    var book = root.getAttribute('data-book');
    var chapter = root.getAttribute('data-chapter');
    var range = queryRange();
    var verses = Array.prototype.slice.call(document.querySelectorAll('.bible-verse'));
    var numbers = verses.map(function (node) {
      return Number((node.id || '').replace('v', ''));
    });
    var last = numbers.length ? numbers[numbers.length - 1] : null;
    var from = range.from;
    var to = range.to;
    if (from && !to) to = last;
    if (to && !from) from = numbers[0] || 1;
    if (from && to && to < from) to = from;

    verses.forEach(function (node) {
      var verse = Number((node.id || '').replace('v', ''));
      var show = !from || (verse >= from && verse <= to);
      node.hidden = !show;
    });

    var heading = $('bibleHeading');
    var label = rangeLabel(book, chapter, from, to);
    if (heading) heading.textContent = label;
    if (from || to) {
      document.title = label + ' (BSB) | Forge Faith';
    }
  }

  function setupContinue() {
    var last = readLast();
    var box = $('bibleContinue');
    if (!(last && last.slug && last.chapter && box)) return;
    var link = $('bibleContinueLink');
    var label = $('bibleContinueLabel');
    if (link) link.href = passageUrl(last.slug, last.chapter, last.from, last.to);
    if (label) label.textContent = rangeLabel(last.book || 'Bible', last.chapter, last.from, last.to);
    box.classList.add('show');
  }

  function setupBookSearch() {
    var search = $('bibleSearch');
    var cards = document.querySelectorAll('.bible-book-card');
    if (!search) return;
    search.addEventListener('input', function () {
      var q = search.value.trim().toLowerCase();
      cards.forEach(function (card) {
        var hay = (card.getAttribute('data-search') || '').toLowerCase();
        card.classList.toggle('is-hidden', q !== '' && hay.indexOf(q) === -1);
      });
    });
  }

  function setupPicker() {
    var bookSelect = $('bibleBook');
    var chapterSelect = $('bibleChapter');
    var fromSelect = $('bibleFrom');
    var toSelect = $('bibleTo');
    var readBtn = $('bibleRead');
    if (!bookSelect || !chapterSelect || !fromSelect || !toSelect) return;

    var currentSlug = document.body.getAttribute('data-slug') || '';
    var currentChapter = document.body.getAttribute('data-chapter') || '';
    var range = queryRange();

    function selectedBook() {
      return findBook(bookSelect.value);
    }

    function chapterVerses() {
      var book = selectedBook();
      var chapter = Number(chapterSelect.value);
      if (!book || !chapter) return [];
      return book.chapters[chapter - 1] || [];
    }

    function syncEndingOptions() {
      var verses = chapterVerses();
      var from = Number(fromSelect.value);
      var allowed = from ? verses.filter(function (verse) { return verse >= from; }) : verses;
      var selected = Number(toSelect.value);
      if (from && selected && selected < from) selected = from;
      fillSelect(toSelect, allowed, from ? 'Verse ' + from : 'Whole chapter', selected || '');
      toSelect.disabled = !verses.length;
    }

    function populateBooks() {
      bookSelect.innerHTML = '<option value="">Select book</option>';
      books.forEach(function (book) {
        var option = document.createElement('option');
        option.value = book.slug;
        option.textContent = book.name;
        if (book.slug === currentSlug) option.selected = true;
        bookSelect.appendChild(option);
      });
    }

    function populateChapters(keepChapter) {
      var book = selectedBook();
      var chapters = [];
      if (book) {
        for (var i = 1; i <= book.chapter_count; i++) chapters.push(i);
      }
      fillSelect(chapterSelect, chapters, 'Select chapter', keepChapter || '');
      chapterSelect.disabled = !book;
    }

    function populateVerses(from, to) {
      var verses = chapterVerses();
      fillSelect(fromSelect, verses, 'Whole chapter', from || '');
      fromSelect.disabled = !verses.length;
      syncEndingOptions();
      if (to) toSelect.value = String(to);
      if (from && Number(toSelect.value) && Number(toSelect.value) < from) {
        toSelect.value = String(from);
      }
    }

    function resetVerses() {
      fillSelect(fromSelect, [], 'Whole chapter', '');
      fillSelect(toSelect, [], 'Whole chapter', '');
      fromSelect.disabled = true;
      toSelect.disabled = true;
    }

    populateBooks();
    if (currentSlug) {
      populateChapters(currentChapter);
      if (currentChapter) populateVerses(range.from, range.to || range.from);
      else resetVerses();
    } else {
      populateChapters('');
      resetVerses();
    }

    bookSelect.addEventListener('change', function () {
      populateChapters('');
      resetVerses();
    });

    chapterSelect.addEventListener('change', function () {
      populateVerses('', '');
    });

    fromSelect.addEventListener('change', function () {
      syncEndingOptions();
      if (fromSelect.value && !toSelect.value) toSelect.value = fromSelect.value;
    });

    toSelect.addEventListener('change', function () {
      var from = Number(fromSelect.value);
      var to = Number(toSelect.value);
      if (from && to && to < from) toSelect.value = String(from);
    });

    if (readBtn) {
      readBtn.addEventListener('click', function () {
        var book = selectedBook();
        var chapter = chapterSelect.value;
        if (!book || !chapter) return;
        var from = fromSelect.value ? Number(fromSelect.value) : null;
        var to = toSelect.value ? Number(toSelect.value) : null;
        var verses = chapterVerses();
        if (from && !to) to = verses[verses.length - 1] || from;
        if (to && !from) from = verses[0] || 1;
        if (from && to && to < from) to = from;
        window.location.href = passageUrl(book.slug, chapter, from, to);
      });
    }
  }

  function setupClear() {
    document.querySelectorAll('#bibleClear, [data-bible-clear]').forEach(function (btn) {
      btn.addEventListener('click', clearAll);
    });
  }

  function setupChapterAudio() {
    var root = document.body;
    if (!root.classList.contains('bible-chapter')) return;

    var book = root.getAttribute('data-book');
    var slug = root.getAttribute('data-slug');
    var chapter = Number(root.getAttribute('data-chapter'));
    var range = queryRange();
    if (book && slug && chapter) {
      saveLast({
        book: book,
        slug: slug,
        chapter: chapter,
        from: range.from,
        to: range.to,
        at: Date.now()
      });
    }

    var audio = $('bibleAudio');
    var playButtons = document.querySelectorAll('[data-bible-play]');
    var player = $('biblePlayer');
    var seek = $('bibleSeek');
    var time = $('bibleTime');
    if (!audio || !playButtons.length) return;

    function setPlaying(playing) {
      playButtons.forEach(function (btn) {
        btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
        btn.textContent = playing ? 'Pause' : 'Listen';
      });
      if (player) player.classList.toggle('show', true);
    }

    function syncTime() {
      if (time) time.textContent = formatTime(audio.currentTime) + ' / ' + formatTime(audio.duration);
      if (seek && isFinite(audio.duration) && audio.duration > 0) {
        seek.value = String(Math.round((audio.currentTime / audio.duration) * 1000));
      }
    }

    playButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (audio.paused) {
          var playPromise = audio.play();
          if (playPromise && playPromise.catch) {
            playPromise.catch(function () {
              setPlaying(false);
            });
          }
        } else {
          audio.pause();
        }
      });
    });

    audio.addEventListener('play', function () { setPlaying(true); });
    audio.addEventListener('pause', function () { setPlaying(false); });
    audio.addEventListener('ended', function () { setPlaying(false); });
    audio.addEventListener('timeupdate', syncTime);
    audio.addEventListener('loadedmetadata', syncTime);

    if (seek) {
      seek.addEventListener('input', function () {
        if (!isFinite(audio.duration) || audio.duration <= 0) return;
        audio.currentTime = (Number(seek.value) / 1000) * audio.duration;
        syncTime();
      });
    }
  }

  function start() {
    setupBookSearch();
    setupContinue();
    setupClear();
    setupChapterAudio();
    applyRangeToChapter();

    if (!$('biblePicker')) return;
    fetch('/bible/books.json')
      .then(function (res) { return res.json(); })
      .then(function (data) {
        books = data.books || [];
        setupPicker();
      })
      .catch(function () {});
  }

  start();
})();
