# Tempo — personal productivity app

Single-page, dependency-free web app (vanilla HTML/CSS/JS + localStorage), shipped as a native
macOS desktop app via Tauri v2. Web code lives in `app/`, Tauri shell in `src-tauri/`.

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
