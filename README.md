# task-at-hand

## Dev Setup

### Prerequisites

- Google Chrome (or Chromium)
- No build step required — this is plain HTML/CSS/JS.

### Loading the Extension

1. Open Chrome and navigate to `chrome://extensions/`.
2. Enable **Developer mode** (toggle in the top-right corner).
3. Click **Load unpacked**.
4. Select the `taskathand/` directory.

The extension icon will appear in the Chrome toolbar. If it doesn't, click the puzzle-piece icon and pin "Task At Hand".

### Reloading After Code Changes

On `chrome://extensions/`, click the **reload** button (circular arrow) on the Task At Hand card. Then close and reopen any extension popup.

For service worker changes (`background.js`), you may also need to click **"Service Worker"** in the extension card to confirm it reloaded.

### Inspecting the Service Worker

On `chrome://extensions/`, click **"Service Worker"** next to the extension — this opens DevTools connected to the background service worker context, where you can see logs and set breakpoints.

### Inspecting the Popup

Right-click the extension icon → **Inspect Popup**. This opens DevTools for the popup's JS/HTML context.
