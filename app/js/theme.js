// theme.js — light / dark / system theme switching, persisted in settings.
// "system" follows the OS preference live via prefers-color-scheme.

import * as store from './store.js';

const MODES = ['light', 'dark', 'system'];
const ICON = { light: 'sun', dark: 'moon', system: 'monitor' };
const LABEL = {
  light: 'Theme: light (click for dark)',
  dark: 'Theme: dark (click for system)',
  system: 'Theme: system (click for light)',
};

const media = window.matchMedia('(prefers-color-scheme: dark)');

function effective(mode) {
  return mode === 'system' ? (media.matches ? 'dark' : 'light') : mode;
}

export function apply(mode) {
  const resolved = effective(mode);
  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.themeMode = mode;
  document.documentElement.classList.toggle('sl-theme-dark', resolved === 'dark');
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.name = ICON[mode];
    btn.label = LABEL[mode];
  }
}

export function init() {
  apply(store.get().settings.theme || 'light');

  document.getElementById('theme-toggle').addEventListener('click', () => {
    const current = store.get().settings.theme || 'light';
    const next = MODES[(MODES.indexOf(current) + 1) % MODES.length];
    store.updateSettings({ theme: next });
    apply(next);
  });

  // In system mode, follow live OS theme changes.
  media.addEventListener('change', () => {
    if ((store.get().settings.theme || 'light') === 'system') apply('system');
  });
}
