/**
 * background.js – Service Worker for Task At Hand Focus Timer
 *
 * Responsibilities:
 *  1. Persist timer state (endTime, running) in chrome.storage.local.
 *  2. Use chrome.alarms to fire when the timer expires (survives SW sleep).
 *  3. Block new-tab creation while the timer is running.
 *  4. Update the toolbar icon (gold lock / gray unlock).
 */

'use strict';

const ALARM_NAME = 'focusTimerEnd';
const ICON_LOCKED   = { 16: 'icons/locked-16.png',   48: 'icons/locked-48.png',   128: 'icons/locked-128.png' };
const ICON_UNLOCKED = { 16: 'icons/unlocked-16.png', 48: 'icons/unlocked-48.png', 128: 'icons/unlocked-128.png' };

// ── Helpers ──────────────────────────────────────────────────────────────────

function setIcon(locked) {
  chrome.action.setIcon({ path: locked ? ICON_LOCKED : ICON_UNLOCKED });
  chrome.action.setTitle({ title: locked ? 'Focus Timer – running' : 'Task At Hand – Focus Timer' });
}

async function getState() {
  const data = await chrome.storage.local.get(['running', 'endTime', 'durationMs']);
  return {
    running:    data.running    ?? false,
    endTime:    data.endTime    ?? 0,
    durationMs: data.durationMs ?? 0
  };
}

async function setState(patch) {
  await chrome.storage.local.set(patch);
}

// ── Timer control (called from popup via messaging) ───────────────────────────

async function startTimer(durationMs) {
  const endTime = Date.now() + durationMs;
  await setState({ running: true, endTime, durationMs });

  // chrome.alarms fires even if the service worker is asleep
  chrome.alarms.create(ALARM_NAME, { when: endTime });

  setIcon(true);
}

async function stopTimer() {
  await setState({ running: false, endTime: 0, durationMs: 0 });
  chrome.alarms.clear(ALARM_NAME);
  setIcon(false);
}

// ── Alarm listener (timer expired) ───────────────────────────────────────────

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === ALARM_NAME) {
    await stopTimer();
  }
});

// ── Tab blocking ──────────────────────────────────────────────────────────────
// When the timer is running we immediately close any newly created tab.
// This covers: Ctrl+T, right-click "Open in new tab", address bar new tab, etc.

chrome.tabs.onCreated.addListener(async (tab) => {
  const state = await getState();
  if (!state.running) return;

  // Verify the timer has not already expired (clock skew / alarm delay)
  if (Date.now() >= state.endTime) {
    await stopTimer();
    return;
  }

  // Close the new tab immediately
  chrome.tabs.remove(tab.id);
});

// ── Message handler (popup ↔ background) ─────────────────────────────────────

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  (async () => {
    switch (message.type) {
      case 'GET_STATE':
        sendResponse(await getState());
        break;
      case 'START_TIMER':
        await startTimer(message.durationMs);
        sendResponse({ ok: true });
        break;
      case 'STOP_TIMER':
        await stopTimer();
        sendResponse({ ok: true });
        break;
      default:
        sendResponse({ error: 'Unknown message type' });
    }
  })();
  return true; // keep message channel open for async response
});

// ── Initialise icon on service-worker startup ─────────────────────────────────

(async () => {
  const state = await getState();
  if (state.running && Date.now() >= state.endTime) {
    // Timer expired while SW was asleep
    await stopTimer();
  } else {
    setIcon(state.running);
  }
})();
