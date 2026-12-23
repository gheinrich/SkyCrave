import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID,randomBytes} from 'node:crypto';
import {PGlite} from '@electric-sql/pglite';
import {createHandler} from '../server/api.mjs';
import {parisDay,questsForDay,mutateExpansion,normalizeExpansion,COSMETICS} from '../server/arena-data.mjs';
test('Quêtes quotidiennes et vestiaire avec comptes partagés',async t=>{
 const db=new PGlite();t.after(()=>db.close());for(const name of ['20261221_accounts','20261222_player_roles'])await db.exec(await readFile(new URL('../netlify/database/migrations/'+name+'/migration.sql',import.meta.url),'utf8'));
 let time=Date.parse('2026-12-22T10:00:00Z');const cookies={},code=randomBytes(16).toString('hex'),handler=createHandler({db,now:()=>time}),op=body=>({...body,operationId:randomUUID()});
 async function req(who,path,body){const r=await handler(new Request('https://arena.example/api/'+path,{method:body?'POST':'GET',headers:{Origin:'https://arena.example','Content-Type':'application/json',...(cookies[who]?{Cookie:cookies[who]}:{})},...(body?{body:JSON.stringify(body)}:{})}),{ip:who});if(r.headers.has('set-cookie'))cookies[who]=r.headers.get('set-cookie').split(';')[0];return {status:r.status,...await r.json()};}
 await req('a','account',{name:'Quêtes test',code});await req('b','account',{name:'Autre joueur',code});let match;
 const stats={hits:10,powers:0,kos:0,jumps:0,damage:80,survive:0};
 await t.test('Paris, trois quêtes, rotation et récompenses demandées',()=>{
  assert.equal(parisDay(Date.parse('2026-12-22T22:59:59Z')),'2026-12-22');assert.equal(parisDay(Date.parse('2026-12-22T23:00:00Z')),'2026-12-23');assert.equal(parisDay(Date.parse('2027-07-12T22:00:00Z')),'2027-07-13');
  assert.deepEqual(questsForDay('2026-12-22').map(q=>q.reward),[100,500,300]);assert.notDeepEqual(questsForDay('2026-12-23'),questsForDay('2026-12-22'));for(let i=10;i<30;i++)assert.equal(new Set(questsForDay('2026-12-'+i).map(q=>q.id)).size,3);
 });
 await t.test('Progrès cumulatifs, refus de progression impossible et comptes séparés',async()=>{
  assert.equal((await req('a','expansion/start',op({mode:'training',hero:'bat'}))).status,400);
  assert.equal((await req('a','expansion/start',op({mode:'solo',hero:'voldemort'}))).status,400);
  match=(await req('a','expansion/start',op({mode:'solo',hero:'bat'}))).matchId;
  assert.equal((await req('a','expansion/progress',op({matchId:match,stats}))).status,400);time+=3000;
  assert.equal((await req('b','expansion/progress',op({matchId:match,stats}))).status,400);
  let r=await req('a','expansion/progress',op({matchId:match,stats}));assert.equal(r.status,200);assert.equal(r.account.profile.expansion.daily.stats.hits,10);
  r=await req('a','expansion/progress',op({matchId:match,stats}));assert.equal(r.account.profile.expansion.daily.stats.hits,10);
  assert.equal((await req('a','expansion/claim',op({quest:'survive',day:'2026-12-22'}))).status,400);
 });
 await t.test('Récompense unique, requête rejouée et reprise depuis un autre ordinateur',async()=>{
  const claim=op({quest:'hits',day:'2026-12-22'});const r=await req('a','expansion/claim',claim);assert.equal(r.status,200);assert.equal(r.reward,100);
  assert.equal((await req('a','expansion/claim',claim)).account.profile.coins,100);assert.equal((await req('a','expansion/claim',op({quest:'hits',day:'2026-12-22'}))).reward,0);
  const restore=await req('c','restore',{name:'Quêtes test',code});assert.equal(restore.account.profile.coins,100);assert.ok(restore.account.profile.expansion.daily.claimed.includes('hits'));
 });
 await t.test('Victoire de Slad : 500 pièces, survie de 50 secondes : 300 pièces',async()=>{
  const run=(await req('a','tournament/start',op({hero:'vampire'}))).account.profile.run;
  const won=await req('a','tournament/result',op({runId:run.id,round:0,outcome:'win'}));assert.equal(won.account.profile.expansion.daily.stats.slad,1);
  assert.equal((await req('a','expansion/claim',op({quest:'slad',day:'2026-12-22'}))).reward,500);
  match=(await req('a','expansion/start',op({mode:'survival',hero:'bat'}))).matchId;time+=49000;
  assert.equal((await req('a','expansion/progress',op({matchId:match,stats:{...stats,survive:51}}))).status,400);time+=1000;
  assert.equal((await req('a','expansion/progress',op({matchId:match,stats:{...stats,survive:50},ended:true}))).status,200);
  const r=await req('a','expansion/claim',op({quest:'survive',day:'2026-12-22'}));assert.equal(r.reward,300);assert.equal(r.account.profile.coins,900);
 });
 await t.test('Achat authentifié, une seule déduction, équipement et restauration',async()=>{
  assert.equal((await req('a','expansion/buy',op({item:'royal',price:0}))).status,400);
  let r=await req('a','expansion/buy',op({item:'aurora',price:0}));assert.equal(r.status,200);assert.equal(r.account.profile.coins,100);assert.equal(r.account.profile.expansion.equipped.skin,'aurora');
  r=await req('a','expansion/buy',op({item:'aurora'}));assert.equal(r.account.profile.coins,100);
  assert.equal((await req('a','expansion/equip',op({item:'royal'}))).status,400);
  assert.equal((await req('a','expansion/equip',op({item:null,kind:'skin'}))).account.profile.expansion.equipped.skin,null);
  r=await req('c','session');assert.deepEqual(r.account.profile.expansion.owned,['aurora']);
 });
 await t.test('Minuit réinitialise uniquement les objectifs ; anciennes récompenses refusées',async()=>{
  time=Date.parse('2026-12-22T23:00:00Z');assert.equal((await req('a','expansion/claim',op({quest:'hits',day:'2026-12-22'}))).status,400);
  let r=await req('a','expansion/equip',op({item:'aurora'}));assert.equal(r.account.profile.expansion.daily.day,'2026-12-23');assert.deepEqual(r.account.profile.expansion.daily.claimed,[]);assert.equal(r.account.profile.coins,100);assert.equal(r.account.profile.expansion.equipped.skin,'aurora');
 });
 await t.test('Rôles, prix et données invalides',()=>{
  for(const role of ['admin','subadmin','senior']){const p={coins:0,owned:['bat']};for(const item of COSMETICS)mutateExpansion(p,'buy',{item:item.id},time,role);assert.equal(p.coins,0);assert.equal(p.expansion.owned.length,8);}
  assert.deepEqual(normalizeExpansion({owned:['unknown','aurora','aurora'],equipped:{effect:'aurora',skin:'royal'}}).equipped,{skin:null,effect:null,victory:null});
 });
});
