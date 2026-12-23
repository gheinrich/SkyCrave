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

const p1=await page(),admin=await page();const recovery=await create(p1,'Ami promu');
await mode(admin,'admin');await value(admin,'accountSetupKey',await readFile(new URL('../.local-data/qa-key.txt',import.meta.url),'utf8'));await create(admin,'dark silver');
await click(admin,'adminBtn');await until(admin,"document.querySelectorAll('#adminResults button').length===2");
async function target(){await ev(admin,"[...document.querySelectorAll('#adminResults button')].find(b=>b.textContent.includes('Ami promu')).click()");}
async function promote(role){await target();await value(admin,'adminRoleSelect',role);await ev(admin,"document.getElementById('adminRoleSelect').dispatchEvent(new Event('change'))");await click(admin,'adminPromote');await until(admin,"document.getElementById('adminMessage').textContent.includes('maintenant')&&!document.getElementById('adminSearch').disabled");}
await promote('senior');await reload(p1);assert.equal(await ev(p1,"document.getElementById('combatStatus').textContent"),'Senior');assert.equal(await ev(p1,"document.getElementById('adminBtn').hidden"),true);
await value(p1,'battleCardSelect','volcano');await ev(p1,"document.getElementById('battleCardSelect').dispatchEvent(new Event('change'))");await until(p1,"document.getElementById('combatCard').dataset.rank==='volcano'");checks.push('Promotion Senior enregistrée par l’admin, statut et cartes libres reçus sur un autre navigateur');
await click(p1,'shopBtn');await click(p1,'buy-nutcracker');await until(p1,"document.getElementById('buy-nutcracker').textContent.includes('Débloqué')");
await value(p1,'upgradeHero','nutcracker');await ev(p1,"document.getElementById('upgradeHero').dispatchEvent(new Event('change'))");
for(let n=1;n<=4;n++){await click(p1,'upgrade-attack');await until(p1,`document.getElementById('level-attack').textContent==='${n} / 10'`);}
assert.match(await ev(p1,"document.getElementById('upgrade-attack').textContent"),/450/);assert.equal(await ev(p1,"document.getElementById('upgrade-attack').disabled"),true);assert.equal(await ev(p1,"document.getElementById('combatCoins').textContent"),'0');checks.push('Achat gratuit après promo et quatre améliorations gratuites, cinquième payante');
await promote('subadmin');await reload(p1);assert.equal(await ev(p1,"document.getElementById('combatStatus').textContent"),'Sous-admin');
await promote('admin');await reload(p1);assert.equal(await ev(p1,"document.getElementById('adminBtn').hidden"),false);await click(p1,'shopBtn');await click(p1,'buy-voldemort');await until(p1,"document.getElementById('buy-voldemort').textContent.includes('Débloqué')");assert.equal(await ev(p1,"document.getElementById('combatCoins').textContent"),'0');checks.push('Sous-admin puis Admin : accès mis à jour et Voldemort gratuit pour le nouvel Admin');
const p2=await page();await mode(p2,'restore');await value(p2,'accountCode',recovery);await submit(p2,'Ami promu');await until(p2,"document.getElementById('accountScreen').hidden");assert.equal(await ev(p2,"document.getElementById('combatStatus').textContent"),'Admin');checks.push('Rang Admin conservé après récupération du compte');
assert.match(await ev(p2,"document.getElementById('giftHours').textContent"),/^\d{2,}$/);const before=await ev(p2,"document.getElementById('giftCountdown').textContent");await delay(1100);assert.notEqual(await ev(p2,"document.getElementById('giftCountdown').textContent"),before);checks.push('Horloge serveur : compte à rebours visible et actualisé chaque seconde');
assert.deepEqual(errors,[]);await writeFile(new URL('../.local-data/promotions-browser-results.json',import.meta.url),JSON.stringify({checks,errors},null,2));console.log(JSON.stringify({passed:checks.length,checks},null,2));ws.close();
