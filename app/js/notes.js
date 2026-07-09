// notes.js — note list + editor with task linking and pinning.

import * as store from './store.js';

let selectedId = null;
let savedFlash = false;

function listHtml() {
  const { notes } = store.get();
  const sorted = [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return a.updatedAt < b.updatedAt ? 1 : -1;
  });
  if (!sorted.length) return '<p class="empty">No notes yet.</p>';
  return sorted
    .map((n) => {
      const when = new Date(n.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      return `
        <button class="note-item ${n.id === selectedId ? 'is-selected' : ''}" data-note-id="${n.id}">
          <h3>${n.pinned ? '<span class="note-pin">&#9733;</span>' : ''}${store.escapeHtml(n.title || 'Untitled')}</h3>
          <p>${store.escapeHtml(n.body.slice(0, 80)) || '<em>empty</em>'}</p>
          <span class="note-when">${when}</span>
        </button>`;
    })
    .join('');
}

function editorHtml() {
  const { notes, tasks } = store.get();
  const note = notes.find((n) => n.id === selectedId);
  if (!note) {
    return '<p class="empty">Select a note on the left, or create a new one.</p>';
  }
  const taskOptions = tasks
    .filter((t) => !t.done || t.id === note.taskId)
    .map(
      (t) =>
        `<option value="${t.id}" ${t.id === note.taskId ? 'selected' : ''}>${store.escapeHtml(t.title)}</option>`
    )
    .join('');
  return `
    <input class="ed-title" id="ed-title" value="${store.escapeHtml(note.title)}" placeholder="Note title">
    <textarea class="ed-body" id="ed-body" placeholder="Write…">${store.escapeHtml(note.body)}</textarea>
    <div class="ed-toolbar">
      <button class="btn btn-accent" id="ed-save">Save</button>
      <button class="btn btn-ghost" id="ed-pin">${note.pinned ? '&#9733; Pinned' : '&#9734; Pin'}</button>
      <select id="ed-task" title="Link to task">
        <option value="">— no linked task —</option>
        ${taskOptions}
      </select>
      ${savedFlash ? '<span class="ed-saved">saved &#10003;</span>' : ''}
      <button class="ed-del" id="ed-del">Delete note</button>
    </div>`;
}

export function render() {
  document.getElementById('note-list').innerHTML = listHtml();
  document.getElementById('note-editor').innerHTML = editorHtml();
}

function saveCurrent() {
  const note = store.get().notes.find((n) => n.id === selectedId);
  if (!note) return;
  savedFlash = true;
  store.updateNote(selectedId, {
    title: document.getElementById('ed-title').value.trim() || 'Untitled',
    body: document.getElementById('ed-body').value,
    taskId: document.getElementById('ed-task').value || null,
  });
  setTimeout(() => {
    savedFlash = false;
    render();
  }, 1600);
}

export function init() {
  document.getElementById('note-new').addEventListener('click', () => {
    const note = store.addNote({ title: 'Untitled', body: '' });
    selectedId = note.id;
    render();
    document.getElementById('ed-title')?.select();
  });

  document.getElementById('note-list').addEventListener('click', (e) => {
    const item = e.target.closest('[data-note-id]');
    if (!item) return;
    selectedId = item.dataset.noteId;
    render();
  });

  document.getElementById('note-editor').addEventListener('click', (e) => {
    if (e.target.id === 'ed-save') saveCurrent();
    else if (e.target.id === 'ed-pin') {
      const note = store.get().notes.find((n) => n.id === selectedId);
      if (note) store.updateNote(selectedId, { pinned: !note.pinned });
    } else if (e.target.id === 'ed-del') {
      store.deleteNote(selectedId);
      selectedId = null;
      render();
    }
  });

  // opened from a task's "Note" action (tasks view) or a pinned note (today view)
  window.addEventListener('tempo:open-note', (e) => {
    selectedId = e.detail.noteId;
    render();
  });
}
