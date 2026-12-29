(function () {
  var LAST_KEY = 'ff-bible-last';

  function $(id) { return document.getElementById(id); }

  function saveLast(book, slug, chapter) {
    try {
      localStorage.setItem(LAST_KEY, JSON.stringify({
        book: book,
        slug: slug,
        chapter: chapter,
        at: Date.now()
      }));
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

  function formatTime(seconds) {
    if (!isFinite(seconds) || seconds < 0) return '0:00';
    var m = Math.floor(seconds / 60);
    var s = Math.floor(seconds % 60);
    return m + ':' + String(s).padStart(2, '0');
  }

  function setupBookPicker() {
    var search = $('bibleSearch');
    var cards = document.querySelectorAll('.bible-book-card');
    if (search) {
      search.addEventListener('input', function () {
        var q = search.value.trim().toLowerCase();
        cards.forEach(function (card) {
          var hay = (card.getAttribute('data-search') || '').toLowerCase();
          card.classList.toggle('is-hidden', q !== '' && hay.indexOf(q) === -1);
        });
      });
    }

    var last = readLast();
    var box = $('bibleContinue');
    if (last && last.slug && last.chapter && box) {
      var link = $('bibleContinueLink');
      var label = $('bibleContinueLabel');
      if (link) link.href = '/bible/' + last.slug + '/' + last.chapter;
      if (label) label.textContent = (last.book || 'Bible') + ' ' + last.chapter;
      box.classList.add('show');
    }
  }

  function setupChapter() {
    var root = document.body;
    if (!root.classList.contains('bible-chapter')) return;

    var book = root.getAttribute('data-book');
    var slug = root.getAttribute('data-slug');
    var chapter = Number(root.getAttribute('data-chapter'));
    if (book && slug && chapter) saveLast(book, slug, chapter);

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

  setupBookPicker();
  setupChapter();
})();
