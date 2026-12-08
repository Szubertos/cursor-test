---
name: Movie alarm clock
overview: Turn the existing Vite React app into an Electron desktop alarm that stays running in the background, and at the set time plays a random video from a chosen folder while the volume rises from silent to full.
todos:
  - id: react-ui
    content: Build the dark lime React UI first (clock, alarm switch, folder, ramp, player) and run it in the browser to see what the shell still has to provide
    status: pending
  - id: electron-shell
    content: Add Electron main, preload, settings store, media protocol, and dev:desktop script
    status: pending
  - id: scheduler
    content: "Alarm tick in the main process: while armed, match local HH:MM once, then turn the alarm off, pick a random playable file, and show the window"
    status: pending
  - id: verify
    content: Run the desktop app and check set-alarm, folder pick, playback ramp, stop, and tray behavior
    status: pending
isProject: false
---

# Movie alarm clock

Wrap [my-first-react-app](E:\Repos\cursor-test\my-first-react-app) in Electron. The React page is the clock and player. The Electron main process owns the alarm, because a hidden or minimized window throttles page timers and would miss the wake-up.

Build the React screens first and open them with `npm run dev`. That pass should show the full layout and the volume ramp before any Electron code. Anything the browser cannot do (keep running with the window closed, read the folder later, raise the window) stays behind one small API module so the gap is obvious.

## What it does

- Shows the current time and one alarm (hour and minute), with an on/off switch. You turn it on before bed. There is no day-of-week schedule.
- Lets you pick a folder. At alarm time the app chooses one file at random from that folder.
- Opens the window, plays the video from the start, and raises volume from 0 to 1 over a set number of minutes (default 2).
- When the alarm fires, the switch turns off and is saved that way. It will not fire again until you turn it on.
- Stop ends playback. The alarm is already off, so the same minute cannot start another movie.
- Closing the window leaves a tray icon so the alarm keeps running. The window comes back when the alarm fires.
- Settings (time, armed, folder, ramp minutes) are saved and restored on launch.

Playable types are the ones Chromium can decode without extra codecs: `.mp4`, `.webm`, `.ogg`, `.mov`. If the folder has none of those, the window opens with a short error instead of failing silently.

Out of scope for this first version: multiple alarms, snooze, repeating schedules, startup-with-Windows, and an installer. Run it with a desktop dev script.

## How the alarm fires

```mermaid
sequenceDiagram
  participant UI as ReactUI
  participant Main as ElectronMain
  participant Disk as VideoFolder
  UI->>Main: saveSettings armed true
  loop every second while armed
    Main->>Main: local HH:MM matches
  end
  Main->>Main: set armed false and save
  Main->>Disk: list playable files and pick one
  Main->>UI: show window and play path
  UI->>UI: video volume ramps 0 to 1
```

The scheduler lives in the main process and compares local `HH:MM` once a second, only while the alarm is armed. On a match it sets `armed` to false and saves that before it starts the movie. That one flag is what stops a second trigger during the same minute. No date is stored. The next night you turn the alarm on again.

A separate "already fired today" date is only useful for an alarm that re-arms itself every morning. This one does not.

## Look

Dark and plain. Tokens live in [src/index.css](E:\Repos\cursor-test\my-first-react-app\src\index.css): near-black background, off-white text, one lime accent (about `#c6ff4a`) for the clock, the armed switch, buttons, and focus. No gradients, no illustration, no extra chrome. Large time, a short settings column, and the video taking the window when it plays. [src/App.css](E:\Repos\cursor-test\my-first-react-app\src\App.css) replaces the Vite starter styles.

## Files

React first (replace the Vite starter UI):

- [src/App.jsx](E:\Repos\cursor-test\my-first-react-app\src\App.jsx) — clock, settings, and player layout.
- [src/components/Clock.jsx](E:\Repos\cursor-test\my-first-react-app\src\components\Clock.jsx) — live clock.
- [src/components/AlarmSettings.jsx](E:\Repos\cursor-test\my-first-react-app\src\components\AlarmSettings.jsx) — time, arm switch, folder picker, ramp minutes.
- [src/components/MoviePlayer.jsx](E:\Repos\cursor-test\my-first-react-app\src\components\MoviePlayer.jsx) — `<video>`, start at volume 0, ramp on a short interval, Stop.
- [src/lib/volumeRamp.js](E:\Repos\cursor-test\my-first-react-app\src\lib\volumeRamp.js) — volume from elapsed time and ramp length (linear, clamped to 0–1).
- [src/alarmApi.js](E:\Repos\cursor-test\my-first-react-app\src\alarmApi.js) — the only module that talks to Electron. In the browser it keeps settings in `localStorage` and can preview the ramp from a file input. When `window.alarm` exists, the same functions call the preload API.

Electron after the UI is in place:

- [electron/main.js](E:\Repos\cursor-test\my-first-react-app\electron\main.js) — window, tray, IPC, custom `media://` protocol that only serves files inside the chosen folder.
- [electron/preload.js](E:\Repos\cursor-test\my-first-react-app\electron\preload.js) — `contextBridge` API: get/save settings, pick folder, listen for alarm, stop playback. `nodeIntegration` stays off.
- [electron/alarmScheduler.js](E:\Repos\cursor-test\my-first-react-app\electron\alarmScheduler.js) — “should this tick fire?” given the clock and whether the alarm is armed.
- [electron/settingsStore.js](E:\Repos\cursor-test\my-first-react-app\electron\settingsStore.js) — read/write `settings.json` under `app.getPath('userData')`.

Wiring, with the shell:

- [package.json](E:\Repos\cursor-test\my-first-react-app\package.json) — `"main": "electron/main.js"`, devDependency `electron`, plus `concurrently` and `wait-on`. Script `dev:desktop` starts Vite, waits for port 5173, then launches Electron. Electron main stays ESM because this package already has `"type": "module"`.
- [vite.config.js](E:\Repos\cursor-test\my-first-react-app\vite.config.js) — `base: './'` and a fixed dev port so Electron can load `http://localhost:5173`.

[src/main.jsx](E:\Repos\cursor-test\my-first-react-app\src\main.jsx) stays as the React entry.

## Playback detail

Before `play()`, set `video.volume = 0` so the first frames are not full volume. Then every 250ms set volume from `volumeRamp(elapsed, rampMinutes)` until it reaches 1. The `media://` URL is built from the absolute path the main process picked; the protocol handler rejects paths outside the saved folder.