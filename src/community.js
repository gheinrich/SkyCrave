const STARTERS=['bat','demon','vampire'];
const TOUR_ROUNDS=['Premier tour','Deuxième tour','Quart de finale','Demi-finale','Finale'];
const TOUR_LEVELS=[2,3,12,14,17],TOUR_PRIZES=[0,20,50,150,500];
const UPGRADE_INFO={agility:{name:'Agilité'},toughness:{name:'Robustesse'},attack:{name:'Dégâts d’attaque'}};
const PENDING_RESULT='skybound-pending-result-v2';
let giftServerClock=null;
giftNow=()=>giftServerClock?giftServerClock.time+performance.now()-giftServerClock.at:null;
function freshProfile(){return {version:1,coins:0,coinStatsVersion:1,survivalCoinsEarned:0,tournamentCoinsEarned:0,coinStatsPartial:false,matchStatsVersion:1,survivalGamesPlayed:0,tournamentsPlayed:0,matchStatsPartial:false,owned:[...STARTERS],upgradeVersion:2,heroUpgrades:{},run:null,tournamentsWon:0,christmasGift2026:false,selectedBattleCard:'auto',giftedBattleCards:[],selectedHero:'bat',level:5};}
let account=null,profile=freshProfile(),saveFailed=false,inTournament=false,lastTournamentResult=false;
let creatingAccount=false,registration=null,preferencesTimer=null,hydrating=false,shopBusy=false,tourBusy=false,resultBusy=false;
let queue=Promise.resolve(),pendingResult=null,adminRecipient=null,adminPlayers=[],adminGiving=false,adminSearchVersion=0;
try{pendingResult=JSON.parse(sessionStorage.getItem(PENDING_RESULT)||'null');}catch{}
const activeAccount=()=>account;
const currentRole=()=>account?.role||'player';
const isSenior=()=>account?.role==='senior';
const isAdmin=()=>account?.role==='admin';
const isSubAdmin=()=>account?.role==='subadmin';
const ownsHero=id=>profile.owned.includes(id);
const heroPrice=id=>freeShopItem(id)?0:saleHeroPrice(id);
const upgradePrice=(key,hero=upgradeHero)=>freeUpgrade(key,hero)?0:(heroLevels(hero)[key]+1)*90;
const nameKey=name=>String(name).normalize('NFKC').trim().replace(/\s+/gu,' ').toLocaleLowerCase('fr-FR');
const operationId=()=>crypto.randomUUID();
function serial(work){const result=queue.then(work);queue=result.catch(()=>{});return result;}
async function api(path,body){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
 try{
  const response=await fetch('/api/'+path,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',redirect:'error',signal:controller.signal,
   ...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
  const data=await response.json();
  if(Number.isFinite(data.serverTime))giftServerClock={time:data.serverTime,at:performance.now()};
  if(!response.ok)throw Object.assign(new Error(data.error||'Le serveur ne répond pas.'),{status:response.status});
  return data;
 }catch(error){if(error.status)throw error;throw new Error('Connexion interrompue. Réessaie avec une connexion Internet.');}
 finally{clearTimeout(timeout);}
}
function acceptAccount(next,keepChoices=true){
 const same=account?.id===next?.id;
 account=next;profile=next?.profile||freshProfile();saveFailed=false;
 if(profile.run)profile.run.opponents=profile.run.opponents.map(id=>id==='voldemort'?'vampire':id);
 if(keepChoices&&same){profile.selectedHero=selectedHero;profile.level=Number($('difficulty').value);}
 renderWallet();
}
function saveProfile(){
 if(!account||hydrating)return !!account;
 clearTimeout(preferencesTimer);
 preferencesTimer=setTimeout(()=>flushPreferences().catch(()=>{}),350);return true;
}
async function flushPreferences(){
 clearTimeout(preferencesTimer);preferencesTimer=null;if(!account||hydrating)return;
 const id=account.id,body={hero:selectedHero,level:Number($('difficulty').value),operationId:operationId()};
 return serial(async()=>{
  if(account?.id!==id)return;
  try{const data=await api('preferences',body);if(account?.id===id)acceptAccount(data.account);}
  catch(error){saveFailed=true;renderWallet();throw error;}
 });
}
async function refreshProfile(){
 if(!account||document.hidden||!['menu','shop','admin','leaderboard','tournament'].includes(state)||shopBusy||tourBusy||resultBusy)return;
 const id=account.id;
 return serial(async()=>{
  try{
   const data=await api('session');if(account?.id!==id)return;
   if(!data.account){account=null;profile=freshProfile();state='menu';for(const panel of ['shopScreen','adminScreen','leaderboardScreen','tournamentScreen'])$(panel).hidden=true;openAccounts();$('accountError').textContent='Ta session a expiré. Retrouve ton compte avec ton code personnel.';return;}
   acceptAccount(data.account);if(state==='shop')renderShop();
  }catch{saveFailed=true;renderWallet();}
 });
}
function getCoinNotice(){
 if(!account)return null;
 return {key:account.key,credits:profile.adminCredits||0,debits:profile.adminDebits||0,creditsSeen:profile.adminCreditsSeen||0,debitsSeen:profile.adminDebitsSeen||0};
}
async function acknowledgeCoinNotice(notice){
 if(account?.key!==notice.key)return;
 const id=account.id;
 await serial(async()=>{
  if(account?.id!==id)return;
  const data=await api('notices/ack',{credits:notice.credits,debits:notice.debits,operationId:operationId()});
  if(account?.id===id)acceptAccount(data.account);
 });
}
function renderCombatCard(){
 renderCombatRank();
 $('combatCard').hidden=!account;$('accountBtn').hidden=!account;$('communityActions').hidden=!account;$('adminBtn').hidden=!canGiveCoins();$('adminBtn').textContent=isSubAdmin()?'Donner des pièces':'Administration';
 $('combatEarningsNote').hidden=!account||!profile.coinStatsPartial;
 $('combatMatchesNote').hidden=!account||!profile.matchStatsPartial;
 if(!account)return;
 renderCombatCoins();
 $('combatName').textContent=account.name;$('combatStatus').textContent=roleLabel();
 $('combatWins').textContent=profile.tournamentsWon.toLocaleString('fr-FR');$('combatCard').classList.toggle('admin-card',isAdmin());
}
function renderAccountPicker(){
 $('accountCancel').hidden=!account;$('accountLogout').hidden=!account;
 $('accountTitle').textContent=account?'Ton compte.':'Entre dans l’arène.';
}
function protectedAccountHint(){
 const mode=$('accountMode').value;
 $('codeField').hidden=mode!=='restore';$('setupField').hidden=mode!=='admin';
 $('protectedAccountNote').hidden=nameKey($('accountName').value)!=='dark silver';
 $('accountCreate').textContent=mode==='restore'?'Retrouver mon compte':mode==='admin'?'Préparer mon compte admin':'Créer mon compte';
 if(mode==='admin')$('accountName').value='dark silver';
 $('accountName').readOnly=mode==='admin';
}
function accountBusy(busy){
 creatingAccount=busy;
 for(const id of ['accountCreate','accountCancel','accountLogout','accountMode','accountName','accountCode','accountSetupKey','recoveryContinue','recoveryBack'])$(id).disabled=busy;
}
function openAccounts(){
 if(!['menu','account'].includes(state))return;
 state='account';clearInput();$('accountError').textContent='';$('accountScreen').hidden=false;$('menu').inert=true;
 registration=null;$('recoveryPanel').hidden=true;$('accountForm').hidden=false;$('accountName').value='';$('accountCode').value='';$('accountSetupKey').value='';
 $('accountMode').value=account?'restore':'create';protectedAccountHint();renderAccountPicker();syncMusic();$('accountName').focus({preventScroll:true});
}
function closeAccounts(){
 if(state!=='account'||!account||creatingAccount)return;
 registration=null;$('recoveryCode').textContent='';$('accountCode').value='';$('accountSetupKey').value='';
 state='menu';$('accountScreen').hidden=true;$('menu').inert=false;renderWallet();$('accountBtn').focus({preventScroll:true});
}
function activateAccount(next){
 clearTimeout(preferencesTimer);preferencesTimer=null;hydrating=true;
 acceptAccount(next,false);selectedHero=profile.selectedHero;$('difficulty').value=String(profile.level);chooseHero(selectedHero);hydrating=false;
 inTournament=false;lastTournamentResult=false;$('accountScreen').hidden=true;$('menu').inert=false;state='menu';
 registration=null;$('recoveryCode').textContent='';$('accountCode').value='';$('accountSetupKey').value='';menu();renderWallet();
 announce('Bienvenue, '+account.name+'.');
 if(pendingResult?.accountId===account.id)recoverPendingResult();recoverSurvivalRewards();
}
function newPersonalCode(){
 const bytes=crypto.getRandomValues(new Uint8Array(16));
 const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
 return 'SKY-'+hex.match(/.{8}/g).join('-');
}
async function createAccount(value){
 if(state!=='account'||creatingAccount)return;
 const name=String(value).normalize('NFKC').trim().replace(/\s+/gu,' '),mode=$('accountMode').value;
 if(!name||[...name].length>24||!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} _’'\-]*$/u.test(name)){$('accountError').textContent='Choisis un nom de 1 à 24 caractères : lettres, chiffres, espaces, tirets ou apostrophes.';return;}
 $('accountError').textContent='';
 if(mode==='restore'){
  accountBusy(true);
  try{await flushPreferences();const data=await serial(()=>api('restore',{name,code:$('accountCode').value}));activateAccount(data.account);}
  catch(error){$('accountError').textContent=error.message;}finally{accountBusy(false);}
  return;
 }
 if(mode==='create'&&nameKey(name)==='dark silver'){$('accountError').textContent='Ce nom est réservé. Choisis « Retrouver mon compte » ou « Première activation admin ».';return;}
 if(mode==='admin'&&!$('accountSetupKey').value.trim()){$('accountError').textContent='Entre la clé d’activation configurée par le propriétaire dans Netlify.';return;}
 registration={name,code:newPersonalCode(),...(mode==='admin'?{setupKey:$('accountSetupKey').value.trim()}:{}),path:mode==='admin'?'admin/claim':'account'};
 $('recoveryName').textContent=name;$('recoveryCode').textContent=registration.code;
 $('accountForm').hidden=true;$('recoveryPanel').hidden=false;$('recoveryCode').focus({preventScroll:true});$('accountScreen').querySelector('.dialog').scrollTop=0;
}
async function finishRegistration(){
 if(!registration||creatingAccount)return;accountBusy(true);$('accountError').textContent='';
 try{
  await flushPreferences();const {path,...body}=registration;
  const data=await serial(()=>api(path,body));activateAccount(data.account);
 }catch(error){$('accountError').textContent=error.message;}
 finally{accountBusy(false);}
}
function downloadRecovery(){
 if(!registration)return;
 const text='Skybound Arena\nSite : '+location.origin+'\nPseudo : '+registration.name+'\nCode personnel : '+registration.code+'\n\nGarde ce fichier privé. Ce code donne accès à ton compte.\n';
 const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');
 a.href=url;a.download='Skybound-mon-code-personnel.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function logoutAccount(){
 if(creatingAccount)return;accountBusy(true);
 try{await flushPreferences();await serial(()=>api('logout',{}));account=null;profile=freshProfile();renderWallet();openAccounts();}
 catch(error){$('accountError').textContent=error.message;}finally{accountBusy(false);}
}
async function initializeAccounts(){
 openAccounts();accountBusy(true);$('accountHint').textContent='Connexion au serveur du jeu…';
 try{const data=await api('session');if(data.account)activateAccount(data.account);}
 catch(error){$('accountError').textContent=error.message;}
 finally{accountBusy(false);$('accountHint').textContent='Crée ton pseudo, puis garde ton code personnel pour retrouver ton compte sur un autre ordinateur.';}
}
function renderWallet(){
 renderCombatCard();renderCoinNotice();renderChristmasGift();for(const el of document.querySelectorAll('[data-coins]'))el.textContent=profile.coins.toLocaleString('fr-FR');
 $('saveNote').textContent=saveFailed?'Connexion indisponible. Les dernières données confirmées sont conservées sur le serveur.':'Compte et progression sauvegardés en ligne.';
 $('tournamentBtn').textContent=profile.run?'Reprendre mon tournoi':'Tournoi CPU · Gagner des pièces';
 for(const button of document.querySelectorAll('[data-hero]')){
  const id=button.dataset.hero,owned=ownsHero(id);button.hidden=!owned;button.classList.toggle('locked',!owned);button.setAttribute('aria-pressed',String(selectedHero===id));
  if(HEROES[id].price)button.querySelector('small').textContent=owned?({astro:'Cadeau · Chapeau',trickster:'Coup · Téléportation',reindeer:'Bois · Charge',nutcracker:'Bâton · Téléportation',santa:'Cadeaux · Traîneau',trooper:'Blaster · 2 s',jedi:'Sabre · 50 %',batman:'Chauves-souris',allmight:'Abdos · 50 %',pattenrond:'Griffures · Téléportation',dobby:'Téléportation',voldemort:'Sort fatal'}[id]):freeShopItem(id)?'Gratuit · '+roleLabel():saleHeroPrice(id).toLocaleString('fr-FR')+' pièces';
  button.setAttribute('aria-label',(owned?'Choisir ':'Débloquer ')+HEROES[id].name+(owned?'':' dans la boutique'));
 }
 for(const option of $('netHero').options)option.disabled=!ownsHero(option.value);renderHomePromotions();
}
async function claimChristmasGift(){
 const id=account?.id;
 return serial(async()=>{
  if(!id||account?.id!==id)throw Error('Reconnecte-toi pour ouvrir ton cadeau.');
  const data=await api('christmas/claim',{operationId:'christmas-gift-2026'});
  if(account?.id===id)acceptAccount(data.account);
  return data;
 });
}
function applyUpgrades(f){applyHeroUpgrades(f);}
function openShop(){if(state!=='menu')return;upgradeHero=selectedHero;state='shop';clearInput();$('shopMessage').textContent='';$('shopScreen').hidden=false;renderShop();refreshProfile();$('shopClose').focus({preventScroll:true});}
function closeShop(){if(state!=='shop'||shopBusy)return;state='menu';$('shopScreen').hidden=true;renderWallet();$('shopBtn').focus();}
function renderShop(){
 renderWallet();renderUpgradePicker();$('upgradeHero').disabled=shopBusy;$('shopClose').disabled=shopBusy;
 for(const id of ['trooper','batman','jedi','allmight','dobby','pattenrond','voldemort','santa','nutcracker','reindeer','trickster','astro']){
  const button=$('buy-'+id),owned=ownsHero(id),price=heroPrice(id);button.disabled=shopBusy||owned||profile.coins<price;
  button.textContent=owned?'Débloqué ✓':freeShopItem(id)?'Débloquer gratuitement':'Acheter · '+price.toLocaleString('fr-FR')+' pièces';renderSalePrice(id);
 }
 for(const key of Object.keys(UPGRADE_INFO)){
  renderUpgradeSale(key);const n=heroLevels()[key],button=$('upgrade-'+key);$('level-'+key).textContent=n+' / '+UPGRADE_LIMIT;button.disabled=shopBusy||n>=UPGRADE_LIMIT||profile.coins<upgradePrice(key);
  button.textContent=n>=UPGRADE_LIMIT?'Niveau maximum':freeUpgrade(key)?'Améliorer gratuitement':'Améliorer · '+upgradePrice(key)+' pièces';
 }
 drawPortraits();
}
// Retain the operation key after an uncertain response, to make a retry safe.
let shopAttempt=null;
async function shopAction(path,fields){
 if(shopBusy||state!=='shop')return false;
 shopBusy=true;renderShop();$('shopMessage').textContent='Enregistrement…';
 const signature=JSON.stringify([path,fields]);
 if(shopAttempt?.signature!==signature)shopAttempt={signature,body:{...fields,operationId:operationId()}};
 try{
  const data=await serial(()=>api(path,shopAttempt.body));acceptAccount(data.account);shopAttempt=null;
  if(path==='purchase'){chooseHero(fields.hero);$('shopMessage').textContent=HEROES[fields.hero].name+' débloqué !';}
  else $('shopMessage').textContent=HEROES[fields.hero].name+' · '+UPGRADE_INFO[fields.upgrade].name+' : niveau '+heroLevels(fields.hero)[fields.upgrade]+'.';
  return true;
 }catch(error){if(error.status&&error.status<500)shopAttempt=null;$('shopMessage').textContent=error.message;return false;}
 finally{shopBusy=false;renderShop();}
}
function buyHero(id){if(!['trooper','batman','jedi','allmight','dobby','pattenrond','voldemort','santa','nutcracker','reindeer','trickster','astro'].includes(id)||ownsHero(id))return;return shopAction('purchase',{hero:id});}
function buyUpgrade(key){if(!Object.hasOwn(UPGRADE_INFO,key)||!ownsHero(upgradeHero)||heroLevels()[key]>=UPGRADE_LIMIT)return;return shopAction('upgrade',{upgrade:key,hero:upgradeHero});}
async function renderLeaderboard(){
 $('rankingCount').textContent='Chargement du classement…';
 try{
  const data=await api('leaderboard'),rows=$('leaderboardRows');rows.replaceChildren();
  data.players.forEach((entry,index)=>{
   const row=document.createElement('tr'),rank=document.createElement('td'),name=document.createElement('th'),wins=document.createElement('td');
   if(entry.id===account?.id)row.className='my-ranking';rank.className='ranking-place';rank.textContent=String(index+1);name.scope='row';name.textContent=entry.name;
   wins.className='ranking-wins';wins.textContent=entry.wins.toLocaleString('fr-FR');row.append(rank,name,wins);rows.append(row);
  });
  $('rankingCount').textContent=data.total+' joueurs inscrits · Classement commun à tous les ordinateurs';$('rankingEmpty').hidden=data.players.length>0;
 }catch(error){$('rankingCount').textContent=error.message;}
}
function openLeaderboard(){if(state!=='menu'||!account)return;state='leaderboard';clearInput();$('menu').inert=true;$('leaderboardScreen').hidden=false;renderLeaderboard();$('leaderboardClose').focus();}
function closeLeaderboard(){if(state!=='leaderboard')return;state='menu';$('leaderboardScreen').hidden=true;$('menu').inert=false;$('leaderboardBtn').focus();}
function adminMessage(message,error=false){$('adminMessage').textContent=message;$('adminMessage').classList.toggle('is-error',error);}
function drawAdmin(){
 renderAdminPermissions();
 if(!canGiveCoins()){closeAdmin();return;}
 const list=$('adminResults');list.replaceChildren();
 $('adminResultCount').textContent=adminPlayers.length+' joueur(s) trouvé(s)'+(adminPlayers.length===50?' · Précise le nom pour affiner':'');
 for(const entry of adminPlayers){
  const button=document.createElement('button'),name=document.createElement('strong'),detail=document.createElement('span');button.type='button';button.className='player-result';
  button.setAttribute('aria-pressed',String(entry.id===adminRecipient));button.disabled=adminGiving;name.textContent=entry.name;
  detail.textContent=roleLabel(entry.role)+' · '+entry.coins.toLocaleString('fr-FR')+' pièces · '+entry.wins+' tournoi(s) gagné(s)';button.append(name,detail);
  button.onclick=()=>{adminRecipient=entry.id;giftAttempt=null;adminMessage('');drawAdmin();$('giftAmount').focus();};list.append(button);
 }
 const target=adminPlayers.find(p=>p.id===adminRecipient);
 $('giftRecipient').textContent=target?.name||'Choisis un joueur dans la liste';$('giftBalance').textContent=target?'Solde : '+target.coins.toLocaleString('fr-FR')+' pièces':'Recherche son nom, puis sélectionne son profil.';
 renderPromotionControls(target?.role);
 $('adminCardSelect').disabled=!isAdmin()||!target||adminGiving;$('adminCardGive').disabled=!isAdmin()||!target||adminGiving;
 $('giftAmount').disabled=!target||adminGiving;$('adminGive').disabled=!target||adminGiving;$('adminRemove').disabled=!isAdmin()||!target||adminGiving||target.coins===0;$('adminClose').disabled=adminGiving;$('adminSearch').disabled=adminGiving;
 $('adminGive').textContent=adminGiving?'Modification en cours…':'Donner les pièces';
}
async function renderAdmin(){
 renderAdminPermissions();
 if(!canGiveCoins()){closeAdmin();return;}
 const version=++adminSearchVersion;$('adminResultCount').textContent='Recherche…';
 try{const data=await api('admin/search?q='+encodeURIComponent($('adminSearch').value));if(version!==adminSearchVersion)return;adminPlayers=data.players;drawAdmin();}
 catch(error){if(version===adminSearchVersion)$('adminResultCount').textContent=error.message;}
}
function openAdmin(){if(state!=='menu'||!canGiveCoins())return;state='admin';clearInput();adminRecipient=null;$('adminSearch').value='';adminMessage('');$('menu').inert=true;$('adminScreen').hidden=false;renderAdmin();$('adminSearch').focus();}
function closeAdmin(){if(state!=='admin'||adminGiving)return;state='menu';$('adminScreen').hidden=true;$('menu').inert=false;renderWallet();$('adminBtn').focus();}
let giftAttempt=null;
async function giveCoins(recipient,raw,action='give'){
 const removing=action==='remove';
 if(state!=='admin'||!canChangeCoins(action)||adminGiving)return;
 const amount=Number(raw);if(!Number.isSafeInteger(amount)||amount<1||amount>999999999){adminMessage('Entre un nombre entier de pièces, entre 1 et 999 999 999.',true);return;}
 if(!giftAttempt||giftAttempt.playerId!==recipient||giftAttempt.amount!==amount||giftAttempt.action!==action)giftAttempt={playerId:recipient,amount,action,operationId:operationId()};
 adminGiving=true;drawAdmin();adminMessage('');
 try{
  const data=await serial(()=>api(removing?'admin/remove':'admin/gift',giftAttempt));acceptAccount(data.account);giftAttempt=null;
  adminMessage(amount.toLocaleString('fr-FR')+(removing?' pièces retirées à ':' pièces données à ')+data.recipient.name+'.');
 }catch(error){if(error.status&&error.status<500)giftAttempt=null;adminMessage(error.message,true);}
 finally{adminGiving=false;await renderAdmin();}
}
function renderTournament(){
 const run=profile.run,round=run?.round||0;
 $('tourHero').textContent=HEROES[run?.hero||selectedHero].name;
 $('tourSteps').innerHTML=TOUR_ROUNDS.map((name,i)=>'<li class="'+(i<round?'completed':i===round?'current':'')+'"><span class="round-number">'+(i<round?'✓':i+1)+'</span><div><strong>'+name+'</strong><small>CPU '+TOUR_LEVELS[i]+' · Défaite : '+TOUR_PRIZES[i]+' pièces</small></div></li>').join('');
 $('tourOpponent').textContent=run?HEROES[run.opponents[round]].name+' · CPU '+TOUR_LEVELS[round]:'32 participants · 5 victoires pour le titre';
 $('tourPlay').textContent=tourBusy?'Enregistrement…':run?'Jouer : '+TOUR_ROUNDS[round]:'Commencer le tournoi';
 $('tourCashOut').hidden=!run;$('tourCashOut').textContent='Abandonner et encaisser '+TOUR_PRIZES[round]+' pièces';
 for(const id of ['tourPlay','tourCashOut','tourClose'])$(id).disabled=tourBusy;renderWallet();
}
function openTournament(){
 if(!['menu','over','tournament'].includes(state)||net.connected||resultBusy)return;
 gameMode='solo';inTournament=false;state='tournament';clearInput();$('resultScreen').hidden=true;$('hud').hidden=true;$('pauseBtn').hidden=true;$('app').classList.remove('playing');$('menu').hidden=false;$('tournamentScreen').hidden=false;renderTournament();syncMusic();$('tourPlay').focus();
}
function closeTournament(){if(state!=='tournament'||tourBusy)return;state='menu';$('tournamentScreen').hidden=true;$('tournamentBtn').focus();}
async function beginTournament(){
 if(state!=='tournament'||tourBusy||net.connected)return;
 if(pendingResult?.accountId===account?.id){recoverPendingResult();return;}
 tourBusy=true;renderTournament();
 try{
  await flushPreferences();const data=await serial(()=>api('tournament/start',{hero:selectedHero,operationId:operationId()}));acceptAccount(data.account);
  selectedHero=profile.run.hero;inTournament=true;lastTournamentResult=false;start();
 }catch(error){$('tourOpponent').textContent=error.message;}
 finally{tourBusy=false;if(state==='tournament'){for(const id of ['tourPlay','tourCashOut','tourClose'])$(id).disabled=false;$('tourPlay').textContent='Réessayer';}}
}
let abandonAttempt=null;
async function abandonTournament(){
 if(!profile.run||tourBusy)return;tourBusy=true;renderTournament();
 if(!abandonAttempt||abandonAttempt.runId!==profile.run.id||abandonAttempt.round!==profile.run.round)abandonAttempt={runId:profile.run.id,round:profile.run.round,operationId:operationId()};
 try{
  const data=await serial(()=>api('tournament/abandon',abandonAttempt));acceptAccount(data.account);abandonAttempt=null;inTournament=false;lastTournamentResult=false;menu();announce('Tournoi terminé : '+data.reward+' pièces.');
 }catch(error){if(error.status&&error.status<500)abandonAttempt=null;$('tourOpponent').textContent=error.message;}
 finally{tourBusy=false;for(const id of ['tourPlay','tourCashOut','tourClose'])$(id).disabled=false;}
}
function rememberResult(value){pendingResult=value;try{value?sessionStorage.setItem(PENDING_RESULT,JSON.stringify(value)):sessionStorage.removeItem(PENDING_RESULT);}catch{}}
async function sendResult(){
 if(!pendingResult||pendingResult.accountId!==account?.id||resultBusy)return;
 resultBusy=true;$('resultRetry').hidden=true;$('againBtn').disabled=true;$('resultMenuBtn').disabled=true;
 $('resultText').textContent='Enregistrement du résultat…';
 try{
  const data=await serial(()=>api('tournament/result',pendingResult.body));acceptAccount(data.account);rememberResult(null);
  if(data.qualified&&profile.run){$('resultEyebrow').textContent='TOURNOI · QUALIFICATION';$('resultTitle').textContent='Qualifié pour la suite !';$('resultText').textContent='Prochain combat : '+TOUR_ROUNDS[profile.run.round]+', CPU '+TOUR_LEVELS[profile.run.round]+'.';$('againBtn').textContent='Tour suivant';}
  else if(data.qualified){$('resultTitle').textContent='Progression mise à jour';$('resultText').textContent='Ce tournoi a déjà été terminé sur un autre écran. Ton solde a été rechargé.';$('againBtn').textContent='Nouveau tournoi';}
  else if(data.outcome==='tie'){$('resultText').textContent='Égalité : rejoue ce tour. Aucune récompense versée.';$('againBtn').textContent='Rejouer ce tour';}
  else{$('resultEyebrow').textContent=data.champion?'CHAMPION DU TOURNOI':'FIN DU TOURNOI';$('resultTitle').textContent=data.champion?'Le trophée est à toi !':'Un nouveau défi t’attend.';$('resultText').textContent=(data.bonusChampion?'Bonus légendaire ! Tournoi gagné automatiquement. ':'')+'+'+data.reward+' pièces ajoutées à ton solde. Tu possèdes maintenant '+profile.coins+' pièces.';$('againBtn').textContent='Nouveau tournoi';}
  $('resultMenuBtn').textContent=profile.run?'Menu · Conserver le tournoi':'Menu et boutique';$('againBtn').disabled=false;$('resultMenuBtn').disabled=false;
 }catch(error){
  if(error.status===409){rememberResult(null);const data=await api('session').catch(()=>null);if(data?.account)acceptAccount(data.account);$('resultText').textContent='Le tournoi a déjà changé sur un autre écran. La progression du serveur a été rechargée.';$('againBtn').disabled=false;$('resultMenuBtn').disabled=false;}
  else{$('resultText').textContent=error.message+' Ton résultat attend son enregistrement.';$('resultRetry').hidden=false;}
 }finally{resultBusy=false;}
}
function recoverPendingResult(){
 if(!pendingResult||pendingResult.accountId!==account?.id)return;
 state='over';inTournament=true;lastTournamentResult=true;$('menu').hidden=true;$('resultScreen').hidden=false;$('resultTitle').textContent='Résultat à enregistrer';sendResult();
}
function tournamentResult(won,tie,bonusId=null){
 if(!inTournament||!profile.run)return;
 lastTournamentResult=true;rememberResult({accountId:account.id,body:{runId:profile.run.id,round:profile.run.round,outcome:bonusId?'bonus':tie?'tie':won?'win':'loss',...(bonusId?{bonusId,bonusRoundId:profile.run.bonusRoundId}:{}),operationId:operationId()}});sendResult();
}
function replay(){if(resultBusy||pendingResult?.accountId===account?.id)return;if(lastTournamentResult){openTournament();return;}restartMatch();}
function startSolo(){gameMode='solo';inTournament=false;lastTournamentResult=false;start();}
let cardChoiceAttempt=null,cardGiftAttempt=null;
async function chooseCombatCard(id){
 if(!account||!canChooseCard(id)||cardChoiceBusy){renderCardChoices();return;}
 const accountId=account.id;cardChoiceBusy=true;renderCardChoices();$('cardChoiceMessage').textContent='Enregistrement…';
 if(cardChoiceAttempt?.card!==id||cardChoiceAttempt?.accountId!==accountId)cardChoiceAttempt={card:id,accountId,operationId:operationId()};
 try{const data=await serial(()=>api('cards/select',cardChoiceAttempt));if(account?.id===accountId){acceptAccount(data.account);$('cardChoiceMessage').textContent='Carte de combat enregistrée.';}cardChoiceAttempt=null;}
 catch(error){if(error.status&&error.status<500)cardChoiceAttempt=null;$('cardChoiceMessage').textContent=error.message;}
 finally{cardChoiceBusy=false;renderCardChoices();}
}
async function giveBattleCard(recipient,card){
 if(!isAdmin()||state!=='admin'||adminGiving)return;
 if(!cardGiftAttempt||cardGiftAttempt.playerId!==recipient||cardGiftAttempt.card!==card)cardGiftAttempt={playerId:recipient,card,operationId:operationId()};
 adminGiving=true;drawAdmin();adminMessage('');
 try{const data=await serial(()=>api('admin/card-gift',cardGiftAttempt));acceptAccount(data.account);cardGiftAttempt=null;adminMessage('Carte '+BATTLE_CARDS.find(c=>c.id===card).name+' offerte à '+data.recipient.name+'.');}
 catch(error){if(error.status&&error.status<500)cardGiftAttempt=null;adminMessage(error.message,true);}
 finally{adminGiving=false;await renderAdmin();}
}
let promotionAttempt=null;
async function promotePlayer(recipient,role){
 if(!isAdmin()||state!=='admin'||adminGiving)return;
 if(!promotionAttempt||promotionAttempt.playerId!==recipient||promotionAttempt.role!==role)promotionAttempt={playerId:recipient,role,operationId:operationId()};
 adminGiving=true;drawAdmin();adminMessage('');
 try{const data=await serial(()=>api('admin/promote',promotionAttempt));acceptAccount(data.account);promotionAttempt=null;adminMessage(data.recipient.name+' est maintenant '+roleLabel(data.recipient.role)+'.');}
 catch(error){if(error.status&&error.status<500)promotionAttempt=null;adminMessage(error.message,true);}
 finally{adminGiving=false;await renderAdmin();}
}
function initializeCommunity(){
 $('battleCardSelect').onchange=()=>chooseCombatCard($('battleCardSelect').value);
 $('adminCardGive').onclick=()=>giveBattleCard(adminRecipient,$('adminCardSelect').value);
 $('adminPromote').onclick=()=>promotePlayer(adminRecipient,$('adminRoleSelect').value);
 $('adminRoleSelect').onchange=()=>renderPromotionControls(adminPlayers.find(p=>p.id===adminRecipient)?.role);
 $('accountMode').onchange=()=>{registration=null;$('accountError').textContent='';protectedAccountHint();};
 $('recoveryDownload').onclick=downloadRecovery;$('recoveryContinue').onclick=finishRegistration;
 $('recoveryBack').onclick=()=>{registration=null;$('recoveryCode').textContent='';$('recoveryPanel').hidden=true;$('accountForm').hidden=false;$('accountError').textContent='';};
 $('accountLogout').onclick=logoutAccount;
 $('leaderboardBtn').onclick=openLeaderboard;$('leaderboardClose').onclick=closeLeaderboard;$('adminBtn').onclick=openAdmin;$('adminClose').onclick=closeAdmin;
 let searchTimer;$('adminSearch').addEventListener('input',()=>{clearTimeout(searchTimer);adminSearchVersion++;adminRecipient=null;searchTimer=setTimeout(renderAdmin,250);});
 $('giftForm').addEventListener('submit',e=>{e.preventDefault();giveCoins(adminRecipient,$('giftAmount').value,e.submitter?.id==='adminRemove'?'remove':'give');});
 $('resultRetry').onclick=sendResult;
 addEventListener('focus',refreshProfile);addEventListener('online',()=>{refreshProfile();if(pendingResult?.accountId===account?.id)sendResult();});
 setInterval(refreshProfile,15000);
}

// Persist only unpaid milestones so a lost response or refresh can be retried.
const survivalStorageKey=id=>'skybound-survival-pending-v1:'+id;
function rememberSurvival(run){
 if(!run?.accountId)return;
 try{
  const key=survivalStorageKey(run.accountId);
  if(run.earnedTicks<=run.paidTicks){sessionStorage.removeItem(key);return;}
  sessionStorage.setItem(key,JSON.stringify({id:run.id,accountId:run.accountId,owner:run.owner,time:run.time,earnedTicks:run.earnedTicks,paidTicks:run.paidTicks,coins:run.coins,kos:run.kos}));
 }catch{}
}
function recoverSurvivalRewards(){
 if(!account)return;
 try{
  const saved=JSON.parse(sessionStorage.getItem(survivalStorageKey(account.id))||'null');
  if(saved&&saved.accountId===account.id&&saved.owner===account.key&&typeof saved.id==='string'&&Number.isSafeInteger(saved.earnedTicks)&&saved.earnedTicks>saved.paidTicks){
   survivalRun={...saved,paying:null,error:''};settleSurvival();
  }
 }catch{}
}
let survivalStartAttempt=null;
async function createSurvivalRun(){
 const id=account?.id;await flushPreferences();
 return serial(async()=>{
  if(account?.id!==id)throw Error('Le compte a changé. Relance la survie.');
  if(!survivalStartAttempt||survivalStartAttempt.accountId!==id)survivalStartAttempt={accountId:id,hero:selectedHero,operationId:operationId()};
  let data;
  try{data=await api('survival/start',{hero:survivalStartAttempt.hero,operationId:survivalStartAttempt.operationId});}
  catch(error){if(error.status&&error.status<500)survivalStartAttempt=null;throw error;}
  survivalStartAttempt=null;
  if(account?.id===id)acceptAccount(data.account);
  return {id:data.runId,accountId:id};
 });
}
async function paySurvival(run,ticks){
 return serial(async()=>{
  if(account?.id!==run.accountId)throw Error('Reviens sur le compte qui a gagné ces pièces.');
  const data=await api('survival/claim',{runId:run.id,ticks,operationId:run.id+'-tick-'+ticks});
  if(account?.id===run.accountId)acceptAccount(data.account);
  return {paidTicks:data.paidTicks,total:data.total};
 });
}

async function requestBattleBonus(mode,attempt){
 if(mode==='survival')return {kind:rollBattleBonus(mode),id:attempt.operationId};
 if(!profile.run)throw Error('Tournoi terminé.');
 attempt.body ||= {runId:profile.run.id,round:profile.run.round,bonusRoundId:profile.run.bonusRoundId,tick:attempt.tick,operationId:attempt.operationId};
 const data=await serial(()=>api('tournament/bonus',attempt.body));return data.bonus;
}
