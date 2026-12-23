import { mutateExpansion, recordTournamentQuest } from './arena-data.mjs';
import { randomBytes, randomUUID, createHash, timingSafeEqual, randomInt } from 'node:crypto';

export const HERO_PRICES = { pattenrond: 15000, reindeer: 10000, trickster: 7500, astro: 1000, nutcracker: 3000, santa: 100000, bat: 0, demon: 0, vampire: 0, trooper: 700, batman: 1500, jedi: 2000, allmight: 5000, dobby: 10000, voldemort: 1000000 };
export const HERO_DISCOUNTS = { voldemort: 10, pattenrond: 15, allmight: 10, dobby: 25, astro: 60, trickster: 60, reindeer: 60, nutcracker: 60, santa: 60 };
export const salePrice = hero => Math.round(HERO_PRICES[hero] * (100 - (HERO_DISCOUNTS[hero] || 0)) / 100);
export const CHRISTMAS_GIFT = { start: Date.parse('2026-12-24T10:00:00+01:00'), end: Date.parse('2026-12-25T10:00:00+01:00'), amount: 25000 };
export function tournamentBonusKind(roll) {
  if (!Number.isFinite(roll) || roll < 0 || roll >= 100) throw new Error('Invalid bonus roll');
  // 800 equiprobable tickets: 1 % champion, then rarity weights 90 / 20 / 10.
  roll *= 8;
  for (const [kind,weight] of [['invisible',66],['shield',66],['speed',66],['weaken',297],['damage',297],['champion',8]]) { if (roll < weight) return kind; roll -= weight; }
  throw new Error('Invalid bonus roll');
}
const CARD_WINS = { classic: 0, ice: 10, pro: 20, volcano: 200 };
const ROLE_CARDS = { admin: 'admin', subadmin: 'subadmin' };
const ROLE_LEVEL = { player: 0, senior: 1, subadmin: 2, admin: 3 };
const roleOf = row => ((row.profile?.roleAssigned === true || row.role_assigned === 'true' || ['admin','subadmin','senior'].includes(row.role)) && Object.hasOwn(ROLE_LEVEL,row.role)) ? row.role : (row.name_key || keyOf(row.name)) === 'xx_shadowfall_xx' ? 'subadmin' : 'player';
function normalizeRoleCard(player) {
 const p=player.profile,card=ROLE_CARDS[player.role];
 if(p.battleCardRole!==player.role&&card)p.selectedBattleCard=card;
 else if(Object.hasOwn(ROLE_CARDS,p.selectedBattleCard)&&p.selectedBattleCard!==card)p.selectedBattleCard='auto';
 p.battleCardRole=player.role;
 return player;
}
const freeShopItem = (player,hero) => player.role === 'admin' || (player.role === 'subadmin' && hero !== 'voldemort') || (player.role === 'senior' && salePrice(hero) < 3000);
const freeUpgrade = (player,hero,level) => player.role === 'admin' || (player.role === 'subadmin' && hero !== 'voldemort') || (player.role === 'senior' && level < 4);
const canChooseCard = (player,card) => Object.hasOwn(ROLE_CARDS,card) ? card === ROLE_CARDS[player.role] : card === 'auto' || Object.hasOwn(CARD_WINS,card) && (ROLE_LEVEL[player.role] >= ROLE_LEVEL.senior || player.profile.tournamentsWon >= CARD_WINS[card] || player.profile.giftedBattleCards.includes(card));
const STARTERS = ['bat', 'demon', 'vampire'];
const PRIZES = [0, 20, 50, 150, 500];
const MAX_COINS = 999999999;
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const digest = value => createHash('sha256').update(value).digest('hex');
const equal = (a, b) => timingSafeEqual(Buffer.from(digest(a)), Buffer.from(digest(b)));
const fail = (status, error) => { throw Object.assign(new Error(error), { status }); };
const keyOf = value => value.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLocaleLowerCase('fr-FR');
export const freshProfile = () => ({ version: 1, coins: 0, coinStatsVersion: 1, survivalCoinsEarned: 0, tournamentCoinsEarned: 0, coinStatsPartial: false, matchStatsVersion: 1, survivalGamesPlayed: 0, tournamentsPlayed: 0, matchStatsPartial: false, owned: [...STARTERS],
  upgradeVersion: 2, heroUpgrades: {}, run: null, tournamentsWon: 0, christmasGift2026: false, selectedBattleCard: 'auto', giftedBattleCards: [],
  selectedHero: 'bat', level: 5, adminCredits: 0, adminDebits: 0, adminCreditsSeen: 0, adminDebitsSeen: 0 });

export const UPGRADE_LIMIT = 10;
const UPGRADE_KEYS = ['agility', 'toughness', 'attack'];
export function migrateUpgrades(profile) {
  const current = profile.upgradeVersion === 2, heroUpgrades = {};
  for (const hero of profile.owned) {
    const source = current ? profile.heroUpgrades?.[hero] : profile.upgrades;
    heroUpgrades[hero] = Object.fromEntries(UPGRADE_KEYS.map(key => {
      const n = source?.[key];
      return [key, Number.isInteger(n) ? Math.max(0, Math.min(current ? UPGRADE_LIMIT : 5, n)) : 0];
    }));
  }
  const { upgrades, ...rest } = profile;
  const count = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  return { ...rest, upgradeVersion: 2, heroUpgrades, coinStatsVersion: 1,
    selectedBattleCard: profile.selectedBattleCard === 'auto' || (Object.hasOwn(CARD_WINS,profile.selectedBattleCard) || Object.hasOwn(ROLE_CARDS,profile.selectedBattleCard)) ? profile.selectedBattleCard : 'auto',
    giftedBattleCards: Array.isArray(profile.giftedBattleCards) ? [...new Set(profile.giftedBattleCards.filter(id => Object.hasOwn(CARD_WINS,id)))] : [],
    survivalCoinsEarned: count(profile.survivalCoinsEarned), tournamentCoinsEarned: count(profile.tournamentCoinsEarned),
    coinStatsPartial: profile.coinStatsVersion !== 1 || profile.coinStatsPartial === true,
    matchStatsVersion: 1, survivalGamesPlayed: count(profile.survivalGamesPlayed), tournamentsPlayed: count(profile.tournamentsPlayed),
    matchStatsPartial: profile.matchStatsVersion !== 1 || profile.matchStatsPartial === true };
}

function nameOf(value) {
  if (typeof value !== 'string') fail(400, 'Choisis un nom de joueur.');
  const name = value.normalize('NFKC').trim().replace(/\s+/gu, ' ');
  if ([...name].length < 1 || [...name].length > 24 || !/^[\p{L}\p{N}][\p{L}\p{M}\p{N} _’'\-]*$/u.test(name))
    fail(400, 'Choisis un nom de 1 à 24 caractères : lettres, chiffres, espaces, tirets ou apostrophes.');
  return { name, key: keyOf(name) };
}
function recoveryCode(value) {
  if (typeof value !== 'string' || value.length > 100) return null;
  const code = value.trim().toUpperCase().replace(/^SKY-/, '').replace(/[\s-]/g, '');
  return /^[A-F0-9]{32}$/.test(code) ? code : null;
}
function publicPlayer(row) {
  return normalizeRoleCard({ id: row.id, key: row.name_key, name: row.name, role: roleOf(row), profile: migrateUpgrades(row.profile) });
}
async function jsonBody(request) {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))
    fail(415, 'Une requête JSON est nécessaire.');
  const reader = request.body?.getReader();
  if (!reader) fail(400, 'Requête vide.');
  let bytes = 0;
  const chunks = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 8192) { await reader.cancel(); fail(413, 'Requête trop grande.'); }
    chunks.push(value);
  }
  let data;
  try { data = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { fail(400, 'Requête JSON invalide.'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) fail(400, 'Requête invalide.');
  return data;
}

export function createHandler({ db, adminSecret = '', secureCookies = true, now = Date.now, bonusRoll = () => randomInt(800) / 8 }) {
  const cookieName = secureCookies ? '__Host-skybound_session' : 'skybound_session';
  const cookie = (token, age = SESSION_MS / 1000) => `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secureCookies ? '; Secure' : ''}`;
  const response = (data, status = 200, extra = {}) => Response.json({ ...data, serverTime: now() }, { status, headers: {
    'Cache-Control': 'no-store, private', 'X-Content-Type-Options': 'nosniff', ...extra } });
  const tokenOf = request => request.headers.get('cookie')?.split(';').map(s => s.trim())
    .find(s => s.startsWith(cookieName + '='))?.slice(cookieName.length + 1) || '';

  async function rate(bucket, limit, windowMs) {
    const time = now();
    const { rows } = await db.query(`INSERT INTO rate_limits (bucket,hits,expires_at) VALUES ($1,1,$2)
      ON CONFLICT (bucket) DO UPDATE SET
      hits=CASE WHEN rate_limits.expires_at <= $3 THEN 1 ELSE rate_limits.hits+1 END,
      expires_at=CASE WHEN rate_limits.expires_at <= $3 THEN $2 ELSE rate_limits.expires_at END
      RETURNING hits`, [digest(bucket), time + windowMs, time]);
    if (rows[0].hits > limit) fail(429, 'Trop de tentatives. Patiente quelques minutes avant de réessayer.');
  }
  async function session(query, token, lock = false) {
    if (!/^[a-f0-9]{64}$/.test(token)) return null;
    const { rows } = await query.query(`SELECT p.* FROM players p JOIN sessions s ON p.id=s.player_id
      WHERE s.token_hash=$1 AND s.expires_at>$2${lock ? ' FOR UPDATE OF p' : ''}`, [digest(token), now()]);
    const player = rows[0] || null;
    if (player) { player.profile = migrateUpgrades(player.profile); player.role = roleOf(player); normalizeRoleCard(player); }
    return player;
  }
  async function releaseGift(tx, player) {
    if (!player || player.name_key !== 'xx_shadowfall_xx') return;
    const id = 'owner-shadowfall-2026-12-22';
    if (player.profile.releaseGifts?.includes(id)) return;
    // Called with the player row locked, so two computers cannot claim twice.
    // Keep an unpaid remainder if this account is already at the wallet limit.
    const remaining = player.profile.releaseGiftRemaining?.[id] ?? 1000000;
    const amount = Math.min(remaining, MAX_COINS - player.profile.coins);
    if (amount <= 0) return;
    player.profile.coins += amount;
    player.profile.adminCredits = (player.profile.adminCredits || 0) + amount;
    player.profile.releaseGiftRemaining = {...player.profile.releaseGiftRemaining, [id]:remaining-amount};
    if (amount === remaining) player.profile.releaseGifts = [...(player.profile.releaseGifts || []), id];
    await save(tx, player);
  }
  async function createSession(tx, playerId, previousToken) {
    const token = randomBytes(32).toString('hex');
    // Replace only this browser's session; other computers keep their sessions.
    if (previousToken) await tx.query('DELETE FROM sessions WHERE token_hash=$1', [digest(previousToken)]);
    await tx.query('DELETE FROM sessions WHERE expires_at<=$1', [now()]);
    await tx.query('DELETE FROM rate_limits WHERE expires_at<$1', [now() - 86400000]);
    await tx.query('INSERT INTO sessions(token_hash,player_id,expires_at) VALUES($1,$2,$3)', [digest(token), playerId, now() + SESSION_MS]);
    return token;
  }
  async function save(tx, player) {
    player.profile = migrateUpgrades(player.profile); normalizeRoleCard(player);
    await tx.query('UPDATE players SET profile=$1,updated_at=$2 WHERE id=$3', [JSON.stringify(player.profile), now(), player.id]);
  }
  async function mutation(token, path, body, work) {
    if (typeof body.operationId !== 'string' || !/^[a-zA-Z0-9_-]{16,80}$/.test(body.operationId))
      fail(400, 'Identifiant d’action manquant.');
    // Bind retries to the exact request, so reusing a key for another operation fails.
    const action = path + ':' + digest(JSON.stringify(body));
    return db.transaction(async tx => {
      const player = await session(tx, token, true);
      if (!player) fail(401, 'Reconnecte-toi avec ton pseudo et ton code personnel.');
      await releaseGift(tx, player);
      const { rows } = await tx.query('SELECT action,result FROM operations WHERE player_id=$1 AND operation_id=$2', [player.id, body.operationId]);
      if (rows.length) {
        if (rows[0].action !== action) fail(409, 'Cet identifiant a déjà servi pour une autre action.');
        return { ...rows[0].result, account: publicPlayer(player) };
      }
      const result = await work(tx, player);
      await save(tx, player);
      await tx.query('INSERT INTO operations(player_id,operation_id,action,result,created_at) VALUES($1,$2,$3,$4,$5)',
        [player.id, body.operationId, action, JSON.stringify(result), now()]);
      return { ...result, account: publicPlayer(player) };
    });
  }

  return async (request, context = {}) => {
    try {
      const url = new URL(request.url);
      const path = url.pathname.replace(/^\/\.netlify\/functions\/game(?=\/|$)/, '/api');
      if (!['GET', 'POST'].includes(request.method)) fail(405, 'Méthode non autorisée.');
      const token = tokenOf(request);
      const ip = context.ip || 'unknown';
      await rate('request:' + ip, 600, 60000);
      if (request.method === 'GET') {
        if (path === '/api/session') {
          const player = await db.transaction(async tx => {
            const row = await session(tx, token, true);
            await releaseGift(tx, row);
            return row;
          });
          return response({ account: player ? publicPlayer(player) : null });
        }
        const player = await session(db, token);
        if (!player) fail(401, 'Connecte-toi pour continuer.');
        if (path === '/api/leaderboard') {
          const { rows } = await db.query(`SELECT id,name,role,profile->>'roleAssigned' AS role_assigned,(profile->>'tournamentsWon')::integer AS wins
            FROM players ORDER BY (profile->>'tournamentsWon')::integer DESC,name_key ASC LIMIT 10`);
          const count = await db.query('SELECT count(*)::integer AS total FROM players');
          return response({ players: rows.map(row => ({ ...row, role: roleOf(row) })), total: count.rows[0].total });
        }
        if (path === '/api/admin/search') {
          if (!['admin','subadmin'].includes(player.role)) fail(403, 'Cette action est réservée aux admins et sous-admins.');
          const query = keyOf((url.searchParams.get('q') || '').slice(0, 64));
          const { rows } = await db.query(`SELECT id,name,role,profile->>'roleAssigned' AS role_assigned,profile->>'coins' AS coins,profile->>'tournamentsWon' AS wins
            FROM players WHERE strpos(name_key,$1)>0 ORDER BY name_key LIMIT 50`, [query]);
          return response({ players: rows.map(row => ({ ...row, role: roleOf(row), coins: Number(row.coins), wins: Number(row.wins) })) });
        }
        fail(404, 'Cette action n’existe pas.');
      }
      // Cookie-authenticated writes accept only our own origin, including login/logout.
      if (request.headers.get('origin') !== url.origin) fail(403, 'Ouvre le jeu sur son adresse habituelle pour continuer.');
      const body = await jsonBody(request);
      if (['/api/account', '/api/restore', '/api/admin/claim'].includes(path)) {
        await rate('login:' + ip, 25, 15 * 60000);
        const { name, key } = nameOf(body.name);
        await rate('name:' + key, 40, 15 * 60000);
        const code = recoveryCode(body.code);
        if (!code) fail(400, 'Le code personnel est incomplet. Copie le code entier, qui commence par SKY-.');
        if (path === '/api/account' && key === 'dark silver') fail(403, 'dark silver est réservé. Utilise son code personnel ou l’activation admin.');
        if (path === '/api/admin/claim') {
          if (key !== 'dark silver') fail(400, 'L’activation admin concerne uniquement dark silver.');
          if (adminSecret.length < 32) fail(503, 'L’activation admin n’a pas encore été configurée par le propriétaire du site.');
          if (typeof body.setupKey !== 'string' || !equal(body.setupKey, adminSecret)) fail(403, 'Clé d’activation admin incorrecte.');
        }
        const result = await db.transaction(async tx => {
          let player;
          if (path !== '/api/restore') {
            const insert = await tx.query(`INSERT INTO players(id,name_key,name,role,recovery_hash,profile,created_at,updated_at)
              VALUES($1,$2,$3,$4,$5,$6,$7,$7) ON CONFLICT(name_key) DO NOTHING RETURNING *`,
              [randomUUID(), key, key === 'dark silver' ? key : name, path === '/api/admin/claim' ? 'admin' : 'player',
                digest(code), JSON.stringify(freshProfile()), now()]);
            player = insert.rows[0];
          }
          if (!player) {
            const found = await tx.query('SELECT * FROM players WHERE name_key=$1 FOR UPDATE', [key]);
            player = found.rows[0];
            if (!player || !equal(player.recovery_hash, digest(code))) {
              if (path === '/api/restore') fail(401, 'Pseudo ou code personnel incorrect.');
              fail(409, key === 'dark silver' ? 'Ce compte admin est déjà activé. Utilise son code personnel.' : 'Ce nom est déjà pris. Choisis-en un autre ou retrouve ton compte avec son code.');
            }
          }
          await releaseGift(tx, player);
          const newToken = await createSession(tx, player.id, token);
          return { account: publicPlayer(player), token: newToken };
        });
        return response({ account: result.account }, 200, { 'Set-Cookie': cookie(result.token) });
      }
      if (path === '/api/logout') {
        if (token) await db.query('DELETE FROM sessions WHERE token_hash=$1', [digest(token)]);
        return response({ account: null }, 200, { 'Set-Cookie': cookie('', 0) });
      }
      const result = await mutation(token, path, body, async (tx, player) => {
        const p = player.profile;
        if (path.startsWith('/api/expansion/')) {
          try { return mutateExpansion(p, path.slice('/api/expansion/'.length), body, now(), player.role); }
          catch (error) { fail(400, error.message); }
        }
        if (path === '/api/christmas/claim') {
          if (p.christmasGift2026 === true) return { reward: 0, alreadyClaimed: true };
          const time = now();
          if (time < CHRISTMAS_GIFT.start || time >= CHRISTMAS_GIFT.end)
            fail(409, 'Le cadeau est disponible du 24 décembre à 10 h au 25 décembre à 10 h, heure de Paris.');
          if (p.coins + CHRISTMAS_GIFT.amount > MAX_COINS)
            fail(409, 'Dépense quelques pièces avant de récupérer les 25 000 pièces du cadeau.');
          p.coins += CHRISTMAS_GIFT.amount; p.christmasGift2026 = true;
          return { reward: CHRISTMAS_GIFT.amount, alreadyClaimed: false };
        }
        if (path === '/api/notices/ack') {
          for (const [field,total,seen] of [['credits','adminCredits','adminCreditsSeen'],['debits','adminDebits','adminDebitsSeen']]) {
            if (!Number.isSafeInteger(body[field]) || body[field] < 0 || body[field] > (p[total] || 0)) fail(400, 'Message de pièces invalide.');
            p[seen] = Math.max(p[seen] || 0, body[field]);
          }
          return {};
        }
        if (path === '/api/preferences') {
          if (!p.owned.includes(body.hero) || !Number.isInteger(body.level) || body.level < 1 || body.level > 20)
            fail(400, 'Choix de personnage ou de CPU invalide.');
          p.selectedHero = body.hero; p.level = body.level;
          return {};
        }
        if (path === '/api/cards/select') {
          if (typeof body.card !== 'string' || (body.card !== 'auto' && !Object.hasOwn(CARD_WINS,body.card) && !Object.hasOwn(ROLE_CARDS,body.card))) fail(400, 'Carte inconnue.');
          if (!canChooseCard(player,body.card)) fail(403, 'Cette carte n’est pas encore débloquée.');
          p.selectedBattleCard = body.card;
          return {};
        }
        if (path === '/api/admin/promote') {
          if (player.role !== 'admin') fail(403, 'Cette action est réservée à l’admin.');
          if (!Object.hasOwn(ROLE_LEVEL,body.role) || typeof body.playerId !== 'string') fail(400, 'Choisis un joueur et un rang valide.');
          const found = body.playerId === player.id ? { rows: [player] } : await tx.query('SELECT * FROM players WHERE id=$1 FOR UPDATE', [body.playerId]);
          const target = found.rows[0];
          if (!target) fail(404, 'Joueur introuvable.');
          if (target.name_key === 'dark silver' && body.role !== 'admin') fail(409, 'Le compte fondateur dark silver conserve le statut Admin.');
          if (body.role === roleOf(target)) fail(409, 'Ce joueur possède déjà ce statut.');
          target.role=body.role;target.profile=migrateUpgrades(target.profile);target.profile.roleAssigned=true;
          normalizeRoleCard(target);
          await tx.query('UPDATE players SET role=$1,profile=$2,updated_at=$3 WHERE id=$4', [body.role,JSON.stringify(target.profile),now(),target.id]);
          return { recipient: { id: target.id, name: target.name, role: body.role } };
        }
        if (path === '/api/admin/card-gift') {
          if (player.role !== 'admin') fail(403, 'Cette action est réservée à l’admin.');
          if (typeof body.card !== 'string' || !Object.hasOwn(CARD_WINS,body.card) || typeof body.playerId !== 'string') fail(400, 'Choisis un joueur et une carte valide.');
          const found = body.playerId === player.id ? { rows: [player] } : await tx.query('SELECT * FROM players WHERE id=$1 FOR UPDATE', [body.playerId]);
          const recipient = found.rows[0];
          if (!recipient) fail(404, 'Joueur introuvable.');
          recipient.profile = migrateUpgrades(recipient.profile);
          recipient.profile.giftedBattleCards = [...new Set([...recipient.profile.giftedBattleCards,body.card])];
          recipient.role=roleOf(recipient);recipient.profile.selectedBattleCard = body.card;normalizeRoleCard(recipient);
          if (recipient.id !== player.id) await save(tx,recipient);
          return { recipient: { id: recipient.id, name: recipient.name }, card: body.card };
        }
        if (path === '/api/purchase') {
          if (!Object.hasOwn(HERO_PRICES, body.hero)) fail(400, 'Personnage inconnu.');
          const price = freeShopItem(player,body.hero) ? 0 : salePrice(body.hero);
          if (!p.owned.includes(body.hero)) {
            if (p.coins < price) fail(409, 'Tu n’as pas encore assez de pièces.');
            p.coins -= price; p.owned.push(body.hero);
          }
          p.selectedHero = body.hero;
          return {};
        }
        if (path === '/api/upgrade') {
          if (!UPGRADE_KEYS.includes(body.upgrade)) fail(400, 'Amélioration inconnue.');
          if (!Object.hasOwn(HERO_PRICES, body.hero) || !p.owned.includes(body.hero)) fail(400, 'Choisis un combattant que tu possèdes.');
          const levels = p.heroUpgrades[body.hero];
          if (levels[body.upgrade] >= UPGRADE_LIMIT) fail(409, 'Cette amélioration est déjà au niveau 10.');
          const price = freeUpgrade(player,body.hero,levels[body.upgrade]) ? 0 : (levels[body.upgrade] + 1) * 90;
          if (p.coins < price) fail(409, 'Tu n’as pas encore assez de pièces.');
          p.coins -= price; levels[body.upgrade]++;
          return {};
        }
        if (path === '/api/admin/gift' || path === '/api/admin/remove') {
          const removing = path === '/api/admin/remove';
          if (removing ? player.role !== 'admin' : !['admin','subadmin'].includes(player.role))
            fail(403, removing ? 'Seul un admin peut retirer des pièces.' : 'Seuls les admins et sous-admins peuvent donner des pièces.');
          if (!Number.isSafeInteger(body.amount) || body.amount < 1 || body.amount > MAX_COINS || typeof body.playerId !== 'string')
            fail(400, 'Entre un nombre entier de pièces, entre 1 et 999 999 999.');
          const found = body.playerId === player.id ? { rows: [player] } :
            await tx.query('SELECT * FROM players WHERE id=$1 FOR UPDATE', [body.playerId]);
          const recipient = found.rows[0];
          if (!recipient) fail(404, 'Joueur introuvable.');
          if (removing && recipient.profile.coins < body.amount) fail(409, 'Ce joueur n’a pas assez de pièces. Son solde ne peut pas être négatif.');
          if (!removing && recipient.profile.coins + body.amount > MAX_COINS) fail(409, 'Ce don dépasse la limite de pièces du joueur.');
          const noticeField = removing ? 'adminDebits' : 'adminCredits';
          const noticeTotal = (recipient.profile[noticeField] || 0) + body.amount;
          if (!Number.isSafeInteger(noticeTotal)) fail(409, 'La limite de modifications de ce compte est atteinte.');
          recipient.profile[noticeField] = noticeTotal;
          recipient.profile.coins += removing ? -body.amount : body.amount;
          if (recipient.id !== player.id) await save(tx, recipient);
          return { recipient: { id: recipient.id, name: recipient.name, coins: recipient.profile.coins }, amount: body.amount };
        }
        if (path === '/api/survival/start') {
          if (!p.owned.includes(body.hero)) fail(400, 'Débloque ce personnage avant de le choisir.');
          // Retain previous runs with their counters: a delayed claim must remain payable.
          p.survivalGamesPlayed = Math.min(Number.MAX_SAFE_INTEGER, p.survivalGamesPlayed + 1);
          p.survivalRuns ||= [];
          p.survivalRuns.push({ id: randomUUID(), startedAt: now() + 2400, endedAt: null, paidTicks: 0, coins: 0 });
          const run = p.survivalRuns.at(-1);
          for (const previous of p.survivalRuns.slice(0, -1)) if (previous.endedAt === null) previous.endedAt = now();
          // A player can retry an interrupted run for 30 days, matching the session lifetime.
          p.survivalRuns = p.survivalRuns.filter(item => item === run || now() - item.startedAt < SESSION_MS);
          return { runId: run.id };
        }
        if (path === '/api/survival/claim') {
          const run = p.survivalRuns?.find(item => item.id === body.runId);
          if (!run) fail(409, 'Cette survie n’est pas disponible sur ce compte.');
          if (!Number.isSafeInteger(body.ticks) || body.ticks < 1) fail(400, 'Palier de survie invalide.');
          const available = Math.max(0, Math.floor((Math.min(now(), run.endedAt ?? now()) - run.startedAt) / 10000));
          if (body.ticks > available) fail(409, 'Le prochain palier de survie n’est pas encore atteint. Réessaie dans quelques secondes.');
          const ticks = Math.max(run.paidTicks, body.ticks);
          const reward = Math.min(MAX_COINS - p.coins, (ticks - run.paidTicks) * 100);
          p.coins += reward; run.coins += reward; run.paidTicks = ticks;
          p.survivalCoinsEarned = Math.min(Number.MAX_SAFE_INTEGER, p.survivalCoinsEarned + reward);
          return { paidTicks: run.paidTicks, total: run.coins, reward };
        }
        if (path === '/api/tournament/start') {
          if (!p.owned.includes(body.hero)) fail(400, 'Débloque ce personnage avant de le choisir.');
          if (!p.run) {
            const pool = Object.keys(HERO_PRICES).filter(id => id !== body.hero && id !== 'voldemort');
            p.run = { id: randomUUID(), round: 0, hero: body.hero,
              opponents: Array.from({ length: 5 }, () => pool[randomInt(pool.length)]) };
          }
          if (!p.run.statsCounted) {
            p.tournamentsPlayed = Math.min(Number.MAX_SAFE_INTEGER, p.tournamentsPlayed + 1);
            p.run.statsCounted = true;
          }
          Object.assign(p.run, { bonusRoundId: randomUUID(), bonusStartedAt: now() + 2400, bonusTick: 0, bonus: null });
          return {};
        }
        if (path === '/api/tournament/bonus') {
          const run = p.run;
          if (!run || run.id !== body.runId || run.round !== body.round || !run.bonusRoundId || run.bonusRoundId !== body.bonusRoundId)
            fail(409, 'Ce combat de tournoi a changé.');
          if (!Number.isSafeInteger(body.tick) || body.tick < 1) fail(400, 'Palier de bonus invalide.');
          if (body.tick === run.bonusTick) return { bonus: run.bonus };
          if (body.tick !== run.bonusTick + 1 || now() < run.bonusStartedAt + body.tick * 20000)
            fail(409, 'Le prochain bonus n’est pas encore disponible.');
          run.bonusTick = body.tick;
          run.bonus = { id: randomUUID(), kind: tournamentBonusKind(bonusRoll()) };
          return { bonus: run.bonus };
        }
        if (['/api/tournament/result', '/api/tournament/abandon'].includes(path)) {
          if (!p.run || p.run.id !== body.runId || p.run.round !== body.round)
            fail(409, 'Ce résultat a déjà été traité ou le tournoi a changé. Recharge ton profil.');
          const outcome = path.endsWith('/abandon') ? 'loss' : body.outcome;
          if (!['win', 'loss', 'tie', 'bonus'].includes(outcome)) fail(400, 'Résultat invalide.');
          const bonusChampion = outcome === 'bonus';
          if (bonusChampion && (!p.run.bonusRoundId || p.run.bonusRoundId !== body.bonusRoundId || p.run.bonus?.kind !== 'champion' || p.run.bonus.id !== body.bonusId))
            fail(409, 'Ce bonus de victoire n’est pas disponible.');
          p.run.bonus = null; p.run.bonusRoundId = null;
          if (outcome === 'tie') return { outcome, reward: 0 };
          if (outcome === 'win' || bonusChampion) recordTournamentQuest(p, p.run.hero, now());
          if (outcome === 'win' && p.run.round < 4) { p.run.round++; return { outcome, reward: 0, qualified: true }; }
          const champion = outcome === 'win' || bonusChampion;
          const reward = Math.min(MAX_COINS - p.coins, champion ? 1000 : PRIZES[p.run.round]);
          p.coins += reward;
          p.tournamentCoinsEarned = Math.min(Number.MAX_SAFE_INTEGER, p.tournamentCoinsEarned + reward);
          if (champion) p.tournamentsWon = Math.min(MAX_COINS, p.tournamentsWon + 1);
          p.run = null;
          return { outcome, reward, champion, bonusChampion };
        }
        fail(404, 'Cette action n’existe pas.');
      });
      return response(result);
    } catch (error) {
      return response({ error: error.status ? error.message : 'Le serveur est indisponible. Réessaie : ton action ne sera comptée qu’une fois.' }, error.status || 503);
    }
  };
}
