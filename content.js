(function () {
  'use strict';

  var OVERLAY_ID = '__bf_overlay__';
  var allBookmarks = [];
  var filtered = [];
  var selectedIndex = -1;
  var isOpen = false;
  var currentShortcut = 'ctrl+shift+x';

  function getEl(id) {
    return document.getElementById(id);
  }

  function esc(s) {
    var d = document.createElement('div');
    d.textContent = s || '';
    return d.innerHTML;
  }

  function highlight(text, q) {
    if (!q || !text) return esc(text);
    var safe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    try {
      return esc(text).replace(new RegExp('(' + safe + ')', 'gi'), '<em>$1</em>');
    } catch (e) {
      return esc(text);
    }
  }

  function domain(url) {
    try {
      if (!url) return '';
      var a = document.createElement('a');
      a.href = url;
      return a.hostname.replace(/^www\./, '');
    } catch (e) {
      return '';
    }
  }

  function parseShortcut(str) {
    var parts = (str || '').toLowerCase().replace(/\s+/g, '').split('+');
    var result = { ctrl: false, shift: false, alt: false, meta: false, key: '' };
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (p === 'ctrl' || p === 'control') result.ctrl = true;
      else if (p === 'shift') result.shift = true;
      else if (p === 'alt') result.alt = true;
      else if (p === 'meta' || p === 'command' || p === 'cmd') result.meta = true;
      else result.key = p;
    }
    return result;
  }

  function matchesShortcut(e, parsed) {
    return e.ctrlKey === parsed.ctrl
        && e.shiftKey === parsed.shift
        && e.altKey === parsed.alt
        && e.metaKey === parsed.meta
        && e.key.toLowerCase() === parsed.key;
  }

  var parsedShortcut = parseShortcut(currentShortcut);

  function onKeyDown(e) {
    if (matchesShortcut(e, parsedShortcut)) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      toggle();
    }
  }

  function updateShortcut(newKey) {
    if (!newKey) return;
    var lower = newKey.toLowerCase();
    if (lower === currentShortcut) return;
    currentShortcut = lower;
    parsedShortcut = parseShortcut(lower);
    var hint = getEl('bfHint');
    if (hint) hint.textContent = newKey.toUpperCase();
  }

  function loadShortcut() {
    try {
      chrome.runtime.sendMessage({ type: 'getShortcut' }, function (key) {
        if (chrome.runtime.lastError) return;
        if (key) updateShortcut(key);
      });
    } catch (e) {}
  }

  function doFilter() {
    var inp = getEl('bfInput');
    var q = inp ? (inp.value || '').trim().toLowerCase() : '';
    filtered = [];
    if (!q) {
      for (var i = 0; i < Math.min(allBookmarks.length, 50); i++) {
        filtered.push(allBookmarks[i]);
      }
      return;
    }
    for (var j = 0; j < allBookmarks.length; j++) {
      var b = allBookmarks[j];
      var t = (b.title || '').toLowerCase();
      var u = (b.url || '').toLowerCase();
      var f = (b.folder || '').toLowerCase();
      if (t.indexOf(q) >= 0 || u.indexOf(q) >= 0 || f.indexOf(q) >= 0) {
        filtered.push(b);
        if (filtered.length >= 50) break;
      }
    }
  }

  function renderList() {
    var list = getEl('bfList');
    if (!list) return;
    doFilter();
    selectedIndex = -1;
    list.innerHTML = '';
    var inp = getEl('bfInput');
    var q = inp ? (inp.value || '').trim() : '';
    if (filtered.length === 0) {
      list.innerHTML = '<div class="bf-empty">' + (q ? '没有匹配的书签' : '暂无书签') + '</div>';
      return;
    }
    var frag = document.createDocumentFragment();
    for (var i = 0; i < filtered.length; i++) {
      (function (bm, idx) {
        var row = document.createElement('div');
        row.className = 'bf-row';
        var ch = '?';
        if (bm.title && bm.title.length > 0) ch = bm.title[0].toUpperCase();
        row.innerHTML = '<span class="bf-av">' + esc(ch) + '</span>'
          + '<div class="bf-info">'
          + '<div class="bf-ttl">' + highlight(bm.title, q) + '</div>'
          + '<div class="bf-url">' + highlight(domain(bm.url), q) + '</div>'
          + '</div>';
        row.addEventListener('click', function () { goUrl(bm.url); });
        row.addEventListener('mouseenter', function () { selectedIndex = idx; updateSel(); });
        frag.appendChild(row);
      })(filtered[i], i);
    }
    list.appendChild(frag);
  }

  function updateSel() {
    var list = getEl('bfList');
    if (!list) return;
    var items = list.querySelectorAll('.bf-row');
    for (var i = 0; i < items.length; i++) {
      items[i].classList.toggle('sel', i === selectedIndex);
    }
    if (selectedIndex >= 0 && items[selectedIndex]) {
      items[selectedIndex].scrollIntoView({ block: 'nearest' });
    }
  }

  function goUrl(url) {
    try { window.open(url, '_blank'); } catch (e) { window.location.href = url; }
    closeOverlay();
  }

  function closeOverlay() {
    var ov = document.getElementById(OVERLAY_ID);
    if (!ov) { isOpen = false; return; }
    ov.classList.remove('show');
    setTimeout(function () {
      if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
      isOpen = false;
      filtered = [];
      selectedIndex = -1;
    }, 180);
  }

  function createOverlay() {
    if (document.getElementById(OVERLAY_ID)) return;

    var ov = document.createElement('div');
    ov.id = OVERLAY_ID;
    ov.className = 'bf-overlay';

    var box = document.createElement('div');
    box.className = 'bf-box';

    var head = document.createElement('div');
    head.className = 'bf-head';
    head.innerHTML = '<span class="bf-logo">&#9733;</span><span class="bf-title">Bookmark Finder</span><span class="bf-hint" id="bfHint">' + esc(currentShortcut.toUpperCase()) + '</span><button class="bf-close" id="bfClose">&times;</button>';

    var search = document.createElement('div');
    search.className = 'bf-search';
    search.innerHTML = '<svg class="bf-si" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg><input type="text" class="bf-input" id="bfInput" placeholder="搜索书签..." autocomplete="off" spellcheck="false"/>';

    var listDiv = document.createElement('div');
    listDiv.className = 'bf-list';
    listDiv.id = 'bfList';

    var footer = document.createElement('div');
    footer.className = 'bf-footer';
    footer.innerHTML = '<kbd>↑↓</kbd> 选择 <kbd>Enter</kbd> 打开 <kbd>Esc</kbd> 关闭';

    box.appendChild(head);
    box.appendChild(search);
    box.appendChild(listDiv);
    box.appendChild(footer);
    ov.appendChild(box);
    document.body.appendChild(ov);

    getEl('bfClose').addEventListener('click', closeOverlay);

    var input = getEl('bfInput');
    if (input) {
      input.addEventListener('input', renderList);
      input.addEventListener('keydown', onSearchKey);
    }

    ov.addEventListener('mousedown', function (e) {
      if (e.target === ov) closeOverlay();
    });

    loadShortcut();
    fetchBookmarks();
  }

  function openOverlay() {
    if (isOpen) return;
    isOpen = true;
    createOverlay();
    requestAnimationFrame(function () {
      var ov = document.getElementById(OVERLAY_ID);
      if (ov) {
        ov.classList.add('show');
        var inp = getEl('bfInput');
        if (inp) { inp.value = ''; inp.focus(); }
      }
    });
  }

  function toggle() {
    if (isOpen) closeOverlay(); else openOverlay();
  }

  function fetchBookmarks() {
    var list = getEl('bfList');
    if (list) list.innerHTML = '<div class="bf-empty">加载书签中...</div>';

    function tryLoad(attempt) {
      try {
        chrome.runtime.sendMessage({ type: 'getBookmarks' }, function (data) {
          var err = chrome.runtime.lastError;
          if (err) {
            if (attempt < 3) setTimeout(function () { tryLoad(attempt + 1); }, 400);
            else { allBookmarks = []; renderList(); }
            return;
          }
          allBookmarks = Array.isArray(data) ? data : [];
          renderList();
        });
      } catch (e) {
        if (attempt < 3) setTimeout(function () { tryLoad(attempt + 1); }, 400);
        else { allBookmarks = []; renderList(); }
      }
    }
    tryLoad(0);
  }

  function onSearchKey(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedIndex = Math.min(selectedIndex + 1, filtered.length - 1);
      updateSel();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedIndex = Math.max(selectedIndex - 1, -1);
      updateSel();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && filtered[selectedIndex]) goUrl(filtered[selectedIndex].url);
      else {
        var inp = getEl('bfInput');
        if (inp && inp.value.trim()) goUrl('https://www.google.com/search?q=' + encodeURIComponent(inp.value.trim()));
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeOverlay();
    }
  }

  document.addEventListener('keydown', onKeyDown, true);

  window.__bf_toggle__ = toggle;

  chrome.runtime.onMessage.addListener(function (message) {
    if (message.type === 'toggleSearch') toggle();
    if (message.type === 'shortcutChanged') updateShortcut(message.shortcut);
  });

  loadShortcut();

})();
