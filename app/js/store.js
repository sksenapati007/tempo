// store.js — localStorage persistence + pub/sub. No DOM.

const KEY = 'tempo.data.v1';

function defaults() {
  return {
    tasks: [],
    events: [],
    notes: [],
    sessions: [],
    settings: { focusMinutes: 25, breakMinutes: 5, theme: 'light' },
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults();
    const parsed = JSON.parse(raw);
    const base = defaults();
    return {
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : base.tasks,
      events: Array.isArray(parsed.events) ? parsed.events : base.events,
      notes: Array.isArray(parsed.notes) ? parsed.notes : base.notes,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : base.sessions,
      settings: { ...base.settings, ...(parsed.settings || {}) },
    };
  } catch {
    return defaults();
  }
}

let data = load();
const subscribers = new Set();

function commit() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (e) {
    console.error('tempo: failed to persist', e);
  }
  subscribers.forEach((fn) => fn());
}

export function subscribe(fn) {
  subscribers.add(fn);
}

export function get() {
  return data;
}

export function uid() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// ---- date helpers (local, no TZ math) ----

export function localDateStr(d) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function todayStr() {
  return localDateStr(new Date());
}

// ---- tasks ----

export function addTask({ title, dueDate = null, priority = 'med' }) {
  const task = {
    id: uid(),
    title: title.trim(),
    done: false,
    dueDate: dueDate || null,
    priority,
    noteId: null,
    createdAt: new Date().toISOString(),
    completedAt: null,
  };
  data.tasks.push(task);
  commit();
  return task;
}

export function updateTask(id, patch) {
  const task = data.tasks.find((t) => t.id === id);
  if (!task) return;
  Object.assign(task, patch);
  commit();
}

export function toggleTask(id) {
  const task = data.tasks.find((t) => t.id === id);
  if (!task) return;
  task.done = !task.done;
  task.completedAt = task.done ? new Date().toISOString() : null;
  commit();
}

export function deleteTask(id) {
  const task = data.tasks.find((t) => t.id === id);
  if (!task) return;
  data.tasks = data.tasks.filter((t) => t.id !== id);
  // unlink notes pointing at this task
  data.notes.forEach((n) => {
    if (n.taskId === id) n.taskId = null;
  });
  commit();
}

// ---- events ----

export function addEvent({ title, date, time = null }) {
  const event = {
    id: uid(),
    title: title.trim(),
    date,
    time: time || null,
    createdAt: new Date().toISOString(),
  };
  data.events.push(event);
  commit();
  return event;
}

export function deleteEvent(id) {
  data.events = data.events.filter((e) => e.id !== id);
  commit();
}

// ---- notes ----

export function addNote({ title = 'Untitled', body = '', taskId = null } = {}) {
  const now = new Date().toISOString();
  const note = {
    id: uid(),
    title,
    body,
    taskId,
    pinned: false,
    createdAt: now,
    updatedAt: now,
  };
  data.notes.push(note);
  if (taskId) {
    const task = data.tasks.find((t) => t.id === taskId);
    if (task) task.noteId = note.id;
  }
  commit();
  return note;
}

export function updateNote(id, patch) {
  const note = data.notes.find((n) => n.id === id);
  if (!note) return;
  const prevTaskId = note.taskId;
  Object.assign(note, patch, { updatedAt: new Date().toISOString() });
  // keep task <-> note links in sync when the link changes
  if ('taskId' in patch && patch.taskId !== prevTaskId) {
    if (prevTaskId) {
      const prev = data.tasks.find((t) => t.id === prevTaskId);
      if (prev && prev.noteId === id) prev.noteId = null;
    }
    if (patch.taskId) {
      const next = data.tasks.find((t) => t.id === patch.taskId);
      if (next) next.noteId = id;
    }
  }
  commit();
}

export function deleteNote(id) {
  data.notes = data.notes.filter((n) => n.id !== id);
  data.tasks.forEach((t) => {
    if (t.noteId === id) t.noteId = null;
  });
  commit();
}

// ---- focus sessions ----

export function addSession({ taskId = null, minutes }) {
  const session = {
    id: uid(),
    taskId,
    minutes,
    endedAt: new Date().toISOString(),
  };
  data.sessions.push(session);
  commit();
  return session;
}

export function sessionsOn(dateStr) {
  return data.sessions.filter((s) => localDateStr(new Date(s.endedAt)) === dateStr);
}

export function taskFocusMinutes(taskId) {
  return data.sessions
    .filter((s) => s.taskId === taskId)
    .reduce((sum, s) => sum + s.minutes, 0);
}

// ---- settings ----

export function updateSettings(patch) {
  Object.assign(data.settings, patch);
  commit();
}

// ---- utils ----

export function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
}
