import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID,randomBytes} from 'node:crypto';
import {PGlite} from '@electric-sql/pglite';
import {createHandler,tournamentBonusKind} from '../server/api.mjs';
test('Bonus du tournoi : tirage et versement unique',async t=>{
 const db=new PGlite();t.after(()=>db.close());for(const name of ['20261221_accounts','20261222_player_roles'])await db.exec(await readFile(new URL('../netlify/database/migrations/'+name+'/migration.sql',import.meta.url),'utf8'));
 let time=Date.now(),roll=99;const cookies={},code=randomBytes(16).toString('hex'),handler=createHandler({db,now:()=>time,bonusRoll:()=>roll}),op=body=>({...body,operationId:randomUUID()});
 async function req(who,path,body){const r=await handler(new Request('https://arena.example/api/'+path,{method:body?'POST':'GET',headers:{Origin:'https://arena.example','Content-Type':'application/json',...(cookies[who]?{Cookie:cookies[who]}:{})},...(body?{body:JSON.stringify(body)}:{})}),{ip:who});if(r.headers.has('set-cookie'))cookies[who]=r.headers.get('set-cookie').split(';')[0];return {status:r.status,...await r.json()};}
 await req('a','account',{name:'Bonus test',code});let run,bonus;
 const draw=(tick,extra={})=>op({runId:run.id,round:run.round,bonusRoundId:run.bonusRoundId,tick,...extra});
 const win=(id)=>op({runId:run.id,round:run.round,outcome:'bonus',bonusRoundId:run.bonusRoundId,bonusId:id});
 await t.test('Poids 90 / 20 / 10 et exactement 1 % de victoires sur les 800 tickets du serveur',()=>{
  const counts={};for(let n=0;n<800;n++){const kind=tournamentBonusKind(n/8);counts[kind]=(counts[kind]||0)+1;}
  assert.deepEqual(counts,{invisible:66,shield:66,speed:66,weaken:297,damage:297,champion:8});
  assert.equal((counts.weaken+counts.damage)/counts.invisible,9);assert.equal((counts.shield+counts.speed)/counts.invisible,2);
  assert.equal(tournamentBonusKind(98.999999),'damage');assert.equal(tournamentBonusKind(99),'champion');
  for(const roll of [-1,100,NaN,Infinity])assert.throws(()=>tournamentBonusKind(roll));
 });
 await t.test('Vingt secondes, tournoi exact et une seule chance par palier',async()=>{
  run=(await req('a','tournament/start',op({hero:'bat'}))).account.profile.run;
  assert.equal((await req('a','tournament/bonus',draw(1))).status,409);time+=12400;assert.equal((await req('a','tournament/bonus',draw(1))).status,409);time+=9999;assert.equal((await req('a','tournament/bonus',draw(1))).status,409);time++;
  assert.equal((await req('a','tournament/bonus',draw(1,{runId:'wrong'}))).status,409);assert.equal((await req('a','tournament/bonus',draw(2))).status,409);assert.equal((await req('a','tournament/bonus',draw(.5))).status,400);
  const body=draw(1),r=await req('a','tournament/bonus',body);assert.equal(r.status,200);bonus=r.bonus;assert.equal(bonus.kind,'champion');roll=0;
  assert.deepEqual((await req('a','tournament/bonus',body)).bonus,bonus);assert.deepEqual((await req('a','tournament/bonus',draw(1))).bonus,bonus);
 });
 await t.test('Titre au premier tour, 1000 pièces, aucun doublon et récupération',async()=>{
  assert.equal((await req('a','tournament/result',win('fake'))).status,409);
  const claim=win(bonus.id),won=await req('a','tournament/result',claim);assert.equal(won.status,200);assert.equal(won.champion,true);assert.equal(won.bonusChampion,true);assert.equal(won.reward,1000);
  assert.equal(won.account.profile.run,null);assert.equal(won.account.profile.tournamentsWon,1);assert.equal(won.account.profile.tournamentsPlayed,1);assert.equal(won.account.profile.tournamentCoinsEarned,1000);
  assert.equal((await req('a','tournament/result',claim)).account.profile.coins,1000);assert.equal((await req('a','tournament/result',{...claim,operationId:randomUUID()})).status,409);
  const restored=await req('b','restore',{name:'Bonus test',code});assert.equal(restored.account.profile.coins,1000);assert.equal(restored.account.profile.tournamentsWon,1);
 });
 await t.test('Refus des bonus ordinaires, remplacés ou d’un ancien combat',async()=>{
  roll=0;run=(await req('a','tournament/start',op({hero:'bat'}))).account.profile.run;time+=22400;
  let r=await req('a','tournament/bonus',draw(1));assert.equal(r.bonus.kind,'invisible');assert.equal((await req('a','tournament/result',win(r.bonus.id))).status,409);
  roll=99;time+=20000;r=await req('a','tournament/bonus',draw(2));const old=r.bonus;roll=40;time+=20000;assert.equal((await req('a','tournament/bonus',draw(3))).bonus.kind,'weaken');assert.equal((await req('a','tournament/result',win(old.id))).status,409);
  const oldRun=run;run=(await req('a','tournament/start',op({hero:'bat'}))).account.profile.run;assert.notEqual(run.bonusRoundId,oldRun.bonusRoundId);assert.equal(run.bonusTick,0);
  assert.equal((await req('a','tournament/bonus',draw(1,{bonusRoundId:oldRun.bonusRoundId}))).status,409);assert.equal((await req('a','tournament/bonus',draw(1))).status,409);
 });
 await t.test('Égalité invalide le bonus ; tournoi classique conservé',async()=>{
  roll=99;time+=22400;const b=(await req('a','tournament/bonus',draw(1))).bonus;
  assert.equal((await req('a','tournament/result',op({runId:run.id,round:0,outcome:'tie'}))).reward,0);assert.equal((await req('a','tournament/result',win(b.id))).status,409);
  for(let round=0;round<5;round++){run=(await req('a','tournament/start',op({hero:'bat'}))).account.profile.run;assert.equal((await req('a','tournament/result',op({runId:run.id,round,outcome:'win'}))).status,200);}
  const p=(await req('a','session')).account.profile;assert.equal(p.coins,2000);assert.equal(p.tournamentsWon,2);assert.equal(p.tournamentsPlayed,2);
 });
});
