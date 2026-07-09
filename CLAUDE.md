# Tempo — personal productivity app

Single-page, dependency-free web app (vanilla HTML/CSS/JS + localStorage). No build step.

## Run

```bash
python3 -m http.server 8710 --directory .
# open http://localhost:8710
```

## Test

End-to-end via Playwright browser automation against the served app. No unit-test framework — the app is exercised through the real UI.

## Git conventions

- **Do NOT add "Co-Authored-By: Claude" or any AI co-author/generated-with remarks to commit messages or PR bodies.** Plain commit messages only.
- Commit messages: short imperative subject, optional body.

## Architecture

- `index.html` — single page, all four views (Today, Tasks, Calendar, Notes) + focus timer
- `css/` — styles
- `js/store.js` — localStorage persistence layer + pub/sub
- `js/` — one module per feature (tasks, calendar, notes, timer) + `app.js` bootstrap/router
- Data lives in localStorage under the `tempo.*` keys; see `docs/superpowers/specs/` for the data model.
