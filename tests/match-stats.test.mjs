import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID,randomBytes} from 'node:crypto';
import {PGlite} from '@electric-sql/pglite';
import {createHandler,freshProfile,migrateUpgrades} from '../server/api.mjs';

test('Parties de survie et tournois joués : sauvegarde et comptage unique',async t=>{
 const db=new PGlite();t.after(()=>db.close());await db.exec(await readFile(new URL('../netlify/database/migrations/20261221_accounts/migration.sql',import.meta.url),'utf8'));
 await db.exec(await readFile(new URL('../netlify/database/migrations/20261221_player_roles/migration.sql',import.meta.url),'utf8'));
 const cookies={},code=randomBytes(16).toString('hex');let time=Date.now();
 const handler=createHandler({db,now:()=>time}),op=body=>({...body,operationId:randomUUID()});
 async function req(who,path,body){
  const r=await handler(new Request('https://arena.example/api/'+path,{method:body?'POST':'GET',headers:{Origin:'https://arena.example','Content-Type':'application/json',...(cookies[who]?{Cookie:cookies[who]}:{})},...(body?{body:JSON.stringify(body)}:{})}),{ip:who});
  if(r.headers.has('set-cookie'))cookies[who]=r.headers.get('set-cookie').split(';')[0];return {status:r.status,...await r.json()};
 }
 const created=await req('a','account',{name:'Compteur',code});
 await t.test('Nouveau profil et migration explicite des anciennes statistiques',()=>{
  const p=created.account.profile;assert.equal(p.survivalGamesPlayed,0);assert.equal(p.tournamentsPlayed,0);assert.equal(p.matchStatsPartial,false);
  const old=freshProfile();delete old.matchStatsVersion;delete old.survivalGamesPlayed;delete old.tournamentsPlayed;old.coins=1234;old.tournamentsWon=10;
  const migrated=migrateUpgrades(old);assert.equal(migrated.matchStatsPartial,true);assert.equal(migrated.survivalGamesPlayed,0);assert.equal(migrated.tournamentsPlayed,0);assert.equal(migrated.tournamentsWon,10);assert.equal(migrated.coins,1234);
  assert.equal(migrateUpgrades(migrated).matchStatsPartial,true);
  assert.equal(migrateUpgrades({...old,survivalGamesPlayed:-1,tournamentsPlayed:Infinity}).tournamentsPlayed,0);
 });
 await t.test('Survie comptée dès le départ, sans doublon à la reprise de requête ou au paiement',async()=>{
  const start=op({hero:'bat'}),one=await req('a','survival/start',start);assert.equal(one.account.profile.survivalGamesPlayed,1);
  const retry=await req('a','survival/start',start);assert.equal(retry.runId,one.runId);assert.equal(retry.account.profile.survivalGamesPlayed,1);
  time+=12400;const claim=op({runId:one.runId,ticks:1});
  assert.equal((await req('a','survival/claim',claim)).account.profile.survivalGamesPlayed,1);
  assert.equal((await req('a','survival/claim',claim)).account.profile.survivalGamesPlayed,1);
  const next=await req('a','survival/start',op({hero:'bat'}));assert.equal(next.account.profile.survivalGamesPlayed,2);assert.notEqual(next.runId,one.runId);
  assert.equal((await req('a','survival/start',op({hero:'voldemort'}))).status,400);
  assert.equal((await req('a','session')).account.profile.survivalGamesPlayed,2);
 });
 await t.test('Un tournoi pour cinq tours, égalité et reprise sans incrément supplémentaire',async()=>{
  const start=op({hero:'bat'}),one=await req('a','tournament/start',start),run=one.account.profile.run;
  assert.equal(one.account.profile.tournamentsPlayed,1);
  assert.equal((await req('a','tournament/start',start)).account.profile.tournamentsPlayed,1);
  assert.equal((await req('a','tournament/start',op({hero:'bat'}))).account.profile.run.id,run.id);
  assert.equal((await req('a','tournament/result',op({runId:run.id,round:0,outcome:'tie'}))).account.profile.tournamentsPlayed,1);
  for(let round=0;round<5;round++){
   assert.equal((await req('a','tournament/start',op({hero:'bat'}))).account.profile.tournamentsPlayed,1);
   const result=await req('a','tournament/result',op({runId:run.id,round,outcome:'win'}));assert.equal(result.account.profile.tournamentsPlayed,1);
  }
  const p=(await req('a','session')).account.profile;assert.equal(p.tournamentsWon,1);assert.equal(p.tournamentCoinsEarned,1000);
 });
 await t.test('Nouvelle participation, abandon et ancien tournoi repris une seule fois',async()=>{
  const start=await req('a','tournament/start',op({hero:'bat'}));assert.equal(start.account.profile.tournamentsPlayed,2);
  const run=start.account.profile.run;
  const abandon=op({runId:run.id,round:0});assert.equal((await req('a','tournament/abandon',abandon)).account.profile.tournamentsPlayed,2);
  assert.equal((await req('a','tournament/abandon',abandon)).account.profile.tournamentsPlayed,2);
  await db.query("UPDATE players SET profile=jsonb_set(profile,'{run}',$1::jsonb) WHERE id=$2",[JSON.stringify({...run,statsCounted:false}),created.account.id]);
  assert.equal((await req('a','tournament/start',op({hero:'bat'}))).account.profile.tournamentsPlayed,3);
  assert.equal((await req('a','tournament/start',op({hero:'bat'}))).account.profile.tournamentsPlayed,3);
 });
 await t.test('Statistiques retrouvées sur un autre navigateur et champs client ignorés',async()=>{
  const restored=await req('b','restore',{name:'Compteur',code});assert.equal(restored.account.profile.tournamentsPlayed,3);assert.equal(restored.account.profile.survivalGamesPlayed,2);
  const prefs=await req('b','preferences',op({hero:'bat',level:5,tournamentsPlayed:999,survivalGamesPlayed:999}));assert.equal(prefs.account.profile.tournamentsPlayed,3);assert.equal(prefs.account.profile.survivalGamesPlayed,2);
  for(let i=0;i<3;i++){const p=(await req('a','session')).account.profile;assert.equal(p.tournamentsPlayed,3);assert.equal(p.survivalGamesPlayed,2);}
 });
});
