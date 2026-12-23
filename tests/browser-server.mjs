import {randomBytes} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
await mkdir(new URL('../.local-data/',import.meta.url),{recursive:true});
process.env.SKYBOUND_ADMIN_SECRET=randomBytes(32).toString('hex');
process.env.SKYBOUND_TEST_DB='memory';process.env.PORT='4181';
await writeFile(new URL('../.local-data/qa-key.txt',import.meta.url),process.env.SKYBOUND_ADMIN_SECRET,{mode:0o600});
await import('../scripts/dev.mjs');
