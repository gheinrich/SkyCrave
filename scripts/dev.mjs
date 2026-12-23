import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { createHandler } from '../server/api.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
await mkdir(path.join(root,'.local-data'),{recursive:true});
const db=new PGlite(process.env.SKYBOUND_TEST_DB==='memory'?undefined:path.join(root,'.local-data/db'));
await db.exec(await readFile(path.join(root,'netlify/database/migrations/20261221_accounts/migration.sql'),'utf8'));
await db.exec(await readFile(path.join(root,'netlify/database/migrations/20261221_player_roles/migration.sql'),'utf8'));
let adminSecret=process.env.SKYBOUND_ADMIN_SECRET||'';
try{if(!adminSecret)adminSecret=(await readFile(path.join(root,'admin-key.txt'),'utf8')).trim();}catch{}
const handler=createHandler({db,adminSecret,secureCookies:false});
const port=Number(process.env.PORT||4180);
const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1:'+port);
  if(url.pathname.startsWith('/api/')){
   const request=new Request(url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:req,duplex:'half'}:{})});
   const response=await handler(request,{ip:req.socket.remoteAddress});
   res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
  }
  const allowed={'/':'index.html','/index.html':'index.html','/version.json':'version.json','/robots.txt':'robots.txt'};
  if(!Object.hasOwn(allowed,url.pathname)){res.writeHead(404);res.end('Introuvable');return;}
  const file=allowed[url.pathname],data=await readFile(path.join(root,'public',file));
  res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.json')?'application/json':'text/plain','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});res.end(data);
 }catch{res.writeHead(500);res.end('Serveur local indisponible.');}
});
server.listen(port,'127.0.0.1',()=>console.log('Aperçu local : http://127.0.0.1:'+port));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(async()=>{await db.close();process.exit(0);}));
