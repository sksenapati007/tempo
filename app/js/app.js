// app.js — bootstrap + hash router.

import * as store from './store.js';
import * as tasks from './tasks.js';
import * as calendar from './calendar.js';
import * as notes from './notes.js';
import * as today from './today.js';
import * as timer from './timer.js';

const VIEWS = ['today', 'tasks', 'calendar', 'notes'];

function currentView() {
  const name = (location.hash || '#/today').replace('#/', '');
  return VIEWS.includes(name) ? name : 'today';
}

function renderAll() {
  today.render();
  tasks.render();
  calendar.render();
  notes.render();
}

function route() {
  const view = currentView();
  document.querySelectorAll('.view').forEach((el) => {
    el.classList.toggle('is-active', el.dataset.view === view);
  });
  document.querySelectorAll('.nav a').forEach((a) => {
    a.classList.toggle('is-active', a.dataset.view === view);
  });
}

today.init();
tasks.init();
calendar.init();
notes.init();
timer.init();

store.subscribe(renderAll);
window.addEventListener('hashchange', route);

renderAll();
route();

// Debug/E2E hooks — lets automated tests fast-forward the timer instead of
// waiting out a real focus session.
window.__tempo = { store, timer };
