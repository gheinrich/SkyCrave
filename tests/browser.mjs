import {readFile,writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const origin='http://127.0.0.1:4181';
const info=await (await fetch('http://127.0.0.1:9334/json/version')).json();
const ws=new WebSocket(info.webSocketDebuggerUrl);
await new Promise(r=>ws.addEventListener('open',r,{once:true}));
let next=0;const waiting=new Map(),events=[],errors=[],checks=[];
ws.addEventListener('message',e=>{
 const m=JSON.parse(e.data);
 if(m.id){const p=waiting.get(m.id);waiting.delete(m.id);m.error?p.reject(new Error(m.error.message)):p.resolve(m.result);}
 else {events.push(m);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);}
});
function call(method,params={},sessionId){return new Promise((resolve,reject)=>{const id=++next;waiting.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function ev(p,expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true},p);assert.ok(!r.exceptionDetails,'Browser script should not throw');return r.result.value;}
async function until(p,expression){for(let i=0;i<120;i++){if(await ev(p,expression))return;await delay(100);}throw Error('Timed out: '+expression);}
async function click(p,id){return ev(p,`document.getElementById(${JSON.stringify(id)}).click()`);}
async function value(p,id,value){return ev(p,`document.getElementById(${JSON.stringify(id)}).value=${JSON.stringify(value)}`);}
async function mode(p,value){await ev(p,`document.getElementById('accountMode').value=${JSON.stringify(value)};document.getElementById('accountMode').dispatchEvent(new Event('change'))`);}
async function page(){
 const {browserContextId}=await call('Target.createBrowserContext');
 const {targetId}=await call('Target.createTarget',{url:'about:blank',browserContextId});
 const {sessionId:p}=await call('Target.attachToTarget',{targetId,flatten:true});
 await call('Page.enable',{},p);await call('Runtime.enable',{},p);await call('Network.enable',{},p);
 await call('Emulation.setDeviceMetricsOverride',{width:1440,height:960,deviceScaleFactor:1,mobile:false},p);
 await call('Page.navigate',{url:origin+'/'},p);
 await until(p,"document.getElementById('accountCreate')&&!document.getElementById('accountCreate').disabled&&document.getElementById('buildVersion').textContent.length>0");
 return p;
}
async function submit(p,name){await value(p,'accountName',name);await ev(p,"document.getElementById('accountForm').requestSubmit()");}
async function create(p,name){
 await submit(p,name);await until(p,"!document.getElementById('recoveryPanel').hidden");
 const code=await ev(p,"document.getElementById('recoveryCode').textContent");assert.match(code,/^SKY-(?:[A-F0-9]{8}-){3}[A-F0-9]{8}$/);
 await click(p,'recoveryContinue');await until(p,"document.getElementById('accountScreen').hidden");return code;
}
async function reload(p){
 await ev(p,'window.oldDocument=true');await call('Page.reload',{},p);
 await until(p,"!window.oldDocument&&document.getElementById('accountScreen')&&document.getElementById('accountScreen').hidden");
}
async function json(p,path,body){return ev(p,`fetch('/api/'+${JSON.stringify(path)},{method:${body?"'POST'":"'GET'"},headers:{'Content-Type':'application/json'},${body?'body:JSON.stringify('+JSON.stringify(body)+'),':''}cache:'no-store'}).then(async r=>({status:r.status,data:await r.json()}))`);}
const p1=await page(),p2=await page(),admin=await page();
const aliceCode=await create(p1,'Alice navigateur');
assert.equal(await ev(p1,"document.getElementById('combatStatus').textContent"),'Joueur');
assert.equal(await ev(p1,"document.querySelectorAll('.hero-choice').length"),14);
assert.deepEqual(await ev(p1,"[...document.querySelectorAll('.hero-choice:not([hidden])')].map(b=>b.dataset.hero)"),['bat','demon','vampire']);
assert.ok(!await ev(p1,`JSON.stringify(localStorage).includes(${JSON.stringify(aliceCode)})`));
checks.push('Création du pseudo et affichage du code privé, quatorze héros au catalogue, seuls les personnages possédés sont affichés');
await submit(p2,'Alice navigateur');await click(p2,'recoveryContinue');
await until(p2,"document.getElementById('accountError').textContent.includes('déjà pris')");
await click(p2,'recoveryBack');await mode(p2,'restore');await value(p2,'accountCode',aliceCode);await submit(p2,'Alice navigateur');
await until(p2,"document.getElementById('accountScreen').hidden");
assert.equal(await ev(p2,"document.getElementById('combatName').textContent"),'Alice navigateur');
checks.push('Deuxième navigateur : pseudo déjà pris refusé, récupération du compte réussie');
await mode(admin,'admin');await value(admin,'accountSetupKey',await readFile(new URL('../.local-data/qa-key.txt',import.meta.url),'utf8'));
await create(admin,'dark silver');
assert.equal(await ev(admin,"document.getElementById('combatStatus').textContent"),'Admin');
await click(admin,'adminBtn');await until(admin,"document.querySelectorAll('#adminResults button').length===2");
await ev(admin,"[...document.querySelectorAll('#adminResults button')].find(b=>b.textContent.includes('Alice navigateur')).click()");
await value(admin,'giftAmount','2500');await ev(admin,"document.getElementById('giftForm').requestSubmit()");
await until(admin,"document.getElementById('adminMessage').textContent.includes('données')");
await reload(p2);assert.equal(await ev(p2,"document.querySelector('[data-coins]').textContent").then(s=>Number(s.replace(/\s/g,''))),2500);
assert.match(await ev(p2,"document.getElementById('coinNoticeList').textContent"),/donné 2\s500/);
await reload(p2);assert.equal(await ev(p2,"document.getElementById('coinNotice').hidden"),false);
await click(p2,'coinNoticeAck');await until(p2,"document.getElementById('coinNotice').hidden");
await reload(p1);assert.equal(await ev(p1,"document.getElementById('coinNotice').hidden"),true);
checks.push('Notification de don conservée après actualisation, lecture partagée entre ordinateurs');
checks.push('Admin protégé, recherche globale, don visible sur un autre navigateur');
await value(admin,'giftAmount','600');await click(admin,'adminRemove');
await until(admin,"document.getElementById('adminMessage').textContent.includes('retirées')");
await reload(p2);assert.equal(await ev(p2,"document.querySelector('[data-coins]').textContent").then(s=>Number(s.replace(/\s/g,''))),1900);
assert.match(await ev(p2,"document.getElementById('coinNoticeList').textContent"),/retiré 600/);
await click(p2,'coinNoticeAck');await until(p2,"document.getElementById('coinNotice').hidden");
await value(admin,'giftAmount','1901');await click(admin,'adminRemove');
await until(admin,"document.getElementById('adminMessage').textContent.includes('pas assez')");
await value(admin,'giftAmount','8100');await click(admin,'adminGive');
await until(admin,"document.getElementById('adminMessage').textContent.includes('données')");
await reload(p2);assert.match(await ev(p2,"document.getElementById('coinNoticeList').textContent"),/donné 8\s100/);
await click(p2,'shopBtn');
for(const [hero,price] of [['allmight',4500],['dobby',7500],['voldemort',700000]])assert.equal(await ev(p2,`document.getElementById('buy-${hero}').textContent`).then(s=>Number(s.replace(/[^0-9]/g,''))),price);
await click(p2,'buy-dobby');
await until(p2,"document.getElementById('buy-dobby').textContent.includes('Débloqué')");
assert.equal(await ev(p2,"document.querySelector('[data-coins]').textContent").then(s=>Number(s.replace(/\s/g,''))),2500);
await click(p2,'shopClose');await reload(p2);
assert.equal(await ev(p2,"document.querySelector('[data-hero=dobby]').getAttribute('aria-pressed')"),'true');
assert.equal(await ev(p2,"document.querySelectorAll('.hero-choice:not([hidden])').length"),4);
checks.push('Retrait via le bouton admin synchronisé, solde insuffisant refusé, Dobby acheté à 7 500 et conservé après actualisation');

await click(admin,'adminClose');await click(admin,'shopBtn');await click(admin,'buy-dobby');await until(admin,"document.getElementById('buy-dobby').textContent.includes('Débloqué')");await click(admin,'buy-allmight');await until(admin,"document.getElementById('buy-allmight').textContent.includes('Débloqué')");await click(admin,'buy-jedi');
await until(admin,"document.getElementById('buy-jedi').textContent.includes('Débloqué')");
assert.equal(await ev(admin,"document.querySelector('[data-coins]').textContent"),'0');
await click(admin,'shopClose');
checks.push('All Might et Jedi gratuits pour dark silver, promotions affichées aux joueurs');
await click(p2,'shopBtn');await click(p2,'buy-batman');await until(p2,"document.getElementById('buy-batman').textContent.includes('Débloqué')");
assert.equal(await ev(p2,"document.querySelector('[data-coins]').textContent").then(s=>Number(s.replace(/\s/g,''))),1000);
await value(p2,'upgradeHero','batman');await ev(p2,"document.getElementById('upgradeHero').dispatchEvent(new Event('change'))");
// Lose the response after the server commits the upgrade, then retry the same action.
await call('Fetch.enable',{patterns:[{urlPattern:'*/api/upgrade',requestStage:'Response'}]},p2);
const upgradeMark=events.length;await click(p2,'upgrade-attack');
let upgradeResponse;for(let i=0;i<100;i++){upgradeResponse=events.slice(upgradeMark).find(e=>e.sessionId===p2&&e.method==='Fetch.requestPaused');if(upgradeResponse)break;await delay(30);}
assert.ok(upgradeResponse,'Intercepted committed upgrade response');
await call('Fetch.fulfillRequest',{requestId:upgradeResponse.params.requestId,responseCode:503,responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from(JSON.stringify({error:'Réponse perdue : réessaie.'})).toString('base64')},p2);
await call('Fetch.disable',{},p2);await until(p2,"document.getElementById('shopMessage').textContent.includes('Réponse perdue')");
await click(p2,'upgrade-attack');await until(p2,"document.getElementById('level-attack').textContent==='1 / 10'");
await click(p2,'shopClose');await delay(600);await reload(p1);
assert.equal(await ev(p1,"document.querySelector('[data-coins]').textContent").then(s=>Number(s.replace(/\s/g,''))),910);
assert.equal(await ev(p1,"document.querySelector('[data-hero=batman]').getAttribute('aria-pressed')"),'true');
const individual=(await json(p1,'session')).data.account.profile.heroUpgrades;assert.equal(individual.batman.attack,1);assert.equal(individual.dobby.attack,0);assert.equal(individual.bat.attack,0);
checks.push('Achat Batman à 1500, amélioration payée une seule fois après erreur 503, synchronisation des pièces et du héros');
await click(p1,'startBtn');await until(p1,"!document.getElementById('hud').hidden");await delay(2700);
const before=await ev(p1,"document.getElementById('arena').toDataURL()");
await call('Input.dispatchKeyEvent',{type:'keyDown',key:'d',code:'KeyD'},p1);await delay(250);await call('Input.dispatchKeyEvent',{type:'keyUp',key:'d',code:'KeyD'},p1);
await call('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space'},p1);await call('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space'},p1);await delay(150);
assert.notEqual(await ev(p1,"document.getElementById('arena').toDataURL()"),before);
await mkdir(new URL('../.local-data/screenshots/',import.meta.url),{recursive:true});
await writeFile(new URL('../.local-data/screenshots/duel.png',import.meta.url),Buffer.from((await call('Page.captureScreenshot',{format:'png'},p1)).data,'base64'));
await click(p1,'pauseBtn');await click(p1,'menuBtn');
checks.push('Duel CPU rendu, déplacement et saut fonctionnels');
await click(p1,'tournamentBtn');await click(p1,'tourPlay');await until(p1,"!document.getElementById('hud').hidden");
await click(p1,'pauseBtn');await click(p1,'menuBtn');await reload(p1);
assert.match(await ev(p1,"document.getElementById('tournamentBtn').textContent"),/Reprendre/);
checks.push('Tournoi préservé en revenant au menu puis en actualisant');
// DevTools controls the end of test matches; no hooks are added to the shipped game.
const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
const frameLine=html.split('\n').findIndex(line=>line.startsWith('function frame('));assert.ok(frameLine>0);
async function finishRound(p,offline=false){
 await call('Debugger.enable',{},p);
 const mark=events.length;
 const {breakpointId}=await call('Debugger.setBreakpointByUrl',{url:origin+'/',lineNumber:frameLine,condition:"state==='playing'"},p);
 let paused;for(let i=0;i<100;i++){paused=events.slice(mark).find(e=>e.sessionId===p&&e.method==='Debugger.paused');if(paused)break;await delay(30);}assert.ok(paused,'Paused inside game frame');
 if(offline)await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0},p);
 const r=await call('Debugger.evaluateOnCallFrame',{callFrameId:paused.params.callFrames[0].callFrameId,expression:'cpu.lives=0;player.lives=3;finish();'},p);
 assert.ok(!r.exceptionDetails,'Forced match finish should work');
 await call('Debugger.removeBreakpoint',{breakpointId},p);await call('Debugger.resume',{},p);await call('Debugger.disable',{},p);
}
await click(p1,'tournamentBtn');await click(p1,'tourPlay');await until(p1,"!document.getElementById('hud').hidden");
assert.match(await ev(p1,"document.getElementById('cpuName').textContent"),/CPU 2$/);
await finishRound(p1,true);await until(p1,"!document.getElementById('resultRetry').hidden");
assert.equal(await ev(p1,"document.getElementById('againBtn').disabled"),true);
await call('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:0,uploadThroughput:0},p1);
await until(p1,"!document.getElementById('againBtn').disabled&&document.getElementById('againBtn').textContent==='Tour suivant'");
checks.push('Résultat conservé pendant une coupure Internet puis enregistré sans double paiement');
for(let round=1;round<5;round++){
 await click(p1,'againBtn');await click(p1,'tourPlay');await until(p1,"!document.getElementById('hud').hidden");
 assert.match(await ev(p1,"document.getElementById('cpuName').textContent"),new RegExp('CPU '+[2,3,12,14,17][round]+'$'));
 await finishRound(p1);await until(p1,"!document.getElementById('againBtn').disabled");
}
assert.match(await ev(p1,"document.getElementById('resultText').textContent"),/\+1000/);
await click(p1,'resultMenuBtn');await reload(p2);
assert.equal(await ev(p2,"document.getElementById('combatWins').textContent"),'1');
await click(p2,'leaderboardBtn');await until(p2,"document.querySelectorAll('#leaderboardRows tr').length===2");
assert.match(await ev(p2,"document.querySelector('#leaderboardRows tr').textContent"),/Alice navigateur1/);
await click(p2,'leaderboardClose');
checks.push('Cinq tours : 1000 pièces, victoire persistante et top 10 partagé');
assert.equal(await ev(p2,"document.getElementById('combatTournamentCoins').textContent.replace(/[^0-9]/g,'')"),'1000');
assert.equal(await ev(p2,"document.getElementById('combatSurvivalCoins').textContent"),'0');
await call('Emulation.setDeviceMetricsOverride',{width:320,height:740,deviceScaleFactor:1,mobile:true},p2);
await click(p2,'accountBtn');await mode(p2,'create');await submit(p2,'Petit écran');
await until(p2,"!document.getElementById('recoveryPanel').hidden");
assert.ok(await ev(p2,"document.querySelector('.account-dialog').scrollWidth<=document.querySelector('.account-dialog').clientWidth+1"));
await writeFile(new URL('../.local-data/screenshots/account-mobile.png',import.meta.url),Buffer.from((await call('Page.captureScreenshot',{format:'png'},p2)).data,'base64'));
await click(p2,'accountCancel');
checks.push('Création de compte lisible sur écran de 320 pixels');
await call('Emulation.setDeviceMetricsOverride',{width:1440,height:960,deviceScaleFactor:1,mobile:false},p2);
await click(p2,'refreshGameBtn');await until(p2,"document.getElementById('accountScreen').hidden&&document.getElementById('combatWins').textContent==='1'&&!document.getElementById('refreshGameBtn').disabled");
assert.equal(await ev(p2,'typeof window.qa'),'undefined');assert.deepEqual(errors,[]);
checks.push('Actualisation conserve le compte ; aucune exception JavaScript ni fonction de test publiée');
// The two new modes use the same rendered UI in the online build.
await call('Page.bringToFront',{},p1);await click(p1,'localBtn');
await until(p1,"!document.getElementById('localScreen').hidden");
await value(p1,'localHero1','bat');await value(p1,'localHero2','vampire');await click(p1,'localPlay');
assert.match(await ev(p1,"document.getElementById('playerName').textContent"),/^J1/);
assert.match(await ev(p1,"document.getElementById('cpuName').textContent"),/SLAD \/ J2/);
await click(p1,'pauseBtn');await click(p1,'menuBtn');
assert.equal(await ev(p1,"document.querySelectorAll('.promo-ribbon').length"),8);
checks.push('Duel local disponible dans la version serveur avec deux choix et les huit rubans de promotion');
const survivalBefore=(await json(p1,'session')).data.account.profile.coins;
await click(p1,'survivalBtn');await until(p1,"!document.getElementById('survivalHud').hidden");
assert.match(await ev(p1,"document.getElementById('matchMode').textContent"),/SURVIE · 1 VIE/);
await call('Debugger.enable',{},p1);const survivalMark=events.length;
const {breakpointId:survivalBreakpoint}=await call('Debugger.setBreakpointByUrl',{url:origin+'/',lineNumber:frameLine,condition:"state==='playing'&&gameMode==='survival'"},p1);
let survivalPaused;for(let i=0;i<100;i++){survivalPaused=events.slice(survivalMark).find(e=>e.sessionId===p1&&e.method==='Debugger.paused');if(survivalPaused)break;await delay(30);}assert.ok(survivalPaused);
const protectedTest=await call('Debugger.evaluateOnCallFrame',{callFrameId:survivalPaused.params.callFrames[0].callFrameId,expression:'player.invuln=100;'},p1);assert.ok(!protectedTest.exceptionDetails);
await call('Debugger.removeBreakpoint',{breakpointId:survivalBreakpoint},p1);await call('Debugger.resume',{},p1);await call('Debugger.disable',{},p1);
await call('Fetch.enable',{patterns:[{urlPattern:'*/api/survival/claim',requestStage:'Response'}]},p1);
const paymentMark=events.length;
let payment;for(let i=0;i<400;i++){payment=events.slice(paymentMark).find(e=>e.sessionId===p1&&e.method==='Fetch.requestPaused');if(payment)break;await delay(100);}assert.ok(payment,'First reward after ten actual seconds of active combat');
await call('Fetch.fulfillRequest',{requestId:payment.params.requestId,responseCode:503,responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from(JSON.stringify({error:'Réponse perdue de survie.'})).toString('base64')},p1);
await call('Fetch.disable',{},p1);await until(p1,"document.getElementById('survivalStatus').textContent.includes('Réponse perdue')");
await click(p1,'pauseBtn');
await writeFile(new URL('../.local-data/screenshots/survival.png',import.meta.url),Buffer.from((await call('Page.captureScreenshot',{format:'png'},p1)).data,'base64'));
assert.equal((await json(p1,'session')).data.account.profile.coins,survivalBefore+100);
await reload(p1);await until(p1,"!Object.keys(sessionStorage).some(k=>k.startsWith('skybound-survival-pending-v1:'))");
assert.equal((await json(p1,'session')).data.account.profile.coins,survivalBefore+100);
await reload(p2);assert.equal((await json(p2,'session')).data.account.profile.coins,survivalBefore+100);
checks.push('Survie réelle : 100 pièces après dix secondes, réponse perdue puis actualisation sans double crédit, solde partagé');
for(const p of [p1,p2]){
 assert.equal(Number(await ev(p,"document.getElementById('combatCoins').textContent.replace(/[^0-9]/g,'')")),survivalBefore+100);
 assert.equal(Number(await ev(p,"document.getElementById('combatSurvivalCoins').textContent.replace(/[^0-9]/g,'')")),100);
 assert.equal(Number(await ev(p,"document.getElementById('combatTournamentCoins').textContent.replace(/[^0-9]/g,'')")),1000);
 assert.equal(await ev(p,"document.getElementById('combatEarningsNote').hidden"),true);
}
checks.push('Carte de combat : solde, 100 pièces de survie et 1000 de tournoi identiques sur deux navigateurs après actualisation et réponse perdue');



// Restricted privileges and personal cards are exercised through the real UI.
const sub=await page(),subCode=await create(sub,'xX_Shadowfall_Xx');
assert.equal(await ev(sub,"document.getElementById('combatStatus').textContent"),'Sous-admin');
assert.equal(await ev(sub,"document.getElementById('adminBtn').hidden"),true);
await value(sub,'battleCardSelect','ice');await ev(sub,"document.getElementById('battleCardSelect').dispatchEvent(new Event('change'))");
await until(sub,"document.getElementById('combatCard').dataset.rank==='ice'&&!document.getElementById('battleCardSelect').disabled");
await reload(sub);assert.equal(await ev(sub,"document.getElementById('combatCard').dataset.rank"),'ice');assert.equal(await ev(sub,"document.getElementById('combatWins').textContent"),'0');
const frost=await ev(sub,"({blur:getComputedStyle(document.querySelector('.menu-content')).backdropFilter,background:getComputedStyle(document.querySelector('.menu-content')).backgroundImage})");assert.match(frost.blur,/blur\(13px\)/);assert.match(frost.background,/gradient/);
await ev(sub,"document.getElementById('combatCard').scrollIntoView({block:'center'})");
await writeFile(new URL('../.local-data/screenshots/subadmin-ice.png',import.meta.url),Buffer.from((await call('Page.captureScreenshot',{format:'png'},sub)).data,'base64'));
checks.push('Sous-admin reconnu : choix Glace conservé après actualisation, zéro tournoi, menu en glace floutée');
await click(sub,'shopBtn');
assert.equal(await ev(sub,"document.getElementById('buy-voldemort').disabled"),true);assert.match(await ev(sub,"document.getElementById('buy-voldemort').textContent"),/750\s000/);
assert.match(await ev(sub,"document.getElementById('price-astro').textContent"),/Gratuit · Sous-admin/);
await click(sub,'buy-astro');await until(sub,"document.getElementById('buy-astro').textContent.includes('Débloqué')");
await value(sub,'upgradeHero','astro');await ev(sub,"document.getElementById('upgradeHero').dispatchEvent(new Event('change'))");await click(sub,'upgrade-attack');await until(sub,"document.getElementById('level-attack').textContent==='1 / 10'&&!document.getElementById('upgrade-attack').disabled");
assert.equal((await json(sub,'session')).data.account.profile.coins,0);await click(sub,'shopClose');
checks.push('Sous-admin : Astro et son amélioration gratuits, Voldemort payant et panneau des dons absent');
await value(admin,'battleCardSelect','volcano');await ev(admin,"document.getElementById('battleCardSelect').dispatchEvent(new Event('change'))");await until(admin,"document.getElementById('combatCard').dataset.rank==='volcano'&&!document.getElementById('battleCardSelect').disabled");
await click(admin,'adminBtn');await until(admin,"document.querySelectorAll('#adminResults button').length===3");
await ev(admin,"[...document.querySelectorAll('#adminResults button')].find(b=>b.textContent.includes('Alice navigateur')).click()");
await value(admin,'adminCardSelect','pro');await click(admin,'adminCardGive');await until(admin,"document.getElementById('adminMessage').textContent.includes('Carte Pro offerte')&&!document.getElementById('adminCardGive').disabled");
await reload(p2);assert.equal(await ev(p2,"document.getElementById('combatCard').dataset.rank"),'pro');assert.equal(await ev(p2,"document.getElementById('combatWins').textContent"),'1');assert.equal(Number(await ev(p2,"document.getElementById('combatCoins').textContent.replace(/[^0-9]/g,'')")),survivalBefore+100);assert.match(await ev(p2,"document.getElementById('combatRankThreshold').textContent"),/Offerte/);
checks.push('Admin : choix Volcan et carte Pro offerte à Alice, reçue sur un autre navigateur sans changer pièces ou victoires');
assert.match(await ev(p2,"document.getElementById('christmasGift').textContent"),/25\s000/);
await click(p2,'shopBtn');for(const [hero,price] of [['astro',600],['trickster',4500],['reindeer',6000],['nutcracker',1800],['santa',60000]]){assert.equal(Number(await ev(p2,`document.getElementById('buy-${hero}').textContent.replace(/[^0-9]/g,'')`)),price);assert.match(await ev(p2,`document.getElementById('price-${hero}').textContent`),/−40 %/);}
assert.match(await ev(p2,"document.querySelector('.holiday-banner').textContent"),/Collection Noël −40 %/);
await ev(p2,"document.getElementById('buy-astro').scrollIntoView({block:'center'})");
await writeFile(new URL('../.local-data/screenshots/ice-shop.png',import.meta.url),Buffer.from((await call('Page.captureScreenshot',{format:'png'},p2)).data,'base64'));
await click(p2,'shopClose');await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true},p2);await ev(p2,"document.getElementById('battleCardControls').scrollIntoView({block:'center'})");
assert.ok(await ev(p2,"document.getElementById('battleCardControls').scrollWidth<=document.getElementById('battleCardControls').clientWidth+1"));
await writeFile(new URL('../.local-data/screenshots/ice-card-mobile.png',import.meta.url),Buffer.from((await call('Page.captureScreenshot',{format:'png'},p2)).data,'base64'));
checks.push('Cadeau à 25 000, cinq prix Noël à −40 %, nouveau sélecteur lisible sur mobile');

assert.deepEqual(errors,[]);
await writeFile(new URL('../.local-data/browser-results.json',import.meta.url),JSON.stringify({checks,errors},null,2));
console.log(JSON.stringify({passed:checks.length,checks},null,2));
await call('Browser.close');ws.close();
