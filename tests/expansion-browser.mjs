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
async function until(p,expression){for(let i=0;i<350;i++){if(await ev(p,expression))return;await delay(100);}throw Error('Timed out: '+expression);}
async function click(p,id){return ev(p,`document.getElementById(${JSON.stringify(id)}).click()`);}
async function value(p,id,value){return ev(p,`document.getElementById(${JSON.stringify(id)}).value=${JSON.stringify(value)}`);}
async function mode(p,value){await ev(p,`document.getElementById('accountMode').value=${JSON.stringify(value)};document.getElementById('accountMode').dispatchEvent(new Event('change'))`);}
async function page(){
 const {browserContextId}=await call('Target.createBrowserContext');
 const {targetId}=await call('Target.createTarget',{url:'about:blank',browserContextId});
 const {sessionId:p}=await call('Target.attachToTarget',{targetId,flatten:true});
 await call('Page.enable',{},p);await call('Page.bringToFront',{},p);await call('Runtime.enable',{},p);await call('Network.enable',{},p);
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

const testName='Quêtes '+Date.now(),p=await page(),recovery=await create(p,testName);await click(p,'startBtn');
const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8'),lineNumber=html.split('\n').findIndex(l=>l.startsWith('function frame('));await call('Debugger.enable',{},p);const mark=events.length;
const {breakpointId}=await call('Debugger.setBreakpointByUrl',{url:origin+'/',lineNumber,condition:"state==='playing'"},p);
let paused;for(let i=0;i<100;i++){paused=events.slice(mark).find(e=>e.sessionId===p&&e.method==='Debugger.paused');if(paused)break;await delay(30);}assert.ok(paused);
const injected=await call('Debugger.evaluateOnCallFrame',{callFrameId:paused.params.callFrames[0].callFrameId,returnByValue:true,expression:"window.__arena={run:code=>eval(code)};state='paused';true"},p);assert.ok(!injected.exceptionDetails);
await call('Debugger.removeBreakpoint',{breakpointId},p);await call('Debugger.resume',{},p);await call('Debugger.disable',{},p);
const run=code=>ev(p,'window.__arena.run('+JSON.stringify(code)+')');
await delay(2000);await run("(async()=>{await expansionMatch.starting;expansionMatch.stats.hits=10;await flushQuestProgress();})()");
assert.equal(await run('profile.expansion.daily.stats.hits'),10);checks.push('Progression réelle envoyée au serveur');
await run("menu();openExtra('questScreen','questClose')");await ev(p,"document.querySelector('[data-quest=hits]').click()");await until(p,"document.getElementById('questMessage').textContent.includes('100')");assert.equal((await json(p,'session')).data.account.profile.coins,100);checks.push('Bouton de quête : récompense enregistrée');
await run("closeExtra();selectedHero='vampire';openTournament()");await click(p,'tourPlay');await until(p,"document.getElementById('tournamentScreen').hidden");await run("cpu.lives=0;countdown=0;replayDone=true;finish()");await until(p,"document.getElementById('resultMenuBtn').disabled===false");await until(p,"document.getElementById('resultText').textContent.includes('Prochain')||document.getElementById('resultText').textContent.includes('qualifi')");
await run("menu();openExtra('questScreen','questClose')");await ev(p,"document.querySelector('[data-quest=slad]').click()");await until(p,"document.getElementById('questMessage').textContent.includes('500')");assert.equal((await json(p,'session')).data.account.profile.coins,600);checks.push('Victoire avec Slad : 500 pièces dans les quêtes');
await run("closeExtra();openShop();changeCosmetic('buy',{item:'frost'})");assert.equal((await json(p,'session')).data.account.profile.coins,200);assert.equal(await run('profile.expansion.equipped.effect'),'frost');checks.push('Effet de glace acheté et équipé pour 400 pièces');
await run('closeShop()');await reload(p);assert.equal((await json(p,'session')).data.account.profile.expansion.equipped.effect,'frost');
const p2=await page();await mode(p2,'restore');await value(p2,'accountCode',recovery);await submit(p2,testName);await until(p2,"document.getElementById('accountScreen').hidden");const account=(await json(p2,'session')).data.account;assert.equal(account.profile.coins,200);assert.equal(account.profile.expansion.equipped.effect,'frost');assert.deepEqual(account.profile.expansion.daily.claimed,['hits','slad']);checks.push('Actualisation et autre ordinateur : pièces, quêtes et équipement retrouvés');
assert.deepEqual(errors,[]);await writeFile(new URL('../.local-data/expansion-browser-results.json',import.meta.url),JSON.stringify({checks,errors},null,2));console.log(JSON.stringify({passed:checks.length,checks},null,2));ws.close();
