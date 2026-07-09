// today.js — dashboard aggregating tasks due, events, focus stats, pinned notes.

import * as store from './store.js';
import * as timer from './timer.js';
import { taskMetaHtml } from './tasks.js';

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Up late';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function taskRowHtml(t) {
  return `
    <div class="task-row ${t.done ? 'is-done' : ''}" data-id="${t.id}">
      <button class="task-check" data-action="toggle" title="Toggle done">&#10003;</button>
      <span class="task-title">${store.escapeHtml(t.title)}</span>
      <span class="task-meta">${taskMetaHtml(t)}</span>
      <span class="task-acts">
        <sl-icon-button name="target" data-action="focus" label="Start focus session"></sl-icon-button>
      </span>
    </div>`;
}

export function render() {
  const today = store.todayStr();
  const { tasks, events, notes } = store.get();

  document.getElementById('today-greeting').textContent = greeting();
  document.getElementById('today-date').textContent =
    '01 — ' +
    new Date().toLocaleDateString('en-GB', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    });

  const dueTasks = tasks
    .filter((t) => !t.done && t.dueDate && t.dueDate <= today)
    .sort((a, b) => ((a.dueDate || '') < (b.dueDate || '') ? -1 : 1));
  const doneToday = tasks.filter(
    (t) => t.done && t.completedAt && store.localDateStr(new Date(t.completedAt)) === today
  );
  const todaysEvents = events
    .filter((e) => e.date === today)
    .sort((a, b) => ((a.time || '99:99') < (b.time || '99:99') ? -1 : 1));
  const sessions = store.sessionsOn(today);
  const focusMinutes = sessions.reduce((sum, s) => sum + s.minutes, 0);
  const pinned = notes.filter((n) => n.pinned);

  const statsHtml = `
    <div class="today-stats">
      <div class="stat-card"><div class="stat-num"><em>${dueTasks.length}</em></div><div class="stat-label">tasks due</div></div>
      <div class="stat-card"><div class="stat-num">${doneToday.length}</div><div class="stat-label">done today</div></div>
      <div class="stat-card"><div class="stat-num">${focusMinutes}<span style="font-size:18px">m</span></div><div class="stat-label">focused today</div></div>
      <div class="stat-card"><div class="stat-num">${sessions.length}</div><div class="stat-label">focus sessions</div></div>
    </div>`;

  const tasksHtml = dueTasks.length
    ? dueTasks.map(taskRowHtml).join('')
    : '<p class="empty">Nothing due. Breathe.</p>';

  const eventsHtml = todaysEvents.length
    ? todaysEvents.map((e) => `
        <div class="today-event">
          <span class="te-time">${e.time || '—'}</span>
          <span>${store.escapeHtml(e.title)}</span>
        </div>`).join('')
    : '<p class="empty">No events today.</p>';

  const pinnedHtml = pinned.length
    ? pinned.map((n) => `
        <button class="pinned-note" data-note-id="${n.id}">
          <h4>${store.escapeHtml(n.title || 'Untitled')}</h4>
          <p>${store.escapeHtml(n.body.slice(0, 90))}</p>
        </button>`).join('')
    : '<p class="empty">No pinned notes. Pin one from the Notes view.</p>';

  document.getElementById('today-body').innerHTML = `
    ${statsHtml}
    <div class="today-cols">
      <div class="today-sec">
        <h3>Due &amp; overdue</h3>
        <div class="task-list" id="today-task-list">${tasksHtml}</div>
      </div>
      <div>
        <div class="today-sec" style="margin-bottom:26px">
          <h3>Today's events</h3>
          ${eventsHtml}
        </div>
        <div class="today-sec">
          <h3>Pinned notes</h3>
          ${pinnedHtml}
        </div>
      </div>
    </div>`;
}

export function init() {
  document.getElementById('today-body').addEventListener('click', (e) => {
    const noteBtn = e.target.closest('[data-note-id]');
    if (noteBtn) {
      window.dispatchEvent(
        new CustomEvent('tempo:open-note', { detail: { noteId: noteBtn.dataset.noteId } })
      );
      location.hash = '#/notes';
      return;
    }
    const actBtn = e.target.closest('[data-action]');
    if (!actBtn) return;
    const id = actBtn.closest('[data-id]')?.dataset.id;
    if (!id) return;
    if (actBtn.dataset.action === 'toggle') store.toggleTask(id);
    else if (actBtn.dataset.action === 'focus') timer.start({ taskId: id });
  });
}
