# Voice Activated Teleprompter

A lightweight, browser-based voice-activated teleprompter that listens to your microphone and automatically scrolls your script as you speak. Works in Chrome and Edge on desktop and Android, and installs as an offline-capable Progressive Web App (PWA).

**Live App:** [https://voice-activated-teleprompter.jacobi-audio.workers.dev/](https://voice-activated-teleprompter.jacobi-audio.workers.dev/)

## Features

- **Look-Ahead Voice Tracking:** Matches spoken phrases within a tight forward window so repeated words later in your script never trigger false jumps.
- **Click-to-Rewind:** Click any word in the script at any time—even while actively recording—to jump or rewind directly to that exact spot.
- **Offline PWA Support:** Caches all assets locally via a Service Worker, falling back to Chrome's on-device speech recognition or a classic timed speed-slider auto-scroll when offline.
- **Script Loading & Editing:** Type or paste directly into the teleprompter window, or load `.txt` files from your device.
- **Mirror Flip & Customization:** Horizontal and vertical flip toggles for beamsplitter mirror rigs, plus adjustable font size, scroll speed, and text/background colors.

## Controls & Shortcuts

| Action | Control / Shortcut |
| :--- | :--- |
| **Play / Pause** | Play button or `Space` (when outside the text editor) |
| **Rewind to Start** | Rewind button or `Esc` |
| **Jump to Any Word** | Click directly on any word in the script |
| **Adjust Font Size** | Font Size slider or `Up` / `Down` arrow keys |
| **Adjust Auto-Scroll Speed** | Speed slider or `Left` / `Right` arrow keys |
| **Mirror Flip** | Horizontal / Vertical flip buttons in the top bar |
| **Load Script File** | Folder icon in the top bar (`.txt` files) |

## Credits & Origin

Originally created by Krista at **TeleprompterMirror.com**, preserved and updated with look-ahead word tracking, click-to-rewind navigation, offline Service Worker caching, and a timed auto-scroll fallback.
