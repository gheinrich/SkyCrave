import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomBytes, randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { createHandler } from '../server/api.mjs';

const secret=randomBytes(32).toString('hex');
const code=()=>randomBytes(16).toString('hex');
const operation=(data={})=>({...data,operationId:randomUUID()});
const origin='https://arena.example';

test('Comptes partagés et économie avec une vraie base PostgreSQL embarquée',async t=>{
 const db=new PGlite();
 t.after(()=>db.close());
 await db.exec(await readFile(new URL('../netlify/database/migrations/20261221_accounts/migration.sql',import.meta.url),'utf8'));
 await db.exec(await readFile(new URL('../netlify/database/migrations/20261221_player_roles/migration.sql',import.meta.url),'utf8'));
 let clock=Date.now();
 let handler=createHandler({db,adminSecret:secret,now:()=>clock});
 const jar={};
 async function request(who,path,body,options={}){
  const headers={...(body?{'Content-Type':'application/json',Origin:origin}:{}),...(jar[who]?{Cookie:jar[who]}:{}),...options.headers};
  const response=await handler(new Request(origin+'/api/'+path,{method:body?'POST':'GET',headers,...(body?{body:JSON.stringify(body)}:{})}),{ip:options.ip||who});
  const data=await response.json();const cookie=response.headers.get('set-cookie');
  if(cookie)jar[who]=cookie.split(';')[0];
  return {status:response.status,data,cookie,headers:response.headers};
 }
 const aliceCode=code(),adminCode=code();let aliceId,run;
 await t.test('création par pseudo, code non stocké en clair, cookie protégé',async()=>{
  const result=await request('alice','account',{name:'Alice',code:aliceCode,role:'admin',coins:999999});
  assert.equal(result.status,200);assert.equal(result.data.account.role,'player');assert.equal(result.data.account.profile.coins,0);
  aliceId=result.data.account.id;
  assert.match(result.cookie,/HttpOnly/);assert.match(result.cookie,/Secure/);assert.match(result.cookie,/SameSite=Lax/);
  assert.match(result.headers.get('Cache-Control'),/no-store/);
  assert.ok(!JSON.stringify(result.data).includes(aliceCode));
  const row=(await db.query('SELECT recovery_hash FROM players WHERE id=$1',[aliceId])).rows[0];
  assert.notEqual(row.recovery_hash,aliceCode);
 });
 await t.test('unicité du pseudo normalisé sur deux ordinateurs et requêtes simultanées',async()=>{
  assert.equal((await request('bob','account',{name:'  ＡＬＩＣＥ  ',code:code()})).status,409);
  const concurrent=await Promise.all(['one','two'].map(who=>request(who,'account',{name:'Nouveau',code:code()})));
  assert.deepEqual(concurrent.map(r=>r.status).sort(),[200,409]);
 });
 await t.test('reprise du même compte avec le code et refus du mauvais code',async()=>{
  assert.equal((await request('other','restore',{name:'Alice',code:code()})).status,401);
  const restored=await request('alice2','restore',{name:'alice',code:'SKY-'+aliceCode.toUpperCase().match(/.{8}/g).join('-')});
  assert.equal(restored.status,200);assert.equal(restored.data.account.id,aliceId);
  assert.equal((await request('alice','session')).data.account.id,aliceId);
 });
 await t.test('dark silver réservé, activation par clé, aucune reprise par un autre joueur',async()=>{
  assert.equal((await request('impostor','account',{name:' DARK  SILVER ',code:code()})).status,403);
  assert.equal((await request('impostor','admin/claim',{name:'dark silver',code:code(),setupKey:'wrong'})).status,403);
  const result=await request('admin','admin/claim',{name:'dark silver',code:adminCode,setupKey:secret});
  assert.equal(result.status,200);assert.equal(result.data.account.role,'admin');
  assert.equal((await request('impostor','admin/claim',{name:'dark silver',code:code(),setupKey:secret})).status,409);
  assert.equal((await request('impostor','restore',{name:'dark silver',code:code()})).status,401);
 });
 await t.test('aucun droit admin pour un joueur, même avec des champs falsifiés',async()=>{
  assert.equal((await request('alice','admin/search?q=Alice')).status,403);
  assert.equal((await request('alice','admin/gift',operation({playerId:aliceId,amount:9000,role:'admin'}))).status,403);
  const prefs=await request('alice','preferences',operation({hero:'bat',level:7,coins:9000,tournamentsWon:99,role:'admin',owned:['jedi']}));
  assert.equal(prefs.status,200);assert.equal(prefs.data.account.profile.coins,0);assert.equal(prefs.data.account.profile.tournamentsWon,0);
  assert.ok(!prefs.data.account.profile.owned.includes('jedi'));
 });
 await t.test('achats au prix serveur, admin gratuit, argent insuffisant',async()=>{
  assert.equal((await request('alice','purchase',operation({hero:'jedi',price:0}))).status,409);
  const free=await request('admin','purchase',operation({hero:'jedi'}));assert.equal(free.status,200);assert.equal(free.data.account.profile.coins,0);
  assert.ok(free.data.account.profile.owned.includes('jedi'));
 });
 await t.test('20 niveaux CPU : sauvegarde et limites',async()=>{
  const result=await request('alice','preferences',operation({hero:'bat',level:20}));
  assert.equal(result.status,200);assert.equal(result.data.account.profile.level,20);
  for(const level of [0,21,12.5])assert.equal((await request('alice','preferences',operation({hero:'bat',level}))).status,400);
  assert.equal((await request('alice2','session')).data.account.profile.level,20);
 });
 await t.test('Lord Voldemort : Noël à 900 000 au prix serveur, gratuit pour admin',async()=>{
  const created=await request('wizard','account',{name:'Apprenti',code:code()});
  const id=created.data.account.id;
  assert.equal((await request('wizard','purchase',operation({hero:'voldemort',price:0}))).status,409);
  await request('admin','admin/gift',operation({playerId:id,amount:899999}));
  assert.equal((await request('wizard','purchase',operation({hero:'voldemort',price:1}))).status,409);
  await request('admin','admin/gift',operation({playerId:id,amount:1}));
  const bought=await request('wizard','purchase',operation({hero:'voldemort',price:1}));
  assert.equal(bought.status,200);assert.equal(bought.data.account.profile.coins,0);assert.ok(bought.data.account.profile.owned.includes('voldemort'));
  const free=await request('admin','purchase',operation({hero:'voldemort'}));
  assert.equal(free.status,200);assert.equal(free.data.account.profile.coins,0);assert.ok(free.data.account.profile.owned.includes('voldemort'));
 });
 await t.test('Dobby : prix de Noël de 7 500, achat sauvegardé, admin gratuit',async()=>{
  const created=await request('elf','account',{name:'Elfe libre',code:code()});const playerId=created.data.account.id;
  await request('admin','admin/gift',operation({playerId,amount:7499}));
  assert.equal((await request('elf','purchase',operation({hero:'dobby',price:0}))).status,409);
  await request('admin','admin/gift',operation({playerId,amount:1}));
  const buy=operation({hero:'dobby',price:1});
  assert.equal((await request('elf','purchase',buy)).status,200);
  assert.equal((await request('elf','purchase',buy)).status,200);
  const profile=(await request('elf','session')).data.account.profile;
  assert.equal(profile.coins,0);assert.ok(profile.owned.includes('dobby'));
  assert.equal((await request('elf','preferences',operation({hero:'dobby',level:5}))).status,200);
  const free=await request('admin','purchase',operation({hero:'dobby'}));
  assert.equal(free.status,200);assert.equal(free.data.account.profile.coins,0);assert.ok(free.data.account.profile.owned.includes('dobby'));
 });
 await t.test('All Might : 4 500 pièces, remise décidée par le serveur, admin gratuit',async()=>{
  const created=await request('allmight','account',{name:'Symbole paix',code:code()});const playerId=created.data.account.id;
  await request('admin','admin/gift',operation({playerId,amount:4499}));
  assert.equal((await request('allmight','purchase',operation({hero:'allmight',price:0,discount:100}))).status,409);
  await request('admin','admin/gift',operation({playerId,amount:1}));
  const bought=await request('allmight','purchase',operation({hero:'allmight',price:1}));
  assert.equal(bought.status,200);assert.equal(bought.data.account.profile.coins,0);assert.ok(bought.data.account.profile.owned.includes('allmight'));
  const free=await request('admin','purchase',operation({hero:'allmight'}));assert.equal(free.status,200);assert.equal(free.data.account.profile.coins,0);
 });
 await t.test('Santa Claus : Noël à 40 000 pièces, achat partagé, admin gratuit',async()=>{
  const recovery=code(),created=await request('santa','account',{name:'Santa Claus test',code:recovery});const playerId=created.data.account.id;
  await request('admin','admin/gift',operation({playerId,amount:39999}));
  assert.equal((await request('santa','purchase',operation({hero:'santa',price:0}))).status,409);
  await request('admin','admin/gift',operation({playerId,amount:1}));
  const purchase=operation({hero:'santa',price:1}),bought=await request('santa','purchase',purchase);
  assert.equal(bought.status,200);assert.equal(bought.data.account.profile.coins,0);assert.ok(bought.data.account.profile.owned.includes('santa'));
  await request('santa','purchase',purchase);
  const restored=await request('santa2','restore',{name:'Santa Claus test',code:recovery});assert.ok(restored.data.account.profile.owned.includes('santa'));assert.equal(restored.data.account.profile.selectedHero,'santa');
  const free=await request('admin','purchase',operation({hero:'santa'}));assert.equal(free.status,200);assert.equal(free.data.account.profile.coins,0);
 });
 await t.test('Casse-Noisette : Noël à 1 200 pièces, achat partagé, admin gratuit',async()=>{
  const recovery=code(),created=await request('nutcracker','account',{name:'Casse-Noisette test',code:recovery});const playerId=created.data.account.id;
  await request('admin','admin/gift',operation({playerId,amount:1199}));
  assert.equal((await request('nutcracker','purchase',operation({hero:'nutcracker',price:0}))).status,409);
  await request('admin','admin/gift',operation({playerId,amount:1}));
  const purchase=operation({hero:'nutcracker',price:1}),bought=await request('nutcracker','purchase',purchase);
  assert.equal(bought.status,200);assert.equal(bought.data.account.profile.coins,0);assert.ok(bought.data.account.profile.owned.includes('nutcracker'));
  await request('nutcracker','purchase',purchase);
  const restored=await request('nutcracker2','restore',{name:'Casse-Noisette test',code:recovery});assert.ok(restored.data.account.profile.owned.includes('nutcracker'));assert.equal(restored.data.account.profile.selectedHero,'nutcracker');
  const free=await request('admin','purchase',operation({hero:'nutcracker'}));assert.equal(free.status,200);assert.equal(free.data.account.profile.coins,0);
 });
 for(const [hero,name,price] of [['pattenrond','Pattenrond',12750],['astro','Astro',400],['trickster','Lutin farceur',3000],['reindeer','Le Renne',4000]])await t.test(name+' : prix exact, achat partagé, admin gratuit',async()=>{
  const recovery=code(),created=await request(hero,'account',{name:name+' test',code:recovery});const playerId=created.data.account.id;
  await request('admin','admin/gift',operation({playerId,amount:price-1}));
  assert.equal((await request(hero,'purchase',operation({hero,price:0,discount:100}))).status,409);
  await request('admin','admin/gift',operation({playerId,amount:1}));
  const purchase=operation({hero,price:1}),bought=await request(hero,'purchase',purchase);
  assert.equal(bought.status,200);assert.equal(bought.data.account.profile.coins,0);assert.ok(bought.data.account.profile.owned.includes(hero));
  await request(hero,'purchase',purchase);
  const restored=await request(hero+'2','restore',{name:name+' test',code:recovery});assert.ok(restored.data.account.profile.owned.includes(hero));assert.equal(restored.data.account.profile.selectedHero,hero);assert.equal(restored.data.account.profile.coins,0);
  const free=await request('admin','purchase',operation({hero}));assert.equal(free.status,200);assert.equal(free.data.account.profile.coins,0);
 });
 await t.test('Améliorations : 10 niveaux par combattant, prix −10 %, plafond et isolation',async()=>{
  const recovery=code(),created=await request('upgrade-xmas','account',{name:'Athlete Noel',code:recovery});const playerId=created.data.account.id;
  await request('admin','admin/gift',operation({playerId,amount:4950}));
  let coins=4950;
  for(let level=1;level<=10;level++){
   const result=await request('upgrade-xmas','upgrade',operation({hero:'bat',upgrade:'agility',price:0,discount:100}));
   assert.equal(result.status,200);coins-=level*90;assert.equal(result.data.account.profile.coins,coins);
   assert.equal(result.data.account.profile.heroUpgrades.bat.agility,level);
   assert.equal(result.data.account.profile.heroUpgrades.demon.agility,0);
  }
  assert.equal((await request('upgrade-xmas','upgrade',operation({hero:'bat',upgrade:'agility'}))).status,409);
  assert.equal((await request('upgrade-xmas','upgrade',operation({hero:'demon',upgrade:'agility'}))).status,409);
  for(const hero of ['santa','unknown',null])assert.equal((await request('upgrade-xmas','upgrade',operation({hero,upgrade:'attack'}))).status,400);
  assert.equal((await request('upgrade-xmas','upgrade',operation({hero:'bat',upgrade:'speed'}))).status,400);
  const restored=await request('athlete2','restore',{name:'Athlete Noel',code:recovery});assert.equal(restored.data.account.profile.heroUpgrades.bat.agility,10);assert.equal(restored.data.account.profile.heroUpgrades.demon.agility,0);
  const free=await request('admin','upgrade',operation({hero:'dobby',upgrade:'attack'}));assert.equal(free.status,200);assert.equal(free.data.account.profile.coins,0);assert.equal(free.data.account.profile.heroUpgrades.dobby.attack,1);assert.equal(free.data.account.profile.heroUpgrades.bat.attack,0);
 });
 await t.test('Migration des améliorations globales : aucun ancien achat perdu ou copié sur un futur achat',async()=>{
  const recovery=code(),created=await request('legacy','account',{name:'Ancien combattant',code:recovery});const playerId=created.data.account.id;
  const legacy={...created.data.account.profile,owned:['bat','demon','vampire','santa'],upgrades:{agility:2,toughness:4,attack:5},coins:10000};delete legacy.upgradeVersion;delete legacy.heroUpgrades;
  await db.query('UPDATE players SET profile=$1 WHERE id=$2',[JSON.stringify(legacy),playerId]);
  const restored=await request('legacy2','restore',{name:'Ancien combattant',code:recovery});
  assert.equal(restored.data.account.profile.upgradeVersion,2);
  for(const hero of legacy.owned)assert.deepEqual(restored.data.account.profile.heroUpgrades[hero],legacy.upgrades);
  await request('legacy','upgrade',operation({hero:'santa',upgrade:'attack'}));
  await request('legacy2','purchase',operation({hero:'astro'}));
  const current=(await request('legacy','session')).data.account.profile;
  assert.equal(current.heroUpgrades.santa.attack,6);assert.equal(current.heroUpgrades.bat.attack,5);assert.deepEqual(current.heroUpgrades.astro,{agility:0,toughness:0,attack:0});
  const stored=(await db.query('SELECT profile FROM players WHERE id=$1',[playerId])).rows[0].profile;
  assert.equal(stored.upgradeVersion,2);assert.equal(stored.heroUpgrades.santa.attack,6);assert.ok(!('upgrades' in stored));
 });
 await t.test('Notifications : dons et retraits hors ligne, lecture persistante, pas de message perdu',async()=>{
  const recovery=code(),created=await request('notice','account',{name:'Notifications',code:recovery});const playerId=created.data.account.id;
  await request('notice','logout',{});
  const gift=operation({playerId,amount:500}),debit=operation({playerId,amount:75});
  await request('admin','admin/gift',gift);await request('admin','admin/gift',gift);
  await request('admin','admin/remove',debit);await request('admin','admin/remove',debit);
  let p=(await request('notice-return','restore',{name:'Notifications',code:recovery})).data.account.profile;
  assert.deepEqual([p.coins,p.adminCredits,p.adminDebits,p.adminCreditsSeen,p.adminDebitsSeen],[425,500,75,0,0]);
  assert.equal((await request('alice','notices/ack',operation({credits:500,debits:75,playerId}))).status,400);
  for(const credits of [-1,501,0.5])assert.equal((await request('notice-return','notices/ack',operation({credits,debits:75}))).status,400);
  const ack=operation({credits:500,debits:75});
  await request('admin','admin/gift',operation({playerId,amount:40}));
  assert.equal((await request('notice-return','notices/ack',ack)).status,200);
  await request('notice-return','notices/ack',ack);
  p=(await request('notice-return','session')).data.account.profile;
  assert.equal(p.adminCredits-p.adminCreditsSeen,40);assert.equal(p.adminDebits-p.adminDebitsSeen,0);
  await request('notice-return','notices/ack',operation({credits:540,debits:75}));
  await request('notice-return','notices/ack',operation({credits:500,debits:0}));
  p=(await request('notice-another','restore',{name:'Notifications',code:recovery})).data.account.profile;
  assert.deepEqual([p.adminCreditsSeen,p.adminDebitsSeen],[540,75]);
 });
 await t.test('retrait admin : droits, montants, concurrence et nouvelle tentative sans double retrait',async()=>{
  const created=await request('debit','account',{name:'Retrait test',code:code()});const playerId=created.data.account.id;
  await request('admin','admin/gift',operation({playerId,amount:1000}));
  assert.equal((await request('alice','admin/remove',operation({playerId,amount:100,role:'admin'}))).status,403);
  assert.equal((await request('anonymous','admin/remove',operation({playerId,amount:100}))).status,401);
  for(const amount of [-1,0,1.5,'100',1000000000])assert.equal((await request('admin','admin/remove',operation({playerId,amount}))).status,400);
  const remove=operation({playerId,amount:300});
  assert.equal((await request('admin','admin/remove',remove)).status,200);
  assert.equal((await request('admin','admin/remove',remove)).status,200);
  assert.equal((await request('debit','session')).data.account.profile.coins,700);
  assert.equal((await request('admin','admin/remove',{...remove,amount:400})).status,409);
  assert.equal((await request('admin','admin/gift',remove)).status,409);
  assert.equal((await request('admin','admin/remove',operation({playerId,amount:701}))).status,409);
  const concurrent=await Promise.all([request('admin','admin/remove',operation({playerId,amount:700})),request('debit','purchase',operation({hero:'trooper'}))]);
  assert.deepEqual(concurrent.map(r=>r.status).sort(),[200,409]);
  assert.equal((await request('debit','session')).data.account.profile.coins,0);
  assert.equal((await request('admin','admin/remove',operation({playerId,amount:1}))).status,409);
  const adminId=(await request('admin','session')).data.account.id;
  await request('admin','admin/gift',operation({playerId:adminId,amount:100}));
  assert.equal((await request('admin','admin/remove',operation({playerId:adminId,amount:100}))).data.account.profile.coins,0);
 });
 await t.test('recherche globale et don sans double paiement en cas de réponse perdue',async()=>{
  const search=await request('admin','admin/search?q=ali');assert.ok(search.data.players.some(p=>p.id===aliceId));
  const gift=operation({playerId:aliceId,amount:3000});
  assert.equal((await request('admin','admin/gift',gift)).status,200);
  assert.equal((await request('admin','admin/gift',gift)).status,200);
  assert.equal((await request('alice2','session')).data.account.profile.coins,3000);
  assert.equal((await request('admin','admin/gift',{...gift,amount:4000})).status,409);
 });
 await t.test('achat et amélioration transactionnels, pas de double dépense concurrente',async()=>{
  const buy=operation({hero:'batman',price:1});
  const results=await Promise.all([request('alice','purchase',buy),request('alice2','purchase',buy)]);
  assert.ok(results.every(r=>r.status===200));
  assert.equal((await request('alice','session')).data.account.profile.coins,1500);
  const upgrade=operation({hero:'bat',upgrade:'attack'});
  await request('alice','upgrade',upgrade);await request('alice2','upgrade',upgrade);
  const p=(await request('alice','session')).data.account.profile;
  assert.equal(p.coins,1410);assert.equal(p.heroUpgrades.bat.attack,1);
  const insufficient=await Promise.all([request('alice','purchase',operation({hero:'trooper'})),request('alice2','purchase',operation({hero:'jedi'}))]);
  assert.deepEqual(insufficient.map(r=>r.status).sort(),[200,409]);
  assert.equal((await request('alice','session')).data.account.profile.coins,710);
 });
 await t.test('tournoi : validation des tours et récompenses décidées par le serveur',async()=>{
  run=(await request('alice','tournament/start',operation({hero:'batman'}))).data.account.profile.run;
  assert.equal(run.round,0);assert.equal(run.opponents.length,5);
  assert.equal((await request('alice','tournament/result',operation({runId:run.id,round:4,outcome:'win',reward:100000}))).status,409);
  const tied=await request('alice','tournament/result',operation({runId:run.id,round:0,outcome:'tie'}));
  assert.equal(tied.data.account.profile.run.round,0);assert.equal(tied.data.reward,0);
  for(let round=0;round<4;round++){
   const body=operation({runId:run.id,round,outcome:'win'});
   const result=await request('alice','tournament/result',body);assert.equal(result.status,200);assert.equal(result.data.account.profile.run.round,round+1);
   assert.equal((await request('alice2','tournament/result',body)).data.account.profile.run.round,round+1);
  }
  const final=operation({runId:run.id,round:4,outcome:'win',reward:999999});
  const results=await Promise.all([request('alice','tournament/result',final),request('alice2','tournament/result',final)]);
  assert.ok(results.every(r=>r.status===200&&r.data.reward===1000));
  const p=(await request('alice','session')).data.account.profile;
  assert.equal(p.coins,1710);assert.equal(p.tournamentsWon,1);assert.equal(p.run,null);
   assert.equal(p.tournamentCoinsEarned,1000);assert.equal(p.survivalCoinsEarned,0);
 });
 await t.test('barème des défaites : 0, 20, 50, 150, 500 pièces',async()=>{
  let previous=(await request('alice','session')).data.account.profile.coins;
  for(let end=0;end<5;end++){
   const r=(await request('alice','tournament/start',operation({hero:'bat'}))).data.account.profile.run;
   for(let round=0;round<end;round++)await request('alice','tournament/result',operation({runId:r.id,round,outcome:'win'}));
   const result=await request('alice','tournament/result',operation({runId:r.id,round:end,outcome:'loss'}));
   assert.equal(result.data.reward,[0,20,50,150,500][end]);previous+=result.data.reward;
   assert.equal(result.data.account.profile.coins,previous);assert.equal(result.data.account.profile.tournamentsWon,1);
  }
 });
 await t.test('abandon payé une fois, classement commun aux ordinateurs',async()=>{
  const r=(await request('alice','tournament/start',operation({hero:'bat'}))).data.account.profile.run;
  await request('alice','tournament/result',operation({runId:r.id,round:0,outcome:'win'}));
  const body=operation({runId:r.id,round:1});
  assert.equal((await request('alice','tournament/abandon',body)).data.reward,20);
  assert.equal((await request('alice2','tournament/abandon',body)).data.reward,20);
  const rank=(await request('alice2','leaderboard')).data;
  assert.equal(rank.players[0].name,'Alice');assert.equal(rank.players[0].wins,1);assert.ok(rank.players.length<=10);
  assert.ok(!JSON.stringify(rank).includes('recovery'));assert.ok(!JSON.stringify(rank).includes('coins'));
 });
 await t.test('écritures cross-origin, JSON invalide, requêtes trop grandes refusées',async()=>{
  assert.equal((await request('alice','upgrade',operation({upgrade:'agility'}),{headers:{Origin:'https://other.example'}})).status,403);
  assert.equal((await request('alice','logout',{}, {headers:{Origin:''}})).status,403);
  assert.equal((await request('alice','upgrade',operation({upgrade:'agility'}),{headers:{'Content-Type':'text/plain'}})).status,415);
  assert.equal((await request('alice','upgrade',operation({upgrade:'agility',padding:'x'.repeat(9000)}))).status,413);
 });
 await t.test('survie : 100 pièces par tranche de 10 s, contrôle serveur et répétitions sans doublon',async()=>{
  const created=await request('survivor','account',{name:'Survivant',code:code()});const id=created.data.account.id;
  assert.equal((await request('survivor','survival/start',operation({hero:'voldemort'}))).status,400);
  const start=operation({hero:'bat'}),begun=await request('survivor','survival/start',start),runId=begun.data.runId;
  assert.equal(begun.status,200);assert.equal((await request('survivor','survival/start',start)).data.runId,runId);
  const first=operation({runId,ticks:1,coins:100000});
  assert.equal((await request('survivor','survival/claim',first)).status,409);
  clock+=12399;assert.equal((await request('survivor','survival/claim',first)).status,409);
  clock+=1;const paid=await request('survivor','survival/claim',first);
  assert.equal(paid.status,200);assert.equal(paid.data.reward,100);assert.equal(paid.data.total,100);assert.equal(paid.data.account.profile.coins,100);assert.equal(paid.data.account.profile.survivalCoinsEarned,100);
  assert.equal((await request('survivor','survival/claim',first)).data.account.profile.coins,100);
  assert.equal((await request('survivor','survival/claim',operation({runId,ticks:1}))).data.reward,0);
  clock+=20000;
  const concurrent=await Promise.all([2,3].map(ticks=>request('survivor','survival/claim',operation({runId,ticks}))));
  assert.ok(concurrent.every(r=>r.status===200));
  const p=(await request('survivor','session')).data.account.profile;
  assert.equal(p.coins,300);assert.equal(p.tournamentsWon,0);assert.equal(p.adminCredits,0);assert.equal(p.survivalCoinsEarned,300);assert.equal(p.tournamentCoinsEarned,0);
  for(const ticks of [0,-1,1.5,'2',Number.MAX_SAFE_INTEGER+1])assert.equal((await request('survivor','survival/claim',operation({runId,ticks}))).status,400);
  assert.equal((await request('survivor','survival/claim',operation({runId,ticks:4}))).status,409);
  assert.equal((await request('alice','survival/claim',operation({runId,ticks:1}))).status,409);
  await request('admin','admin/gift',operation({playerId:id,amount:999999649}));
  clock+=10000;const capped=await request('survivor','survival/claim',operation({runId,ticks:4}));
  assert.equal(capped.data.account.profile.coins,999999999);assert.equal(capped.data.reward,50);assert.equal(capped.data.total,350);assert.equal(capped.data.account.profile.survivalCoinsEarned,350);
 });
 await t.test('survie : ancienne récompense récupérable après une nouvelle partie, sans progression de tournoi',async()=>{
  await request('survivor2','account',{name:'Survivant deux',code:code()});
  const old=(await request('survivor2','survival/start',operation({hero:'demon'}))).data.runId;
  clock+=12400;const next=(await request('survivor2','survival/start',operation({hero:'vampire'}))).data.runId;
  assert.notEqual(old,next);
  const result=await request('survivor2','survival/claim',operation({runId:old,ticks:1}));assert.equal(result.data.reward,100);
  clock+=12400;assert.equal((await request('survivor2','survival/claim',operation({runId:old,ticks:2}))).status,409);
  const paid=await request('survivor2','survival/claim',operation({runId:next,ticks:1}));assert.equal(paid.data.reward,100);assert.equal(paid.data.account.profile.coins,200);
  assert.equal(paid.data.account.profile.tournamentsWon,0);assert.equal(paid.data.account.profile.run,null);
 });
 await t.test('carte de combat : gains cumulés distincts du solde, dépenses et dons exclus',async()=>{
   const before=(await request('alice','session')).data.account.profile;
   assert.equal(before.tournamentCoinsEarned,1740);assert.equal(before.survivalCoinsEarned,0);assert.equal(before.coinStatsPartial,false);
   await request('admin','admin/gift',operation({playerId:aliceId,amount:900}));
   await request('alice','purchase',operation({hero:'astro'}));
   await request('admin','admin/remove',operation({playerId:aliceId,amount:100}));
   const after=(await request('alice2','session')).data.account.profile;
   assert.equal(after.coins,before.coins+400);assert.equal(after.tournamentCoinsEarned,1740);assert.equal(after.survivalCoinsEarned,0);
   const forged=await request('alice','preferences',operation({hero:'bat',level:5,survivalCoinsEarned:999999,tournamentCoinsEarned:999999}));
   assert.equal(forged.data.account.profile.tournamentCoinsEarned,1740);assert.equal(forged.data.account.profile.survivalCoinsEarned,0);
 });
 await t.test('carte de combat : ancien profil conservé, compteurs initialisés une seule fois et plafond de solde',async()=>{
   const created=await request('legacycoins','account',{name:'Anciens gains',code:code()});const id=created.data.account.id;
   await db.query(`UPDATE players SET profile=(profile-'coinStatsVersion'-'survivalCoinsEarned'-'tournamentCoinsEarned'-'coinStatsPartial') || '{"coins":999999949,"tournamentsWon":3}'::jsonb WHERE id=$1`,[id]);
   const old=(await request('legacycoins','session')).data.account.profile;
   assert.equal(old.coins,999999949);assert.equal(old.tournamentsWon,3);assert.equal(old.tournamentCoinsEarned,0);assert.equal(old.survivalCoinsEarned,0);assert.equal(old.coinStatsPartial,true);
   const r=(await request('legacycoins','tournament/start',operation({hero:'bat'}))).data.account.profile.run;
   for(let round=0;round<4;round++)await request('legacycoins','tournament/result',operation({runId:r.id,round,outcome:'win'}));
   const final=operation({runId:r.id,round:4,outcome:'win'});
   const paid=await request('legacycoins','tournament/result',final);assert.equal(paid.data.reward,50);assert.equal(paid.data.account.profile.coins,999999999);assert.equal(paid.data.account.profile.tournamentCoinsEarned,50);
   await request('legacycoins','tournament/result',final);
   const saved=(await request('legacycoins','session')).data.account.profile;
   assert.equal(saved.tournamentCoinsEarned,50);assert.equal(saved.tournamentsWon,4);assert.equal(saved.coinStatsPartial,true);assert.equal(saved.coinStatsVersion,1);
 });
 await t.test('déconnexion et redémarrage conservent le compte, session expirée refusée',async()=>{
  const previous=(await request('alice2','session')).data.account.profile;
  await request('alice','logout',{});assert.equal((await request('alice','session')).data.account,null);
  handler=createHandler({db,adminSecret:secret,now:()=>clock});
  const restored=await request('new-computer','restore',{name:'Alice',code:aliceCode});
  assert.deepEqual(restored.data.account.profile,previous);
  clock+=31*86400000;
  assert.equal((await request('alice2','session')).data.account,null);
  assert.equal((await request('alice2','purchase',operation({hero:'jedi'}))).status,401);
 });
 await t.test('sans configuration admin, impossible de créer un administrateur',async()=>{
  const noAdmin=createHandler({db});
  const result=await noAdmin(new Request(origin+'/api/admin/claim',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({name:'dark silver',code:code(),setupKey:secret})}),{ip:'no-admin-config'});
  assert.equal(result.status,503);
 });
 await t.test('limitation des tentatives de connexion',async()=>{
  let response;
  for(let i=0;i<26;i++)response=await request('repeated-login','restore',{name:'Alice',code:code()});
  assert.equal(response.status,429);
 });
});
