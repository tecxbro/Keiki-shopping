import './ui/agent-copy.js?v=store-kit-2';
import './ui/shopping-thread.js?v=stacked-cards';
import './ui/rich-threads.js?v=stacked-cards';
import {openCheckout} from './ui/checkout-card.js?v=checkout-story';

document.querySelector('.checkout-trigger').addEventListener('click', (event) => {
  openCheckout(0, event.currentTarget);
});
document.addEventListener('camera-selected', (event) => {
  openCheckout(event.detail, event.target.querySelector('.front-photo'));
});
