# Tempo — design spec

**Date:** 2026-07-09
**Status:** Approved for implementation (user requested autonomous build: "to-do list, calendar, notes, focus timer, all connected")

## Purpose

A personal productivity app that unifies four tools that normally live in separate apps — tasks, calendar, notes, and a focus timer — so they share one data model and reinforce each other.

## Approach chosen

**Dependency-free vanilla JS single-page app with localStorage persistence.**

Alternatives considered:

1. **React/Vite app** — nicer DX, but adds a build step, node_modules churn, and long-term bitrot for a personal tool. Rejected.
2. **Electron/Tauri desktop app** — native feel but heavy footprint and packaging overhead for what is fundamentally a local CRUD tool. Rejected.
3. **Vanilla SPA + localStorage (chosen)** — zero dependencies, opens instantly, survives forever, trivially testable end-to-end with a real browser. Data stays on-device.

## Views

Sidebar navigation with four views plus an always-visible mini focus timer:

1. **Today (dashboard)** — today's tasks (due/overdue), today's calendar events, focus stats for today, pinned notes. The "all connected" hub.
2. **Tasks** — full to-do list: add/edit/complete/delete, due date, priority (low/med/high), filter (all/active/done), sort by due date + priority. Each task row has a **Focus** action (starts the timer on that task) and a **Note** action (creates/opens a linked note).
3. **Calendar** — month grid. Shows events (created directly) *and* tasks that have due dates. Click a day → day panel listing that day's events + due tasks + completed focus sessions; add event or task for that day from the panel.
4. **Notes** — note list + editor (title, body, updated-at). Notes can be linked to a task; linked notes show a task chip, linked tasks show a note chip. Pin notes to surface them on Today.

**Focus timer** — Pomodoro-style: 25 min focus / 5 min break (configurable presets 15/25/50). Optionally attached to a task. Runs globally (visible in sidebar from any view). Completed focus sessions are logged with timestamp, duration, and task id; they appear on the calendar day panel and roll up into Today's stats and each task's total focused minutes.

## Connections (the point of the app)

- Task due date → appears on Calendar.
- Task → "Focus" starts a timer session bound to that task.
- Completed focus sessions → logged per task (total minutes on task row) and per day (calendar day panel + Today stats).
- Task ↔ Note bidirectional link.
- Today view aggregates all four: due tasks, events, focus minutes, pinned notes.

## Data model (localStorage, JSON)

Single key `tempo.data.v1`:

```js
{
  tasks:    [{ id, title, done, dueDate|null, priority, noteId|null, createdAt, completedAt|null }],
  events:   [{ id, title, date, time|null, createdAt }],
  notes:    [{ id, title, body, taskId|null, pinned, createdAt, updatedAt }],
  sessions: [{ id, taskId|null, minutes, endedAt }],   // completed focus sessions only
  settings: { focusMinutes: 25, breakMinutes: 5 }
}
```

`id` = crypto.randomUUID(). Dates stored as `YYYY-MM-DD` local strings (no TZ math).

## Module boundaries

- `js/store.js` — load/save/migrate localStorage blob; CRUD helpers; `subscribe(fn)` pub/sub so views re-render on any mutation. No DOM.
- `js/tasks.js`, `js/calendar.js`, `js/notes.js`, `js/today.js` — each renders its view into its container and wires its own events. Depend only on store.
- `js/timer.js` — timer state machine (idle → focus → break), tick via setInterval, logs session to store on focus completion. Renders the sidebar widget.
- `js/app.js` — view switching (hash router: `#/today` etc.), boots modules.

## Error handling

- Corrupt/missing localStorage → fall back to fresh default data (never crash on parse).
- Store writes are synchronous and atomic (single key).
- Timer survives view switches (global); page reload resets a running timer (accepted — sessions only count when completed).

## Testing

End-to-end with Playwright against `python3 -m http.server`: exercise every feature through the real UI — create/complete/delete tasks, task appears on calendar, events CRUD, notes CRUD + task linking, focus timer runs and logs a session (short test preset), Today aggregates, persistence across reload.
