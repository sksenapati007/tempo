# Tempo — personal productivity app

Single-page web app (vanilla HTML/CSS/JS + localStorage), shipped as a native macOS desktop app
via Tauri v2. Web code lives in `app/`, Tauri shell in `src-tauri/`. No build step, no package
manager at runtime: UI components are Shoelace (self-contained **cdn build**, vendored in
`app/vendor/shoelace/` — the npm `dist` build has bare `lit` imports and will NOT load) and icons
are Lucide (only the SVGs in use, vendored in `app/vendor/icons/`, registered as Shoelace's
default icon library). `setBasePath('/vendor/shoelace')` in index.html is required — the
autoloader's auto-detected relative path is an invalid dynamic-import specifier and fails
silently.

Themes: light / dark / system, cycled from the sidebar toggle, persisted in
`settings.theme`, applied pre-paint by an inline script in `<head>`. Dark mode = CSS vars on
`:root[data-theme="dark"]` + Shoelace's `sl-theme-dark` class.

Menu bar mode (macOS): tray icon with live countdown title + quick controls, built in
`src-tauri/src/main.rs` (tauri features `tray-icon`, `image-png`; `withGlobalTauri` in config).
JS↔Rust wiring lives in `app/js/timer.js`: `syncTray()` invokes the `update_tray` command each
tick; tray menu clicks arrive as `tray-cmd` events. Window close is intercepted → hide (app keeps
running in the tray); quit only from the tray menu. The countdown is wall-clock-deadline based —
do NOT change it back to decrement-per-tick; hidden windows throttle timers and would drift.

## Run (browser dev)

```bash
python3 -m http.server 8710 --directory app
# open http://localhost:8710
```

## Build macOS app

```bash
npx @tauri-apps/cli build   # produces src-tauri/target/release/bundle/macos/Tempo.app
```

## Test

End-to-end via Playwright browser automation against the served app. No unit-test framework — the app is exercised through the real UI.

## Git conventions

- **Do NOT add "Co-Authored-By: Claude" or any AI co-author/generated-with remarks to commit messages or PR bodies.** Plain commit messages only.
- Commit messages: short imperative subject, optional body.

## Architecture

- `app/index.html` — single page, all four views (Today, Tasks, Calendar, Notes) + focus timer
- `app/css/` — styles
- `app/js/store.js` — localStorage persistence layer + pub/sub
- `app/js/` — one module per feature (tasks, calendar, notes, timer) + `app.js` bootstrap/router
- `src-tauri/` — Tauri v2 wrapper (native macOS window, no dev server needed)
- Data lives in localStorage under the `tempo.*` keys; see `docs/superpowers/specs/` for the data model.
