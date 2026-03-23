/**
 * popup.js – UI logic for the Task At Hand Focus Timer popup.
 *
 * The popup communicates with the background service worker via
 * chrome.runtime.sendMessage. All persistent state lives in the SW.
 */

'use strict';

// ── DOM references ────────────────────────────────────────────────────────────

const lockIcon      = document.getElementById('lock-icon');
const timerDisplay  = document.getElementById('timer-display');
const timerSetup    = document.getElementById('timer-setup');
const countdown     = document.getElementById('countdown');
const progressLabel = document.getElementById('progress-label');
const btnStart      = document.getElementById('btn-start');
const btnStop       = document.getElementById('btn-stop');
const hoursInput    = document.getElementById('hours');
const minutesInput  = document.getElementById('minutes');
const secondsInput  = document.getElementById('seconds');
const validationMsg = document.getElementById('validation-msg');

// ── Constants ─────────────────────────────────────────────────────────────────

const MAX_DURATION_MS = 3 * 60 * 60 * 1000; // 3 hours
const MIN_DURATION_MS = 1000;                // 1 second

// ── Helpers ───────────────────────────────────────────────────────────────────

function pad(n) {
  return String(n).padStart(2, '0');
}

function msToHms(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return { h, m, s };
}

function formatHms({ h, m, s }) {
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function calcProgress(durationMs, remaining) {
  if (durationMs <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round(((durationMs - remaining) / durationMs) * 100)));
}

function clampInput(inputEl, min, max) {
  let v = parseInt(inputEl.value, 10);
  if (isNaN(v) || v < min) v = min;
  if (v > max) v = max;
  inputEl.value = v;
}

function sendMessage(msg) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(msg, (response) => {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
      } else {
        resolve(response);
      }
    });
  });
}

// ── UI rendering ──────────────────────────────────────────────────────────────

function renderRunning(state) {
  timerSetup.classList.add('hidden');
  timerDisplay.classList.remove('hidden');
  lockIcon.src = 'icons/locked-48.png';
  lockIcon.alt = 'Timer running – tabs locked';

  const remaining = state.endTime - Date.now();
  countdown.textContent = formatHms(msToHms(remaining));
  progressLabel.textContent = `${calcProgress(state.durationMs, remaining)}% elapsed`;
}

function renderIdle() {
  timerDisplay.classList.add('hidden');
  timerSetup.classList.remove('hidden');
  lockIcon.src = 'icons/unlocked-48.png';
  lockIcon.alt = 'Timer stopped – tabs unlocked';
  countdown.textContent = '00:00:00';
  progressLabel.textContent = '';
}

// ── Live countdown ticker ─────────────────────────────────────────────────────

let tickInterval = null;

function startTicker(state) {
  stopTicker();
  tickInterval = setInterval(async () => {
    const remaining = state.endTime - Date.now();
    if (remaining <= 0) {
      stopTicker();
      renderIdle();
      return;
    }
    countdown.textContent = formatHms(msToHms(remaining));
    progressLabel.textContent = `${calcProgress(state.durationMs, remaining)}% elapsed`;
  }, 500);
}

function stopTicker() {
  if (tickInterval !== null) {
    clearInterval(tickInterval);
    tickInterval = null;
  }
}

// ── Initialise popup ──────────────────────────────────────────────────────────

async function init() {
  try {
    const state = await sendMessage({ type: 'GET_STATE' });
    if (state.running && Date.now() < state.endTime) {
      renderRunning(state);
      startTicker(state);
    } else {
      renderIdle();
    }
  } catch (err) {
    console.error('Failed to get timer state:', err);
    renderIdle();
  }
}

// ── Event handlers ────────────────────────────────────────────────────────────

btnStart.addEventListener('click', async () => {
  validationMsg.classList.add('hidden');

  const h = parseInt(hoursInput.value,   10) || 0;
  const m = parseInt(minutesInput.value, 10) || 0;
  const s = parseInt(secondsInput.value, 10) || 0;

  const durationMs = (h * 3600 + m * 60 + s) * 1000;

  if (durationMs < MIN_DURATION_MS || durationMs > MAX_DURATION_MS) {
    validationMsg.classList.remove('hidden');
    return;
  }

  try {
    await sendMessage({ type: 'START_TIMER', durationMs });
    const state = await sendMessage({ type: 'GET_STATE' });
    renderRunning(state);
    startTicker(state);
  } catch (err) {
    console.error('Failed to start timer:', err);
  }
});

btnStop.addEventListener('click', async () => {
  stopTicker();
  try {
    await sendMessage({ type: 'STOP_TIMER' });
  } catch (err) {
    console.error('Failed to stop timer:', err);
  }
  renderIdle();
});

// Clamp number inputs to valid ranges
hoursInput.addEventListener('change',   () => clampInput(hoursInput,   0,  3));
minutesInput.addEventListener('change', () => clampInput(minutesInput, 0, 59));
secondsInput.addEventListener('change', () => clampInput(secondsInput, 0, 59));

// ── Boot ──────────────────────────────────────────────────────────────────────

init();
