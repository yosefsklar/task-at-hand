# Background Concepts – Task At Hand Focus Timer

> This document explains the technical concepts behind the Chrome extension for developers who are familiar with software engineering in general but have limited experience writing Chrome extensions specifically.

---

## 1. Manifest V3 (`manifest.json`)

Every Chrome extension starts with a **manifest file** – a JSON descriptor that tells Chrome what the extension is, what permissions it needs, and which files make up its different components.

**Manifest Version 3 (MV3)** is the current standard (replacing the older MV2).
Key structural differences relevant to this extension:

| Field | What it does |
|---|---|
| `"manifest_version": 3` | Declares MV3 compliance. |
| `"permissions"` | Lists the browser APIs the extension is allowed to use (e.g. `"tabs"`, `"storage"`, `"alarms"`). Chrome shows users these permissions on install. |
| `"background"` | Points to the **service worker** script (see §2). |
| `"action"` | Configures the toolbar button: its icon, tooltip, and popup HTML. |

---

## 2. Service Workers (background.js)

In MV3 the background script runs as a **service worker** – a special kind of Web Worker that:

- Has **no DOM access** (no `document`, no `window`).
- Can be **suspended by Chrome** when idle to save memory and CPU.
- Wakes up automatically when a registered event fires (alarms, tab events, messages).

### Why this matters for a timer

Because the service worker can sleep, you **cannot** rely on `setTimeout` to fire after 5 minutes – Chrome may have killed the worker by then. Instead this extension uses **`chrome.alarms`** (see §4), which is a persistent scheduler that survives service-worker sleep cycles.

---

## 3. Extension Storage (`chrome.storage.local`)

`chrome.storage.local` is a key-value store that persists across:

- Popup opens/closes (the popup is destroyed every time it closes).
- Service-worker sleep/wake cycles.
- Browser restarts (unlike `sessionStorage`).

The timer state (`running`, `endTime`, `durationMs`) is kept here so that both the service worker and the popup can always read the ground truth.

This is different from `localStorage`, which is scoped to a web page's origin and is not accessible from service workers.

---

## 4. Chrome Alarms API (`chrome.alarms`)

`chrome.alarms` lets an extension schedule a callback to run at a future time, even if the service worker is asleep. When the alarm fires Chrome wakes the service worker and delivers the event.

```js
// Schedule an alarm to fire at an absolute timestamp
chrome.alarms.create('focusTimerEnd', { when: endTime });

// Listen for the alarm
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'focusTimerEnd') { /* timer expired */ }
});
```

Alarms persist in Chrome's internal scheduler, not in JavaScript memory, making them reliable for durations of seconds through hours.

---

## 5. Tab Management (`chrome.tabs`)

The `chrome.tabs` API gives extensions access to the browser's tab system.

### Blocking new tabs

This extension listens on `chrome.tabs.onCreated` to detect the moment any new tab is opened. When the timer is running it immediately calls `chrome.tabs.remove(tab.id)` to close the tab before the user sees it.

```js
chrome.tabs.onCreated.addListener(async (tab) => {
  const state = await getState();
  if (state.running) {
    chrome.tabs.remove(tab.id); // close the new tab immediately
  }
});
```

This covers all new-tab creation paths: keyboard shortcut (Ctrl/Cmd+T), right-click "Open in new tab", address-bar new-tab, and programmatic `window.open()` from web pages.

> **Permission required:** `"tabs"` in `manifest.json`.

---

## 6. Popup Lifecycle

The popup HTML/JS is destroyed every time the user clicks away from the popup. This means:

- All JavaScript variables are reset each time the popup opens.
- **No** in-memory state can be relied upon between popup sessions.

The popup therefore always asks the service worker for the current state via `chrome.runtime.sendMessage` when it opens. The live countdown is driven by a local `setInterval` that reads `endTime` (from storage) on each tick.

---

## 7. Message Passing (`chrome.runtime.sendMessage`)

Popup and service worker communicate via an asynchronous message bus:

```
Popup  ──sendMessage({type:'START_TIMER', durationMs})──► Service Worker
       ◄────────────────── sendResponse({ok:true}) ───────
```

Rules:
- The listener must `return true` if the response is sent asynchronously (inside an `async` function).
- `chrome.runtime.lastError` must be checked in the sender to catch connection errors (e.g. service worker not yet started).

---

## 8. Action Icon Updates (`chrome.action.setIcon`)

The toolbar icon can be changed at runtime:

```js
chrome.action.setIcon({ path: { 16: 'icons/locked-16.png', 48: '...' } });
```

Providing multiple sizes lets Chrome pick the best resolution for the user's screen density (standard vs. HiDPI/Retina displays).

This extension swaps between a **gold locked** icon (timer running) and a **gray unlocked** icon (timer idle).

---

## 9. Extension Permissions Model

Chrome's extension permissions are declared up-front in `manifest.json`:

| Permission | Why it's needed |
|---|---|
| `"tabs"` | Read/close tabs, listen for tab creation events. |
| `"storage"` | Read/write timer state via `chrome.storage.local`. |
| `"alarms"` | Schedule the timer-expiry alarm. |

Users see these permissions when they install the extension. MV3 deliberately limits which permissions extensions can request "silently" to improve transparency and user trust.

---

## 10. Local SKILL: Keeping This Document Updated

A GitHub Copilot local SKILL (see `.github/skills/update-background-concepts.md`) instructs Copilot to automatically update this document whenever a new Chrome extension concept is introduced in the codebase. The skill watches for changes to `background.js`, `popup.js`, and `manifest.json` and amends the relevant section (or adds a new section) to this file.
