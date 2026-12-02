const theme = `
  :host { display:block; min-width:0; color:var(--ios-ink,#203750);
    font:14px/1.35 system-ui,sans-serif; color-scheme:light;
    --line:var(--ios-line,#9aafc4);
    --chrome:var(--ios-chrome,linear-gradient(#fcfeff,#eaf3fa 49%,#d3e2ee 50%,#e6eff6));
    --blue:var(--ios-blue,linear-gradient(#eef9ff,#add4f4 49%,#90bde8 50%,#c1e2f8)); }
  *,::before,::after {box-sizing:border-box}
  [hidden] {display:none!important}
  button,input,textarea {font:inherit;color:inherit}
  button {cursor:pointer}
  button:disabled {cursor:default;opacity:.55}
  :focus-visible {outline:2px solid #1767aa;outline-offset:3px}
  h3,p {margin:0}
  .sr {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
  .chrome,.key {border:1px solid var(--line);background:var(--chrome);box-shadow:inset 0 1px white,0 1px 2px #18365621}
  .key {padding:5px 11px;border-radius:8px;min-height:32px;font-weight:700;text-shadow:0 1px #fff}
  .key:hover {filter:brightness(1.025)}
  .key:active {box-shadow:inset 0 2px 4px #365f8440}
  .key.primary,.key[aria-pressed=true] {background:var(--blue);border-color:#6b9ac4}
  .key.round {padding:0;width:35px;border-radius:50%;font-size:18px}
  .key.danger {color:#8e2332}
  .panel {border:1px solid var(--line);border-radius:13px;background:#f9fcff;overflow:hidden;box-shadow:0 2px 5px #34536c1c}
  .bar {display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;background:var(--chrome);border-bottom:1px solid var(--line)}
  .bar h3 {font-size:14px}
  .pad {padding:11px}
  .muted {font-size:12px;color:#50697e}
  .row {display:flex;align-items:center;gap:8px}
  .between {justify-content:space-between}
  .wrap {flex-wrap:wrap}
  .field {width:100%;min-width:0;border:1px solid var(--line);border-radius:9px;padding:7px 9px;background:#fff;box-shadow:inset 0 1px 3px #365f842c}
  textarea.field {resize:vertical}
  .stack {display:grid;gap:8px}
  .center {text-align:center}
  .photo {display:block;max-width:100%;object-fit:contain}
  .tile-photo {width:100%;height:100%;object-fit:contain;display:block;pointer-events:none}
  dialog {width:min(430px,calc(100% - 24px));max-height:90dvh;border:1px solid var(--line);border-radius:17px;padding:0;background:#f4f9fd;color:inherit;box-shadow:0 16px 54px #19375281}
  dialog::backdrop {background:#1f3c5775}
`;

export function define(tag, attributes, style, render, connect, disconnect) {
  class Component extends HTMLElement {
    static observedAttributes = attributes;
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
    }
    connectedCallback() { this.update(); }
    attributeChangedCallback() { if (this.isConnected) this.update(); }
    disconnectedCallback() { disconnect?.(this); }
    update() {
      disconnect?.(this);
      this.shadowRoot.innerHTML = '<style>' + theme + style + '</style>' + render(this);
      connect?.(this, this.shadowRoot);
    }
  }
  customElements.define(tag, Component);
}

export const escape = (value = '') => String(value).replace(/[&<>"']/g, (character) => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[character]);

export const attr = (host, name, fallback = '') => host.getAttribute(name) ?? fallback;
export const emit = (host, name, detail = {}) => host.dispatchEvent(new CustomEvent(name, { detail, bubbles:true, composed:true }));

export function parse(host, name) {
  try { const result = JSON.parse(attr(host,name,'[]')); return Array.isArray(result) ? result : []; }
  catch { return []; }
}

export function url(value = '', webOnly = false) {
  if (!value) return '';
  try {
    const result = webOnly ? new URL(value) : new URL(value, document.baseURI);
    if (['http:','https:'].includes(result.protocol) || (!webOnly && result.protocol === 'blob:')) return escape(value);
  } catch { return ''; }
  return '';
}

export function key(label, options = '') {
  return '<button class="key" type="button" ' + options + '>' + escape(label) + '</button>';
}

export function panel(title, body, controls = '') {
  return '<section class="panel"><header class="bar"><h3>' + escape(title) + '</h3>' + controls + '</header>' + body + '</section>';
}

export function icon(name) {
  const paths = {
    plus:'M12 5v14M5 12h14', send:'M12 19V5m-6 6 6-6 6 6', back:'m15 5-7 7 7 7', next:'m9 5 7 7-7 7',
    camera:'M4 7h4l2-2h4l2 2h4v12H4z M15 13a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    play:'m9 6 10 6-10 6z', pause:'M9 6v12m6-12v12', mic:'M9 6a3 3 0 0 1 6 0v6a3 3 0 1 1-6 0zm-3 6a6 6 0 1 0 12 0m-6 6v3',
    check:'m5 12 4 4 10-10', cross:'m6 6 12 12M18 6 6 18', search:'M16 11a5 5 0 1 1-10 0 5 5 0 0 1 10 0zm-1 4 5 5',
    video:'M3 6h13v12H3zm13 4 5-3v10l-5-3', face:'M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m13-5v3a2 2 0 0 1-2 2h-3M8 9v1m8-1v1m-4-1v5m-3 2q3 2 6 0'
  };
  return '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + (paths[name] || '') + '"/></svg>';
}

export function formatTime(value) {
  const seconds = Math.max(0, Math.floor(value || 0));
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2,'0');
}

// Long-press delay and movement cancellation adapted from Swerdlow's use-long-press (MIT).
export function hold(node, reveal, keyboard = true) {
  let timer, startX, startY, consumed;
  const cancel = () => { clearTimeout(timer); timer = undefined; node.removeAttribute('data-holding'); };
  node.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    cancel();
    consumed = false;
    startX = event.clientX; startY = event.clientY;
    node.setAttribute('data-holding','');
    timer = setTimeout(() => {
      cancel();
      if (!node.isConnected) return;
      consumed = true;
      reveal();
    },500);
  });
  node.addEventListener('pointermove',(event) => {
    if (timer && Math.hypot(event.clientX - startX,event.clientY - startY) > 8) cancel();
  });
  for (const name of ['pointerup','pointercancel','pointerleave']) node.addEventListener(name,cancel);
  node.addEventListener('contextmenu',(event) => {
    event.preventDefault(); cancel();
    if (!consumed) reveal();
  });
  node.addEventListener('keydown',(event) => {
    if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10') || (keyboard && ['Enter',' '].includes(event.key))) {
      event.preventDefault();
      if (!event.repeat) reveal();
    }
  });
  node.addEventListener('click',(event) => {
    if (!consumed || event.detail === 0) return;
    event.preventDefault(); event.stopImmediatePropagation(); consumed = false;
  },true);
}

export function wireChoice(host, root, event, selector = '[data-value]') {
  root.querySelectorAll(selector).forEach((node) => node.addEventListener('click', () => emit(host,event,{ value:node.dataset.value })));
}
