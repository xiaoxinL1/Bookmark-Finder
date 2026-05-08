(function () {
  'use strict';

  var searchInput = document.getElementById('searchInput');
  var bookmarkList = document.getElementById('bookmarkList');
  var bookmarkCount = document.getElementById('bookmarkCount');
  var folderNav = document.getElementById('folderNav');

  var allBookmarks = [];
  var filteredBookmarks = [];
  var selectedIndex = -1;
  var activeFolder = null;

  function collectBookmarks(nodes, path) {
    var results = [];
    if (!nodes) return results;
    for (var i = 0; i < nodes.length; i++) {
      try {
        var node = nodes[i];
        if (node && node.url) {
          results.push({
            id: node.id,
            title: node.title || node.url,
            url: node.url,
            folder: path || '根目录',
          });
        }
        if (node && node.children && node.children.length > 0) {
          var childPath = path ? (path + '/' + (node.title || '')) : (node.title || '');
          var children = collectBookmarks(node.children, childPath);
          for (var j = 0; j < children.length; j++) {
            results.push(children[j]);
          }
        }
      } catch (e) {}
    }
    return results;
  }

  function extractDomain(url) {
    try {
      if (!url) return '';
      var a = document.createElement('a');
      a.href = url;
      return a.hostname;
    } catch (e) {
      return '';
    }
  }

  function escapeHtml(str) {
    var d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
  }

  function highlightText(text, query) {
    if (!query || !text) return escapeHtml(text || '');
    var escaped = escapeHtml(text);
    var safe = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    try {
      return escaped.replace(new RegExp('(' + safe + ')', 'gi'), '<em class="hl">$1</em>');
    } catch (e) {
      return escaped;
    }
  }

  function renderFolderNav() {
    var map = {};
    for (var i = 0; i < allBookmarks.length; i++) {
      map[allBookmarks[i].folder] = true;
    }
    var folders = Object.keys(map).sort();
    folderNav.innerHTML = '';

    var btnAll = makeBtn('全部', activeFolder === null, function () {
      activeFolder = null;
      filterAndRender();
      renderFolderNav();
    });
    folderNav.appendChild(btnAll);

    for (var f = 0; f < folders.length; f++) {
      (function (name) {
        var shortName = name.split('/').pop() || name;
        var btn = makeBtn(shortName, activeFolder === name, function () {
          activeFolder = (activeFolder === name) ? null : name;
          filterAndRender();
          renderFolderNav();
        });
        btn.title = name;
        folderNav.appendChild(btn);
      })(folders[f]);
    }
  }

  function makeBtn(text, isActive, onClick) {
    var b = document.createElement('button');
    b.className = 'ftag' + (isActive ? ' act' : '');
    b.textContent = text;
    b.addEventListener('click', onClick);
    return b;
  }

  function filterAndRender() {
    var q = (searchInput.value || '').trim().toLowerCase();
    filteredBookmarks = [];

    for (var i = 0; i < allBookmarks.length; i++) {
      var bm = allBookmarks[i];
      var okFolder = (activeFolder === null) || (bm.folder === activeFolder);
      var okQuery = !q
        || ((bm.title || '').toLowerCase().indexOf(q) >= 0)
        || ((bm.url || '').toLowerCase().indexOf(q) >= 0)
        || ((bm.folder || '').toLowerCase().indexOf(q) >= 0);

      if (okFolder && okQuery) {
        filteredBookmarks.push(bm);
      }
    }

    selectedIndex = -1;
    renderList(q);
  }

  function renderList(query) {
    bookmarkList.innerHTML = '';

    if (!filteredBookmarks || filteredBookmarks.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'empty';
      empty.innerHTML = '<p>暂无匹配书签</p>';
      bookmarkList.appendChild(empty);
      return;
    }

    var frag = document.createDocumentFragment();

    for (var idx = 0; idx < filteredBookmarks.length; idx++) {
      (function (bm, index) {
        var row = document.createElement('div');
        row.className = 'row';
        row.tabIndex = 0;

        var initial = (bm.title && bm.title[0]) ? bm.title[0].toUpperCase() : '?';
        var domain = extractDomain(bm.url);

        row.innerHTML =
          '<span class="av">' + escapeHtml(initial) + '</span>' +
          '<div class="info">' +
          '<div class="ttl">' + highlightText(bm.title, query) + '</div>' +
          '<div class="url">' + highlightText(domain, query) + '</div>' +
          '</div>' +
          '<span class="tag">' + escapeHtml((bm.folder || '').split('/').pop()) + '</span>';

        row.addEventListener('click', function () {
          openUrl(bm.url);
        });

        row.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') { e.preventDefault(); openUrl(bm.url); }
        });

        row.addEventListener('mouseenter', function () {
          selectedIndex = index;
          updateSel();
        });

        frag.appendChild(row);
      })(filteredBookmarks[idx], idx);
    }

    bookmarkList.appendChild(frag);
  }

  function updateSel() {
    var items = bookmarkList.querySelectorAll('.row');
    for (var i = 0; i < items.length; i++) {
      items[i].classList.toggle('sel', i === selectedIndex);
    }
    if (selectedIndex >= 0 && items[selectedIndex]) {
      items[selectedIndex].scrollIntoView({ block: 'nearest' });
    }
  }

  function openUrl(url) {
    if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.create) {
      chrome.tabs.create({ url: url });
    } else {
      window.open(url, '_blank');
    }
    setTimeout(function () { window.close(); }, 50);
  }

  searchInput.addEventListener('input', filterAndRender);

  searchInput.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedIndex = Math.min(selectedIndex + 1, (filteredBookmarks.length || 1) - 1);
      updateSel();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedIndex = Math.max(selectedIndex - 1, -1);
      updateSel();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && filteredBookmarks[selectedIndex]) {
        openUrl(filteredBookmarks[selectedIndex].url);
      }
    } else if (e.key === 'Escape') {
      window.close();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== searchInput) {
      e.preventDefault();
      searchInput.focus();
    }
  });

  function load() {
    bookmarkList.innerHTML = '<div class="empty"><p>加载中...</p></div>';

    if (typeof chrome === 'undefined' || !chrome.bookmarks || !chrome.bookmarks.getTree) {
      bookmarkList.innerHTML = '<div class="empty"><p>书签 API 不可用</p></div>';
      return;
    }

    try {
      chrome.bookmarks.getTree(function (tree) {
        if (chrome.runtime.lastError) {
          bookmarkList.innerHTML = '<div class="empty"><p>' + escapeHtml(chrome.runtime.lastError.message) + '</p></div>';
          return;
        }

        allBookmarks = collectBookmarks(tree);
        bookmarkCount.textContent = String(allBookmarks.length || 0);
        renderFolderNav();
        filterAndRender();

        setTimeout(function () {
          if (searchInput) searchInput.focus();
        }, 100);
      });
    } catch (err) {
      bookmarkList.innerHTML = '<div class="empty"><p>加载出错</p></div>';
    }
  }

  load();

  try {
    chrome.runtime.sendMessage({ type: 'getShortcut' }, function (key) {
      var el = document.getElementById('popupShortcut');
      if (el && key) el.textContent = key.toUpperCase();
    });
  } catch (e) {}
})();
