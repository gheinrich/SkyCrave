import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID,randomBytes} from 'node:crypto';
import {PGlite} from '@electric-sql/pglite';
import {createHandler,HERO_PRICES,salePrice,CHRISTMAS_GIFT} from '../server/api.mjs';

test('Sous-admin, cartes choisies et cartes offertes',async t=>{
 const db=new PGlite();t.after(()=>db.close());await db.exec(await readFile(new URL('../netlify/database/migrations/20261221_accounts/migration.sql',import.meta.url),'utf8'));
 await db.exec(await readFile(new URL('../netlify/database/migrations/20261221_player_roles/migration.sql',import.meta.url),'utf8'));
 const secret=randomBytes(32).toString('hex'),code=()=>randomBytes(16).toString('hex'),recovery=code(),guestCode=code(),cookies={};
 const handler=createHandler({db,adminSecret:secret}),op=data=>({...data,operationId:randomUUID()});
 async function req(who,path,body){
  const r=await handler(new Request('https://arena.example/api/'+path,{method:body?'POST':'GET',headers:{Origin:'https://arena.example','Content-Type':'application/json',...(cookies[who]?{Cookie:cookies[who]}:{})},...(body?{body:JSON.stringify(body)}:{})}),{ip:who});
  if(r.headers.has('set-cookie'))cookies[who]=r.headers.get('set-cookie').split(';')[0];return {status:r.status,...await r.json()};
 }
 const admin=await req('admin','admin/claim',{name:'dark silver',code:code(),setupKey:secret});
 const sub=await req('sub','account',{name:'xX_Shadowfall_Xx',code:recovery});
 const guest=await req('guest','account',{name:'Invité cartes',code:guestCode,role:'subadmin'});
 await t.test('Rôle reconnu sur un compte existant, unique et retrouvé sur un autre ordinateur',async()=>{
  assert.equal(sub.account.role,'subadmin');assert.equal(guest.account.role,'player');
  assert.equal((await db.query('SELECT role FROM players WHERE id=$1',[sub.account.id])).rows[0].role,'player');
  assert.equal((await req('sub','session')).account.role,'subadmin');
  assert.equal((await req('admin','admin/search?q=shadowfall')).players[0].role,'subadmin');
  assert.equal((await req('sub','leaderboard')).players.find(p=>p.name==='xX_Shadowfall_Xx').role,'subadmin');
  assert.equal((await req('other','account',{name:' XX_SHADOWFALL_XX ',code:code()})).status,409);
  assert.equal((await req('other','restore',{name:'xX_Shadowfall_Xx',code:code()})).status,401);
  assert.equal((await req('sub2','restore',{name:'XX_SHADOWFALL_XX',code:recovery})).account.role,'subadmin');
 });
 await t.test('Don unique de 1 000 000, notification et conservation sur deux ordinateurs',async()=>{
  assert.equal(sub.account.profile.coins,1000000);
  assert.equal(sub.account.profile.adminCredits,1000000);
  const views=await Promise.all([req('sub','session'),req('sub2','session')]);
  for(const view of views){assert.equal(view.account.profile.coins,1000000);assert.equal(view.account.profile.adminCredits,1000000);}
  assert.equal((await req('guest','session')).account.profile.coins,0);
  await req('sub','notices/ack',op({credits:1000000,debits:0}));
  assert.equal((await req('sub2','session')).account.profile.adminCreditsSeen,1000000);
  // Spending/removal followed by refresh must never restore the release gift.
  await req('admin','admin/remove',op({playerId:sub.account.id,amount:1000000}));
  assert.equal((await req('sub','session')).account.profile.coins,0);
  assert.equal((await req('sub2','restore',{name:'xX_Shadowfall_Xx',code:recovery})).account.profile.coins,0);
 });
 await t.test('Boutique et améliorations gratuites, à l’exception de Voldemort',async()=>{
  for(const hero of Object.keys(HERO_PRICES).filter(h=>h!=='voldemort')){
   const buy=await req('sub','purchase',op({hero,price:999}));assert.equal(buy.status,200);assert.equal(buy.account.profile.coins,0);assert.ok(buy.account.profile.owned.includes(hero));
   for(const upgrade of ['agility','toughness','attack']){const result=await req('sub','upgrade',op({hero,upgrade}));assert.equal(result.status,200);assert.equal(result.account.profile.coins,0);assert.equal(result.account.profile.heroUpgrades[hero][upgrade],1);}
  }
  assert.equal((await req('sub','purchase',op({hero:'voldemort',price:0,role:'admin'}))).status,409);
  await req('admin','admin/gift',op({playerId:sub.account.id,amount:899999}));
  assert.equal((await req('sub','purchase',op({hero:'voldemort',price:0}))).status,409);
  await req('admin','admin/gift',op({playerId:sub.account.id,amount:1}));
  const purchase=await req('sub','purchase',op({hero:'voldemort'}));assert.equal(purchase.status,200);assert.equal(purchase.account.profile.coins,0);
  assert.equal((await req('sub','upgrade',op({hero:'voldemort',upgrade:'attack'}))).status,409);
 });
 await t.test('Sous-admin : recherche et don uniques, retrouvés sur un autre ordinateur',async()=>{
  const search=await req('sub','admin/search?q=Invité');assert.equal(search.status,200);assert.equal(search.players[0].id,guest.account.id);
  const gift=op({playerId:guest.account.id,amount:250});
  for(let retry=0;retry<2;retry++)assert.equal((await req('sub', 'admin/gift',gift)).status,200);
  const recipient=(await req('guest2','restore',{name:'Invité cartes',code:guestCode})).account.profile;
  assert.equal(recipient.coins,250);assert.equal(recipient.adminCredits,250);assert.equal(recipient.adminCreditsSeen,0);
  assert.equal(recipient.survivalCoinsEarned,0);assert.equal(recipient.tournamentCoinsEarned,0);
  for(const amount of [-100,0,1.5,1000000000])assert.equal((await req('sub','admin/gift',op({playerId:guest.account.id,amount}))).status,400);
  for(const path of ['admin/remove','admin/card-gift','admin/promote'])assert.equal((await req('sub',path,op({playerId:guest.account.id,amount:100,card:'pro',role:'admin'}))).status,403);
  const unchanged=(await req('guest','session')).account;assert.equal(unchanged.profile.coins,250);assert.equal(unchanged.role,'player');assert.deepEqual(unchanged.profile.giftedBattleCards,[]);
  await req('guest2','notices/ack',op({credits:250,debits:0}));assert.equal((await req('guest','session')).account.profile.adminCreditsSeen,250);
  const removed=await req('admin','admin/remove',op({playerId:guest.account.id,amount:250}));assert.equal(removed.status,200);assert.equal(removed.recipient.coins,0);
  assert.equal((await req('guest2','session')).account.profile.adminDebits,250);
 });
 await t.test('Joueurs et seniors ne peuvent ni chercher ni modifier les pièces',async()=>{
  const senior=await req('senior','account',{name:'Senior pièces',code:code()});await req('admin','admin/promote',op({playerId:senior.account.id,role:'senior'}));
  for(const who of ['guest','senior']){
   assert.equal((await req(who,'admin/search?q=Invité')).status,403);
   for(const path of ['admin/gift','admin/remove','admin/card-gift','admin/promote'])assert.equal((await req(who,path,op({playerId:guest.account.id,amount:10,card:'pro',role:'admin'}))).status,403);
  }
  const p=(await req('guest','session')).account.profile;assert.equal(p.coins,0);assert.deepEqual(p.giftedBattleCards,[]);
 });
 await t.test('Admin et sous-admin choisissent leur carte ou une carte de victoire sans inventer des victoires',async()=>{
  for(const who of ['admin','sub'])for(const card of ['classic','volcano','ice','pro','auto']){
   const result=await req(who,'cards/select',op({card}));assert.equal(result.status,200);assert.equal(result.account.profile.selectedBattleCard,card);assert.equal((await req(who,'session')).account.profile.selectedBattleCard,card);
  }
  assert.equal((await req('guest','cards/select',op({card:'pro',role:'admin',tournamentsWon:200,giftedBattleCards:['pro']}))).status,403);
  for(const card of ['unknown','toString',null])assert.equal((await req('sub','cards/select',op({card}))).status,400);
  const chosen=await req('sub','cards/select',op({card:'subadmin'}));assert.equal(chosen.status,200);assert.equal((await req('sub2','session')).account.profile.selectedBattleCard,'subadmin');
 });
 await t.test('Carte offerte persistante : reconnexion, répétition sûre et statistiques inchangées',async()=>{
  const gift=op({playerId:guest.account.id,card:'pro'});
  assert.equal((await req('admin','admin/card-gift',gift)).status,200);assert.equal((await req('admin','admin/card-gift',gift)).status,200);
  const restored=await req('guest2','restore',{name:'Invité cartes',code:guestCode}),p=restored.account.profile;
  assert.deepEqual(p.giftedBattleCards,['pro']);assert.equal(p.selectedBattleCard,'pro');assert.equal(p.tournamentsWon,0);assert.equal(p.coins,0);assert.equal(p.survivalCoinsEarned,0);assert.equal(p.tournamentCoinsEarned,0);
  assert.equal((await req('guest2','cards/select',op({card:'classic'}))).status,200);
  await req('admin','admin/card-gift',gift);assert.equal((await req('guest','session')).account.profile.selectedBattleCard,'classic');
  assert.equal((await req('guest','cards/select',op({card:'pro'}))).status,200);
  await req('guest','preferences',op({hero:'bat',level:5,selectedBattleCard:'ice',giftedBattleCards:['ice']}));
  assert.equal((await req('guest','cards/select',op({card:'ice'}))).status,403);
  for(const card of ['classic','volcano','ice'])assert.equal((await req('admin','admin/card-gift',op({playerId:guest.account.id,card}))).status,200);
  assert.equal((await req('admin','admin/card-gift',op({playerId:admin.account.id,card:'pro'}))).account.profile.selectedBattleCard,'pro');
  assert.equal((await req('admin','admin/card-gift',op({playerId:guest.account.id,card:'auto'}))).status,400);
  assert.equal((await req('admin','admin/card-gift',op({playerId:randomUUID(),card:'pro'}))).status,404);
 });
 await t.test('Cartes méritées toujours disponibles et nouveaux montants Noël',async()=>{
  const plain=await req('plain','account',{name:'Champion normal',code:code()});
  for(const wins of [0,9,10,19,20,21,199,200,201]){
   await db.query("UPDATE players SET profile=jsonb_set(profile,'{tournamentsWon}',$1::jsonb) WHERE id=$2",[String(wins),plain.account.id]);
   for(const [card,threshold] of [['classic',0],['ice',10],['pro',20],['volcano',200],['auto',0]]){
    const result=await req('plain','cards/select',op({card}));assert.equal(result.status,wins>=threshold?200:403,card+' à '+wins+' victoires');
   }
  }
  await req('admin','admin/card-gift',op({playerId:plain.account.id,card:'volcano'}));
  await db.query("UPDATE players SET profile=jsonb_set(profile,'{tournamentsWon}','0'::jsonb) WHERE id=$1",[plain.account.id]);
  assert.equal((await req('plain','cards/select',op({card:'volcano'}))).status,200);
  assert.deepEqual(['astro','trickster','reindeer','nutcracker','santa'].map(salePrice),[400,3000,4000,1200,40000]);assert.equal(CHRISTMAS_GIFT.amount,25000);
 });
});
