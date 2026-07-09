// calendar.js — month grid + selected-day panel (events, due tasks, focus sessions).

import * as store from './store.js';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DOWS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

const now = new Date();
let viewYear = now.getFullYear();
let viewMonth = now.getMonth(); // 0-based
let selectedDate = store.todayStr();

function itemsOn(dateStr) {
  const { events, tasks } = store.get();
  return {
    events: events
      .filter((e) => e.date === dateStr)
      .sort((a, b) => (a.time || '99:99') < (b.time || '99:99') ? -1 : 1),
    tasks: tasks.filter((t) => t.dueDate === dateStr),
  };
}

function renderGrid() {
  const label = document.getElementById('cal-month-label');
  label.textContent = `${MONTHS[viewMonth]} ${viewYear}`;

  const first = new Date(viewYear, viewMonth, 1);
  // Monday-first offset
  const startOffset = (first.getDay() + 6) % 7;
  const gridStart = new Date(viewYear, viewMonth, 1 - startOffset);
  const today = store.todayStr();

  let html = DOWS.map((d) => `<div class="cal-dow">${d}</div>`).join('');

  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    const ds = store.localDateStr(d);
    const other = d.getMonth() !== viewMonth;
    const { events, tasks } = itemsOn(ds);
    const items = [
      ...events.map((e) => `<span class="cell-item is-event">${store.escapeHtml(e.title)}</span>`),
      ...tasks.map((t) => `<span class="cell-item is-task ${t.done ? 'is-done' : ''}">${store.escapeHtml(t.title)}</span>`),
    ];
    const shown = items.slice(0, 3).join('');
    const more = items.length > 3 ? `<span class="cell-more">+${items.length - 3} more</span>` : '';
    html += `
      <button class="cal-cell ${other ? 'is-other' : ''} ${ds === today ? 'is-today' : ''} ${ds === selectedDate ? 'is-selected' : ''} ${items.length ? 'has-items' : ''}"
        data-date="${ds}">
        <span class="cell-num">${d.getDate()}</span>
        <span class="cell-dot"></span>
        ${shown}${more}
      </button>`;
  }

  document.getElementById('cal-grid').innerHTML = html;
}

function renderDayPanel() {
  const panel = document.getElementById('cal-day-panel');
  const [y, m, d] = selectedDate.split('-').map(Number);
  const dateLabel = new Date(y, m - 1, d).toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long',
  });
  const { events, tasks } = itemsOn(selectedDate);
  const sessions = store.sessionsOn(selectedDate);
  const { tasks: allTasks } = store.get();

  const eventsHtml = events.length
    ? events.map((e) => `
        <div class="day-item" data-event-id="${e.id}">
          ${e.time ? `<span class="di-time">${e.time}</span>` : ''}
          <span class="di-title">${store.escapeHtml(e.title)}</span>
          <sl-icon-button name="x" data-day-action="del-event" label="Delete event"></sl-icon-button>
        </div>`).join('')
    : '<p class="day-empty">No events.</p>';

  const tasksHtml = tasks.length
    ? tasks.map((t) => `
        <div class="day-item ${t.done ? 'is-done' : ''}" data-task-id="${t.id}">
          <button class="di-check" data-day-action="toggle-task" title="Toggle done">&#10003;</button>
          <span class="di-title ${t.done ? 'is-done' : ''}">${store.escapeHtml(t.title)}</span>
        </div>`).join('')
    : '<p class="day-empty">No tasks due.</p>';

  const sessionsHtml = sessions.length
    ? sessions.map((s) => {
        const task = s.taskId ? allTasks.find((t) => t.id === s.taskId) : null;
        return `
          <div class="day-item">
            <span class="di-time">${s.minutes}m</span>
            <span class="di-title">${task ? store.escapeHtml(task.title) : 'Free focus'}</span>
          </div>`;
      }).join('')
    : '<p class="day-empty">No focus sessions.</p>';

  panel.innerHTML = `
    <div class="day-panel-date">${dateLabel}</div>
    <div class="day-panel-sec">
      <h4>Events</h4>
      ${eventsHtml}
      <form class="day-add-form" id="day-event-form">
        <div class="row">
          <sl-input name="title" placeholder="New event…" required></sl-input>
          <sl-input name="time" type="time"></sl-input>
        </div>
        <sl-button type="submit" size="small">+ Add event</sl-button>
      </form>
    </div>
    <div class="day-panel-sec">
      <h4>Tasks due</h4>
      ${tasksHtml}
      <form class="day-add-form" id="day-task-form">
        <div class="row">
          <sl-input name="title" placeholder="New task due this day…" required></sl-input>
        </div>
        <sl-button type="submit" size="small">+ Add task</sl-button>
      </form>
    </div>
    <div class="day-panel-sec">
      <h4>Focus sessions</h4>
      ${sessionsHtml}
    </div>`;
}

export function render() {
  renderGrid();
  renderDayPanel();
}

export function init() {
  document.getElementById('cal-prev').addEventListener('click', () => {
    viewMonth -= 1;
    if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
    render();
  });
  document.getElementById('cal-next').addEventListener('click', () => {
    viewMonth += 1;
    if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
    render();
  });
  document.getElementById('cal-today').addEventListener('click', () => {
    const t = new Date();
    viewYear = t.getFullYear();
    viewMonth = t.getMonth();
    selectedDate = store.todayStr();
    render();
  });

  document.getElementById('cal-grid').addEventListener('click', (e) => {
    const cell = e.target.closest('[data-date]');
    if (!cell) return;
    selectedDate = cell.dataset.date;
    // navigate month if an adjacent-month cell was clicked
    const [y, m] = selectedDate.split('-').map(Number);
    viewYear = y;
    viewMonth = m - 1;
    render();
  });

  const panel = document.getElementById('cal-day-panel');

  panel.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-day-action]');
    if (!btn) return;
    const action = btn.dataset.dayAction;
    if (action === 'del-event') {
      const id = btn.closest('[data-event-id]')?.dataset.eventId;
      if (id) store.deleteEvent(id);
    } else if (action === 'toggle-task') {
      const id = btn.closest('[data-task-id]')?.dataset.taskId;
      if (id) store.toggleTask(id);
    }
  });

  panel.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    const titleEl = form.querySelector('[name=title]');
    const title = titleEl.value.trim();
    if (!title) return;
    if (form.id === 'day-event-form') {
      store.addEvent({ title, date: selectedDate, time: form.querySelector('[name=time]').value || null });
    } else if (form.id === 'day-task-form') {
      store.addTask({ title, dueDate: selectedDate });
    }
  });
}
