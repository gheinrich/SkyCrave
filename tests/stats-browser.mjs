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

const p1=await page();const code=await create(p1,'Champion serveur');
for(let n=0;n<19;n++){
 const start=await json(p1,'tournament/start',{hero:'bat',operationId:crypto.randomUUID()});assert.equal(start.status,200);const run=start.data.account.profile.run;
 for(let round=0;round<5;round++)assert.equal((await json(p1,'tournament/result',{runId:run.id,round,outcome:'win',operationId:crypto.randomUUID()})).status,200);
}
await reload(p1);assert.equal(await ev(p1,"document.getElementById('combatWins').textContent"),'19');assert.equal(await ev(p1,"document.getElementById('combatCard').dataset.rank"),'ice');checks.push('Dix-neuf victoires sauvegardées : carte Glace');
await click(p1,'tournamentBtn');
for(let round=0;round<5;round++){
 await click(p1,'tourPlay');await until(p1,"!document.getElementById('hud').hidden");await finishRound(p1);await until(p1,"!document.getElementById('againBtn').disabled");
 if(round<4)await click(p1,'againBtn');
}
await until(p1,"document.getElementById('combatWins').textContent==='20'");assert.equal(await ev(p1,"document.getElementById('combatCard').dataset.rank"),'pro');checks.push('Vingtième tournoi : Pro attribuée sans actualisation');
await click(p1,'resultMenuBtn');await reload(p1);assert.equal(await ev(p1,"document.getElementById('combatCard').dataset.rank"),'pro');
assert.equal(Number(await ev(p1,"document.getElementById('combatTournamentCoins').textContent.replace(/[^0-9]/g,'')")),20000);checks.push('Actualisation : Pro et 20 000 pièces de tournoi préservés');

assert.equal(await ev(p1,"document.getElementById('combatTournamentsPlayed').textContent"),'20');
await call('Fetch.enable',{patterns:[{urlPattern:'*/api/survival/start',requestStage:'Response'}]},p1);
const startMark=events.length;await click(p1,'survivalBtn');let intercepted;
for(let i=0;i<100;i++){intercepted=events.slice(startMark).find(e=>e.sessionId===p1&&e.method==='Fetch.requestPaused');if(intercepted)break;await delay(50);}assert.ok(intercepted);
await call('Fetch.fulfillRequest',{requestId:intercepted.params.requestId,responseCode:503,responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from(JSON.stringify({error:'Réponse perdue après sauvegarde'})).toString('base64')},p1);
await call('Fetch.disable',{},p1);await until(p1,"document.getElementById('survivalStatus').textContent.includes('Réponse perdue')");
assert.equal((await json(p1,'session')).data.account.profile.survivalGamesPlayed,1);
await click(p1,'survivalBtn');await until(p1,"!document.getElementById('survivalHud').hidden");assert.equal((await json(p1,'session')).data.account.profile.survivalGamesPlayed,1);
await reload(p1);assert.equal(await ev(p1,"document.getElementById('combatSurvivalPlayed').textContent"),'1');
checks.push('Survie : réponse perdue après sauvegarde, nouvelle tentative sans double comptage, actualisation persistante');

const p2=await page();await mode(p2,'restore');await value(p2,'accountCode',code);await submit(p2,'Champion serveur');await until(p2,"document.getElementById('accountScreen').hidden");assert.equal(await ev(p2,"document.getElementById('combatCard').dataset.rank"),'pro');assert.equal(await ev(p2,"document.getElementById('combatName').textContent"),'Champion serveur');checks.push('Compte retrouvé dans un second navigateur : même carte débloquée');
for(const p of [p1,p2]){assert.equal(await ev(p,"document.getElementById('combatTournamentsPlayed').textContent"),'20');assert.equal(await ev(p,"document.getElementById('combatSurvivalPlayed').textContent"),'1');assert.equal(await ev(p,"document.getElementById('combatMatchesNote').hidden"),true);}checks.push('Nouveaux compteurs identiques sur deux navigateurs');
assert.deepEqual(errors,[]);await writeFile(new URL('../.local-data/stats-browser-results.json',import.meta.url),JSON.stringify({checks,errors},null,2));console.log(JSON.stringify({passed:checks.length,checks},null,2));await call('Browser.close');ws.close();
