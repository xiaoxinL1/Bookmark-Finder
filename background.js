(function () {
  'use strict';

  var cachedBookmarks = null;
  var cacheTime = 0;
  var CACHE_TTL = 60000;

  function collect(nodes, path) {
    var results = [];
    if (!nodes) return results;
    for (var i = 0; i < nodes.length; i++) {
      try {
        var node = nodes[i];
        if (node && node.url) {
          results.push({
            title: node.title || node.url,
            url: node.url,
            folder: path || ''
          });
        }
        if (node && node.children && node.children.length > 0) {
          var childPath = path ? (path + ' / ' + (node.title || '')) : (node.title || '');
          results = results.concat(collect(node.children, childPath));
        }
      } catch (e) {}
    }
    return results;
  }

  function fetchBookmarks(callback) {
    var now = Date.now();
    if (cachedBookmarks && (now - cacheTime) < CACHE_TTL) {
      callback(cachedBookmarks);
      return;
    }
    chrome.bookmarks.getTree(function (tree) {
      if (chrome.runtime.lastError) { callback([]); return; }
      cachedBookmarks = collect(tree);
      cacheTime = now;
      callback(cachedBookmarks);
    });
  }

  chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
    if (message.type === 'getBookmarks') {
      fetchBookmarks(sendResponse);
      return true;
    }
    if (message.type === 'getShortcut') {
      if (chrome.commands && chrome.commands.getAll) {
        chrome.commands.getAll(function (commands) {
          var cmd = commands && commands[0];
          sendResponse(cmd && cmd.shortcut ? cmd.shortcut : 'Ctrl+Shift+K');
        });
      } else {
        sendResponse('Ctrl+Shift+K');
      }
      return true;
    }
  });

})();
