import { randomBytes } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
const target=new URL('../admin-key.txt',import.meta.url);
try{
 await writeFile(target,randomBytes(32).toString('hex')+'\n',{flag:'wx',mode:0o600});
 console.log('Clé créée dans admin-key.txt. Garde ce fichier privé et configure sa valeur dans SKYBOUND_ADMIN_SECRET sur Netlify.');
}catch(error){
 if(error.code==='EEXIST')console.log('admin-key.txt existe déjà. La clé existante est conservée.');
 else throw error;
}
