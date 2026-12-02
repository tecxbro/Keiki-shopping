import { attr, define, emit, escape, hold, icon, key, panel, wireChoice } from './base.js';
import { bubbleStyles } from '../message-bubble.js';

const bubbleCSS = bubbleStyles + `
  :host([direction=outgoing]) {text-align:end}
  :host([no-tail]) .message-bubble::after,:host([no-tail]) .message-bubble__tail {display:none}
  .message-bubble {font-size:var(--ios-bubble-size,16px);max-inline-size:100%;text-shadow:0 1px #fff7}
`;
define('ios-bubble',['direction','text','no-tail'],bubbleCSS,(host) => {
  const direction = attr(host,'direction') === 'outgoing' ? 'outgoing' : 'incoming';
  return '<span part="bubble" class="message-bubble" data-direction="' + direction + '"><span class="message-bubble__tail" aria-hidden="true"></span><slot>' + escape(attr(host,'text')) + '</slot></span>';
});

export const reactions = { love:['Love','♥'],like:['Like','👍'],dislike:['Dislike','👎'],laugh:['Laugh','HA<br>HA'],emphasis:['Emphasize','‼'],question:['Question','?'] };
const glyph = (name) => '<span aria-hidden="true" class="glyph '+ name +'">' + reactions[name][1] + '</span>';
const glyphCSS = `
  .glyph {font-size:20px;font-weight:900;line-height:1;display:block}
  .glyph.love {color:#d9377e;font-size:29px;background:linear-gradient(#ff9ccb,#d72e75 70%);background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 1px 0 #96275a)}
  .glyph.laugh {font-size:11px;line-height:.86;letter-spacing:-.075em;transform:rotate(-10deg);color:#215f96}
  .glyph.emphasis,.glyph.question {color:#376c9c}
`;
define('ios-tapback',['kind'],glyphCSS + `
  :host {width:max-content}
  .badge {position:relative;display:grid;place-items:center;width:34px;height:32px;border-radius:50%;margin:0 4px 8px}
  .badge::before,.badge::after {content:"";position:absolute;border-radius:50%;background:#d6e7f3;border:1px solid var(--line)}
  .badge::before {width:8px;height:8px;right:-1px;bottom:-4px}.badge::after {width:4px;height:4px;right:-4px;bottom:-7px}
  .glyph.love {font-size:24px}
`,(host) => {
  const kind = Object.hasOwn(reactions,attr(host,'kind')) ? attr(host,'kind') : 'love';
  return '<span class="badge chrome" role="img" aria-label="' + reactions[kind][0] + ' reaction">' + glyph(kind) + '</span>';
});

define('ios-tapback-bar',['selected'],glyphCSS + `
  .reactions {display:inline-flex;width:min(100%,244px);padding:4px;gap:2px;border-radius:24px;box-shadow:inset 0 1px white,0 3px 11px #193a593d}
  button {display:grid;place-items:center;width:37px;min-width:0;flex:1 1 37px;height:35px;border:0;background:transparent;border-radius:50%;padding:0}
  button:hover,button[aria-pressed=true] {background:#d3eaff;box-shadow:inset 0 1px #fff}
`,(host) => '<div class="reactions chrome" role="group" aria-label="Tapbacks">' + Object.entries(reactions).map(([kind,[label]]) =>
  '<button type="button" data-value="' + kind + '" aria-label="' + label + '" aria-pressed="' + (attr(host,'selected') === kind) + '">' + glyph(kind) + '</button>').join('') + '</div>',
(host,root) => {
  const buttons = [...root.querySelectorAll('button')];
  buttons.forEach((button) => button.onclick = () => {
    buttons.forEach((option) => option.setAttribute('aria-pressed',option === button));
    emit(host,'tapback',{ value:button.dataset.value });
  });
  root.querySelector('.reactions').onkeydown = (event) => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    const index = buttons.indexOf(root.activeElement);
    buttons[(index + buttons.length + (event.key === 'ArrowLeft' ? -1 : 1)) % buttons.length].focus();
    event.preventDefault();
  };
});

define('ios-reactable',['text','direction','label'],`
  .target {position:relative;display:inline-block;max-width:95%;touch-action:pan-y;user-select:none;-webkit-touch-callout:none;cursor:context-menu}
  .target[data-holding] {transform:scale(1.025);transition:transform .5s}
  :host([direction=outgoing]) .align {text-align:end}
  .badge {position:absolute;right:-10px;top:-19px;pointer-events:none}
  .stage {display:grid;gap:9px;min-height:92px;align-content:center}
  .stage > ios-tapback-bar {margin-top:0}
  ios-tapback-bar {text-align:center}
  @media(prefers-reduced-motion:reduce) {.target[data-holding] {transform:none;transition:none}}
`,(host) => '<div class="stage"><ios-tapback-bar hidden></ios-tapback-bar><div class="align"><div class="target" role="button" tabindex="0" aria-label="' + escape(attr(host,'label','React to message')) + '" aria-haspopup="true" aria-expanded="false"><slot><ios-bubble direction="' + escape(attr(host,'direction')) + '" text="' + escape(attr(host,'text')) + '"></ios-bubble></slot><ios-tapback class="badge" hidden></ios-tapback></div></div></div>',
(host,root) => {
  const target = root.querySelector('.target');
  const menu = root.querySelector('ios-tapback-bar');
  const badge = root.querySelector('.badge');
  let selection = '';
  function show(open) {
    menu.hidden = !open;
    target.setAttribute('aria-expanded',String(open));
    if (open) menu.shadowRoot.querySelector('button').focus({preventScroll:true});
  }
  host.openReactions = () => show(true);
  hold(target, host.openReactions);
  menu.addEventListener('tapback',(event) => {
    selection = selection === event.detail.value ? '' : event.detail.value;
    badge.hidden = !selection;
    badge.setAttribute('kind',selection);
    menu.setAttribute('selected',selection);
    show(false);
    target.focus({preventScroll:true});
    emit(host,'reaction-change',{ value:selection });
  });
  menu.addEventListener('focusout', (event) => { if (!menu.contains(event.relatedTarget)) queueMicrotask(() => {
    if (root.activeElement !== menu) show(false);
  }); });
  menu.addEventListener('keydown',(event) => {
    if (event.key === 'Escape') { show(false); target.focus(); }
  });
});

define('ios-message-actions',['options'],`
  .actions {display:grid;grid-template-columns:repeat(auto-fit,minmax(72px,1fr));gap:6px}
`,(host) => '<div class="actions" role="group" aria-label="Message actions">' + attr(host,'options','Reply,Copy,Edit,More').split(',').map((label) => key(label.trim(),'data-value="'+escape(label.trim().toLowerCase())+'"')).join('') + '</div>',(host,root) => wireChoice(host,root,'message-action'));

define('ios-typing',[],`
  .dots {display:inline-flex;gap:5px;align-items:center;padding:11px 14px;border-radius:19px}
  i {width:7px;height:7px;border-radius:50%;background:#8299ad;animation:bob 1.18s infinite alternate}
  i:nth-child(2) {animation-delay:120ms}i:nth-child(3) {animation-delay:240ms}
  @keyframes bob {0%,30%{transform:translateY(1px);opacity:.62}80%,100%{transform:translateY(-3px);opacity:1}}
  @media(prefers-reduced-motion:reduce) {i{animation:none}}
`,() => '<span class="dots chrome" role="status" aria-label="Typing"><i></i><i></i><i></i></span>');

define('ios-date',['label','datetime'],`
  time {display:block;text-align:center;color:#4c6681;font-size:12px;font-weight:700;text-shadow:0 1px #fff}
`,(host) => '<time datetime="' + escape(attr(host,'datetime')) + '"><slot>' + escape(attr(host,'label','Today 9:41 AM')) + '</slot></time>');

define('ios-receipt',['state','time'],`
  :host {text-align:end;color:#50697e;font-size:12px;font-weight:700}
  .failed {color:#9f263d;display:inline-flex;align-items:center;gap:6px}
  .key {min-height:28px;padding:3px 7px;font-size:12px}
`,(host) => {
  const state = attr(host,'state','delivered');
  if (state === 'failed') return '<span class="failed">Not Delivered ' + key('Retry','data-value="retry"') + '</span>';
  const label = state === 'read' ? 'Read ' + attr(host,'time') : state === 'sending' ? 'Sending…' : 'Delivered';
  return '<span role="status">' + escape(label.trim()) + '</span>';
},(host,root) => wireChoice(host,root,'delivery-action'));

define('ios-reply',['quote','text','direction'],`
  .quote {max-width:90%;display:inline-block;padding:5px 9px;border:1px solid #a6bbcd;border-radius:11px;color:#466078;background:#f7fbfe;font-size:12px}
  .stem {height:11px;width:14px;border-left:1px solid #a0b5c9;margin-left:14px}
  :host([direction=outgoing]) {text-align:end}
  :host([direction=outgoing]) .stem {margin-left:auto;margin-right:14px;border-left:0;border-right:1px solid #a0b5c9}
`,(host) => '<div class="quote">' + escape(attr(host,'quote')) + '</div><div class="stem" aria-hidden="true"></div><ios-bubble direction="'+escape(attr(host,'direction'))+'" text="'+escape(attr(host,'text'))+'"></ios-bubble>');

define('ios-edit',['text'],`
  textarea {min-height:63px}
  .row {justify-content:flex-end}
`,(host) => '<form class="stack"><label class="sr" for="edit">Edit message</label><textarea class="field" id="edit" rows="2">' + escape(attr(host,'text')) + '</textarea><div class="row">' + key('Cancel','data-cancel') + '<button class="key primary">Save</button></div></form>',(host,root) => {
  const input = root.querySelector('textarea');
  root.querySelector('[data-cancel]').onclick = () => { input.value = attr(host,'text'); emit(host,'edit-cancel'); };
  root.querySelector('form').onsubmit = (event) => {
    event.preventDefault();
    if (input.value.trim()) { host.setAttribute('text',input.value.trim()); emit(host,'edit-save',{ text:input.value.trim() }); }
  };
});

define('ios-system-message',['label'],`
  :host {text-align:center;color:#4c6880;font-size:12px}
  span {display:inline-block;padding:5px 11px;border-radius:12px;background:#e7eff6;border:1px solid #c3d3e2}
`,(host) => '<span><slot>'+escape(attr(host,'label'))+'</slot></span>');

define('ios-timestamps',['time'],`
  .rail {display:grid;grid-template-columns:1fr 0;align-items:center;overflow:hidden;gap:0;transition:grid-template-columns .18s,gap .18s;touch-action:pan-y;padding:3px 1px}
  .rail.open {grid-template-columns:1fr 53px;gap:9px}
  time {white-space:nowrap;overflow:hidden;font-size:11px;color:#516b82}
  .key {margin-top:8px}
  @media(prefers-reduced-motion:reduce) {.rail{transition:none}}
`,(host) => '<div class="rail"><slot></slot><time hidden>'+escape(attr(host,'time','9:41 AM'))+'</time></div>'+key('Show time','aria-expanded="false"'),(host,root) => {
  const rail = root.querySelector('.rail'), button = root.querySelector('button'), time = root.querySelector('time');
  function show(open) { rail.classList.toggle('open',open); time.hidden = !open; button.textContent = open ? 'Hide time' : 'Show time'; button.setAttribute('aria-expanded',open); }
  button.onclick = () => show(!rail.classList.contains('open'));
  let x;
  rail.onpointerdown = (event) => { x = event.clientX; rail.setPointerCapture(event.pointerId); };
  rail.onpointerup = (event) => { if (Math.abs(event.clientX-x)>26) show(event.clientX<x); };
});

define('ios-selection',[],`
  .group {display:grid;gap:6px}
  label {display:flex;gap:7px;align-items:center;cursor:pointer}
  input {accent-color:#367dba;width:17px;height:17px}
`,() => '<div class="group"><slot></slot><button class="key primary" type="button" disabled>Forward</button></div>',(host,root) => {
  const choices = () => [...host.querySelectorAll('input:checked')].map((field) => field.value);
  const button = root.querySelector('button');
  const check = () => { button.disabled = !choices().length; };
  root.querySelector('slot').onslotchange = check;
  root.querySelector('.group').onchange = check;
  button.onclick = () => emit(host,'forward-selection',{ values:choices() });
});

define('ios-effects',['text'],`
  .preview {min-height:63px;display:grid;align-items:center}
  label {font-size:12px}
  select {font:inherit;color:inherit;border:1px solid var(--line);background:var(--chrome);border-radius:7px;padding:5px}
`,(host) => panel('Message effects','<div class="pad stack"><div class="preview"><ios-bubble direction="outgoing" text="'+escape(attr(host,'text','See you there!'))+'"></ios-bubble></div><div class="row between"><label>Effect <select><option>Slam</option><option>Loud</option><option>Gentle</option><option>Invisible ink</option></select></label>'+key('Replay')+'</div></div>'),(host,root) => {
  const select = root.querySelector('select'), bubble = root.querySelector('ios-bubble');
  const animations = {
    Slam:[{transform:'scale(1.35)',opacity:.4},{transform:'scale(.96)'},{transform:'scale(1)',opacity:1}],
    Loud:[{transform:'scale(1.28) rotate(-4deg)'},{transform:'scale(1.1) rotate(3deg)'},{transform:'scale(1)'}],
    Gentle:[{transform:'scale(.86)',opacity:.55},{transform:'scale(1)',opacity:1}],
    'Invisible ink':[{filter:'blur(8px)',opacity:.4},{filter:'blur(0px)',opacity:1}]
  };
  root.querySelector('button').onclick = () => {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) bubble.animate(animations[select.value],{duration:570});
    emit(host,'message-effect',{ kind:select.value });
  };
});

define('ios-message-list',[],`
  .list {display:grid;gap:11px;min-height:64px;padding:12px;background:linear-gradient(110deg,#f2f7fc,#fff 55%,#eef5fb);border:1px solid #bacbda;border-radius:12px}
`,() => '<div class="list" role="region" aria-label="Messages"><slot></slot></div>');
