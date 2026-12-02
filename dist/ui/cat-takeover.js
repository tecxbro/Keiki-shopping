const seenKey = 'keiki-cat-checkout-story-seen';
const media = '/assets/display/';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

for (const file of ['thread-cat-paw.webp', 'thread-cat-face.webp', 'thread-cat-digicam.webp', 'thread-selfie.webp']) {
  const image = new Image();
  image.src = media + file;
}

export function playCatPayment({screen, once = false, modal, onApproved, onCancel}) {
  if (once) {
    try {
      if (localStorage.getItem(seenKey) === '1') return;
      localStorage.setItem(seenKey, '1');
    } catch { /* The phone still plays it at most once per page. */ }
  }
  if (reducedMotion.matches) {
    if (!once) onApproved();
    return;
  }

  const payment = document.createElement('div');
  payment.className = 'paw-checkout';
  payment.setAttribute('aria-hidden', 'true');
  payment.dataset.phase = 'reach';
  payment.innerHTML = `
    <span class="paw-checkout-press"></span>
    <span class="paw-checkout-paid">✓ Paid</span>
    <img class="paw-checkout-paw" src="${media}thread-cat-paw.webp" alt="">
    <div class="paw-face-id">
      <svg viewBox="0 0 30 30" fill="none" aria-hidden="true">
        <g class="face-id-scanning" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M10 3H6a3 3 0 0 0-3 3v4m17-7h4a3 3 0 0 1 3 3v4m0 10v4a3 3 0 0 1-3 3h-4M3 20v4a3 3 0 0 0 3 3h4M10 11v2m10-2v2m-5-2v5h-2m-3 3a7 7 0 0 0 10 0"/>
        </g>
        <g class="face-id-unlocked" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M11 12V8a5 5 0 0 1 9-3"/>
          <rect x="7" y="12" width="16" height="14" rx="4"/>
          <path d="m11 19 3 3 5-5"/>
        </g>
      </svg>
      <span class="face-id-label">Face ID</span><span class="face-id-done">Done</span>
    </div>
  `;

  const scene = document.createElement('div');
  scene.className = 'cat-takeover';
  scene.setAttribute('aria-hidden', 'true');
  scene.innerHTML = `
    <img class="cat-takeover-mascot" src="${media}thread-cat-face.webp" alt="">
    <img class="cat-takeover-camera" src="${media}thread-cat-digicam.webp" alt="">
    <div class="cat-takeover-shutter"></div>
    <img class="cat-takeover-photo" src="${media}thread-selfie.webp" alt="">
  `;


  const listeners = new AbortController();
  const {signal} = listeners;
  const timers = [];
  const after = (delay, action) => timers.push(setTimeout(action, delay));

  function finish(approved) {
    if (signal.aborted) return;
    listeners.abort();
    timers.forEach(clearTimeout);
    payment.remove();
    scene.remove();
    if (approved) onApproved();
    else onCancel();
  }

  function beginApproval() {
    scene.remove();
    payment.dataset.phase = 'scan';
    after(620, () => { payment.dataset.phase = 'unlocked'; });
    after(1150, () => finish(true));
  }

  function reveal() {
    payment.dataset.phase = 'reveal';
    if (modal && typeof scene.showPopover === 'function') {
      scene.setAttribute('popover', 'manual');
      modal.append(scene);
      scene.showPopover();
    } else {
      document.body.append(scene);
    }
    after(2250, beginApproval);
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') finish(false);
  }, {signal});
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) finish(false);
  }, {signal});
  if (modal) modal.addEventListener('close', () => finish(false), {signal});
  if (once) {
    document.addEventListener('pointerdown', () => finish(false), {capture: true, signal});
  }

  payment.querySelector('.paw-checkout-paw').hidden = !once;
  payment.classList.toggle('paw-checkout-manual', !once);
  screen.append(payment);
  if (once) {
    after(850, () => { payment.dataset.phase = 'tap'; });
    after(990, reveal);
  } else {
    reveal();
  }
}
