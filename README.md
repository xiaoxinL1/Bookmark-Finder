# Bookmark Finder

<p align="center">
  <strong>在任意页面按快捷键，秒搜所有书签</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Chrome-Extension-green?style=flat-square" alt="Chrome Extension">
  <img src="https://img.shields.io/badge/Manifest-V3-blue?style=flat-square" alt="Manifest V3">
  <img src="https://img.shields.io/badge/version-2.1.0-orange?style=flat-square" alt="Version">
</p>

---

## Features

- **全局快捷键搜索** — 在任意网页按下 `Ctrl+Shift+K`（可自定义），弹出居中搜索框
- **实时过滤** — 支持按书签标题、URL、文件夹名模糊搜索
- **键盘导航** — `↑↓` 选择 / `Enter` 打开 / `Esc` 关闭
- **零依赖** — 纯原生 JS + CSS，无任何第三方库
- **自定义快捷键** — 通过 Chrome 快捷键设置页修改

## Preview

```
┌─────────────────────────────────────┐
│  ★ Bookmark Finder   [CTRL+SHIFT+X] │ ×│
├─────────────────────────────────────┤
│  🔍 搜索书签...                     │
├─────────────────────────────────────┤
│  G  GitHub                          │
│     github.com                      │
│                                     │
│  S  Stack Overflow                  │
│     stackoverflow.com               │
│                                     │
│  M  MDN Web Docs                    │
│     developer.mozilla.org           │
├─────────────────────────────────────┤
│    ↑↓ 选择  Enter 打开  Esc 关闭    │
└─────────────────────────────────────┘
```

## Installation

### From Source (Developer Mode)

1. Clone or download this repository
2. Open `chrome://extensions/`
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked**
5. Select the `bookmark-finder` folder

### Usage

| Action | Shortcut |
|--------|----------|
| Open search | `Ctrl+Shift+K` (default) |
| Navigate | `↑` / `↓` |
| Open bookmark | `Enter` |
| Close | `Esc` |

### Customize Shortcut

1. Right-click the extension icon → **Options**
2. Click **Open Chrome Shortcuts Settings**
3. Or go directly: `chrome://extensions/shortcuts`

## Project Structure

```
bookmark-finder/
├── manifest.json      # Manifest V3 configuration
├── background.js      # Service worker - bookmarks cache & data provider
├── content.js         # Content script - keyboard capture & UI injection
├── popup.html         # Popup interface
├── popup.css          # Popup styles
├── popup.js           # Popup logic
├── options.html       # Settings page
├── options.css        # Settings styles
├── options.js         # Settings logic
├── search.css         # Floating search overlay styles
└── icons/             # Extension icons (16/48/128px)
```

## Technical Details

- **Manifest Version**: V3
- **Permissions**: `bookmarks`, `storage`
- **Architecture**:
  - Content script captures keystrokes at capture phase (reliable, no SW dependency)
  - Service worker caches bookmarks with 60s TTL
  - Message passing for data retrieval with retry mechanism (3 attempts)

## License

MIT
