# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.9.3] - 2026-12-29

### Added
- **Update Dialog Options**: Prompt with Update now, Later, and Ignore this version; Later suppresses auto prompts for the current session, Ignore persists the skipped version
- **Background Update**: Download updates in the background so documents stay editable, then notify when ready to restart and install

### Fixed
- **Cold Start File Open**: Wait until Vditor is fully initialized before loading a Markdown file opened by file association, fixing intermittent blank content on double-click (fixes #94)
- **Update Error Messages**: Show clearer download and install failure reasons, and prompt again after a cancelled restart

## [0.9.2] - 2026-12-17

### Changed
- **Vditor 4.0.1**: Upgrade from 3.11.2 for instant-render and preview bugfixes, and the media-render XSS fix. Split-screen mode now uses a plain textarea and no longer highlights Markdown or offers autocomplete.
- **Tauri 2.13.1**: Upgrade the app runtime, CLI, and plugins (updater 2.14.1). The updater now checks the version inside the update signature and no longer lets the webview request a downgrade. Rust 1.92 is required.
- **Vue 3.5.47 / Element Plus 2.14.9 / uuid 14.0.3**: Patch and minor updates. Pinia stays on 3.0.4.

## [0.9.1] - 2026-07-07

### Added
- **Outline Sidebar Resize**: Drag the outline sidebar edge to adjust width (180–500px), with preference persisted across sessions
- **Long Outline Titles**: Horizontal scroll and hover tooltip for full heading text when titles exceed sidebar width

### Fixed
- **Outline Rendering**: Fixed blank outline panel caused by resize handle interfering with Vditor's content container

## [0.9.0] - 2026-07-02

### Added
- **Editor Font Size Settings**: Adjustable editor font size with persistent preference via settings menu
- **Reveal in Folder**: Open the current file's location in the system file manager from the menu

### Fixed
- **Local Image Preview**: Sync document directory to Rust backend after save and tab switch, fixing image preview failures for newly saved documents (fixes #85)
- **Image Detection on Windows**: Recognize images by file extension when MIME type is missing (clipboard paste / file picker)
- **tmd Protocol Diagnostics**: Log failure reasons in app.log when local asset URLs cannot be resolved

### Changed
- **Upload Error Feedback**: Show specific failure reasons (network, directory creation, write errors) in upload notifications
- **Image Host Fallback**: Prompt to save locally when image host upload fails, with dedicated i18n messages for image host errors

## [0.8.1] - 2026-06-29

### Fixed
- **Ctrl+F Search**: Fixed Ctrl+F shortcut not finding results because `vditorRef` was not set before opening Find/Replace panel

## [0.8.0] - 2026-06-25

### Added
- **External File Change Detection**: Monitor currently opened file for external modifications and prompt users to reload or keep current content
- **Single-Instance External Open**: Handle files opened via system "Open With" feature in single-instance mode
- **File Missing State Management**: Track and handle deleted external files with user notifications and recovery options
- **File Watcher Composable**: New `useFileWatcher` composable with debounced filesystem watching and event suppression
- **Content Comparison Utility**: New `file-content-compare` utility for normalized disk-vs-editor content comparison
- **i18n for External Changes**: Added Chinese, English, Japanese, Korean translations for file change dialogs

### Changed
- **File Watch Capabilities**: Enabled `watch` feature for `tauri-plugin-fs` and added `fs:allow-watch`/`fs:allow-unwatch` permissions
- **Save Conflict Detection**: Unified save-time and watch-time conflict detection using `isExternalContentChanged`

## [0.7.0] - 2026-06-18

### Added
- **Multi-Tab Editor**: Full multi-tab editing support with persistent state across sessions
- **Tab Drag-to-Reorder**: Drag tabs to reorder them via mouse events
- **Sticky New-Tab Button**: New-tab button stays inline when tab list has no scroll, fixed when overflowing
- **Multi-Tab Mode Toggle**: Settings option to enable/disable multi-tab mode with single-doc fallback
- **Per-Tab Scroll Position**: Scroll position is now restored per-tab on switch, not all at startup
- **Tab Auto-Scroll**: Tab list auto-scrolls to show newly opened tab

### Fixed
- **Window Title Update**: Window title updates correctly when switching tabs or closing active tab
- **Menu Behavior Alignment**: Aligned 'Open' and 'New' menu with drag-drop and Ctrl+N behavior in multi-tab mode
- **Dialog Close Handler**: Centralized window close handler and fixed discard button selector
- **Find/Replace in Multi-Tab**: Re-trigger search when switching tabs with Find/Replace open, restore highlighting
- **Single-Doc Mode**: Restored autoLoadLastFile for single-doc mode and empty tab on mode switch
- **Drag-Drop File Open**: Rewrote drag-drop to load into correct tab only
- **Scroll Position**: Restored scroll position in single-doc mode

### Changed
- **Notification Optimization**: Removed '打开成功' notification for file open to avoid frequent interruptions
- **Export Progress**: Added loading indicator when exporting PDF/HTML for user feedback
- **Export Notifications**: Unified export success notifications to use ElNotification for consistency
- **Code Refactoring**: Extracted composables and utils to reduce component file sizes
- **Debug Logging**: Guarded debug console.log with DEV flag in TabBar

## [0.6.3] - 2026-05-30

### Added
- **Open Links in System Browser**: Added tauri-plugin-opener to intercept link clicks in the Vditor editor and open http/https URLs in the system default browser instead of navigating within the webview

### Changed
- **CodeGraph Config**: Added .codegraph/daemon.pid to .gitignore

## [0.6.2] - 2026-05-27

### Fixed
- **Find/Replace Content Detection**: Added content change detection for find/replace operations to properly track modifications
- **Updater Progress Display**: Replaced progress placeholder in updater download progress display for accurate percentage showing

### Changed
- **Notification Types Optimization**: Refactored and optimized notification types for better code organization

## [0.6.1] - 2026-05-26

### Added
- **Find and Replace**: Added find and replace functionality for text editing

### Fixed
- **Updater Progress Display**: Fixed Tauri updater download progress calculation
- **Vditor Code Copy Security**: Added dangerousDisableAssetCspModification config for script-src to enable code copy functionality
- **Find Button UI**: Improved find button UI and dark theme styling

## [0.6.0] - 2026-05-25

### Added
- **PicGo Image Host Integration**: Full PicGo-compatible image hosting support with multiple providers (SM.MS, GitHub, Gitee, Imgur, Qiniu, Aliyun OSS)
- **Auto-Update Support**: Integrated tauri-plugin-updater for automatic update checking and installation
- **Window State Persistence**: Added tauri-plugin-window-state to remember window size and position across sessions
- **Upload Notifications**: Added uploading notification with i18n support for upload status feedback
- **Image Host Settings Enhancement**: Full i18n support for image host settings with reset config feature

### Fixed
- **Aliyun OSS Signature**: Aligned Aliyun OSS area configuration with PicGo and fixed signature/URL generation bugs
- **Local Upload**: Fixed local image upload functionality
- **Config Compatibility**: Improved image host configuration compatibility with PicGo format

### Changed
- **Image Host UI Simplification**: Simplified image host settings UI for better user experience
- **Upload Behavior Alignment**: Aligned upload behavior with PicGo standards and improved path handling
- **HTTP Plugin Update**: Updated tauri-plugin-http dependencies with unsafe-headers and multipart features
- **Main.rs Refactoring**: Refactored invoke_handler in main.rs for better code organization
- **Image Host Type Sorting**: Reorganized pic-bed host type sorting in ImageHostSettings component

## [0.5.3] - 2026-05-20

### Added
- **Print Function**: Added print function to file menu with optimized styles for code blocks, tables, and dark mode
- **Language Persistence**: Language setting now persists to store.json across sessions

### Fixed
- **Markdown Export Path Conversion**: Fixed path conversion for markdown export to relative paths
- **Print Layout Issues**: Resolved print truncated content by resetting vditor-reset and container overflow
- **Print Window Title**: Use document title in print and hide browser header/footer
- **Maximized Window Print**: Fixed print layout issues when window is maximized
- **Drop Overlay Display**: Restored drop overlay functionality with enhanced visual effects following Vue3 best practices
- **Webview Print Permission**: Added webview print permission for Tauri v2

### Changed
- **Export Module Unification**: Unified print/pdf/html export into single export-lib module
- **Vditor CSS Loading**: Added dynamic Vditor CSS loading with light theme enforcement for exports
- **Print Styles Enhancement**: Improved print styles for better output quality

## [0.5.2] - 2026-05-18

### Added
- **Windows Portable Build**: Added Windows portable build support with dynamic path switching for store data
- **About Dialog Version Display**: Show software version in the About dialog
- **Zen Mode Shortcut Hint**: Added F11 shortcut hint in Zen mode menu with optimized tooltip styling
- **Discard Changes Option**: Added 'discard' option for unsaved changes prompt
- **Store Path Resolution**: Integrated backend store path resolution in frontend for portable mode support

### Changed
- **Counter Tooltip Direction**: Changed counter tooltip direction to west for better visibility
- **Build Optimization**: Eliminated dynamic import warnings and optimized build performance
- **Test Organization**: Moved test files to __tests__ directory for better project structure

### Removed
- **Drop Overlay**: Removed drop overlay for cleaner UI experience
- **Outdated Documents**: Removed outdated planning and code review documents

## [0.5.1] - 2026-05-16

### Fixed
- **Editor Theme Reset**: Fixed theme not applying correctly when switching between edit/preview/Zen modes
- **Language Switch Theme**: Optimized theme management logic during language switching

### Changed
- **Code Refactoring**: Extracted mode switch listener into independent module for better maintainability
- **Component Structure**: Optimized MyVditor component structure and code organization
- **Theme Subscription**: Enhanced theme subscription logic with improved debuggability

## [0.5.0] - 2026-05-15

### Added
- **Zen Mode**: Implement immersive Zen mode for distraction-free writing experience
- **Save Prompt on Close**: Add unsaved changes detection with confirmation dialog when closing window or opening new file
- **PDF Page Break Optimization**: Enhanced PDF export to prevent content from being cut horizontally across pages

### Fixed
- **Content Change Detection**: Fixed issue where inserting images incorrectly showed "content not modified" message

## [0.4.0] - 2026-05-13

### Added
- **PDF Export**: Export markdown to PDF with formatting preserved
- **HTML Export**: Export markdown to HTML for web sharing
- **Drag & Drop File Open**: Drag .md/.markdown/.txt files directly into the app to open
- **Scroll Position Memory**: Remember and restore scroll position when reopening documents (toggleable)

### Fixed
- **Network Image 403**: Fixed third-party image loading issues by adding no-referrer policy
- **Export Functionality**: Fixed i18n configuration and relative path image handling in exports

### Changed
- **Menu System**: Restructured menu with nested submenus and group titles for better organization
- **Language Switcher**: Replaced dropdown with select component for more intuitive language switching
- **Testing**: Migrated to Vitest framework for better test coverage
- **Code Organization**: Modularized scroll memory and export utilities

## [0.3.2] - 2026-05-10

### Added
- **File Association Support**: Double-click .md/.markdown files to open directly in the app (Windows/Linux/macOS)
- **View Logs Feature**: Added "View Logs" option in Help menu to quickly access application logs
- **Tauri 2.11.1 Upgrade**: Updated to latest Tauri version with improved stability and performance

### Changed
- **macOS Integration**: Added Info.plist for proper macOS file association support
- **Code Refactoring**: Extracted common file loading logic to reduce code duplication
- **Logging System**: Enhanced logging with cross-platform log directory support

## [0.3.1] - 2026-05-09

### Added
- **Custom tmd Protocol**: Render relative-path images in the editor via a custom `tmd://` protocol
- **File Upload Support**: Separate file upload from image upload, supporting more file types

### Fixed
- **Relative Path Images**: Support rendering images from any directory with relative paths
- **Upload Prompts**: Remove "image-only" wording to fit file upload scenarios
- **Chromium URL Normalize**: Strip `./` prefix from tmd URLs to avoid Chromium normalization issues
- **Unsaved Document Upload**: Prompt user to save the document before uploading when file is not yet saved

### Changed
- **tmd Protocol Optimization**: Refined internal implementation of the custom protocol

## [0.3.0] - 2025-05-07

### Major Upgrades
- **Tauri 2.x Migration**: Upgraded from Tauri 1.x to 2.x with new plugin architecture
- **Vue 3.5+**: Updated to latest Vue 3 with improved performance
- **Vditor 3.11+**: Enhanced markdown editor with better features
- **Element Plus 2.13+**: Modern UI components

### Added
- **Image Upload Support**: Drag and drop or paste images directly into the editor with automatic asset management
- **File Export**: Export markdown files with Ctrl+Shift+S shortcut
- **Auto-reopen Last File**: Automatically opens the last edited file on startup
- **Dynamic Window Title**: Shows current file name and modification status in window title
- **Theme Switching**: Support for auto/light/dark themes with system preference detection
- **Multi-language Support**: Full i18n support for Chinese (Simplified/Traditional), English, Japanese, and Korean
- **Direct Save**: Press Ctrl+S to save files directly without dialog
- **New File Creation**: Create new markdown files with Ctrl+N
- **Enhanced Menu Bar**: Custom top application menu with keyboard shortcuts display

### Changed
- **Better Image Path Handling**: Smart path mapping for images using Tauri's asset protocol
- **Content Change Detection**: Tracks modifications to prevent unnecessary saves
- **Improved File Operations**: More reliable file open/save with proper error handling
- **Modern Build Tools**: Updated to Vite 8 and latest development dependencies

## [0.2.0] - 2022-09-25
Demo

[Unreleased]: https://github.com/jeeinn/tauri-markdown/compare/v0.9.3...HEAD
[0.9.3]: https://github.com/jeeinn/tauri-markdown/compare/v0.9.2...v0.9.3
[0.9.2]: https://github.com/jeeinn/tauri-markdown/compare/v0.9.1...v0.9.2
[0.9.1]: https://github.com/jeeinn/tauri-markdown/compare/v0.9.0...v0.9.1
[0.9.0]: https://github.com/jeeinn/tauri-markdown/compare/v0.8.1...v0.9.0
[0.8.1]: https://github.com/jeeinn/tauri-markdown/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/jeeinn/tauri-markdown/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/jeeinn/tauri-markdown/compare/v0.6.3...v0.7.0
[0.6.3]: https://github.com/jeeinn/tauri-markdown/compare/v0.6.2...v0.6.3
[0.6.2]: https://github.com/jeeinn/tauri-markdown/compare/v0.6.1...v0.6.2
[0.6.1]: https://github.com/jeeinn/tauri-markdown/compare/v0.6.0...v0.6.1
[0.6.0]: https://github.com/jeeinn/tauri-markdown/compare/v0.5.3...v0.6.0
[0.5.3]: https://github.com/jeeinn/tauri-markdown/compare/v0.5.2...v0.5.3
[0.5.2]: https://github.com/jeeinn/tauri-markdown/compare/v0.5.1...v0.5.2
[0.5.1]: https://github.com/jeeinn/tauri-markdown/compare/v0.5.0...v0.5.1
[0.5.0]: https://github.com/jeeinn/tauri-markdown/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/jeeinn/tauri-markdown/compare/v0.3.2...v0.4.0
[0.3.2]: https://github.com/jeeinn/tauri-markdown/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/jeeinn/tauri-markdown/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/jeeinn/tauri-markdown/releases/tag/v0.3.0
