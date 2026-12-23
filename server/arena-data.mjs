// Shared catalog and progression rules, used by the local game and account server.
const QUEST_CATALOG=[
 {id:'hits',title:'Réussir 10 attaques',stat:'hits',target:10,reward:100},
 {id:'slad',title:'Gagner un combat de tournoi avec Slad',stat:'slad',target:1,reward:500},
 {id:'survive',title:'Survivre 50 secondes en une survie',stat:'survive',target:50,reward:300},
 {id:'kos',title:'Réussir 3 K.-O. contre le CPU',stat:'kos',target:3,reward:180},
 {id:'powers',title:'Toucher avec 3 pouvoirs',stat:'powers',target:3,reward:150},
 {id:'wins',title:'Gagner 2 combats contre le CPU',stat:'wins',target:2,reward:250},
 {id:'jumps',title:'Faire 20 sauts en combat',stat:'jumps',target:20,reward:100},
 {id:'damage',title:'Infliger 200 % de dégâts',stat:'damage',target:200,reward:200}
];
const COSMETICS=[
 {id:'aurora',kind:'skin',name:'Tenue Aurore',price:800,color:'#71e9de',dark:'#184c63',trim:'#f9edab',description:'15 créations polaires : vêtements, accessoires et matières adaptés à chaque combattant.'},
 {id:'shadow',kind:'skin',name:'Tenue Minuit',price:1500,color:'#7759ba',dark:'#212038',trim:'#bba4ff',description:'15 créations nocturnes : chaque combattant possède sa propre silhouette et ses accessoires.'},
 {id:'royal',kind:'skin',name:'Tenue Royale',price:2500,color:'#dcae3c',dark:'#604828',trim:'#fff1b0',description:'15 créations royales : broderies, tissus précieux et ornements propres à chaque personnage.'},
 {id:'frost',kind:'effect',name:'Impacts de glace',price:400,color:'#8df0ff',description:'Des éclats de glace accompagnent tes coups.'},
 {id:'flame',kind:'effect',name:'Impacts de feu',price:700,color:'#ff9760',description:'Des braises jaillissent à chaque impact.'},
 {id:'rainbow',kind:'effect',name:'Impacts arc-en-ciel',price:1200,color:'#d6a5ff',description:'Des impacts aux couleurs changeantes.'},
 {id:'confetti',kind:'victory',name:'Pluie de confettis',price:600,color:'#ff91bf',description:'Une pluie multicolore pour ta victoire.'},
 {id:'fireworks',kind:'victory',name:'Feu d’artifice',price:1500,color:'#ffe192',description:'Des explosions lumineuses sur l’écran de victoire.'}
];
function parisDay(time=Date.now()){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(time));
 return ['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-');
}
function questsForDay(day){
 const index=Math.floor((Date.parse(day+'T12:00:00Z')-Date.parse('2026-12-22T12:00:00Z'))/86400000);
 const start=((index*3)%QUEST_CATALOG.length+QUEST_CATALOG.length)%QUEST_CATALOG.length;
 return Array.from({length:3},(_,i)=>QUEST_CATALOG[(start+i)%QUEST_CATALOG.length]);
}
function normalizeExpansion(raw={}){
 const owned=Array.isArray(raw?.owned)?[...new Set(raw.owned.filter(id=>COSMETICS.some(c=>c.id===id)))]:[];
 const equipped={};for(const kind of ['skin','effect','victory'])equipped[kind]=owned.includes(raw?.equipped?.[kind])&&COSMETICS.some(c=>c.id===raw.equipped[kind]&&c.kind===kind)?raw.equipped[kind]:null;
 const daily=raw?.daily&&/^\d{4}-\d{2}-\d{2}$/.test(raw.daily.day)?{day:raw.daily.day,stats:{},claimed:[]} : null;
 if(daily){for(const q of QUEST_CATALOG)daily.stats[q.stat]=Number.isFinite(raw.daily.stats?.[q.stat])?Math.max(0,Math.min(100000,raw.daily.stats[q.stat])):0;daily.claimed=questsForDay(daily.day).filter(q=>raw.daily.claimed?.includes(q.id)).map(q=>q.id);}
 return {owned,equipped,daily,match:raw?.match&&typeof raw.match.id==='string'?raw.match:null};
}
function expansionFor(profile,time=Date.now()){
 profile.expansion=normalizeExpansion(profile.expansion);const e=profile.expansion,day=parisDay(time);
 if(e.daily?.day!==day)e.daily={day,stats:{},claimed:[]};return e;
}
function recordTournamentQuest(profile,hero,time=Date.now()){
 const d=expansionFor(profile,time).daily;d.stats.wins=(d.stats.wins||0)+1;if(hero==='vampire')d.stats.slad=(d.stats.slad||0)+1;
}
function cosmeticPrice(item,role){return role==='admin'||role==='subadmin'||role==='senior'&&item.price<3000?0:item.price;}
function mutateExpansion(profile,action,body,time=Date.now(),role='player'){
 const e=expansionFor(profile,time),d=e.daily;
 if(action==='start'){
  if(!['solo','tournament','survival','boss'].includes(body.mode)||!profile.owned.includes(body.hero))throw Error('Combat invalide.');
  e.match={id:body.operationId,mode:body.mode,hero:body.hero,day:d.day,startedAt:time,stats:{},ended:false};return {matchId:e.match.id};
 }
 if(action==='progress'){
  const m=e.match;if(!m||m.id!==body.matchId)throw Error('Ce combat a changé.');
  if(m.ended||m.day!==d.day)return {};
  const seconds=Math.max(0,(time-m.startedAt)/1000),caps={hits:Math.ceil(seconds*8+2),powers:Math.ceil(seconds*4+1),kos:Math.ceil(seconds/2),jumps:Math.ceil(seconds*12+3),damage:Math.ceil(seconds*500+50)};
  for(const [key,limit] of Object.entries(caps)){
   const n=body.stats?.[key];if(!Number.isFinite(n)||n<0||n>limit)throw Error('Progression de combat invalide.');
   const next=Math.max(m.stats[key]||0,n),delta=next-(m.stats[key]||0);m.stats[key]=next;d.stats[key]=Math.min(100000,(d.stats[key]||0)+delta);
  }
  if(m.mode==='survival'){const n=body.stats?.survive||0;if(!Number.isFinite(n)||n<0||n>seconds+1)throw Error('Temps de survie invalide.');d.stats.survive=Math.max(d.stats.survive||0,n);}
  if(body.ended){m.ended=true;if(body.won&&m.mode==='solo'&&seconds>=3)d.stats.wins=(d.stats.wins||0)+1;}
  return {};
 }
 if(action==='claim'){
  if(body.day!==d.day)throw Error('Les quêtes ont été renouvelées.');
  const q=questsForDay(d.day).find(q=>q.id===body.quest);if(!q)throw Error('Quête inconnue.');
  if(d.claimed.includes(q.id))return {reward:0};if((d.stats[q.stat]||0)<q.target)throw Error('Cette quête n’est pas encore terminée.');
  const reward=Math.min(q.reward,999999999-profile.coins);profile.coins+=reward;d.claimed.push(q.id);return {reward};
 }
 if(action==='buy'||action==='equip'){
  if(action==='equip'&&body.item===null&&['skin','effect','victory'].includes(body.kind)){e.equipped[body.kind]=null;return {};}
  const item=COSMETICS.find(c=>c.id===body.item);if(!item)throw Error('Accessoire inconnu.');
  if(!e.owned.includes(item.id)){
   if(action==='equip')throw Error('Achète cet accessoire avant de l’équiper.');const price=cosmeticPrice(item,role);
   if(profile.coins<price)throw Error('Tu n’as pas assez de pièces.');profile.coins-=price;e.owned.push(item.id);
  }
  e.equipped[item.kind]=item.id;return {};
 }
 throw Error('Action inconnue.');
}
export {QUEST_CATALOG,COSMETICS,parisDay,questsForDay,normalizeExpansion,expansionFor,recordTournamentQuest,cosmeticPrice,mutateExpansion};
