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

const p=await page(),recovery=await create(p,'Chasseur de bonus');await click(p,'tournamentBtn');await click(p,'tourPlay');await until(p,"document.getElementById('tournamentScreen').hidden&&document.getElementById('app').classList.contains('playing')");
const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8'),lineNumber=html.split('\n').findIndex(l=>l.startsWith('function frame('));await call('Debugger.enable',{},p);const mark=events.length;
const {breakpointId}=await call('Debugger.setBreakpointByUrl',{url:origin+'/',lineNumber,condition:"state==='playing'"},p);
let paused;for(let i=0;i<100;i++){paused=events.slice(mark).find(e=>e.sessionId===p&&e.method==='Debugger.paused');if(paused)break;await delay(30);}assert.ok(paused);
const r=await call('Debugger.evaluateOnCallFrame',{callFrameId:paused.params.callFrames[0].callFrameId,returnByValue:true,expression:`(()=>{
 // Only this isolated test page keeps the fighters idle while the real bonus clock runs.
 computerInput=()=>({});window.bonusQA={get:()=>({time:battleBonuses.time,item:battleBonuses.pickup}),collect:()=>{const item=battleBonuses.pickup;player.x=item.x;player.y=platforms.filter(p=>item.x>=p.x&&item.x<=p.x+p.w&&p.y>item.y).sort((a,b)=>a.y-b.y)[0].y;return collectBattleBonus();}};return true;
})()`},p);assert.ok(!r.exceptionDetails);await call('Debugger.removeBreakpoint',{breakpointId},p);await call('Debugger.resume',{},p);await call('Debugger.disable',{},p);
await until(p,'bonusQA.get().item?.kind===\'champion\'');assert.ok((await ev(p,'bonusQA.get()')).time>=20);checks.push('Vrai combat : bonus légendaire reçu du serveur après vingt secondes actives');
let intercepted=false;ws.addEventListener('message',async e=>{const m=JSON.parse(e.data);if(m.method!=='Fetch.requestPaused'||m.sessionId!==p)return;const q=m.params;if(!intercepted&&q.request.url.endsWith('/api/tournament/result')){intercepted=true;await call('Fetch.fulfillRequest',{requestId:q.requestId,responseCode:503,responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from(JSON.stringify({error:'Coupure simulée après sauvegarde'})).toString('base64')},p);}else await call('Fetch.continueRequest',{requestId:q.requestId},p);});
await call('Fetch.enable',{patterns:[{urlPattern:'*/api/tournament/result',requestStage:'Response'}]},p);
assert.equal(await ev(p,'bonusQA.collect()'),true);await until(p,"!document.getElementById('resultRetry').hidden");
let session=(await json(p,'session')).data;assert.equal(session.account.profile.coins,1000);assert.equal(session.account.profile.tournamentsWon,1);checks.push('Ramassage : victoire immédiate et versement sauvegardé malgré une réponse perdue');
await call('Fetch.disable',{},p);await click(p,'resultRetry');await until(p,"document.getElementById('resultText').textContent.includes('Bonus légendaire')");session=(await json(p,'session')).data;assert.equal(session.account.profile.coins,1000);assert.equal(session.account.profile.tournamentsWon,1);checks.push('Nouvelle tentative : pas de deuxième versement ni deuxième victoire');
await click(p,'resultMenuBtn');await reload(p);assert.equal(await ev(p,"document.getElementById('combatWins').textContent"),'1');assert.equal(await ev(p,"document.getElementById('combatTournamentsPlayed').textContent"),'1');
const p2=await page();await mode(p2,'restore');await value(p2,'accountCode',recovery);await submit(p2,'Chasseur de bonus');await until(p2,"document.getElementById('accountScreen').hidden");assert.equal(await ev(p2,"document.getElementById('combatWins').textContent"),'1');assert.equal((await json(p2,'session')).data.account.profile.coins,1000);checks.push('Une victoire, une participation et 1000 pièces après actualisation et récupération du compte');
assert.deepEqual(errors,[]);await writeFile(new URL('../.local-data/bonuses-browser-results.json',import.meta.url),JSON.stringify({checks,errors},null,2));console.log(JSON.stringify({passed:checks.length,checks},null,2));ws.close();
