/* Decorative only: gameplay, accounts and purchases keep their own event handlers. */
(() => {
 'use strict';
 const app=document.getElementById('app');
 if(!app)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const motionAllowed=()=>!reduced.matches&&document.getElementById('effectsBtn')?.getAttribute('aria-pressed')!=='false';
 const layer=document.createElement('div');layer.className='ui-prism-layer';layer.setAttribute('aria-hidden','true');app.append(layer);
 const running=new Set(),panelAnimations=new WeakMap();
 function play(el,frames,options){
  if(!el.animate)return null;
  const animation=el.animate(frames,{fill:'none',...options});running.add(animation);
  animation.finished.catch(()=>{}).finally(()=>running.delete(animation));return animation;
 }
 function transient(el,frames,options){
  const animation=play(el,frames,options);
  if(animation)animation.finished.catch(()=>{}).finally(()=>el.remove());else el.remove();
 }
 function bloom(x,y){
  while(layer.children.length>=3)layer.firstElementChild.remove();
  const flare=document.createElement('span');flare.className='ui-prism-bloom';flare.style.left=x+'px';flare.style.top=y+'px';layer.append(flare);
  transient(flare,[{opacity:0,transform:'scale(.16) rotate(-22deg)'},{opacity:.64,offset:.24,transform:'scale(.9) rotate(-6deg)'},{opacity:0,transform:'scale(1.6) rotate(16deg)'}],{duration:900,easing:'cubic-bezier(.16,.7,.3,1)'});
 }
 app.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button||button.disabled||!motionAllowed()||button.closest('#touch')||app.classList.contains('playing')&&!button.closest('.shade'))return;
  const rect=button.getBoundingClientRect();if(!rect.width||!rect.height)return;
  const keyboard=event.detail===0,x=keyboard?rect.width/2:event.clientX-rect.left,y=keyboard?rect.height/2:event.clientY-rect.top;
  const ripple=document.createElement('span');ripple.className='ui-prism-ripple';ripple.setAttribute('aria-hidden','true');
  const size=Math.max(rect.width,rect.height)*1.8;
  Object.assign(ripple.style,{width:size+'px',height:size+'px',left:x-size/2+'px',top:y-size/2+'px'});button.append(ripple);
  transient(ripple,[{transform:'scale(0)',opacity:.75},{transform:'scale(1)',opacity:0}],{duration:650,easing:'cubic-bezier(.16,.75,.3,1)'});
  if(['shopBtn','tournamentBtn','leaderboardBtn','adminBtn','onlineBtn','localBtn','survivalBtn'].includes(button.id)){
   const appRect=app.getBoundingClientRect();bloom(rect.left+x-appRect.left,rect.top+y-appRect.top);
  }
 });
 function reveal(panel){
  (panelAnimations.get(panel)||[]).forEach(animation=>animation?.cancel());
  panel.querySelectorAll('.ui-dialog-sheen').forEach(el=>el.remove());
  if(panel.hidden||!motionAllowed())return;
  const surface=panel.matches('.menu')?panel.querySelector('.menu-content'):panel.querySelector('.dialog');
  if(!surface)return;
  const animations=[];
  animations.push(play(surface,[{opacity:0,transform:'translateY(24px) scale(.95)'},{opacity:1,offset:.7,transform:'translateY(-2px) scale(1.006)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:540,easing:'cubic-bezier(.16,1,.3,1)'}));
  if(panel.classList.contains('shade')){
   animations.push(play(panel,[{opacity:0},{opacity:1}],{duration:240,easing:'ease-out'}));
   const sheen=document.createElement('span');sheen.className='ui-dialog-sheen';sheen.setAttribute('aria-hidden','true');surface.append(sheen);
   sheen.addEventListener('animationend',()=>sheen.remove(),{once:true});
  }
  const cards=[...surface.querySelectorAll('.shop-hero,.upgrade-card,.hero-choice,.tour-steps li')];
  cards.slice(0,12).forEach((card,index)=>animations.push(play(card,[{opacity:0,transform:'translateY(16px) scale(.98)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:410,delay:Math.min(index*38,190),easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'})));
  panelAnimations.set(panel,animations);
 }
 let reflected=null;
 app.addEventListener('pointermove',event=>{
  if(event.pointerType==='touch'||!motionAllowed()||app.classList.contains('playing'))return;
  const card=event.target.closest('.shop-hero,.combat-card');
  if(reflected!==card){reflected?.classList.remove('glass-reflecting');reflected=card;}
  if(!card)return;
  const rect=card.getBoundingClientRect();card.style.setProperty('--glass-x',(event.clientX-rect.left)+'px');card.style.setProperty('--glass-y',(event.clientY-rect.top)+'px');card.classList.add('glass-reflecting');
 },{passive:true});
 app.addEventListener('pointerleave',()=>{reflected?.classList.remove('glass-reflecting');reflected=null;});
 const observer=new MutationObserver(records=>{for(const panel of new Set(records.map(record=>record.target)))reveal(panel);});
 for(const panel of document.querySelectorAll('.shade,#menu')){observer.observe(panel,{attributes:true,attributeFilter:['hidden']});if(!panel.hidden)reveal(panel);}
 function stopMotion(){
  if(motionAllowed())return;
  reflected?.classList.remove('glass-reflecting');reflected=null;
  running.forEach(animation=>animation.cancel());running.clear();
  document.querySelectorAll('.ui-prism-bloom,.ui-prism-ripple,.ui-dialog-sheen').forEach(el=>el.remove());
 }
 reduced.addEventListener('change',stopMotion);
 document.getElementById('effectsBtn')?.addEventListener('click',stopMotion);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){running.forEach(animation=>animation.cancel());running.clear();layer.replaceChildren();}});
})();

/* Both interfaces operate on the same game, controls and saved account. */
(() => {
 'use strict';
 const app=document.getElementById('app'),menu=document.querySelector('#menu .menu-content');
 if(!app||!menu)return;
 const preference='skybound-interface-v1';
 const group=(className,nodes)=>{
  const elements=nodes.filter(Boolean);if(!elements.length)return null;
  const box=document.createElement('div');box.className=className;
  elements[0].before(box);box.append(...elements);return box;
 };
 // display:contents in the classic theme preserves the original document order.
 const children=[...menu.children],index=id=>children.findIndex(n=>n.matches(id));
 const welcome=group('control-welcome',children.slice(0,index('.identity-heading')));
 const profile=group('control-profile',children.slice(index('.identity-heading'),index('.roster-section')));
 const footer=group('control-footer',children.slice(index('#saveNote')));
 const roster=menu.querySelector('.roster-section'),wallet=menu.querySelector('.wallet-row'),play=menu.querySelector('.play-section');
 const switcher=document.createElement('div');switcher.className='interface-switcher';
 switcher.innerHTML='<span>Interface</span><div role="group" aria-label="Style de l’interface"><button type="button" data-interface="control" aria-pressed="false">Verre</button><button type="button" data-interface="classic" aria-pressed="false">Classique</button></div><small>Même jeu, même progression</small>';
 welcome.append(switcher);
 const toggle=document.createElement('button');toggle.type='button';toggle.id='interfaceToggle';toggle.className='utility';
 toggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="2.5"/><rect x="14" y="3" width="7" height="7" rx="2.5"/><rect x="3" y="14" width="7" height="7" rx="2.5"/><rect x="14" y="14" width="7" height="7" rx="2.5"/></svg><span class="button-label"></span>';
 document.querySelector('.top-actions').prepend(toggle);
 const status=document.createElement('span');status.className='sr-only';status.setAttribute('role','status');app.append(status);
 let selected='control';try{if(localStorage.getItem(preference)==='classic')selected='classic';}catch{}
 function apply(value,save=false){
  selected=value==='classic'?'classic':'control';document.body.classList.toggle('control-ui',selected==='control');
  document.body.dataset.interface=selected;
  const active=document.activeElement,order=selected==='control'?[welcome,roster,wallet,play,profile,footer]:[welcome,profile,roster,wallet,play,footer];
  if(order.some((node,i)=>menu.children[i]!==node)){menu.append(...order);if(active?.isConnected)active.focus({preventScroll:true});}
  const action=selected==='control'?'Ancienne interface':'Nouvelle interface';
  toggle.querySelector('.button-label').textContent=action;
  toggle.title=action+' · toutes les mises à jour sont conservées';toggle.setAttribute('aria-label',toggle.title);
  switcher.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.interface===selected)));
  if(save){try{localStorage.setItem(preference,selected);}catch{}status.textContent=(selected==='control'?'Interface en verre':'Interface classique')+' activée. Ta progression est conservée.';}
 }
 toggle.addEventListener('click',()=>apply(selected==='control'?'classic':'control',true));
 switcher.addEventListener('click',event=>{const button=event.target.closest('[data-interface]');if(button)apply(button.dataset.interface,true);});
 // Keep the game actions themselves intact; these icons are decorative only.
 const icons={
  tournamentBtn:'M8 3h8v7a4 4 0 0 1-8 0V3ZM8 5H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4M12 14v5m-4 2h8',
  startBtn:'m5 3 14 14m-1-14L4 17m-1-4 6 6m6-6 6 6M2 21l3-3m14 0 3 3',
  localBtn:'M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm9 1a3 3 0 1 0 0-6M3 21v-3a6 6 0 0 1 12 0v3m3-8a5 5 0 0 1 4 5v3',
  survivalBtn:'m13 2-9 12h7l-1 8 10-13h-7l1-7Z',
  trainingBtn:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-4a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0-5h.01',
  bossBtn:'m4 8 3 3 5-7 5 7 3-3-2 12H6L4 8Zm3 16h10',
  friendsBtn:'M4 3v6h6V3H4Zm10 0v6h6V3h-6ZM7 9v5h10V9m-5 5v7m-3 0h6',
  questsBtn:'M7 4h13v17H4V4h3m1-2h8v4H8V2Zm0 10 2 2 5-5m-7 9h8',
  onlineBtn:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c-5 5-5 13 0 18m0-18c5 5 5 13 0 18'
 };
 for(const [id,path]of Object.entries(icons)){
  const button=document.getElementById(id);if(!button)continue;
  const icon=document.createElement('span');icon.className='control-mode-icon';icon.setAttribute('aria-hidden','true');
  icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';button.prepend(icon);
  new MutationObserver(()=>{if(!button.contains(icon))button.prepend(icon);}).observe(button,{childList:true});
 }
 apply(selected);
})();
