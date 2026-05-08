(function () {
  'use strict';

  var shortcutDisplay = document.getElementById('shortcutDisplay');
  var currentShortcutEl = document.getElementById('currentShortcut');
  var bookmarkCountEl = document.getElementById('bookmarkCount');
  var shortcutLink = document.getElementById('shortcutLink');

  function loadShortcut() {
    try {
      chrome.commands.getAll(function (commands) {
        if (!commands || commands.length === 0) {
          setDisplay('Ctrl+Shift+K');
          return;
        }
        var cmd = commands[0];
        var key = cmd.shortcut || 'Ctrl+Shift+K';
        setDisplay(key);
      });
    } catch (e) {
      setDisplay('Ctrl+Shift+K');
    }
  }

  function setDisplay(key) {
    var upper = key.toUpperCase();
    if (shortcutDisplay) shortcutDisplay.textContent = upper;
    if (currentShortcutEl) currentShortcutEl.textContent = upper;
  }

  function loadBookmarkCount() {
    try {
      chrome.runtime.sendMessage({ type: 'getBookmarks' }, function (data) {
        var count = Array.isArray(data) ? data.length : 0;
        if (bookmarkCountEl) bookmarkCountEl.textContent = count + ' 个书签';
      });
    } catch (e) {
      if (bookmarkCountEl) bookmarkCountEl.textContent = '不可用';
    }
  }

  if (shortcutLink) {
    shortcutLink.addEventListener('click', function (e) {
      e.preventDefault();
      chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
    });
  }

  loadShortcut();
  loadBookmarkCount();
})();
