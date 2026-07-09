// tasks.js — the Tasks view: list, add form, filters, inline edit.

import * as store from './store.js';
import * as timer from './timer.js';

let filter = 'all';
let editingId = null;

const PRIORITY_ORDER = { high: 0, med: 1, low: 2 };
const PRIORITY_LABEL = { high: 'High', med: 'Med', low: 'Low' };

export function taskMetaHtml(task) {
  const today = store.todayStr();
  const bits = [];
  if (task.dueDate) {
    const overdue = !task.done && task.dueDate < today;
    bits.push(
      `<span class="tag ${overdue ? 'tag-overdue' : 'tag-due'}">${overdue ? 'overdue ' : ''}${store.formatDate(task.dueDate)}</span>`
    );
  }
  bits.push(`<span class="tag tag-${task.priority}">${PRIORITY_LABEL[task.priority] || task.priority}</span>`);
  const mins = store.taskFocusMinutes(task.id);
  if (mins > 0) bits.push(`<span class="tag tag-focus">${mins}m focused</span>`);
  if (task.noteId) bits.push(`<span class="tag tag-note">&#9998; note</span>`);
  return bits.join('');
}

function rowHtml(task) {
  if (task.id === editingId) {
    return `
      <div class="task-row" data-id="${task.id}">
        <form class="task-edit-form" data-id="${task.id}">
          <input type="text" name="title" value="${store.escapeHtml(task.title)}" required>
          <input type="date" name="dueDate" value="${task.dueDate || ''}">
          <select name="priority">
            <option value="low" ${task.priority === 'low' ? 'selected' : ''}>Low</option>
            <option value="med" ${task.priority === 'med' ? 'selected' : ''}>Med</option>
            <option value="high" ${task.priority === 'high' ? 'selected' : ''}>High</option>
          </select>
          <button type="submit" class="btn btn-accent">Save</button>
          <button type="button" class="btn btn-ghost" data-action="cancel-edit">Cancel</button>
        </form>
      </div>`;
  }
  return `
    <div class="task-row ${task.done ? 'is-done' : ''}" data-id="${task.id}">
      <button class="task-check" data-action="toggle" title="${task.done ? 'Mark active' : 'Mark done'}">&#10003;</button>
      <span class="task-title">${store.escapeHtml(task.title)}</span>
      <span class="task-meta">${taskMetaHtml(task)}</span>
      <span class="task-acts">
        <button data-action="focus" title="Start focus session">&#9673; Focus</button>
        <button data-action="note" title="${task.noteId ? 'Open linked note' : 'Create linked note'}">&#9998; Note</button>
        <button data-action="edit" title="Edit">Edit</button>
        <button class="act-del" data-action="delete" title="Delete">&times;</button>
      </span>
    </div>`;
}

function sortTasks(tasks) {
  return [...tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    const ad = a.dueDate || '9999-99-99';
    const bd = b.dueDate || '9999-99-99';
    if (ad !== bd) return ad < bd ? -1 : 1;
    return (PRIORITY_ORDER[a.priority] ?? 1) - (PRIORITY_ORDER[b.priority] ?? 1);
  });
}

export function render() {
  const { tasks } = store.get();
  const visible = sortTasks(
    tasks.filter((t) =>
      filter === 'active' ? !t.done : filter === 'done' ? t.done : true
    )
  );
  const list = document.getElementById('task-list');
  list.innerHTML = visible.length
    ? visible.map(rowHtml).join('')
    : `<p class="empty">${filter === 'done' ? 'Nothing finished yet — go do something.' : 'A clean slate. Add your first task above.'}</p>`;

  document.querySelectorAll('#task-filters .chip-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.filter === filter);
  });
}

// Creates a linked note if the task has none, then jumps to it in the Notes view.
function openOrCreateNote(task) {
  let noteId = task.noteId;
  const { notes } = store.get();
  if (!noteId || !notes.find((n) => n.id === noteId)) {
    const note = store.addNote({ title: task.title, taskId: task.id });
    noteId = note.id;
  }
  window.dispatchEvent(new CustomEvent('tempo:open-note', { detail: { noteId } }));
  location.hash = '#/notes';
}

export function init() {
  document.getElementById('task-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('task-title').value.trim();
    if (!title) return;
    store.addTask({
      title,
      dueDate: document.getElementById('task-due').value || null,
      priority: document.getElementById('task-priority').value,
    });
    e.target.reset();
    document.getElementById('task-title').focus();
  });

  document.getElementById('task-filters').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    filter = btn.dataset.filter;
    render();
  });

  const list = document.getElementById('task-list');

  list.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const row = btn.closest('[data-id]');
    const id = row?.dataset.id || btn.closest('form')?.dataset.id;
    if (!id) return;
    const task = store.get().tasks.find((t) => t.id === id);
    const action = btn.dataset.action;

    if (action === 'toggle') store.toggleTask(id);
    else if (action === 'delete') store.deleteTask(id);
    else if (action === 'edit') { editingId = id; render(); }
    else if (action === 'cancel-edit') { editingId = null; render(); }
    else if (action === 'focus' && task) timer.start({ taskId: id });
    else if (action === 'note' && task) openOrCreateNote(task);
  });

  list.addEventListener('submit', (e) => {
    const form = e.target.closest('.task-edit-form');
    if (!form) return;
    e.preventDefault();
    const id = form.dataset.id;
    store.updateTask(id, {
      title: form.elements.title.value.trim() || 'Untitled task',
      dueDate: form.elements.dueDate.value || null,
      priority: form.elements.priority.value,
    });
    editingId = null;
    render();
  });
}
