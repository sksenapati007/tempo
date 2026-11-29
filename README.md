# Tempo

**Your day, in rhythm.** A personal productivity app that unifies a to-do list, calendar, notes, and a focus timer — all connected through one local data model. No account, no cloud, no telemetry: everything lives on your machine.

Built as a dependency-free vanilla JS single-page app ([Shoelace](https://shoelace.style) web components + [Lucide](https://lucide.dev) icons, both vendored) and shipped as a native macOS app via Tauri v2 (~6 MB).

![Today view, light theme](docs/screenshots/today-light.png)

![Today view, dark theme](docs/screenshots/today-dark.png)

## Features

- **Today** — a dashboard of everything that matters right now: tasks due, done count, focus minutes, today's events, pinned notes.
- **Tasks** — quick-add with due date & priority, inline edit, filters, overdue highlighting.
- **Calendar** — month grid showing events *and* task due dates; a day panel to add either in place.
- **Notes** — lightweight editor with pinning and two-way task linking.
- **Focus timer** — Pomodoro-style (15/25/50 min presets + 5 min break), always visible, attachable to any task.
- **Everything connects** — a task's due date appears on the calendar; a focus session logs minutes onto the task, the calendar day, and Today's stats; notes link to tasks and back.
- **Light / dark / system theme**, fully responsive layout (desktop → phone).

| Tasks | Calendar | Notes (dark) |
|---|---|---|
| ![Tasks](docs/screenshots/tasks-light.png) | ![Calendar](docs/screenshots/calendar-light.png) | ![Notes dark](docs/screenshots/notes-dark.png) |

| Mobile | Drawer | Mobile calendar |
|---|---|---|
| ![Mobile today](docs/screenshots/mobile-today.png) | ![Mobile drawer](docs/screenshots/mobile-drawer.png) | ![Mobile calendar](docs/screenshots/mobile-calendar.png) |

## Install / run

**macOS app (recommended)**

```bash
npx @tauri-apps/cli build
open src-tauri/target/release/bundle/macos/Tempo.app   # or copy to /Applications
```

A shareable disk image lands in `src-tauri/target/release/bundle/dmg/`. The app is unsigned — on first launch from a fresh download, right-click → Open.

**In a browser (no build at all)**

```bash
python3 -m http.server 8710 --directory app
# open http://localhost:8710
```

Data is stored in `localStorage` (`tempo.data.v1`), so the desktop app and the browser each keep their own copy.

## How to use it

### 1. Capture your tasks
1. Open **02 Tasks** in the sidebar.
2. Type into *"What needs doing?"*, optionally pick a due date and a priority (Low / Med / High), then press **Enter** or click **Add task**.
3. Each row has four actions: **◎ focus** (start a timer on it), **✎ note** (create/open its linked note), **pencil** (edit title/date/priority inline), **trash** (delete).
4. Click the checkbox to complete a task; use the **All / Active / Done** chips to filter. Overdue tasks get a filled badge and sort to the top.

### 2. Plan your week on the calendar
1. Open **03 Calendar**. Tasks with due dates already appear on their days; today is highlighted.
2. Click any day to open its panel on the right: add an **event** (with an optional time) or a **task due that day** without leaving the view.
3. The panel also lists every **focus session** you completed that day.
4. Navigate months with ‹ › and jump back with **Today**.

### 3. Write notes that stay attached to work
1. Open **04 Notes** → **+ New note**, or hit **✎ note** on any task to get a note pre-linked to it.
2. Title, body, save. Link/unlink a task anytime with the dropdown in the toolbar.
3. **Pin** the notes you need at hand — pinned notes surface on the Today dashboard.

### 4. Focus
1. Pick a preset in the sidebar timer (15 / 25 / 50 min) and hit **Start focus** — or start straight from a task with **◎**.
2. Work until the ring closes. You can **Pause**, **Skip** (ends the phase now, still logs the session), or **Stop** (abandons it, logs nothing).
3. When a focus phase completes you get a chime and a toast, the session is logged against the task and the day, and a 5-minute break starts automatically.

### 5. Start your day on Today
Open **01 Today**: due & overdue tasks (checkable in place), today's events, pinned notes, and your focus stats — the four features on one page.

### Theme
Click the icon at the top of the sidebar to cycle **light ☀ → dark ☾ → system 🖥**. System mode follows your OS appearance live. The choice is remembered.

### Menu bar mode (macOS app)
Tempo lives in your menu bar as a small timer glyph:

- While a session runs, the menu bar shows a **live countdown** — `◉ 24:58` focusing, `⏸` paused, `☕` on break.
- Click the icon for quick controls: **Start focus (25/15/50 min)**, **Pause/Resume**, **Skip phase**, **Stop timer**, **Open Tempo**, **Quit**.
- **Closing the window doesn't quit** — Tempo keeps running in the menu bar and the timer keeps counting (it's wall-clock based, so a hidden window can't drift it). Reopen from the menu bar (*Open Tempo*) or by clicking the dock icon. Actually quit via the menu bar → *Quit Tempo*.

## Development

See [CLAUDE.md](CLAUDE.md) for architecture and conventions, and `docs/superpowers/specs/` for the original design spec. The gist:

- `app/` — the entire web app. `js/store.js` owns state (localStorage + pub/sub); each feature is one module that re-renders from state.
- `app/vendor/` — Shoelace (self-contained CDN build) and the 19 Lucide icons in use. No package manager, no build step.
- `src-tauri/` — the native shell. `npx @tauri-apps/cli build` produces the `.app` and `.dmg`.

## Licence

[GNU AGPL v3.0](LICENSE) (AGPL-3.0-only). In short:

- You can read, run, study, modify and share this code.
- If you share a modified version, or run one as a service other people use over a network, you must publish your full
  source code under the same licence.
- Contributions are welcome. By opening a pull request you agree that your contribution is licensed under AGPL-3.0-only.

Copyright (c) 2026 Shubhendu Kumar Senapati. Third-party parts (Shoelace, MIT; Lucide icons, ISC) keep their own
licences, listed in [NOTICE](NOTICE).
