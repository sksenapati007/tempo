// notes.js — note list + editor with task linking and pinning.

import * as store from './store.js';
import { toast } from './ui.js';

let selectedId = null;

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
        `<sl-option value="${t.id}">${store.escapeHtml(t.title)}</sl-option>`
    )
    .join('');
  return `
    <input class="ed-title" id="ed-title" value="${store.escapeHtml(note.title)}" placeholder="Note title">
    <textarea class="ed-body" id="ed-body" placeholder="Write…">${store.escapeHtml(note.body)}</textarea>
    <div class="ed-toolbar">
      <sl-button variant="primary" size="small" id="ed-save">Save</sl-button>
      <sl-button size="small" id="ed-pin" ${note.pinned ? 'variant="primary" outline' : ''}>
        <sl-icon slot="prefix" name="star"></sl-icon>${note.pinned ? 'Pinned' : 'Pin'}
      </sl-button>
      <sl-select id="ed-task" placeholder="— no linked task —" clearable value="${note.taskId || ''}" size="small">
        ${taskOptions}
      </sl-select>
      <sl-button size="small" variant="text" class="ed-del" id="ed-del">Delete note</sl-button>
    </div>`;
}

export function render() {
  document.getElementById('note-list').innerHTML = listHtml();
  document.getElementById('note-editor').innerHTML = editorHtml();
}

function saveCurrent() {
  const note = store.get().notes.find((n) => n.id === selectedId);
  if (!note) return;
  store.updateNote(selectedId, {
    title: document.getElementById('ed-title').value.trim() || 'Untitled',
    body: document.getElementById('ed-body').value,
    taskId: document.getElementById('ed-task').value || null,
  });
  toast('Note saved', 'success');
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
    const btn = e.target.closest('#ed-save, #ed-pin, #ed-del');
    if (!btn) return;
    if (btn.id === 'ed-save') saveCurrent();
    else if (btn.id === 'ed-pin') {
      const note = store.get().notes.find((n) => n.id === selectedId);
      if (note) store.updateNote(selectedId, { pinned: !note.pinned });
    } else if (btn.id === 'ed-del') {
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
