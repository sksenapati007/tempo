// timer.js — global focus timer (sidebar widget). Pomodoro: focus -> break -> idle.
// Completed focus phases are logged as sessions in the store.

import * as store from './store.js';
import { toast } from './ui.js';

const state = {
  phase: 'idle', // 'idle' | 'focus' | 'break'
  running: false,
  remaining: 0, // seconds
  total: 0, // seconds
  taskId: null,
  preset: 25, // focus minutes
};

// Wall-clock deadline (epoch ms) while running. The countdown is recomputed
// from this on every tick, so timer throttling in hidden windows (menu bar
// mode) can't drift the session — at worst the display updates late.
let deadline = null;

let intervalId = null;

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 660;
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {
    /* audio unavailable — fine */
  }
}

function setInterval_() {
  clearInterval(intervalId);
  intervalId = setInterval(tick, 1000);
}

function tick() {
  if (!state.running) return;
  state.remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  if (state.remaining <= 0) finishPhase();
  render();
}

function finishPhase() {
  if (state.phase === 'focus') {
    const minutes = Math.round(state.total / 60);
    store.addSession({ taskId: state.taskId, minutes });
    beep();
    toast(`${minutes}m focus session logged`, 'success');
    const breakMin = store.get().settings.breakMinutes;
    state.phase = 'break';
    state.total = breakMin * 60;
    state.remaining = state.total;
    state.running = true;
    deadline = Date.now() + state.total * 1000;
  } else if (state.phase === 'break') {
    beep();
    toast('Break over — back at it', 'primary');
    stop();
  }
}

export function start({ taskId = null, minutes = null } = {}) {
  state.phase = 'focus';
  state.taskId = taskId;
  if (minutes) state.preset = minutes;
  state.total = state.preset * 60;
  state.remaining = state.total;
  state.running = true;
  deadline = Date.now() + state.total * 1000;
  setInterval_();
  render();
}

export function pause() {
  state.running = false;
  render();
}

export function resume() {
  if (state.phase === 'idle') return;
  state.running = true;
  deadline = Date.now() + state.remaining * 1000;
  render();
}

export function stop() {
  state.phase = 'idle';
  state.running = false;
  state.taskId = null;
  state.remaining = 0;
  state.total = 0;
  deadline = null;
  clearInterval(intervalId);
  intervalId = null;
  render();
}

// Finish the current phase immediately (focus phase still logs its session).
export function skip() {
  if (state.phase === 'idle') return;
  finishPhase();
  render();
}

export function getState() {
  return { ...state };
}

function fmt(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const RING_R = 24;
const RING_C = 2 * Math.PI * RING_R;

// ---- macOS menu bar (Tauri tray) sync — no-op in the browser ----

const tauri = typeof window !== 'undefined' ? window.__TAURI__ : undefined;

function syncTray() {
  if (!tauri) return;
  const title =
    state.phase === 'idle'
      ? ''
      : `${state.phase === 'break' ? '☕' : state.running ? '◉' : '⏸'} ${fmt(state.remaining)}`;
  tauri.core
    .invoke('update_tray', { title, phase: state.phase, running: state.running })
    .catch(() => {});
}

// Key of the last full render; when only the countdown changed we update
// text/ring in place instead of rebuilding the DOM every second.
let lastKey = null;

function render() {
  const el = document.getElementById('timer-widget');
  if (!el) return;

  const { tasks, settings } = store.get();
  const task = state.taskId ? tasks.find((t) => t.id === state.taskId) : null;
  const progress = state.total > 0 ? state.remaining / state.total : 0;
  const dashOffset = RING_C * (1 - progress);
  const display = state.phase === 'idle' ? fmt(state.preset * 60) : fmt(state.remaining);

  const key = [state.phase, state.running, state.preset, task?.title || '', settings.breakMinutes].join('|');
  if (key === lastKey && el.querySelector('.timer-card')) {
    el.querySelector('#timer-time').textContent = display;
    el.querySelector('.ring-fg').setAttribute('stroke-dashoffset', dashOffset);
    syncTray();
    return;
  }
  lastKey = key;
  syncTray();

  const phaseLabel =
    state.phase === 'idle' ? 'Focus timer' : state.phase === 'focus' ? 'Focusing' : 'Break';

  const presets = [15, 25, 50]
    .map(
      (m) =>
        `<button data-timer="preset" data-min="${m}" class="${state.preset === m ? 'is-active' : ''}" ${state.phase !== 'idle' ? 'disabled' : ''}>${m}m</button>`
    )
    .join('');

  let actions = '';
  if (state.phase === 'idle') {
    actions = `<button class="t-start" data-timer="start">Start focus</button>`;
  } else {
    actions = `
      <button class="t-pause" data-timer="${state.running ? 'pause' : 'resume'}">${state.running ? 'Pause' : 'Resume'}</button>
      <button class="t-skip" data-timer="skip">Skip</button>
      <button class="t-stop" data-timer="stop">Stop</button>`;
  }

  el.innerHTML = `
    <div class="timer-card ${state.phase === 'break' ? 'is-break' : ''}" data-phase="${state.phase}">
      <div class="timer-label"><span>${phaseLabel}</span><span>${state.phase === 'idle' ? `${settings.breakMinutes}m break` : ''}</span></div>
      <div class="timer-ring-wrap">
        <svg class="timer-ring" width="58" height="58" viewBox="0 0 58 58">
          <circle class="ring-bg" cx="29" cy="29" r="${RING_R}" fill="none" stroke-width="4"/>
          <circle class="ring-fg" cx="29" cy="29" r="${RING_R}" fill="none" stroke-width="4"
            stroke-linecap="round" stroke-dasharray="${RING_C}" stroke-dashoffset="${dashOffset}"
            transform="rotate(-90 29 29)"/>
        </svg>
        <div>
          <div class="timer-time" id="timer-time">${display}</div>
          <div class="timer-task">${task ? store.escapeHtml(task.title) : state.phase === 'idle' ? 'no task attached' : 'free focus'}</div>
        </div>
      </div>
      <div class="timer-presets">${presets}</div>
      <div class="timer-actions">${actions}</div>
    </div>`;
}

export function init() {
  const el = document.getElementById('timer-widget');
  el.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-timer]');
    if (!btn || btn.disabled) return;
    const cmd = btn.dataset.timer;
    if (cmd === 'preset') {
      state.preset = Number(btn.dataset.min);
      render();
    } else if (cmd === 'start') start();
    else if (cmd === 'pause') pause();
    else if (cmd === 'resume') resume();
    else if (cmd === 'stop') stop();
    else if (cmd === 'skip') skip();
  });

  // Quick timer controls from the macOS menu bar (Tauri tray menu).
  if (tauri) {
    tauri.event.listen('tray-cmd', ({ payload }) => {
      if (payload === 'focus15') start({ minutes: 15 });
      else if (payload === 'focus25') start({ minutes: 25 });
      else if (payload === 'focus50') start({ minutes: 50 });
      else if (payload === 'pause') (state.running ? pause : resume)();
      else if (payload === 'skip') skip();
      else if (payload === 'stop') stop();
    });
  }

  render();
}

// Re-render when store changes (e.g. attached task renamed).
store.subscribe(render);

// Test/debug hooks — used by end-to-end tests to avoid real 25-minute waits.
export const _debug = {
  fastForward(seconds = 1) {
    if (state.phase === 'idle') return;
    state.remaining = seconds;
    deadline = Date.now() + seconds * 1000;
    render();
  },
};
