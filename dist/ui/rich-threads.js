import {cameras} from './campaign-data.js';

const digicams = [cameras[0], {name:'GENIC ASTER', seller:'GENIC', price:'$60.00', date:'Ships in December', photo:'../aster.webp'}, cameras[1], cameras[3], cameras[4]];
const examples = {
  digicams: {
    cards: digicams.map(({name, seller, price, date, photo})=>({name, seller, price, detail:date.startsWith('Ships')?date:'Delivery '+date, photo:'/assets/aero/'+photo, product:true})),
  },
  hotels: {
    cards: [
      {name:'Palm Springs, CA', seller:'Hotel stay', price:'$224 / night', detail:'Pool access · Free cancellation', photo:'/assets/stay-3.webp'},
      {name:'Lake Tahoe, CA', seller:'Hotel stay', price:'$287 / night', detail:'Lakefront · Breakfast included', photo:'/assets/stay-5.webp'}
    ]
  },
  flights: {
    cards: [
      {name:'Los Angeles to Honolulu', seller:'Nonstop flight', price:'$248', detail:'May 14 · LAX 09:10 · HNL 12:05', photo:'/assets/rich-cards/honolulu.webp'},
      {name:'San Francisco to Seattle', seller:'Nonstop flight', price:'$128', detail:'May 16 · SFO 08:25 · SEA 10:32', photo:'/assets/rich-cards/seattle.webp'}
    ]
  }
};

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const section = document.querySelector('#rich-cards');
const template = section.querySelector('template');

function mountDeck(thread, order) {
  const items = examples[thread.dataset.conversation].cards;
  const stack = thread.querySelector('.rich-stack');
  const status = thread.querySelector('.rich-card-status');
  const cards = items.map((item) => {
    const card = template.content.firstElementChild.cloneNode(true);
    card.classList.toggle('rich-product', Boolean(item.product));
    card.querySelector('.rich-seller').textContent = item.seller;
    card.querySelector('img').src = item.photo;
    card.querySelector('h4').textContent = item.name;
    card.querySelector('.rich-detail').textContent = item.detail;
    card.querySelector('.rich-price').textContent = item.price;
    return card;
  });
  stack.replaceChildren(...cards);

  let active = 0;
  let progress = 0;
  let animation = 0;
  let pointer;
  let introTimer;
  let introObserver;
  const count = cards.length;

  function paint(amount) {
    const advance = Math.max(0, amount);
    const reverse = Math.max(0, -amount);
    for (let i = 0; i < count; i++) {
      const depth = (i - active + count) % count;
      const entering = reverse > 0 && depth === count - 1;
      const leaving = advance > 0 && depth === 0;
      const layer = entering || leaving ? 0 : depth - advance + reverse;
      const shift = entering ? -125 * (1 - reverse) : leaving ? -125 * advance : 5.9 * layer;
      cards[i].style.transform = `translateX(${shift}%) scale(${1 - .035 * layer})`;
      cards[i].style.zIndex = String(entering ? count + 1 : count - depth);
    }
  }

  function setActive() {
    cards.forEach((card, index) => card.setAttribute('aria-hidden', String(index !== active)));
    status.textContent = `${active + 1} of ${count}. ${items[active].name}, ${items[active].price}.`;
  }

  function settle(next) {
    cancelAnimationFrame(animation);
    const from = progress;
    const started = performance.now();
    const duration = reducedMotion.matches ? 0 : 290;

    function step(now) {
      const time = duration ? Math.min(1, (now - started) / duration) : 1;
      const eased = 1 - (1 - time) ** 3;
      progress = from + (next - from) * eased;
      paint(progress);
      if (time < 1) {
        animation = requestAnimationFrame(step);
        return;
      }
      active = (active + next + count) % count;
      progress = 0;
      animation = 0;
      paint(0);
      setActive();
    }
    animation = requestAnimationFrame(step);
  }

  function cancelIntro() {
    clearTimeout(introTimer);
    introObserver?.disconnect();
  }

  stack.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    cancelIntro();
    if (!animation && !pointer) settle(event.key === 'ArrowRight' ? 1 : -1);
  });

  stack.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0 || animation) return;
    cancelIntro();
    pointer = {id:event.pointerId, x:event.clientX, y:event.clientY, horizontal:false};
    stack.setPointerCapture(event.pointerId);
  });

  stack.addEventListener('pointermove', (event) => {
    if (!pointer || pointer.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (!pointer.horizontal) {
      if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(dy)) return;
      pointer.horizontal = true;
      stack.classList.add('is-dragging');
    }
    progress = Math.max(-.95, Math.min(.95, -dx / cards[active].offsetWidth));
    paint(progress);
  });

  function finishDrag(event) {
    if (!pointer || pointer.id !== event.pointerId) return;
    const commit = event.type === 'pointerup' && pointer.horizontal && Math.abs(progress) >= .14;
    pointer = null;
    stack.classList.remove('is-dragging');
    if (progress) settle(commit ? Math.sign(progress) : 0);
  }

  stack.addEventListener('pointerup', finishDrag);
  stack.addEventListener('pointercancel', finishDrag);
  stack.addEventListener('lostpointercapture', finishDrag);
  paint(0);
  setActive();

  if (!reducedMotion.matches) {
    introObserver = new IntersectionObserver(([entry]) => {
      clearTimeout(introTimer);
      if (!entry.isIntersecting || entry.intersectionRatio < .45) return;
      introTimer = setTimeout(() => {
        if (!document.hidden && !reducedMotion.matches && !animation && !pointer) {
          introObserver.disconnect();
          settle(1);
        }
      }, 1750 + 330 * order);
    }, {threshold:.45});
    introObserver.observe(stack);
  }
}

section.querySelectorAll('.rich-thread').forEach(mountDeck);
