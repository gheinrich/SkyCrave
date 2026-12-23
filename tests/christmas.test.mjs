import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID,randomBytes} from 'node:crypto';
import {PGlite} from '@electric-sql/pglite';
import {createHandler,CHRISTMAS_GIFT,salePrice} from '../server/api.mjs';

test('Cadeau Noël : horaires Paris et récompense unique par compte partagé',async t=>{
 const db=new PGlite();t.after(()=>db.close());
 await db.exec(await readFile(new URL('../netlify/database/migrations/20261221_accounts/migration.sql',import.meta.url),'utf8'));
 await db.exec(await readFile(new URL('../netlify/database/migrations/20261222_player_roles/migration.sql',import.meta.url),'utf8'));
 let time=CHRISTMAS_GIFT.start-1;
 const secret=randomBytes(32).toString('hex'),recovery=randomBytes(16).toString('hex'),origin='https://arena.example',cookies={};
 let handler=createHandler({db,adminSecret:secret,now:()=>time});
 async function request(who,path,body){
  const r=await handler(new Request(origin+'/api/'+path,{method:body?'POST':'GET',headers:{Origin:origin,'Content-Type':'application/json',...(cookies[who]?{Cookie:cookies[who]}:{})},...(body?{body:JSON.stringify(body)}:{})}),{ip:who});
  if(r.headers.has('set-cookie'))cookies[who]=r.headers.get('set-cookie').split(';')[0];
  return {status:r.status,...await r.json()};
 }
 const op=(more={})=>({operationId:randomUUID(),...more});
 await request('one','account',{name:'Noel',code:recovery});
 await request('two','restore',{name:'Noel',code:recovery});
 await request('last','account',{name:'Derniere seconde',code:randomBytes(16).toString('hex')});
 await request('late','account',{name:'Trop tard',code:randomBytes(16).toString('hex')});
 await t.test('UTC fixe : 09 h UTC = 10 h Paris en décembre ; refus avant ouverture',async()=>{
  assert.equal(new Date(CHRISTMAS_GIFT.start).toISOString(),'2026-12-24T09:00:00.000Z');
  assert.equal(CHRISTMAS_GIFT.end-CHRISTMAS_GIFT.start,86400000);
  assert.equal((await request('one','christmas/claim',op({now:CHRISTMAS_GIFT.start,amount:900000}))).status,409);
  assert.equal((await request('one','session')).account.profile.coins,0);
 });
 await t.test('Exactement 10 h : deux ordinateurs, deux clics, un seul versement',async()=>{
  time=CHRISTMAS_GIFT.start;
  const results=await Promise.all([request('one','christmas/claim',op({amount:1,playerId:'another'})),request('two','christmas/claim',op({amount:999999999}))]);
  assert.deepEqual(results.map(r=>r.status),[200,200]);
  assert.equal(results.reduce((sum,r)=>sum+r.reward,0),25000);
  const state=await request('two','session');assert.equal(state.account.profile.coins,25000);assert.equal(state.account.profile.christmasGift2026,true);assert.equal(state.serverTime,time);assert.equal(state.account.profile.survivalCoinsEarned,0);assert.equal(state.account.profile.tournamentCoinsEarned,0);
 });
 await t.test('Autre joueur, reconnexion, redémarrage serveur, nouvelles opérations : jamais deux cadeaux',async()=>{
  handler=createHandler({db,adminSecret:secret,now:()=>time});
  await request('three','restore',{name:'Noel',code:recovery});
  assert.equal((await request('three','christmas/claim',op())).reward,0);
  assert.equal((await request('three','session')).account.profile.coins,25000);
  assert.equal((await request('anonymous','christmas/claim',op())).status,401);
  await request('admin','admin/claim',{name:'dark silver',code:randomBytes(16).toString('hex'),setupKey:secret});
  assert.equal((await request('admin','christmas/claim',op())).reward,25000);
  assert.equal((await request('admin','christmas/claim',op())).reward,0);
 });
 const retry=op();
 await t.test('Dernière milliseconde acceptée ; 25 décembre 10 h exclu',async()=>{
  time=CHRISTMAS_GIFT.end-1;
  const r=await request('last','christmas/claim',retry);assert.equal(r.reward,25000);
  time=CHRISTMAS_GIFT.end;
  assert.equal((await request('late','christmas/claim',op())).status,409);
  assert.equal((await request('late','session')).account.profile.coins,0);
  assert.equal((await request('last','christmas/claim',retry)).status,200);
  assert.equal((await request('last','christmas/claim',op())).reward,0);
  assert.equal((await request('last','session')).account.profile.coins,25000);
 });
 await t.test('Un ancien profil sans marqueur reçoit son cadeau ; plafond sans versement partiel',async()=>{
  time=CHRISTMAS_GIFT.start+10000;
  const late=(await request('late','session')).account;
  await db.query("UPDATE players SET profile=(profile-'christmasGift2026') || '{\"coins\":999999998}'::jsonb WHERE id=$1",[late.id]);
  assert.equal((await request('late','christmas/claim',op())).status,409);
  assert.equal((await request('late','session')).account.profile.christmasGift2026,undefined);
  await db.query("UPDATE players SET profile=jsonb_set(profile,'{coins}','200'::jsonb) WHERE id=$1",[late.id]);
  assert.equal((await request('late','christmas/claim',op())).account.profile.coins,25200);
 });
 await t.test('All Might à −10 % : cadeau dépensable au prix exact, autres promos conservées',async()=>{
  assert.equal(salePrice('allmight'),4500);assert.equal(salePrice('dobby'),7500);assert.equal(salePrice('voldemort'),900000);
  const purchase=await request('one','purchase',op({hero:'allmight'}));assert.equal(purchase.account.profile.coins,20500);assert.ok(purchase.account.profile.owned.includes('allmight'));
 });
});
