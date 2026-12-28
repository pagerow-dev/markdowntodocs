(function () {
  var STORAGE_KEY = 'mtd_cws_utm_v1';
  var ALLOWED_KEYS = ['utm_source', 'utm_medium', 'utm_campaign'];

  function clean(val) {
    if (typeof val !== 'string') return '';
    var trimmed = val.trim();
    if (!trimmed) return '';
    return trimmed.slice(0, 100);
  }

  function hasAnyKey(obj) {
    if (!obj || typeof obj !== 'object') return false;
    for (var i = 0; i < ALLOWED_KEYS.length; i++) {
      if (clean(obj[ALLOWED_KEYS[i]])) return true;
    }
    return false;
  }

  function readIncomingUtm() {
    var out = {};
    var params;
    try {
      params = new URLSearchParams(window.location.search || '');
    } catch (e) {
      return null;
    }
    for (var i = 0; i < ALLOWED_KEYS.length; i++) {
      var k = ALLOWED_KEYS[i];
      var v = clean(params.get(k));
      if (v) out[k] = v;
    }
    return hasAnyKey(out) ? out : null;
  }

  function readStoredUtm() {
    try {
      var raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
      var out = {};
      for (var i = 0; i < ALLOWED_KEYS.length; i++) {
        var k = ALLOWED_KEYS[i];
        var v = clean(parsed[k]);
        if (v) out[k] = v;
      }
      return hasAnyKey(out) ? out : null;
    } catch (e) {
      return null;
    }
  }

  function saveUtm(utm) {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(utm));
    } catch (e) {
      // sessionStorage may be unavailable in restricted contexts
    }
  }

  function applyUtmToCwsLinks(active) {
    var links = document.querySelectorAll('a[href*="chromewebstore.google.com"]');
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var rawHref = a.getAttribute('href') || a.href;
      if (!rawHref) continue;
      var url;
      try {
        url = new URL(rawHref, window.location.href);
      } catch (e) {
        continue;
      }
      if (url.hostname !== 'chromewebstore.google.com') continue;

      var slot = clean(a.getAttribute('data-cws-slot')) || clean(url.searchParams.get('utm_campaign'));
      if (slot) {
        a.setAttribute('data-cws-slot', slot);
        url.searchParams.set('utm_content', slot);
      }

      for (var j = 0; j < ALLOWED_KEYS.length; j++) {
        var k = ALLOWED_KEYS[j];
        if (active[k]) {
          url.searchParams.set(k, active[k]);
        }
      }

      a.setAttribute('href', url.toString());
    }
  }

  function initLangSwitchers() {
    if (window.__mtdLangSwitcherBound) return;
    window.__mtdLangSwitcherBound = true;

    document.addEventListener('click', function (e) {
      var openMenus = document.querySelectorAll('details.lang-switcher[open]');
      if (!openMenus.length) return;
      for (var i = 0; i < openMenus.length; i++) {
        if (!openMenus[i].contains(e.target)) {
          openMenus[i].removeAttribute('open');
        }
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' && e.key !== 'Esc') return;
      var openMenus = document.querySelectorAll('details.lang-switcher[open]');
      for (var i = 0; i < openMenus.length; i++) {
        var menu = openMenus[i];
        var shouldFocus = menu.contains(document.activeElement);
        menu.removeAttribute('open');
        if (shouldFocus) {
          var summary = menu.querySelector('summary');
          if (summary && typeof summary.focus === 'function') summary.focus();
        }
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLangSwitchers);
  } else {
    initLangSwitchers();
  }

  var active = readIncomingUtm();
  if (active) {
    saveUtm(active);
  } else {
    active = readStoredUtm();
  }
  if (!active) return;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      applyUtmToCwsLinks(active);
    });
  } else {
    applyUtmToCwsLinks(active);
  }
})();
