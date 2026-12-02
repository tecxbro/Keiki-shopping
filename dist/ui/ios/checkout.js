import { attr, define, emit, escape, icon, key, panel, url } from './base.js';

define('ios-face-id',[],`
  .mark {width:58px;height:58px;border:1px solid #8caecb;border-radius:15px;background:var(--blue);box-shadow:inset 0 1px #fff;display:grid;place-items:center;color:#285f92;margin:auto}
  .mark svg {width:37px;height:37px}
  p {min-height:17px}
`,() => '<div class="center stack"><div class="mark">'+icon('face')+'</div><strong>Face ID</strong>'+key('Simulate confirmation')+'<p class="muted" role="status"></p></div>',(host,root) => {
  const button = root.querySelector('button'), status = root.querySelector('[role=status]'), mark = root.querySelector('.mark');
  button.onclick = () => {
    const confirmed = button.dataset.confirmed === 'true';
    button.dataset.confirmed = String(!confirmed); button.textContent = confirmed ? 'Simulate confirmation' : 'Reset';
    mark.innerHTML = icon(confirmed ? 'face' : 'check');
    status.textContent = confirmed ? '' : 'Confirmed in preview';
    emit(host,'face-id-change',{ confirmed:!confirmed });
  };
});

define('ios-apple-pay',['merchant','item','price','image'],`
  .product {border-bottom:1px solid #cad9e5;padding-bottom:9px}
  img {width:52px;height:35px;object-fit:contain}
  .product span {flex:1}
  .card {background:linear-gradient(#fcfdff,#e8eff6);border:1px solid #bdcddd;border-radius:8px;padding:7px}
  .card::before {content:"";width:26px;height:18px;border-radius:4px;background:linear-gradient(#7793aa,#355371);box-shadow:inset 0 1px #fff6}
  .finish {text-align:center}
  .bar .muted {margin-left:auto}
  .price {font-weight:800}
`,(host) => {
  const source = url(attr(host,'image')), merchant = attr(host,'merchant','GENIC');
  return panel('Apple Pay','<div class="pad stack"><div class="product row">'+(source?'<img src="'+source+'" alt="">':'')+'<span><strong>'+escape(attr(host,'item','Silver Digicam'))+'</strong><br><small class="muted">'+escape(merchant)+'</small></span></div><div class="card row"><span>Demo card</span></div><div class="row between"><span>Total</span><span class="price">'+escape(attr(host,'price',''))+'</span></div><div class="finish">'+key('Preview Face ID','data-pay')+'<ios-face-id hidden></ios-face-id><p class="muted" role="status"></p></div></div>','<span class="muted">Demo</span>');
},(host,root) => {
  const face = root.querySelector('ios-face-id'), button = root.querySelector('[data-pay]'), status = root.querySelector('[role=status]');
  button.onclick = () => { face.hidden = false; button.hidden = true; face.shadowRoot.querySelector('button').focus(); };
  face.addEventListener('face-id-change',(event) => {
    const confirmed = event.detail.confirmed;
    status.textContent = confirmed ? 'Checkout preview completed' : '';
    if (confirmed) emit(host,'checkout-preview',{ merchant:attr(host,'merchant'), item:attr(host,'item') });
  });
});
