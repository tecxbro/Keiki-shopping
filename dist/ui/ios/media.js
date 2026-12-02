import { attr, define, emit, escape, formatTime, icon, key, panel, parse, url, wireChoice } from './base.js';

function photo(source, alt, className = 'tile-photo') {
  const src = url(source);
  return src ? '<img class="'+className+'" draggable="false" src="'+src+'" alt="'+escape(alt)+'">' : '';
}
const photoList = (host) => parse(host,'photos').filter((item) => item && typeof item.source === 'string' && url(item.source));

define('ios-photo',['src','alt'],`
  .photo-key {width:100%;padding:9px;background:radial-gradient(at 50% 0%,#fff,#edf3f8);border:1px solid var(--line);border-radius:13px;box-shadow:0 2px 4px #31526b27}
  img {height:104px;width:100%;object-fit:contain}
`,(host) => '<button class="photo-key" type="button" aria-label="Open photo">'+photo(attr(host,'src'),attr(host,'alt'),'photo')+'</button>',(host,root) => {
  root.querySelector('button').onclick = () => emit(host,'open-photo',{ index:0, photos:[{source:attr(host,'src'),alt:attr(host,'alt')}] });
});

define('ios-photo-stack',['photos','index','show-controls'],`
  :host {width:min(100%,var(--ios-photo-stack-width,216px))}
  .deck {position:relative;isolation:isolate;padding:5px 24px 8px 0}
  .front,.layer {aspect-ratio:3 / 4;overflow:hidden;border-radius:18px;border:1px solid #839eb6;background:var(--ios-photo-stack-matte,#ecf3fa);box-shadow:0 3px 13px #15395525}
  .layers {position:absolute;inset:5px 24px 8px 0;z-index:-1;pointer-events:none}
  .layer {position:absolute;inset:0;transform-origin:50% 80%;transform:translateX(var(--offset)) rotate(var(--angle))}
  .front img {animation:show-photo .24s ease-out}
  @keyframes show-photo {from {opacity:.55;transform:scale(1.016)}}
  @media (prefers-reduced-motion:reduce) {.front img {animation:none}}
  .front {width:100%;display:block;padding:0;touch-action:pan-y;color:inherit;-webkit-touch-callout:none;user-select:none}
  .front .tile-photo,.layer .tile-photo {object-fit:cover}
  .front .tile-photo.contain,.layer .tile-photo.contain {object-fit:contain;padding:7%;background:var(--ios-photo-stack-matte,radial-gradient(at 47% 30%,#fff,#edf4fa 68%,#cfdfed));mix-blend-mode:multiply}
  .row {margin-top:4px;gap:5px}
  .row button {min-height:40px;font-size:14px;padding:5px 11px}
  .count {font-size:14px;font-weight:750;color:#325978}
`,(host) => {
  const controls = host.hasAttribute('show-controls');
  const count = '<span class="count'+(controls?'':' sr')+'" aria-live="polite"></span>';
  return '<div class="deck" aria-label="Photo stack"><div class="layers" aria-hidden="true"></div><button class="front" type="button"></button></div>' +
    (controls ? '<div class="row between">'+key('Previous','data-step="-1"')+count+key('Next','data-step="1"')+'</div>' : count);
},(host,root) => {
  const items = photoList(host);
  const front = root.querySelector('.front'), layers = root.querySelector('.layers'), count = root.querySelector('.count');
  let index = Math.min(items.length-1,Math.max(0,Math.trunc(Number(attr(host,'index')) || 0)));
  let origin, swiped = false;
  function markup(item, alt) {
    return photo(item.source,alt,item.fit === 'contain' ? 'tile-photo contain' : 'tile-photo');
  }
  function update() {
    const item = items[index];
    front.disabled = !item;
    front.innerHTML = item ? markup(item,item.alt ?? '') : 'No photos';
    front.setAttribute('aria-label',item ? 'Open photo: ' + (item.alt || index + 1) : 'No photos');
    count.textContent = item ? (index + 1) + ' of ' + items.length : '0 photos';
    const slots = Math.min(3,items.length-1);
    let backing = '';
    for (let depth = slots; depth >= 1; depth--) {
      const next = items[(index + depth) % items.length];
      backing += '<div class="layer" style="--offset:'+(7*depth)+'px;--angle:'+(2.5*depth)+'deg">'+markup(next,'')+'</div>';
    }
    layers.innerHTML = backing;
  }
  function step(offset) {
    if (items.length < 2) return;
    index = (index + offset + items.length) % items.length;
    update();
    emit(host,'photo-change',{ index, photo:items[index] });
  }
  root.querySelectorAll('[data-step]').forEach((button) => {
    button.disabled = items.length < 2;
    button.onclick = () => step(Number(button.dataset.step));
  });
  front.onpointerdown = (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    origin = [event.clientX,event.clientY]; swiped = false; front.setPointerCapture(event.pointerId);
  };
  front.onpointercancel = () => { origin = undefined; };
  front.onpointerup = (event) => {
    if (!origin) return;
    const x = event.clientX-origin[0], y = event.clientY-origin[1];
    origin = undefined;
    if (Math.abs(x)>Math.max(26,Math.abs(y))) { swiped = true; step(x < 0 ? 1 : -1); }
  };
  front.onkeydown = (event) => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault(); step(event.key === 'ArrowLeft' ? -1 : 1);
  };
  front.onclick = (event) => {
    if (!swiped || event.detail === 0) emit(host,'open-photo',{ index, photos:items });
    swiped = false;
  };
  update();
});

define('ios-photo-viewer',['photos','index','label','triggerless'],`
  .picture {height:min(49dvh,305px);padding:16px;display:grid;place-items:center}
  .image {width:100%;height:100%;object-fit:contain;min-height:0}
  .thumbs {display:grid;grid-template-columns:repeat(auto-fit,minmax(68px,1fr));gap:8px;padding:12px}
  .thumbs button {height:67px;background:white;border:1px solid var(--line);border-radius:8px;padding:6px}
`,(host) => key(attr(host,'label','Open photo viewer'),host.hasAttribute('triggerless') ? 'data-open hidden' : 'data-open')+'<dialog aria-labelledby="photo-title"><div class="bar"><h3 id="photo-title">Photos</h3><form method="dialog"><button class="key">Done</button></form></div><div class="content"></div></dialog>',(host,root) => {
  const dialog = root.querySelector('dialog'), content = root.querySelector('.content'), title = root.querySelector('h3');
  const launch = root.querySelector('[data-open]');
  let items = photoList(host), index = 0;
  function showPhoto(focus) {
    const item = items[index];
    title.textContent = item.alt || 'Photo';
    content.innerHTML = '<div class="picture">'+photo(item.source,item.alt ?? '', 'image')+'</div><div class="row between pad">'+key('Previous','data-step="-1"')+key('All photos','data-grid')+key('Next','data-step="1"')+'</div>';
    content.querySelectorAll('[data-step]').forEach((button) => {
      button.disabled = items.length < 2;
      button.onclick = () => { index = (index + Number(button.dataset.step) + items.length) % items.length; showPhoto(button.dataset.step); };
    });
    content.querySelector('[data-grid]').onclick = showGrid;
    if (focus) content.querySelector('[data-step="'+focus+'"]').focus();
  }
  function showGrid() {
    title.textContent = 'Photos';
    content.innerHTML = '<div class="thumbs">'+items.map((item,i) => '<button type="button" aria-label="'+escape(item.alt ?? 'Photo '+(i+1))+'" data-index="'+i+'">'+photo(item.source,'')+'</button>').join('')+'</div>';
    const buttons = content.querySelectorAll('[data-index]');
    buttons.forEach((button) => button.onclick = () => { index = Number(button.dataset.index); showPhoto(); content.querySelector('[data-grid]').focus(); });
    buttons[index].focus();
  }
  host.open = (nextItems = photoList(host), nextIndex = Number(attr(host,'index'))) => {
    items = nextItems.filter((item) => item && url(item.source));
    if (!items.length) return;
    index = Math.min(items.length-1,Math.max(0,Math.trunc(nextIndex)||0));
    showPhoto();
    if (!dialog.open) dialog.showModal();
  };
  launch.disabled = !items.length;
  launch.onclick = () => host.open();
});

define('ios-link-preview',['href','title','image','alt'],`
  a {display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:12px;text-decoration:none;color:inherit}
  img.tile-photo {width:58px;height:45px;flex:none;background:#f6faff;border-radius:7px}
  a > span {min-width:0}
  strong,small {display:block;overflow-wrap:anywhere}
  a:hover strong {text-decoration:underline}
`,(host) => {
  const href = attr(host,'href');
  const safe = url(href,true);
  if (!safe) return '<span class="muted">Link unavailable</span>';
  return '<a class="chrome" href="'+safe+'" target="_blank" rel="noopener noreferrer">'+photo(attr(host,'image'),attr(host,'alt'))+'<span><strong>'+escape(attr(host,'title',href))+'</strong><small class="muted">'+escape(new URL(href).hostname)+'</small></span></a>';
});

define('ios-attachment',['name','provider','href'],`
  .file {padding:9px;border-radius:11px;gap:9px}
  .mark {display:grid;place-items:center;width:35px;height:42px;border-radius:5px;background:linear-gradient(#fff,#e6edf4);border:1px solid var(--line);font-size:11px;font-weight:800;flex:none}
  mark {background:none;color:inherit}
  .name {flex:1;min-width:0;overflow-wrap:anywhere}
  a {color:inherit;font-size:12px}
`,(host) => {
  const name = attr(host,'name','Attachment');
  const extension = (name.includes('.') ? name.split('.').at(-1) : 'FILE').slice(0,5).toUpperCase();
  const source = url(attr(host,'href'));
  return '<div class="row chrome file"><span class="mark" aria-hidden="true">'+escape(extension)+'</span><div class="name"><strong>'+escape(name)+'</strong><p class="muted">'+escape(attr(host,'provider','Attachment'))+'</p></div>'+(source ? '<a class="key" href="'+source+'" download>Save</a>' : '')+'</div>';
});

define('ios-voice-note',['src','label'],`
  .note {border-radius:19px;padding:9px;gap:9px}
  button svg {display:block;margin:auto}
  .wave {flex:1;position:relative;display:grid;min-width:0}
  .bars {height:27px;display:flex;align-items:center;gap:2px}
  i {flex:1;max-width:5px;height:var(--peak);background:#7999bb;border-radius:5px}
  i.heard {background:#245d99}
  input {width:100%;margin:0;accent-color:#3374ad}
  .muted {font-variant-numeric:tabular-nums}
`,(host) => {
  const src = url(attr(host,'src'));
  const bars = Array.from({length:28},(_,i) => '<i style="--peak:'+(5+(i*13+i*i*3)%22)+'px"></i>').join('');
  return '<div class="row chrome note"><button class="key round" type="button" aria-label="Play voice note">'+icon('play')+'</button><div class="wave"><div class="bars" aria-hidden="true">'+bars+'</div><input type="range" min="0" max="0" step=".01" value="0" aria-label="Seek voice note" disabled></div><span class="muted">0:00</span></div><p class="sr" aria-live="polite"></p><audio preload="metadata"'+(src?' src="'+src+'"':'')+' aria-label="'+escape(attr(host,'label','Voice note'))+'"></audio>';
},(host,root) => {
  const audio = root.querySelector('audio'), button = root.querySelector('button'), range = root.querySelector('input');
  const stamp = root.querySelector('span.muted'), status = root.querySelector('[aria-live]'), bars = [...root.querySelectorAll('i')];
  button.disabled = !audio.hasAttribute('src');
  function update() {
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    range.disabled = !duration;
    range.max = duration;
    range.value = audio.currentTime;
    stamp.textContent = formatTime(audio.currentTime || duration);
    bars.forEach((bar,index) => bar.classList.toggle('heard',duration > 0 && audio.currentTime / duration > index / bars.length));
    button.setAttribute('aria-label',audio.paused ? 'Play voice note' : 'Pause voice note');
    button.innerHTML = icon(audio.paused ? 'play' : 'pause');
  }
  for (const event of ['loadedmetadata','timeupdate','play','pause','ended']) audio.addEventListener(event,update);
  audio.onerror = () => { button.disabled = true; status.textContent = 'Audio unavailable'; stamp.textContent = 'Unavailable'; };
  button.onclick = async () => {
    if (audio.paused) {
      try { await audio.play(); }
      catch { status.textContent = 'Could not play voice note'; }
    } else audio.pause();
  };
  range.oninput = () => { audio.currentTime = Number(range.value); update(); };
},(host) => host.shadowRoot?.querySelector('audio')?.pause());

function stopTracks(host) {
  host.mediaStream?.getTracks().forEach((track) => track.stop());
  host.mediaStream = undefined;
}
define('ios-audio-recorder',[],`
  audio {width:100%;height:34px}
`,() => '<div class="stack"><div class="row wrap">'+key('Record','data-record')+key('Stop','data-stop disabled')+key('Clear','data-clear hidden')+'</div><p class="muted" role="status">Ready to record</p><audio controls hidden aria-label="Recorded voice note"></audio></div>',(host,root) => {
  const start = root.querySelector('[data-record]'), stop = root.querySelector('[data-stop]'), clear = root.querySelector('[data-clear]');
  const audio = root.querySelector('audio'), status = root.querySelector('p');
  function reset() {
    if (host.recordingURL) URL.revokeObjectURL(host.recordingURL);
    host.recordingURL = undefined;
    audio.removeAttribute('src'); audio.hidden = clear.hidden = true;
    status.textContent = 'Ready to record';
  }
  clear.onclick = reset;
  start.onclick = async () => {
    start.disabled = true;
    reset();
    status.textContent = 'Waiting for microphone';
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('Unsupported');
      const stream = await navigator.mediaDevices.getUserMedia({audio:true});
      if (!host.isConnected || !root.contains(start)) { stream.getTracks().forEach((track) => track.stop()); return; }
      host.mediaStream = stream;
      const recorder = new MediaRecorder(stream), parts = [];
      host.recorder = recorder;
      recorder.ondataavailable = (event) => { if (event.data.size) parts.push(event.data); };
      recorder.onstop = () => {
        stopTracks(host);
        if (!host.isConnected || !root.contains(start)) return;
        const blob = new Blob(parts,{type:recorder.mimeType});
        host.recordingURL = URL.createObjectURL(blob);
        audio.src = host.recordingURL; audio.hidden = clear.hidden = false;
        start.disabled = false; stop.disabled = true;
        status.textContent = 'Recorded voice note';
        emit(host,'audio-recorded',{ blob });
      };
      recorder.start();
      status.textContent = 'Recording…';
      stop.disabled = false;
    } catch {
      stopTracks(host); start.disabled = false;
      status.textContent = 'Microphone unavailable. Check browser permissions.';
    }
  };
  stop.onclick = () => {
    if (host.recorder?.state === 'recording') { stop.disabled = true; host.recorder.stop(); }
  };
}, (host) => {
  if (host.recorder) host.recorder.onstop = null;
  stopTracks(host);
  if (host.recordingURL) URL.revokeObjectURL(host.recordingURL);
  host.recordingURL = undefined;
});

define('ios-photo-picker',['photos'],`
  .grid {display:grid;grid-template-columns:repeat(auto-fit,minmax(54px,1fr));gap:6px}
  .grid button {height:58px;border:1px solid var(--line);border-radius:7px;background:#fff;padding:4px}
  .grid button[aria-pressed=true] {background:#d3eaff;box-shadow:0 0 0 2px #32699a inset}
`,(host) => panel('Photos','<div class="pad stack"><div class="grid">'+photoList(host).map((item,i) => '<button type="button" data-index="'+i+'" aria-pressed="false" aria-label="'+escape(item.alt ?? 'Photo '+(i+1))+'">'+photo(item.source,'')+'</button>').join('')+'</div></div>',key('Add','data-add disabled')),(host,root) => {
  const items = photoList(host), selected = new Set(), add = root.querySelector('[data-add]');
  root.querySelectorAll('[data-index]').forEach((button) => {
    button.onclick = () => {
      const index = Number(button.dataset.index);
      if (selected.has(index)) selected.delete(index); else selected.add(index);
      button.setAttribute('aria-pressed',selected.has(index));
      add.disabled = !selected.size; add.textContent = selected.size ? 'Add ('+selected.size+')' : 'Add';
    };
  });
  add.onclick = () => emit(host,'photos-picked',{ photos:[...selected].map((index) => items[index]) });
});

define('ios-sticker-picker',['stickers'],`
  .row {justify-content:space-evenly}
  .key {font-size:19px;padding:3px 6px;min-width:31px}
`,(host) => panel('Stickers','<div class="pad row wrap">'+attr(host,'stickers','✨,💗,📷,🌟,🎉').split(',').map((entry) => key(entry,'data-value="'+escape(entry)+'"')).join('')+'</div>'),(host,root) => wireChoice(host,root,'sticker-picked'));
