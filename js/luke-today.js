// "Today" for the free Read Luke in December family challenge.
// December 1–24, 2026, on the America/Chicago calendar the rest of the
// site uses. Outside that window every chapter stays readable and none
// is marked today.
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (!root) return;
  root.ffLukeTodayDay = function (date) { return api.todayDay(date); };
  root.ffLukeSavedChecks = function (raw) { return api.savedChecks(raw); };
  root.ffLukeToggleCheck = function (saved, day, checked) { return api.toggleCheck(saved, day, checked); };
  root.ffLukeStorageKey = api.STORAGE_KEY;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function () {
  var TZ = 'America/Chicago';
  var YEAR = 2026;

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
      day: +p.day
    };
  }

  function todayDay(date) {
    var parts = todayParts(date || new Date());
    if (parts.year !== YEAR || parts.monthIndex !== 11) return null;
    if (parts.day < 1 || parts.day > 24) return null;
    return parts.day;
  }

  function savedChecks(raw) {
    var list;
    try {
      list = typeof raw === 'string' ? JSON.parse(raw) : raw;
    } catch (err) {
      return [];
    }
    if (!Array.isArray(list)) return [];
    var seen = {};
    list.forEach(function (n) {
      var day = +n;
      if (day >= 1 && day <= 24) seen[day] = true;
    });
    return Object.keys(seen).map(Number).sort(function (a, b) { return a - b; });
  }

  function toggleCheck(saved, day, checked) {
    var next = savedChecks(saved).filter(function (n) { return n !== day; });
    if (checked && day >= 1 && day <= 24) next.push(day);
    next.sort(function (a, b) { return a - b; });
    return next;
  }

  return {
    TZ: TZ,
    YEAR: YEAR,
    STORAGE_KEY: 'ff-luke-2026',
    todayParts: todayParts,
    todayDay: todayDay,
    savedChecks: savedChecks,
    toggleCheck: toggleCheck
  };
});
