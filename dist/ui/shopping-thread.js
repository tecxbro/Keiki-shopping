import {hold} from './ios/base.js';
import {cameras,mediaPath} from './campaign-data.js';
import {openCheckout} from './checkout-card.js?v=checkout-story';
import {playCatPayment} from './cat-takeover.js?v=checkout-story';

const reactions=[['Love','♥'],['Like','👍'],['Dislike','👎'],['Laugh','HA'],['Emphasize','‼'],['Question','?']];
const template=document.createElement('template');
template.innerHTML=`
  <div class="old-screen">
    <video muted playsinline preload="auto" poster="${mediaPath}thread-poster.webp" src="${mediaPath}thread-checkout.mp4" aria-label="Shopping on iMessage. Find me digicams. Keiki shares five camera cards, then sends an Apple Pay checkout card for the selected GENIC JADE."></video>
    <img class="thread-shell" src="${mediaPath}thread-shell.webp" alt="Messages with Keiki. Find me digicams. I found five." hidden>
    <button class="checkout-hotspot" type="button" aria-label="Try checkout for GENIC JADE" aria-haspopup="dialog" hidden></button>
    <div class="request-reaction" hidden>
      <button class="request-hotspot" type="button" aria-label="React to Find me digicams" aria-keyshortcuts="Shift+F10"></button>
      <span class="pin request-pin" hidden></span><div class="tapback request-picker" role="group" aria-label="Message reactions" hidden></div>
    </div>
    <div class="live-stack"><div class="card-layers" aria-hidden="true" hidden></div>
      <button class="front-photo" type="button" aria-haspopup="dialog" aria-keyshortcuts="ArrowLeft ArrowRight Shift+F10"></button>
      <span class="pin" hidden></span><div class="tapback" role="group" aria-label="Reactions" hidden></div>
    </div>
  </div>
  <img class="hardware" src="${mediaPath}iphone5.png" alt="">
  <p class="sr" role="status"></p>
  <dialog class="photo-dialog"><form method="dialog"><strong></strong><button>Done</button></form>
    <img class="detail-card" alt=""><div class="dialog-actions"><a target="_blank" rel="noopener">Retailer listing</a><button type="button" class="choose">Choose camera</button></div></dialog>`;
const cueTimes=[0,2.21,4.21,6.21,8.21,10.21];
const quickPlaybackRate=1.65;
const checkoutStart=16.76;
const checkoutCue=17.18;
class ShoppingThread extends HTMLElement{
  connectedCallback(){
    if(this.video)return;
    this.append(template.content.cloneNode(true));
    const find=(s)=>this.querySelector(s);
    this.video=find('video');
    this.video.defaultPlaybackRate=quickPlaybackRate;
    this.video.playbackRate=quickPlaybackRate;
    this.front=find('.front-photo');this.layers=find('.card-layers');this.shell=find('.thread-shell');
    this.picker=find('.live-stack .tapback');this.pin=find('.live-stack .pin');
    this.dialog=find('dialog');this.status=find('[role=status]');
    this.likes=new Map();this.index=0;this.live=false;this.checkoutReached=false;
    this.screen=find('.old-screen');
    this.checkout=find('.checkout-hotspot');
    this.request=find('.request-hotspot');
    this.requestArea=find('.request-reaction');
    this.checkout.addEventListener('click', () => {
      this.video.pause();
      openCheckout(0, this.checkout, {pay:true});
    });
    this.front.setAttribute('aria-label','View GENIC JADE, or use arrow keys to browse cameras');
    this.wireReactions(this.front,this.picker,this.pin,()=>this.index,false);
    this.wireReactions(this.request,find('.request-picker'),find('.request-pin'),()=>'request',true);
    this.request.addEventListener('click',()=>{
      this.takeControl();
      const picker=find('.request-picker');
      if(picker.hidden){picker.hidden=false;picker.firstElementChild.focus({preventScroll:true});}
    });
    const take=()=>this.takeControl();
    let start,swiped=false;
    this.front.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      take();start=[e.clientX,e.clientY];swiped=false;this.front.setPointerCapture(e.pointerId);
    });
    this.front.addEventListener('pointermove',e=>{
      if(!start||!this.picker.hidden)return;
      const dx=e.clientX-start[0];
      if(Math.abs(dx)>7)this.layers.lastElementChild.style.translate=Math.max(-85,Math.min(85,dx))+'px 0';
    });
    this.front.addEventListener('pointerup',e=>{
      if(!start)return;
      const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
      if(Math.abs(dx)>Math.max(24,Math.abs(dy))){swiped=true;this.show(this.index+(dx<0?1:-1));}
      else if(this.layers.lastElementChild)this.layers.lastElementChild.style.translate='';
    });
    this.front.addEventListener('pointercancel',()=>{start=null;if(this.layers.lastElementChild)this.layers.lastElementChild.style.translate='';});
    this.front.addEventListener('click',e=>{
      if(swiped&&e.detail!==0){swiped=false;return;}
      if(!this.picker.hidden)return;
      take();const p=cameras[this.index];find('dialog strong').textContent=p.name;find('.detail-card').src=mediaPath+'camera-'+this.index+'.webp';
      find('.detail-card').alt=p.name+', '+p.price+'; example delivery '+p.date;find('dialog a').href=p.url;this.dialog.showModal();
    });
    this.front.addEventListener('keydown',e=>{
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();take();this.show(this.index+(e.key==='ArrowRight'?1:-1));}
    });
    find('.choose').onclick=()=>{this.dialog.close();this.dispatchEvent(new CustomEvent('camera-selected',{detail:this.index,bubbles:true}));};
    this.video.addEventListener('timeupdate',()=>this.updatePlayback());
    this.video.addEventListener('error',()=>this.takeControl());
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)this.video.play().catch(()=>this.takeControl());
  }
  currentIndex(){
    let cue=0;for(const time of cueTimes.slice(1)){if(this.video.currentTime<time)break;cue++;}
    return cue%cameras.length;
  }
  wireReactions(target,picker,pin,key,allowKeyboard){
    const update=()=>{
      const value=this.likes.get(key());
      pin.hidden=!value;
      pin.textContent=value||'';
      for(const button of picker.children)button.setAttribute('aria-pressed',String(button.textContent===value));
    };
    for(const [label,icon] of reactions){
      const button=document.createElement('button');button.type='button';button.textContent=icon;button.setAttribute('aria-label',label);
      button.addEventListener('click',()=>{
        const item=key();
        if(this.likes.get(item)===icon)this.likes.delete(item);else this.likes.set(item,icon);
        update();picker.hidden=true;target.focus({preventScroll:true});
        this.status.textContent=this.likes.has(item)?label+' reaction added':label+' reaction removed';
      });
      picker.append(button);
    }
    hold(target,()=>{
      this.takeControl();
      update();picker.hidden=false;picker.firstElementChild.focus({preventScroll:true});
    },allowKeyboard);
    picker.addEventListener('keydown',e=>{if(e.key==='Escape'){picker.hidden=true;target.focus({preventScroll:true});}});
    picker.addEventListener('focusout',e=>{if(!picker.contains(e.relatedTarget))picker.hidden=true;});
  }
  updatePlayback(){
    if(this.live||this.checkoutReached)return;
    const time=this.video.currentTime;
    this.requestArea.hidden=time<.3||time>=15;
    this.front.hidden=time<1.35||time>=15;
    if(time<checkoutCue){
      const p=cameras[this.currentIndex()];
      this.front.setAttribute('aria-label','View '+p.name+', '+p.price);
      return;
    }

    this.checkoutReached=true;
    this.video.pause();
    this.video.currentTime=checkoutCue;
    this.checkout.hidden=false;
    const show=()=>{
      if(this.live||document.querySelector('dialog[open]'))return;
      playCatPayment({screen:this.screen,once:true,onApproved:()=>{
        this.status.textContent='Paid';
        this.screen.dataset.paid='true';
      },onCancel:()=>{}});
    };
    if(document.hidden)document.addEventListener('visibilitychange',show,{once:true});
    else show();
  }
  takeControl(){
    if(this.live)return;
    this.live=true;const t=this.video.currentTime;this.video.pause();this.shell.hidden=false;this.layers.hidden=false;
    if(t>=12.65&&t<14.88&&!this.likes.has(0))this.likes.set(0,'♥');
    this.checkout.hidden=true;this.front.hidden=false;this.requestArea.hidden=false;
    delete this.screen.dataset.paid;
    this.show(this.currentIndex());
  }
  show(index){
    this.index=(index+cameras.length)%cameras.length;const p=cameras[this.index];
    const imgs=[];for(let d=4;d>=0;d--){
      const img=document.createElement('img');img.alt='';img.draggable=false;img.src=mediaPath+'camera-'+((this.index+d)%5)+'.webp';img.style.setProperty('--d',d);imgs.push(img);
    }
    this.layers.replaceChildren(...imgs);this.front.setAttribute('aria-label',[p.name,p.price,p.seller,'Example delivery '+p.date].join(', '));
    this.pin.hidden=!this.likes.has(this.index);this.pin.textContent=this.likes.get(this.index)||'';this.picker.hidden=true;
    for(const btn of this.picker.children)btn.setAttribute('aria-pressed',String(btn.textContent===this.likes.get(this.index)));
    this.status.textContent=(this.index+1)+' of 5. '+p.name+'. '+p.price;
  }

}
customElements.define('shopping-thread',ShoppingThread);
