import { attr, define, emit, escape, icon, key, panel, parse, url, wireChoice } from './base.js';

const roundedIcon = (label, symbol, action) => '<button type="button" class="key round" aria-label="'+label+'" '+action+'>'+icon(symbol)+'</button>';
const avatar = (name, source) => '<ios-avatar name="'+escape(name)+'" src="'+escape(source)+'"></ios-avatar>';

define('ios-avatar',['name','src','size'],`
  :host {display:inline-block;vertical-align:middle;width:var(--ios-avatar-size,var(--size,44px));height:var(--ios-avatar-size,var(--size,44px));flex:none}
  .avatar {display:grid;place-items:center;width:100%;height:100%;overflow:hidden;border-radius:50%;background:var(--blue);border:1px solid #92aec4;color:#264863;font-size:14px;font-weight:800;box-shadow:inset 0 1px #fff,0 1px 2px #3332}
  img {width:100%;height:100%;object-fit:cover}
`,(host) => {
  const name = attr(host,'name','Contact');
  const initials = name.trim().split(/\s+/).filter(Boolean).slice(0,2).map((word) => [...word][0]).join('').toUpperCase();
  const source = url(attr(host,'src'));
  return '<div class="avatar" role="img" aria-label="'+escape(name)+'">'+(source ? '<img src="'+source+'" alt="">' : escape(initials))+'</div>';
},(host,root) => {
  host.style.setProperty('--size',Math.min(150,Math.max(18,Number(attr(host,'size'))||44))+'px');
  const image = root.querySelector('img');
  if (image) image.onerror = () => { image.replaceWith(document.createTextNode([...attr(host,'name','?')][0] || '?')); };
});

define('ios-group-avatar',[],`
  :host {display:inline-block;vertical-align:middle}
  .group {display:grid;grid-template-columns:repeat(2,26px);align-items:center}
  ::slotted(*) {--ios-avatar-size:32px}
  ::slotted(*:last-child) {transform:translateY(5px)}
`,() => '<span class="group"><slot></slot></span>');

define('ios-composer',['placeholder','value'],`
  form {padding:7px;border-radius:13px}
  .field {padding:7px 10px;border-radius:17px;flex:1}
  .key.round {display:grid;place-items:center;flex:none;width:32px;height:32px}
`,(host) => '<form class="row chrome">'+roundedIcon('Open message apps','plus','data-apps')+'<label class="sr" for="draft">Message</label><input class="field" id="draft" type="text" placeholder="'+escape(attr(host,'placeholder','iMessage'))+'" value="'+escape(attr(host,'value'))+'"><button class="key round primary" type="submit" aria-label="Send message" disabled>'+icon('send')+'</button></form>',(host,root) => {
  const field = root.querySelector('input'), send = root.querySelector('[type=submit]');
  const update = () => { send.disabled = !field.value.trim(); };
  update();
  field.oninput = () => { update(); emit(host,'draft-change',{ text:field.value }); };
  root.querySelector('[data-apps]').onclick = () => emit(host,'open-apps');
  root.querySelector('form').onsubmit = (event) => {
    event.preventDefault();
    const text = field.value.trim();
    if (!text) return;
    field.value = ''; update();
    emit(host,'send-message',{ text }); field.focus();
  };
});

const apps = {photos:['Photos','📷'], camera:['Camera','📸'], audio:['Audio','🎙️'], stickers:['Stickers','✨'], link:['Link','🔗']};
define('ios-apps',['items'],`
  .apps {display:grid;gap:3px;padding:6px}
  button {border:0;background:transparent;border-radius:8px;text-align:start;padding:5px 7px;font-weight:700}
  button:hover {background:#e1eef9}
  .app-icon {width:31px;height:29px;display:grid;place-items:center;border-radius:8px;background:var(--blue);border:1px solid #9ab6ce;box-shadow:inset 0 1px #fff}
`,(host) => '<div class="apps panel" aria-label="Message apps">'+attr(host,'items','camera,photos,audio,stickers,link').split(',').map((id) => id.trim()).filter((id) => Object.hasOwn(apps,id)).map((id) => '<button class="row" type="button" data-value="'+id+'"><span class="app-icon" aria-hidden="true">'+apps[id][1]+'</span>'+apps[id][0]+'</button>').join('')+'</div>',(host,root) => wireChoice(host,root,'app-select'));

define('ios-status',['time','carrier','battery'],`
  .strip {display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:6px;padding:5px 8px;border-radius:7px;font-size:11px;font-weight:800}
  .signal {display:inline-flex;align-items:flex-end;gap:2px;height:11px;margin-right:4px}
  .signal i {display:block;width:3px;border-radius:1px;background:#405d78}
  .signal i:nth-child(1){height:3px}.signal i:nth-child(2){height:5px}.signal i:nth-child(3){height:8px}.signal i:nth-child(4){height:10px}
  .battery {justify-self:end;width:21px;height:10px;border:1px solid #516e88;border-radius:2px;padding:1px;position:relative}
  .battery::after {content:"";position:absolute;right:-3px;top:2px;width:2px;height:4px;background:#516e88}
  .battery i {display:block;height:100%;background:linear-gradient(#a4d895,#559a5a);border-radius:1px}
`,(host) => {
  const level = Math.min(100,Math.max(0,Number(attr(host,'battery','86'))||0));
  return '<div class="strip chrome"><span><span class="signal" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'+escape(attr(host,'carrier','Wi-Fi'))+'</span><time>'+escape(attr(host,'time','9:41 AM'))+'</time><span class="battery" role="img" aria-label="Battery '+level+'%"><i style="width:'+level+'%"></i></span></div>';
});

define('ios-nav',['name','src'],`
  .nav {display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:4px;padding:7px;border-radius:10px}
  .contact {display:grid;justify-items:center;gap:2px;font-size:12px;font-weight:750;text-shadow:0 1px #fff}
  .nav > button {justify-self:start;font-size:12px;padding:5px 7px}
  .video {justify-self:end;display:grid;place-items:center}
`,(host) => '<div class="nav chrome">'+key('Messages','data-value="back"')+'<div class="contact">'+avatar(attr(host,'name','Contact'),attr(host,'src'))+'<span>'+escape(attr(host,'name','Contact'))+'</span></div><div class="video">'+roundedIcon('Video call','video','data-value="video"')+'</div></div>',(host,root) => wireChoice(host,root,'nav-action'));

define('ios-inbox-row',['name','src','preview','time','unread'],`
  button {width:100%;display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center;border:0;border-bottom:1px solid #cfdfec;background:linear-gradient(#fff,#f2f7fc);text-align:left;padding:9px;color:inherit}
  button:hover,button:focus-visible {background:#e1f0fc}
  button:focus-visible {outline-offset:-3px}
  .label {min-width:0}.name,.preview {display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  time {align-self:start;font-size:11px;color:#567089}
  i {display:inline-block;width:7px;height:7px;border-radius:50%;background:#3281c4;box-shadow:0 1px #a6cdf2 inset;margin-right:5px}
`,(host) => '<button type="button">'+avatar(attr(host,'name'),attr(host,'src'))+'<span class="label"><strong class="name">'+(host.hasAttribute('unread')?'<i aria-label="Unread"></i>':'')+escape(attr(host,'name'))+'</strong><span class="muted preview">'+escape(attr(host,'preview'))+'</span></span><time>'+escape(attr(host,'time'))+'</time></button>',(host,root) => { root.querySelector('button').onclick = () => emit(host,'inbox-select',{ name:attr(host,'name') }); });

define('ios-inbox',['heading'],`
  ::slotted(ios-inbox-row:last-child) {margin-bottom:-1px}
`,(host) => panel(attr(host,'heading','Messages'),'<slot></slot>',key('Compose','data-value="compose"')),(host,root) => wireChoice(host,root,'inbox-action'));

define('ios-search',['placeholder','items'],`
  .field {flex:1}
  .results {display:grid;gap:3px;padding:0;list-style:none;margin:7px 0 0}
  .results button {display:block;text-align:left;width:100%;border:0;border-bottom:1px solid #cbd9e5;background:#fafdff;padding:7px 9px}
`,(host) => '<div class="row">'+icon('search')+'<label class="sr" for="query">Search conversations</label><input id="query" class="field" type="search" placeholder="'+escape(attr(host,'placeholder','Search'))+'"></div><ul class="results"></ul><p class="muted" hidden>No conversations found.</p>',(host,root) => {
  const input = root.querySelector('input'), results = root.querySelector('ul'), empty = root.querySelector('p');
  function match() {
    const text = input.value.trim().toLowerCase();
    const items = parse(host,'items').filter((name) => typeof name === 'string' && name.toLowerCase().includes(text));
    empty.hidden = !!items.length;
    results.innerHTML = items.map((name) => '<li><button type="button" data-value="'+escape(name)+'">'+escape(name)+'</button></li>').join('');
    wireChoice(host,root,'search-select');
    emit(host,'search-change',{ query:input.value, results:items });
  }
  input.oninput = match; match();
});

define('ios-new-message',['recipient'],`
  label {display:grid;gap:3px;font-size:12px;font-weight:700}
`,(host) => panel('New Message','<form class="stack pad"><label>To<input class="field" name="recipient" value="'+escape(attr(host,'recipient'))+'" required></label><label>Message<textarea class="field" name="text" required></textarea></label><div class="row between">'+key('Cancel','data-cancel')+'<button class="key primary" type="submit">Send</button></div></form>'),(host,root) => {
  const form = root.querySelector('form');
  root.querySelector('[data-cancel]').onclick = () => { form.reset(); emit(host,'compose-cancel'); };
  form.onsubmit = (event) => {
    event.preventDefault();
    const fields = new FormData(form), text = fields.get('text').trim(), recipient = fields.get('recipient').trim();
    if (!text || !recipient) return;
    form.reset(); emit(host,'compose-send',{ text,recipient });
  };
});

define('ios-contact',['name','src','subtitle'],`
  .center {display:grid;justify-items:center;gap:5px}
  .info {font-weight:800;font-size:16px}
  .actions {justify-content:center}
  .actions button {flex:1}
`,(host) => panel('Contact','<div class="pad stack"><div class="center">'+avatar(attr(host,'name'),attr(host,'src'))+'<strong class="info">'+escape(attr(host,'name'))+'</strong><span class="muted">'+escape(attr(host,'subtitle','iMessage'))+'</span></div><div class="row actions">'+key('Message','data-value="message"')+key('Call','data-value="call"')+key('Video','data-value="video"')+'</div></div>'),(host,root) => wireChoice(host,root,'contact-action'));

define('ios-group-details',['name','members'],`
  .member {padding:4px 0}
`,(host) => panel(attr(host,'name','Group Details'),'<div class="pad stack">'+parse(host,'members').filter((item) => typeof item === 'string').map((name) => '<div class="member row">'+avatar(name)+'<span>'+escape(name)+'</span></div>').join('')+'<label><input type="checkbox"> Hide alerts</label></div>'),(host,root) => {
  root.querySelector('input').onchange = (event) => emit(host,'group-alerts',{ muted:event.target.checked });
});

define('ios-notice',['title','text','options'],`
  .notice {border:1px solid #c3d2e1;background:#eff5fa;border-radius:12px;padding:10px;text-align:center;display:grid;gap:7px}
  .row {justify-content:center}
`,(host) => '<div class="notice"><strong>'+escape(attr(host,'title','Unknown Sender'))+'</strong><p class="muted">'+escape(attr(host,'text','This sender is outside your contacts.'))+'</p><div class="row">'+attr(host,'options','Keep,Report').split(',').map((label) => key(label.trim(),'data-value="'+escape(label.trim().toLowerCase())+'"')).join('')+'</div></div>',(host,root) => wireChoice(host,root,'notice-action'));

define('ios-notification',['name','src','text'],`
  .banner {display:flex;text-align:start;gap:8px;align-items:center;width:100%;border-radius:15px;padding:8px}
  .label {min-width:0;overflow-wrap:anywhere}
`,(host) => '<button type="button" class="banner chrome">'+avatar(attr(host,'name'),attr(host,'src'))+'<span class="label"><strong>'+escape(attr(host,'name'))+'</strong><br><span class="muted">'+escape(attr(host,'text'))+'</span></span></button>',(host,root) => {
  root.querySelector('button').onclick = () => emit(host,'notification-open',{ name:attr(host,'name') });
});

define('ios-messages',['name','src','time'],`
  .shell {border:1px solid #8299b0;border-radius:18px;background:linear-gradient(115deg,#f7fcff,#dce9f3);padding:5px;display:grid;gap:4px;box-shadow:0 5px 13px #203f552b}
  .thread {display:grid;gap:8px;padding:12px 10px;max-height:340px;overflow:auto;border-radius:10px;background:linear-gradient(135deg,#f0f7fd,#fff 58%,#eff6fb)}
  ::slotted(ios-inbox) {padding:3px}
  ::slotted([data-contact]) {display:grid;gap:8px}
  ::slotted([data-contact][hidden]) {display:none}
`,(host) => '<div class="shell"><ios-status time="'+escape(attr(host,'time','9:41 AM'))+'"></ios-status><slot name="inbox" hidden></slot><ios-nav name="'+escape(attr(host,'name'))+'" src="'+escape(attr(host,'src'))+'"></ios-nav><div class="thread" aria-label="Conversation"><slot></slot><div class="stack sent" aria-live="polite"></div></div><ios-composer></ios-composer><ios-apps hidden></ios-apps></div>',(host,root) => {
  const composer = root.querySelector('ios-composer'), thread = root.querySelector('.thread');
  const drawer = root.querySelector('ios-apps'), nav = root.querySelector('ios-nav'), inbox = root.querySelector('[name=inbox]');
  const sent = root.querySelector('.sent'), threads = thread.querySelector('slot');
  const outgoing = new Map(), drafts = new Map();
  let active = attr(host,'name');

  const updateThread = () => {
    threads.assignedElements().forEach((view) => {
      if (view.dataset.contact !== undefined) view.hidden = view.dataset.contact !== active;
    });
    sent.replaceChildren(...(outgoing.get(active) ?? []));
  };
  threads.onslotchange = updateThread;
  updateThread();
  composer.addEventListener('send-message',(event) => {
    const bubble = document.createElement('ios-bubble');
    bubble.setAttribute('direction','outgoing'); bubble.setAttribute('text',event.detail.text);
    const messages = outgoing.get(active) ?? [];
    messages.push(bubble); outgoing.set(active,messages);
    drafts.delete(active);
    sent.append(bubble); thread.scrollTop = thread.scrollHeight;
  });
  composer.addEventListener('draft-change',(event) => { drafts.set(active,event.detail.text); });
  composer.addEventListener('open-apps',() => { drawer.hidden = !drawer.hidden; });
  drawer.addEventListener('app-select',() => { drawer.hidden = true; });
  nav.addEventListener('nav-action',(event) => {
    if (event.detail.value === 'back' && inbox.assignedElements().length) {
      inbox.hidden = false; nav.hidden = thread.hidden = composer.hidden = drawer.hidden = true;
    }
  });
  host.inboxController = new AbortController();
  host.addEventListener('inbox-select',(event) => {
    const source = event.target;
    if (!inbox.assignedElements().some((item) => item.contains(source))) return;
    active = event.detail.name;
    inbox.hidden = true; nav.hidden = thread.hidden = composer.hidden = false;
    nav.setAttribute('name',active);
    nav.setAttribute('src',source.getAttribute('src') || '');
    composer.setAttribute('value',drafts.get(active) ?? '');
    updateThread();
    thread.scrollTop = 0;
  }, { signal:host.inboxController.signal });
},(host) => host.inboxController?.abort());
