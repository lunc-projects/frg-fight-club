// GARUDA DASH — leaderboard score submit (Vercel serverless function).
// Stores each player's BEST score in Upstash Redis sorted sets (all-time +
// current ISO week) plus a name map. Telegram WebApp initData is verified
// against the LUNC Assistant Bot token when present (verified players get a
// stable tg:<id> identity and their Telegram first name); otherwise the
// player is a guest keyed by a slug of their typed name.
// Env (Vercel project settings): UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN (Tom's DB primary since Nov 30, 2026; KICKBACK, then NEONRUSH fallback),
// LUNC_BOT_TOKEN (for initData verification).
import crypto from 'node:crypto';

function weekKey(d = new Date()) {
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - day + 3); // Thursday of this week
  const firstThu = new Date(Date.UTC(date.getUTCFullYear(), 0, 4));
  const fday = (firstThu.getUTCDay() + 6) % 7;
  firstThu.setUTCDate(firstThu.getUTCDate() - fday + 3);
  const week = 1 + Math.round((date - firstThu) / (7 * 24 * 3600 * 1000));
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

function verifyInitData(initData, botToken) {
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return null;
    params.delete('hash');
    const dcs = [...params.entries()]
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .map(([k, v]) => `${k}=${v}`)
      .join('\n');
    const secret = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
    const calc = crypto.createHmac('sha256', secret).update(dcs).digest('hex');
    if (calc !== hash) return null;
    const auth = +params.get('auth_date');
    if (!auth || Date.now() / 1000 - auth > 86400) return null;
    const user = JSON.parse(params.get('user') || 'null');
    return user && user.id ? user : null;
  } catch {
    return null;
  }
}

async function upstashPipeline(cmds) {
  const r = await fetch(`${(process.env.UPSTASH_REDIS_REST_URL || process.env.KICKBACK_UPSTASH_URL || process.env.NEONRUSH_UPSTASH_URL).replace(/\/$/, '')}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KICKBACK_UPSTASH_TOKEN || process.env.NEONRUSH_UPSTASH_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error(`upstash ${r.status}`);
  const out = await r.json();
  if (Array.isArray(out)) for (const item of out) { if (item && item.error) throw new Error('store cmd failed: ' + item.error); }
  return out;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  if (!((process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) || (process.env.KICKBACK_UPSTASH_URL && process.env.KICKBACK_UPSTASH_TOKEN) || (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN))) {
    return res.status(503).json({ error: 'leaderboard not configured' });
  }
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body || {};
  const score = Math.floor(+body.score);
  const seconds = Math.floor(+body.seconds);
  const levels = Math.floor(+body.levels);
  if (!Number.isFinite(score) || score < 0 || score > 400000) {
    return res.status(400).json({ error: 'bad score' });
  }
  if (!Number.isFinite(seconds) || seconds < 3 || seconds > 7200) {
    return res.status(400).json({ error: 'bad run time' });
  }
  if (!Number.isFinite(levels) || levels < 1 || levels > 10) {
    return res.status(400).json({ error: 'bad levels' });
  }
  // Plausibility cap: even a perfect campaign cannot outscore this.
  if (score > seconds * 60 + levels * 2600 + 4000) {
    return res.status(400).json({ error: 'score too high for run' });
  }

  let playerId = null;
  let name = null;
  if (body.initData && process.env.LUNC_BOT_TOKEN) {
    const u = verifyInitData(String(body.initData), process.env.LUNC_BOT_TOKEN);
    if (u) {
      playerId = `tg:${u.id}`;
      name = String(u.first_name || 'Player');
    }
  }
  if (!name) name = String(body.name || '');
  name = name.trim().replace(/[<>/\\]/g, '').slice(0, 16);
  if (name.length < 1) return res.status(400).json({ error: 'name too short' });
  if (!playerId) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || 'guest';
    playerId = `guest:${slug}`;
  }

  /* Payout wallet (admin panel only): stored ONLY when the run was
     played on a Keplr-connected wallet — the page sends body.wallet in
     that case and '' otherwise. Format-validated here; it is written to
     the admin-only gd:wallets / gd:dates maps and is NEVER returned by
     the public garuda-board function. */
  const wallet = /^terra1[0-9a-z]{38}$/.test(String(body.wallet || '')) ? String(body.wallet) : '';

  const wk = `gd:week:${weekKey()}`;
  try {
    const cmds = [
      ['ZADD', 'gd:all', 'GT', score, playerId],
      ['ZADD', wk, 'GT', score, playerId],
      ['HSET', 'gd:names', playerId, name],
      ['EXPIRE', wk, 60 * 60 * 24 * 40],
    ];
    if (wallet) {
      cmds.push(['HSET', 'gd:wallets', playerId, wallet]);
      cmds.push(['HSET', 'gd:dates', playerId, new Date().toISOString().slice(0, 10)]);
    }
    cmds.push(['ZREVRANK', 'gd:all', playerId]);
    const out = await upstashPipeline(cmds);
    const rankRes = out[out.length - 1];
    const rank = rankRes && typeof rankRes.result === 'number' ? rankRes.result + 1 : null;
    return res.status(200).json({ ok: true, name, rank });
  } catch (e) {
    console.error('garuda submit failed', e && e.message);
    return res.status(502).json({ error: 'leaderboard unavailable' });
  }
}
