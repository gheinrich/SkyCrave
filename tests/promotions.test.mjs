import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID,randomBytes} from 'node:crypto';
import {PGlite} from '@electric-sql/pglite';
import {createHandler,HERO_PRICES,HERO_DISCOUNTS,salePrice} from '../server/api.mjs';

test('Promotions autorisées et avantages Senior',async t=>{
 const db=new PGlite();t.after(()=>db.close());
 for(const name of ['20261221_accounts','20261222_player_roles'])await db.exec(await readFile(new URL('../netlify/database/migrations/'+name+'/migration.sql',import.meta.url),'utf8'));
 const secret=randomBytes(32).toString('hex'),code=()=>randomBytes(16).toString('hex'),seniorCode=code(),cookies={};
 const handler=createHandler({db,adminSecret:secret}),op=data=>({...data,operationId:randomUUID()});
 async function req(who,path,body){
  const r=await handler(new Request('https://arena.example/api/'+path,{method:body?'POST':'GET',headers:{Origin:'https://arena.example','Content-Type':'application/json',...(cookies[who]?{Cookie:cookies[who]}:{})},...(body?{body:JSON.stringify(body)}:{})}),{ip:who});
  if(r.headers.has('set-cookie'))cookies[who]=r.headers.get('set-cookie').split(';')[0];return {status:r.status,...await r.json()};
 }
 const admin=await req('a','admin/claim',{name:'dark silver',code:code(),setupKey:secret});
 const senior=await req('s','account',{name:'Senior test',code:seniorCode,role:'admin'});
 const other=await req('o','account',{name:'Joueur test',code:code()});
 const shadow=await req('shadow','account',{name:'xX_Shadowfall_Xx',code:code()});
 await t.test('Seul un admin peut promouvoir, sans falsification du profil',async()=>{
  assert.equal(senior.account.role,'player');
  for(const who of ['s','o','shadow'])assert.equal((await req(who,'admin/promote',op({playerId:senior.account.id,role:'admin'}))).status,403);
  assert.equal((await req('s','preferences',op({hero:'bat',level:5,role:'admin'}))).account.role,'player');
  for(const role of ['owner','toString',null])assert.equal((await req('a','admin/promote',op({playerId:senior.account.id,role}))).status,400);
  assert.equal((await req('a','admin/promote',op({playerId:randomUUID(),role:'senior'}))).status,404);
 });
 await t.test('Senior persistant, nouvelle tentative sûre, cartes libres et aucun pouvoir admin',async()=>{
  const promote=op({playerId:senior.account.id,role:'senior'});
  for(let i=0;i<2;i++)assert.equal((await req('a','admin/promote',promote)).recipient.role,'senior');
  assert.equal((await req('s','session')).account.role,'senior');
  assert.equal((await req('s2','restore',{name:'Senior test',code:seniorCode})).account.role,'senior');
  assert.equal((await req('a','admin/search?q=Senior')).players[0].role,'senior');
  assert.equal((await req('s','leaderboard')).players.find(p=>p.id===senior.account.id).role,'senior');
  for(const card of ['classic','ice','pro','volcano']){const r=await req('s','cards/select',op({card}));assert.equal(r.status,200);assert.equal(r.account.profile.tournamentsWon,0);}
  for(const path of ['admin/gift','admin/remove','admin/card-gift','admin/promote'])assert.equal((await req('s',path,op({playerId:other.account.id,amount:50,card:'pro',role:'admin'}))).status,403);
 });
 await t.test('Personnages gratuits strictement sous 3000 après promo, sans inclure les plus chers',async()=>{
  for(const hero of Object.keys(HERO_PRICES).filter(h=>HERO_PRICES[h]>0)){
   const r=await req('s','purchase',op({hero,price:0}));assert.equal(r.status,salePrice(hero)<3000?200:409,hero);assert.equal((await req('s','session')).account.profile.coins,0);
  }
  const p=(await req('s','session')).account.profile;assert.ok(p.owned.includes('nutcracker'));assert.ok(!p.owned.includes('santa'));assert.ok(!p.owned.includes('allmight'));assert.ok(!p.owned.includes('voldemort'));
  // Price boundary and future sale changes are evaluated on each purchase.
  const original=HERO_DISCOUNTS.allmight;
  try{HERO_DISCOUNTS.allmight=40;assert.equal(salePrice('allmight'),3000);assert.equal((await req('s','purchase',op({hero:'allmight'}))).status,409);HERO_DISCOUNTS.allmight=41;assert.equal((await req('s','purchase',op({hero:'allmight'}))).status,200);}finally{HERO_DISCOUNTS.allmight=original;}
 });
 await t.test('Quatre niveaux gratuits par type et personnage, puis niveau 5 payé au prix normal',async()=>{
  for(const hero of ['bat','jedi'])for(const upgrade of ['agility','toughness','attack']){
   for(let level=1;level<=4;level++){const r=await req('s','upgrade',op({hero,upgrade}));assert.equal(r.status,200);assert.equal(r.account.profile.heroUpgrades[hero][upgrade],level);assert.equal(r.account.profile.coins,0);}
   assert.equal((await req('s','upgrade',op({hero,upgrade,price:0}))).status,409);
  }
  await req('a','admin/gift',op({playerId:senior.account.id,amount:450}));
  const fifth=op({hero:'jedi',upgrade:'attack'});const paid=await req('s','upgrade',fifth);assert.equal(paid.account.profile.coins,0);assert.equal(paid.account.profile.heroUpgrades.jedi.attack,5);
  assert.equal((await req('s','upgrade',fifth)).account.profile.heroUpgrades.jedi.attack,5);
 });
 await t.test('Sous-admin puis Admin : anciens avantages préservés et nouveau droit de promotion',async()=>{
  assert.equal((await req('a','admin/promote',op({playerId:senior.account.id,role:'subadmin'}))).status,200);
  assert.equal((await req('s2','session')).account.role,'subadmin');
  assert.equal((await req('s','purchase',op({hero:'voldemort'}))).status,409);
  assert.equal((await req('s','purchase',op({hero:'dobby'}))).status,200);
  assert.equal((await req('s','upgrade',op({hero:'jedi',upgrade:'attack'}))).account.profile.heroUpgrades.jedi.attack,6);
  assert.equal((await req('a','admin/promote',op({playerId:senior.account.id,role:'senior'}))).status,200);
  assert.equal((await req('a','admin/promote',op({playerId:senior.account.id,role:'admin'}))).status,200);
  assert.equal((await req('s','purchase',op({hero:'voldemort'}))).account.profile.coins,0);
  assert.equal((await req('s','admin/promote',op({playerId:other.account.id,role:'senior'}))).status,200);
  assert.equal((await req('o','session')).account.role,'senior');
  assert.equal((await req('s','admin/gift',op({playerId:other.account.id,amount:20}))).status,200);
  assert.equal((await req('s','admin/promote',op({playerId:admin.account.id,role:'subadmin'}))).status,409);
  assert.equal((await req('a','session')).account.profile.selectedBattleCard,'admin');
  assert.equal((await req('o','account',{name:'dark silver',code:code()})).status,403);
 });
});
