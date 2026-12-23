import { productionDatabase } from '../../server/database.mjs';
import { createHandler } from '../../server/api.mjs';

let handler;
export default async (request, context) => {
  try {
    handler ??= createHandler({ db: productionDatabase(), adminSecret: process.env.SKYBOUND_ADMIN_SECRET });
    return await handler(request, { ip: context.ip });
  } catch {
    return Response.json({ error: 'Le serveur du jeu est indisponible. Réessaie dans un instant.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
};
