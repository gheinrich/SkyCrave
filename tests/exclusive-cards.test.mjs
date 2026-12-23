import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID,randomBytes} from 'node:crypto';
import {PGlite} from '@electric-sql/pglite';
import {createHandler} from '../server/api.mjs';
test('Choix des cartes : statut propre, cartes de victoire, reconnexion et révocation',async t=>{
 const db=new PGlite();t.after(()=>db.close());
 for(const name of ['20261221_accounts','20261222_player_roles'])await db.exec(await readFile(new URL('../netlify/database/migrations/'+name+'/migration.sql',import.meta.url),'utf8'));
 const secret=randomBytes(32).toString('hex'),code=()=>randomBytes(16).toString('hex'),recovery=code(),cookies={};
 const handler=createHandler({db,adminSecret:secret}),op=data=>({...data,operationId:randomUUID()});
 async function req(who,path,body){
  const r=await handler(new Request('https://arena.example/api/'+path,{method:body?'POST':'GET',headers:{Origin:'https://arena.example','Content-Type':'application/json',...(cookies[who]?{Cookie:cookies[who]}:{})},...(body?{body:JSON.stringify(body)}:{})}),{ip:who});
  if(r.headers.has('set-cookie'))cookies[who]=r.headers.get('set-cookie').split(';')[0];return {status:r.status,...await r.json()};
 }
 const owner=await req('a','admin/claim',{name:'dark silver',code:code(),setupKey:secret});
 const player=await req('p','account',{name:'Changements de rôle',code:recovery});
 await req('p2','restore',{name:player.account.name,code:recovery});
 await req('a','admin/gift',op({playerId:player.account.id,amount:1234}));
 assert.equal(owner.account.profile.selectedBattleCard,'admin');
 const roles=['player','senior','subadmin','admin'];
 for(const from of roles)for(const to of roles){
  const current=(await req('p','session')).account.role;
  if(current!==from)assert.equal((await req('a','admin/promote',op({playerId:player.account.id,role:from}))).status,200);
  if(from!==to)assert.equal((await req('a','admin/promote',op({playerId:player.account.id,role:to}))).status,200);
  for(const who of ['p','p2']){
   const a=(await req(who,'session')).account;assert.equal(a.role,to);assert.equal(a.profile.coins,1234);assert.equal(a.profile.tournamentsWon,0);
   if(['admin','subadmin'].includes(to))assert.equal(a.profile.selectedBattleCard,to);
   else assert.ok(!['admin','subadmin'].includes(a.profile.selectedBattleCard));
   assert.ok(!a.profile.giftedBattleCards.some(c=>['admin','subadmin'].includes(c)));
  }
  for(const card of ['admin','subadmin','auto','classic','pro']){
   const reserved=['admin','subadmin'].includes(card),privileged=['admin','subadmin','senior'].includes(to);
   const allowed=reserved?card===to:card==='auto'||card==='classic'||card==='pro'&&privileged;
   assert.equal((await req('p','cards/select',op({card}))).status,allowed?200:403,from+' → '+to+' : '+card);
   if(allowed){assert.equal((await req('p2','session')).account.profile.selectedBattleCard,card);await req('p','preferences',op({hero:'bat',level:5}));assert.equal((await req('p','session')).account.profile.selectedBattleCard,card);}
  }
  if(['admin','subadmin'].includes(to))await req('p','cards/select',op({card:to}));
 }
 for(const card of ['admin','subadmin'])assert.equal((await req('a','admin/card-gift',op({playerId:player.account.id,card}))).status,400);
 await req('a','admin/promote',op({playerId:player.account.id,role:'player'}));
 await req('p','cards/select',op({card:'auto'}));
 const changed=await req('p','preferences',op({hero:'bat',level:5,role:'admin',roleAssigned:true,selectedBattleCard:'admin'}));
 assert.equal(changed.account.role,'player');assert.equal(changed.account.profile.selectedBattleCard,'auto');
 await db.query(`UPDATE players SET profile=jsonb_set(jsonb_set(profile,'{selectedBattleCard}','"subadmin"'),'{giftedBattleCards}','["admin","subadmin","ice"]') WHERE id=$1`,[player.account.id]);
 const migrated=(await req('p2','session')).account.profile;assert.equal(migrated.selectedBattleCard,'auto');assert.deepEqual(migrated.giftedBattleCards,['ice']);
 const shadowCode=code(),shadow=await req('s','account',{name:'xX_Shadowfall_Xx',code:shadowCode});
 assert.equal(shadow.account.profile.selectedBattleCard,'subadmin');
 await req('a','admin/promote',op({playerId:shadow.account.id,role:'player'}));
 const restored=(await req('s2','restore',{name:shadow.account.name,code:shadowCode})).account;
 assert.equal(restored.role,'player');assert.equal(restored.profile.selectedBattleCard,'auto');assert.equal(restored.profile.coins,1000000);
 assert.equal((await req('a','admin/search?q=shadow')).players[0].role,'player');
 assert.equal((await req('a','leaderboard')).players.find(p=>p.id===shadow.account.id).role,'player');
 assert.equal((await req('s','admin/gift',op({playerId:player.account.id,amount:1}))).status,403);
 await req('a','admin/promote',op({playerId:player.account.id,role:'admin'}));
 const self=await req('p','admin/promote',op({playerId:player.account.id,role:'senior'}));
 assert.equal(self.account.role,'senior');assert.equal(self.account.profile.selectedBattleCard,'auto');
 assert.equal((await req('p','admin/promote',op({playerId:player.account.id,role:'admin'}))).status,403);
});
