// ===== Timer State =====
const State = { IDLE: 'idle', RUNNING: 'running', PAUSED: 'paused', FINISHED: 'finished' };

let state = State.IDLE;
let totalSeconds = 0;       // total duration in seconds
let remainingMs = 0;         // remaining time in milliseconds
let lastTick = 0;            // last timestamp from rAF
let rafId = null;

// ===== DOM Elements =====
const lcdTime = document.getElementById('lcd-time');
const ledBar = document.getElementById('led-bar');
const btnPlayPause = document.getElementById('btn-playpause');
const btnReset = document.getElementById('btn-reset');
const btnClose = document.getElementById('btn-close');
const btnCustom = document.getElementById('btn-custom');
const customOverlay = document.getElementById('custom-overlay');
const customInput = document.getElementById('custom-input');
const customOk = document.getElementById('custom-ok');
const customCancel = document.getElementById('custom-cancel');
const appEl = document.getElementById('app');
const presetBtns = document.querySelectorAll('.btn-preset[data-minutes]');

// ===== LED Segments =====
const LED_COUNT = 30;

function initLEDBar() {
  ledBar.innerHTML = '';
  for (let i = 0; i < LED_COUNT; i++) {
    const seg = document.createElement('div');
    seg.className = 'led-segment lit';
    ledBar.appendChild(seg);
  }
}
initLEDBar();

// ===== Display Helpers =====
function formatTime(ms) {
  const totalSec = Math.ceil(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function updateDisplay() {
  const display = remainingMs <= 0 ? '00:00' : formatTime(remainingMs);
  lcdTime.textContent = display;

  // Color transitions based on remaining ratio
  const ratio = totalSeconds > 0 ? remainingMs / (totalSeconds * 1000) : 1;
  const remainSec = remainingMs / 1000;

  appEl.classList.remove('warning', 'danger');
  lcdTime.classList.remove('blink');

  if (state === State.FINISHED || remainingMs <= 0) {
    setColor('red');
    appEl.classList.add('danger');
  } else if (remainSec <= 10) {
    setColor('red');
    appEl.classList.add('danger');
    lcdTime.classList.add('blink');
  } else if (remainSec <= 30) {
    setColor('amber');
    appEl.classList.add('warning');
  } else {
    setColor('green');
  }

  // LED bar update
  const segments = ledBar.children;
  const litCount = totalSeconds > 0 ? Math.round((remainingMs / (totalSeconds * 1000)) * LED_COUNT) : LED_COUNT;
  for (let i = 0; i < LED_COUNT; i++) {
    const seg = segments[i];
    if (i < litCount) {
      seg.classList.add('lit');
      seg.classList.remove('warning', 'danger');
      if (remainSec <= 10) {
        seg.classList.add('danger');
      } else if (remainSec <= 30) {
        seg.classList.add('warning');
      }
    } else {
      seg.classList.remove('lit', 'warning', 'danger');
    }
  }

  // Last 10 seconds: flash last few lit segments
  if (state === State.RUNNING && remainSec <= 10 && remainSec > 0) {
    const flashIdx = litCount - 1;
    if (flashIdx >= 0 && segments[flashIdx]) {
      const shouldFlash = Math.floor(Date.now() / 250) % 2 === 0;
      if (shouldFlash) {
        segments[flashIdx].classList.remove('lit');
      }
    }
  }
}

function setColor(colorName) {
  const root = document.documentElement;
  const colors = {
    green: { current: '#00ff41', glow: '0 0 8px #00ff41, 0 0 20px rgba(0,255,65,0.3)' },
    amber: { current: '#ffb000', glow: '0 0 8px #ffb000, 0 0 20px rgba(255,176,0,0.3)' },
    red:   { current: '#ff0040', glow: '0 0 8px #ff0040, 0 0 20px rgba(255,0,64,0.3)' }
  };
  const c = colors[colorName];
  root.style.setProperty('--color-current', c.current);
  root.style.setProperty('--glow-current', c.glow);
  lcdTime.style.color = c.current;
  lcdTime.style.textShadow = c.glow;
}

// ===== Timer Core =====
function tick(timestamp) {
  if (state !== State.RUNNING) return;

  if (lastTick === 0) lastTick = timestamp;
  const delta = timestamp - lastTick;
  lastTick = timestamp;

  remainingMs -= delta;

  if (remainingMs <= 0) {
    remainingMs = 0;
    state = State.FINISHED;
    onFinish();
  }

  updateDisplay();

  if (state === State.RUNNING) {
    rafId = requestAnimationFrame(tick);
  }
}

function startTimer(seconds) {
  totalSeconds = seconds;
  remainingMs = seconds * 1000;
  state = State.RUNNING;
  lastTick = 0;
  btnPlayPause.innerHTML = '&#10074;&#10074;'; // pause icon
  appEl.classList.remove('flash-finish');
  rafId = requestAnimationFrame(tick);
  updateDisplay();
}

function pauseTimer() {
  state = State.PAUSED;
  lastTick = 0;
  if (rafId) cancelAnimationFrame(rafId);
  btnPlayPause.innerHTML = '&#9654;'; // play icon
}

function resumeTimer() {
  state = State.RUNNING;
  lastTick = 0;
  btnPlayPause.innerHTML = '&#10074;&#10074;';
  rafId = requestAnimationFrame(tick);
}

function resetTimer() {
  state = State.IDLE;
  if (rafId) cancelAnimationFrame(rafId);
  lastTick = 0;
  remainingMs = 0;
  totalSeconds = 0;
  btnPlayPause.innerHTML = '&#9654;';
  appEl.classList.remove('flash-finish', 'warning', 'danger');
  lcdTime.classList.remove('blink');
  setColor('green');

  // Reset LEDs
  const segments = ledBar.children;
  for (let i = 0; i < LED_COUNT; i++) {
    segments[i].classList.add('lit');
    segments[i].classList.remove('warning', 'danger');
  }

  // Clear active preset
  presetBtns.forEach(b => b.classList.remove('active'));

  updateDisplay();
}

function onFinish() {
  btnPlayPause.innerHTML = '&#9654;';
  // Flash animation
  appEl.classList.add('flash-finish');
  updateDisplay();
}

// ===== Event Handlers =====

// Play/Pause
btnPlayPause.addEventListener('click', () => {
  if (state === State.IDLE) {
    // If no time set, default to 5 minutes
    if (totalSeconds === 0) {
      startTimer(5 * 60);
      highlightPreset(5);
    }
  } else if (state === State.RUNNING) {
    pauseTimer();
  } else if (state === State.PAUSED) {
    resumeTimer();
  } else if (state === State.FINISHED) {
    // Restart with same duration
    if (totalSeconds > 0) {
      appEl.classList.remove('flash-finish');
      startTimer(totalSeconds);
    }
  }
});

// Reset
btnReset.addEventListener('click', () => {
  resetTimer();
});

// Close
btnClose.addEventListener('click', () => {
  window.electronAPI.closeWindow();
});

// Preset buttons
presetBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const minutes = parseInt(btn.dataset.minutes, 10);
    if (rafId) cancelAnimationFrame(rafId);
    state = State.IDLE;
    appEl.classList.remove('flash-finish');
    highlightPreset(minutes);
    startTimer(minutes * 60);
  });
});

function highlightPreset(minutes) {
  presetBtns.forEach(b => {
    b.classList.toggle('active', parseInt(b.dataset.minutes, 10) === minutes);
  });
}

// Custom time input
btnCustom.addEventListener('click', () => {
  customOverlay.classList.remove('hidden');
  customInput.value = '';
  customInput.focus();
});

customOk.addEventListener('click', () => {
  submitCustomTime();
});

customCancel.addEventListener('click', () => {
  customOverlay.classList.add('hidden');
});

customInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') submitCustomTime();
  if (e.key === 'Escape') customOverlay.classList.add('hidden');
});

function submitCustomTime() {
  const val = parseInt(customInput.value, 10);
  if (val > 0 && val <= 999) {
    customOverlay.classList.add('hidden');
    if (rafId) cancelAnimationFrame(rafId);
    state = State.IDLE;
    appEl.classList.remove('flash-finish');
    presetBtns.forEach(b => b.classList.remove('active'));
    startTimer(val * 60);
  }
}

// ===== Init =====
setColor('green');
updateDisplay();
