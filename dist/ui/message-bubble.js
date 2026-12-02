export const bubbleStyles = `
  .message-bubble {
    --bubble-text: #152a3b;
    --bubble-top: var(--ios-bubble-top,#f6f6f6);
    --bubble-mid: var(--ios-bubble-mid,#d9dae0);
    --bubble-bottom: var(--ios-bubble-bottom,#e6e7ea);
    --bubble-edge: var(--message-bubble-border, #8296ad);
    --bubble-tail: var(--bubble-bottom);
    position: relative;
    display: inline-block;
    max-inline-size: min(90%, 26rem);
    min-inline-size: 2rem;
    isolation: isolate;
    box-sizing: border-box;
    padding: .55em .81em;
    border: 1px solid var(--bubble-edge);
    border-radius: 1em;
    color: var(--bubble-text);
    background: var(--message-bubble-fill, linear-gradient(180deg, var(--bubble-top), var(--bubble-mid) 47%, var(--bubble-bottom)));
    box-shadow: var(--message-bubble-shadow, inset 0 1px 0 rgb(255 255 255 / .95), inset 0 -1px 0 rgb(255 255 255 / .62), 0 2px 2px rgb(35 64 94 / .20));
    font: 400 var(--message-font-size, 1.0625rem)/1.27 Arial, Helvetica, sans-serif;
    text-align: start;
    overflow-wrap: anywhere;
    white-space: pre-wrap;
    vertical-align: top;
  }
  .message-bubble::before {
    content: "";
    position: absolute;
    z-index: -1;
    inset: 1px 2px auto;
    block-size: 42%;
    border-radius: inherit;
    background: linear-gradient(rgb(255 255 255 / .64), rgb(255 255 255 / .04));
    pointer-events: none;
    opacity: var(--message-bubble-sheen, 1);
  }
  .message-bubble::after {
    content: "";
    position: absolute;
    z-index: 0;
    inset-inline-start: -.60em;
    inset-block-end: -.22em;
    inline-size: 1.22em;
    block-size: 1em;
    background: var(--bubble-edge);
    clip-path: polygon(69% 0, 100% 0, 100% 60%, 79% 71%, 62% 81%, 44% 89%, 24% 93%, 8% 92%, 0 88%, 13% 80%, 26% 69%, 39% 55%, 50% 39%, 59% 20%);
    pointer-events: none;
  }
  .message-bubble__tail {
    position: absolute;
    z-index: 1;
    inset-inline-start: -.48em;
    inset-block-end: -.18em;
    inline-size: 1.10em;
    block-size: .98em;
    background: var(--bubble-tail);
    clip-path: polygon(69% 0, 100% 0, 100% 60%, 79% 71%, 62% 81%, 44% 89%, 24% 93%, 8% 92%, 0 88%, 13% 80%, 26% 69%, 39% 55%, 50% 39%, 59% 20%);
    pointer-events: none;
  }
  .message-bubble[data-direction="outgoing"] {
    --bubble-top: var(--ios-blue-top,#cde7fb);
    --bubble-mid: var(--ios-blue-mid,#94c6fb);
    --bubble-bottom: var(--ios-blue-bottom,#bfe5fc);
    --bubble-tail: var(--bubble-bottom);
    --bubble-edge: var(--message-bubble-border, #557eaa);
  }
  .message-bubble[data-direction="outgoing"]::after,
  .message-bubble[data-direction="outgoing"] .message-bubble__tail {
    inset-inline-start: auto;
    inset-inline-end: -.60em;
    transform: scaleX(-1);
  }
  .message-bubble[data-direction="outgoing"] .message-bubble__tail {
    inset-inline-end: -.48em;
  }
`;

const directionOf = (value) => value === 'outgoing' ? 'outgoing' : 'incoming';
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);

export function bubbleHtml(text, direction) {
  return `<span class="message-bubble" data-direction="${directionOf(direction)}"><span class="message-bubble__tail" aria-hidden="true"></span>${escapeHtml(text)}</span>`;
}

export function standaloneBubble(text, direction) {
  return `<style>${bubbleStyles}</style>\n${bubbleHtml(text, direction)}`;
}

class InstinctMessageBubble extends HTMLElement {
  static observedAttributes = ['direction', 'message'];

  constructor() {
    super();
    const root = this.attachShadow({mode: 'open'});
    const style = document.createElement('style');
    style.textContent = ':host { display: block; min-inline-size: 0; } :host([direction="outgoing"]) { text-align: end; }' + bubbleStyles;
    this.bubble = document.createElement('span');
    this.bubble.className = 'message-bubble';
    const tail = document.createElement('span');
    tail.className = 'message-bubble__tail';
    tail.setAttribute('aria-hidden', 'true');
    this.content = document.createTextNode('');
    this.bubble.append(tail, this.content);
    root.append(style, this.bubble);
  }

  connectedCallback() { this.update(); }
  attributeChangedCallback() { this.update(); }

  update() {
    this.bubble.dataset.direction = directionOf(this.getAttribute('direction'));
    this.content.nodeValue = this.getAttribute('message') ?? '';
  }
}

if (!customElements.get('instinct-message-bubble')) {
  customElements.define('instinct-message-bubble', InstinctMessageBubble);
}
