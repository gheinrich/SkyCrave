import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {withLiquidGlass} from './glass-layer.mjs';
import {checkWalking} from './check-walking.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
let html=await readFile(path.join(root,'src/game-base.html'),'utf8');
const community=await readFile(path.join(root,'src/community.js'),'utf8');
const account=await readFile(path.join(root,'src/account.html'),'utf8');
// The same rules serve the browser preview and the deployed account API.
const shared=html.match(/\/\* EXPANSION_DATA_START \*\/([\s\S]*?)\/\* EXPANSION_DATA_END \*\//)?.[1];
if(!shared)throw Error('Missing shared quest and cosmetic catalog');
await writeFile(path.join(root,'server/arena-data.mjs'),shared.trim()+'\nexport {QUEST_CATALOG,COSMETICS,parisDay,questsForDay,normalizeExpansion,expansionFor,recordTournamentQuest,cosmeticPrice,mutateExpansion};\n');

function replaceOnce(from,to){if(!html.includes(from))throw Error('Missing build marker: '+from.slice(0,100));html=html.replace(from,to);}
const start=html.indexOf("const SAVE_KEY='skybound-progression-v1';"),end=html.indexOf("let selectedHero='bat';",start);
if(start<0||end<0)throw Error('Missing community markers');
html=html.slice(0,start)+community+'\n'+html.slice(end);
const accountStart=html.indexOf('<section id="accountScreen"'),accountEnd=html.indexOf('<div id="announcer"',accountStart);
if(accountStart<0||accountEnd<0)throw Error('Missing account markup');
html=html.slice(0,accountStart)+account+html.slice(accountEnd);
replaceOnce("if(inTournament&&profile.run)cashOutTournament();", "if(resultBusy||pendingResult?.accountId===account?.id)return;");
replaceOnce("inTournament?'Abandonner · '+TOUR_PRIZES[profile.run.round]+' pièces':'Menu principal'", "inTournament?'Menu · Conserver le tournoi':'Menu principal'");
replaceOnce('function refreshGame(){','async function refreshGame(){');
replaceOnce("if(activeAccount()&&!saveProfile()){", "try{if(activeAccount())await flushPreferences();}catch{");
replaceOnce('<button class="primary" id="againBtn">', '<button class="secondary" id="resultRetry" hidden>Réessayer l’enregistrement</button><button class="primary" id="againBtn">');
html=html.replaceAll('Pièces et achats sauvegardés dans ce navigateur.','Compte et progression sauvegardés en ligne.')
 .replaceAll('Les profils d’un autre ordinateur ne sont pas encore reliés à cette version.','Les dons sont enregistrés en ligne et apparaissent sur tous les ordinateurs.')
 .replaceAll('Profils de ce navigateur','Tous les joueurs du site')
 .replaceAll('Les joueurs enregistrés dans ce navigateur.','Tous les joueurs inscrits sur ce site.');
replaceOnce('</style>',`\n.account-dialog input,.account-dialog select{display:block;width:100%;min-width:0;box-sizing:border-box;border:1px solid #71857b;border-radius:8px;padding:12px;background:#182922;color:#f3fff5;font:inherit;font-size:16px;margin:6px 0 12px}.account-dialog small{display:block;color:#b9cbbf;line-height:1.55}.account-dialog button{white-space:normal}.account-dialog #accountError{overflow-wrap:anywhere}.account-dialog [hidden]{display:none!important}#recoveryCode{display:block;user-select:all;overflow-wrap:anywhere;font-size:18px;line-height:1.8;background:#0a1a14;border:1px solid #baf3b5;padding:16px;border-radius:8px;color:#baf3b5}.recovery-note{font-size:14px!important;line-height:1.6!important}\n</style>`);
let glassCss=await readFile(path.join(root,'src/liquid-glass.css'),'utf8');
for(const name of ['volcano','ice','pro','admin','subadmin']){
 const image=await readFile(path.join(root,'src/battle-cards/'+name+'.png'));
 glassCss=glassCss.replaceAll("url('battle-cards/"+name+".png')",'url(data:image/png;base64,'+image.toString('base64')+')');
}
html=withLiquidGlass(html,glassCss,await readFile(path.join(root,'src/liquid-glass.js'),'utf8'));
const fingerprint=createHash('sha256').update(html).digest('hex').slice(0,12);
const version=new Date().toISOString().slice(0,10)+'.'+fingerprint;
html=html.replace(/(<meta name="skybound-build" content=")[^"]+/, '$1'+version);
checkWalking(html);
await mkdir(path.join(root,'public'),{recursive:true});
await writeFile(path.join(root,'public/index.html'),html);
await writeFile(path.join(root,'public/version.json'),JSON.stringify({app:'skybound-arena',version})+'\n');
await writeFile(path.join(root,'public/robots.txt'),'User-agent: *\nDisallow: /\n');
console.log('Jeu préparé : '+version);
