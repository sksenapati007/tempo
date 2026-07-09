// ui.js — small UI helpers (Shoelace toast notifications).

import { escapeHtml } from './store.js';

export function toast(message, variant = 'primary', icon = 'check') {
  const alert = document.createElement('sl-alert');
  alert.variant = variant;
  alert.closable = true;
  alert.duration = 2600;
  alert.innerHTML = `<sl-icon slot="icon" name="${icon}"></sl-icon>${escapeHtml(message)}`;
  document.body.append(alert);
  customElements.whenDefined('sl-alert').then(() => alert.toast());
}
