import {appleMark, cameras} from './campaign-data.js';
import {playCatPayment} from './cat-takeover.js?v=checkout-story';

function mountCheckout(card, heading, onDone) {
  card.insertAdjacentHTML('beforeend', `
    <div class="checkout-merchant"></div>
    <div class="checkout-summary">
      <div><${heading} class="checkout-product"></${heading}><p class="checkout-detail"></p></div>
      <strong class="checkout-price"></strong>
    </div>
    <div class="checkout-art"><img alt=""></div>
    <div class="checkout-action">
      <button type="button" class="checkout-pay">${appleMark}<span>Pay with Apple Pay</span></button>
      <p class="checkout-status" role="status"></p>
    </div>
  `);

  const merchant = card.querySelector('.checkout-merchant');
  const product = card.querySelector('.checkout-product');
  const detail = card.querySelector('.checkout-detail');
  const price = card.querySelector('.checkout-price');
  const photo = card.querySelector('.checkout-art img');
  const button = card.querySelector('.checkout-pay');
  const label = button.querySelector('span');
  const status = card.querySelector('.checkout-status');

  button.addEventListener('click', () => {
    if (card.dataset.complete === 'true') {
      onDone();
      return;
    }
    if (button.disabled) return;
    button.disabled = true;
    status.textContent = 'Processing…';
    playCatPayment({
      screen: card,
      modal: card.closest('dialog'),
      onApproved: () => {
        card.dataset.complete = 'true';
        button.disabled = false;
        label.textContent = 'Done';
        status.textContent = 'Paid';
        button.focus({preventScroll: true});
      },
      onCancel: () => {
        button.disabled = false;
        status.textContent = '';
      }
    });
  });

  return (index) => {
    const camera = cameras[index] ?? cameras[0];
    card.dataset.merchant = camera.seller === 'GENIC' ? 'genic' : 'retail';
    card.dataset.complete = 'false';
    merchant.textContent = camera.seller;
    product.textContent = camera.name;
    detail.textContent = camera.seller === 'GENIC' ? 'Capsule 001 · Wearable memory archive' : `Example delivery ${camera.date}`;
    price.textContent = camera.price;
    photo.src = '/assets/aero/' + camera.photo;
    status.textContent = '';
    button.disabled = false;
    label.textContent = 'Pay with Apple Pay';
  };
}

const dialog = document.createElement('dialog');
dialog.className = 'checkout-card';
dialog.setAttribute('aria-labelledby', 'checkout-product');
dialog.innerHTML = `
  <form method="dialog" class="checkout-close">
    <button type="submit" aria-label="Close checkout" autofocus>×</button>
  </form>
`;
const selectDialogCamera = mountCheckout(dialog, 'h2', () => dialog.close());
dialog.querySelector('.checkout-product').id = 'checkout-product';
document.body.append(dialog);

const example = document.querySelector('.checkout-example');
const resetExample = mountCheckout(example, 'h3', () => resetExample(0));
resetExample(0);

export function openCheckout(index = 0, returnFocus = document.activeElement, {pay = false} = {}) {
  selectDialogCamera(index);
  if (!dialog.open) {
    dialog.addEventListener('close', () => {
      if (returnFocus instanceof HTMLElement && !returnFocus.hidden) returnFocus.focus({preventScroll: true});
    }, {once: true});
    dialog.showModal();
  }
  if (pay) dialog.querySelector('.checkout-pay').click();
  return dialog;
}
