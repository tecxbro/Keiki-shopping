import './ui/ios/messages.js';

const strip = document.querySelector('.filmstrip');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let drag;
let suppressClick = false;

strip.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('a, button')) return;
  drag = { id: event.pointerId, x: event.clientX, left: strip.scrollLeft };
  strip.setPointerCapture(event.pointerId);
});

strip.addEventListener('pointermove', (event) => {
  if (drag?.id !== event.pointerId) return;
  const distance = event.clientX - drag.x;
  if (Math.abs(distance) < 5 && !strip.classList.contains('is-dragging')) return;
  strip.classList.add('is-dragging');
  strip.scrollLeft = drag.left - distance;
});

function finishDrag(event) {
  if (drag?.id !== event.pointerId) return;
  suppressClick = strip.classList.contains('is-dragging');
  strip.classList.remove('is-dragging');
  drag = undefined;
}
strip.addEventListener('pointerup', finishDrag);
strip.addEventListener('lostpointercapture', finishDrag);
strip.addEventListener('click', (event) => {
  if (suppressClick && event.detail > 0) event.preventDefault();
  suppressClick = false;
}, true);

strip.addEventListener('keydown', (event) => {
  if (event.target !== strip) return;
  const destinations = {
    ArrowLeft: strip.scrollLeft - strip.clientWidth * 0.68,
    ArrowRight: strip.scrollLeft + strip.clientWidth * 0.68,
    Home: 0,
    End: strip.scrollWidth,
  };
  if (!Object.hasOwn(destinations, event.key)) return;
  event.preventDefault();
  strip.scrollTo({ left: destinations[event.key], behavior: reducedMotion.matches ? 'instant' : 'smooth' });
});
