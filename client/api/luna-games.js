// LUNA GAMES — shared leaderboard endpoint for Penalty Kick, Darts,
// Luna Blocks, Luna Rider, Luna Pool, Zombie Defense and Luna Breakout
// (one serverless function for all of them; the frg-fight-club Vercel
// project is on the Hobby plan, which caps a deployment at 12
// serverless functions, so newer games share this router instead of each
// getting a score+board pair).
//   POST /api/luna-games?game=penalty|darts|blocks|rider|pool|zombie|breakout  {name, score, seconds, initData?}
//   GET  /api/luna-games?game=penalty|darts|blocks|rider|pool|zombie|breakout  -> {all, week}
// LUNC Grand Prix ("gprix") is a multi-board game: it must pass
// &level=<1..6> and gets a separate board per level, stored under the
// prefix gprix<level>: (e.g. gprix3:all). A missing or out-of-range
// level is rejected with 400 — there is no default board to leak into.
// Orbit Grand Prix ("ogprix") is the OrbitWire edition of the same
// racer: same per-level scheme under ogprix<level>:, fully separate
// boards from gprix. Like Orbit Defender it is hosted off-origin by
// the OrbitWire team, so its board is CORS-open too (see below).
// Orbit Defender's NFT board ("orbitn") is the second Defender board:
// runs flown in an NFT fighter post here instead of "orbit", under
// the prefix orbitn:. Same caps and rate window as "orbit", same
// off-origin CORS exception.
// Wallet Scope usage counter: this router also serves the Scope page's
// privacy-first counter (counts of visits + wallet lookups only — no
// addresses or user data) behind ?scope=1; vercel.json rewrites the
// public /api/scope-count URL to /api/luna-games?scope=1 because the
// Hobby plan's 12-function cap leaves no room for a separate function.
// Wallet Scope Solana relay: this router also relays the Scope page's
// read-only Solana JSON-RPC calls behind ?solrpc=1 (vercel.json
// rewrites /api/solana-rpc here) — the public Solana RPC cluster
// refuses browser-Origin requests, so the page cannot call it directly
// (see the solana-rpc block below for the full note).
// Garuda Dash payout admin: this router also serves the payout
// worksheet behind ?garudaadmin=1 (vercel.json rewrites
// /api/garuda-admin here — see the garuda-admin block below). It reads
// the gd:* wallet/date maps that garuda-score.js writes and returns
// them ONLY to an authenticated admin: either the holder of the
// GARUDA_ADMIN_KEY (fallback, only when set) or an authorised wallet
// signing in by signing a one-time login message (ADR-36) — no shared
// secret to share or leak. v5: TWO TIERS — the OWNER wallet
// (GARUDA_OWNER_WALLET env, Tom) always signs in and alone manages
// the team admin list (stored server-side, gd:admin:list, with the
// GARUDA_ADMIN_WALLET env as bootstrap/fallback) from the panel, so
// handing the team their admin never costs Tom control.
// Worksheet only: it never pays anyone and holds no keys beyond the
// read-only gate.
// v2: the admin handler also records hand-made payouts (POST) and the
// burn-wallet setting; a key-free ?garudapublic=1 route serves only
// the public strip's display data (payout name/amount/token/date/tx +
// the burn wallet address) — never a winner wallet.
// v4: the admin handler also carries the Timer Payouts (gd:paytimer
// setting + gd:payrun:<period> runs built by the ?garudatick=1 cron
// route below; the admin releases a run himself — one press, then the
// page signs each send from his own wallet) and the leaderboard
// RESTART (clears a board into a timestamped gd:archive:* copy;
// payout records and winner wallet maps are never touched).
// Pinball Token Slot: this router also keeps the slot's VERIFIED burn
// records behind ?tokenslot=1 (see the token-slot block below). The
// handler re-verifies every payment on the public LCD itself before
// recording it; the burn counter only ever shows verified totals.
// Kava Admin Panel access code: this router also holds the panel's
// access-code hash server-side behind ?kavacode=1 (see the kava-code
// block below), so the owner can change the code from inside the
// panel and the code itself never passes through chat or any person.
// Stores each player's BEST score in Upstash Redis sorted sets (all-time +
// current ISO week) plus a name map, per game prefix. Telegram WebApp
// initData is verified against the LUNC Assistant Bot token when present
// (verified players get a stable tg:<id> identity and their Telegram first
// name); otherwise the player is a guest keyed by a slug of their typed name.
// Env (Vercel project settings): NEONRUSH_UPSTASH_URL, NEONRUSH_UPSTASH_TOKEN,
// LUNC_BOT_TOKEN (for initData verification).
import crypto from 'node:crypto';
import net from 'node:net';

const GAMES = {
  penalty: { prefix: 'pen', maxScore: 800, minSec: 10, maxSec: 900, rateMul: 30, rateBase: 150 },
  darts: { prefix: 'darts', maxScore: 500, minSec: 10, maxSec: 900, rateMul: 30, rateBase: 150 },
  blocks: { prefix: 'blocks', maxScore: 12000, minSec: 20, maxSec: 14400, rateMul: 12, rateBase: 300 },
  rider: { prefix: 'moto', maxScore: 24000, minSec: 10, maxSec: 1800, rateMul: 180, rateBase: 2500 },
  pool: { prefix: 'pool', maxScore: 1050, minSec: 20, maxSec: 1800, rateMul: 0, rateBase: 1050 },
  zombie: { prefix: 'zom', maxScore: 12000, minSec: 5, maxSec: 1800, rateMul: 45, rateBase: 1500 },
  breakout: { prefix: 'brk', maxScore: 40000, minSec: 10, maxSec: 3600, rateMul: 30, rateBase: 1000 },
  golf: { prefix: 'golf', maxScore: 2925, minSec: 30, maxSec: 3600, rateMul: 40, rateBase: 800 },
  defender: { prefix: 'def', maxScore: 60000, minSec: 5, maxSec: 3600, rateMul: 45, rateBase: 1000 },
  /* Air Force Lunc 2.0 preview (client/public/afl-2-preview/): vertical
     shooter — score = kills + coin/token pickups + boss/level bonuses.
     A strong multi-level run lands ~30–120k; rails sized generously so a
     real run is never rejected. */
  afl2: { prefix: 'afl2', maxScore: 500000, minSec: 10, maxSec: 3600, rateMul: 300, rateBase: 2000 },
  /* LUNC Slugger (client/public/lunc-slugger/): 3D home-run challenge —
     score = hits 150 + HR 400 + walk 25 + level bonus 200+50xlevel.
     A long multi-level run lands ~5–40k; rails sized generously so a
     real run is never rejected. */
  slugger: { prefix: 'slug', maxScore: 200000, minSec: 10, maxSec: 3600, rateMul: 150, rateBase: 1500 },
  tower: { prefix: 'twr', maxScore: 100000, minSec: 10, maxSec: 3600, rateMul: 90, rateBase: 2000 },
  snake: { prefix: 'snake', maxScore: 20000, minSec: 5, maxSec: 3600, rateMul: 25, rateBase: 300 },
  flap: { prefix: 'flap', maxScore: 30000, minSec: 3, maxSec: 3600, rateMul: 16, rateBase: 150 },
  // pinball rebuilt Nov 7 with classic pinball scoring (missions up to a 250k super
  // jackpot); a strong 3-ball game lands ~200k-2M, so caps were rescaled like chain-tycoon's.
  pinball: { prefix: 'pinball', maxScore: 25000000, minSec: 10, maxSec: 3600, rateMul: 20000, rateBase: 250000 },
  racer: { prefix: 'racer', maxScore: 30000, minSec: 5, maxSec: 3600, rateMul: 45, rateBase: 300 },
  cannon: { prefix: 'cannon', maxScore: 1540, minSec: 20, maxSec: 3600, rateMul: 40, rateBase: 600 },
  whack: { prefix: 'whack', maxScore: 3000, minSec: 55, maxSec: 65, rateMul: 50, rateBase: 0 },
  merge: { prefix: 'merge', maxScore: 50000, minSec: 10, maxSec: 3600, rateMul: 30, rateBase: 500 },
  hop: { prefix: 'hop', maxScore: 30000, minSec: 10, maxSec: 3600, rateMul: 30, rateBase: 300 },
  match: { prefix: 'match', maxScore: 100000, minSec: 10, maxSec: 3600, rateMul: 300, rateBase: 2000 },
  slice: { prefix: 'slice', maxScore: 50000, minSec: 10, maxSec: 3600, rateMul: 300, rateBase: 2000 },
  bubble: { prefix: 'bub', maxScore: 60000, minSec: 10, maxSec: 3600, rateMul: 60, rateBase: 1000 },
  climb: { prefix: 'climb', maxScore: 40000, minSec: 10, maxSec: 3600, rateMul: 45, rateBase: 1500 },
  /* Candle Chaos (Nov 7 rebuild): endless 3D chart-runner. Score =
     distance (~speed/s) + green-landing streak points + pickups
     (crescent 50 / star 150); a strong minute is ~3–5k, a long
     multi-minute run can pass 20k. Rails sized generously so a real
     run is never rejected. */
  candle: { prefix: 'candle', maxScore: 500000, minSec: 5, maxSec: 3600, rateMul: 160, rateBase: 3000 },   
    'barrel-tower': { prefix: 'btwr', maxScore: 500000, minSec: 10, maxSec: 7200, rateMul: 300, rateBase: 5000, withLevel: true },
  blaster: { prefix: 'blaster', maxScore: 100000, minSec: 10, maxSec: 3600, rateMul: 300, rateBase: 2000 },
  orbit: { prefix: 'orbit', maxScore: 500000, minSec: 5, maxSec: 7200, rateMul: 300, rateBase: 2500 },
  orbitn: { prefix: 'orbitn', maxScore: 500000, minSec: 5, maxSec: 7200, rateMul: 300, rateBase: 2500 },
  /* levels: N marks a per-level game — the handler requires ?level=1..N
     and rewrites the storage prefix to prefix+level ("gprix3"). */
  gprix: { prefix: 'gprix', maxScore: 100000, minSec: 40, maxSec: 3600, rateMul: 200, rateBase: 2000, levels: 6 },
  /* LUNC Grand Prix's NFT board: runs driven in an NFT car or with any
     paid part equipped post here instead of "gprix", under the prefix
     gprixn<level>: — same per-level scheme, caps and rate window as
     gprix, fully separate boards. Same-origin like gprix (no CORS). */
  gprixn: { prefix: 'gprixn', maxScore: 100000, minSec: 40, maxSec: 3600, rateMul: 200, rateBase: 2000, levels: 6 },
  /* LUNC Grand Prix — BigBangX edition (Cristiano's copy of the
     racer, gp-bigbang/): free board "gpbbx" + NFT board "gpbbxn",
     same per-level scheme, caps and rate window as gprix, fully
     separate boards. Same-origin like gprix (no CORS). */
  gpbbx: { prefix: 'gpbbx', maxScore: 100000, minSec: 40, maxSec: 3600, rateMul: 200, rateBase: 2000, levels: 6 },
  gpbbxn: { prefix: 'gpbbxn', maxScore: 100000, minSec: 40, maxSec: 3600, rateMul: 200, rateBase: 2000, levels: 6 },
  ogprix: { prefix: 'ogprix', maxScore: 100000, minSec: 40, maxSec: 3600, rateMul: 200, rateBase: 2000, levels: 6 },
  /* LUNC Dev Studio preview games (game-previews/<slug>/): web builds,
     one board each under their slug. Caps are generous first-pass rails
     sized from each game's scoring code — never reject a real run. */
  'abyssal-vault': { prefix: 'abyss', maxScore: 500000, minSec: 10, maxSec: 7200, rateMul: 300, rateBase: 2500 },
  'slashline-ronin': { prefix: 'ronin', maxScore: 200000, minSec: 5, maxSec: 3600, rateMul: 2000, rateBase: 2000 },
  flipfall: { prefix: 'flip', maxScore: 200000, minSec: 5, maxSec: 3600, rateMul: 200, rateBase: 1000 },
  'vaultbreaker-manor': { prefix: 'vmanor', maxScore: 100000, minSec: 10, maxSec: 7200, rateMul: 200, rateBase: 1000 },
  'starforge-siege': { prefix: 'sforge', maxScore: 500000, minSec: 10, maxSec: 7200, rateMul: 200, rateBase: 2000 },
  broadsides: { prefix: 'broad', maxScore: 500000, minSec: 10, maxSec: 7200, rateMul: 200, rateBase: 2000 },
  'chain-tycoon': { prefix: 'tycoon', maxScore: 10000000, minSec: 30, maxSec: 14400, rateMul: 10000, rateBase: 100000 },
  'neon-strikers': { prefix: 'neons', maxScore: 100000, minSec: 10, maxSec: 7200, rateMul: 100, rateBase: 1000 },
  voidclash: { prefix: 'vclash', maxScore: 200000, minSec: 5, maxSec: 3600, rateMul: 300, rateBase: 1000 },
  'moonfelt-poker': { prefix: 'mpoker', maxScore: 10000000, minSec: 10, maxSec: 14400, rateMul: 10000, rateBase: 100000 },
  'comet-rush': { prefix: 'comet', maxScore: 200000, minSec: 5, maxSec: 7200, rateMul: 200, rateBase: 2000 },
  /* Kava Pets (Kava Launchpad catch game, client/public/kava-pets/,
     board read by @KavaLaunchpadbot /top): pets score 100/150/500 x a
     combo multiplier up to x5, so the rails are sized from that —
     never reject a real run. */
  'kava-pets': { prefix: 'kavapets', maxScore: 500000, minSec: 5, maxSec: 3600, rateMul: 1600, rateBase: 3000 },
  /* Kava Gem Breaker (Kava Launchpad brick-breaker, client/public/
     kava-breaker/, board read by @KavaLaunchpadbot /top): blocks score
     50–250 x a combo multiplier up to x5, plus wall-clear bonuses and
     bonus gems — rails sized from that, never reject a real run. */
  'kava-breaker': { prefix: 'kavabrk', maxScore: 500000, minSec: 5, maxSec: 3600, rateMul: 1600, rateBase: 3000 },
  /* Kava Crystal Rush (Kava Launchpad endless climber,
     client/public/kava-rush/, board read by @KavaLaunchpadbot /top
     once it is registered there): score = climbed px / 10 (climb
     speed ramps 260 -> 600 px/s, so 26 -> 60 pts/s) + gems x 50
     (~1 gem per ~340px climbed). The fastest honest sustained rate
     is ~160 pts/s, so the rails below stay generous per the house
     rule — never reject a real run. */
  'kava-rush': { prefix: 'kavarush', maxScore: 500000, minSec: 5, maxSec: 3600, rateMul: 400, rateBase: 2000 },
  /* LUNC Moon Rush (the LUNC sibling of Kava Crystal Rush — same
     endless-climber engine and scoring: climbed px / 10 + coins x 50,
     speed ramps 260 -> 1000 px/s across 11 levels; client/public/
     lunc-moon-rush/). The key is 'luncrush' because 'lunc-rush' is the
     existing speed-platformer above. Same rails as kava-rush — the
     fastest honest sustained rate is ~160 pts/s, never reject a run. */
  'luncrush': { prefix: 'luncrush', maxScore: 500000, minSec: 5, maxSec: 3600, rateMul: 400, rateBase: 2000 },
  /* LUNC Frog Hop (client/public/lunc-frog-hop/): score = forward progress
     + pad fills (base + time bonus) + near-miss bonuses + level bonuses;
     a strong multi-level run lands in the low thousands — rails generous. */
  luncfrog: { prefix: 'luncfrog', maxScore: 100000, minSec: 10, maxSec: 3600, rateMul: 300, rateBase: 2000 },
  /* Frog Fight 1v1 (client/public/frog-fight/): score = damage dealt x10
     + round wins 300 + KO bonus (in damage) + match wins 1000 + ladder
     stage x500 + remaining-HP bonus + 5000 champion bonus; a full ladder
     clear lands ~30-60k — rails generous per the house rule. Rails
     RAISED Nov 23, 2026 (300/2000 -> 1000/5000): runTime counts ONLY
     active fight-phase seconds, and FFB boost stacks push a strong
     player's damage rate to ~37 dmg/s (~370 pts/s) before round/match
     bonuses — a real 36,095-pt run was rejected as "too high for run
     time" (Goliath's Nov 23 report). The mechanical ceiling for a
     whole-run average is ~1000 pts/s (max-boost kick spam, perfect
     play, late-match bonuses amortised), so the cap now sits above
     anything a real run can reach. */
  frogfight: { prefix: 'frogfight', maxScore: 500000, minSec: 10, maxSec: 3600, rateMul: 1000, rateBase: 5000 },
  /* Frog Arena (client/public/frog-arena/): MK-style 1v1 — score =
     damage dealt x10 (accumulates across the whole ladder run) + match
     win 1000 + stage x500 + remaining-HP bonus (<=300) + 5000 champion;
     a full ladder clear lands ~35-65k — rails generous per house rule. */
  frogarena: { prefix: 'frogarena', maxScore: 500000, minSec: 10, maxSec: 3600, rateMul: 300, rateBase: 2000 },
  /* Frog Clash (client/public/frog-clash/): Arena Clash 3D engine with
     NFT frog billboards — score = damage dealt x10 (accumulates across
     the whole ladder run) + match win 1000 + stage x500 + remaining-HP
     bonus (<=300) + 5000 champion; a full ladder clear lands ~35-65k —
     rails generous per the house rule. */
  frogclash: { prefix: 'frogclash', maxScore: 500000, minSec: 10, maxSec: 3600, rateMul: 300, rateBase: 2000 },
  /* Frog Arena 2 (client/public/frog-arena-2/): the colorful 3D
     rebuild on the same engine — score = ladder run total: per level
     cleared 1000 + 500 x level + remaining-HP bonus (<=300) + 5000
     champion; a full 10-level clear lands ~40k — rails generous per
     the house rule. Board key 'frogarena2', fresh (the original
     Frog Arena's 'frogarena' board above is a different game). */
  frogarena2: { prefix: 'frogarena2', maxScore: 500000, minSec: 10, maxSec: 3600, rateMul: 300, rateBase: 2000 },
  /* Frog Cards (Frogztrik NFT card battles, client/public/frog-cards/):
     score = ladder run total — 400 x rival level per win + surviving
     hero life x5; a five-rival run lands ~4-8k, endless rematches at the
     top can push higher. Rails generous so a real run is never rejected. */
  frogcards: { prefix: 'frogcards', maxScore: 50000, minSec: 10, maxSec: 3600, rateMul: 300, rateBase: 2000 },
  /* LUNC Vice (original 80s neon-city driving game, client/public/
     lunc-vice/): score comes from mission modes only — Neon Run
     checkpoints (1000 + time bonus each, 1500 finish bonus ≈ 15k max),
     Pickup Run chains (750 + combo bonus, ~2 min ceiling ≈ 25k) and
     Stunt Run air time/drift (≈ 30k on a huge run). Rails sized
     generously per the house rule — never reject a real run. */
  'luncvice': { prefix: 'luncvice', maxScore: 200000, minSec: 10, maxSec: 3600, rateMul: 300, rateBase: 2500 },
  /* Cookie Sniper (the DO community game): score comes from crumbles,
     combos, boss and clear bonuses across up to 10 levels — a perfect
     full run lands around ~90k, so the cap stays generous per the
     house rule (never reject a real run). withLevel boards also store
     the level of each player's best run (prefix:levels) and show it
     next to the score; every other game is untouched by that flag. */
  'cookie-sniper': { prefix: 'cookie', maxScore: 150000, minSec: 10, maxSec: 3600, rateMul: 300, rateBase: 2500, withLevel: true },
  /* Cookie Dash (the Garuda Dash reskin): folded into this router on
     2026-11-05 — its standalone api/cookie-dash-{board,score}.js pair
     pushed the project to 14 serverless functions, over the Hobby
     plan's 12-function cap, and Vercel rejected EVERY deployment
     from that commit on. Same 'cd' Redis prefix as the pair used, so
     storage is unchanged. The pair's plausibility rule was
     score <= seconds*60 + levels*2600 + 4000 (levels 1..10); the
     levels term folds into rateBase at its max (2600*10 + 4000 =
     30000) so no run the pair accepted is rejected here. withLevel
     stores the best run's level from body.level, like Cookie
     Sniper; the game still sends its levels field too. */
  'cookie-dash': { prefix: 'cd', maxScore: 400000, minSec: 3, maxSec: 7200, rateMul: 60, rateBase: 30000, withLevel: true },
  /* Pipe Hero (bagpipe rhythm): score is PERFECT 100 / GOOD 40 times a
     combo multiplier up to x8; the hardest chart (~175 notes) played
     perfectly tops out around ~112k, so the cap stays generous per
     the house rule. rateMul is sized from that same ceiling: a 36s
     perfect run must fit seconds*rateMul + rateBase. */
  'pipe-hero': { prefix: 'pipe', maxScore: 250000, minSec: 5, maxSec: 3600, rateMul: 4000, rateBase: 5000 },
  /* Sniper Shot 3D (the rooftop city rebuild of Sniper Shot): score =
     target base (50–150) + distance bonus (~30–160) times a combo
     multiplier up to x2.75, in 60s waves, minus fouls; runs end on the
     3rd foul, so length varies a lot. Caps stay generous per the house
     rule: a strong 10-minute run lands around ~60–80k. The original
     /sniper-shot/ never had a board; the 3D build introduces the
     'sniper-shot' key fresh (prefix 'snip'). */
  'sniper-shot': { prefix: 'snip', maxScore: 500000, minSec: 10, maxSec: 3600, rateMul: 400, rateBase: 3000 },
  /* LUNC Rush (momentum speed-platformer): score = LUNC coins x10 +
     USTC stars x50 + bot smashes x100 + per-zone time bonuses
     (<= par*15 x3). Zones doubled in length (Nov 5): 323 coins,
     18 stars, 30 bots, pars 135/155/175 -> theoretical max ~14.1k.
     A perfect run can finish in ~90s, so the rate envelope was
     raised with the content (60->120/s, base 5000->8000) to keep
     every real run inside it; caps stay generous per the house rule
     so no real run is ever rejected. (Coin census: 328 total.) */
  'lunc-rush': { prefix: 'lrush', maxScore: 60000, minSec: 20, maxSec: 3600, rateMul: 120, rateBase: 8000 },
  /* LUNC Rush 3D (behind-view endless runner): score = distance in
     metres x1 + LUNC coins x25 + USTC stars x250. A long survival run
     (~10 min at full speed) covers ~11km + ~600 coins + ~10 stars =
     ~29k, so the cap stays generous per the house rule; rateMul is
     sized from the same ceiling (~85/s at max speed incl. pickups). */
  'lunc-rush-3d': { prefix: 'lr3d', maxScore: 500000, minSec: 10, maxSec: 7200, rateMul: 120, rateBase: 5000 },
  /* LUNC Moto Speed (client/public/lunc-moto-speed/): the motorcycle
     sibling of LUNC High Speed — same infinity-speed scoring (distance
     x1.6 at speed + near-miss bonuses + wheelie bonuses). The page board
     stays local like High Speed's; this key reserves the shared board
     under 'luncmoto'. A long run at ~600 km/h scores ~270/s, so the
     rails stay generous per the house rule. */
  luncmoto: { prefix: 'luncmoto', maxScore: 2000000, minSec: 5, maxSec: 7200, rateMul: 400, rateBase: 5000 },
};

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
  const r = await fetch(`${process.env.UPSTASH_REDIS_REST_URL || process.env.NEONRUSH_UPSTASH_URL}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN || process.env.NEONRUSH_UPSTASH_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error(`upstash ${r.status}`);
  return r.json();
}

/* Shared store precedence for the pack/board/chatx/dairy surface
   (store migration, Nov 30, 2026): Tom's "Lunc dev" Upstash DB
   (UPSTASH_REDIS_REST_*) is PRIMARY; the KICKBACK store, then the
   NEONRUSH store, remain as fallbacks with their data untouched.
   History: boards/packs/chat/dairy moved to the KICKBACK store
   Nov 21-22, 2026 when NEONRUSH hit its 500k monthly command cap;
   on Nov 30, 2026 both stores were copied into Tom's DB and this
   precedence flipped. Only complete URL+token pairs are candidates,
   so one store's URL never mixes with another's token. A candidate
   that answers an HTTP error status falls through to the next; a
   network failure (outcome unknown — the write may have landed) and
   any per-command error throw loudly, never silent-empty, exactly
   like the single-store code did. */
function storePairs() {
  const raw = [
    ['tom', process.env.UPSTASH_REDIS_REST_URL, process.env.UPSTASH_REDIS_REST_TOKEN],
    ['kick', process.env.KICKBACK_UPSTASH_URL, process.env.KICKBACK_UPSTASH_TOKEN],
    ['neon', process.env.NEONRUSH_UPSTASH_URL, process.env.NEONRUSH_UPSTASH_TOKEN],
  ];
  const out = [];
  for (const [name, u, t] of raw) {
    if (u && t) out.push({ name, url: String(u).replace(/\/$/, ''), tok: String(t) });
  }
  return out;
}
async function storePipeline(cmds, label) {
  const pairs = storePairs();
  if (!pairs.length) throw new Error(label + ' not configured');
  let lastStatus = 0;
  for (const p of pairs) {
    const r = await fetch(p.url + '/pipeline', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + p.tok, 'Content-Type': 'application/json' },
      body: JSON.stringify(cmds),
    });
    if (!r.ok) { lastStatus = r.status; continue; }
    const out = await r.json();
    if (!Array.isArray(out)) throw new Error(label + ' bad reply');
    for (const item of out) {
      if (item && item.error) throw new Error(label + ' cmd failed: ' + item.error);
    }
    return out;
  }
  throw new Error(label + ' http ' + lastStatus);
}

/* Game leaderboards (submit/board below). Throws on any per-command
   error so failures are loud, never silent-empty. */
async function boardPipeline(cmds) {
  return storePipeline(cmds, 'board store');
}

function pairs(flat) {
  const out = [];
  if (Array.isArray(flat)) {
    for (let i = 0; i + 1 < flat.length; i += 2) out.push({ id: flat[i], score: +flat[i + 1] });
  }
  return out;
}

async function submit(cfg, req, res) {
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body || {};
  const score = Math.floor(+body.score);
  const seconds = Math.floor(+body.seconds);
  if (!Number.isFinite(score) || score < 0 || score > cfg.maxScore) {
    return res.status(400).json({ error: 'bad score' });
  }
  if (!Number.isFinite(seconds) || seconds < cfg.minSec || seconds > cfg.maxSec) {
    return res.status(400).json({ error: 'bad run time' });
  }
  // Plausibility cap: even a perfect run cannot outscore this per second.
  if (score > seconds * cfg.rateMul + cfg.rateBase) {
    return res.status(400).json({ error: 'score too high for run time' });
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
  name = name.trim().replace(/[<>/\\]/g, '').slice(0, 20);
  if (name.length < 2) return res.status(400).json({ error: 'name too short' });
  if (!playerId) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || 'guest';
    playerId = `guest:${slug}`;
  }

  const wk = `${cfg.prefix}:week:${weekKey()}`;
  try {
    const cmds = [
      ['ZADD', `${cfg.prefix}:all`, 'GT', score, playerId],
      ['ZADD', wk, 'GT', score, playerId],
      ['HSET', `${cfg.prefix}:names`, playerId, name],
      ['EXPIRE', wk, 60 * 60 * 24 * 40],
      ['ZREVRANK', `${cfg.prefix}:all`, playerId],
    ];
    if (cfg.withLevel) {
      // Record the level of the player's BEST run: only when this
      // score actually beats (or sets) their stored best. One extra
      // read, withLevel games only.
      const lvl = Math.floor(+body.level);
      if (Number.isInteger(lvl) && lvl >= 1 && lvl <= 10) {
        const cur = await boardPipeline([['ZSCORE', `${cfg.prefix}:all`, playerId]]);
        const curScore = cur[0] && cur[0].result != null ? +cur[0].result : null;
        if (curScore === null || score > curScore) {
          cmds.push(['HSET', `${cfg.prefix}:levels`, playerId, lvl]);
        }
      }
    }
    const out = await boardPipeline(cmds);
    const rank = out[4] && typeof out[4].result === 'number' ? out[4].result + 1 : null;
    return res.status(200).json({ ok: true, name, rank });
  } catch (e) {
    console.error('luna-games submit failed', e && e.message);
    return res.status(502).json({ error: 'leaderboard unavailable' });
  }
}

async function board(cfg, res) {
  const wk = `${cfg.prefix}:week:${weekKey()}`;
  // Quota guard (Nov 22, 2026): the NEONRUSH store hit its 500k/month free
  // cap. Board reads now serve a pre-built JSON blob (1 command) instead of
  // recomputing from the sorted sets (3-4 commands) on every cache miss,
  // and the edge cache holds a board for 5 minutes instead of 15 seconds.
  const blobKey = `boardcache:${cfg.prefix}:${wk}`;
  try {
    const hit = await boardPipeline([['GET', blobKey]]);
    const cached = hit[0] && hit[0].result;
    if (cached) {
      try {
        const data = JSON.parse(cached);
        res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
        return res.status(200).json(data);
      } catch (e) { /* corrupt blob: fall through and rebuild */ }
    }
    const out = await boardPipeline([
      ['ZREVRANGE', `${cfg.prefix}:all`, 0, 49, 'WITHSCORES'],
      ['ZREVRANGE', wk, 0, 49, 'WITHSCORES'],
    ]);
    const all = pairs(out[0] && out[0].result);
    const week = pairs(out[1] && out[1].result);
    const ids = [...new Set([...all, ...week].map((p) => p.id))];
    let names = {};
    let levels = {};
    if (ids.length) {
      const nOut = await boardPipeline([['HMGET', `${cfg.prefix}:names`, ...ids]]);
      const vals = (nOut[0] && nOut[0].result) || [];
      ids.forEach((id, i) => { names[id] = vals[i] || 'Player'; });
      if (cfg.withLevel) {
        const lOut = await boardPipeline([['HMGET', `${cfg.prefix}:levels`, ...ids]]);
        const lvals = (lOut[0] && lOut[0].result) || [];
        ids.forEach((id, i) => { const n = parseInt(lvals[i], 10); levels[id] = Number.isNaN(n) ? null : n; });
      }
    }
    // One row per display name: a player can hold both a name-based guest
    // entry and a Telegram-verified entry. Rows arrive best-first, so the
    // first (highest) row per name wins and later duplicates are hidden.
    const shape = (rows) => {
      const seen = new Set();
      const out = [];
      for (const p of rows) {
        const name = names[p.id] || 'Player';
        const key = name.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        const row = { name, score: p.score };
        if (cfg.withLevel) row.level = levels[p.id] ?? null;
        out.push(row);
        if (out.length >= 20) break;
      }
      return out;
    };
    const payload = { all: shape(all), week: shape(week) };
    // Refresh the blob for the next 4 minutes; a failed write only means
    // the next miss recomputes, so it never fails the read.
    try { await boardPipeline([['SET', blobKey, JSON.stringify(payload), 'EX', '240']]); } catch (e) {}
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    return res.status(200).json(payload);
  } catch (e) {
    console.error('luna-games board failed', e && e.message);
    return res.status(502).json({ error: 'leaderboard unavailable' });
  }
}

/* wallet-scope:start — Wallet Scope usage counter, folded into this
   router (see the header note). Reached via ?scope=1; vercel.json
   rewrites /api/scope-count here. Counts ONLY page visits and wallet
   lookups, as totals and per-day numbers in this function's Upstash
   store (NEONRUSH_* env, shared pipeline helper above). Keys:
   scope:total:visits, scope:total:lookups,
   scope:day:<YYYY-MM-DD>:visits, scope:day:<YYYY-MM-DD>:lookups
   (day = America/New_York calendar date), incremented atomically
   (INCR). No addresses, no IPs, no user data are ever read or
   stored — the page sends nothing but {"type":"visit"|"lookup"},
   and the handler ignores any other body fields. GET returns the
   totals, today's numbers, and the last 7 days. No auth: the counts
   are public-safe aggregate numbers, nothing else is exposed. */
const SCOPE_TOTAL_VISITS = 'scope:total:visits';
const SCOPE_TOTAL_LOOKUPS = 'scope:total:lookups';

// YYYY-MM-DD in America/New_York, offset by whole days from today.
// Day arithmetic is done in UTC on the NY calendar date, so DST never
// shifts the result.
function scopeNyDate(offsetDays = 0) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const part = (t) => Number(parts.find((p) => p.type === t).value);
  const d = new Date(Date.UTC(part('year'), part('month') - 1, part('day') + offsetDays));
  return d.toISOString().slice(0, 10);
}

function scopeDayKeys(date) {
  return { visits: `scope:day:${date}:visits`, lookups: `scope:day:${date}:lookups` };
}

// Stored counters as numbers; missing/corrupt reads count as 0.
async function scopeReadCounts(keys) {
  const out = await upstashPipeline(keys.map((k) => ['GET', k]));
  return out.map((r) => {
    const n = parseInt(r && r.result, 10);
    return Number.isNaN(n) ? 0 : n;
  });
}

export async function scopeCountHandler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'method not allowed' });
  }
  if (!process.env.NEONRUSH_UPSTASH_URL || !process.env.NEONRUSH_UPSTASH_TOKEN) {
    return res.status(500).json({ ok: false, error: 'storage not configured' });
  }

  if (req.method === 'POST') {
    let body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { body = null; }
    }
    const type = body && body.type;
    if (type !== 'visit' && type !== 'lookup') {
      return res.status(400).json({ ok: false, error: 'unknown type' });
    }
    const day = scopeDayKeys(scopeNyDate(0));
    try {
      await upstashPipeline([
        ['INCR', type === 'visit' ? SCOPE_TOTAL_VISITS : SCOPE_TOTAL_LOOKUPS],
        ['INCR', type === 'visit' ? day.visits : day.lookups],
      ]);
    } catch (e) {
      console.error('scope counter write failed', e && e.message);
      return res.status(500).json({ ok: false, error: 'storage write failed' });
    }
    return res.status(200).json({ ok: true });
  }

  // GET: totals + today + the last 7 days (oldest -> newest).
  try {
    const dates = [];
    for (let back = 6; back >= 0; back--) dates.push(scopeNyDate(-back));
    const keys = [SCOPE_TOTAL_VISITS, SCOPE_TOTAL_LOOKUPS];
    for (const date of dates) {
      const k = scopeDayKeys(date);
      keys.push(k.visits, k.lookups);
    }
    const vals = await scopeReadCounts(keys);
    const week = dates.map((date, i) => ({
      date, visits: vals[2 + i * 2], lookups: vals[3 + i * 2],
    }));
    const today = week[week.length - 1];
    return res.status(200).json({
      totalVisits: vals[0], totalLookups: vals[1], today, week,
    });
  } catch (e) {
    console.error('scope counter read failed', e && e.message);
    return res.status(500).json({ ok: false, error: 'storage read failed' });
  }
}
/* wallet-scope:end */

/* visitor-counter:start — First-party visitor counter for ALL of
   Tom's websites, folded into this router for the same
   12-function-cap reason as the Scope counter above. Reached via
   ?visits=1; vercel.json rewrites /api/visit here. The /t.js snippet
   on every Vercel page — and the same beacon tag pasted into the two
   Railway apps (Kickbacks, FRG Hold & Earn) — sends ?h=<hostname>
   &p=<path> here on each page view. This counter is the single
   source for the monthly visitor totals across every site; Vercel
   Web Analytics stays on as a cross-check only.

   Storage (upstashPipeline — UPSTASH_REDIS_REST_* primary, exactly
   like the Scope counter). Dates are America/New_York calendar
   dates (scopeNyDate above):
     visit:pv:<host>:<YYYY-MM-DD>            pageviews per host/day
     visit:pv:<host>:<YYYY-MM>               pageviews per host/month
     visit:pvpath:<host>:<YYYY-MM-DD>:<path> pageviews per host+path/day
     visit:uv:<host>:<YYYY-MM-DD>            SET of daily visitor hashes
   A visitor hash is sha256(<store token>|<ip>|<user-agent>): the
   raw IP and UA are NEVER stored — only the hash, only as a set
   member, and the sets expire after 45 days. A monthly "visitors"
   figure is DEFINED as the sum of the month's daily unique counts
   (a person who visits on 3 different days counts 3 times);
   cross-day de-duplication is deliberately not attempted.

   Hit:  GET|POST ?visits=1&h=<host>&p=<path> → 204, no body.
         Host/path are strictly validated; anything malformed is
         dropped silently (still 204 — a beacon must never error
         into the page that sent it).
   Read: GET ?visits=1&stats=1&month=<YYYY-MM> (month optional,
         defaults to the current NY month) with header
         x-visit-key: sha256("visit-stats-v1:" + <store token>) hex.
         The key is DERIVED from the store token — the same
         derived-key style as the frog-admin gate — and is never
         stored anywhere. Returns per-host pageviews + visitors
         (sum-of-daily-uniques, see above) with a per-day breakdown,
         plus per-path pageviews summed over the month. */
function visitStoreToken() {
  return process.env.UPSTASH_REDIS_REST_TOKEN || process.env.NEONRUSH_UPSTASH_TOKEN || '';
}
function visitStatsKeyOk(req) {
  const tok = visitStoreToken();
  if (!tok) return false;
  const want = crypto.createHash('sha256').update('visit-stats-v1:' + tok).digest('hex');
  const got = String((req.headers && req.headers['x-visit-key']) || (req.query && req.query.key) || '');
  if (!got) return false;
  const a = Buffer.from(got);
  const b = Buffer.from(want);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function visitCleanHost(raw) {
  const h = String(raw || '').toLowerCase().trim().slice(0, 253);
  if (!/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(h) || h.indexOf('.') === -1 || h.indexOf('..') !== -1) return '';
  return h;
}
function visitCleanPath(raw) {
  let p = String(raw || '/').split('?')[0].split('#')[0].trim();
  if (p.charAt(0) !== '/') p = '/' + p;
  if (p.length > 300 || /[\s<>"\\]/.test(p)) return '';
  return p;
}
async function visitScanKeys(pattern) {
  const keys = [];
  let cursor = '0';
  do {
    const out = await upstashPipeline([['SCAN', cursor, 'MATCH', pattern, 'COUNT', '500']]);
    const r = (out && out[0] && out[0].result) || [];
    cursor = String(r[0] || '0');
    for (const k of r[1] || []) keys.push(k);
  } while (cursor !== '0' && keys.length < 10000);
  return keys;
}

export async function visitCounterHandler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-visit-key');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'method not allowed' });
  }
  if (!(process.env.UPSTASH_REDIS_REST_URL || process.env.NEONRUSH_UPSTASH_URL) || !visitStoreToken()) {
    return res.status(503).json({ ok: false, error: 'storage not configured' });
  }
  const q = req.query || {};

  /* Stats read (key-gated). */
  if (q.stats !== undefined) {
    if (!visitStatsKeyOk(req)) return res.status(401).json({ ok: false, error: 'unauthorized' });
    const month = /^\d{4}-\d{2}$/.test(String(q.month || '')) ? String(q.month) : scopeNyDate(0).slice(0, 7);
    try {
      /* Hosts = whoever has a monthly pageview key. */
      const monthKeys = await visitScanKeys(`visit:pv:*:${month}`);
      const hosts = monthKeys
        .map((k) => k.slice('visit:pv:'.length, k.length - month.length - 1))
        .filter((h) => h && h.indexOf(':') === -1);
      /* Every day in the month, NY calendar. */
      const [yy, mm] = month.split('-').map(Number);
      const daysInMonth = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
      const dates = [];
      for (let d = 1; d <= daysInMonth; d++) dates.push(`${month}-${String(d).padStart(2, '0')}`);
      const pvKeys = [];
      const uvKeys = [];
      for (const h of hosts) {
        for (const date of dates) { pvKeys.push(`visit:pv:${h}:${date}`); uvKeys.push(`visit:uv:${h}:${date}`); }
      }
      const pvOut = pvKeys.length ? await upstashPipeline(pvKeys.map((k) => ['GET', k])) : [];
      const uvOut = uvKeys.length ? await upstashPipeline(uvKeys.map((k) => ['SCARD', k])) : [];
      const num = (r) => { const n = parseInt(r && r.result, 10); return Number.isNaN(n) ? 0 : n; };
      const perHost = {};
      hosts.forEach((h, hi) => {
        const days = {};
        let pageviews = 0;
        let visitors = 0;
        dates.forEach((date, di) => {
          const pv = num(pvOut[hi * dates.length + di]);
          const uv = num(uvOut[hi * dates.length + di]);
          if (pv || uv) days[date] = { pageviews: pv, visitors: uv };
          pageviews += pv;
          visitors += uv;
        });
        perHost[h] = { pageviews, visitors, days };
      });
      /* Per-path pageviews summed over the month (from the daily keys). */
      const pathKeys = await visitScanKeys(`visit:pvpath:*:${month}-*`);
      const pathOut = pathKeys.length ? await upstashPipeline(pathKeys.map((k) => ['GET', k])) : [];
      const perPath = {};
      pathKeys.forEach((k, i) => {
        const rest = k.slice('visit:pvpath:'.length);
        const host = rest.slice(0, rest.indexOf(':'));
        const path = rest.slice(rest.indexOf(':', rest.indexOf(':') + 1) + 1);
        const label = `${host}${path}`;
        perPath[label] = (perPath[label] || 0) + num(pathOut[i]);
      });
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({
        ok: true, month,
        visitorsDefinition: 'sum of daily unique visitors (a visitor on N different days counts N times)',
        hosts: perHost, paths: perPath,
      });
    } catch (e) {
      console.error('visit stats read failed', e && e.message);
      return res.status(500).json({ ok: false, error: 'storage read failed' });
    }
  }

  /* Hit: validate, then count. Always 204 — even a malformed beacon
     gets a silent no-op so it can never surface an error anywhere. */
  const host = visitCleanHost(q.h);
  const path = visitCleanPath(q.p);
  if (host && path) {
    try {
      const today = scopeNyDate(0);
      const month = today.slice(0, 7);
      const ip = String((req.headers && req.headers['x-forwarded-for']) || '').split(',')[0].trim()
        || (req.socket && req.socket.remoteAddress) || '';
      const ua = String((req.headers && req.headers['user-agent']) || '');
      const vhash = crypto.createHash('sha256').update(visitStoreToken() + '|' + ip + '|' + ua).digest('hex');
      await upstashPipeline([
        ['INCR', `visit:pv:${host}:${today}`],
        ['INCR', `visit:pv:${host}:${month}`],
        ['INCR', `visit:pvpath:${host}:${today}:${path}`],
        ['SADD', `visit:uv:${host}:${today}`, vhash],
        ['EXPIRE', `visit:uv:${host}:${today}`, String(45 * 86400)],
      ]);
    } catch (e) {
      console.error('visit counter write failed', e && e.message);
    }
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(204).end();
}
/* visitor-counter:end */

/* solana-rpc:start — Wallet Scope Solana relay, folded into this router
   for the same 12-function-cap reason as the Scope counter above.
   Reached via ?solrpc=1; vercel.json rewrites /api/solana-rpc here.
   Why a relay at all: the public Solana RPC cluster refuses requests
   that carry a browser Origin header (api.mainnet-beta.solana.com
   answers HTTP 403 "Access forbidden" to any Origin, verified
   2026-11-06; the other keyless endpoints either block token-account
   reads from browsers or require a personal token for
   getProgramAccounts), so the Scope page cannot read Solana directly
   from a browser. This relay forwards a small allowlist of READ-ONLY
   JSON-RPC methods from the server side (no Origin header) to the
   public RPC upstreams and returns the upstream JSON untouched. It
   holds no keys, signs nothing, stores nothing, and never logs the
   request body. Allowlist: getBalance, getAccountInfo,
   getTokenAccountsByOwner (the two SPL token programs only),
   getProgramAccounts (the Stake program only — the Scope page's
   staking check). Anything else is refused with 400. */
const SOLRPC_UPSTREAMS = ['https://api.mainnet-beta.solana.com', 'https://solana-rpc.publicnode.com'];
const SOLRPC_METHODS = { getBalance: 1, getAccountInfo: 1, getTokenAccountsByOwner: 1, getProgramAccounts: 1 };
const SOLRPC_TOKEN_PROGRAMS = { TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA: 1, TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb: 1 };
const SOLRPC_STAKE_PROGRAM = 'Stake11111111111111111111111111111111111111';

export async function solanaRpcHandler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ error: 'bad request' });
  if (JSON.stringify(body).length > 16384) return res.status(413).json({ error: 'request too large' });
  const method = String(body.method || '');
  if (!SOLRPC_METHODS[method]) return res.status(400).json({ error: 'method not allowed' });
  const params = Array.isArray(body.params) ? body.params : [];
  if (method === 'getTokenAccountsByOwner') {
    const prog = params[1] && params[1].programId;
    if (!SOLRPC_TOKEN_PROGRAMS[prog]) return res.status(400).json({ error: 'program not allowed' });
  }
  if (method === 'getProgramAccounts' && params[0] !== SOLRPC_STAKE_PROGRAM) {
    return res.status(400).json({ error: 'program not allowed' });
  }
  const payload = JSON.stringify({ jsonrpc: '2.0', id: body.id == null ? 1 : body.id, method, params });
  let lastErr = null;
  for (const up of SOLRPC_UPSTREAMS) {
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 9000);
      const r = await fetch(up, { method: 'POST', headers: { 'content-type': 'application/json' }, body: payload, signal: ctl.signal });
      clearTimeout(t);
      const text = await r.text();
      let j = null;
      try { j = JSON.parse(text); } catch (e) { /* not JSON — treat as upstream failure */ }
      if (r.ok && j && !j.error) {
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Content-Type', 'application/json');
        return res.status(200).send(text);
      }
      lastErr = (j && j.error && j.error.message) || ('HTTP ' + r.status);
    } catch (e) { lastErr = (e && e.message) || 'fetch failed'; }
  }
  return res.status(502).json({ jsonrpc: '2.0', id: body.id == null ? 1 : body.id, error: { code: -32000, message: 'upstream unavailable: ' + (lastErr || 'unknown') } });
}
/* solana-rpc:end */

/* ethereum-rpc:start — Wallet Scope Ethereum relay, folded into this
   router for the same 12-function-cap reason as the Solana relay
   above. Reached via ?ethrpc=1; vercel.json rewrites /api/ethereum-rpc
   here. Why: the Scope page's Ethereum section issues many small
   read calls (balances, balanceOf/allowance sweeps, Approval log
   scans); keyless public nodes throttle bursts unevenly by origin,
   so the page sends them here and this relay forwards them server-
   side (no Origin header) across several public upstreams. It holds
   no keys, signs nothing, stores nothing, and never logs the request
   body. Allowlist: eth_blockNumber, eth_getBalance, eth_getCode,
   eth_call (view calls only — balanceOf/allowance/name/symbol/
   decimals and the Permit2 allowance selector), eth_getLogs (only
   Approval-topic queries for one owner). Anything else: 400. */
const ETHRPC_UPSTREAMS = ['https://ethereum-rpc.publicnode.com', 'https://eth.drpc.org', 'https://1rpc.io/eth', 'https://rpc.mevblocker.io'];
const ETHRPC_METHODS = { eth_blockNumber: 1, eth_getBalance: 1, eth_getCode: 1, eth_call: 1, eth_getLogs: 1 };
const ETHRPC_CALL_SELECTORS = { '0x70a08231': 1, '0xdd62ed3e': 1, '0x06fdde03': 1, '0x95d89b41': 1, '0x313ce567': 1, '0x927da105': 1 };
const ETHRPC_APPROVAL_TOPIC = '0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925';

export async function ethereumRpcHandler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ error: 'bad request' });
  if (JSON.stringify(body).length > 16384) return res.status(413).json({ error: 'request too large' });
  const method = String(body.method || '');
  if (!ETHRPC_METHODS[method]) return res.status(400).json({ error: 'method not allowed' });
  const params = Array.isArray(body.params) ? body.params : [];
  if (method === 'eth_call') {
    const data = String((params[0] && params[0].data) || '').toLowerCase();
    if (!ETHRPC_CALL_SELECTORS[data.slice(0, 10)]) return res.status(400).json({ error: 'call not allowed' });
  }
  if (method === 'eth_getLogs') {
    const f = params[0] || {};
    const topics = Array.isArray(f.topics) ? f.topics : [];
    if (!f.address || topics[0] !== ETHRPC_APPROVAL_TOPIC ||
        typeof topics[1] !== 'string' || !/^0x0{24}[0-9a-f]{40}$/.test(topics[1]))
      return res.status(400).json({ error: 'log query not allowed' });
  }
  const payload = JSON.stringify({ jsonrpc: '2.0', id: body.id == null ? 1 : body.id, method, params });
  let lastErr = null;
  for (const up of ETHRPC_UPSTREAMS) {
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 9000);
      const r = await fetch(up, { method: 'POST', headers: { 'content-type': 'application/json' }, body: payload, signal: ctl.signal });
      clearTimeout(t);
      const text = await r.text();
      let j = null;
      try { j = JSON.parse(text); } catch (e) { /* not JSON — upstream failure */ }
      if (r.ok && j) {
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Content-Type', 'application/json');
        return res.status(200).send(text);
      }
      lastErr = 'HTTP ' + r.status;
    } catch (e) { lastErr = (e && e.message) || 'fetch failed'; }
  }
  return res.status(502).json({ jsonrpc: '2.0', id: body.id == null ? 1 : body.id, error: { code: -32000, message: 'upstream unavailable: ' + (lastErr || 'unknown') } });
}
/* ethereum-rpc:end */

/* garuda-admin:start — Garuda Dash payout worksheet, folded into this
   router for the same 12-function-cap reason as the blocks below.
   Reached via ?garudaadmin=1; vercel.json rewrites /api/garuda-admin
   here. Returns the Garuda Dash leaderboard WITH wallet addresses +
   best-score dates so the Garuda team can pay winners BY HAND from
   their own wallet. Key-gated server-side (Bearer, timing-safe compare
   against the GARUDA_ADMIN_KEY env var). The PUBLIC board
   (garuda-board.js) never returns wallets — this handler is the only
   place they are exposed, and only behind the key.
   v2 additions (payout records + burn wallet): POST with the same key
   records a payout the team made BY HAND ({name, wallet, amount,
   token, txHash, note?}) or sets the burn wallet ({action:
   "setBurnWallet", burnWallet}); GET also returns `payouts` + the
   burn-wallet setting. Payout PUBLIC display data (name/amount/
   token/date/tx) is served key-free via ?garudapublic=1 (see that
   block below) — never any winner wallet. The burn TOTAL itself is
   read live from the chain by the page; only the wallet address is
   stored here (gd:burnwallet).
   v3 additions (wallet-signature admin sign-in): the payout panel
   also opens for the Garuda team admin wallet named by the
   GARUDA_ADMIN_WALLET env var. POST {action:"challenge", address}
   issues a one-time login message (single-use nonce, 5-minute TTL,
   stored as gd:adminchal:<address>) — and only for that one address;
   any other address gets a generic refusal that never reveals the
   expected one. POST {action:"verify", address, nonce, pubKey,
   signature} verifies the ADR-36 (Keplr signArbitrary) signature
   over the STORED message: the challenge is burned on ANY verify
   attempt, the address derived from the pubkey must equal both the
   claimed address and the authorised wallet it signed in as, and on
   success a random session token (stored hashed, gd:adminsess:<sha256>,
   4-hour TTL) becomes the Bearer credential for the existing
   GET/POST actions.
   The GARUDA_ADMIN_KEY check stays as a fallback for when a key is
   set (it currently is not). All crypto is node:crypto built-ins —
   no new dependency joins this shared router.
   v5 additions (two-tier admin — OWNER above the team ADMIN; Tom's
   order Nov 11: handing the admin to the Garuda team must never cost
   him control, and the team needs us for full maintenance):
   - The OWNER wallet comes from the GARUDA_OWNER_WALLET env var ONLY.
     Nothing stored in the database can create, change or remove the
     owner, and the owner is checked FIRST: an owner sign-in always
     works, no matter what the stored admin list says.
   - The team ADMIN list lives server-side in the same store
     (gd:admin:list — a JSON array of terra1 addresses, managed from
     the owner's panel) so Tom can replace / add / remove the team
     admin from the panel with NO Vercel redeploy. The env
     GARUDA_ADMIN_WALLET is the bootstrap + fallback entry: it counts
     as an admin whenever it is set, and whenever the stored record is
     missing, corrupt or not a JSON array at all the effective admin
     set is exactly {GARUDA_ADMIN_WALLET} — i.e. behaviour identical
     to v3/v4. (A stored EMPTY array is different: it is a real
     record — the owner removed the last panel admin — and only the
     env entry remains, which is that same set.) Store READ errors
     are likewise treated as "no stored list" (fail closed toward
     the env wallet), never as a lockout.
   - A sign-in is authorised when the address is the owner OR is in
     the effective admin set. The session record stores {addr, role}
     (older plain-address records still parse as role "admin"). The
     role is re-resolved LIVE on every gated call (gdAdminResolveRole):
     the owner env wallet is always "owner"; any other session wallet
     is "admin" only while it is still in the effective admin set —
     so removing an admin in the panel kills that admin's live
     sessions immediately, and rotating the env wallet keeps its old
     kill-everything meaning for non-owner sessions.
   - Admin-management actions (POST action "adminAccess" with
     op "get" | "add" | "remove", plus the read-only fields the admin
     GET now returns) are OWNER-ONLY, enforced server-side on every
     call: the shared key and team-admin sessions get 403. "add" with
     replace:true swaps the single team admin; without it, it appends
     (max 5 stored admins). The owner address can never enter the
     stored list, and removing the env wallet from the panel is a
     no-op it reports honestly (the env entry only changes in Vercel).
   - Every admin-list change is appended to an audit list in the same
     store (gd:admin:audit, newest first, capped at 50): {at, by,
     action, addr, old, new} — shown only in the owner's panel.
   v6 additions (GAME SETTINGS — Nov 13): the GET also returns
   `gameSettings` (effective map + defaults + ranges), and POST
   actions "setGameSettings" / "resetGameSettings" write the game's
   tuning overrides (gd:gamesettings) — allowed for owner AND team
   admin sessions (unlike admin management above); the game reads
   the merged map key-free via ?garudasettings=1. See the
   garuda-settings block below for the full contract. */
const GD_TXHASH_RE = /^[0-9A-Fa-f]{64}$/;
const GD_ADDR_RE = /^terra1[0-9a-z]{38}$/;
/* ---- v5: two-tier admin (owner + team admins) ----
   gdAdminOwner(): the owner wallet, from the GARUDA_OWNER_WALLET env
   var ONLY — never read from the store, never writable through any
   endpoint. gdAdminStoredList(): the owner-managed team admin list
   (gd:admin:list); null means "no usable stored record" (missing,
   corrupt JSON, not an array, empty after filtering, or the store
   read failed) and the caller falls back to the env wallet alone.
   gdAdminEffectiveAdmins(): the set of team-admin wallets right now —
   stored list when usable, PLUS the env GARUDA_ADMIN_WALLET whenever
   it is set (bootstrap/fallback), MINUS the owner (the owner is a
   tier above the list, never an entry in it). */
const GD_ADMIN_LIST_KEY = 'gd:admin:list';
const GD_ADMIN_AUDIT_KEY = 'gd:admin:audit';
const GD_ADMIN_MAX_ADMINS = 5;
const GD_ADMIN_AUDIT_MAX = 50;
function gdAdminOwner() {
  const o = process.env.GARUDA_OWNER_WALLET || '';
  return GD_ADDR_RE.test(o) ? o : '';
}
async function gdAdminStoredList() {
  try {
    const out = await upstashPipeline([['GET', GD_ADMIN_LIST_KEY]]);
    const raw = (out && out[0] && out[0].result) || null;
    if (!raw) return null;
    let arr = null;
    try { arr = JSON.parse(raw); } catch (e) { return null; }
    if (!Array.isArray(arr)) return null;
    /* A stored array is authoritative even when empty (owner removed
       the last panel admin — distinct from "no record"): filter to
       valid addresses and return as-is, [] included. */
    return [...new Set(arr.map((a) => String(a || '')).filter((a) => GD_ADDR_RE.test(a)))];
  } catch (e) { return null; }
}
async function gdAdminEffectiveAdmins() {
  const owner = gdAdminOwner();
  const stored = await gdAdminStoredList();
  const set = new Set(stored || []);
  const envAdmin = process.env.GARUDA_ADMIN_WALLET || '';
  if (GD_ADDR_RE.test(envAdmin)) set.add(envAdmin);
  if (owner) set.delete(owner);
  return set;
}
/* Is this address allowed to sign in at all (either tier)? */
async function gdAdminAuthorized(address) {
  if (!GD_ADDR_RE.test(address)) return null;
  if (address === gdAdminOwner()) return 'owner';
  const admins = await gdAdminEffectiveAdmins();
  return admins.has(address) ? 'admin' : null;
}
/* Append one entry to the owner-visible audit list (newest first).
   Best-effort: a failed audit write never blocks the change itself,
   which has already been stored — but it is logged server-side. */
async function gdAdminAudit(entry) {
  try {
    const out = await upstashPipeline([['GET', GD_ADMIN_AUDIT_KEY]]);
    let arr = [];
    try { arr = JSON.parse((out && out[0] && out[0].result) || '[]'); } catch (e) { arr = []; }
    if (!Array.isArray(arr)) arr = [];
    arr.unshift(entry);
    await upstashPipeline([['SET', GD_ADMIN_AUDIT_KEY, JSON.stringify(arr.slice(0, GD_ADMIN_AUDIT_MAX))]]);
  } catch (e) { console.error('garuda admin audit write failed', e && e.message); }
}
async function gdAdminAuditRead() {
  try {
    const out = await upstashPipeline([['GET', GD_ADMIN_AUDIT_KEY]]);
    const arr = JSON.parse((out && out[0] && out[0].result) || '[]');
    return Array.isArray(arr) ? arr.slice(0, GD_ADMIN_AUDIT_MAX) : [];
  } catch (e) { return []; }
}
/* ---- v3: wallet-signature admin sign-in helpers (ADR-36) ----
   Keplr's signArbitrary signs an amino sign doc whose single message
   is sign/MsgSignData {signer, data: base64(message)}. The signature
   is secp256k1 over sha256 of the amino-serialised doc (keys sorted,
   <>& escaped — the @cosmjs/amino serializeSignDoc rules). Everything
   below is node:crypto built-ins plus a small bech32 encoder, so this
   shared router gains no new dependency. */
const GD_ADMIN_CHAL_TTL_SEC = 300;          /* login challenge: 5 minutes */
const GD_ADMIN_SESS_TTL_SEC = 4 * 3600;     /* admin session: 4 hours */
const GD_BECH32_CHARS = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
function gdBech32Polymod(vals) {
  const GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
  let chk = 1;
  for (const v of vals) {
    const top = chk >>> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ v;
    for (let i = 0; i < 5; i++) if ((top >>> i) & 1) chk ^= GEN[i];
  }
  return chk;
}
function gdConvertBits(data, from, to, pad) {
  let acc = 0, bits = 0;
  const out = [];
  const maxv = (1 << to) - 1;
  for (const v of data) {
    acc = (acc << from) | v;
    bits += from;
    while (bits >= to) { bits -= to; out.push((acc >>> bits) & maxv); }
  }
  if (pad) { if (bits) out.push((acc << (to - bits)) & maxv); }
  else if (bits >= from || ((acc << (to - bits)) & maxv)) return null;
  return out;
}
function gdBech32Encode(hrp, dataBytes) {
  const data = gdConvertBits([...dataBytes], 8, 5, true);
  const vals = [];
  for (const c of hrp) vals.push(c.charCodeAt(0) >>> 5);
  vals.push(0);
  for (const c of hrp) vals.push(c.charCodeAt(0) & 31);
  const pm = gdBech32Polymod([...vals, ...data, 0, 0, 0, 0, 0, 0]) ^ 1;
  let out = hrp + '1';
  for (const d of data) out += GD_BECH32_CHARS[d];
  for (let i = 0; i < 6; i++) out += GD_BECH32_CHARS[(pm >>> (5 * (5 - i))) & 31];
  return out;
}
/* Terra Classic address for a 33-byte compressed secp256k1 pubkey:
   bech32(ripemd160(sha256(pubkey))) with the "terra" hrp. */
function gdAddressFromPubKey(pub) {
  const sha = crypto.createHash('sha256').update(pub).digest();
  const ripe = crypto.createHash('ripemd160').update(sha).digest();
  return gdBech32Encode('terra', ripe);
}
/* Decompress a secp256k1 point (for the JWK Node's verifier needs):
   y = (x^3+7)^((p+1)/4) mod p, choosing the root matching the
   compressed key's parity byte. BigInt only — constant shape, no
   secret input (the pubkey is public). */
function gdDecompressPubKey(pub) {
  const p = (1n << 256n) - (1n << 32n) - 977n;
  const x = BigInt('0x' + pub.subarray(1, 33).toString('hex'));
  if (x >= p) return null;
  let y = (x * x * x + 7n) % p;
  let e = (p + 1n) / 4n, base = y, acc = 1n;
  while (e > 0n) { if (e & 1n) acc = (acc * base) % p; base = (base * base) % p; e >>= 1n; }
  y = acc;
  if ((y * y) % p !== (x * x * x + 7n) % p) return null;   /* not on curve */
  const wantOdd = (pub[0] & 1) === 1;
  if (((y & 1n) === 1n) !== wantOdd) y = p - y;
  const xb = Buffer.alloc(32); const yb = Buffer.alloc(32);
  let t = x; for (let i = 31; i >= 0; i--) { xb[i] = Number(t & 255n); t >>= 8n; }
  t = y; for (let i = 31; i >= 0; i--) { yb[i] = Number(t & 255n); t >>= 8n; }
  return { x: xb, y: yb };
}
function gdSortJson(v) {
  if (Array.isArray(v)) return v.map(gdSortJson);
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v).sort()) o[k] = gdSortJson(v[k]);
    return o;
  }
  return v;
}
/* The exact bytes Keplr signs for signArbitrary (ADR-36 amino doc). */
function gdAdr36SignBytes(message, signer) {
  const doc = {
    account_number: '0',
    chain_id: '',
    fee: { amount: [], gas: '0' },
    memo: '',
    msgs: [{ type: 'sign/MsgSignData', value: { data: Buffer.from(message, 'utf8').toString('base64'), signer } }],
    sequence: '0',
  };
  const json = JSON.stringify(gdSortJson(doc))
    .replace(/&/g, '\\u0026').replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
  return Buffer.from(json, 'utf8');
}
function gdVerifyAdr36(message, signer, pub, sig) {
  try {
    if (!Buffer.isBuffer(pub) || pub.length !== 33 || (pub[0] !== 2 && pub[0] !== 3)) return false;
    if (!Buffer.isBuffer(sig) || sig.length !== 64) return false;
    const pt = gdDecompressPubKey(pub);
    if (!pt) return false;
    const key = crypto.createPublicKey({
      format: 'jwk',
      key: { kty: 'EC', crv: 'secp256k1', x: pt.x.toString('base64url'), y: pt.y.toString('base64url') },
    });
    return crypto.verify('sha256', gdAdr36SignBytes(message, signer), { key, dsaEncoding: 'ieee-p1363' }, sig);
  } catch (e) { return false; }
}
/* Challenge step: only an authorised wallet (the owner, or a wallet
   in the effective team-admin set) may even request a login message.
   Every other address — malformed, well-formed, or the store being
   unconfigured for sign-in — gets the same generic refusal, so the
   endpoint never reveals which addresses are expected. */
async function gdAdminChallenge(req, res, body) {
  const address = String(body.address || '');
  if (!(await gdAdminAuthorized(address))) {
    return res.status(403).json({ ok: false, error: 'not authorized' });
  }
  const nonce = crypto.randomBytes(16).toString('hex');   /* 128-bit */
  const issued = new Date().toISOString();
  const message = [
    'Garuda Dash — admin sign-in',
    '',
    'Sign this message to open the Garuda Dash payout admin panel.',
    'This is a login signature only — not a transaction. It cannot',
    'move funds, costs no fee, and this login request expires in',
    '5 minutes.',
    '',
    'Wallet: ' + address,
    'Nonce: ' + nonce,
    'Issued: ' + issued,
  ].join('\n');
  const rec = JSON.stringify({ nonce, message, exp: Date.now() + GD_ADMIN_CHAL_TTL_SEC * 1000 });
  try {
    await upstashPipeline([['SET', 'gd:adminchal:' + address, rec, 'EX', String(GD_ADMIN_CHAL_TTL_SEC)]]);
  } catch (e) {
    console.error('garuda admin challenge save failed', e && e.message);
    return res.status(502).json({ error: 'store unavailable' });
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ ok: true, message, nonce, expiresIn: GD_ADMIN_CHAL_TTL_SEC });
}
/* Verify step: the stored challenge is burned on ANY attempt (GETDEL
   first, judge after), so a nonce can never be replayed — not even
   after a failed try. The signature must be a valid ADR-36 signature
   over the STORED message, and the address derived from the supplied
   pubkey must equal the claimed address, which must be authorised
   (owner or effective team admin) at verify time. On success the
   session record stores {addr, role} so the panel knows its tier. */
async function gdAdminVerify(req, res, body) {
  const fail = () => res.status(401).json({ ok: false, error: 'sign-in failed' });
  const address = String(body.address || '');
  const role = await gdAdminAuthorized(address);
  if (!role) return fail();
  let stored = null;
  try {
    const out = await upstashPipeline([['GETDEL', 'gd:adminchal:' + address]]);
    stored = (out && out[0] && out[0].result) || null;
  } catch (e) {
    console.error('garuda admin challenge read failed', e && e.message);
    return res.status(502).json({ error: 'store unavailable' });
  }
  if (!stored) return fail();
  let chal = null;
  try { chal = JSON.parse(stored); } catch (e) { /* corrupt record */ }
  if (!chal || !chal.nonce || !chal.message || !(chal.exp > Date.now())) return fail();
  if (String(body.nonce || '') !== chal.nonce) return fail();
  /* Accept the signature either flat ({pubKey, signature} base64
     strings) or as the StdSignature object Keplr returns
     ({pub_key:{value}, signature}). */
  let pubB64 = String(body.pubKey || '');
  let sigB64 = String(body.signature || '');
  if (body.signature && typeof body.signature === 'object') {
    sigB64 = String(body.signature.signature || '');
    if (body.signature.pub_key) pubB64 = String(body.signature.pub_key.value || '');
  }
  let pub, sig;
  try {
    pub = Buffer.from(pubB64, 'base64');
    sig = Buffer.from(sigB64, 'base64');
  } catch (e) { return fail(); }
  if (gdAddressFromPubKey(pub) !== address) return fail();
  if (!gdVerifyAdr36(chal.message, address, pub, sig)) return fail();
  const token = crypto.randomBytes(32).toString('base64url');
  const tokenKey = 'gd:adminsess:' + crypto.createHash('sha256').update(token).digest('hex');
  try {
    await upstashPipeline([['SET', tokenKey, JSON.stringify({ addr: address, role }), 'EX', String(GD_ADMIN_SESS_TTL_SEC)]]);
  } catch (e) {
    console.error('garuda admin session save failed', e && e.message);
    return res.status(502).json({ error: 'store unavailable' });
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ ok: true, token, role, expiresIn: GD_ADMIN_SESS_TTL_SEC });
}
/* A Bearer credential that is not the shared key may be a wallet
   sign-in session token. The stored record is {addr, role} (v5);
   older records are the bare address string and parse as role
   "admin". The role is RE-RESOLVED LIVE on every call:
   - the env GARUDA_OWNER_WALLET is always "owner" — the stored list
     can never remove, demote or override the owner;
   - any other wallet is "admin" only while it is still in the
     effective admin set (stored list ∪ env GARUDA_ADMIN_WALLET), so
     removing an admin in the panel — or rotating the env wallet —
     kills that admin's live sessions immediately, exactly as
     rotating the env var killed every session before v5.
   Returns 'owner' | 'admin' | null. */
async function gdAdminResolveSession(token) {
  try {
    if (!token) return null;
    const key = 'gd:adminsess:' + crypto.createHash('sha256').update(token).digest('hex');
    const out = await upstashPipeline([['GET', key]]);
    const raw = (out && out[0] && out[0].result) || null;
    if (!raw) return null;
    let addr = raw;
    try {
      const rec = JSON.parse(raw);
      if (rec && typeof rec === 'object' && typeof rec.addr === 'string') addr = rec.addr;
    } catch (e) { /* pre-v5 bare-address record */ }
    if (!GD_ADDR_RE.test(addr)) return null;
    if (addr === gdAdminOwner()) return { addr, role: 'owner' };
    const admins = await gdAdminEffectiveAdmins();
    return admins.has(addr) ? { addr, role: 'admin' } : null;
  } catch (e) { return null; }
}
async function gdAdminResolveRole(token) {
  const sess = await gdAdminResolveSession(token);
  return sess ? sess.role : null;
}
async function gdAdminSessionOk(token) {
  return !!(await gdAdminResolveRole(token));
}
async function garudaAdminHandler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  const storeOk = !!(process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN);
  /* Parse the POST body up front: the wallet sign-in actions are
     handled BEFORE the gate (they are how an admin authenticates);
     every other action stays behind it, unchanged. */
  let body = null;
  if (req.method === 'POST') {
    body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { body = {}; }
    }
    body = body || {};
  }
  if (body && (body.action === 'challenge' || body.action === 'verify')) {
    if (!storeOk) return res.status(503).json({ error: 'store not configured' });
    return body.action === 'challenge'
      ? gdAdminChallenge(req, res, body)
      : gdAdminVerify(req, res, body);
  }
  const want = process.env.GARUDA_ADMIN_KEY || '';
  const auth = (req.headers && req.headers.authorization) || '';
  const got = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  let keyOk = false;
  if (want && got) {
    const a = Buffer.from(got);
    const b = Buffer.from(want);
    keyOk = a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  /* Wallet sign-in session token: tried only when the shared key did
     not match, so the key fallback behaves exactly as before. The
     caller's role is resolved LIVE (v5): 'owner' | 'admin' | null.
     Key callers keep role null — the key is a break-glass credential
     for the ordinary panel actions, never for admin management. */
  let sessRole = null;
  let sessAddr = '';
  if (!keyOk && got && storeOk) {
    const sess = await gdAdminResolveSession(got);
    sessRole = sess && sess.role;
    sessAddr = (sess && sess.addr) || '';
    keyOk = !!sessRole;
  }
  if (!keyOk) return res.status(401).json({ ok: false, error: 'unauthorized' });
  if (!storeOk) {
    return res.status(503).json({ error: 'leaderboard not configured' });
  }
  if (req.method === 'POST') {
    /* v5: admin-access management — OWNER session only, enforced here
       on every call (the page merely hides the section from admins).
       A team-admin session, or the shared key, gets a plain 403. */
    if (body.action === 'adminAccess') {
      if (sessRole !== 'owner') {
        return res.status(403).json({ ok: false, error: 'owner only' });
      }
      try {
        return await gdAdminAccessAction(req, res, body);
      } catch (e) {
        console.error('garuda admin access failed', e && e.message);
        return res.status(502).json({ error: 'store unavailable' });
      }
    }
    /* Game Settings writes (see the garuda-settings block): owner
       AND team-admin sessions may tune the game — the same gate as
       the timer actions below. Only admin-LIST management (above)
       is owner-only. */
    if (body.action === 'setGameSettings' || body.action === 'resetGameSettings') {
      try {
        return await gdSettingsAction(req, res, body, sessAddr || 'key');
      } catch (e) {
        console.error('garuda settings action failed', e && e.message);
        return res.status(502).json({ error: 'store unavailable' });
      }
    }
    /* v4: Timer Payouts + leaderboard restart actions — same gate as
       every other admin action (wallet sign-in session or key). */
    if (body.action === 'setPayTimer' || body.action === 'stopPayTimer' ||
        body.action === 'cancelPayRun' || body.action === 'recordRunPayout' ||
        body.action === 'restartLeaderboard') {
      try {
        return await gdAdminTimerAction(req, res, body, sessAddr);
      } catch (e) {
        console.error('garuda timer action failed', e && e.message);
        return res.status(502).json({ error: 'store unavailable' });
      }
    }
    /* Burn-wallet setting: the wallet whose GDEX balance the game page
       reads live from the chain and shows as the burned total. Only
       the address is stored — never a typed-in total. */
    if (body.action === 'setBurnWallet') {
      const bw = String(body.burnWallet || '');
      if (bw && !GD_ADDR_RE.test(bw)) {
        return res.status(400).json({ ok: false, error: 'bad burn wallet address' });
      }
      try {
        await upstashPipeline([['SET', 'gd:burnwallet', bw]]);
        return res.status(200).json({ ok: true, burnWallet: bw || null });
      } catch (e) {
        console.error('garuda burn wallet save failed', e && e.message);
        return res.status(502).json({ error: 'store unavailable' });
      }
    }
    /* Payout record: one hand-made payout, keyed by its tx hash so the
       same payout can never be recorded twice. */
    const name = String(body.name || '').trim().replace(/[<>/\\]/g, '').slice(0, 40);
    const wallet = String(body.wallet || '');
    const amount = String(body.amount || '').trim().slice(0, 24);
    const token = String(body.token || '').trim().replace(/[<>/\\]/g, '').slice(0, 12);
    const txHash = String(body.txHash || '').trim().toUpperCase();
    const note = String(body.note || '').trim().replace(/[<>/\\]/g, '').slice(0, 120);
    if (name.length < 1) return res.status(400).json({ ok: false, error: 'bad name' });
    if (!GD_ADDR_RE.test(wallet)) return res.status(400).json({ ok: false, error: 'bad wallet' });
    if (!/^[0-9]+(\.[0-9]+)?$/.test(amount)) return res.status(400).json({ ok: false, error: 'bad amount' });
    if (token.length < 1) return res.status(400).json({ ok: false, error: 'bad token' });
    if (!GD_TXHASH_RE.test(txHash)) return res.status(400).json({ ok: false, error: 'bad tx hash' });
    const rec = JSON.stringify({
      name, wallet, amount, token, txHash,
      note: note || null,
      date: new Date().toISOString().slice(0, 10),
    });
    try {
      const out = await upstashPipeline([['HSETNX', 'gd:payouts', txHash, rec]]);
      if (!out[0] || out[0].result !== 1) {
        return res.status(409).json({ ok: false, error: 'payout already recorded' });
      }
      return res.status(200).json({ ok: true, txHash });
    } catch (e) {
      console.error('garuda payout save failed', e && e.message);
      return res.status(502).json({ error: 'store unavailable' });
    }
  }
  const wk = `gd:week:${weekKey()}`;
  try {
    const out = await upstashPipeline([
      ['ZREVRANGE', 'gd:all', 0, 49, 'WITHSCORES'],
      ['ZREVRANGE', wk, 0, 49, 'WITHSCORES'],
    ]);
    const all = pairs(out[0] && out[0].result);
    const week = pairs(out[1] && out[1].result);
    const ids = [...new Set([...all, ...week].map((p) => p.id))];
    let names = {}, wallets = {}, dates = {};
    if (ids.length) {
      const mOut = await upstashPipeline([
        ['HMGET', 'gd:names', ...ids],
        ['HMGET', 'gd:wallets', ...ids],
        ['HMGET', 'gd:dates', ...ids],
      ]);
      const pick = (r) => {
        const vals = (r && r.result) || [];
        const o = {};
        ids.forEach((id, i) => { o[id] = vals[i] || null; });
        return o;
      };
      names = pick(mOut[0]);
      wallets = pick(mOut[1]);
      dates = pick(mOut[2]);
    }
    /* Admin rows are NOT name-deduped (unlike the public board): every
       stored identity is a potential payee row. wallet is null for
       players who never played on a connected wallet — the panel marks
       those "no wallet — can't pay". */
    const shape = (rows) => rows.slice(0, 50).map((p) => ({
      name: names[p.id] || 'Player',
      wallet: wallets[p.id] || null,
      score: p.score,
      date: dates[p.id] || null,
    }));
    /* v2: payout records (full rows incl. winner wallet — admin only)
       + the burn-wallet setting, for the admin panel's payout/burn
       sections. */
    const pOut = await upstashPipeline([
      ['HGETALL', 'gd:payouts'],
      ['GET', 'gd:burnwallet'],
    ]);
    const pFlat = (pOut[0] && pOut[0].result) || [];
    const payouts = [];
    for (let i = 0; i + 1 < pFlat.length; i += 2) {
      try {
        const rec = JSON.parse(pFlat[i + 1]);
        if (rec && rec.txHash) payouts.push(rec);
      } catch (e) { /* skip corrupt record */ }
    }
    payouts.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    const burnWallet = (pOut[1] && pOut[1].result) || null;
    /* v4: the timer setting + any waiting payout run ride along so
       the panel can draw the Timer Payouts box in the same load. */
    const tState = await gdTimerState();
    /* Game Settings ride along too, for every gated caller (the
       panel's GAME SETTINGS section renders from this). */
    const gsState = await gdSettingsEffective();
    /* v5: who is asking + (owner only) the admin-access state. Admin
       sessions and the key get role only — the admin list and audit
       trail are never served to a non-owner. */
    const ownerWallet = gdAdminOwner();
    let adminAccess = null;
    if (sessRole === 'owner') {
      const storedList = await gdAdminStoredList();
      adminAccess = {
        envAdmin: (process.env.GARUDA_ADMIN_WALLET || '') || null,
        storedList,
        audit: await gdAdminAuditRead(),
      };
    }
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({
      all: shape(all), week: shape(week), payouts, burnWallet,
      payTimer: tState.payTimer, payRun: tState.payRun,
      gameSettings: gdSettingsPayload(gsState.effective),
      role: sessRole || (keyOk ? 'key' : null),
      ownerWallet: ownerWallet || null,
      adminAccess,
    });
  } catch (e) {
    console.error('garuda admin failed', e && e.message);
    return res.status(502).json({ error: 'leaderboard unavailable' });
  }
}
/* v5: owner-only admin-access management. Dispatched from
   garudaAdminHandler AFTER the gate, with sessRole === 'owner'
   already enforced there; `by` for the audit trail is the owner
   wallet itself. op "get" re-reads the state (the panel uses it to
   refresh after a change); "add" appends one admin — or, with
   replace:true, makes the stored list exactly that one wallet (the
   panel's REPLACE THE TEAM ADMIN); "remove" takes one wallet out of
   the stored list. Removing can never touch the owner (rejected) and
   removing the env wallet reports the truth (env entries change only
   in Vercel) instead of pretending. Every real change is stored and
   audited with before/after lists. */
async function gdAdminAccessAction(req, res, body) {
  const by = gdAdminOwner();
  const envAdmin = process.env.GARUDA_ADMIN_WALLET || '';
  const state = async () => {
    const storedList = await gdAdminStoredList();
    return {
      ok: true,
      ownerWallet: by,
      envAdmin: envAdmin || null,
      storedList,
      admins: [...(await gdAdminEffectiveAdmins())],
      audit: await gdAdminAuditRead(),
    };
  };
  const op = String(body.op || 'get');
  if (op === 'get') return res.status(200).json(await state());
  const addr = String(body.address || '');
  if (op !== 'add' && op !== 'remove') {
    return res.status(400).json({ ok: false, error: 'unknown op' });
  }
  if (!GD_ADDR_RE.test(addr)) {
    return res.status(400).json({ ok: false, error: 'bad wallet address' });
  }
  if (addr === by) {
    return res.status(400).json({ ok: false, error: 'the owner wallet cannot be added to or removed from the admin list' });
  }
  const stored = (await gdAdminStoredList()) || [];
  const now = new Date().toISOString();
  if (op === 'add') {
    const replace = body.replace === true;
    if (!replace && stored.includes(addr)) {
      return res.status(409).json({ ok: false, error: 'that wallet is already a team admin' });
    }
    const next = replace ? [addr] : [...stored, addr];
    if (next.length > GD_ADMIN_MAX_ADMINS) {
      return res.status(400).json({ ok: false, error: 'too many team admins (max ' + GD_ADMIN_MAX_ADMINS + ')' });
    }
    await upstashPipeline([['SET', GD_ADMIN_LIST_KEY, JSON.stringify(next)]]);
    await gdAdminAudit({ at: now, by, action: replace ? 'replace-admin' : 'add-admin', addr, old: stored, new: next });
    return res.status(200).json(await state());
  }
  /* op === 'remove' */
  if (!stored.includes(addr)) {
    if (addr === envAdmin) {
      return res.status(400).json({ ok: false, error: 'that wallet comes from the server settings (GARUDA_ADMIN_WALLET) — it can only be changed there, not from this panel' });
    }
    return res.status(404).json({ ok: false, error: 'that wallet is not in the stored admin list' });
  }
  const next = stored.filter((a) => a !== addr);
  await upstashPipeline([['SET', GD_ADMIN_LIST_KEY, JSON.stringify(next)]]);
  await gdAdminAudit({ at: now, by, action: 'remove-admin', addr, old: stored, new: next });
  return res.status(200).json(await state());
}
/* garuda-admin:end */

/* garuda-settings:start — Garuda Dash GAME SETTINGS (Nov 13, Tom's
   order: the Garuda admin must be able to adjust the whole game with
   easy one-step click directions). The owner or a team admin tunes
   the game's difficulty / economy numbers from the panel's GAME
   SETTINGS section; the values live server-side in the same store
   (gd:gamesettings — a JSON map of OVERRIDES only; an absent key
   means "the game's built-in default"). The public game reads the
   merged effective map at load via ?garudasettings=1 and applies it
   over its identical built-in defaults; if the fetch fails, the
   defaults stand, so the game can never break because settings are
   unreachable. Settings apply on game LOAD only — a run already in
   progress never changes mid-game.
   Writes ride the garuda-admin gate (owner session, team-admin
   session, or the break-glass key — the same callers the Timer
   Payouts actions accept). Admin-LIST management stays owner-only
   and is untouched by this block. Every change is audited through
   gdAdminAudit (the gd:admin:audit list, shown in the owner's
   panel) with the full old -> new effective maps.
   The defaults below are the game's shipped tuning (Nov 12 build):
   foe hits = min(8, ceil(level/5)), brutes +1; boss HP from
   gdMakeBoss (table + cycle bonus); boss throws follow the level
   formula unless a per-minute rate is set; shurikens start 5,
   +1 per finished level, +1 per pickup, carry cap 12; lives start
   3, cap 5; post-hit invulnerability 1.6s; enemy speed 100%. */
const GD_SET_KEY = 'gd:gamesettings';
const GD_SET_DEFS = [
  { key: 'shuStart',         def: 5,   min: 0,   max: 20,  step: 1 },
  { key: 'shuPerLevel',      def: 1,   min: 0,   max: 5,   step: 1 },
  { key: 'shuPickup',        def: 1,   min: 1,   max: 5,   step: 1 },
  { key: 'shuMax',           def: 12,  min: 1,   max: 30,  step: 1 },
  { key: 'livesStart',       def: 3,   min: 1,   max: 9,   step: 1 },
  { key: 'livesMax',         def: 5,   min: 1,   max: 9,   step: 1 },
  { key: 'foeHitsCap',       def: 8,   min: 1,   max: 12,  step: 1 },
  { key: 'foeHitsStep',      def: 5,   min: 1,   max: 10,  step: 1 },
  { key: 'bruteBonus',       def: 1,   min: 0,   max: 5,   step: 1 },
  { key: 'bossHpBonus',      def: 0,   min: -6,  max: 20,  step: 1 },
  { key: 'bossThrowsPerMin', def: 0,   min: 0,   max: 60,  step: 1 },
  { key: 'foeSpeedPct',      def: 100, min: 50,  max: 200, step: 5 },
  { key: 'hurtGraceSec',     def: 1.6, min: 0.5, max: 3,   step: 0.1 },
];
function gdSetDefaults() {
  const o = {};
  for (const d of GD_SET_DEFS) o[d.key] = d.def;
  return o;
}
function gdSetRound(d, v) {
  const r = Math.round(v / d.step) * d.step;
  return Math.round(r * 1000) / 1000;
}
/* Validate a settings map. On WRITE (strict) any unknown key,
   non-number or out-of-range value rejects the whole write (null);
   on READ of the stored map the same problems are ignored per key,
   so a corrupt or future record can never poison the game. */
function gdSetValidate(input, strict) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const clean = {};
  for (const k of Object.keys(input)) {
    const d = GD_SET_DEFS.find((x) => x.key === k);
    if (!d) { if (strict) return null; continue; }
    const v = Number(input[k]);
    if (!Number.isFinite(v)) { if (strict) return null; continue; }
    const r = gdSetRound(d, v);
    if (r < d.min || r > d.max) { if (strict) return null; continue; }
    clean[k] = r;
  }
  return clean;
}
async function gdSettingsStored() {
  try {
    const out = await upstashPipeline([['GET', GD_SET_KEY]]);
    const raw = (out && out[0] && out[0].result) || null;
    if (!raw) return {};
    let parsed = null;
    try { parsed = JSON.parse(raw); } catch (e) { return {}; }
    return gdSetValidate(parsed, false) || {};
  } catch (e) { return {}; }
}
async function gdSettingsEffective() {
  const stored = await gdSettingsStored();
  return { stored, effective: { ...gdSetDefaults(), ...stored } };
}
function gdSettingsPayload(effective) {
  return {
    settings: effective,
    defaults: gdSetDefaults(),
    defs: GD_SET_DEFS.map((d) => ({ key: d.key, min: d.min, max: d.max, step: d.step })),
  };
}
/* Public read for the game page: the merged effective settings and
   nothing else (no admin data rides this route). Store unconfigured
   or unreadable -> the built-in defaults, so the answer is always a
   complete, valid map. */
async function garudaSettingsHandler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'method not allowed' });
  let effective = gdSetDefaults();
  if (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN) {
    try { effective = (await gdSettingsEffective()).effective; } catch (e) { /* defaults stand */ }
  }
  res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
  return res.status(200).json({ ok: true, settings: effective });
}
/* Admin writes, dispatched from garudaAdminHandler AFTER its gate;
   `by` is the caller's sign-in wallet, or 'key' for the break-glass
   key. Reset deletes the overrides record entirely, returning the
   game to its exact shipped tuning. Both actions answer with the
   panel payload so the section re-renders from server truth. */
async function gdSettingsAction(req, res, body, by) {
  const now = new Date().toISOString();
  const defaults = gdSetDefaults();
  if (body.action === 'resetGameSettings') {
    const prev = (await gdSettingsEffective()).effective;
    await upstashPipeline([['DEL', GD_SET_KEY]]);
    await gdAdminAudit({ at: now, by, action: 'game-settings-reset', addr: by, old: prev, new: defaults });
    return res.status(200).json({ ok: true, gameSettings: gdSettingsPayload(defaults) });
  }
  /* action === 'setGameSettings' */
  const clean = gdSetValidate(body.settings, true);
  if (!clean || !Object.keys(clean).length) {
    return res.status(400).json({ ok: false, error: 'bad settings' });
  }
  const { stored, effective: prev } = await gdSettingsEffective();
  const merged = { ...stored, ...clean };
  const overrides = {};
  for (const k of Object.keys(merged)) if (merged[k] !== defaults[k]) overrides[k] = merged[k];
  if (Object.keys(overrides).length) {
    await upstashPipeline([['SET', GD_SET_KEY, JSON.stringify(overrides)]]);
  } else {
    await upstashPipeline([['DEL', GD_SET_KEY]]);
  }
  const next = { ...defaults, ...overrides };
  await gdAdminAudit({ at: now, by, action: 'game-settings', addr: by, old: prev, new: next });
  return res.status(200).json({ ok: true, gameSettings: gdSettingsPayload(next) });
}
/* garuda-settings:end */

/* frog-admin:start — LUNC Frog Hop ADMIN + GAME SETTINGS (Nov 17,
   Tom's order: set the frog game up like Garuda Dash, with an admin
   panel for adjustments). A direct mirror of the garuda-admin /
   garuda-settings pattern above, with frog-owned keys and env:
   - Reached via ?frogadmin=1 (panel data + writes) and
     ?frogsettings=1 (public read of the merged effective settings —
     the game fetches it at load; defaults stand if it fails).
   - Wallet-signature sign-in ONLY (ADR-36 / Keplr signArbitrary):
     POST {action:"challenge", address} issues a one-time login
     message (single-use nonce, 5-minute TTL, frog:adminchal:<addr>)
     and only to an authorised wallet; POST {action:"verify", ...}
     deletes the challenge only after a SUCCESSFUL verify (a failed
     attempt keeps it, inside the same 5-minute TTL), verifies the
     signature with the gd* ADR-36 helpers the Garuda sign-in uses
     PLUS the Keplr-mobile chain-id variant (see frogAdminVerifyAdr36
     below). The address derived from the pubkey must equal the
     claimed address, and on
     success issues a random session token (stored hashed,
     frog:adminsess:<sha256>, 4-hour TTL). Nothing here holds a key
     or signs a transaction — it is a login signature only.
   - TWO TIERS, exactly like Garuda v5: the OWNER wallet comes from
     the FROG_OWNER_WALLET env var ONLY (falling back to
     GARUDA_OWNER_WALLET so one Vercel setting can cover Tom's games;
     nothing stored can create, change or remove the owner, and the
     owner is checked FIRST). The team ADMIN list lives server-side
     (frog:admin:list, JSON array, max 5) and is managed from the
     owner's panel; roles are re-resolved LIVE on every gated call,
     so removing an admin kills their live sessions immediately.
     Admin-list changes are audited (frog:admin:audit, newest first,
     capped at 50) and shown only to the owner.
   - GAME SETTINGS: overrides only at frog:gamesettings; writes are
     owner OR team-admin (admin-LIST management stays owner-only).
     The panel payload also carries a board summary read from the
     luncfrog sorted sets (players on the board + top 10) — real
     router data only, nothing invented. */
const FROG_SET_KEY = 'frog:gamesettings';
const FROG_ADMIN_LIST_KEY = 'frog:admin:list';
const FROG_ADMIN_AUDIT_KEY = 'frog:admin:audit';
const FROG_ADMIN_MAX_ADMINS = 5;
const FROG_ADMIN_AUDIT_MAX = 50;
const FROG_ADMIN_CHAL_TTL_SEC = 300;
const FROG_ADMIN_SESS_TTL_SEC = 4 * 3600;
const FROG_SET_DEFS = [
  { key: 'trafficSpeedPct',   def: 100, min: 50, max: 200, step: 5 },
  { key: 'trafficDensityPct', def: 100, min: 60, max: 160, step: 5 },
  { key: 'riverSpeedPct',     def: 100, min: 50, max: 200, step: 5 },
  { key: 'livesStart',        def: 3,   min: 1,  max: 9,   step: 1 },
  { key: 'timerSec',          def: 60,  min: 30, max: 90,  step: 5 },
  { key: 'padScore',          def: 50,  min: 0,  max: 500, step: 10 },
  { key: 'nearMissScore',     def: 15,  min: 0,  max: 100, step: 5 },
  { key: 'progressScore',     def: 10,  min: 0,  max: 50,  step: 5 },
  { key: 'paceRampPct',       def: 100, min: 50, max: 200, step: 5 },
];
function frogSetDefaults() {
  const o = {};
  for (const d of FROG_SET_DEFS) o[d.key] = d.def;
  return o;
}
function frogSetRound(d, v) {
  const r = Math.round(v / d.step) * d.step;
  return Math.round(r * 1000) / 1000;
}
function frogSetValidate(input, strict) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const clean = {};
  for (const k of Object.keys(input)) {
    const d = FROG_SET_DEFS.find((x) => x.key === k);
    if (!d) { if (strict) return null; continue; }
    const v = Number(input[k]);
    if (!Number.isFinite(v)) { if (strict) return null; continue; }
    const r = frogSetRound(d, v);
    if (r < d.min || r > d.max) { if (strict) return null; continue; }
    clean[k] = r;
  }
  return clean;
}
async function frogSettingsStored() {
  try {
    const out = await upstashPipeline([['GET', FROG_SET_KEY]]);
    const raw = (out && out[0] && out[0].result) || null;
    if (!raw) return {};
    let parsed = null;
    try { parsed = JSON.parse(raw); } catch (e) { return {}; }
    return frogSetValidate(parsed, false) || {};
  } catch (e) { return {}; }
}
async function frogSettingsEffective() {
  const stored = await frogSettingsStored();
  return { stored, effective: { ...frogSetDefaults(), ...stored } };
}
function frogSettingsPayload(effective) {
  return {
    settings: effective,
    defaults: frogSetDefaults(),
    defs: FROG_SET_DEFS.map((d) => ({ key: d.key, min: d.min, max: d.max, step: d.step })),
  };
}
async function frogSettingsHandler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'method not allowed' });
  let effective = frogSetDefaults();
  if (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN) {
    try { effective = (await frogSettingsEffective()).effective; } catch (e) { /* defaults stand */ }
  }
  res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
  return res.status(200).json({ ok: true, settings: effective });
}
/* ---- two-tier access ---- */
function frogAdminOwner() {
  const o = process.env.FROG_OWNER_WALLET || '';
  if (GD_ADDR_RE.test(o)) return o;
  const g = process.env.GARUDA_OWNER_WALLET || '';
  return GD_ADDR_RE.test(g) ? g : '';
}
async function frogAdminStoredList() {
  try {
    const out = await upstashPipeline([['GET', FROG_ADMIN_LIST_KEY]]);
    const raw = (out && out[0] && out[0].result) || null;
    if (!raw) return null;
    let arr = null;
    try { arr = JSON.parse(raw); } catch (e) { return null; }
    if (!Array.isArray(arr)) return null;
    return [...new Set(arr.map((a) => String(a || '')).filter((a) => GD_ADDR_RE.test(a)))];
  } catch (e) { return null; }
}
async function frogAdminEffectiveAdmins() {
  const owner = frogAdminOwner();
  const stored = await frogAdminStoredList();
  const set = new Set(stored || []);
  if (owner) set.delete(owner);
  return set;
}
async function frogAdminAuthorized(address) {
  if (!GD_ADDR_RE.test(address)) return null;
  if (address === frogAdminOwner()) return 'owner';
  const admins = await frogAdminEffectiveAdmins();
  return admins.has(address) ? 'admin' : null;
}
async function frogAdminAudit(entry) {
  try {
    const out = await upstashPipeline([['GET', FROG_ADMIN_AUDIT_KEY]]);
    let arr = [];
    try { arr = JSON.parse((out && out[0] && out[0].result) || '[]'); } catch (e) { arr = []; }
    if (!Array.isArray(arr)) arr = [];
    arr.unshift(entry);
    await upstashPipeline([['SET', FROG_ADMIN_AUDIT_KEY, JSON.stringify(arr.slice(0, FROG_ADMIN_AUDIT_MAX))]]);
  } catch (e) { console.error('frog admin audit write failed', e && e.message); }
}
async function frogAdminAuditRead() {
  try {
    const out = await upstashPipeline([['GET', FROG_ADMIN_AUDIT_KEY]]);
    const arr = JSON.parse((out && out[0] && out[0].result) || '[]');
    return Array.isArray(arr) ? arr.slice(0, FROG_ADMIN_AUDIT_MAX) : [];
  } catch (e) { return []; }
}
/* ---- wallet-signature sign-in (ADR-36 via the gd* helpers) ---- */
async function frogAdminChallenge(req, res, body) {
  const address = String(body.address || '');
  if (!(await frogAdminAuthorized(address))) {
    return res.status(403).json({ ok: false, error: 'not authorized' });
  }
  const nonce = crypto.randomBytes(16).toString('hex');
  const issued = new Date().toISOString();
  const message = [
    'LUNC Frog Hop — admin sign-in',
    '',
    'Sign this message to open the LUNC Frog Hop admin panel.',
    'This is a login signature only — not a transaction. It cannot',
    'move funds, costs no fee, and this login request expires in',
    '5 minutes.',
    '',
    'Wallet: ' + address,
    'Nonce: ' + nonce,
    'Issued: ' + issued,
  ].join('\n');
  const rec = JSON.stringify({ nonce, message, exp: Date.now() + FROG_ADMIN_CHAL_TTL_SEC * 1000 });
  try {
    await upstashPipeline([['SET', 'frog:adminchal:' + address, rec, 'EX', String(FROG_ADMIN_CHAL_TTL_SEC)]]);
    /* Read-back guard against the intermittent empty store view:
       if the write is not visible, write it once more. */
    const back = await upstashPipeline([['GET', 'frog:adminchal:' + address]]);
    if (!((back && back[0] && back[0].result) || null)) {
      await upstashPipeline([['SET', 'frog:adminchal:' + address, rec, 'EX', String(FROG_ADMIN_CHAL_TTL_SEC)]]);
    }
  } catch (e) {
    console.error('frog admin challenge save failed', e && e.message);
    return res.status(502).json({ error: 'store unavailable' });
  }
  const cht = frogSignToken({ kind: 'chal', addr: address, nonce, message, exp: Date.now() + FROG_ADMIN_CHAL_TTL_SEC * 1000 });
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ ok: true, message, nonce, cht, expiresIn: FROG_ADMIN_CHAL_TTL_SEC });
}
/* Keplr MOBILE's signArbitrary has historically signed the same
   ADR-36 amino doc as the extension but with the real chain_id
   ('columbus-5') where the extension puts ''. Both docs carry the
   same message and the same signer, so accepting either costs no
   security: the signature must still verify against the pubkey
   whose derived address equals the claimed (authorised) wallet.
   gdAdr36SignBytes hardcodes chain_id '', so the variant doc is
   built here with the chain id as a parameter. */
function frogAdminAdr36SignBytes(message, signer, chainId) {
  const doc = {
    account_number: '0',
    chain_id: chainId,
    fee: { amount: [], gas: '0' },
    memo: '',
    msgs: [{ type: 'sign/MsgSignData', value: { data: Buffer.from(message, 'utf8').toString('base64'), signer } }],
    sequence: '0',
  };
  const json = JSON.stringify(gdSortJson(doc))
    .replace(/&/g, '\\u0026').replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
  return Buffer.from(json, 'utf8');
}
function frogAdminVerifyAdr36(message, signer, pub, sig) {
  if (gdVerifyAdr36(message, signer, pub, sig)) return true;   /* extension doc (chain_id '') */
  try {
    if (!Buffer.isBuffer(pub) || pub.length !== 33 || (pub[0] !== 2 && pub[0] !== 3)) return false;
    if (!Buffer.isBuffer(sig) || sig.length !== 64) return false;
    const pt = gdDecompressPubKey(pub);
    if (!pt) return false;
    const key = crypto.createPublicKey({
      format: 'jwk',
      key: { kty: 'EC', crv: 'secp256k1', x: pt.x.toString('base64url'), y: pt.y.toString('base64url') },
    });
    if (crypto.verify('sha256', frogAdminAdr36SignBytes(message, signer, 'columbus-5'), { key, dsaEncoding: 'ieee-p1363' }, sig)) return true;
    /* Some mobile wallets sign the raw challenge text directly. */
    return crypto.verify('sha256', Buffer.from(message, 'utf8'), { key, dsaEncoding: 'ieee-p1363' }, sig);
  } catch (e) { return false; }
}
/* STATELESS CHALLENGE + SESSION (2026-11-21): the store behind
   upstashPipeline is currently write/read divergent — a challenge
   SET returns success yet reads back null seconds later, even with
   retries (reproduced live: challenge issued, verify 2s later ->
   no-challenge). So the frog-admin login no longer depends on a
   store read: the challenge and the session are HMAC-signed tokens
   the server verifies locally. HMAC key derives from the Upstash
   token env (server-side only). Tradeoff, accepted: a session
   token stays valid until its 4h expiry even if the wallet is
   later removed from the admin list — the resolver still enforces
   the stored list whenever the store answers; the HMAC path is
   the fallback for when it does not. The legacy stored challenge
   and stored session paths remain as fallbacks. */
function frogHmacKey() {
  return crypto.createHash('sha256').update('frog-admin-v2:' + (process.env.NEONRUSH_UPSTASH_TOKEN || '')).digest();
}
function frogSignToken(obj) {
  const payload = Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
  const mac = crypto.createHmac('sha256', frogHmacKey()).update(payload).digest('base64url');
  return 'v2.' + payload + '.' + mac;
}
function frogReadToken(tok) {
  try {
    const parts = String(tok || '').split('.');
    if (parts.length !== 3 || parts[0] !== 'v2') return null;
    const mac = crypto.createHmac('sha256', frogHmacKey()).update(parts[1]).digest('base64url');
    const a = Buffer.from(mac), b = Buffer.from(parts[2]);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const obj = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    if (!obj || !(obj.exp > Date.now())) return null;
    return obj;
  } catch (e) { return null; }
}
/* The store behind upstashPipeline intermittently serves an empty
   view (seen 2026-11-20/21 across apps): a record written seconds
   ago can read back null. Reads that gate a live user flow retry a
   few times before believing a miss. */
const frogSleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function frogGetRetry(key, tries, gapMs) {
  for (let i = 0; i < tries; i++) {
    try {
      const out = await upstashPipeline([['GET', key]]);
      const v = (out && out[0] && out[0].result) || null;
      if (v) return v;
    } catch (e) { /* fall through to retry */ }
    if (i < tries - 1) await frogSleep(gapMs);
  }
  return null;
}
async function frogAdminVerify(req, res, body) {
  const fail = (code) => res.status(401).json({ ok: false, error: 'sign-in failed', code });
  const address = String(body.address || '');
  let role = await frogAdminAuthorized(address);
  if (!role) { await frogSleep(800); role = await frogAdminAuthorized(address); }
  if (!role) { await frogSleep(1200); role = await frogAdminAuthorized(address); }
  if (!role) return fail('role');
  let chal = null;
  const chtObj = body.cht ? frogReadToken(body.cht) : null;
  if (chtObj && chtObj.kind === 'chal' && chtObj.addr === address) {
    chal = { nonce: chtObj.nonce, message: chtObj.message, exp: chtObj.exp };
  } else {
    let stored = null;
    try {
      stored = await frogGetRetry('frog:adminchal:' + address, 5, 1000);
    } catch (e) {
      console.error('frog admin challenge read failed', e && e.message);
      return res.status(502).json({ error: 'store unavailable' });
    }
    if (!stored) return fail('no-challenge');
    try { chal = JSON.parse(stored); } catch (e) { /* corrupt record */ }
    if (!chal || !chal.nonce || !chal.message) return fail('no-challenge');
    if (!(chal.exp > Date.now())) return fail('expired');
  }
  if (String(body.nonce || '') !== chal.nonce) return fail('nonce');
  let pubB64 = String(body.pubKey || '');
  let sigB64 = String(body.signature || '');
  if (body.signature && typeof body.signature === 'object') {
    sigB64 = String(body.signature.signature || '');
    if (body.signature.pub_key) pubB64 = String(body.signature.pub_key.value || '');
  }
  let pub, sig;
  try {
    pub = Buffer.from(pubB64, 'base64');
    sig = Buffer.from(sigB64, 'base64');
  } catch (e) { return fail('encoding'); }
  if (gdAddressFromPubKey(pub) !== address) return fail('address');
  if (!frogAdminVerifyAdr36(chal.message, address, pub, sig)) return fail('signature');
  /* Signature proven — burn the challenge NOW so it stays
     single-success. A failed attempt never reaches this delete,
     so a legitimate retry inside the TTL (slow app-switch, a
     double-tap, one rejected signature variant) still works. */
  try {
    await upstashPipeline([['DEL', 'frog:adminchal:' + address]]);
  } catch (e) { console.error('frog admin challenge delete failed', e && e.message); }
  /* Session = stateless signed token (see frogSignToken note);
     also stored best-effort for the legacy resolver path. A store
     failure must NOT fail a proven login anymore. */
  const token = frogSignToken({ kind: 'sess', addr: address, role, exp: Date.now() + FROG_ADMIN_SESS_TTL_SEC * 1000 });
  const tokenKey = 'frog:adminsess:' + crypto.createHash('sha256').update(token).digest('hex');
  try {
    await upstashPipeline([['SET', tokenKey, JSON.stringify({ addr: address, role }), 'EX', String(FROG_ADMIN_SESS_TTL_SEC)]]);
  } catch (e) { console.error('frog admin session save failed (non-fatal)', e && e.message); }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ ok: true, token, role, expiresIn: FROG_ADMIN_SESS_TTL_SEC });
}
async function frogAdminResolveSession(token) {
  try {
    if (!token) return null;
    const st = frogReadToken(token);
    if (st && st.kind === 'sess' && GD_ADDR_RE.test(st.addr || '')) {
      if (st.addr === frogAdminOwner()) return { addr: st.addr, role: 'owner' };
      const stored = await frogAdminStoredList();
      if (stored === null) return { addr: st.addr, role: st.role === 'owner' ? 'admin' : (st.role || 'admin') };
      return stored.includes(st.addr) ? { addr: st.addr, role: 'admin' } : null;
    }
    const key = 'frog:adminsess:' + crypto.createHash('sha256').update(token).digest('hex');
    const raw = await frogGetRetry(key, 3, 700);
    if (!raw) return null;
    let addr = raw;
    try {
      const rec = JSON.parse(raw);
      if (rec && typeof rec === 'object' && typeof rec.addr === 'string') addr = rec.addr;
    } catch (e) { /* bare-address record */ }
    if (!GD_ADDR_RE.test(addr)) return null;
    if (addr === frogAdminOwner()) return { addr, role: 'owner' };
    const admins = await frogAdminEffectiveAdmins();
    return admins.has(addr) ? { addr, role: 'admin' } : null;
  } catch (e) { return null; }
}
/* ---- settings writes (owner + team admin) ---- */
async function frogSettingsAction(req, res, body, by) {
  const now = new Date().toISOString();
  const defaults = frogSetDefaults();
  if (body.action === 'resetGameSettings') {
    const prev = (await frogSettingsEffective()).effective;
    await upstashPipeline([['DEL', FROG_SET_KEY]]);
    await frogAdminAudit({ at: now, by, action: 'game-settings-reset', addr: by, old: prev, new: defaults });
    return res.status(200).json({ ok: true, gameSettings: frogSettingsPayload(defaults) });
  }
  const clean = frogSetValidate(body.settings, true);
  if (!clean || !Object.keys(clean).length) {
    return res.status(400).json({ ok: false, error: 'bad settings' });
  }
  const { stored, effective: prev } = await frogSettingsEffective();
  const merged = { ...stored, ...clean };
  const overrides = {};
  for (const k of Object.keys(merged)) if (merged[k] !== defaults[k]) overrides[k] = merged[k];
  if (Object.keys(overrides).length) {
    await upstashPipeline([['SET', FROG_SET_KEY, JSON.stringify(overrides)]]);
  } else {
    await upstashPipeline([['DEL', FROG_SET_KEY]]);
  }
  const next = { ...defaults, ...overrides };
  await frogAdminAudit({ at: now, by, action: 'game-settings', addr: by, old: prev, new: next });
  return res.status(200).json({ ok: true, gameSettings: frogSettingsPayload(next) });
}
/* ---- admin-list management (owner only) ---- */
async function frogAdminAccessAction(req, res, body) {
  const by = frogAdminOwner();
  const state = async () => ({
    ok: true,
    ownerWallet: by,
    storedList: await frogAdminStoredList(),
    admins: [...(await frogAdminEffectiveAdmins())],
    audit: await frogAdminAuditRead(),
  });
  const op = String(body.op || 'get');
  if (op === 'get') return res.status(200).json(await state());
  const addr = String(body.address || '');
  if (op !== 'add' && op !== 'remove') {
    return res.status(400).json({ ok: false, error: 'unknown op' });
  }
  if (!GD_ADDR_RE.test(addr)) {
    return res.status(400).json({ ok: false, error: 'bad wallet address' });
  }
  if (addr === by) {
    return res.status(400).json({ ok: false, error: 'the owner wallet cannot be added to or removed from the admin list' });
  }
  const stored = (await frogAdminStoredList()) || [];
  const now = new Date().toISOString();
  if (op === 'add') {
    const replace = body.replace === true;
    if (!replace && stored.includes(addr)) {
      return res.status(409).json({ ok: false, error: 'that wallet is already a team admin' });
    }
    const next = replace ? [addr] : [...stored, addr];
    if (next.length > FROG_ADMIN_MAX_ADMINS) {
      return res.status(400).json({ ok: false, error: 'too many team admins (max ' + FROG_ADMIN_MAX_ADMINS + ')' });
    }
    await upstashPipeline([['SET', FROG_ADMIN_LIST_KEY, JSON.stringify(next)]]);
    await frogAdminAudit({ at: now, by, action: replace ? 'replace-admin' : 'add-admin', addr, old: stored, new: next });
    return res.status(200).json(await state());
  }
  if (!stored.includes(addr)) {
    return res.status(404).json({ ok: false, error: 'that wallet is not in the stored admin list' });
  }
  const next = stored.filter((a) => a !== addr);
  await upstashPipeline([['SET', FROG_ADMIN_LIST_KEY, JSON.stringify(next)]]);
  await frogAdminAudit({ at: now, by, action: 'remove-admin', addr, old: stored, new: next });
  return res.status(200).json(await state());
}
/* ---- board summary (real router data only) ---- */
async function frogBoardSummary() {
  try {
    const out = await upstashPipeline([
      ['ZCARD', 'luncfrog:all'],
      ['ZREVRANGE', 'luncfrog:all', '0', '9', 'WITHSCORES'],
    ]);
    const players = (out[0] && out[0].result) || 0;
    const rows = pairs((out[1] && out[1].result) || []);
    let names = {};
    if (rows.length) {
      const ids = rows.map((p) => p.id);
      const nOut = await upstashPipeline([['HMGET', 'luncfrog:names', ...ids]]);
      const vals = (nOut[0] && nOut[0].result) || [];
      ids.forEach((id, i) => { names[id] = vals[i] || null; });
    }
    return {
      players,
      top: rows.map((p) => ({ name: names[p.id] || 'Player', score: p.score })),
    };
  } catch (e) { return { players: 0, top: [] }; }
}
/* ---- the panel handler ---- */
async function frogAdminHandler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  const storeOk = !!(process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN);
  let body = null;
  if (req.method === 'POST') {
    body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { body = {}; }
    }
    body = body || {};
  }
  if (body && (body.action === 'challenge' || body.action === 'verify')) {
    if (!storeOk) return res.status(503).json({ error: 'store not configured' });
    return body.action === 'challenge'
      ? frogAdminChallenge(req, res, body)
      : frogAdminVerify(req, res, body);
  }
  if (!storeOk) return res.status(503).json({ error: 'store not configured' });
  const auth = (req.headers && req.headers.authorization) || '';
  const got = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  const sess = got ? await frogAdminResolveSession(got) : null;
  if (!sess) return res.status(401).json({ ok: false, error: 'unauthorized' });
  if (req.method === 'POST') {
    if (body.action === 'adminAccess') {
      if (sess.role !== 'owner') {
        return res.status(403).json({ ok: false, error: 'owner only' });
      }
      try {
        return await frogAdminAccessAction(req, res, body);
      } catch (e) {
        console.error('frog admin access failed', e && e.message);
        return res.status(502).json({ error: 'store unavailable' });
      }
    }
    if (body.action === 'setGameSettings' || body.action === 'resetGameSettings') {
      try {
        return await frogSettingsAction(req, res, body, sess.addr);
      } catch (e) {
        console.error('frog settings action failed', e && e.message);
        return res.status(502).json({ error: 'store unavailable' });
      }
    }
    return res.status(400).json({ ok: false, error: 'unknown action' });
  }
  /* GET: panel data */
  try {
    const gsState = await frogSettingsEffective();
    let adminAccess = null;
    if (sess.role === 'owner') {
      adminAccess = {
        storedList: await frogAdminStoredList(),
        audit: await frogAdminAuditRead(),
      };
    }
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({
      ok: true,
      role: sess.role,
      wallet: sess.addr,
      ownerWallet: frogAdminOwner() || null,
      gameSettings: frogSettingsPayload(gsState.effective),
      board: await frogBoardSummary(),
      adminAccess,
    });
  } catch (e) {
    console.error('frog admin failed', e && e.message);
    return res.status(502).json({ error: 'admin unavailable' });
  }
}
/* frog-admin:end */


/* frog-ctl:start — FULL FROG CONTROL (Nov 21, Tom's order: one admin
   runs ALL of Goliath's frog games). One settings store for Frog
   Arena 2, Frog Fight boosts, Frog Cards, Frog Clash, the original
   Frog Arena and Frog Hop:
   - Store: frog:settings (JSON, OVERRIDES ONLY — the merged
     effective settings are defaults + overrides, exactly like
     frog:gamesettings). Defaults below are the values live on
     2026-11-21, so zero stored settings = today's behaviour.
   - Reached via ?frogctl=1. GET is PUBLIC (the games fetch it at
     load; every game also carries these defaults in-page, so a
     failed read changes nothing). POST writes ride the frog-admin
     WALLET SESSION (frogAdminResolveSession) — never the builder
     hash. Owner-only: proceeds wallet, emergency stop, board
     resets, admin list (existing frogAdminAccessAction). All
     writes audited to frog:admin:audit.
   - The Arena 2 shop pause is NOT duplicated here: fa2:settings
     stays its single source of truth (fa2ShopState). The ctl GET
     merges it in as arena2.shopPaused; a ctl write of that field
     writes fa2:settings.
   - Giveaway queue: frog:giveaway (array, newest first, cap 100).
     Pending entries ride the public GET (recipient wallet + item
     code only — public chain data) because the mint services read
     them through this same public pattern; execution state lives
     in the mint services' own state files (crash-safe there).
   - Sale rule (one rule everywhere): while now is inside
     [saleStart, saleEnd] and salePct > 0, shops charge
     round(price × (100 − pct) / 100); the mint services accept a
     payment at the discounted price when the TX timestamp falls
     inside the window, and full price always. */
const FROG_CTL_KEY = 'frog:settings';
const FROG_GIVEAWAY_KEY = 'frog:giveaway';
const FROG_CTL_GOLIATH = 'terra183yjyennklj77uc47txds9mmpu6vlaecaxk66g';
const FROG_CTL_FFB_CODES = ['LILY', 'GPILL', 'PADS', 'LEGS', 'RPILL', 'TONGUE'];
const FROG_CTL_FFBP_CODES = ['SILVER', 'GOLD', 'DIAMOND', 'CRIMSON'];
const FROG_CTL_CHEST_CODES = ['WOOD', 'BRONZE', 'SILVER', 'GOLD'];
const FROG_CTL_CAPS_MAX = { LILY: 60, GPILL: 50, PADS: 40, LEGS: 30, RPILL: 20, TONGUE: 30, SILVER: 30, GOLD: 20, DIAMOND: 10, CRIMSON: 20 };
const FROG_CTL_BOARDS = { arena2: 'frogarena2', fight: 'frogfight', cards: 'frogcards', clash: 'frogclash', arena: 'frogarena', hop: 'luncfrog' };

function frogCtlDefaults() {
  return {
    arena2: {
      tiers: [50000, 100000, 150000, 200000, 500000],
      tierPower: [1, 2, 4, 5, 8],
      ladderOn: true, ladderLevels: 10, ladderDiffPct: 100,
      season: '', banner: '',
    },
    fight: {
      shopPaused: false, marketPaused: false,
      prices: { LILY: 2500, GPILL: 3000, PADS: 4500, LEGS: 8000, RPILL: 15000, TONGUE: 6000 },
      premPrices: { SILVER: 30000, GOLD: 60000, DIAMOND: 150000, CRIMSON: 100000 },
      chestPrices: { WOOD: 4000, BRONZE: 10000, SILVER: 13000, GOLD: 16000 },
      fx: {
        LILY: { atk: 0, def: 5, agi: 0 }, GPILL: { atk: 0, def: 0, agi: 5 },
        PADS: { atk: 6, def: 0, agi: 0 }, LEGS: { atk: 3, def: 3, agi: 0 },
        RPILL: { atk: 8, def: 8, agi: 8 }, SILVER: { atk: 0, def: 12, agi: 4 },
        GOLD: { atk: 12, def: 6, agi: 0 }, DIAMOND: { atk: 16, def: 16, agi: 16 },
        TONGUE: { atk: 0, def: 0, agi: 0 }, CRIMSON: { atk: 14, def: 10, agi: 4 },
      },
      caps: { LILY: 60, GPILL: 50, PADS: 40, LEGS: 30, RPILL: 20, TONGUE: 30, SILVER: 30, GOLD: 20, DIAMOND: 10, CRIMSON: 20 },
      event: { amount: 100000, text: '', winner: '' },
    },
    cards: { banner: '', season: '', maintenance: false },
    clash: { banner: '', season: '', maintenance: false },
    arena: { banner: '', season: '', maintenance: false },
    hop: { banner: '', season: '', maintenance: false },
    global: {
      emergencyStop: false, proceeds: FROG_CTL_GOLIATH,
      salePct: 0, saleStart: '', saleEnd: '', featuredFa2: '', featuredFfb: '',
    },
  };
}
function ctlInt(v, min, max) {
  const n = Number(v);
  if (!Number.isFinite(n) || Math.floor(n) !== n || n < min || n > max) return undefined;
  return n;
}
function ctlText(v, max) {
  if (typeof v !== 'string') return undefined;
  const s = v.replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, max);
  return s;
}
function ctlPriceMap(input, codes) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return undefined;
  const out = {};
  for (const k of Object.keys(input)) {
    if (!codes.includes(k)) return undefined;
    const n = ctlInt(input[k], 1, 10000000);
    if (n === undefined) return undefined;
    out[k] = n;
  }
  return Object.keys(out).length ? out : undefined;
}
function frogCtlValidateSection(section, patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return null;
  const clean = {};
  const keys = Object.keys(patch);
  if (!keys.length) return null;
  if (section === 'arena2') {
    for (const k of keys) {
      if (k === 'tiers' || k === 'tierPower') {
        const arr = patch[k];
        if (!Array.isArray(arr) || arr.length !== 5) return null;
        const max = k === 'tiers' ? 1000000 : 30;
        const vals = arr.map((v) => ctlInt(v, k === 'tiers' ? 1 : 0, max));
        if (vals.some((v) => v === undefined)) return null;
        clean[k] = vals;
      } else if (k === 'ladderOn') { if (typeof patch[k] !== 'boolean') return null; clean[k] = patch[k]; }
      else if (k === 'ladderLevels') { const n = ctlInt(patch[k], 1, 10); if (n === undefined) return null; clean[k] = n; }
      else if (k === 'ladderDiffPct') { const n = ctlInt(patch[k], 25, 400); if (n === undefined) return null; clean[k] = n; }
      else if (k === 'season') { const s = ctlText(patch[k], 40); if (s === undefined) return null; clean[k] = s; }
      else if (k === 'banner') { const s = ctlText(patch[k], 140); if (s === undefined) return null; clean[k] = s; }
      else if (k === 'shopPaused') { if (typeof patch[k] !== 'boolean') return null; clean[k] = patch[k]; }
      else return null;
    }
    return clean;
  }
  if (section === 'fight') {
    for (const k of keys) {
      if (k === 'shopPaused' || k === 'marketPaused') { if (typeof patch[k] !== 'boolean') return null; clean[k] = patch[k]; }
      else if (k === 'prices') { const m = ctlPriceMap(patch[k], FROG_CTL_FFB_CODES); if (!m) return null; clean[k] = m; }
      else if (k === 'premPrices') { const m = ctlPriceMap(patch[k], FROG_CTL_FFBP_CODES); if (!m) return null; clean[k] = m; }
      else if (k === 'chestPrices') { const m = ctlPriceMap(patch[k], FROG_CTL_CHEST_CODES); if (!m) return null; clean[k] = m; }
      else if (k === 'fx') {
        const inp = patch[k];
        if (!inp || typeof inp !== 'object' || Array.isArray(inp)) return null;
        const out = {};
        for (const code of Object.keys(inp)) {
          if (![...FROG_CTL_FFB_CODES, ...FROG_CTL_FFBP_CODES].includes(code)) return null;
          const f = inp[code] || {};
          const atk = ctlInt(f.atk, 0, 50), def = ctlInt(f.def, 0, 50), agi = ctlInt(f.agi, 0, 50);
          if (atk === undefined || def === undefined || agi === undefined) return null;
          out[code] = { atk, def, agi };
        }
        if (!Object.keys(out).length) return null;
        clean[k] = out;
      }
      else if (k === 'caps') {
        const inp = patch[k];
        if (!inp || typeof inp !== 'object' || Array.isArray(inp)) return null;
        const out = {};
        for (const code of Object.keys(inp)) {
          if (!(code in FROG_CTL_CAPS_MAX)) return null;
          const n = ctlInt(inp[code], 0, FROG_CTL_CAPS_MAX[code]);
          if (n === undefined) return null;
          out[code] = n;
        }
        if (!Object.keys(out).length) return null;
        clean[k] = out;
      }
      else if (k === 'event') {
        const e = patch[k];
        if (!e || typeof e !== 'object' || Array.isArray(e)) return null;
        const out = {};
        if (e.amount !== undefined) { const n = ctlInt(e.amount, 0, 100000000); if (n === undefined) return null; out.amount = n; }
        if (e.text !== undefined) { const s = ctlText(e.text, 200); if (s === undefined) return null; out.text = s; }
        if (e.winner !== undefined) {
          const w = String(e.winner || '').trim();
          if (w && !GD_ADDR_RE.test(w)) return null;
          out.winner = w;
        }
        if (!Object.keys(out).length) return null;
        clean[k] = out;
      }
      else return null;
    }
    return clean;
  }
  if (section === 'cards' || section === 'clash' || section === 'arena' || section === 'hop') {
    for (const k of keys) {
      if (k === 'banner') { const s = ctlText(patch[k], 140); if (s === undefined) return null; clean[k] = s; }
      else if (k === 'season') { const s = ctlText(patch[k], 40); if (s === undefined) return null; clean[k] = s; }
      else if (k === 'maintenance') { if (typeof patch[k] !== 'boolean') return null; clean[k] = patch[k]; }
      else return null;
    }
    return clean;
  }
  if (section === 'global') {
    for (const k of keys) {
      if (k === 'emergencyStop') { if (typeof patch[k] !== 'boolean') return null; clean[k] = patch[k]; }
      else if (k === 'proceeds') { const a = String(patch[k] || '').trim(); if (!GD_ADDR_RE.test(a)) return null; clean[k] = a; }
      else if (k === 'salePct') { const n = ctlInt(patch[k], 0, 90); if (n === undefined) return null; clean[k] = n; }
      else if (k === 'saleStart' || k === 'saleEnd') {
        const s = String(patch[k] || '').trim().slice(0, 40);
        if (s && !Number.isFinite(Date.parse(s))) return null;
        clean[k] = s;
      }
      else if (k === 'featuredFa2') {
        const s = String(patch[k] || '').trim().toLowerCase();
        if (s && !FA2_WARRIORS.includes(s)) return null;
        clean[k] = s;
      }
      else if (k === 'featuredFfb') {
        const s = String(patch[k] || '').trim().toUpperCase();
        if (s && ![...FROG_CTL_FFB_CODES, ...FROG_CTL_FFBP_CODES, ...FROG_CTL_CHEST_CODES].includes(s)) return null;
        clean[k] = s;
      }
      else return null;
    }
    return clean;
  }
  return null;
}
function frogCtlMerge(base, over) {
  const out = Array.isArray(base) ? [...base] : { ...base };
  if (!over || typeof over !== 'object') return out;
  for (const k of Object.keys(over)) {
    const b = base ? base[k] : undefined;
    const o = over[k];
    if (o && typeof o === 'object' && !Array.isArray(o) && b && typeof b === 'object' && !Array.isArray(b)) {
      out[k] = frogCtlMerge(b, o);
    } else if (o !== undefined) {
      out[k] = o;
    }
  }
  return out;
}
async function frogCtlStored() {
  try {
    const out = await upstashPipeline([['GET', FROG_CTL_KEY]]);
    const raw = (out && out[0] && out[0].result) || null;
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (e) { return {}; }
}
async function frogCtlGiveawayList() {
  try {
    const out = await upstashPipeline([['GET', FROG_GIVEAWAY_KEY]]);
    const raw = (out && out[0] && out[0].result) || null;
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((e) => e && typeof e === 'object' && e.id) : [];
  } catch (e) { return []; }
}
async function frogCtlPublic() {
  const stored = await frogCtlStored();
  const eff = frogCtlMerge(frogCtlDefaults(), stored);
  try {
    const fa2 = await fa2GetSettings();
    eff.arena2.shopPaused = fa2.paused;
    eff.arena2.contract = fa2.contract;
  } catch (e) { eff.arena2.shopPaused = true; eff.arena2.contract = ''; }
  /* Emergency stop: one switch pauses every shop + the market in
     the effective view (the mint passes check the flag directly
     too, and skip their whole pass while it is on). */
  if (eff.global.emergencyStop) {
    eff.arena2.shopPaused = true;
    eff.fight.shopPaused = true;
    eff.fight.marketPaused = true;
  }
  const give = (await frogCtlGiveawayList()).filter((e) => e.status === 'pending');
  return { settings: eff, giveaway: give };
}
/* Prune a section's stored overrides down to values that differ
   from the defaults (same overrides-only discipline as
   frog:gamesettings). */
function frogCtlPrune(section, mergedSection) {
  const def = frogCtlDefaults()[section];
  const out = {};
  for (const k of Object.keys(mergedSection || {})) {
    if (k === 'shopPaused' && section === 'arena2') continue;   /* lives in fa2:settings */
    if (JSON.stringify(mergedSection[k]) !== JSON.stringify(def[k])) out[k] = mergedSection[k];
  }
  return out;
}
async function frogCtlSetAction(req, res, body, sess) {
  const section = String(body.section || '');
  if (!['arena2', 'fight', 'cards', 'clash', 'arena', 'hop', 'global'].includes(section)) {
    return res.status(400).json({ ok: false, error: 'unknown section' });
  }
  const clean = frogCtlValidateSection(section, body.patch);
  if (!clean) return res.status(400).json({ ok: false, error: 'bad settings' });
  if (section === 'global' && sess.role !== 'owner' &&
      (clean.proceeds !== undefined || clean.emergencyStop !== undefined)) {
    return res.status(403).json({ ok: false, error: 'owner only' });
  }
  const stored = await frogCtlStored();
  const prevPub = (await frogCtlPublic()).settings;
  if (section === 'arena2' && clean.shopPaused !== undefined) {
    const fa2 = await fa2GetSettings();
    fa2.paused = clean.shopPaused;
    await upstashPipeline([['SET', FA2_SETTINGS_KEY, JSON.stringify(fa2)]]);
    delete clean.shopPaused;
  }
  if (Object.keys(clean).length) {
    const defSection = frogCtlDefaults()[section];
    const curSection = frogCtlMerge(defSection, stored[section] || {});
    const mergedSection = frogCtlMerge(curSection, clean);
    const pruned = frogCtlPrune(section, mergedSection);
    if (Object.keys(pruned).length) stored[section] = pruned; else delete stored[section];
    if (Object.keys(stored).length) {
      await upstashPipeline([['SET', FROG_CTL_KEY, JSON.stringify(stored)]]);
    } else {
      await upstashPipeline([['DEL', FROG_CTL_KEY]]);
    }
  }
  const pub = await frogCtlPublic();
  await frogAdminAudit({ at: new Date().toISOString(), by: sess.addr, action: 'ctl-set:' + section, addr: sess.addr, old: prevPub[section], new: pub.settings[section] });
  return res.status(200).json({ ok: true, settings: pub.settings, giveaway: pub.giveaway });
}
async function frogCtlResetBoardAction(req, res, body, sess) {
  if (sess.role !== 'owner') return res.status(403).json({ ok: false, error: 'owner only' });
  const prefix = FROG_CTL_BOARDS[String(body.game || '')];
  if (!prefix) return res.status(400).json({ ok: false, error: 'unknown game' });
  await upstashPipeline([
    ['DEL', prefix + ':all'], ['DEL', prefix + ':names'],
    ['DEL', prefix + ':levels'], ['DEL', prefix + ':week:' + weekKey()],
  ]);
  await frogAdminAudit({ at: new Date().toISOString(), by: sess.addr, action: 'ctl-board-reset', addr: sess.addr, old: String(body.game), new: prefix });
  return res.status(200).json({ ok: true, reset: String(body.game) });
}
async function frogCtlGiveawayAction(req, res, body, sess) {
  const list = await frogCtlGiveawayList();
  if (body.action === 'giveawayCancel') {
    const id = String(body.id || '');
    const hit = list.find((e) => e.id === id && e.status === 'pending');
    if (!hit) return res.status(404).json({ ok: false, error: 'giveaway not pending' });
    hit.status = 'cancelled';
    await upstashPipeline([['SET', FROG_GIVEAWAY_KEY, JSON.stringify(list.slice(0, 100))]]);
    await frogAdminAudit({ at: new Date().toISOString(), by: sess.addr, action: 'ctl-giveaway-cancel', addr: sess.addr, old: id, new: hit });
    const pub = await frogCtlPublic();
    return res.status(200).json({ ok: true, settings: pub.settings, giveaway: pub.giveaway });
  }
  /* giveawayAdd */
  const kind = String(body.kind || '');
  const recipient = String(body.recipient || '').trim();
  if (!GD_ADDR_RE.test(recipient)) return res.status(400).json({ ok: false, error: 'bad recipient wallet' });
  const entry = { id: 'g' + Date.now().toString(36) + crypto.randomBytes(3).toString('hex'), kind, recipient, by: sess.addr, at: Date.now(), status: 'pending' };
  if (kind === 'fa2') {
    const warrior = String(body.warrior || '').trim().toLowerCase();
    const tierIdx = ctlInt(body.tierIdx, 0, 4);
    if (!FA2_WARRIORS.includes(warrior) || tierIdx === undefined) return res.status(400).json({ ok: false, error: 'bad warrior or tier' });
    entry.warrior = warrior; entry.tierIdx = tierIdx;
  } else if (kind === 'ffb' || kind === 'ffbp') {
    const code = String(body.code || '').trim().toUpperCase();
    const codes = kind === 'ffb' ? FROG_CTL_FFB_CODES : FROG_CTL_FFBP_CODES;
    if (!codes.includes(code)) return res.status(400).json({ ok: false, error: 'bad boost kind' });
    entry.code = code;
  } else {
    return res.status(400).json({ ok: false, error: 'unknown giveaway kind' });
  }
  list.unshift(entry);
  await upstashPipeline([['SET', FROG_GIVEAWAY_KEY, JSON.stringify(list.slice(0, 100))]]);
  await frogAdminAudit({ at: new Date().toISOString(), by: sess.addr, action: 'ctl-giveaway-add', addr: sess.addr, old: '', new: entry });
  const pub = await frogCtlPublic();
  return res.status(200).json({ ok: true, settings: pub.settings, giveaway: pub.giveaway, added: entry.id });
}
async function frogCtlHandler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ ok: false, error: 'method not allowed' });
  if (!process.env.NEONRUSH_UPSTASH_URL || !process.env.NEONRUSH_UPSTASH_TOKEN) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'storage not configured' });
  }
  if (req.method === 'GET') {
    try {
      const pub = await frogCtlPublic();
      res.setHeader('Cache-Control', 's-maxage=15, stale-while-revalidate=30');
      return res.status(200).json({ ok: true, settings: pub.settings, giveaway: pub.giveaway });
    } catch (e) {
      console.error('frog ctl read failed', e && e.message);
      return res.status(502).json({ ok: false, error: 'settings unavailable' });
    }
  }
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  body = body || {};
  const auth = (req.headers && req.headers.authorization) || '';
  const got = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  const sess = got ? await frogAdminResolveSession(got) : null;
  if (!sess) return res.status(401).json({ ok: false, error: 'unauthorized' });
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (body.action === 'setCtl') return await frogCtlSetAction(req, res, body, sess);
    if (body.action === 'resetBoard') return await frogCtlResetBoardAction(req, res, body, sess);
    if (body.action === 'giveawayAdd' || body.action === 'giveawayCancel') return await frogCtlGiveawayAction(req, res, body, sess);
    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('frog ctl write failed', e && e.message);
    return res.status(502).json({ ok: false, error: 'store unavailable' });
  }
}
/* frog-ctl:end */



/* garuda-timer:start — v4: Timer Payouts + leaderboard restart.
   The ADMIN sets a timer once (gd:paytimer); a Vercel cron calls
   ?garudatick=1 every 15 minutes (CRON_SECRET-gated, same pattern as
   kickback-cron) and, when a payout comes due, builds the winner list
   as a READY run (gd:payrun:<periodKey>, created with SET NX — one
   run per period, never two). NOTHING is sent by the server: the
   admin presses RELEASE in the panel and the PAGE signs each send
   from his own wallet (default: the signed-in admin wallet), then
   records each confirmed send back here (recordRunPayout), which
   writes the normal gd:payouts record (HSETNX by tx hash — same
   duplicate protection) and marks the run row sent in the same call.
   Fully automatic server sending is deliberately NOT built: no
   machine holds a payout key (Tom's standing rule).
   Tokens: GRDX (CW20 — contract address below) or LUNC (native
   uluna). Weekly timers pay the This Week board (gd:week:<key>);
   daily timers pay the All-Time board (gd:all) — spec §1 default.
   RESTART LEADERBOARD archives the chosen board to a timestamped
   gd:archive:* key before clearing it; payout records (gd:payouts),
   the winner maps (gd:names / gd:wallets / gd:dates) and any waiting
   payout run are NEVER touched by a restart. */
/* GRDX = "GARUDAX TOKEN" — verified on-chain via token_info Nov 8
   (the terra16hzl7… address is GDEX / "Garuda DEX" — a different
   token; do not use it for GRDX payouts). */
const GD_GRDX_CONTRACT = 'terra12f3f5fzfzxckc0qlv3rmwwkjfhzevpwmx77345n0zuu2678vxf0sm6vvcw';
const GD_PAY_TOKENS = {
  GRDX: { contract: GD_GRDX_CONTRACT, decimals: 6 },
  LUNC: { denom: 'uluna', decimals: 6 },
};
const GD_RUN_TTL_DAYS = 7;               /* a READY run waits 7 days, then expires */
function gdParseJson(s) { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } }
/* Next due instant (ms epoch) STRICTLY AFTER `fromMs`, for a wall
   time "HH:MM" on weekdayIdx (0=Mon..6=Sun, weekly only) in IANA tz.
   Converges via Intl offset round-trips; falls back to UTC math if
   the tz name is somehow invalid. Step 1: get the wall-clock parts
   of `fromMs` in tz; step 2: shift the wall date forward to the
   target day; step 3: convert that wall time back to an instant by
   guessing UTC and correcting with the tz offset (two passes). */
function gdTzOffsetMs(tz, utcMs) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    }).formatToParts(new Date(utcMs));
    const p = {};
    for (const x of parts) p[x.type] = +x.value;
    return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - Math.floor(utcMs / 1000) * 1000;
  } catch (e) { return 0; }
}
function gdWallParts(tz, utcMs) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, weekday: 'short',
      year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(new Date(utcMs));
    const p = {};
    for (const x of parts) p[x.type] = x.value;
    const wd = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 }[p.weekday];
    return { y: +p.year, m: +p.month, d: +p.day, wd: wd === undefined ? 0 : wd };
  } catch (e) {
    const d = new Date(utcMs);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), wd: (d.getUTCDay() + 6) % 7 };
  }
}
function gdNextDueUtc(every, weekdayIdx, timeLocal, tz, fromMs) {
  const [hh, mm] = String(timeLocal || '09:00').split(':').map((n) => parseInt(n, 10) || 0);
  const w = gdWallParts(tz, fromMs);
  let addDays = 0;
  if (every === 'weekly') {
    addDays = (((weekdayIdx - w.wd) % 7) + 7) % 7;
  }
  for (let tries = 0; tries < 8; tries++) {
    const dayMs = Date.UTC(w.y, w.m - 1, w.d + addDays);
    const dd = new Date(dayMs);
    let guess = Date.UTC(dd.getUTCFullYear(), dd.getUTCMonth(), dd.getUTCDate(), hh, mm);
    for (let i = 0; i < 3; i++) guess = Date.UTC(dd.getUTCFullYear(), dd.getUTCMonth(), dd.getUTCDate(), hh, mm) - gdTzOffsetMs(tz, guess);
    if (guess > fromMs) return guess;
    addDays += every === 'weekly' ? 7 : 1;
  }
  return fromMs + 24 * 3600 * 1000;
}
/* Build the winner rows for a run from a board key. Shared shape with
   the admin GET's rows: name / wallet|null / score / date. Rows carry
   the configured amount + token; a null wallet is the skip case. */
async function gdBoardRows(boardKey, topN, amount, token) {
  const out = await upstashPipeline([['ZREVRANGE', boardKey, 0, Math.max(topN - 1, 0), 'WITHSCORES']]);
  const top = pairs(out[0] && out[0].result).slice(0, topN);
  if (!top.length) return [];
  const ids = top.map((p) => p.id);
  const mOut = await upstashPipeline([
    ['HMGET', 'gd:names', ...ids],
    ['HMGET', 'gd:wallets', ...ids],
  ]);
  const pick = (r) => {
    const vals = (r && r.result) || [];
    const o = {};
    ids.forEach((id, i) => { o[id] = vals[i] || null; });
    return o;
  };
  const names = pick(mOut[0]);
  const wallets = pick(mOut[1]);
  return top.map((p) => ({
    name: names[p.id] || 'Player',
    wallet: wallets[p.id] || null,
    amount, token,
    state: wallets[p.id] ? 'waiting' : 'skipped',
    txHash: null,
  }));
}
/* Load the current waiting run (pointer -> record), or null. */
async function gdLoadCurrentRun() {
  const pOut = await upstashPipeline([['GET', 'gd:payrun:current']]);
  const pk = (pOut[0] && pOut[0].result) || null;
  if (!pk) return null;
  const rOut = await upstashPipeline([['GET', 'gd:payrun:' + pk]]);
  const run = gdParseJson(rOut[0] && rOut[0].result);
  if (!run) return null;
  run.periodKey = pk;
  return run;
}
/* Persist a run record + keep the pointer honest: the pointer only
   ever names a run that is ready or paying. */
async function gdSaveRun(run) {
  const cmds = [['SET', 'gd:payrun:' + run.periodKey, JSON.stringify(run)]];
  if (run.status === 'ready' || run.status === 'paying') {
    cmds.push(['SET', 'gd:payrun:current', run.periodKey]);
  } else {
    const pOut = await upstashPipeline([['GET', 'gd:payrun:current']]);
    if (pOut[0] && pOut[0].result === run.periodKey) cmds.push(['DEL', 'gd:payrun:current']);
  }
  await upstashPipeline(cmds);
}
async function gdTimerState() {
  const out = await upstashPipeline([
    ['GET', 'gd:paytimer'],
    ['GET', 'gd:payrun:current'],
  ]);
  const cfg = gdParseJson(out[0] && out[0].result);
  let run = null;
  const pk = (out[1] && out[1].result) || null;
  if (pk) {
    const rOut = await upstashPipeline([['GET', 'gd:payrun:' + pk]]);
    run = gdParseJson(rOut[0] && rOut[0].result);
    if (run) run.periodKey = pk;
  }
  return { payTimer: cfg, payRun: run };
}
/* One timer tick: fail-safe at every step (see header comment).
   Returns a plain result object; the HTTP wrapper adds auth. */
async function gdTickRun(nowMs) {
  const out = await upstashPipeline([['GET', 'gd:paytimer']]);
  const cfg = gdParseJson(out[0] && out[0].result);
  if (!cfg || cfg.on !== true) return { ok: true, did: 'off' };
  const dueMs = Date.parse(cfg.nextDueUtc || '');
  if (!isFinite(dueMs) || dueMs > nowMs) return { ok: true, did: 'not-due' };
  let run = await gdLoadCurrentRun();
  if (run) {
    const createdMs = Date.parse(run.createdAt || '') || dueMs;
    if (nowMs - createdMs > GD_RUN_TTL_DAYS * 24 * 3600 * 1000) {
      run.status = 'expired';
      await gdSaveRun(run);
      cfg.nextDueUtc = new Date(gdNextDueUtc(cfg.every, cfg.weekday, cfg.timeLocal, cfg.tz, nowMs)).toISOString();
      await upstashPipeline([['SET', 'gd:paytimer', JSON.stringify(cfg)]]);
      return { ok: true, did: 'expired-old-run' };
    }
    return { ok: true, did: 'waiting' };
  }
  const periodKey = cfg.every === 'weekly' ? weekKey(new Date(dueMs)) : new Date(dueMs).toISOString().slice(0, 10);
  const boardKey = cfg.every === 'weekly' ? `gd:week:${weekKey(new Date(dueMs))}` : 'gd:all';
  const rows = await gdBoardRows(boardKey, cfg.topN, cfg.amount, cfg.token);
  cfg.nextDueUtc = new Date(gdNextDueUtc(cfg.every, cfg.weekday, cfg.timeLocal, cfg.tz, nowMs)).toISOString();
  if (!rows.length) {
    await upstashPipeline([['SET', 'gd:paytimer', JSON.stringify(cfg)]]);
    return { ok: true, did: 'empty-board', periodKey };
  }
  const newRun = {
    status: 'ready', every: cfg.every, periodKey,
    dueUtc: new Date(dueMs).toISOString(), createdAt: new Date(nowMs).toISOString(),
    rows, releasedBy: null, releasedAt: null,
  };
  const setOut = await upstashPipeline([
    ['SET', 'gd:payrun:' + periodKey, JSON.stringify(newRun), 'NX'],
    ['SET', 'gd:paytimer', JSON.stringify(cfg)],
  ]);
  if (!setOut[0] || setOut[0].result !== 'OK') return { ok: true, did: 'already-exists', periodKey };
  await upstashPipeline([['SET', 'gd:payrun:current', periodKey]]);
  return { ok: true, did: 'built', periodKey, rows: rows.length };
}
/* The cron entry point: Vercel Cron sends Authorization: Bearer
   <CRON_SECRET> automatically (same pattern as kickback-cron.js). */
async function garudaTickHandler(req, res) {
  const secret = process.env.CRON_SECRET || '';
  const auth = (req.headers && req.headers.authorization) || '';
  const got = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  let ok = false;
  if (secret && got) {
    const a = Buffer.from(got);
    const b = Buffer.from(secret);
    ok = a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  if (!ok) return res.status(401).json({ ok: false, error: 'unauthorized' });
  if (!process.env.NEONRUSH_UPSTASH_URL || !process.env.NEONRUSH_UPSTASH_TOKEN) {
    return res.status(503).json({ error: 'store not configured' });
  }
  try {
    const r = await gdTickRun(Date.now());
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(r);
  } catch (e) {
    console.error('garuda tick failed', e && e.message);
    return res.status(502).json({ error: 'tick failed' });
  }
}
/* The v4 admin actions, behind the same gate as everything else in
   garudaAdminHandler (dispatched from its POST branch). */
async function gdAdminTimerAction(req, res, body, actor) {
  /* `who` stamped on timer/run records: the caller's session wallet
     when known (v5 passes it), else the env admin wallet as before. */
  const who = actor || (process.env.GARUDA_ADMIN_WALLET || '') || 'key-admin';
  if (body.action === 'setPayTimer') {
    const every = body.every === 'daily' ? 'daily' : 'weekly';
    const weekday = Math.max(0, Math.min(6, parseInt(body.weekday, 10) || 0));
    const timeLocal = /^\d{2}:\d{2}$/.test(String(body.timeLocal || '')) ? String(body.timeLocal) : '09:00';
    const tz = String(body.tz || 'UTC').slice(0, 64) || 'UTC';
    const amount = String(body.amount || '').trim().slice(0, 24);
    const token = String(body.token || '').toUpperCase();
    const topN = Math.max(1, Math.min(50, parseInt(body.topN, 10) || 0));
    if (!/^[0-9]+(\.[0-9]+)?$/.test(amount) || !(+amount > 0)) {
      return res.status(400).json({ ok: false, error: 'bad amount' });
    }
    if (!GD_PAY_TOKENS[token]) return res.status(400).json({ ok: false, error: 'bad token' });
    if (!topN) return res.status(400).json({ ok: false, error: 'bad player count' });
    const cfg = {
      on: true, every, weekday, timeLocal, tz, amount, token, topN,
      nextDueUtc: new Date(gdNextDueUtc(every, weekday, timeLocal, tz, Date.now())).toISOString(),
      updatedBy: who, updatedAt: new Date().toISOString(),
    };
    await upstashPipeline([['SET', 'gd:paytimer', JSON.stringify(cfg)]]);
    const st = await gdTimerState();
    return res.status(200).json({ ok: true, payTimer: st.payTimer, payRun: st.payRun });
  }
  if (body.action === 'stopPayTimer') {
    const out = await upstashPipeline([['GET', 'gd:paytimer']]);
    const cfg = gdParseJson(out[0] && out[0].result) || {};
    cfg.on = false;
    cfg.updatedBy = who;
    cfg.updatedAt = new Date().toISOString();
    await upstashPipeline([['SET', 'gd:paytimer', JSON.stringify(cfg)]]);
    const run = await gdLoadCurrentRun();
    if (run && run.status === 'ready') {
      run.status = 'cancelled';
      await gdSaveRun(run);
    }
    const st = await gdTimerState();
    return res.status(200).json({ ok: true, payTimer: st.payTimer, payRun: st.payRun });
  }
  if (body.action === 'cancelPayRun') {
    const run = await gdLoadCurrentRun();
    if (!run) return res.status(404).json({ ok: false, error: 'no payout waiting' });
    if (run.status !== 'ready') {
      return res.status(409).json({ ok: false, error: 'this payout is already being paid — it cannot be cancelled now' });
    }
    run.status = 'cancelled';
    await gdSaveRun(run);
    const st = await gdTimerState();
    return res.status(200).json({ ok: true, payTimer: st.payTimer, payRun: st.payRun });
  }
  if (body.action === 'recordRunPayout') {
    const periodKey = String(body.periodKey || '');
    const rowWallet = String(body.wallet || '');
    const name = String(body.name || '').trim().replace(/[<>/\\]/g, '').slice(0, 40);
    const amount = String(body.amount || '').trim().slice(0, 24);
    const token = String(body.token || '').trim().replace(/[<>/\\]/g, '').slice(0, 12);
    const txHash = String(body.txHash || '').trim().toUpperCase();
    if (!periodKey) return res.status(400).json({ ok: false, error: 'bad payout run' });
    if (name.length < 1) return res.status(400).json({ ok: false, error: 'bad name' });
    if (!GD_ADDR_RE.test(rowWallet)) return res.status(400).json({ ok: false, error: 'bad wallet' });
    if (!/^[0-9]+(\.[0-9]+)?$/.test(amount)) return res.status(400).json({ ok: false, error: 'bad amount' });
    if (token.length < 1) return res.status(400).json({ ok: false, error: 'bad token' });
    if (!GD_TXHASH_RE.test(txHash)) return res.status(400).json({ ok: false, error: 'bad tx hash' });
    const rOut = await upstashPipeline([['GET', 'gd:payrun:' + periodKey]]);
    const run = gdParseJson(rOut[0] && rOut[0].result);
    if (!run) return res.status(404).json({ ok: false, error: 'payout run not found' });
    run.periodKey = periodKey;
    const row = (run.rows || []).find((r) => r.wallet === rowWallet);
    if (!row) return res.status(400).json({ ok: false, error: 'winner not in this payout' });
    if (row.state === 'sent') {
      /* Already recorded — idempotent: never a double record. */
      return res.status(200).json({ ok: true, alreadyRecorded: true, payRun: run });
    }
    if (row.state !== 'waiting') return res.status(409).json({ ok: false, error: 'this winner cannot be paid from this list' });
    if (String(row.amount) !== amount || String(row.token) !== token) {
      return res.status(400).json({ ok: false, error: 'amount or token does not match the payout list' });
    }
    const rec = JSON.stringify({
      name, wallet: rowWallet, amount, token, txHash,
      note: 'Timer payout ' + periodKey,
      date: new Date().toISOString().slice(0, 10),
    });
    const hOut = await upstashPipeline([['HSETNX', 'gd:payouts', txHash, rec]]);
    if (!hOut[0] || hOut[0].result !== 1) {
      return res.status(409).json({ ok: false, error: 'payout already recorded' });
    }
    row.state = 'sent';
    row.txHash = txHash;
    if (!run.releasedBy) { run.releasedBy = who; run.releasedAt = new Date().toISOString(); }
    const payable = (run.rows || []).filter((r) => r.state !== 'skipped');
    run.status = payable.every((r) => r.state === 'sent') ? 'paid' : 'paying';
    await gdSaveRun(run);
    return res.status(200).json({ ok: true, payRun: run });
  }
  if (body.action === 'restartLeaderboard') {
    const board = body.board === 'all' ? 'all' : 'week';
    const wk = weekKey();
    const boardKey = board === 'all' ? 'gd:all' : `gd:week:${wk}`;
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const archiveKey = board === 'all'
      ? `gd:archive:all:${stamp}`
      : `gd:archive:week:${wk}:${stamp}`;
    const zOut = await upstashPipeline([['ZREVRANGE', boardKey, 0, -1, 'WITHSCORES']]);
    const flat = (zOut[0] && zOut[0].result) || [];
    const rows = pairs(flat);
    const ids = rows.map((r) => r.id);
    let names = {};
    if (ids.length) {
      const nOut = await upstashPipeline([['HMGET', 'gd:names', ...ids]]);
      const vals = (nOut[0] && nOut[0].result) || [];
      ids.forEach((id, i) => { names[id] = vals[i] || null; });
    }
    const archive = {
      board, boardKey, archivedAt: new Date().toISOString(), by: who,
      rows: rows.map((r) => ({ id: r.id, name: names[r.id] || 'Player', score: r.score })),
    };
    const cmds = [['SET', archiveKey, JSON.stringify(archive)]];
    if (ids.length) cmds.push(['ZREM', boardKey, ...ids]);
    await upstashPipeline(cmds);
    return res.status(200).json({ ok: true, board, cleared: rows.length, archiveKey });
  }
  return res.status(400).json({ ok: false, error: 'unknown action' });
}
/* garuda-timer:end */

/* garuda-public:start — Garuda Dash PUBLIC payouts & burns data, folded
   into this router for the same 12-function-cap reason. Reached via
   ?garudapublic=1 (the game page calls /api/luna-games?garudapublic=1
   directly — no vercel.json rewrite needed, same as ?tokenslot=1).
   Serves ONLY what the public strip may show: payout display rows
   (name, amount, token, date, tx hash for the finder link — NEVER a
   winner wallet address) and the burn-wallet address (the page reads
   that wallet's GDEX balance live from the LCD itself; no total is
   stored or served here). No key: nothing sensitive is exposed. */
async function garudaPublicHandler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'method not allowed' });
  if (!process.env.NEONRUSH_UPSTASH_URL || !process.env.NEONRUSH_UPSTASH_TOKEN) {
    return res.status(503).json({ error: 'store not configured' });
  }
  try {
    const out = await upstashPipeline([
      ['HGETALL', 'gd:payouts'],
      ['GET', 'gd:burnwallet'],
    ]);
    const flat = (out[0] && out[0].result) || [];
    const payouts = [];
    for (let i = 0; i + 1 < flat.length; i += 2) {
      try {
        const rec = JSON.parse(flat[i + 1]);
        if (rec && rec.txHash) {
          payouts.push({
            name: rec.name, amount: rec.amount, token: rec.token,
            date: rec.date, txHash: rec.txHash,
          });
        }
      } catch (e) { /* skip corrupt record */ }
    }
    payouts.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
    return res.status(200).json({
      payouts: payouts.slice(0, 20),
      burnWallet: (out[1] && out[1].result) || null,
    });
  } catch (e) {
    console.error('garuda public failed', e && e.message);
    return res.status(502).json({ error: 'store unavailable' });
  }
}
/* garuda-public:end */

/* garuda-edit:start — Garuda Dash LEVEL EDITOR data, folded into this
   router for the same 12-function-cap reason as the blocks above.
   Reached via ?garudaedit=1 (the pages call /api/luna-games?garudaedit=1
   directly — no vercel.json rewrite needed, same as ?garudapublic=1).
   Tom's order (Nov 10): the Garuda team gets the FULL edit — a visual
   level editor in their private admin panel. What is stored here is
   level DATA only (platforms / grounds / patrol enemies / boss numbers
   for the tower levels the game builds in buildLegacy) — never code.
   Per level n (1..40), three records in the same Upstash store:
     gd:edit:pub:<n>   the PUBLISHED override the public game loads
     gd:edit:bak:<n>   the previous published record (one-tap rollback;
                       {data:null} means "previous state was default")
     gd:edit:draft:<n> the admin's saved draft (never served publicly)
   READS of published data are public and read-only. EVERY write — and
   every draft read — requires the same admin credential as the payout
   admin: the GARUDA_ADMIN_KEY fallback or a wallet sign-in session
   token (gdAdminSessionOk — v5: the session's wallet must still be
   the owner or in the effective admin set, re-resolved live; see the
   garuda-admin block). Rotating the env wallet therefore locks the
   editor for that wallet too, exactly like the panel. */
const GD_EDIT_MAX_LEVEL = 40;
function gdEditKey(kind, n) { return 'gd:edit:' + kind + ':' + n; }
function gdEditParseLevel(v) {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= GD_EDIT_MAX_LEVEL ? n : null;
}
/* Strict shape check + normalisation for one level's editor data.
   Returns a clean copy, or null when anything is off — a bad record
   can never reach the game (which ALSO sanitises before applying). */
function gdEditValidate(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  const int = (v, lo, hi) => {
    const x = Math.round(Number(v));
    return Number.isFinite(x) && x >= lo && x <= hi ? x : null;
  };
  const triple = (a, xLo, xHi, yLo, yHi, wLo, wHi) => {
    if (!Array.isArray(a) || a.length !== 3) return null;
    const x = int(a[0], xLo, xHi), y = int(a[1], yLo, yHi), w = int(a[2], wLo, wHi);
    return (x === null || y === null || w === null) ? null : [x, y, w];
  };
  if (!Array.isArray(d.grounds) || d.grounds.length < 1 || d.grounds.length > 64) return null;
  const grounds = [];
  for (const g of d.grounds) {
    const t = triple(g, -600, 2600, -2800, 800, 16, 1400);
    if (!t) return null;
    grounds.push(t);
  }
  if (!Array.isArray(d.platforms) || d.platforms.length > 80) return null;
  const platforms = [];
  for (const p of d.platforms) {
    const t = triple(p, -600, 2600, -2800, 800, 16, 600);
    if (!t) return null;
    platforms.push(t);
  }
  if (!Array.isArray(d.walkers) || d.walkers.length > 40) return null;
  const walkers = [];
  for (const w of d.walkers) {
    if (!w || typeof w !== 'object') return null;
    const minX = int(w.minX, -600, 2600), maxX = int(w.maxX, -600, 2600);
    const y = int(w.y, -2800, 800), speed = int(w.speed, 0, 240);
    if (minX === null || maxX === null || y === null || speed === null || maxX <= minX) return null;
    if (w.kind !== 'tiki' && w.kind !== 'brute') return null;
    walkers.push({ minX, maxX, y, speed, kind: w.kind });
  }
  const bossHp = int(d.bossHp, 1, 99);
  const bossSpeed = int(d.bossSpeed, 0, 120);
  if (bossHp === null || bossSpeed === null) return null;
  return { v: 1, grounds, platforms, walkers, bossHp, bossSpeed };
}
async function gdEditAuthorized(req) {
  const auth = (req.headers && req.headers.authorization) || '';
  const got = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!got) return false;
  const want = process.env.GARUDA_ADMIN_KEY || '';
  if (want) {
    const a = Buffer.from(got), b = Buffer.from(want);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) return true;
  }
  return gdAdminSessionOk(got);
}
async function gdEditGet(kind, n) {
  const out = await upstashPipeline([['GET', gdEditKey(kind, n)]]);
  const raw = (out && out[0] && out[0].result) || null;
  if (!raw) return null;
  try {
    const rec = JSON.parse(raw);
    if (!rec || typeof rec !== 'object') return null;
    if (rec.data === null) return { data: null, at: rec.at || null };
    const data = gdEditValidate(rec.data);
    return data ? { data, at: rec.at || null } : null;
  } catch (e) { return null; }
}
async function garudaEditHandler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  if (!process.env.NEONRUSH_UPSTASH_URL || !process.env.NEONRUSH_UPSTASH_TOKEN) {
    return res.status(503).json({ error: 'store not configured' });
  }
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') {
    const lvl = gdEditParseLevel(req.query && req.query.level);
    /* Admin state (published + draft + backup flag): gated. */
    if (req.query && req.query.admin !== undefined) {
      if (!(await gdEditAuthorized(req))) return res.status(401).json({ ok: false, error: 'unauthorized' });
      if (!lvl) return res.status(400).json({ ok: false, error: 'bad level' });
      try {
        const [pub, draft, bak] = await Promise.all([
          gdEditGet('pub', lvl), gdEditGet('draft', lvl), gdEditGet('bak', lvl),
        ]);
        return res.status(200).json({
          ok: true, level: lvl,
          published: pub ? pub.data : null, publishedAt: pub ? pub.at : null,
          draft: draft ? draft.data : null, draftAt: draft ? draft.at : null,
          hasBackup: !!bak,
        });
      } catch (e) {
        console.error('garuda edit admin read failed', e && e.message);
        return res.status(502).json({ error: 'store unavailable' });
      }
    }
    try {
      if (lvl) {
        const pub = await gdEditGet('pub', lvl);
        return res.status(200).json({ ok: true, level: lvl, published: pub ? pub.data : null });
      }
      /* No level: the whole published map in one pipeline (game load). */
      const cmds = [];
      for (let n = 1; n <= GD_EDIT_MAX_LEVEL; n++) cmds.push(['GET', gdEditKey('pub', n)]);
      const out = await upstashPipeline(cmds);
      const published = {};
      for (let n = 1; n <= GD_EDIT_MAX_LEVEL; n++) {
        const raw = (out && out[n - 1] && out[n - 1].result) || null;
        if (!raw) continue;
        try {
          const rec = JSON.parse(raw);
          const data = rec && gdEditValidate(rec.data);
          if (data) published[n] = data;
        } catch (e) { /* skip corrupt record — the game uses its default */ }
      }
      return res.status(200).json({ ok: true, published });
    } catch (e) {
      console.error('garuda edit public read failed', e && e.message);
      return res.status(502).json({ error: 'store unavailable' });
    }
  }
  /* POST: every action is an admin write — session/key gate first. */
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};
  if (!(await gdEditAuthorized(req))) return res.status(401).json({ ok: false, error: 'unauthorized' });
  const lvl = gdEditParseLevel(body.level);
  if (!lvl) return res.status(400).json({ ok: false, error: 'bad level' });
  const now = new Date().toISOString();
  try {
    if (body.action === 'saveDraft') {
      const data = gdEditValidate(body.data);
      if (!data) return res.status(400).json({ ok: false, error: 'bad level data' });
      await upstashPipeline([['SET', gdEditKey('draft', lvl), JSON.stringify({ data, at: now })]]);
      return res.status(200).json({ ok: true, level: lvl, draftAt: now });
    }
    if (body.action === 'publish') {
      const draft = await gdEditGet('draft', lvl);
      if (!draft || !draft.data) return res.status(400).json({ ok: false, error: 'no draft to publish' });
      const cur = await gdEditGet('pub', lvl);
      await upstashPipeline([
        ['SET', gdEditKey('bak', lvl), JSON.stringify({ data: cur ? cur.data : null, at: now })],
        ['SET', gdEditKey('pub', lvl), JSON.stringify({ data: draft.data, at: now })],
        ['DEL', gdEditKey('draft', lvl)],
      ]);
      return res.status(200).json({ ok: true, level: lvl, publishedAt: now });
    }
    if (body.action === 'rollback') {
      const bak = await gdEditGet('bak', lvl);
      if (!bak) return res.status(400).json({ ok: false, error: 'no backup to roll back to' });
      const cmds = [['DEL', gdEditKey('bak', lvl)], ['DEL', gdEditKey('draft', lvl)]];
      if (bak.data) cmds.push(['SET', gdEditKey('pub', lvl), JSON.stringify({ data: bak.data, at: now })]);
      else cmds.push(['DEL', gdEditKey('pub', lvl)]);
      await upstashPipeline(cmds);
      return res.status(200).json({ ok: true, level: lvl, restoredDefault: !bak.data });
    }
    if (body.action === 'reset') {
      const cur = await gdEditGet('pub', lvl);
      await upstashPipeline([
        ['SET', gdEditKey('bak', lvl), JSON.stringify({ data: cur ? cur.data : null, at: now })],
        ['DEL', gdEditKey('pub', lvl)],
        ['DEL', gdEditKey('draft', lvl)],
      ]);
      return res.status(200).json({ ok: true, level: lvl });
    }
    if (body.action === 'discardDraft') {
      await upstashPipeline([['DEL', gdEditKey('draft', lvl)]]);
      return res.status(200).json({ ok: true, level: lvl });
    }
    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('garuda edit write failed', e && e.message);
    return res.status(502).json({ error: 'store unavailable' });
  }
}
/* garuda-edit:end */

/* fx-signal:start — Forex Signal Bot candle relay, folded into this
   router for the same 12-function-cap reason as the relays above.
   Reached via ?fxpair=EURGBP (the bot page calls
   /api/luna-games?fxpair=<PAIR> directly — no vercel.json rewrite
   needed, same as ?tokenslot=1). Why: the bot page
   (client/public/fx-signal-7k9x/) needs 1-minute Forex candles from
   Yahoo Finance, which sends no CORS header; the free CORS proxies
   the page first shipped with failed live (2026-11-08: allOrigins
   "Failed to fetch", every pair stuck UNAVAILABLE, no prices at
   all). This relay fetches Yahoo SERVER-side (no CORS problem) and
   returns trimmed candles only — timestamps plus OHLC, null closes
   dropped, exactly the shape the page's engine consumes.
   Allowlist: the 14 pairs the bot scans — anything else is a 400,
   so the relay can never be used as an open Yahoo proxy. It holds
   no keys, signs nothing, stores nothing, and never logs the
   request. KES/USD passes the allowlist on purpose: its Yahoo feed
   carries only ~20 usable candles/day, and the PAGE's own
   MIN_CANDLES rule marks it unavailable — the relay serves the real
   thin data rather than hiding it. */
const FX_PAIRS = { EURGBP: 1, EURUSD: 1, GBPUSD: 1, USDJPY: 1, AUDCAD: 1, AUDCHF: 1, AUDUSD: 1, CADCHF: 1, CADJPY: 1, CHFJPY: 1, EURTRY: 1, GBPJPY: 1, NZDJPY: 1, KESUSD: 1 };
const FX_UPSTREAM = 'https://query1.finance.yahoo.com/v8/finance/chart/';

export async function fxPairHandler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'method not allowed' });
  const pair = String((req.query && req.query.fxpair) || '').toUpperCase();
  if (!FX_PAIRS[pair]) return res.status(400).json({ error: 'pair not allowed' });
  const url = FX_UPSTREAM + encodeURIComponent(pair + '=X') + '?interval=1m&range=1d';
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 12000);
    const r = await fetch(url, {
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; fx-signal-relay)' },
      signal: ctl.signal,
    });
    clearTimeout(t);
    if (!r.ok) return res.status(502).json({ error: 'price source unavailable (HTTP ' + r.status + ')' });
    const data = await r.json();
    const result = data && data.chart && Array.isArray(data.chart.result) ? data.chart.result[0] : null;
    const q = result && result.indicators && Array.isArray(result.indicators.quote) ? result.indicators.quote[0] : null;
    if (!result || !Array.isArray(result.timestamp) || !q || !Array.isArray(q.close)) {
      return res.status(502).json({ error: 'price source returned no candle data' });
    }
    const candles = [];
    for (let i = 0; i < result.timestamp.length; i++) {
      const c = q.close[i];
      if (c === null || c === undefined) continue;
      candles.push({
        t: result.timestamp[i],
        o: (q.open && q.open[i] != null) ? q.open[i] : c,
        h: (q.high && q.high[i] != null) ? q.high[i] : c,
        l: (q.low && q.low[i] != null) ? q.low[i] : c,
        c,
      });
    }
    if (!candles.length) return res.status(502).json({ error: 'price source returned no candles' });
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=30');
    return res.status(200).json({
      ok: true,
      pair,
      symbol: pair + '=X',
      source: 'Yahoo Finance (site server)',
      fetchedAt: Date.now(),
      regularMarketTime: (result.meta && result.meta.regularMarketTime) || null,
      candles,
    });
  } catch (e) {
    console.error('fx relay failed', pair, e && e.message);
    return res.status(502).json({ error: 'price source unavailable' });
  }
}
/* fx-signal:end */

/* token-slot:start — Pinball Token Slot burn records, folded into this
   router for the same 12-function-cap reason as the Scope counter and
   the RPC relays above. Reached via ?tokenslot=1 (the page calls
   /api/luna-games?tokenslot=1 directly, same-origin — no vercel.json
   rewrite is needed because dispatch here is by query param).
   What this stores: VERIFIED burn payments for the Pinball Token Slot
   (client/public/pinball-token-edition/). A record is written ONLY
   after this handler independently re-verifies the transaction on the
   public Terra Classic LCD — it never trusts the page's word:
     1. tx fetched by hash from the LCD, and tx.code === 0 checked
        FIRST (a failed tx returns events that look like success);
     2. a bank "transfer" event with recipient == the LUNC burn
        address and sender == the claimed wallet;
     3. amount == exactly 100 tokens of the claimed denom
        (100000000 uluna or 100000000 uusd);
     4. the tx memo == a session code this handler issued for that
        wallet+denom within the last 30 minutes (one-time codes, kept
        in tokenslot:session:<code>);
     5. the hash is not already in the used-hash register
        (tokenslot:used) — one hash = one credit, ever.
   Keys (NEONRUSH_* Upstash store, shared pipeline helper above):
     tokenslot:session:<code>  -> JSON {wallet, denom, exp} (30 min)
     tokenslot:used            -> hash field: tx hash -> 1
     tokenslot:burns           -> hash field: tx hash -> JSON record
     tokenslot:total:uluna     -> integer micro-units burned (INCRBY)
     tokenslot:total:uusd      -> integer micro-units burned (INCRBY)
   GET returns the two totals plus the newest burn records (hash,
   wallet, denom, amount, time — every entry carries its own finder
   proof link inputs). The page's burn counter renders ONLY these
   server-verified numbers; nothing unverified is ever displayed.
   POST actions: "session" issues a one-time memo code; "verify"
   submits {hash, wallet, denom} for independent verification.
   This handler holds no keys, signs nothing, and moves no funds —
   it only reads the chain and records what the chain proves. */
const TS_BURN_ADDR = 'terra1sk06e3dyexuq4shw77x3dsv480xv42mq7982q7';
const TS_LCD = 'https://terra-classic-lcd.publicnode.com';
const TS_DENOMS = { uluna: '100000000', uusd: '100000000' };
const TS_MEMO_PREFIX = 'LUNC-DEV-STUDIO-PINBALL-SLOT-';
const TS_SESSION_TTL_SEC = 30 * 60;

function tsNowSec() { return Math.floor(Date.now() / 1000); }

// The full on-chain verification, exported so the QA harness exercises
// the exact code the endpoint runs. Pure with respect to its inputs:
// (txJson from the LCD, {wallet, denom, memo}) -> verdict object.
export function tsVerifyTx(tx, want) {
  if (!tx || typeof tx !== 'object' || !tx.tx_response) {
    return { ok: false, reason: 'tx not found on chain yet' };
  }
  const r = tx.tx_response;
  // code FIRST, always — a failed tx's events look like success.
  if (typeof r.code !== 'number') return { ok: false, reason: 'tx has no code field' };
  if (r.code !== 0) return { ok: false, reason: 'tx failed on chain (code ' + r.code + ')' };
  const body = (tx.tx && tx.tx.body) || {};
  if (body.memo !== want.memo) return { ok: false, reason: 'memo does not match the session code' };
  const msgs = Array.isArray(body.messages) ? body.messages : [];
  const send = msgs.find((m) => m && m['@type'] === '/cosmos.bank.v1beta1.MsgSend');
  if (!send) return { ok: false, reason: 'tx carries no bank send' };
  if (send.from_address !== want.wallet) return { ok: false, reason: 'sender is not the connected wallet' };
  if (send.to_address !== TS_BURN_ADDR) return { ok: false, reason: 'recipient is not the burn address' };
  const amt = (Array.isArray(send.amount) ? send.amount : [])
    .find((a) => a && a.denom === want.denom);
  if (!amt || String(amt.amount) !== TS_DENOMS[want.denom]) {
    return { ok: false, reason: 'amount is not exactly 100 ' + want.denom };
  }
  // The transfer EVENT is the ground truth of what actually moved —
  // check it too, so a crafted message shape can never fake a burn.
  const events = Array.isArray(r.events) ? r.events : [];
  let moved = false;
  for (const ev of events) {
    if (!ev || ev.type !== 'transfer' || !Array.isArray(ev.attributes)) continue;
    const at = {};
    for (const a of ev.attributes) if (a && a.key) at[a.key] = a.value;
    if (at.recipient === TS_BURN_ADDR && at.sender === want.wallet &&
        typeof at.amount === 'string' &&
        at.amount.split(',').some((p) => p === TS_DENOMS[want.denom] + want.denom)) {
      moved = true; break;
    }
  }
  if (!moved) return { ok: false, reason: 'no matching transfer event on chain' };
  return { ok: true, height: r.height || null, timestamp: r.timestamp || null };
}

async function tsFetchTx(hash) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch(TS_LCD + '/cosmos/tx/v1beta1/txs/' + encodeURIComponent(hash), { signal: ctl.signal });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('LCD ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

export async function tokenSlotHandler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'method not allowed' });
  }
  if (!process.env.NEONRUSH_UPSTASH_URL || !process.env.NEONRUSH_UPSTASH_TOKEN) {
    return res.status(500).json({ ok: false, error: 'storage not configured' });
  }
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    try {
      const out = await upstashPipeline([
        ['GET', 'tokenslot:total:uluna'],
        ['GET', 'tokenslot:total:uusd'],
        ['HGETALL', 'tokenslot:burns'],
      ]);
      const micro = (v) => { const n = parseInt(v, 10); return Number.isNaN(n) ? 0 : n; };
      const flat = (out[2] && out[2].result) || [];
      const burns = [];
      for (let i = 0; i + 1 < flat.length; i += 2) {
        try { const rec = JSON.parse(flat[i + 1]); if (rec && rec.hash) burns.push(rec); } catch (e) { /* skip corrupt */ }
      }
      burns.sort((a, b) => (b.ts || 0) - (a.ts || 0));
      return res.status(200).json({
        ok: true,
        totals: { uluna: micro(out[0] && out[0].result), uusd: micro(out[1] && out[1].result) },
        burns: burns.slice(0, 20),
      });
    } catch (e) {
      console.error('token-slot totals read failed', e && e.message);
      return res.status(500).json({ ok: false, error: 'counter unavailable' });
    }
  }

  // POST
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad request' });
  const action = String(body.action || '');

  if (action === 'session') {
    const wallet = String(body.wallet || '');
    const denom = String(body.denom || '');
    if (!/^terra1[a-z0-9]{38}$/.test(wallet)) return res.status(400).json({ ok: false, error: 'bad wallet' });
    if (!TS_DENOMS[denom]) return res.status(400).json({ ok: false, error: 'bad denom' });
    const code = TS_MEMO_PREFIX + crypto.randomBytes(9).toString('hex').toUpperCase();
    const rec = JSON.stringify({ wallet, denom, exp: tsNowSec() + TS_SESSION_TTL_SEC });
    try {
      await upstashPipeline([['SET', 'tokenslot:session:' + code, rec, 'EX', TS_SESSION_TTL_SEC]]);
    } catch (e) {
      console.error('token-slot session write failed', e && e.message);
      return res.status(500).json({ ok: false, error: 'session unavailable' });
    }
    return res.status(200).json({ ok: true, memo: code });
  }

  if (action === 'verify') {
    const hash = String(body.hash || '').toUpperCase();
    const wallet = String(body.wallet || '');
    const denom = String(body.denom || '');
    if (!/^[0-9A-F]{64}$/.test(hash)) return res.status(400).json({ ok: false, error: 'bad hash' });
    if (!/^terra1[a-z0-9]{38}$/.test(wallet)) return res.status(400).json({ ok: false, error: 'bad wallet' });
    if (!TS_DENOMS[denom]) return res.status(400).json({ ok: false, error: 'bad denom' });
    let tx = null;
    try { tx = await tsFetchTx(hash); } catch (e) { /* treated as not-yet below */ }
    if (!tx) return res.status(200).json({ ok: false, pending: true, error: 'tx not on chain yet — still confirming' });
    const memo = (((tx.tx || {}).body || {}).memo) || '';
    // The memo binds this hash to a session THIS handler issued for
    // this wallet+denom. Unknown/expired/replayed codes never credit.
    let sess = null;
    try {
      const sOut = await upstashPipeline([['GET', 'tokenslot:session:' + memo]]);
      if (sOut[0] && sOut[0].result) sess = JSON.parse(sOut[0].result);
    } catch (e) { /* sess stays null */ }
    if (!sess || sess.wallet !== wallet || sess.denom !== denom || !memo.startsWith(TS_MEMO_PREFIX)) {
      return res.status(200).json({ ok: false, error: 'session code not recognised for this payment' });
    }
    const verdict = tsVerifyTx(tx, { wallet, denom, memo });
    if (!verdict.ok) return res.status(200).json({ ok: false, error: verdict.reason });
    const record = JSON.stringify({
      hash, wallet, denom, amount: TS_DENOMS[denom], ts: tsNowSec(),
      height: verdict.height, chainTime: verdict.timestamp,
    });
    try {
      const claim = await upstashPipeline([['HSETNX', 'tokenslot:used', hash, '1']]);
      if (!claim[0] || claim[0].result !== 1) {
        return res.status(200).json({ ok: false, error: 'this payment was already credited' });
      }
      await upstashPipeline([
        ['HSET', 'tokenslot:burns', hash, record],
        ['INCRBY', 'tokenslot:total:' + denom, TS_DENOMS[denom]],
        ['DEL', 'tokenslot:session:' + memo],
      ]);
    } catch (e) {
      console.error('token-slot record write failed', e && e.message);
      return res.status(500).json({ ok: false, error: 'could not record the burn — your burn is on chain; contact the Studio with your tx hash' });
    }
    return res.status(200).json({ ok: true, hash });
  }

  return res.status(400).json({ ok: false, error: 'unknown action' });
}
/* token-slot:end */

/* kava-code:start — KAVA ADMIN PANEL access code, server-side hash.
   The panel (client/public/kava-books-k7x9/) used to carry its access
   code's SHA-256 baked into the page, so changing the code meant a
   redeploy and the code passing through whoever edited the file. Now
   the code's hash lives HERE, in Upstash key kbk:codehash, and the
   owner changes it from inside the unlocked panel — the code itself
   never leaves his browser; only SHA-256 hashes (of the code, trimmed
   + upper-cased — the normalisation the page has always used) travel.
   Reached via /api/luna-games?kavacode=1 directly (no vercel.json
   rewrite needed, same as ?garudasettings=). The stored hash is
   NEVER returned: GET answers only {set: bool} and POST
   kavaCodeCheck only {ok: bool}.
   Bootstrap: while kbk:codehash is unset, KBK_BOOTSTRAP_HASH below —
   the hash that shipped baked into the page — is the valid code, so
   the panel keeps working until the owner's first in-panel change.
   After that first set the stored hash alone rules and the bootstrap
   stops working.
   Brute-force rail: failed code attempts are counted per client IP
   (the IP is itself hashed into the counter key name, so no raw IPs
   are stored); 8 failures inside a 15-minute window lock that IP out
   of BOTH actions for 15 minutes, and any success clears its
   counter. It holds no keys, signs nothing, moves no funds. */
const KBK_CODE_KEY = 'kbk:codehash';
const KBK_BOOTSTRAP_HASH = 'bf8015e0382709b50393a46ad4b6feb150b192bdb26684f7f42a8edc015035a5';
const KBK_MAX_FAILS = 8;
const KBK_FAIL_WINDOW_SEC = 15 * 60;
const KBK_LOCKOUT_SEC = 15 * 60;

function kbkIsHash(v) { return typeof v === 'string' && /^[0-9a-f]{64}$/.test(v); }

function kbkHashEq(a, b) {
  const ba = Buffer.from(String(a)), bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

function kbkIpTag(req) {
  const xff = String((req.headers && req.headers['x-forwarded-for']) || '');
  const ip = xff.split(',')[0].trim() || (req.socket && req.socket.remoteAddress) || 'unknown';
  return crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16);
}

async function kbkEffectiveHash() {
  const out = await upstashPipeline([['GET', KBK_CODE_KEY]]);
  const v = out[0] && out[0].result;
  return kbkIsHash(v) ? v : KBK_BOOTSTRAP_HASH;
}

async function kbkLockState(tag) {
  const out = await upstashPipeline([['GET', 'kbk:lock:' + tag], ['TTL', 'kbk:lock:' + tag]]);
  const locked = !!(out[0] && out[0].result);
  const ttl = out[1] && typeof out[1].result === 'number' && out[1].result > 0 ? out[1].result : KBK_LOCKOUT_SEC;
  return { locked, retryAfterSec: locked ? ttl : 0 };
}

/* Record one failed attempt; returns true when this failure tripped
   the lockout. */
async function kbkRecordFail(tag) {
  const out = await upstashPipeline([['INCR', 'kbk:fail:' + tag]]);
  const n = (out[0] && out[0].result) || 0;
  if (n === 1) {
    try { await upstashPipeline([['EXPIRE', 'kbk:fail:' + tag, KBK_FAIL_WINDOW_SEC]]); } catch (e) { /* window is best-effort */ }
  }
  if (n >= KBK_MAX_FAILS) {
    await upstashPipeline([['SET', 'kbk:lock:' + tag, '1', 'EX', KBK_LOCKOUT_SEC], ['DEL', 'kbk:fail:' + tag]]);
    return true;
  }
  return false;
}

async function kbkClearFails(tag) {
  try { await upstashPipeline([['DEL', 'kbk:fail:' + tag]]); } catch (e) { /* best-effort */ }
}

export async function kavaCodeHandler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'method not allowed' });
  }
  if (!process.env.NEONRUSH_UPSTASH_URL || !process.env.NEONRUSH_UPSTASH_TOKEN) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'storage not configured' });
  }
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    try {
      const out = await upstashPipeline([['GET', KBK_CODE_KEY]]);
      return res.status(200).json({ ok: true, set: kbkIsHash(out[0] && out[0].result) });
    } catch (e) {
      console.error('kava code state read failed', e && e.message);
      return res.status(500).json({ ok: false, unavailable: true, error: 'code service unavailable' });
    }
  }

  // POST
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad request' });
  const action = String(body.action || '');
  const tag = kbkIpTag(req);

  if (action === 'kavaCodeCheck') {
    const hash = String(body.hash || '').toLowerCase();
    if (!kbkIsHash(hash)) return res.status(400).json({ ok: false, error: 'bad hash' });
    try {
      const lock = await kbkLockState(tag);
      if (lock.locked) return res.status(200).json({ ok: false, locked: true, retryAfterSec: lock.retryAfterSec, error: 'too many tries — locked for a bit' });
      const effective = await kbkEffectiveHash();
      if (kbkHashEq(hash, effective)) {
        await kbkClearFails(tag);
        return res.status(200).json({ ok: true });
      }
      const tripped = await kbkRecordFail(tag);
      return res.status(200).json({ ok: false, locked: tripped, error: 'code not right' });
    } catch (e) {
      console.error('kava code check failed', e && e.message);
      return res.status(500).json({ ok: false, unavailable: true, error: 'code service unavailable' });
    }
  }

  if (action === 'kavaCodeSet') {
    const currentHash = String(body.currentHash || '').toLowerCase();
    const newHash = String(body.newHash || '').toLowerCase();
    if (!kbkIsHash(currentHash) || !kbkIsHash(newHash)) {
      return res.status(400).json({ ok: false, error: 'bad hash' });
    }
    try {
      const lock = await kbkLockState(tag);
      if (lock.locked) return res.status(200).json({ ok: false, locked: true, retryAfterSec: lock.retryAfterSec, error: 'too many tries — locked for a bit' });
      const effective = await kbkEffectiveHash();
      if (!kbkHashEq(currentHash, effective)) {
        const tripped = await kbkRecordFail(tag);
        return res.status(200).json({ ok: false, locked: tripped, error: 'current code is not right' });
      }
      await upstashPipeline([['SET', KBK_CODE_KEY, newHash]]);
      await kbkClearFails(tag);
      return res.status(200).json({ ok: true, set: true });
    } catch (e) {
      console.error('kava code set failed', e && e.message);
      return res.status(500).json({ ok: false, unavailable: true, error: 'code service unavailable' });
    }
  }

  return res.status(400).json({ ok: false, error: 'unknown action' });
}
/* kava-code:end */

/* toms-dev:start — TOM'S DEV private workspace (client/public/
   toms-dev/). A full development app: users ("seats") chat with
   "Tom's Dev" — their messages are build requests stored
   server-side, the owner's replies land back in the thread — and
   work from live read-only Launchpad sections (builds, the fee
   wallet, build-tool guides, a Launchpad snapshot). The page
   holds no keys, signs nothing, moves no funds; chain reads are
   public eth_call/eth_getLogs reads.
   Storage: Upstash — request rows are hashes tda:req:<id>
   (fields: id, seatId, text, status, result, created, updated),
   tda:reqs is the newest-first id list, seats are hashes
   tda:seat:<id> (fields: id, name, codehash, tokens, reqs,
   active, created) with tda:seats the newest-first seat list and
   tda:seatbycode:<sha256> mapping a seat's code hash to its seat.
   Access (v2): TWO TIERS. The owner code's SHA-256 lives in
   tda:ownercode; each seat has its OWN code (hash stored on the
   seat row). Only hashes travel (trim + upper-case normalisation,
   same as the panels); stored hashes are NEVER returned: GET
   answers only {ownerSet: bool, partnerSet: bool} (partnerSet =
   at least one active seat exists).
   Tiers: tdaList/tdaNew accept the owner or the seat that owns
   the thread — A SEAT SEES ONLY ITS OWN ROWS; the owner sees all.
   tdaStatus/tdaDone, every code change (tdaCodeSet / tdaRotate)
   and every seat action (tdaSeat*) are OWNER ONLY: a seat code
   presented for an owner action gets a plain "owner code
   required", never data. Rows written before seats existed have
   no seatId and belong to the owner view only.
   Setup order is enforced server-side: the owner code must be
   SET before any seat can be created (the bootstrap seat alone
   cannot create seats).
   Bootstrap: while NO owner code is stored, TDA_BOOTSTRAP_HASH
   below — the SHA-256 of the starter code — counts
   as the owner seat, so the owner can open the page and set the
   real owner code. The moment an owner code is set, the bootstrap
   is dead everywhere. Migration: the v1 single code lived in
   tda:codehash; if set and tda:ownercode is not, that hash IS the
   owner hash (rotating the owner code deletes the legacy key).
   TOKENS: building runs on tokens. Each seat carries a token
   balance set by the owner (create / top-up / adjust). A seat at
   0 cannot post (tdaNew refuses server-side). When the owner
   completes a job via tdaDone with a `tokens` amount, that
   amount is decremented from the seat's balance (clamped at 0) —
   that is the only place usage is recorded, and it is recorded
   by the owner side, by design. (v3: the builder runner
   completes rows through the same tdaFinishRow path — see
   LIVE BUILDER below — so charging stays one code path with
   one idempotency story.)
   REFILL METHODS (Nov 14): a refill is $5 paid in LUNC
   (denom uluna) or in USTC (denom uusd — Terra Classic's
   native stablecoin) to the SAME receiving wallet through
   the SAME wallet stack and the SAME verification: the
   submit names its method, the legs summed are that
   method's denom from the tx's actual sender, and the value
   is read at that token's live price (USTC: CoinPaprika
   ust-terrausd + CoinGecko terrausd, the same cross-check
   discipline as LUNC). The claim key is the tx hash for
   both, so a payment can never credit twice in any mix.
   OWNER-ADDED PROJECTS: the owner can drop a project straight
   into a seat's board (tdaNew with seatId + addProject, owner
   tier only). The row is flagged ownerAdded and titled exactly
   what the owner typed. It is a TRACKING entry: tdaDone on it
   records 0 tokens used and never moves the seat's balance —
   normal seat-posted projects charge as above.
   ENTRY CODES: the owner can also create a seat with ONE PRESS
   (tdaSeatQuickCreate): the SERVER generates a strong code
   (TD-XXXXXX-XXXXXX from an unambiguous alphabet, rejection-
   sampled crypto randomness), stores only its hash, and returns
   the plain code exactly once, in that response — it is never
   retrievable afterwards. A new seat's starting balance is the
   TOKENS PER SEAT setting (tda:settings seatTokens,
   120,000,000 by default). Rotating a
   seat's code can generate a fresh code the same way
   (tdaSeatCode with generate: true).
   SEAT REFILLS (Nov 13 — replaces the earlier per-1,000-LUNC
   top-up rate idea and the short-lived $5/week clock): a
   refill costs $5, paid in LUNC (tdaRenewSubmit). The seat connects a wallet
   on the card and presses one Pay button: the page signs a
   plain bank send from the connected wallet and hands the
   server the resulting hash (the wallet it connected as
   the claimed sender). The server reads the tx itself
   (by-hash on the house Terra Classic LCD — the house FCD
   host's single-tx path 404s, probed 2026-11-13; the
   parser also accepts the FCD amino shape) and requires:
   the tx succeeded, it carries a bank send TO the owner's
   receiving wallet (tda:settings renewWallet), the send's
   ACTUAL sender (read from the tx, never just the claim)
   matches the seat's wallet, and the hash was never
   credited before (tda:renew:used:<txhash>, claimed with
   SET NX only AFTER every check passes, so a refused attempt
   never burns a hash). The LUNC sent is valued at the LIVE
   price at verification time — CoinPaprika primary,
   CoinGecko fallback, the Wallet Scope pair; when both
   answer they must agree within 25% or the check refuses —
   and must be worth at least 95% of the refill price
   (renewPriceUsd, default $5 → $4.75 floor) to absorb price
   wiggle between send and check. A verified payment tops
   the token balance UP TO the seat's share allowance (the
   pool share above) — never above it, never down. Refill
   records live in tda:renew:<id> hashes with tda:renews the
   newest-first list, for the owner's reconciliation list
   (tdaRenewList) — the refill history.
   NO WEEKLY CLOCK (owner ruling, Nov 13): a seat is ACTIVE
   while its token balance is above 0 — dates gate nothing.
   At 0 the seat can still unlock and READ everything, but
   tdaNew refuses server-side ({noTokens: true}) and a
   refill is the way back. The paidThrough field still
   written on seat rows is legacy data from the weekly
   model; nothing reads it.
   WALLET BINDING (anti-race): payments are public on-chain,
   so a hash alone proves nothing about WHICH seat paid. A
   seat's sending wallet is therefore bound to the seat —
   set by the owner (tdaSeatWallet) or by the seat's first
   successful renewal — and afterwards only that wallet's
   sends can renew the seat; a wallet bound to one active
   seat can never renew another.
   NO MEMO (owner order, Nov 13 evening): the paste-a-memo
   card was too confusing, so the payment carries NO memo
   and attribution is the tx's actual sender + the wallet
   binding — the connected wallet pays, its address is what
   the chain shows as the sender, and that is what binds.
   A payment that still carries THIS seat's TD- memo (sent
   the old way) passes as before; a payment carrying a
   DIFFERENT seat's TD- memo can never credit this seat.
   FRESHNESS (review hardening, Nov 13): the payment's
   block time must be within the last 7 days, so a cheap
   payment can't be warehoused against a later price rise.
   Prices are valued at the LOWER of the two house feeds
   when both answer; submits are throttled per seat and
   serialised per seat (a short lock) so concurrent credits
   can't collapse; settings and binding are re-validated on
   fresh reads after the claim, before any credit lands.
   EVERY gated action re-verifies the presented hash server-side;
   there is no session to ride. Brute-force rail mirrors the
   panels': failed attempts counted per client IP (IP hashed into
   the counter key); 8 failures inside 15 minutes lock that IP
   out of ALL tda actions for 15 minutes; any success clears the
   counter. A valid seat code refused at an owner-only action is
   NOT counted as a failure — it is not a guess. */
const TDA_OWNER_KEY = 'tda:ownercode';
const TDA_LEGACY_KEY = 'tda:codehash';
const TDA_BOOTSTRAP_HASH = '133c984e1122da6dc2c291e088d843a06968f9f14b34de5e0f8b99eb876db145';
const TDA_MAX_FAILS = 8;
const TDA_FAIL_WINDOW_SEC = 15 * 60;
const TDA_LOCKOUT_SEC = 15 * 60;
const TDA_LIST_CAP = 50;
const TDA_SEAT_OPEN_CAP = 25;
const TDA_TEXT_MAX = 2000;
const TDA_RESULT_MAX = 4000;
const TDA_NAME_MAX = 40;
/* Token-amount ceiling for parse/validation. Must stay ABOVE
   the tokens-per-seat size (120,000,000 default): at 100,000,000
   the owner's Set exact refused the standard seat size itself
   with 'bad token amount' (audit 2026-11-14). 1e12 leaves the
   full seat range open while still refusing absurd input; it is
   far inside both JS safe integers and Redis HINCRBY range. */
const TDA_TOKENS_MAX = 1000000000000;
const TDA_RENEW_PERIOD_MS = 7 * 24 * 3600 * 1000;
const TDA_RENEW_DEFAULT_USD = 5;
const TDA_RENEW_TOLERANCE = 0.95;
const TDA_RENEW_MAX_AGE_MS = 7 * 24 * 3600 * 1000;
const TDA_RENEW_TRY_MAX = 30;
const TDA_RENEW_TRY_WINDOW_SEC = 10 * 60;
const TDA_PRICE_CACHE_MS = 30 * 1000;
const TDA_TX_LOOKUP = 'https://terra-classic-lcd.publicnode.com/cosmos/tx/v1beta1/txs/';
const TDA_PAPRIKA_LUNC = 'https://api.coinpaprika.com/v1/tickers/luna-terra';
const TDA_GECKO_LUNC = 'https://api.coingecko.com/api/v3/simple/price?ids=terra-luna&vs_currencies=usd';
const TDA_PAPRIKA_USTC = 'https://api.coinpaprika.com/v1/tickers/ust-terrausd';
const TDA_GECKO_USTC = 'https://api.coingecko.com/api/v3/simple/price?ids=terrausd&vs_currencies=usd';
/* LIVE BUILDER (v3, owner ruling Nov 14): a request posted from
   the v3 page (liveBuilder flag) is builder-managed — it flips
   to Building at once with an instant builder reply in the
   thread, and the VM-side builder runner claims it, posts
   progress lines (the row's `plog`, a JSON trail of
   {t, k, m} entries: k = builder | step | reply | note),
   builds web builds, walks guided steps for the rest, and
   completes through the SAME finish path as a human reply
   (tdaFinishRow — idempotent delta charging). Rows posted
   without the flag (the live page) keep the v2 queue
   behaviour exactly. The runner authenticates with its own
   secret: only its SHA-256 lives server-side (tda:buildersecret),
   set while unset (bootstrap) and afterwards only by the
   owner or by presenting the current builder hash (rotation).
   Claims are a lock key (tda:claim:<id>, 15 min, refreshed by
   progress posts) plus a claim-token hash on the row, so a
   crashed runner's work is recoverable, never stuck, and a
   stale runner can never write over a live claim.
   OWNER-ENGLISH (Nov 18 late, owner order): the owner's
   Chat view reads every thread in English. Each row stores
   English renderings beside the seat's own words — textEn
   (the ask), resultEn (the reply), and an `e` on each plog
   trail entry. Writers store the rendering when they write
   the message (runner/server template strings come from the
   same language tables, so they are exact); free seat text
   and rows written before renderings existed are covered by
   the runner's translation sweep (tdaEnSweep / tdaSetEn —
   builder-gated, fill-empty-only, never touches text,
   status or tokens). The seat's own view is unchanged. */
const TDA_CLAIM_TTL_SEC = 15 * 60;
const TDA_CLAIM_STALE_MS = 15 * 60 * 1000;
const TDA_PLOG_CAP = 40;
const TDA_PLOG_MSG_MAX = 300;
const TDA_STEP_MAX = 600;
const TDA_GUIDE_STEPS_MAX = 12;

function tdaIsHash(v) { return typeof v === 'string' && /^[0-9a-f]{64}$/.test(v); }

function tdaHashEq(a, b) {
  const ba = Buffer.from(String(a)), bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

function tdaIpTag(req) {
  /* The lockout key must not be spoofable: the FIRST
     x-forwarded-for entry is whatever the client claims, so we
     key on the LAST entry — the one the platform edge appended
     for the actual connection — falling back to the socket. */
  const xff = String((req.headers && req.headers['x-forwarded-for']) || '');
  const parts = xff.split(',').map(s => s.trim()).filter(Boolean);
  const ip = parts[parts.length - 1] || (req.socket && req.socket.remoteAddress) || 'unknown';
  return crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16);
}

function tdaHashToObj(flat) {
  const o = {};
  if (Array.isArray(flat)) for (let i = 0; i + 1 < flat.length; i += 2) o[flat[i]] = flat[i + 1];
  return o;
}

/* The stored owner hash: tda:ownercode, falling back to the v1
   legacy key (which counts as the owner seat until rotated).
   Only ever compared, never returned. */
async function tdaStoredOwner() {
  const out = await upstashPipeline([['GET', TDA_OWNER_KEY], ['GET', TDA_LEGACY_KEY]]);
  const own = out[0] && out[0].result;
  const leg = out[1] && out[1].result;
  const ownerHash = tdaIsHash(own) ? own : (tdaIsHash(leg) ? leg : null);
  return { ownerHash, ownerSet: !!ownerHash };
}

/* Generated entry codes: TD-XXXXXX-XXXXXX from an unambiguous
   alphabet (no I, L, O, 0 or 1 — 31 symbols). Bytes are
   rejection-sampled (>= 248 discarded) so every symbol is
   equally likely; crypto.randomBytes is the only source. The
   plain code is returned exactly once, by the action that
   generated it; only its SHA-256 is ever stored. */
const TDA_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const TDA_SEAT_TOKENS_DEFAULT = 120000000;

function tdaGenCodePlain() {
  let s = '';
  while (s.length < 12) {
    const bytes = crypto.randomBytes(24);
    for (const b of bytes) {
      if (b >= 248) continue;
      s += TDA_CODE_ALPHABET[b % 31];
      if (s.length === 12) break;
    }
  }
  return 'TD-' + s.slice(0, 6) + '-' + s.slice(6);
}

function tdaCodeHash(plain) {
  return crypto.createHash('sha256').update(String(plain).trim().toUpperCase()).digest('hex');
}

/* Generate a code whose hash collides with nothing live: not
   the owner hash, not the bootstrap, not any seat's code. */
async function tdaFreshGenCode(ownerHash) {
  for (let i = 0; i < 10; i++) {
    const plain = tdaGenCodePlain();
    const hash = tdaCodeHash(plain);
    if (ownerHash && tdaHashEq(hash, ownerHash)) continue;
    if (tdaHashEq(hash, TDA_BOOTSTRAP_HASH)) continue;
    const clash = await upstashPipeline([['GET', 'tda:seatbycode:' + hash]]);
    if (clash[0] && clash[0].result) continue;
    return { plain, hash };
  }
  return null;
}

/* Owner settings (tda:settings hash). TOKEN RULE (owner,
   Nov 13, final): TOKENS PER SEAT is one direct number —
   120,000,000 by default, owner-editable in the panel
   (tdaSettingsSet seatTokens). New seats start at it; a
   verified refill tops a seat UP TO it. No pool, no
   percentages. The owner can still top up / set any seat's
   exact balance afterwards. */
async function tdaGetSettings() {
  const out = await upstashPipeline([['HGETALL', 'tda:settings']]);
  const o = tdaHashToObj(out[0] && out[0].result);
  const rawT = o.seatTokens;
  const parsedT = (rawT === undefined || rawT === '') ? null : tdaParseTokens(rawT, null);
  const seatTokens = (parsedT !== null && parsedT > 0) ? parsedT : TDA_SEAT_TOKENS_DEFAULT;
  const renewWallet = tdaTerraAddr(o.renewWallet || '') ? String(o.renewWallet).trim().toLowerCase() : null;
  const priceRaw = Number(o.renewPriceUsd);
  const renewPriceUsd = (Number.isFinite(priceRaw) && priceRaw > 0 && priceRaw <= 1000) ? priceRaw : TDA_RENEW_DEFAULT_USD;
  return {
    seatTokens,
    renewWallet,
    renewPriceUsd,
    renewSet: !!renewWallet,
  };
}

function tdaTerraAddr(v) {
  return /^terra1[a-z0-9]{38}$/.test(String(v || '').trim().toLowerCase());
}

/* Strict form for OWNER-ENTERED wallets: the shape check plus
   the bech32 checksum (BIP-173 polymod). A bad-checksum wallet
   saved into the settings would silently brick every renewal
   (no real payment can ever match it), so owner entries must
   be real addresses. The seat's pasted SENDER keeps the shape
   check only — there the exact on-chain leg match is the real
   gate, and on-chain addresses are valid by construction. */
const TDA_BECH32 = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
function tdaBech32Polymod(values) {
  const GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
  let chk = 1;
  for (const v of values) {
    const top = chk >> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ v;
    for (let i = 0; i < 5; i++) if ((top >> i) & 1) chk ^= GEN[i];
  }
  return chk;
}
function tdaTerraAddrStrict(v) {
  const a = String(v || '').trim().toLowerCase();
  if (!tdaTerraAddr(a)) return false;
  const pos = a.lastIndexOf('1');
  const hrp = a.slice(0, pos), data = a.slice(pos + 1);
  if (hrp !== 'terra' || data.length < 6) return false;
  const vals = [];
  for (let i = 0; i < hrp.length; i++) vals.push(hrp.charCodeAt(i) >> 5);
  vals.push(0);
  for (let i = 0; i < hrp.length; i++) vals.push(hrp.charCodeAt(i) & 31);
  for (const c of data) {
    const idx = TDA_BECH32.indexOf(c);
    if (idx < 0) return false;
    vals.push(idx);
  }
  return tdaBech32Polymod(vals) === 1;
}

/* A seat's renewal memo (TD-<seatId>). No longer required
   on a payment — attribution is the tx's actual sender plus
   the wallet binding — but it still names its seat: a
   payment carrying one seat's memo can never credit
   another, and tdaRenewInfo still hands it out for anyone
   sending the old way. */
function tdaRenewMemo(seatId) {
  return 'TD-' + String(seatId || '').toUpperCase();
}

/* LEGACY (weekly model, retired Nov 13): a seat's
   paid-through instant. Nothing gates on it any more —
   seats are active while their balance is above 0. Kept
   only because seat rows still carry the stored field. */
function tdaSeatPaidThrough(o) {
  const pt = Number(o && o.paidThrough);
  if (Number.isFinite(pt) && pt > 0) return pt;
  const created = Number(o && o.created) || 0;
  return created + TDA_RENEW_PERIOD_MS;
}

function tdaParseUsd(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0 || n > 1000) return null;
  return Math.round(n * 100) / 100;
}

/* Which active seat owns this Terra wallet (binding), or null. */
async function tdaWalletOwnerSeat(wallet) {
  const out = await upstashPipeline([['LRANGE', 'tda:seats', 0, -1]]);
  const ids = (out[0] && out[0].result) || [];
  if (!ids.length) return null;
  const rows = await upstashPipeline(ids.map(id => ['HGETALL', 'tda:seat:' + id]));
  for (const r of rows) {
    const o = tdaHashToObj(r && r.result);
    if (o.id && String(o.active) === '1' && String(o.wallet || '') === wallet) return String(o.id);
  }
  return null;
}

async function tdaFetchJson(url, timeoutMs) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs || 10000);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': 'toms-dev' } });
    if (!r || !r.ok) throw new Error('http ' + (r ? r.status : 'none'));
    return await r.json();
  } finally { clearTimeout(t); }
}

/* The LIVE LUNC/USD price at verification time — the house
   path Wallet Scope uses: CoinPaprika primary, CoinGecko
   fallback. Both are read when both answer, and they must
   agree within 25%: a wild disagreement means a feed is
   broken or manipulated, and the honest move is to refuse
   the check (the seat's payment is untouched and can be
   re-checked), never to credit off a bad price. When both
   answer, payments are valued at the LOWER of the two — the
   conservative side for accepting money — so a feed quoting
   high can never inflate a payment past the floor. A
   successful read is cached for 30 s (the renewal submit
   path is also throttled per seat), so seat traffic can't
   burn the price APIs' quota. Returns {usd, source} or null
   when no trustworthy price exists. */
let tdaPriceCache = null;
async function tdaLuncPrice() {
  if (tdaPriceCache && (Date.now() - tdaPriceCache.at) < TDA_PRICE_CACHE_MS) return tdaPriceCache.val;
  const read = async (url, pick) => {
    try { const v = pick(await tdaFetchJson(url, 8000)); return (Number.isFinite(v) && v > 0) ? v : null; }
    catch (e) { return null; }
  };
  const [p, g] = await Promise.all([
    read(TDA_PAPRIKA_LUNC, j => j && j.quotes && j.quotes.USD && Number(j.quotes.USD.price)),
    read(TDA_GECKO_LUNC, j => j && j['terra-luna'] && Number(j['terra-luna'].usd)),
  ]);
  let val = null;
  if (p && g) {
    if (Math.abs(p - g) / Math.min(p, g) > 0.25) return null;
    val = { usd: Math.min(p, g), source: 'cross-checked' };
  }
  else if (p) val = { usd: p, source: 'coinpaprika' };
  else if (g) val = { usd: g, source: 'coingecko' };
  if (val) tdaPriceCache = { at: Date.now(), val };
  return val;
}

/* The LIVE USTC/USD price — the same cross-checked route as
   LUNC (CoinPaprika primary, CoinGecko fallback, 25%
   agreement rule, lower-of-two valuation, 30 s cache), so a
   USTC refill is worth what it claims to be worth before it
   credits anyone. */
let tdaUstcPriceCache = null;
async function tdaUstcPrice() {
  if (tdaUstcPriceCache && (Date.now() - tdaUstcPriceCache.at) < TDA_PRICE_CACHE_MS) return tdaUstcPriceCache.val;
  const read = async (url, pick) => {
    try { const v = pick(await tdaFetchJson(url, 8000)); return (Number.isFinite(v) && v > 0) ? v : null; }
    catch (e) { return null; }
  };
  const [p, g] = await Promise.all([
    read(TDA_PAPRIKA_USTC, j => j && j.quotes && j.quotes.USD && Number(j.quotes.USD.price)),
    read(TDA_GECKO_USTC, j => j && j['terrausd'] && Number(j['terrausd'].usd)),
  ]);
  let val = null;
  if (p && g) {
    if (Math.abs(p - g) / Math.min(p, g) > 0.25) return null;
    val = { usd: Math.min(p, g), source: 'cross-checked' };
  }
  else if (p) val = { usd: p, source: 'coinpaprika' };
  else if (g) val = { usd: g, source: 'coingecko' };
  if (val) tdaUstcPriceCache = { at: Date.now(), val };
  return val;
}

/* Read one transaction by hash from the house LCD and reduce
   it to the facts a renewal needs: did it succeed, and its
   bank-send legs (from, to, uluna + uusd as BigInt — amounts
   exceed float precision at the top end; both refill denoms
   are collected so one read serves either method). The FCD
   amino shape is accepted too, in case the lookup host ever
   serves it. Returns {found:false} for a hash the chain
   doesn't know (or an unreachable reader — the seat is told
   to retry, and nothing is claimed or credited either way). */
async function tdaLookupTx(txhash) {
  let j = null;
  try { j = await tdaFetchJson(TDA_TX_LOOKUP + txhash, 10000); }
  catch (e) { return { found: false }; }
  const sends = [];
  const pushLegs = (msgs, typeOf, valOf) => {
    for (const m of msgs || []) {
      if (!m || !String(typeOf(m)).endsWith('MsgSend')) continue;
      const v = valOf(m) || {};
      let tot = 0n, totU = 0n;
      for (const c of (v.amount || [])) {
        if (c && c.denom === 'uluna') { try { tot += BigInt(String(c.amount)); } catch (e) { /* skip bad leg */ } }
        if (c && c.denom === 'uusd') { try { totU += BigInt(String(c.amount)); } catch (e) { /* skip bad leg */ } }
      }
      sends.push({ from: String(v.from_address || ''), to: String(v.to_address || ''), uluna: tot, uusd: totU });
    }
  };
  if (j && j.tx_response) {
    const tr = j.tx_response;
    const code = tr.code === undefined || tr.code === null ? 0 : Number(tr.code);
    pushLegs(((tr.tx || {}).body || {}).messages, m => m['@type'], m => m);
    return { found: true, success: code === 0, sends, timestamp: String(tr.timestamp || ''), memo: String(((tr.tx || {}).body || {}).memo || '') };
  }
  if (j && j.tx && j.tx.value && Array.isArray(j.tx.value.msg)) {
    const code = j.code === undefined || j.code === null ? 0 : Number(j.code);
    pushLegs(j.tx.value.msg, m => m.type, m => m.value);
    return { found: true, success: code === 0, sends, timestamp: String(j.timestamp || ''), memo: String(j.tx.value.memo || '') };
  }
  return { found: false };
}

function tdaPublicSeat(o) {
  return {
    id: String(o.id || ''),
    name: String(o.name || ''),
    tokens: Math.max(0, parseInt(o.tokens, 10) || 0),
    used: Math.max(0, parseInt(o.used, 10) || 0),
    reqs: Math.max(0, parseInt(o.reqs, 10) || 0),
    active: String(o.active) === '1',
    created: Number(o.created) || 0,
    wallet: String(o.wallet || ''),
    lang: String(o.lang || ''),
  };
}

async function tdaGetSeat(seatId) {
  if (!/^s[a-z0-9]{6,24}$/.test(String(seatId || ''))) return null;
  const out = await upstashPipeline([['HGETALL', 'tda:seat:' + seatId]]);
  const o = tdaHashToObj(out[0] && out[0].result);
  return o.id ? o : null;
}

/* Resolve a presented code hash to its seat, or null. A seat
   resolves only while active, and the mapping must agree with
   the hash stored on the seat row itself (a stale mapping left
   by a rotation or removal never resolves). */
async function tdaResolveSeat(hash) {
  const out = await upstashPipeline([['GET', 'tda:seatbycode:' + hash]]);
  const seatId = out[0] && out[0].result;
  if (!seatId) return null;
  const o = await tdaGetSeat(String(seatId));
  if (!o || String(o.active) !== '1') return null;
  if (!tdaHashEq(String(o.codehash || ''), hash)) return null;
  return o;
}

/* Atomically claim a code hash for a seat (SET NX): true when
   the mapping now points at seatId (fresh claim or already
   ours), false when another seat holds it. Closes the
   check-then-write gap where two creates with the same code
   could both pass the clash check. */
async function tdaClaimCode(hash, seatId) {
  const out = await upstashPipeline([['SET', 'tda:seatbycode:' + hash, seatId, 'NX']]);
  if (out[0] && out[0].result) return true;
  const cur = await upstashPipeline([['GET', 'tda:seatbycode:' + hash]]);
  return !!(cur[0] && cur[0].result === seatId);
}

async function tdaAnyActiveSeat() {
  const out = await upstashPipeline([['LRANGE', 'tda:seats', 0, -1]]);
  const ids = (out[0] && out[0].result) || [];
  if (!ids.length) return false;
  const rows = await upstashPipeline(ids.map(id => ['HGETALL', 'tda:seat:' + id]));
  return rows.some(r => {
    const o = tdaHashToObj(r && r.result);
    return o.id && String(o.active) === '1';
  });
}

async function tdaLockState(tag) {
  const out = await upstashPipeline([['GET', 'tda:lock:' + tag], ['TTL', 'tda:lock:' + tag]]);
  const locked = !!(out[0] && out[0].result);
  const ttl = out[1] && typeof out[1].result === 'number' && out[1].result > 0 ? out[1].result : TDA_LOCKOUT_SEC;
  return { locked, retryAfterSec: locked ? ttl : 0 };
}

/* Record one failed attempt; returns true when this failure tripped
   the lockout. */
async function tdaRecordFail(tag) {
  const out = await upstashPipeline([['INCR', 'tda:fail:' + tag]]);
  const n = (out[0] && out[0].result) || 0;
  if (n === 1) {
    try { await upstashPipeline([['EXPIRE', 'tda:fail:' + tag, TDA_FAIL_WINDOW_SEC]]); } catch (e) { /* window is best-effort */ }
  }
  if (n >= TDA_MAX_FAILS) {
    await upstashPipeline([['SET', 'tda:lock:' + tag, '1', 'EX', TDA_LOCKOUT_SEC], ['DEL', 'tda:fail:' + tag]]);
    return true;
  }
  return false;
}

async function tdaClearFails(tag) {
  try { await upstashPipeline([['DEL', 'tda:fail:' + tag]]); } catch (e) { /* best-effort */ }
}

/* Verify a presented code hash for an action. need is 'any'
   (owner or the seat itself) or 'owner'. On success returns
   {tier:'owner'} or {tier:'seat', seat} and clears the fail
   counter. On failure this WRITES the response and returns null:
   a bad hash counts toward the lockout; a REAL seat code at an
   owner-only action is refused plainly ({ownerRequired: true}),
   is NOT counted, and never returns data. */
async function tdaAuthTier(req, res, tag, hash, need) {
  if (!tdaIsHash(hash)) { res.status(400).json({ ok: false, error: 'bad hash' }); return null; }
  const lock = await tdaLockState(tag);
  if (lock.locked) {
    res.status(200).json({ ok: false, locked: true, retryAfterSec: lock.retryAfterSec, error: 'too many tries — locked for a bit' });
    return null;
  }
  const stored = await tdaStoredOwner();
  const isOwner = (stored.ownerHash && tdaHashEq(hash, stored.ownerHash)) ||
    (!stored.ownerHash && tdaHashEq(hash, TDA_BOOTSTRAP_HASH));
  if (isOwner) { await tdaClearFails(tag); return { tier: 'owner' }; }
  const seat = await tdaResolveSeat(hash);
  if (seat) {
    if (need === 'owner') {
      res.status(200).json({ ok: false, ownerRequired: true, error: 'owner code required' });
      return null;
    }
    /* A seat success does NOT clear the fail counter: if it
       did, a seat holder could interleave one valid call every
       few guesses and brute-force the owner code forever
       without ever tripping the lockout. Only the owner's own
       success clears it. A seat's valid calls still WORK while
       its counter is below the lock threshold — the counter
       only bites when it trips. */
    return { tier: 'seat', seat };
  }
  const tripped = await tdaRecordFail(tag);
  res.status(200).json({ ok: false, locked: tripped, error: 'code not right' });
  return null;
}

function tdaPublicReq(o, seatName) {
  const out = {
    id: String(o.id || ''),
    seatId: String(o.seatId || 'owner'),
    seatName: seatName || '',
    text: String(o.text || ''),
    status: ['received', 'building', 'done', 'closed'].includes(o.status) ? o.status : 'received',
    ownerAdded: String(o.ownerAdded || '') === '1',
    closedBy: String(o.closedBy || ''),
    deletedAt: Number(o.deletedAt) || 0,
    result: String(o.result || ''),
    tokensUsed: Math.max(0, parseInt(o.tokensUsed, 10) || 0),
    created: Number(o.created) || 0,
    updated: Number(o.updated) || 0,
  };
  /* Owner-English renderings: stored next to the seat's own
     words (textEn for the ask, resultEn for the reply, `en`
     on each trail entry). The page's owner view prefers
     them; the seat's own view ignores them completely. */
  /* The seat's chosen language, stored on the row at post
     time: the builder runner takes its session language
     from here whenever the row carries one. */
  if (String(o.lang || '')) out.lang = String(o.lang);
  if (String(o.textEn || '')) out.textEn = String(o.textEn);
  if (String(o.resultEn || '')) out.resultEn = String(o.resultEn);
  /* v3 builder trail: only present on builder-managed rows,
     so v2 payloads (and the live page) are untouched. */
  const bs = String(o.buildState || '');
  if (bs) {
    out.buildState = bs;
    out.progress = tdaParsePlog(o.plog).map(e => {
      const p = { t: e.t, kind: e.k, msg: e.m };
      if (e.e) p.en = e.e;
      return p;
    });
    if (String(o.flagged || '') === '1') out.flagged = true;
  }
  return out;
}

/* The progress trail on a builder-managed row: a JSON array
   of {t, k, m} entries (k: builder | step | reply | note),
   newest last, capped so a chatty build can't bloat the row.
   Parsing is defensive — a corrupt trail reads as empty,
   never as a crash. */
function tdaParsePlog(raw) {
  /* Storage shape {t, k, m} — kept identical on the way out
     so a parse + rewrite round-trip never loses entries. */
  try {
    const a = JSON.parse(String(raw || ''));
    if (!Array.isArray(a)) return [];
    return a.filter(e => e && typeof e === 'object' && typeof e.m === 'string')
      .map(e => {
        const o = { t: Number(e.t) || 0, k: ['builder', 'step', 'reply', 'note'].includes(e.k) ? e.k : 'builder', m: e.m };
        /* Owner-English rendering of this entry, when one is
           stored — the owner's view reads it, the seat's view
           never does. */
        if (typeof e.e === 'string' && e.e) o.e = e.e.slice(0, TDA_STEP_MAX);
        return o;
      });
  } catch (e) { return []; }
}
function tdaPlogJson(existingRaw, entries) {
  const a = tdaParsePlog(existingRaw);
  for (const e of entries) {
    const cap = e.k === 'step' ? TDA_STEP_MAX : TDA_PLOG_MSG_MAX;
    const ent = { t: Date.now(), k: e.k, m: String(e.m || '').slice(0, cap) };
    if (typeof e.e === 'string' && e.e) ent.e = e.e.slice(0, cap);
    a.push(ent);
  }
  while (a.length > TDA_PLOG_CAP) a.shift();
  return JSON.stringify(a);
}
/* Set English renderings on EXISTING trail entries (by
   parsed index) without touching their text — the runner's
   owner-English sweep/backfill path. Only empty slots are
   filled: the first rendering stored wins, so a re-run can
   never rewrite what the owner already read. */
function tdaPlogSetEn(raw, plogEn) {
  const a = tdaParsePlog(raw);
  let n = 0;
  for (const p of (Array.isArray(plogEn) ? plogEn : [])) {
    const i = Number(p && p.i);
    const e = String((p && p.e) || '').trim();
    if (!Number.isInteger(i) || i < 0 || i >= a.length || !e) continue;
    if (a[i].e) continue;
    a[i].e = e.slice(0, a[i].k === 'step' ? TDA_STEP_MAX : TDA_PLOG_MSG_MAX);
    n++;
  }
  return { json: JSON.stringify(a.slice(-TDA_PLOG_CAP)), set: n };
}

/* Complete a request row: write the reply + the charged
   figure, then settle the seat's balance by the DELTA
   between the new figure and what the row already charged —
   so completing twice (double-tap, client retry, a runner
   re-finishing after a crash) charges exactly once, and
   editing a done row's figure settles the difference either
   way. A positive delta deducts at most the actual balance
   (the lifetime `used` counter rises by what was REALLY
   deducted); a negative delta refunds at most what the seat
   has ever used. Owner-added tracking rows never charge.
   Shared by tdaDone (owner) and tdaBuildDone (the runner) so
   there is exactly one charging code path. Returns the
   seat's balance after, or null for the owner's own rows. */
async function tdaFinishRow(existing, result, used, resultEn) {
  if (String(existing.ownerAdded || '') === '1') used = 0;
  const id = String(existing.id);
  const now = String(Date.now());
  const seatId = String(existing.seatId || 'owner');
  const prevCharged = parseInt(existing.tokensUsed, 10) || 0;
  const delta = used - prevCharged;
  let tokensLeft = null;
  let applied = 0;
  let seat = null;
  if (seatId !== 'owner') {
    seat = await tdaGetSeat(seatId);
    if (seat) {
      const bal = Math.max(0, parseInt(seat.tokens, 10) || 0);
      const usedBefore = Math.max(0, parseInt(seat.used, 10) || 0);
      if (delta > 0) applied = Math.min(delta, bal);
      else if (delta < 0) applied = -Math.min(-delta, usedBefore);
      tokensLeft = bal - applied;
    }
  }
  /* The row records what the seat was ACTUALLY charged for
     it in total (previous charge + the applied delta, after
     the balance clamp) — so the thread's "used X tokens" is
     always the truth, never a list price the seat didn't pay. */
  const chargedTotal = prevCharged + applied;
  const finishSet = ['HSET', 'tda:req:' + id, 'status', 'done', 'result', result, 'tokensUsed', String(chargedTotal), 'updated', now];
  /* The English rendering of the reply rides along when the
     caller composed one (template strings are exact from the
     language tables; free text is swept in later). */
  if (typeof resultEn === 'string' && resultEn) finishSet.push('resultEn', resultEn.slice(0, TDA_RESULT_MAX));
  const cmds = [finishSet];
  if (seat && applied !== 0) {
    const usedBefore = Math.max(0, parseInt(seat.used, 10) || 0);
    cmds.push(['HSET', 'tda:seat:' + seatId, 'tokens', String(tokensLeft), 'used', String(usedBefore + applied)]);
  }
  await upstashPipeline(cmds);
  return tokensLeft;
}

/* Builder-runner gate: the presented hash must be the SHA-256
   of the runner secret whose hash is stored server-side.
   Failures ride the same per-IP brute-force rail as code
   guesses. Returns true when the caller is the runner. */
async function tdaBuilderGate(req, res, tag, body) {
  const lock = await tdaLockState(tag);
  if (lock.locked) {
    res.status(200).json({ ok: false, locked: true, retryAfterSec: lock.retryAfterSec, error: 'too many tries — locked for a bit' });
    return false;
  }
  const out = await upstashPipeline([['GET', 'tda:buildersecret']]);
  const stored = out[0] && out[0].result;
  const bhash = String(body.bhash || '').toLowerCase();
  if (!tdaIsHash(stored || '') || !tdaIsHash(bhash) || !tdaHashEq(bhash, stored)) {
    const tripped = await tdaRecordFail(tag);
    res.status(200).json({ ok: false, locked: tripped, error: 'builder not authorized' });
    return false;
  }
  return true;
}

/* Verify a runner's claim on a row: the claim lock must still
   hold the presented token AND the row must carry that
   token's hash (so a lock that expired and was re-taken by
   another runner can never be written through by the stale
   holder). Returns the row object, or null. */
async function tdaClaimCheck(id, claimToken) {
  if (!/^[0-9a-f]{48}$/.test(String(claimToken || ''))) return null;
  const out = await upstashPipeline([['GET', 'tda:claim:' + id], ['HGETALL', 'tda:req:' + id]]);
  const lockTok = out[0] && out[0].result;
  const row = tdaHashToObj(out[1] && out[1].result);
  if (!row.id || lockTok !== claimToken) return null;
  const want = crypto.createHash('sha256').update(String(claimToken)).digest('hex');
  if (!row.claimHash || !tdaHashEq(row.claimHash, want)) return null;
  if (String(row.deletedAt || '')) return null;
  return row;
}

/* Find a seat's open guided-steps row (the builder walked
   the seat into a flow and is waiting for their reply), or
   null. Guided rows are status 'building', buildState
   'guided', and are NOT claim-held while they wait. */
async function tdaFindGuided(seatId) {
  const idsOut = await upstashPipeline([['LRANGE', 'tda:reqs', 0, 199]]);
  const ids = (idsOut[0] && idsOut[0].result) || [];
  if (!ids.length) return null;
  const rows = await upstashPipeline(ids.map(x => ['HGETALL', 'tda:req:' + x]));
  for (const rw of rows) {
    const o = tdaHashToObj(rw && rw.result);
    if (o.id && String(o.seatId || '') === seatId && o.status === 'building' && String(o.buildState || '') === 'guided' && !String(o.deletedAt || '')) return o;
  }
  return null;
}


/* ---------- Tom's Dev i18n (2026-11-19 language fix) ----------
   The agent answers in the language the seat writes in. The
   server owns a few strings of its own — the instant ack on a
   new row, the guide step prefixes / stop / nudge / all-done
   lines, the refuse result — localized here for the app's 18
   shipped languages, from the same tables the builder runner
   uses (builder-runner/lang.mjs). Detection runs on the
   request text itself; the request's language wins. */
const TDA_I18N = {
 "en": {
  "gotIt": "Got it — one moment. I'll post the answer here as soon as it's ready.",
  "stepOf": "Step {n} of {m}",
  "guideIntro": "This one needs a few steps only you can do — I'll walk you through them, one at a time.",
  "guideStop": "No problem — we've stopped there, and nothing was charged for the guide. If you want to pick it up again, just ask and we'll restart the steps.",
  "guideNudge": "No rush — take your time with that step. When it's done, just say \"done\". If you want to stop, say \"stop\".",
  "guideAllDone": "All steps done — nice work, you are set up.",
  "refuseResult": "I can't build that one. Tom's Dev is for clean builds only — no scams, no copycat sites, nothing that impersonates anyone or takes people's keys or money under false pretenses. Nothing was charged. If I've misunderstood your idea, reword it and ask again."
 },
 "es": {
  "gotIt": "Recibido — un momento. Publicaré la respuesta aquí en cuanto esté lista.",
  "stepOf": "Paso {n} de {m}",
  "guideIntro": "Esto necesita unos pasos que solo tú puedes hacer — te guiaré por ellos, uno a la vez.",
  "guideStop": "Sin problema — paramos ahí y no se cobró nada por la guía. Si quieres retomarla, solo pídelo y reiniciamos los pasos.",
  "guideNudge": "Sin prisa — tómate tu tiempo con ese paso. Cuando esté listo, solo di «listo». Si quieres parar, di «alto».",
  "guideAllDone": "Todos los pasos están hechos — buen trabajo, ya quedó configurado.",
  "refuseResult": "No puedo construir eso. Tom's Dev es solo para creaciones limpias: nada de estafas, sitios copia, nada que suplante a nadie ni que tome las claves o el dinero de la gente con engaños. No se cobró nada. Si entendí mal tu idea, dilo de otra manera y pide de nuevo."
 },
 "fr": {
  "gotIt": "Bien reçu — un instant. Je publierai la réponse ici dès qu'elle sera prête.",
  "stepOf": "Étape {n} sur {m}",
  "guideIntro": "Ceci demande quelques étapes que vous seul pouvez faire — je vais vous guider, une à la fois.",
  "guideStop": "Pas de problème — on s'arrête là, et rien n'a été facturé pour le guide. Si vous voulez reprendre, demandez et on recommencera les étapes.",
  "guideNudge": "Pas de précipitation — prenez votre temps pour cette étape. Quand c'est fait, dites simplement «terminé». Pour arrêter, dites «stop».",
  "guideAllDone": "Toutes les étapes sont faites — beau travail, tout est en place.",
  "refuseResult": "Je ne peux pas construire ça. Tom's Dev est réservé aux créations propres — pas d'arnaques, pas de sites copiés, rien qui usurpe l'identité de quelqu'un ou prenne les clés ou l'argent des gens sous de faux prétextes. Rien n'a été facturé. Si j'ai mal compris votre idée, reformulez-la et redemandez."
 },
 "de": {
  "gotIt": "Verstanden — einen Moment. Ich poste die Antwort hier, sobald sie fertig ist.",
  "stepOf": "Schritt {n} von {m}",
  "guideIntro": "Dafür sind ein paar Schritte nötig, die nur du tun kannst — ich führe dich einen nach dem anderen hindurch.",
  "guideStop": "Kein Problem — wir hören hier auf, und für die Anleitung wurde nichts berechnet. Wenn du weitermachen willst, frag einfach, und wir starten die Schritte neu.",
  "guideNudge": "Keine Eile — lass dir für diesen Schritt Zeit. Wenn er fertig ist, sag einfach „fertig“. Wenn du aufhören willst, sag „stopp“.",
  "guideAllDone": "Alle Schritte sind erledigt — gut gemacht, alles ist eingerichtet.",
  "refuseResult": "Das kann ich nicht bauen. Tom's Dev ist nur für saubere Builds — keine Betrügereien, keine kopierten Seiten, nichts, was sich als jemand anderes ausgibt oder unter falschen Versprechen an Schlüssel oder Geld der Leute will. Es wurde nichts berechnet. Wenn ich Ihre Idee falsch verstanden habe, formulieren Sie sie anders und fragen Sie erneut."
 },
 "pt": {
  "gotIt": "Recebido — um momento. Publico a resposta aqui assim que estiver pronta.",
  "stepOf": "Passo {n} de {m}",
  "guideIntro": "Isso precisa de alguns passos que só você pode fazer — vou te guiar por eles, um de cada vez.",
  "guideStop": "Sem problema — paramos aqui e nada foi cobrado pelo guia. Se quiser retomar, é só pedir e reiniciamos os passos.",
  "guideNudge": "Sem pressa — leve o seu tempo nesse passo. Quando terminar, diga apenas «pronto». Se quiser parar, diga «para».",
  "guideAllDone": "Todos os passos foram feitos — bom trabalho, está tudo configurado.",
  "refuseResult": "Não posso construir isso. O Tom's Dev é só para criações limpas — nada de golpes, sites copiados, nada que se passe por outra pessoa ou pegue chaves ou dinheiro das pessoas com falsos pretextos. Nada foi cobrado. Se entendi mal a sua ideia, diga de outra forma e peça de novo."
 },
 "it": {
  "gotIt": "Ricevuto — un momento. Pubblicherò la risposta qui appena sarà pronta.",
  "stepOf": "Passo {n} di {m}",
  "guideIntro": "Servono alcuni passi che puoi fare solo tu — ti guiderò uno alla volta.",
  "guideStop": "Nessun problema — ci fermiamo qui e niente è stato addebitato per la guida. Se vuoi riprendere, basta chiedere e ricominciamo i passi.",
  "guideNudge": "Nessuna fretta — prenditi il tuo tempo per questo passo. Quando è fatto, di' semplicemente «fatto». Se vuoi fermarti, di' «stop».",
  "guideAllDone": "Tutti i passi sono fatti — ottimo lavoro, è tutto configurato.",
  "refuseResult": "Non posso costruirlo. Tom's Dev è solo per creazioni pulite — niente truffe, siti copiati, niente che impersoni qualcuno o prenda chiavi o soldi delle persone con falsi pretesti. Non è stato addebitato nulla. Se ho frainteso la tua idea, riformulala e chiedi di nuovo."
 },
 "nl": {
  "gotIt": "Begrepen — een moment. Ik plaats het antwoord hier zodra het klaar is.",
  "stepOf": "Stap {n} van {m}",
  "guideIntro": "Hiervoor zijn een paar stappen nodig die alleen jij kunt doen — ik begeleid je er één voor één doorheen.",
  "guideStop": "Geen probleem — we stoppen hier, en er is niets in rekening gebracht voor de gids. Als je verder wilt, vraag het gewoon en we herstarten de stappen.",
  "guideNudge": "Geen haast — neem je tijd voor die stap. Als hij klaar is, zeg je gewoon \"klaar\". Wil je stoppen, zeg dan \"stop\".",
  "guideAllDone": "Alle stappen zijn gedaan — goed werk, alles is ingesteld.",
  "refuseResult": "Dat kan ik niet bouwen. Tom's Dev is alleen voor schone builds — geen oplichting, geen gekopieerde sites, niets dat zich voordoet als iemand anders of onder valse voorwendselen aan sleutels of geld van mensen komt. Er is niets in rekening gebracht. Als ik je idee verkeerd heb begrepen, verwoord het anders en vraag het opnieuw."
 },
 "ru": {
  "gotIt": "Понял — минутку. Опубликую ответ здесь, как только он будет готов.",
  "stepOf": "Шаг {n} из {m}",
  "guideIntro": "Для этого нужно несколько шагов, которые можете сделать только вы, — я проведу вас по ним по одному.",
  "guideStop": "Без проблем — остановимся здесь, и за руководство ничего не списано. Если захотите продолжить, просто попросите — и мы начнём шаги заново.",
  "guideNudge": "Не спешите — не торопитесь с этим шагом. Когда будет готово, просто напишите «готово». Если хотите остановиться, напишите «стоп».",
  "guideAllDone": "Все шаги выполнены — отличная работа, всё настроено.",
  "refuseResult": "Я не могу это построить. Tom's Dev — только для чистых сборок: никакого мошенничества, скопированных сайтов, ничего, что выдаёт себя за кого-то другого или под ложным предлогом забирает ключи или деньги людей. Ничего не списано. Если я неправильно понял вашу идею, переформулируйте её и попросите снова."
 },
 "uk": {
  "gotIt": "Зрозумів — хвилинку. Опублікую відповідь тут, щойно вона буде готова.",
  "stepOf": "Крок {n} з {m}",
  "guideIntro": "Для цього потрібно кілька кроків, які можете зробити лише ви, — я проведу вас ними по одному.",
  "guideStop": "Без проблем — зупинимося тут, і за посібник нічого не списано. Якщо захочете продовжити, просто попросіть — і ми почнемо кроки заново.",
  "guideNudge": "Не поспішайте — не кваптеся з цим кроком. Коли буде готово, просто напишіть «готово». Якщо хочете зупинитися, напишіть «стоп».",
  "guideAllDone": "Усі кроки виконано — чудова робота, все налаштовано.",
  "refuseResult": "Я не можу це побудувати. Tom's Dev — лише для чистих збірок: жодного шахрайства, скопійованих сайтів, нічого, що видає себе за когось іншого або під хибним приводом забирає ключі чи гроші людей. Нічого не списано. Якщо я неправильно зрозумів вашу ідею, переформулюйте її та попросіть знову."
 },
 "tr": {
  "gotIt": "Anlaşıldı — bir dakika. Cevap hazır olur olmaz buraya yazacağım.",
  "stepOf": "{m} adımdan {n}. adım",
  "guideIntro": "Bunun için yalnızca sizin yapabileceğiniz birkaç adım gerekiyor — sizi tek tek yönlendireceğim.",
  "guideStop": "Sorun değil — burada durduk ve rehber için ücret alınmadı. Devam etmek isterseniz söylemeniz yeterli, adımları baştan başlatırız.",
  "guideNudge": "Acele yok — o adım için acele etmeyin. Bitince sadece \"tamam\" yazın. Durmak isterseniz \"dur\" yazın.",
  "guideAllDone": "Tüm adımlar bitti — güzel iş, her şey kuruldu.",
  "refuseResult": "Bunu inşa edemem. Tom's Dev yalnızca temiz işler içindir — dolandırıcılık yok, kopya siteler yok, kimseyi taklit eden ya da sahte bahanelerle insanların anahtarlarını veya parasını alan hiçbir şey yok. Hiçbir ücret alınmadı. Fikrinizi yanlış anladıysam başka şekilde anlatıp tekrar isteyin."
 },
 "id": {
  "gotIt": "Siap — sebentar. Saya akan memposting jawabannya di sini begitu siap.",
  "stepOf": "Langkah {n} dari {m}",
  "guideIntro": "Ini butuh beberapa langkah yang hanya bisa Anda lakukan — saya akan memandu Anda satu per satu.",
  "guideStop": "Tidak masalah — kita berhenti di sini, dan tidak ada biaya untuk panduan ini. Jika ingin melanjutkannya lagi, cukup minta dan kita mulai ulang langkahnya.",
  "guideNudge": "Tidak usah buru-buru — luangkan waktu untuk langkah itu. Jika sudah selesai, cukup katakan \"selesai\". Jika ingin berhenti, katakan \"berhenti\".",
  "guideAllDone": "Semua langkah selesai — kerja bagus, semuanya sudah siap.",
  "refuseResult": "Saya tidak bisa membuat yang itu. Tom's Dev hanya untuk karya yang bersih — tanpa penipuan, tanpa situs tiruan, tanpa apa pun yang menyamar sebagai orang lain atau mengambil kunci atau uang orang dengan dalih palsu. Tidak ada biaya yang dikenakan. Jika saya salah paham dengan ide Anda, sampaikan dengan cara lain dan minta lagi."
 },
 "vi": {
  "gotIt": "Đã nhận — một lát. Tôi sẽ đăng câu trả lời ở đây ngay khi sẵn sàng.",
  "stepOf": "Bước {n} trên {m}",
  "guideIntro": "Việc này cần vài bước chỉ bạn mới làm được — tôi sẽ hướng dẫn bạn từng bước một.",
  "guideStop": "Không sao — chúng ta dừng ở đây, và hướng dẫn này không bị tính phí. Nếu bạn muốn tiếp tục lại, chỉ cần yêu cầu và chúng ta sẽ bắt đầu lại các bước.",
  "guideNudge": "Đừng vội — cứ từ từ với bước đó. Khi xong, chỉ cần nói \"xong\". Nếu muốn dừng, hãy nói \"dừng\".",
  "guideAllDone": "Tất cả các bước đã xong — làm tốt lắm, mọi thứ đã được cài đặt.",
  "refuseResult": "Tôi không thể xây dựng cái đó. Tom's Dev chỉ dành cho các bản dựng sạch — không lừa đảo, không trang sao chép, không giả mạo ai hoặc lấy khóa hay tiền của mọi người với lý do giả dối. Không tính phí gì cả. Nếu tôi hiểu sai ý tưởng của bạn, hãy diễn đạt lại và yêu cầu lại."
 },
 "th": {
  "gotIt": "รับทราบ — สักครู่ ฉันจะโพสต์คำตอบที่นี่ทันทีที่พร้อม",
  "stepOf": "ขั้นตอน {n} จาก {m}",
  "guideIntro": "งานนี้ต้องใช้ขั้นตอนบางอย่างที่มีเพียงคุณเท่านั้นที่ทำได้ — ฉันจะแนะนำคุณทีละขั้นตอน",
  "guideStop": "ไม่เป็นไร — เราหยุดตรงนี้ และไม่มีการคิดค่าใช้จ่ายสำหรับคำแนะนำนี้ หากคุณอยากทำต่อ แค่บอกมา แล้วเราจะเริ่มขั้นตอนใหม่",
  "guideNudge": "ไม่ต้องรีบ — ใช้เวลากับขั้นตอนนั้นได้เลย เมื่อเสร็จแล้ว พิมพ์ \"เสร็จแล้ว\" หากต้องการหยุด พิมพ์ \"หยุด\"",
  "guideAllDone": "ทุกขั้นตอนเสร็จแล้ว — ทำได้ดีมาก ทุกอย่างตั้งค่าเรียบร้อย",
  "refuseResult": "ฉันสร้างอันนั้นให้ไม่ได้ Tom's Dev สำหรับงานที่สะอาดเท่านั้น — ไม่มีการหลอกลวง ไม่ทำเว็บเลียนแบบ ไม่แอบอ้างเป็นผู้อื่นหรือหลอกเอาคีย์หรือเงินของใคร ไม่มีการคิดค่าบริการ หากฉันเข้าใจไอเดียของคุณผิด โปรดอธิบายใหม่แล้วขออีกครั้ง"
 },
 "ar": {
  "gotIt": "تم الاستلام — لحظة واحدة. سأنشر الإجابة هنا فور جاهزيتها.",
  "stepOf": "الخطوة {n} من {m}",
  "guideIntro": "هذا يحتاج إلى بعض الخطوات التي لا يمكن لأحد أن يقوم بها سواك — سأرشدك خلالها خطوة بخطوة.",
  "guideStop": "لا مشكلة — توقفنا هنا، ولم يُخصم شيء مقابل الدليل. إذا أردت المتابعة لاحقًا، فقط اطلب وسنعيد بدء الخطوات.",
  "guideNudge": "لا تستعجل — خذ وقتك في تلك الخطوة. عندما تنتهي، اكتب «تم» فقط. وإذا أردت التوقف، اكتب «توقف».",
  "guideAllDone": "اكتملت جميع الخطوات — أحسنت، كل شيء جاهز.",
  "refuseResult": "لا أستطيع بناء ذلك. Tom's Dev مخصص للأعمال النظيفة فقط — لا احتيال، لا مواقع مقلدة، لا شيء ينتحل شخصية أحد أو يأخذ مفاتيح الناس أو أموالهم بذرائع كاذبة. لم يتم خصم أي شيء. إذا أسأت فهم فكرتك، أعد صياغتها واطلب من جديد."
 },
 "hi": {
  "gotIt": "मिल गया — एक क्षण। उत्तर तैयार होते ही मैं उसे यहाँ पोस्ट करूँगा।",
  "stepOf": "{m} में से चरण {n}",
  "guideIntro": "इसके लिए कुछ चरण चाहिए जो केवल आप ही कर सकते हैं — मैं आपको एक-एक करके उनके माध्यम से ले चलूँगा।",
  "guideStop": "कोई बात नहीं — हम यहीं रुक गए, और गाइड के लिए कुछ भी शुल्क नहीं लिया गया। यदि आप फिर से शुरू करना चाहें, तो बस कहें और हम चरण फिर से शुरू कर देंगे।",
  "guideNudge": "कोई जल्दी नहीं — उस चरण के लिए समय लें। जब हो जाए, तो बस \"हो गया\" लिखें। यदि रुकना चाहते हैं, तो \"रुको\" लिखें।",
  "guideAllDone": "सभी चरण पूरे हो गए — बहुत बढ़िया, सब कुछ सेट हो गया है।",
  "refuseResult": "मैं वह नहीं बना सकता। Tom's Dev केवल साफ़ कामों के लिए है — कोई धोखाधड़ी नहीं, कोई नकली साइट नहीं, ऐसा कुछ नहीं जो किसी और का रूप धरे या झूठे बहाने से लोगों की चाबियाँ या पैसे ले। कुछ भी शुल्क नहीं लिया गया। यदि मैं आपका विचार गलत समझा हूँ, तो उसे दूसरे शब्दों में कहकर फिर से पूछें।"
 },
 "zh": {
  "gotIt": "收到——稍等片刻。答案一准备好，我就会发在这里。",
  "stepOf": "第 {n} 步，共 {m} 步",
  "guideIntro": "这件事需要几个只能由您亲自完成的步骤 — 我会一步一步带您完成。",
  "guideStop": "没问题 — 我们就停在这里，本指南不收费。如果您想再继续，只需说一声，我们会重新开始这些步骤。",
  "guideNudge": "不用急——这一步慢慢来。完成时只需说“好了”。如果想停下来，就说“停”。",
  "guideAllDone": "所有步骤都完成了 — 做得好，一切就绪。",
  "refuseResult": "这个我不能建。Tom's Dev 只做干净的构建——不做诈骗、不做仿冒网站、不冒充任何人、不以虚假借口获取他人的密钥或钱财。没有收取任何费用。如果我误解了您的想法，请换个说法再问一次。"
 },
 "ja": {
  "gotIt": "承知しました——少々お待ちください。回答の準備ができ次第、ここに投稿します。",
  "stepOf": "ステップ {n} / {m}",
  "guideIntro": "これにはあなたにしかできないステップがいくつか必要です — 一つずつ案内します。",
  "guideStop": "問題ありません — ここで止めます。ガイドの料金はかかっていません。また続けたいときは声をかけてください。ステップを最初からやり直します。",
  "guideNudge": "急がなくて大丈夫です——そのステップはゆっくりどうぞ。終わったら「できました」とだけ言ってください。やめたい場合は「やめる」と言ってください。",
  "guideAllDone": "すべてのステップが完了しました — お疲れさまでした。セットアップ完了です。",
  "refuseResult": "それは作れません。Tom's Dev はクリーンなビルド専用です——詐欺、コピーサイト、他人になりすますもの、虚偽の口実で人のキーやお金を取るものは作りません。料金は発生していません。私があなたのアイデアを誤解していたら、言い方を変えてもう一度お尋ねください。"
 },
 "ko": {
  "gotIt": "접수했습니다 — 잠시만요. 답변이 준비되는 대로 여기에 올리겠습니다.",
  "stepOf": "{m}단계 중 {n}단계",
  "guideIntro": "이 작업에는 회원님만 할 수 있는 단계가 몇 가지 필요합니다 — 하나씩 안내해 드리겠습니다.",
  "guideStop": "괜찮습니다 — 여기서 멈추며, 가이드 요금은 부과되지 않았습니다. 다시 이어서 하고 싶으시면 말씀만 하세요. 단계를 다시 시작하겠습니다.",
  "guideNudge": "서두르지 마세요 — 그 단계는 천천히 하세요. 끝나면 \"완료\"라고만 하세요. 중단하려면 \"중단\"이라고 하세요.",
  "guideAllDone": "모든 단계가 끝났습니다 — 수고하셨습니다. 모두 설정되었습니다.",
  "refuseResult": "그건 만들 수 없습니다. Tom's Dev는 깨끗한 빌드 전용입니다 — 사기, 모방 사이트, 다른 사람을 사칭하거나 거짓된 구실로 사람들의 키나 돈을 가져가는 것은 만들지 않습니다. 청구된 것은 없습니다. 제가 아이디어를 오해했다면 다르게 표현해서 다시 요청해 주세요."
 }
};
const TDA_GUIDE_WORDS = {
 "es": {
  "done": [
   "listo",
   "hecho",
   "hecha",
   "ya",
   "terminé",
   "termine",
   "siguiente",
   "vale",
   "ok",
   "sí",
   "si",
   "he terminado"
  ],
  "stop": [
   "alto",
   "parar",
   "cancelar",
   "detener",
   "basta",
   "olvídalo",
   "olvidalo"
  ]
 },
 "fr": {
  "done": [
   "terminé",
   "termine",
   "fini",
   "prêt",
   "pret",
   "suivant",
   "fait",
   "ok",
   "oui"
  ],
  "stop": [
   "stop",
   "arrête",
   "arrete",
   "annuler",
   "quitter"
  ]
 },
 "de": {
  "done": [
   "fertig",
   "erledigt",
   "weiter",
   "gemacht",
   "ok",
   "ja"
  ],
  "stop": [
   "stopp",
   "stop",
   "abbrechen",
   "beenden",
   "aufhören",
   "aufhoren"
  ]
 },
 "pt": {
  "done": [
   "pronto",
   "feito",
   "terminei",
   "seguinte",
   "concluído",
   "concluido",
   "ok",
   "sim"
  ],
  "stop": [
   "parar",
   "cancelar",
   "sair",
   "chega"
  ]
 },
 "it": {
  "done": [
   "fatto",
   "finito",
   "pronto",
   "avanti",
   "ok",
   "sì",
   "si"
  ],
  "stop": [
   "stop",
   "ferma",
   "fermati",
   "annulla",
   "basta",
   "esci"
  ]
 },
 "nl": {
  "done": [
   "klaar",
   "gedaan",
   "volgende",
   "af",
   "ok",
   "ja"
  ],
  "stop": [
   "stop",
   "stoppen",
   "annuleren",
   "ophouden"
  ]
 },
 "ru": {
  "done": [
   "готово",
   "сделал",
   "сделала",
   "дальше",
   "ок",
   "окей",
   "да"
  ],
  "stop": [
   "стоп",
   "отмена",
   "хватит",
   "выйти",
   "отбой"
  ]
 },
 "uk": {
  "done": [
   "готово",
   "зробив",
   "зробила",
   "далі",
   "ок",
   "окей",
   "так"
  ],
  "stop": [
   "стоп",
   "скасувати",
   "досить",
   "вийти"
  ]
 },
 "tr": {
  "done": [
   "tamam",
   "bitti",
   "hazır",
   "sonraki",
   "yaptım",
   "evet"
  ],
  "stop": [
   "dur",
   "iptal",
   "bırak",
   "vazgeç",
   "durun"
  ]
 },
 "id": {
  "done": [
   "selesai",
   "sudah",
   "berikutnya",
   "siap",
   "oke",
   "ya"
  ],
  "stop": [
   "berhenti",
   "batal",
   "stop",
   "cukup",
   "hentikan"
  ]
 },
 "vi": {
  "done": [
   "xong",
   "xong rồi",
   "rồi",
   "tiếp theo",
   "ok",
   "sẵn sàng"
  ],
  "stop": [
   "dừng",
   "dừng lại",
   "hủy",
   "thôi"
  ]
 },
 "th": {
  "done": [
   "เสร็จแล้ว",
   "เสร็จ",
   "ต่อไป",
   "ตกลง",
   "พร้อม"
  ],
  "stop": [
   "หยุด",
   "ยกเลิก",
   "พอ"
  ]
 },
 "ar": {
  "done": [
   "تم",
   "انتهيت",
   "التالي",
   "جاهز",
   "نعم",
   "حسنًا"
  ],
  "stop": [
   "توقف",
   "إلغاء",
   "قف",
   "إيقاف",
   "كفى"
  ]
 },
 "hi": {
  "done": [
   "हो गया",
   "हो गया है",
   "अगला",
   "ठीक है",
   "तैयार"
  ],
  "stop": [
   "रुको",
   "रद्द करो",
   "बंद करो",
   "रुक जाओ"
  ]
 },
 "zh": {
  "done": [
   "好了",
   "完成了",
   "下一步",
   "好的",
   "完成"
  ],
  "stop": [
   "停",
   "取消",
   "停止",
   "不要了"
  ]
 },
 "ja": {
  "done": [
   "できました",
   "完了",
   "次へ",
   "はい",
   "終わりました",
   "おわりました"
  ],
  "stop": [
   "やめる",
   "キャンセル",
   "中止",
   "ストップ",
   "やめて"
  ]
 },
 "ko": {
  "done": [
   "완료",
   "다 했어요",
   "다음",
   "네",
   "끝났어요",
   "했어요"
  ],
  "stop": [
   "중단",
   "취소",
   "그만",
   "멈춰",
   "중지"
  ]
 }
};
const TDA_STOPWORDS = {
  es: ['el','la','los','las','un','una','de','del','que','quiero','para','por','con','una','mi','mis','me','te','se','en','es','son','hacer','haz','este','esta','esto','gracias','favor','necesito','puedes','página','pagina','juego','hola'],
  fr: ['le','la','les','un','une','des','de','du','que','je','veux','pour','avec','mon','ma','mes','est','sont','faire','merci','vous','nous','une','page','jeu','bonjour','sil'],
  de: ['der','die','das','ein','eine','und','ich','möchte','mochte','für','fur','mit','mein','meine','ist','sind','machen','bitte','danke','haben','werden','seite','spiel','hallo'],
  pt: ['o','a','os','as','um','uma','de','do','da','que','eu','quero','para','com','meu','minha','é','são','fazer','obrigado','obrigada','por','página','pagina','jogo','olá','ola'],
  it: ['il','lo','la','i','le','un','una','di','che','io','voglio','per','con','mio','mia','è','sono','fare','grazie','prego','pagina','gioco','ciao'],
  nl: ['de','het','een','ik','wil','voor','met','mijn','is','zijn','maken','dank','alsjeblieft','pagina','spel','hallo','graag'],
  ru: ['я','хочу','мне','для','мой','моя','моё','это','что','сделать','сделай','пожалуйста','спасибо','страницу','страница','игру','привет','нужна','нужен'],
  uk: ['я','хочу','мені','для','мій','моя','моє','це','що','зроби','зробити','будь','ласка','дякую','сторінку','сторінка','гру','привіт','потрібна','потрібен'],
  tr: ['bir','ben','için','icin','istiyorum','benim','bu','ne','yap','yapar','misin','lütfen','lutfen','teşekkürler','tesekkurler','sayfa','oyun','merhaba'],
  id: ['saya','aku','ingin','mau','untuk','saya','ini','itu','yang','dan','buat','buatkan','tolong','terima','kasih','halaman','halaman','permainan','halo'],
  vi: ['tôi','toi','muốn','muon','cho','của','cua','một','mot','này','trang','trò','tro','chơi','choi','cảm','cam','ơn','on','xin','chào','chao','làm','lam'],
  th: [], ar: [], hi: [], zh: [], ja: [], ko: [],
};
function tdaDetectLang(text) {
  const t = String(text || '');
  if (!t.trim()) return 'en';
  if (/[぀-ヿ]/.test(t)) return 'ja';
  if (/[가-힯]/.test(t)) return 'ko';
  if (/[฀-๿]/.test(t)) return 'th';
  if (/[ऀ-ॿ]/.test(t)) return 'hi';
  if (/[؀-ۿ]/.test(t)) return 'ar';
  if (/[Ѐ-ӿ]/.test(t)) return /[іїєґІЇЄҐ]/.test(t) ? 'uk' : 'ru';
  if (/[一-鿿]/.test(t)) return 'zh';
  const words = t.toLowerCase().replace(/[^\p{L}\s']/gu, ' ').split(/\s+/).filter(Boolean);
  const set = new Set(words);
  let best = 'en', bestN = 0, secondN = 0;
  for (const lang of Object.keys(TDA_STOPWORDS)) {
    const list = TDA_STOPWORDS[lang];
    if (!list.length) continue;
    let n = 0;
    for (const w of list) if (set.has(w)) n++;
    if (n > bestN) { secondN = bestN; bestN = n; best = lang; }
    else if (n > secondN) secondN = n;
  }
  if (bestN >= 2 && bestN > secondN) return best;
  if (/[ñ¿¡]/.test(t)) return 'es';
  if (/[ãõ]/.test(t)) return 'pt';
  if (/ß/.test(t)) return 'de';
  if (/[ğışİ]/.test(t)) return 'tr';
  if (/[đơư]/.test(t)) return 'vi';
  if (bestN >= 2) return best;
  return 'en';
}
/* The seat's CHOSEN language (the top selector in the app):
   a submitted value counts only when it names a real string
   table; anything else is no choice at all. */
function tdaChosenLang(v) {
  const l = String(v || '').trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(TDA_I18N, l) ? l : '';
}
function TDA_S(lang) {
  const base = TDA_I18N.en;
  const t = TDA_I18N[lang] || {};
  const out = {};
  for (const k of Object.keys(base)) out[k] = (typeof t[k] === 'string' && t[k]) ? t[k] : base[k];
  return out;
}
function tdaFill(tpl, vars) {
  return String(tpl || '').replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] !== undefined ? String(vars[k]) : m));
}
function tdaWordsHit(low, words) {
  if (!words || !words.length) return false;
  const toks = low.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  for (const w of words) {
    if (toks.indexOf(w) >= 0) return true;
    if ((w.indexOf(' ') >= 0 || /[぀-ヿ가-힯฀-๿一-鿿]/.test(w)) && low.indexOf(w) >= 0) return true;
  }
  return false;
}

/* Advance a guided-steps conversation by one seat reply.
   The reply always lands in the trail. "done" (or ok / yes /
   ready / finished) moves to the next step; the last step
   completes the row through the shared finish path at the
   guide's agreed charge. "stop" / "cancel" ends the guide
   with no charge. Anything else gets ONE gentle nudge per
   step — the seat may be mid-step or asking a question, and
   the builder never spams. Returns {finished}. */
async function tdaGuideAdvance(row, text) {
  let steps = [];
  try { const a = JSON.parse(String(row.guideSteps || '')); if (Array.isArray(a)) steps = a.map(s => String(s)); } catch (e) { /* no steps = finish below */ }
  /* The English twin of the steps, stored when the guide was
     created — owner-view renderings for the step entries
     this function appends. Absent on older guides; the
     runner's sweep covers those by translation instead. */
  let stepsEn = [];
  try { const a = JSON.parse(String(row.guideStepsEn || '')); if (Array.isArray(a)) stepsEn = a.map(s => String(s)); } catch (e) { /* no English steps */ }
  const idx = Math.max(0, parseInt(row.guideIdx, 10) || 0);
  const entries = [{ k: 'reply', m: text }];
  const low = text.trim().toLowerCase();
  const now = String(Date.now());
  /* The guide speaks the language the seat started it in
     (stored on the row when the guide was created; rows from
     before the fix fall back to detecting it from the
     original request). Done/stop words work in that language
     AND in English. */
  const glang = String(row.guideLang || '') || tdaDetectLang(row.text || '');
  const gs = TDA_S(glang);
  const gwords = TDA_GUIDE_WORDS[glang] || {};
  if (/\b(stop|cancel|quit)\b/.test(low) || tdaWordsHit(low, gwords.stop)) {
    const result = gs.guideStop;
    await upstashPipeline([['HSET', 'tda:req:' + row.id, 'plog', tdaPlogJson(row.plog, entries), 'buildState', 'done', 'updated', now]]);
    await tdaFinishRow(row, result, 0, glang !== 'en' ? TDA_S('en').guideStop : undefined);
    return { finished: true };
  }
  const doneLike = /^(done|ok|okay|yes|ready|finished|did it|next)[.! ]*$/.test(low) || /\bdone\b/.test(low) || tdaWordsHit(low, gwords.done);
  if (doneLike) {
    const nidx = idx + 1;
    if (nidx >= steps.length) {
      const charge = Math.max(0, parseInt(row.guideCharge, 10) || 0);
      const result = String(row.guideDone || '') || gs.guideAllDone;
      const resultEn = String(row.guideDoneEn || '') || (glang !== 'en' ? TDA_S('en').guideAllDone : '');
      await upstashPipeline([['HSET', 'tda:req:' + row.id, 'plog', tdaPlogJson(row.plog, entries), 'buildState', 'done', 'updated', now]]);
      await tdaFinishRow(row, result, charge, resultEn || undefined);
      return { finished: true };
    }
    const stepEnt = { k: 'step', m: tdaFill(gs.stepOf, { n: nidx + 1, m: steps.length }) + ': ' + steps[nidx] };
    if (stepsEn[nidx]) stepEnt.e = tdaFill(TDA_S('en').stepOf, { n: nidx + 1, m: steps.length }) + ': ' + stepsEn[nidx];
    entries.push(stepEnt);
    await upstashPipeline([['HSET', 'tda:req:' + row.id, 'plog', tdaPlogJson(row.plog, entries), 'guideIdx', String(nidx), 'guideNudged', '', 'updated', now]]);
    return { finished: false };
  }
  if (String(row.guideNudged || '') !== String(idx)) {
    const nudgeEnt = { k: 'builder', m: gs.guideNudge };
    if (glang !== 'en') nudgeEnt.e = TDA_S('en').guideNudge;
    entries.push(nudgeEnt);
    await upstashPipeline([['HSET', 'tda:req:' + row.id, 'plog', tdaPlogJson(row.plog, entries), 'guideNudged', String(idx), 'updated', now]]);
  } else {
    await upstashPipeline([['HSET', 'tda:req:' + row.id, 'plog', tdaPlogJson(row.plog, entries), 'updated', now]]);
  }
  return { finished: false };
}

/* ================= FROG ARENA 2 — NFT SHOP ORDERS =================
   The game page calls /api/luna-games?fa2=1 directly. The shop sells
   Frog Arena Warriors (FAW) NFTs: the buyer picks a warrior + price
   tier in the page, registers an order here (fa2Order — public,
   grants NOTHING), pays LUNC to Goliath's wallet from their own
   wallet with memo `FA2-BUY <ref>`, and reports the tx hash
   (fa2OrderPaid — a claim only). The mint service (builder-runner
   fa2-mint.mjs) verifies every order against the chain itself —
   the tdaRenewSubmit discipline: tx success, bank-send legs read
   from the tx, recipient = Goliath, sender = the order's buyer,
   amount >= the tier, memo exact, <= 7 days old, ref single-use —
   and only then mints. Order state lives at fa2:order:<ref> (JSON),
   newest-first refs at fa2:orders, shop state at fa2:settings
   ({paused, contract}). The pause flag is the shop's Emergency
   Stop: the page checks it on load and before every buy, the mint
   service checks it every pass; unset settings = PAUSED (fail
   closed). Service actions ride the builder-runner gate
   (tdaBuilderGate, body.bhash — the runner's own secret). The endpoint holds no keys and signs
   nothing. */
const FA2_WARRIORS = ['king', 'queen', 'princess', 'ember', 'shadow', 'captain', 'nightblade', 'soldier', 'starknight', 'brawler'];
const FA2_SETTINGS_KEY = 'fa2:settings';
const FA2_ORDER_TTL_SEC = 30 * 24 * 3600;

async function fa2GetSettings() {
  const out = await upstashPipeline([['GET', FA2_SETTINGS_KEY]]);
  let s = null;
  try { s = JSON.parse((out[0] && out[0].result) || 'null'); } catch (e) { s = null; }
  if (!s || typeof s !== 'object') s = {};
  return { paused: s.paused !== false, contract: String(s.contract || '') };
}
async function fa2GetOrder(ref) {
  const out = await upstashPipeline([['GET', 'fa2:order:' + ref]]);
  try { return JSON.parse((out[0] && out[0].result) || 'null'); } catch (e) { return null; }
}
async function fa2SaveOrder(o) {
  await upstashPipeline([['SET', 'fa2:order:' + o.ref, JSON.stringify(o), 'EX', FA2_ORDER_TTL_SEC]]);
}
function fa2PublicOrder(o) {
  if (!o) return null;
  return { ref: o.ref, status: o.status, warrior: o.warrior, tierLunc: Math.round((+o.tierUluna || 0) / 1e6),
    payTx: o.payTx || '', tokenId: o.tokenId || '', mintTx: o.mintTx || '', error: o.error || '' };
}

export async function frogArena2Handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'method not allowed' });
  }
  if (!process.env.NEONRUSH_UPSTASH_URL || !process.env.NEONRUSH_UPSTASH_TOKEN) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'storage not configured' });
  }
  res.setHeader('Cache-Control', 'no-store');
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (req.method === 'GET' || !body || typeof body !== 'object') body = {};
  const action = String(body.action || (req.method === 'GET' ? 'fa2ShopState' : ''));
  try {
    if (action === 'fa2ShopState') {
      const s = await fa2GetSettings();
      return res.status(200).json({ ok: true, paused: s.paused, contract: s.contract });
    }
    if (action === 'fa2ShopSet') {
      if (!(await tdaBuilderGate(req, res, 'fa2shop', body))) return undefined;
      const s = await fa2GetSettings();
      if (body.paused !== undefined) s.paused = !!body.paused;
      if (body.contract !== undefined) {
        const c = String(body.contract || '').trim().toLowerCase();
        if (c && !/^terra1[a-z0-9]{38}([a-z0-9]{20})?$/.test(c)) return res.status(400).json({ ok: false, error: 'bad contract address' });
        s.contract = c;
      }
      await upstashPipeline([['SET', FA2_SETTINGS_KEY, JSON.stringify(s)]]);
      return res.status(200).json({ ok: true, paused: s.paused, contract: s.contract });
    }
    if (action === 'fa2Order') {
      const ref = String(body.ref || '').trim().toLowerCase();
      const buyer = String(body.buyer || '').trim().toLowerCase();
      const warrior = String(body.warrior || '').trim().toLowerCase();
      const tierLunc = Number(body.tierLunc);
      if (!/^[a-z0-9][a-z0-9-]{7,47}$/.test(ref)) return res.status(400).json({ ok: false, error: 'bad order ref' });
      if (!tdaTerraAddr(buyer)) return res.status(400).json({ ok: false, error: 'bad buyer wallet' });
      if (!FA2_WARRIORS.includes(warrior)) return res.status(400).json({ ok: false, error: 'unknown warrior' });
      if (!Number.isInteger(tierLunc) || tierLunc < 1 || tierLunc > 1000000) return res.status(400).json({ ok: false, error: 'bad tier' });
      const existing = await fa2GetOrder(ref);
      if (existing) {
        if (existing.buyer === buyer && existing.warrior === warrior && +existing.tierUluna === tierLunc * 1000000) {
          return res.status(200).json({ ok: true, order: fa2PublicOrder(existing) });
        }
        return res.status(409).json({ ok: false, error: 'that order ref is already used for a different order' });
      }
      const o = { ref, buyer, warrior, tierUluna: tierLunc * 1000000, status: 'awaiting', payTx: '', tokenId: '', mintTx: '', error: '', created: Date.now() };
      await fa2SaveOrder(o);
      await upstashPipeline([['LPUSH', 'fa2:orders', ref], ['LTRIM', 'fa2:orders', 0, 499]]);
      return res.status(200).json({ ok: true, order: fa2PublicOrder(o) });
    }
    if (action === 'fa2OrderPaid') {
      const ref = String(body.ref || '').trim().toLowerCase();
      const txhash = String(body.txHash || '').trim().toUpperCase();
      if (!/^[0-9A-F]{64}$/.test(txhash)) return res.status(400).json({ ok: false, error: 'bad tx hash' });
      const o = await fa2GetOrder(ref);
      if (!o) return res.status(404).json({ ok: false, error: 'order not found' });
      if (o.status === 'awaiting' || o.status === 'paid-claimed') {
        /* the hash is a claim only — the mint service verifies the
           payment from the chain itself, so letting the buyer correct
           a mistyped hash before any mint is safe. */
        o.payTx = txhash; o.status = 'paid-claimed';
        await fa2SaveOrder(o);
      }
      return res.status(200).json({ ok: true, order: fa2PublicOrder(o) });
    }
    if (action === 'fa2OrderStatus') {
      const ref = String(body.ref || '').trim().toLowerCase();
      const o = await fa2GetOrder(ref);
      if (!o) return res.status(404).json({ ok: false, error: 'order not found' });
      return res.status(200).json({ ok: true, order: fa2PublicOrder(o) });
    }
    if (action === 'fa2Orders') {
      if (!(await tdaBuilderGate(req, res, 'fa2shop', body))) return undefined;
      const listOut = await upstashPipeline([['LRANGE', 'fa2:orders', 0, 99]]);
      const refs = (listOut[0] && listOut[0].result) || [];
      const orders = [];
      for (const ref of refs) {
        const o = await fa2GetOrder(ref);
        if (o) orders.push(o);
      }
      return res.status(200).json({ ok: true, orders });
    }
    if (action === 'fa2OrderDone') {
      if (!(await tdaBuilderGate(req, res, 'fa2shop', body))) return undefined;
      const ref = String(body.ref || '').trim().toLowerCase();
      const o = await fa2GetOrder(ref);
      if (!o) return res.status(404).json({ ok: false, error: 'order not found' });
      o.status = 'done'; o.tokenId = String(body.tokenId || ''); o.mintTx = String(body.mintTx || '').toUpperCase(); o.doneAt = Date.now();
      await fa2SaveOrder(o);
      return res.status(200).json({ ok: true, order: fa2PublicOrder(o) });
    }
    if (action === 'fa2OrderFail') {
      if (!(await tdaBuilderGate(req, res, 'fa2shop', body))) return undefined;
      const ref = String(body.ref || '').trim().toLowerCase();
      const o = await fa2GetOrder(ref);
      if (!o) return res.status(404).json({ ok: false, error: 'order not found' });
      if (o.status !== 'done') {
        o.status = 'failed'; o.error = String(body.error || 'payment could not be verified').slice(0, 140);
        await fa2SaveOrder(o);
      }
      return res.status(200).json({ ok: true, order: fa2PublicOrder(o) });
    }
    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('fa2 handler failed', e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}

/* Parse an optional token amount (create / adjust / usage).
   Returns a non-negative integer, or null when malformed. */
function tdaParseTokens(v, fallback) {
  if (v === undefined || v === null || v === '') return fallback;
  const n = Number(v);
  if (!Number.isFinite(n) || Math.floor(n) !== n || n < 0 || n > TDA_TOKENS_MAX) return null;
  return n;
}

export async function tdaHandler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'method not allowed' });
  }
  if (!process.env.NEONRUSH_UPSTASH_URL || !process.env.NEONRUSH_UPSTASH_TOKEN) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'storage not configured' });
  }
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    try {
      const stored = await tdaStoredOwner();
      const partnerSet = await tdaAnyActiveSeat();
      return res.status(200).json({ ok: true, ownerSet: stored.ownerSet, partnerSet });
    } catch (e) {
      console.error('tda state read failed', e && e.message);
      return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
    }
  }

  // POST
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad request' });
  const action = String(body.action || '');
  const tag = tdaIpTag(req);

  try {
    if (action === 'tdaCodeCheck') {
      const auth = await tdaAuthTier(req, res, tag, String(body.hash || '').toLowerCase(), 'any');
      if (!auth) return undefined;
      if (auth.tier === 'owner') return res.status(200).json({ ok: true, tier: 'owner' });
      const s = tdaPublicSeat(auth.seat);
      return res.status(200).json({ ok: true, tier: 'seat', seat: { id: s.id, name: s.name, tokens: s.tokens, used: s.used, wallet: s.wallet } });
    }

    /* Owner-code changes — owner only. tdaCodeSet and tdaRotate
       both rotate the OWNER code (seat codes live on the seats
       and are managed with tdaSeatCode). Rotating deletes the v1
       legacy key so only tda:ownercode rules afterwards. */
    if (action === 'tdaCodeSet' || action === 'tdaRotate') {
      const currentHash = String(body.currentHash || '').toLowerCase();
      const newHash = String(body.newHash || '').toLowerCase();
      if (!tdaIsHash(newHash)) return res.status(400).json({ ok: false, error: 'bad hash' });
      const auth = await tdaAuthTier(req, res, tag, currentHash, 'owner');
      if (!auth) return undefined;
      /* Collision guard (same as every seat-code path): the
         owner code must never BE a seat's code — that would
         silently promote the seat to owner — and never the
         bootstrap hash, which is a publicly known starter. */
      if (tdaHashEq(newHash, TDA_BOOTSTRAP_HASH)) {
        return res.status(200).json({ ok: false, error: 'that code is already in use' });
      }
      const clash = await upstashPipeline([['GET', 'tda:seatbycode:' + newHash]]);
      if (clash[0] && clash[0].result) {
        return res.status(200).json({ ok: false, error: 'that code is already in use' });
      }
      await upstashPipeline([['SET', TDA_OWNER_KEY, newHash], ['DEL', TDA_LEGACY_KEY]]);
      return res.status(200).json({ ok: true, set: true, ownerSet: true });
    }

    if (action === 'tdaSeatCreate') {
      const auth = await tdaAuthTier(req, res, tag, String(body.hash || '').toLowerCase(), 'owner');
      if (!auth) return undefined;
      const stored = await tdaStoredOwner();
      if (!stored.ownerSet) {
        return res.status(200).json({ ok: false, error: 'set the owner code first' });
      }
      const name = String(body.name || '').trim().slice(0, TDA_NAME_MAX);
      if (!name) return res.status(400).json({ ok: false, error: 'seat needs a name' });
      const newHash = String(body.newHash || '').toLowerCase();
      if (!tdaIsHash(newHash)) return res.status(400).json({ ok: false, error: 'bad hash' });
      if (tdaHashEq(newHash, stored.ownerHash) || tdaHashEq(newHash, TDA_BOOTSTRAP_HASH)) {
        return res.status(200).json({ ok: false, error: 'that code is already in use' });
      }
      const clash = await upstashPipeline([['GET', 'tda:seatbycode:' + newHash]]);
      if (clash[0] && clash[0].result) {
        return res.status(200).json({ ok: false, error: 'that code is already in use' });
      }
      /* Starting balance = the pool share (25% of the monthly
         pool, or the 100,000 default) — the owner adjusts the
         balance afterwards with tdaSeatTokens. */
      const settings = await tdaGetSettings();
      const tokens = settings.seatTokens;
      const now = Date.now();
      const id = 's' + now.toString(36) + crypto.randomBytes(4).toString('hex');
      if (!(await tdaClaimCode(newHash, id))) {
        return res.status(200).json({ ok: false, error: 'that code is already in use' });
      }
      await upstashPipeline([
        ['HSET', 'tda:seat:' + id, 'id', id, 'name', name, 'codehash', newHash, 'tokens', String(tokens), 'used', '0', 'reqs', '0', 'active', '1', 'created', String(now), 'paidThrough', String(now + TDA_RENEW_PERIOD_MS)],
        ['LPUSH', 'tda:seats', id],
      ]);
      const seat = tdaPublicSeat({ id, name, tokens: String(tokens), used: '0', reqs: '0', active: '1', created: String(now), paidThrough: String(now + TDA_RENEW_PERIOD_MS) });
      return res.status(200).json({ ok: true, seat });
    }

    /* ONE PRESS: create the next seat with a server-generated
       entry code. The plain code rides back in THIS response
       only — afterwards only its hash exists anywhere. */
    if (action === 'tdaSeatQuickCreate') {
      const auth = await tdaAuthTier(req, res, tag, String(body.hash || '').toLowerCase(), 'owner');
      if (!auth) return undefined;
      const stored = await tdaStoredOwner();
      if (!stored.ownerSet) {
        return res.status(200).json({ ok: false, error: 'set the owner code first' });
      }
      const name = String(body.name || '').trim().slice(0, TDA_NAME_MAX);
      const gen = await tdaFreshGenCode(stored.ownerHash);
      if (!gen) return res.status(500).json({ ok: false, error: 'could not generate a code — try again' });
      const settings = await tdaGetSettings();
      const tokens = settings.seatTokens;
      const now = Date.now();
      const id = 's' + now.toString(36) + crypto.randomBytes(4).toString('hex');
      if (!(await tdaClaimCode(gen.hash, id))) {
        return res.status(500).json({ ok: false, error: 'could not generate a code — try again' });
      }
      await upstashPipeline([
        ['HSET', 'tda:seat:' + id, 'id', id, 'name', name, 'codehash', gen.hash, 'tokens', String(tokens), 'used', '0', 'reqs', '0', 'active', '1', 'created', String(now), 'paidThrough', String(now + TDA_RENEW_PERIOD_MS)],
        ['LPUSH', 'tda:seats', id],
      ]);
      const seat = tdaPublicSeat({ id, name, tokens: String(tokens), used: '0', reqs: '0', active: '1', created: String(now), paidThrough: String(now + TDA_RENEW_PERIOD_MS) });
      return res.status(200).json({ ok: true, seat, code: gen.plain, shownOnce: true });
    }

    /* Owner settings: TOKENS PER SEAT. An empty value clears
       the setting (back to the 120,000,000 default). */
    if (action === 'tdaSettingsSet') {
      const auth = await tdaAuthTier(req, res, tag, String(body.hash || '').toLowerCase(), 'owner');
      if (!auth) return undefined;
      const raw = body.seatTokens;
      if (raw === '' || raw === null || raw === undefined) {
        await upstashPipeline([['HSET', 'tda:settings', 'seatTokens', '']]);
      } else {
        const n = tdaParseTokens(raw, null);
        if (n === null || n <= 0) return res.status(400).json({ ok: false, error: 'bad token amount' });
        await upstashPipeline([['HSET', 'tda:settings', 'seatTokens', String(n)]]);
      }
      const settings = await tdaGetSettings();
      return res.status(200).json({ ok: true, settings });
    }

    if (action === 'tdaSeatList') {
      const auth = await tdaAuthTier(req, res, tag, String(body.hash || '').toLowerCase(), 'owner');
      if (!auth) return undefined;
      const settings = await tdaGetSettings();
      const out = await upstashPipeline([['LRANGE', 'tda:seats', 0, -1]]);
      const ids = (out[0] && out[0].result) || [];
      if (!ids.length) return res.status(200).json({ ok: true, seats: [], settings, ownerSeen: 0 });
      const rows = await upstashPipeline(ids.map(id => ['HGETALL', 'tda:seat:' + id]));
      const seats = rows.map(r => tdaPublicSeat(tdaHashToObj(r && r.result))).filter(s => s.id);
      /* Owner people-list (Nov 18): per-seat last-seen stamps so
         the owner's Chat opens as a by-person inbox with a NEW
         marker per person. Stamps live at tda:ownerseen:<seatId>
         ('owner' covers the owner's own rows); written only by
         tdaSeenMark, owner tier only. */
      const seenRows = await upstashPipeline(seats.map(s => ['GET', 'tda:ownerseen:' + s.id]).concat([['GET', 'tda:ownerseen:owner']]));
      seats.forEach((s, i) => { s.seen = Number((seenRows[i] && seenRows[i].result) || 0) || 0; });
      const ownerSeen = Number((seenRows[seats.length] && seenRows[seats.length].result) || 0) || 0;
      /* Owner people-list (Nov 20): per-seat last activity from the
         request index, so the Chat people list can sort by it and
         show it even for a seat whose rows sit outside the thread
         payload window. Read-only — no seat data is written. */
      const lastBySeat = {};
      const idxOut = await upstashPipeline([['LRANGE', 'tda:reqs', 0, 199]]);
      const idxIds = (idxOut[0] && idxOut[0].result) || [];
      if (idxIds.length) {
        const idxRows = await upstashPipeline(idxIds.map(id => ['HGETALL', 'tda:req:' + id]));
        for (const r of idxRows) {
          const o = tdaHashToObj(r && r.result);
          if (!o.id) continue;
          const sid = String(o.seatId || 'owner');
          const ts = Math.max(Number(o.updated) || 0, Number(o.created) || 0);
          if (ts > (lastBySeat[sid] || 0)) lastBySeat[sid] = ts;
        }
      }
      seats.forEach(s => { s.lastActive = lastBySeat[s.id] || 0; });
      return res.status(200).json({ ok: true, seats, settings, ownerSeen, ownerLast: lastBySeat.owner || 0 });
    }

    if (action === 'tdaSeenMark') {
      const auth = await tdaAuthTier(req, res, tag, String(body.hash || '').toLowerCase(), 'owner');
      if (!auth) return undefined;
      const seatId = String(body.seatId || '');
      if (seatId !== 'owner' && !/^s[a-z0-9]{6,24}$/.test(seatId)) return res.status(400).json({ ok: false, error: 'bad seat' });
      const seen = Date.now();
      await upstashPipeline([['SET', 'tda:ownerseen:' + seatId, String(seen)]]);
      return res.status(200).json({ ok: true, seen });
    }

    if (action === 'tdaSeatCode' || action === 'tdaSeatTokens' || action === 'tdaSeatRemove' || action === 'tdaSeatName' || action === 'tdaSeatWallet') {
      const auth = await tdaAuthTier(req, res, tag, String(body.hash || '').toLowerCase(), 'owner');
      if (!auth) return undefined;
      const seatId = String(body.seatId || '');
      const seat = await tdaGetSeat(seatId);
      if (!seat) return res.status(404).json({ ok: false, error: 'no such seat' });

      if (action === 'tdaSeatRemove') {
        /* Archive, never delete: the seat row and its thread stay
           on record; the code stops resolving at once. */
        await upstashPipeline([
          ['HSET', 'tda:seat:' + seatId, 'active', '0'],
          ['DEL', 'tda:seatbycode:' + String(seat.codehash || '')],
        ]);
        return res.status(200).json({ ok: true, seat: tdaPublicSeat({ ...seat, active: '0' }) });
      }

      if (action === 'tdaSeatName') {
        const name = String(body.name || '').trim().slice(0, TDA_NAME_MAX);
        if (!name) return res.status(400).json({ ok: false, error: 'seat needs a name' });
        await upstashPipeline([['HSET', 'tda:seat:' + seatId, 'name', name]]);
        return res.status(200).json({ ok: true, seat: tdaPublicSeat({ ...seat, name }) });
      }

      if (action === 'tdaSeatWallet') {
        /* The owner binds (or clears) the seat's Terra wallet —
           the only wallet whose sends can renew this seat. An
           empty value clears the binding; the seat's first
           successful renewal binds its wallet again. */
        const wallet = String(body.wallet || '').trim().toLowerCase();
        if (wallet !== '' && !tdaTerraAddrStrict(wallet)) {
          return res.status(400).json({ ok: false, error: 'that wallet address does not look right — check it character by character' });
        }
        if (wallet !== '') {
          const ownerSeat = await tdaWalletOwnerSeat(wallet);
          if (ownerSeat && ownerSeat !== seatId) {
            return res.status(200).json({ ok: false, error: 'that wallet is already on another seat' });
          }
        }
        await upstashPipeline([['HSET', 'tda:seat:' + seatId, 'wallet', wallet]]);
        return res.status(200).json({ ok: true, seat: tdaPublicSeat({ ...seat, wallet }) });
      }

      if (action === 'tdaSeatCode') {
        /* generate: true — the server makes a fresh code and
           returns the plain code ONCE, like quick-create. A
           typed rotation (newHash) never returns a plain code. */
        if (body.generate === true) {
          const stored = await tdaStoredOwner();
          const gen = await tdaFreshGenCode(stored.ownerHash);
          if (!gen) return res.status(500).json({ ok: false, error: 'could not generate a code — try again' });
          if (!(await tdaClaimCode(gen.hash, seatId))) {
            return res.status(500).json({ ok: false, error: 'could not generate a code — try again' });
          }
          await upstashPipeline([
            ['DEL', 'tda:seatbycode:' + String(seat.codehash || '')],
            ['HSET', 'tda:seat:' + seatId, 'codehash', gen.hash],
          ]);
          return res.status(200).json({ ok: true, seat: tdaPublicSeat(seat), code: gen.plain, shownOnce: true });
        }
        const newHash = String(body.newHash || '').toLowerCase();
        if (!tdaIsHash(newHash)) return res.status(400).json({ ok: false, error: 'bad hash' });
        const stored = await tdaStoredOwner();
        if ((stored.ownerHash && tdaHashEq(newHash, stored.ownerHash)) || tdaHashEq(newHash, TDA_BOOTSTRAP_HASH)) {
          return res.status(200).json({ ok: false, error: 'that code is already in use' });
        }
        const clash = await upstashPipeline([['GET', 'tda:seatbycode:' + newHash]]);
        if (clash[0] && clash[0].result && clash[0].result !== seatId) {
          return res.status(200).json({ ok: false, error: 'that code is already in use' });
        }
        if (!(await tdaClaimCode(newHash, seatId))) {
          return res.status(200).json({ ok: false, error: 'that code is already in use' });
        }
        await upstashPipeline([
          ['DEL', 'tda:seatbycode:' + String(seat.codehash || '')],
          ['HSET', 'tda:seat:' + seatId, 'codehash', newHash],
        ]);
        return res.status(200).json({ ok: true, seat: tdaPublicSeat(seat) });
      }

      /* tdaSeatTokens: mode 'set' (exact balance) or 'add'
         (top-up / adjust by a signed amount). Result clamps at 0. */
      const mode = body.mode === 'add' ? 'add' : 'set';
      const amount = tdaParseTokens(body.amount, null);
      if (amount === null && mode === 'set') return res.status(400).json({ ok: false, error: 'bad token amount' });
      if (mode === 'add') {
        const delta = Number(body.amount);
        if (!Number.isFinite(delta) || Math.floor(delta) !== delta || Math.abs(delta) > TDA_TOKENS_MAX) {
          return res.status(400).json({ ok: false, error: 'bad token amount' });
        }
        const out = await upstashPipeline([['HINCRBY', 'tda:seat:' + seatId, 'tokens', delta]]);
        let bal = (out[0] && out[0].result) || 0;
        if (bal < 0) { await upstashPipeline([['HSET', 'tda:seat:' + seatId, 'tokens', '0']]); bal = 0; }
        return res.status(200).json({ ok: true, seat: tdaPublicSeat({ ...seat, tokens: String(bal) }) });
      }
      await upstashPipeline([['HSET', 'tda:seat:' + seatId, 'tokens', String(amount)]]);
      return res.status(200).json({ ok: true, seat: tdaPublicSeat({ ...seat, tokens: String(amount) }) });
    }

    if (action === 'tdaNew') {
      const auth = await tdaAuthTier(req, res, tag, String(body.hash || '').toLowerCase(), 'any');
      if (!auth) return undefined;
      const text = String(body.text || '').trim().slice(0, TDA_TEXT_MAX);
      if (!text) return res.status(400).json({ ok: false, error: 'empty message' });
      /* v3 live builder: only posts carrying the flag (the
         preview page) are builder-managed; everything else
         keeps the exact v2 queue behaviour. */
      const wantBuilder = body.liveBuilder === true;
      /* The language the seat picked in the app's top
         selector, carried on the submission: it governs
         everything the seat sees back (the ack, the
         questionnaire, the replies, the build). Invalid
         values are ignored, never stored. */
      const submittedLang = tdaChosenLang(body.lang);
      /* Send idempotency: the page tags each composed message
         with a client key and reuses it across retries, so a
         flaky network can never post the same message twice
         (no double rows, no double guide advances). */
      const clientKey = (typeof body.clientKey === 'string' && /^[A-Za-z0-9:_-]{8,80}$/.test(body.clientKey)) ? body.clientKey : '';
      const ckSeat = auth.tier === 'seat' ? String(auth.seat.id) : String(body.seatId || 'owner');
      const ckKey = (wantBuilder && clientKey)
        ? 'tda:ck:' + crypto.createHash('sha256').update(ckSeat + '|' + clientKey).digest('hex')
        : '';
      if (ckKey) {
        const seen = await upstashPipeline([['GET', ckKey]]);
        if (seen[0] && seen[0].result) {
          return res.status(200).json({ ok: true, id: String(seen[0].result), deduped: true });
        }
      }
      let seatId = 'owner';
      let ownerAdded = false;
      if (auth.tier === 'seat') {
        /* Add-project is an owner-side control: a seat aiming
           the flag at ANOTHER seat is refused outright. (A
           seat's own posts always land in its own thread —
           the seatId field is ignored for seats below.) */
        if (body.addProject === true && body.seatId && String(body.seatId) !== String(auth.seat.id)) {
          return res.status(200).json({ ok: false, error: 'not your seat — a seat can only add projects to itself' });
        }
        /* No weekly clock: the balance is the only gate.
           At 0 the seat can read everything but cannot post —
           a refill is the way back in. */
        const bal = parseInt(auth.seat.tokens, 10) || 0;
        if (bal <= 0) {
          return res.status(200).json({ ok: false, noTokens: true, error: 'out of tokens — refill to keep building' });
        }
        seatId = String(auth.seat.id);
        /* Guided-steps continuation: if this seat has an open
           guided row, this message is their reply to the
           current step — it advances that conversation and
           never becomes a new request. */
        if (wantBuilder && body.addProject !== true) {
          const grow = await tdaFindGuided(seatId);
          if (grow) {
            if (ckKey) { try { await upstashPipeline([['SET', ckKey, String(grow.id), 'NX', 'EX', 3600]]); } catch (e) { /* best-effort */ } }
            if (submittedLang) { try { await upstashPipeline([['HSET', 'tda:seat:' + seatId, 'lang', submittedLang]]); } catch (e) { /* best-effort */ } }
            const adv = await tdaGuideAdvance(grow, text);
            return res.status(200).json({ ok: true, guided: String(grow.id), finished: adv.finished });
          }
        }
        /* Flood rail: the queue is one shared list, trimmed to
           the newest 200 — a seat that could post without limit
           could push everyone else's rows out of it. A seat may
           hold at most TDA_SEAT_OPEN_CAP unfinished requests;
           finishing jobs (owner-side) frees slots again. */
        const idsOut = await upstashPipeline([['LRANGE', 'tda:reqs', 0, 199]]);
        const ids = (idsOut[0] && idsOut[0].result) || [];
        if (ids.length) {
          const rows = await upstashPipeline(ids.map(x => ['HGETALL', 'tda:req:' + x]));
          let open = 0;
          for (const rw of rows) {
            const o = tdaHashToObj(rw && rw.result);
            /* Open = still in play. Done and seat-finished
               (closed) projects no longer hold a slot. */
            if (o.id && String(o.seatId || '') === seatId && o.status !== 'done' && o.status !== 'closed') open++;
          }
          if (open >= TDA_SEAT_OPEN_CAP) {
            return res.status(200).json({ ok: false, error: 'too many open requests — Tom is working through them; post again once some are done' });
          }
        }
      } else if (body.seatId) {
        /* The owner may post into a seat's thread (or leave the
           seat off for the owner's own thread). With addProject
           the post is a PROJECT on that seat's board, titled
           exactly what the owner typed and flagged ownerAdded —
           a tracking entry that never charges (see tdaDone). */
        const target = await tdaGetSeat(String(body.seatId));
        if (target) {
          seatId = String(target.id);
          if (body.addProject === true) ownerAdded = true;
        }
      }
      /* The owner's own thread can hold a guided conversation
         too (the owner testing a flow); an owner posting into
         a SEAT's thread is talking to that seat, never a guide
         reply. */
      if (wantBuilder && !ownerAdded && auth.tier === 'owner' && !body.seatId) {
        const grow = await tdaFindGuided('owner');
        if (grow) {
          if (ckKey) { try { await upstashPipeline([['SET', ckKey, String(grow.id), 'NX', 'EX', 3600]]); } catch (e) { /* best-effort */ } }
          const adv = await tdaGuideAdvance(grow, text);
          return res.status(200).json({ ok: true, guided: String(grow.id), finished: adv.finished });
        }
      }
      /* One language rule (Tom, Nov 20): the seat's chosen
         language wins — this submission's choice first,
         then the seat's stored choice. Detecting a language
         from the message text is only the fallback for rows
         that carry neither. */
      let chosenLang = submittedLang;
      if (!chosenLang && auth.tier === 'seat') chosenLang = tdaChosenLang(auth.seat.lang);
      if (!chosenLang && seatId !== 'owner') {
        const tgt = await tdaGetSeat(seatId);
        if (tgt) chosenLang = tdaChosenLang(tgt.lang);
      }
      const now = Date.now();
      const id = 'r' + now.toString(36) + crypto.randomBytes(4).toString('hex');
      /* Builder-managed rows are born Building with the
         instant builder reply already in the trail — the seat
         sees the builder answer in the same beat they post,
         before any runner or human touches anything. Tracking
         entries (ownerAdded) are never builder-managed. */
      const builderRow = wantBuilder && !ownerAdded;
      const rowCmd = ['HSET', 'tda:req:' + id, 'id', id, 'seatId', seatId, 'text', text, 'status', builderRow ? 'building' : 'received', 'result', '', 'tokensUsed', '0', 'created', String(now), 'updated', String(now)];
      if (ownerAdded) rowCmd.push('ownerAdded', '1');
      if (chosenLang) rowCmd.push('lang', chosenLang);
      if (builderRow) {
        rowCmd.push('buildState', 'queued');
        /* The instant ack must never claim "building": at post
           time the server cannot know the kind — a plain question
           or check-in lands here too, and the runner's real,
           kind-specific answer follows. Neutral wording only. */
        const ackLang = chosenLang || tdaDetectLang(text);
        const ackEntry = { k: 'builder', m: TDA_S(ackLang).gotIt };
        if (ackLang !== 'en') ackEntry.e = TDA_S('en').gotIt;
        rowCmd.push('plog', tdaPlogJson('', [ackEntry]));
      }
      const cmds = [
        rowCmd,
        ['LPUSH', 'tda:reqs', id],
        ['LTRIM', 'tda:reqs', 0, 199],
      ];
      if (auth.tier === 'seat') cmds.push(['HINCRBY', 'tda:seat:' + seatId, 'reqs', 1]);
      if (auth.tier === 'seat' && submittedLang) cmds.push(['HSET', 'tda:seat:' + seatId, 'lang', submittedLang]);
      await upstashPipeline(cmds);
      if (ckKey) { try { await upstashPipeline([['SET', ckKey, id, 'NX', 'EX', 3600]]); } catch (e) { /* best-effort */ } }
      return res.status(200).json({ ok: true, id });
    }

    if (action === 'tdaList') {
      const auth = await tdaAuthTier(req, res, tag, String(body.hash || '').toLowerCase(), 'any');
      if (!auth) return undefined;
      const idsOut = await upstashPipeline([['LRANGE', 'tda:reqs', 0, 199]]);
      const ids = (idsOut[0] && idsOut[0].result) || [];
      if (!ids.length) {
        const base = { ok: true, reqs: [] };
        if (auth.tier === 'seat') { const s = tdaPublicSeat(auth.seat); base.seat = { id: s.id, name: s.name, tokens: s.tokens, used: s.used }; }
        return res.status(200).json(base);
      }
      const rows = await upstashPipeline(ids.map(id => ['HGETALL', 'tda:req:' + id]));
      let objs = rows.map(r => tdaHashToObj(r && r.result)).filter(o => o.id);
      /* Seat isolation: a seat's list is filtered to its own rows
         server-side — other seats' rows never leave this function. */
      if (auth.tier === 'seat') objs = objs.filter(o => String(o.seatId || '') === String(auth.seat.id));
      /* The 50-row cap is a per-seat payload limit. The owner tier
         gets the full request index (at most 200 rows — the index's
         own storage cap): capping the owner at 50 let the busiest
         seat's newest rows crowd every other seat out of the owner's
         Chat people list and thread view (Nov 20 fix). */
      if (auth.tier !== 'owner') objs = objs.slice(0, TDA_LIST_CAP);
      /* Resolve seat names for owner labels (few seats; archived
         seats keep their names so old threads stay attributed). */
      const seatIds = [...new Set(objs.map(o => String(o.seatId || 'owner')))];
      const names = {};
      for (const sid of seatIds) {
        if (sid === 'owner') { names[sid] = 'Owner'; continue; }
        const s = await tdaGetSeat(sid);
        names[sid] = s ? String(s.name || '') : '';
      }
      const reqs = objs.map(o => tdaPublicReq(o, names[String(o.seatId || 'owner')]));
      const out = { ok: true, reqs };
      if (auth.tier === 'seat') { const s = tdaPublicSeat(auth.seat); out.seat = { id: s.id, name: s.name, tokens: s.tokens, used: s.used }; }
      return res.status(200).json(out);
    }

    if (action === 'tdaStatus' || action === 'tdaDone') {
      const auth = await tdaAuthTier(req, res, tag, String(body.hash || '').toLowerCase(), 'owner');
      if (!auth) return undefined;
      const id = String(body.id || '');
      if (!/^r[a-z0-9]{6,24}$/.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const cur = await upstashPipeline([['HGETALL', 'tda:req:' + id]]);
      const existing = tdaHashToObj(cur[0] && cur[0].result);
      if (!existing.id) return res.status(404).json({ ok: false, error: 'no such request' });
      /* A project sitting in the delete backup is out of play:
         it cannot be statused or completed until restored. */
      if (String(existing.deletedAt || '')) return res.status(404).json({ ok: false, error: 'no such request' });
      const now = String(Date.now());
      if (action === 'tdaStatus') {
        const status = String(body.status || '');
        if (status !== 'building' && status !== 'received') {
          return res.status(400).json({ ok: false, error: 'bad status' });
        }
        if (existing.status === 'done') return res.status(200).json({ ok: false, error: 'already done' });
        await upstashPipeline([['HSET', 'tda:req:' + id, 'status', status, 'updated', now]]);
        return res.status(200).json({ ok: true, id, status });
      }
      const result = String(body.result || '').trim().slice(0, TDA_RESULT_MAX);
      if (!result) return res.status(400).json({ ok: false, error: 'empty reply' });
      let used = tdaParseTokens(body.tokens, 0);
      if (used === null) return res.status(400).json({ ok: false, error: 'bad token amount' });
      /* Owner-added projects are TRACKING entries: completing
         one never charges the seat, whatever figure the caller
         sent — tdaFinishRow records 0 used for them and the
         balance does not move. Charging itself is the shared
         idempotent delta path (see tdaFinishRow). */
      const tokensLeft = await tdaFinishRow(existing, result, used);
      return res.status(200).json({ ok: true, id, status: 'done', tokensLeft });
    }

    /* ---- LIVE BUILDER (v3): the runner's own actions ----
       Authenticated by the builder hash (tdaBuilderGate),
       never by a seat or owner code. The runner claims work
       atomically, narrates into the thread trail, and either
       builds (web), guides (steps only the seat can do), or
       refuses (safety) — completing through tdaFinishRow so
       charging is the same idempotent path as a human reply. */

    if (action === 'tdaBuilderSecretSet') {
      const newHash = String(body.bhash || '').toLowerCase();
      if (!tdaIsHash(newHash)) return res.status(400).json({ ok: false, error: 'bad hash' });
      const cur = await upstashPipeline([['GET', 'tda:buildersecret']]);
      const stored = cur[0] && cur[0].result;
      if (!tdaIsHash(stored || '')) {
        /* Bootstrap: while no builder secret exists, the
           first hash presented claims the slot (the runner
           does this in the same minute it first runs; the
           window is the unlisted action name + the race-safe
           NX write). After that, rotation rules below apply. */
        const set = await upstashPipeline([['SET', 'tda:buildersecret', newHash, 'NX']]);
        if (!set[0] || !set[0].result) return res.status(200).json({ ok: false, error: 'builder secret was just set by someone else' });
        return res.status(200).json({ ok: true, set: true, bootstrapped: true });
      }
      /* Rotation: the current builder hash OR the owner. */
      const curB = String(body.currentBhash || '').toLowerCase();
      if (tdaIsHash(curB) && tdaHashEq(curB, stored)) {
        await upstashPipeline([['SET', 'tda:buildersecret', newHash]]);
        return res.status(200).json({ ok: true, set: true });
      }
      const auth = await tdaAuthTier(req, res, tag, String(body.hash || '').toLowerCase(), 'owner');
      if (!auth) return undefined;
      await upstashPipeline([['SET', 'tda:buildersecret', newHash]]);
      return res.status(200).json({ ok: true, set: true });
    }

    if (action === 'tdaBuildQueue') {
      if (!(await tdaBuilderGate(req, res, tag, body))) return undefined;
      const idsOut = await upstashPipeline([['LRANGE', 'tda:reqs', 0, 199]]);
      const ids = (idsOut[0] && idsOut[0].result) || [];
      if (!ids.length) return res.status(200).json({ ok: true, queue: [] });
      const rows = await upstashPipeline(ids.map(x => ['HGETALL', 'tda:req:' + x]));
      const nowMs = Date.now();
      const objs = rows.map(r => tdaHashToObj(r && r.result)).filter(o => {
        if (!o.id || String(o.deletedAt || '') || o.status !== 'building') return false;
        const bs = String(o.buildState || '');
        if (bs === 'queued') return true;
        /* A claim whose holder has gone quiet past the stale
           window is offered again — claiming it IS the
           recovery path (the old lock has expired by then,
           or the claim write simply refuses). */
        if (bs === 'claimed' && (nowMs - (Number(o.claimAt) || 0)) > TDA_CLAIM_STALE_MS) return true;
        return false;
      }).slice(0, 20);
      const seatIds = [...new Set(objs.map(o => String(o.seatId || 'owner')))];
      const names = {};
      for (const sid of seatIds) {
        if (sid === 'owner') { names[sid] = 'Owner'; continue; }
        const s = await tdaGetSeat(sid);
        names[sid] = s ? String(s.name || '') : '';
      }
      return res.status(200).json({ ok: true, queue: objs.map(o => tdaPublicReq(o, names[String(o.seatId || 'owner')])) });
    }

    if (action === 'tdaBuildClaim') {
      if (!(await tdaBuilderGate(req, res, tag, body))) return undefined;
      const id = String(body.id || '');
      if (!/^r[a-z0-9]{6,24}$/.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const cur = await upstashPipeline([['HGETALL', 'tda:req:' + id]]);
      const row = tdaHashToObj(cur[0] && cur[0].result);
      if (!row.id || String(row.deletedAt || '')) return res.status(404).json({ ok: false, error: 'no such request' });
      const bs = String(row.buildState || '');
      if (row.status !== 'building' || (bs !== 'queued' && bs !== 'claimed')) {
        return res.status(200).json({ ok: false, error: 'not claimable' });
      }
      const claimToken = crypto.randomBytes(24).toString('hex');
      const got = await upstashPipeline([['SET', 'tda:claim:' + id, claimToken, 'NX', 'EX', TDA_CLAIM_TTL_SEC]]);
      if (!got[0] || !got[0].result) return res.status(200).json({ ok: false, error: 'already claimed' });
      const claimHash = crypto.createHash('sha256').update(claimToken).digest('hex');
      const runner = String(body.runner || 'runner').slice(0, 40);
      await upstashPipeline([['HSET', 'tda:req:' + id,
        'buildState', 'claimed', 'claimHash', claimHash, 'claimAt', String(Date.now()), 'claimBy', runner,
        'buildKind', String(body.buildKind || row.buildKind || '').slice(0, 20), 'updated', String(Date.now())]]);
      const fresh = await upstashPipeline([['HGETALL', 'tda:req:' + id]]);
      const fo = tdaHashToObj(fresh[0] && fresh[0].result);
      return res.status(200).json({ ok: true, id, claimToken, recovered: bs === 'claimed', row: tdaPublicReq(fo, '') });
    }

    if (action === 'tdaBuildProgress') {
      if (!(await tdaBuilderGate(req, res, tag, body))) return undefined;
      const id = String(body.id || '');
      if (!/^r[a-z0-9]{6,24}$/.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const row = await tdaClaimCheck(id, String(body.claimToken || ''));
      if (!row) return res.status(200).json({ ok: false, error: 'claim not held' });
      const msg = String(body.msg || '').trim();
      if (!msg) return res.status(400).json({ ok: false, error: 'empty progress' });
      const kind = body.kind === 'note' ? 'note' : 'builder';
      const ent = { k: kind, m: msg };
      const msgEn = String(body.msgEn || '').trim();
      if (msgEn) ent.e = msgEn;
      await upstashPipeline([
        ['HSET', 'tda:req:' + id, 'plog', tdaPlogJson(row.plog, [ent]), 'updated', String(Date.now())],
        ['EXPIRE', 'tda:claim:' + id, TDA_CLAIM_TTL_SEC],
      ]);
      return res.status(200).json({ ok: true, id });
    }

    if (action === 'tdaBuildGuide') {
      if (!(await tdaBuilderGate(req, res, tag, body))) return undefined;
      const id = String(body.id || '');
      if (!/^r[a-z0-9]{6,24}$/.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const row = await tdaClaimCheck(id, String(body.claimToken || ''));
      if (!row) return res.status(200).json({ ok: false, error: 'claim not held' });
      const stepsIn = Array.isArray(body.steps) ? body.steps : [];
      const steps = stepsIn.map(s => String(s || '').trim().slice(0, TDA_STEP_MAX)).filter(Boolean).slice(0, TDA_GUIDE_STEPS_MAX);
      if (!steps.length) return res.status(400).json({ ok: false, error: 'no steps' });
      let charge = tdaParseTokens(body.tokens, 0);
      if (charge === null) return res.status(400).json({ ok: false, error: 'bad token amount' });
      const rowLang = tdaChosenLang(row.lang) || tdaDetectLang(row.text || '');
      const gs = TDA_S(rowLang);
      const intro = String(body.intro || '').trim().slice(0, TDA_PLOG_MSG_MAX)
        || gs.guideIntro;
      const doneText = String(body.doneText || '').trim().slice(0, TDA_RESULT_MAX)
        || gs.guideAllDone;
      /* English twins (owner view): the runner composes both
         languages from the same tables, so these are exact. */
      const stepsEn = (Array.isArray(body.stepsEn) ? body.stepsEn : [])
        .map(s => String(s || '').trim().slice(0, TDA_STEP_MAX)).slice(0, TDA_GUIDE_STEPS_MAX);
      const introEn = String(body.introEn || '').trim().slice(0, TDA_PLOG_MSG_MAX)
        || (rowLang !== 'en' ? TDA_S('en').guideIntro : '');
      const doneTextEn = String(body.doneTextEn || '').trim().slice(0, TDA_RESULT_MAX);
      const introEnt = { k: 'builder', m: intro };
      if (introEn) introEnt.e = introEn;
      const stepEnt = { k: 'step', m: tdaFill(gs.stepOf, { n: 1, m: steps.length }) + ': ' + steps[0] };
      if (stepsEn[0]) stepEnt.e = tdaFill(TDA_S('en').stepOf, { n: 1, m: steps.length }) + ': ' + stepsEn[0];
      const plog = tdaPlogJson(row.plog, [introEnt, stepEnt]);
      await upstashPipeline([
        ['HSET', 'tda:req:' + id, 'buildState', 'guided', 'guideSteps', JSON.stringify(steps),
          'guideStepsEn', JSON.stringify(stepsEn), 'guideDoneEn', doneTextEn,
          'guideIdx', '0', 'guideCharge', String(charge), 'guideDone', doneText, 'guideNudged', '', 'guideLang', rowLang,
          'plog', plog, 'updated', String(Date.now())],
        ['DEL', 'tda:claim:' + id],
      ]);
      return res.status(200).json({ ok: true, id, guided: true, steps: steps.length });
    }

    if (action === 'tdaBuildRefuse') {
      if (!(await tdaBuilderGate(req, res, tag, body))) return undefined;
      const id = String(body.id || '');
      if (!/^r[a-z0-9]{6,24}$/.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const row = await tdaClaimCheck(id, String(body.claimToken || ''));
      if (!row) return res.status(200).json({ ok: false, error: 'claim not held' });
      const note = String(body.msg || '').trim().slice(0, TDA_PLOG_MSG_MAX)
        || 'Flagged by the builder\'s safety check.';
      const rowLang = tdaChosenLang(row.lang) || tdaDetectLang(row.text || '');
      const result = TDA_S(rowLang).refuseResult;
      const noteEnt = { k: 'builder', m: note };
      const noteEn = String(body.msgEn || '').trim();
      if (noteEn) noteEnt.e = noteEn;
      await upstashPipeline([['HSET', 'tda:req:' + id,
        'plog', tdaPlogJson(row.plog, [noteEnt]),
        'buildState', 'refused', 'flagged', '1', 'updated', String(Date.now())]]);
      const tokensLeft = await tdaFinishRow(row, result, 0, rowLang !== 'en' ? TDA_S('en').refuseResult : undefined);
      await upstashPipeline([['DEL', 'tda:claim:' + id]]);
      return res.status(200).json({ ok: true, id, refused: true, tokensLeft });
    }

    if (action === 'tdaBuildDone') {
      if (!(await tdaBuilderGate(req, res, tag, body))) return undefined;
      const id = String(body.id || '');
      if (!/^r[a-z0-9]{6,24}$/.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const row = await tdaClaimCheck(id, String(body.claimToken || ''));
      if (!row) return res.status(200).json({ ok: false, error: 'claim not held' });
      const result = String(body.result || '').trim().slice(0, TDA_RESULT_MAX);
      if (!result) return res.status(400).json({ ok: false, error: 'empty reply' });
      let used = tdaParseTokens(body.tokens, 0);
      if (used === null) return res.status(400).json({ ok: false, error: 'bad token amount' });
      const resultEn = String(body.resultEn || '').trim().slice(0, TDA_RESULT_MAX);
      const tokensLeft = await tdaFinishRow(row, result, used, resultEn || undefined);
      await upstashPipeline([
        ['HSET', 'tda:req:' + id, 'buildState', 'done', 'updated', String(Date.now())],
        ['DEL', 'tda:claim:' + id],
      ]);
      return res.status(200).json({ ok: true, id, status: 'done', tokensLeft });
    }

    /* ---- OWNER-ENGLISH (Nov 18 late): the owner's Chat view
       reads every thread in English. Renderings are STORED
       next to the seat's own words — textEn on the row, `e`
       on each trail entry, resultEn on the reply — written
       when the message is written (template strings are
       exact from the language tables) or by the runner's
       translation sweep for free seat text and legacy rows.
       The seat's own view is never touched. ---- */

    if (action === 'tdaSetEn') {
      if (!(await tdaBuilderGate(req, res, tag, body))) return undefined;
      const id = String(body.id || '');
      if (!/^r[a-z0-9]{6,24}$/.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const cur = await upstashPipeline([['HGETALL', 'tda:req:' + id]]);
      const row = tdaHashToObj(cur[0] && cur[0].result);
      if (!row.id || String(row.deletedAt || '')) return res.status(404).json({ ok: false, error: 'no such request' });
      /* Renderings ONLY: this action can never touch the
         row's text, status, result or tokens, and it only
         fills EMPTY rendering slots — the first rendering
         stored wins, so a re-run can never rewrite what the
         owner already read. `updated` is deliberately left
         alone: a backfill must not make old threads look
         newly active. */
      const set = {};
      const hset = ['HSET', 'tda:req:' + id];
      const textEn = String(body.textEn || '').trim().slice(0, TDA_TEXT_MAX);
      if (textEn && !String(row.textEn || '')) { hset.push('textEn', textEn); set.textEn = true; }
      const resultEn = String(body.resultEn || '').trim().slice(0, TDA_RESULT_MAX);
      if (resultEn && !String(row.resultEn || '')) { hset.push('resultEn', resultEn); set.resultEn = true; }
      if (Array.isArray(body.plogEn) && body.plogEn.length) {
        const r = tdaPlogSetEn(row.plog, body.plogEn);
        if (r.set) { hset.push('plog', r.json); set.plogEn = r.set; }
      }
      if (hset.length > 2) await upstashPipeline([hset]);
      return res.status(200).json({ ok: true, id, set });
    }

    if (action === 'tdaEnSweep') {
      if (!(await tdaBuilderGate(req, res, tag, body))) return undefined;
      /* Rows whose stored English renderings are incomplete.
         Detection is PER PIECE, never row-gated: a guide
         thread opened in English can still hold the seat's
         Spanish replies, and a Spanish thread can hold an
         English reply — each piece is judged by its own
         words. Every piece carries its own detected language
         so the runner translates it from the right source.
         Newest first; the runner stores via tdaSetEn. */
      const limit = Math.max(1, Math.min(10, parseInt(body.limit, 10) || 3));
      const idsOut = await upstashPipeline([['LRANGE', 'tda:reqs', 0, 199]]);
      const ids = (idsOut[0] && idsOut[0].result) || [];
      const out = [];
      if (ids.length) {
        const rows = await upstashPipeline(ids.map(x => ['HGETALL', 'tda:req:' + x]));
        for (const rw of rows) {
          if (out.length >= limit) break;
          const o = tdaHashToObj(rw && rw.result);
          if (!o.id || String(o.deletedAt || '')) continue;
          const need = { id: String(o.id), seatId: String(o.seatId || 'owner') };
          const textLang = tdaDetectLang(o.text || '');
          if (String(o.text || '') && !String(o.textEn || '') && textLang !== 'en') need.text = { v: String(o.text), lang: textLang };
          const resultLang = tdaDetectLang(o.result || '');
          if (String(o.result || '') && !String(o.resultEn || '') && resultLang !== 'en') need.result = { v: String(o.result), lang: resultLang };
          const missing = [];
          tdaParsePlog(o.plog).forEach((e, i) => {
            const el = tdaDetectLang(e.m);
            if (!e.e && el !== 'en') missing.push({ i, t: e.t, kind: e.k, msg: e.m, lang: el });
          });
          if (missing.length) need.progress = missing;
          if (!need.text && !need.result && !need.progress) continue;
          out.push(need);
        }
      }
      return res.status(200).json({ ok: true, rows: out });
    }

    if (action === 'tdaThreadDump') {
      if (!(await tdaBuilderGate(req, res, tag, body))) return undefined;
      /* One seat's thread in the exact public shape the page
         renders (renderings included) — the runner's support
         and verification read. Builder-gated like the queue:
         the runner already sees every row's text there. */
      const seatId = String(body.seatId || '');
      if (!seatId) return res.status(400).json({ ok: false, error: 'seatId required' });
      const idsOut = await upstashPipeline([['LRANGE', 'tda:reqs', 0, 199]]);
      const ids = (idsOut[0] && idsOut[0].result) || [];
      let objs = [];
      if (ids.length) {
        const rows = await upstashPipeline(ids.map(x => ['HGETALL', 'tda:req:' + x]));
        objs = rows.map(r => tdaHashToObj(r && r.result))
          .filter(o => o.id && !String(o.deletedAt || '') && String(o.seatId || '') === seatId);
      }
      const seat = seatId === 'owner' ? null : await tdaGetSeat(seatId);
      const name = seatId === 'owner' ? 'Owner' : (seat ? String(seat.name || '') : '');
      const out = { ok: true, reqs: objs.slice(0, TDA_LIST_CAP).map(o => tdaPublicReq(o, name)) };
      if (seat) { const s = tdaPublicSeat(seat); out.seat = { id: s.id, name: s.name, tokens: s.tokens, used: s.used }; }
      return res.status(200).json(out);
    }

    if (action === 'tdaClose' || action === 'tdaDelete') {
      const auth = await tdaAuthTier(req, res, tag, String(body.hash || '').toLowerCase(), 'any');
      if (!auth) return undefined;
      const id = String(body.id || '');
      if (!/^r[a-z0-9]{6,24}$/.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const cur = await upstashPipeline([['HGETALL', 'tda:req:' + id]]);
      const existing = tdaHashToObj(cur[0] && cur[0].result);
      if (!existing.id) return res.status(404).json({ ok: false, error: 'no such request' });
      /* Already in the backup = already deleted: a second
         close/delete 404s like the project was never there. */
      if (String(existing.deletedAt || '')) return res.status(404).json({ ok: false, error: 'no such request' });
      /* A seat touches only its OWN projects; the owner any. */
      if (auth.tier === 'seat' && String(existing.seatId || '') !== String(auth.seat.id)) {
        return res.status(200).json({ ok: false, error: 'not your project' });
      }
      if (action === 'tdaClose') {
        /* Finish (Projects board): a STATUS only. Token charging
           stays exactly as today — owner-side at delivery
           (tdaDone) — closing never charges or refunds. closedBy
           records who closed it so the owner's views can show
           "closed by user". A closed project leaves the active
           list and frees its open-cap slot (see tdaNew). */
        if (existing.status !== 'closed') {
          await upstashPipeline([['HSET', 'tda:req:' + id, 'status', 'closed', 'closedBy', auth.tier, 'updated', String(Date.now())]]);
        }
        return res.status(200).json({ ok: true, id, status: 'closed' });
      }
      /* tdaDelete: the project leaves the board and every list
         at once (board stays lean, the open-cap slot frees),
         but the record is NOT destroyed — it moves to the
         OWNER-ONLY backup (tda:trash, newest first, capped at
         100) so an accidental delete can be restored from the
         owner's Progress panel. Backups pushed past the cap
         lose their row for real — that, and the owner's Delete
         forever (tdaTrashDelete), is where the memory is
         actually saved. */
      const nowD = String(Date.now());
      const tr = await upstashPipeline([['LRANGE', 'tda:trash', 0, -1]]);
      const oldTrash = (tr[0] && tr[0].result) || [];
      const dropped = oldTrash.slice(99);
      const cmds = [
        ['HSET', 'tda:req:' + id, 'deletedAt', nowD, 'updated', nowD],
        ['LREM', 'tda:reqs', 0, id],
        ['LPUSH', 'tda:trash', id],
        ['LTRIM', 'tda:trash', 0, 99],
      ];
      for (const d of dropped) if (d !== id) cmds.push(['DEL', 'tda:req:' + d]);
      await upstashPipeline(cmds);
      return res.status(200).json({ ok: true, id, deleted: true });
    }

    if (action === 'tdaTrashList' || action === 'tdaRestore' || action === 'tdaTrashDelete') {
      /* The delete backup is OWNER-ONLY end to end: seats never
         see it, and a seat calling any of these is refused by
         the owner tier check itself. */
      const auth = await tdaAuthTier(req, res, tag, String(body.hash || '').toLowerCase(), 'owner');
      if (!auth) return undefined;
      if (action === 'tdaTrashList') {
        const idsOut = await upstashPipeline([['LRANGE', 'tda:trash', 0, -1]]);
        const ids = (idsOut[0] && idsOut[0].result) || [];
        if (!ids.length) return res.status(200).json({ ok: true, trash: [] });
        const rows = await upstashPipeline(ids.map(x => ['HGETALL', 'tda:req:' + x]));
        const objs = rows.map(r => tdaHashToObj(r && r.result)).filter(o => o.id);
        const seatIds = [...new Set(objs.map(o => String(o.seatId || 'owner')))];
        const names = {};
        for (const sid of seatIds) {
          if (sid === 'owner') { names[sid] = 'Owner'; continue; }
          const s = await tdaGetSeat(sid);
          names[sid] = s ? String(s.name || '') : '';
        }
        return res.status(200).json({ ok: true, trash: objs.map(o => tdaPublicReq(o, names[String(o.seatId || 'owner')])) });
      }
      const id = String(body.id || '');
      if (!/^r[a-z0-9]{6,24}$/.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const cur = await upstashPipeline([['HGETALL', 'tda:req:' + id]]);
      const existing = tdaHashToObj(cur[0] && cur[0].result);
      if (!existing.id || !String(existing.deletedAt || '')) {
        return res.status(404).json({ ok: false, error: 'not in the backup' });
      }
      if (action === 'tdaTrashDelete') {
        /* Delete forever: the backup copy is destroyed too —
           the row hash is DELeted and the id pulled from the
           backup list. The one delete that cannot be undone. */
        await upstashPipeline([['DEL', 'tda:req:' + id], ['LREM', 'tda:trash', 0, id]]);
        return res.status(200).json({ ok: true, id, deletedForever: true });
      }
      /* tdaRestore: the project returns to its seat's board
         with its prior status untouched; the backup entry and
         the deletedAt flag clear. */
      await upstashPipeline([
        ['HSET', 'tda:req:' + id, 'deletedAt', '', 'updated', String(Date.now())],
        ['LREM', 'tda:trash', 0, id],
        ['LPUSH', 'tda:reqs', id],
        ['LTRIM', 'tda:reqs', 0, 199],
      ]);
      return res.status(200).json({ ok: true, id, restored: true });
    }

    /* ---- Seat refills ($5 in LUNC, wallet-connect one-button) ---- */

    if (action === 'tdaRenewInfo') {
      const auth = await tdaAuthTier(req, res, tag, String(body.hash || '').toLowerCase(), 'any');
      if (!auth) return undefined;
      const s = await tdaGetSettings();
      const base = { ok: true, priceUsd: s.renewPriceUsd, tolerance: TDA_RENEW_TOLERANCE, refillTokens: s.seatTokens };
      if (auth.tier === 'seat') {
        const ps = tdaPublicSeat(auth.seat);
        /* The seat's own refill count, counted from the refill
           records themselves. The page's 🎁 starter line trusts
           THIS — not a per-device flag — so it is true on any
           device the seat signs in from (audit 2026-11-14). */
        let refills = 0;
        const rOut = await upstashPipeline([['LRANGE', 'tda:renews', 0, 199]]);
        const rIds = (rOut[0] && rOut[0].result) || [];
        if (rIds.length) {
          const rRows = await upstashPipeline(rIds.map(id => ['HGETALL', 'tda:renew:' + id]));
          for (const r of rRows) {
            const o = tdaHashToObj(r && r.result);
            if (o.id && String(o.seatId || '') === String(auth.seat.id)) refills++;
          }
        }
        base.seat = { tokens: ps.tokens, wallet: ps.wallet, refills };
        base.memo = tdaRenewMemo(String(auth.seat.id));
      }
      if (!s.renewSet) return res.status(200).json({ ...base, enabled: false });
      const price = await tdaLuncPrice();
      if (!price) return res.status(200).json({ ...base, enabled: true, wallet: s.renewWallet, priceOk: false });
      const out = {
        ...base, enabled: true, wallet: s.renewWallet, priceOk: true,
        luncUsd: price.usd, priceSource: price.source,
        luncAmount: Math.ceil(s.renewPriceUsd / price.usd),
        minUsd: Math.round(s.renewPriceUsd * TDA_RENEW_TOLERANCE * 100) / 100,
      };
      /* Second method: USTC (native uusd) to the same wallet.
         Its price is read on its own cross-checked route; if
         that read fails, USTC simply shows as unavailable on
         the card — LUNC is unaffected. */
      const up = await tdaUstcPrice();
      if (up) {
        out.ustcOk = true;
        out.ustcUsd = up.usd;
        out.ustcSource = up.source;
        out.ustcAmount = Math.ceil(s.renewPriceUsd / up.usd);
      } else {
        out.ustcOk = false;
      }
      return res.status(200).json(out);
    }

    if (action === 'tdaRenewSubmit') {
      const auth = await tdaAuthTier(req, res, tag, String(body.hash || '').toLowerCase(), 'any');
      if (!auth) return undefined;
      if (auth.tier !== 'seat') {
        return res.status(200).json({ ok: false, error: 'Refills credit a seat — open the page with a seat code.' });
      }
      const seatId = String(auth.seat.id);
      /* The claimed sender: the wallet the seat connected on
         the card. It is a claim only — attribution below is
         derived from the transaction itself, and the two
         must agree. It may be omitted, in which case the tx
         must name exactly one sender. */
      const claimedSender = String(body.sender || '').trim().toLowerCase();
      const txhash = String(body.txHash || '').trim().toUpperCase();
      if (claimedSender && !tdaTerraAddr(claimedSender)) return res.status(400).json({ ok: false, error: 'That wallet address does not look right.' });
      if (!/^[0-9A-F]{64}$/.test(txhash)) return res.status(400).json({ ok: false, error: 'That transaction hash does not look right — it is 64 characters, letters and numbers.' });
      const s = await tdaGetSettings();
      if (!s.renewSet) {
        return res.status(200).json({ ok: false, notSetup: true, error: 'Renewals open soon — Tom is setting this up.' });
      }
      /* Refill method: LUNC (uluna) or USTC (uusd), both to
         the same receiving wallet, both verified by the same
         discipline below — only the denom summed and the
         price route differ. Anything unnamed is LUNC, so the
         shipped card's submits keep working untouched. */
      const method = body.method === 'USTC' ? 'USTC' : 'LUNC';
      const DENOM = method === 'USTC' ? 'uusd' : 'uluna';
      const legAmt = l => (DENOM === 'uusd' ? l.uusd : l.uluna);
      const priceFor = () => (method === 'USTC' ? tdaUstcPrice() : tdaLuncPrice());
      /* Throttle BEFORE the binding checks and any external
         fetch: a seat gets at most TDA_RENEW_TRY_MAX payment
         checks per window, so one seat can't burn the chain
         reader's or the price APIs' quota for everyone — and
         can't probe other seats' wallet bindings at speed
         either. The window is self-healing: any attempt that
         finds the counter without a TTL re-arms the expiry,
         so a single lost EXPIRE can never lock a seat out
         for good. */
      const tryKey = 'tda:renew:try:' + seatId;
      const tryOut = await upstashPipeline([['INCR', tryKey], ['TTL', tryKey]]);
      const tries = (tryOut[0] && tryOut[0].result) || 0;
      const tryTtl = tryOut[1] && tryOut[1].result;
      if (tryTtl === -1) {
        try { await upstashPipeline([['EXPIRE', tryKey, TDA_RENEW_TRY_WINDOW_SEC]]); } catch (e) { /* best-effort */ }
      }
      if (tries > TDA_RENEW_TRY_MAX) {
        return res.status(200).json({ ok: false, error: 'Too many payment checks — wait a few minutes and try again.' });
      }
      const tx = await tdaLookupTx(txhash);
      if (!tx.found) {
        return res.status(200).json({ ok: false, notFound: true, error: 'Payment not found yet — if you just sent it, wait a minute and try again.' });
      }
      if (!tx.success) {
        return res.status(200).json({ ok: false, error: 'That transaction failed on-chain, so it cannot be used.' });
      }
      /* Attribution (no-memo flow): the payment's sender is
         read from the transaction itself — the bank-send
         legs that actually reached the renewal wallet. The
         seat's claimed (connected) wallet must be the
         wallet those legs came from; amounts are summed
         over THAT sender's legs only, so a send bundled
         with someone else's money never inflates this
         seat's payment. With no claim, the tx must name
         exactly one sender. */
      const legsTo = tx.sends.filter(l => l.to === s.renewWallet && legAmt(l) > 0n);
      if (!legsTo.length) {
        return res.status(200).json({ ok: false, error: 'That payment did not go to the renewal wallet.' });
      }
      let sender = '', toWallet = 0n;
      if (claimedSender) {
        for (const leg of legsTo) if (leg.from === claimedSender) toWallet += legAmt(leg);
        if (toWallet === 0n) {
          return res.status(200).json({ ok: false, error: 'That payment came from a different wallet than the one you connected.' });
        }
        sender = claimedSender;
      } else {
        const froms = [...new Set(legsTo.map(l => l.from))];
        if (froms.length !== 1) {
          return res.status(200).json({ ok: false, error: 'That payment came from more than one wallet, so it cannot be matched to this seat.' });
        }
        sender = froms[0];
        for (const leg of legsTo) toWallet += legAmt(leg);
      }
      /* No memo is required any more (owner order — the
         memo card was too confusing). Two memo cases still
         matter: a payment carrying THIS seat's TD- memo
         (sent the old way) passes as before, and a payment
         carrying a DIFFERENT seat's TD- memo was addressed
         to that seat and can never credit this one. Any
         other memo text is ignored. */
      const memoSeen = String(tx.memo || '').trim();
      const memoWant = tdaRenewMemo(seatId);
      if (memoSeen && memoSeen !== memoWant && /^TD-/i.test(memoSeen)) {
        return res.status(200).json({ ok: false, error: "That payment carries a different seat's renewal memo, so it can't renew this seat." });
      }
      /* Wallet binding: only the seat's own wallet can renew
         it. An unbound seat binds the wallet of its first
         successful renewal — but never a wallet another
         active seat already owns. */
      const bound = String(auth.seat.wallet || '');
      if (bound && bound !== sender) {
        return res.status(200).json({ ok: false, error: 'That payment came from a different wallet than the one on this seat.' });
      }
      if (!bound) {
        const ownerSeat = await tdaWalletOwnerSeat(sender);
        if (ownerSeat && ownerSeat !== seatId) {
          return res.status(200).json({ ok: false, error: 'That wallet is already on another seat — ask Tom to sort it out.' });
        }
      }
      const usedOut = await upstashPipeline([['GET', 'tda:renew:used:' + txhash]]);
      if (usedOut[0] && usedOut[0].result) {
        return res.status(200).json({ ok: false, alreadyUsed: true, error: 'That payment was already used.' });
      }
      /* Freshness: the payment must be recent (block time
         from the chain, not the client's clock), so a seat
         can't warehouse a cheap payment and cash it in on a
         later price rise. */
      const txTime = Date.parse(tx.timestamp || '');
      if (!Number.isFinite(txTime)) {
        return res.status(200).json({ ok: false, error: "Couldn't confirm when that payment was made — send a fresh payment and check it right away." });
      }
      if (Date.now() - txTime > TDA_RENEW_MAX_AGE_MS) {
        return res.status(200).json({ ok: false, error: 'That payment is too old — a refill needs a payment from the last 7 days.' });
      }
      if (txTime - Date.now() > 3600000) {
        return res.status(200).json({ ok: false, error: "That payment's time looks wrong — try again in a few minutes." });
      }
      /* Value the payment at the LIVE price read now (the
         method's own cross-checked route). Nothing is claimed
         or credited before this point, so every refusal above
         leaves the hash usable and the seat untouched. */
      const price = await priceFor();
      if (!price) {
        return res.status(200).json({ ok: false, priceDown: true, error: "Couldn't read the " + method + " price just now — wait a moment and try again. Your payment is safe; nothing was used." });
      }
      const lunc = Number(toWallet) / 1e6;
      const usd = lunc * price.usd;
      const minUsd = s.renewPriceUsd * TDA_RENEW_TOLERANCE;
      if (usd < minUsd) {
        return res.status(200).json({ ok: false, tooSmall: true, usd: Math.round(usd * 100) / 100, error: 'That payment is worth about $' + usd.toFixed(2) + ' right now — a refill needs $' + s.renewPriceUsd.toFixed(2) + ' (we accept $' + minUsd.toFixed(2) + ' or more, to allow for price wiggles).' });
      }
      /* One renewal at a time per seat: the lock (30 s,
         self-expiring) keeps two concurrent submits from
         both computing off the same seat snapshot and
         collapsing two payments into one extension. The
         lock is taken BEFORE the claim, so a refused submit
         never burns the payment. */
      const lockToken = crypto.randomBytes(8).toString('hex');
      const lockOut = await upstashPipeline([['SET', 'tda:renew:lock:' + seatId, lockToken, 'NX', 'EX', 30]]);
      if (!lockOut[0] || !lockOut[0].result) {
        return res.status(200).json({ ok: false, error: 'Another refill for this seat is being checked right now — wait a few seconds, then check your balance before trying again.' });
      }
      try {
        /* Claim the hash atomically — from here the payment
           is spent, even if two submits race. */
        const now = Date.now();
        const recId = 'n' + now.toString(36) + crypto.randomBytes(4).toString('hex');
        const claim = await upstashPipeline([['SET', 'tda:renew:used:' + txhash, recId, 'NX']]);
        if (!claim[0] || !claim[0].result) {
          return res.status(200).json({ ok: false, alreadyUsed: true, error: 'That payment was already used.' });
        }
        const releaseClaim = async () => { try { await upstashPipeline([['DEL', 'tda:renew:used:' + txhash]]); } catch (e) { /* best-effort */ } };
        /* From the claim until the credit lands, ANY failure
           releases the claim: no credit can have been applied
           yet, so releasing is provably safe and the seat can
           retry the same payment. The one exception is an
           ambiguous pipeline failure whose read-back ALSO
           fails — there the claim is kept (never risk a
           double credit) and the owner reconciles by hand. */
        let keepClaim = false;
        try {
          const fresh = await tdaGetSeat(seatId);
          if (!fresh || String(fresh.active) !== '1') {
            await releaseClaim();
            return res.status(200).json({ ok: false, error: 'This seat is not active.' });
          }
          /* Re-validate against FRESH state — the settings
             and the binding may have changed while the
             (slow) chain and price reads were in flight,
             and nothing decided from the stale snapshot
             may overwrite them. */
          const s2 = await tdaGetSettings();
          if (!s2.renewSet || s2.renewWallet !== s.renewWallet || s2.renewPriceUsd !== s.renewPriceUsd) {
            await releaseClaim();
            return res.status(200).json({ ok: false, error: 'Refill settings changed while your payment was being checked — nothing was used. Try again.' });
          }
          const boundF = String(fresh.wallet || '');
          if (boundF && boundF !== sender) {
            await releaseClaim();
            return res.status(200).json({ ok: false, error: 'That payment came from a different wallet than the one on this seat.' });
          }
          if (!boundF) {
            const ownerNow = await tdaWalletOwnerSeat(sender);
            if (ownerNow && ownerNow !== seatId) {
              await releaseClaim();
              return res.status(200).json({ ok: false, error: 'That wallet is already on another seat — ask Tom to sort it out.' });
            }
          }
          const newBal = Math.max(Math.max(0, parseInt(fresh.tokens, 10) || 0), s2.seatTokens);
          try {
            await upstashPipeline([
              ['HSET', 'tda:seat:' + seatId, 'tokens', String(newBal), 'wallet', sender],
              ['HSET', 'tda:renew:' + recId, 'id', recId, 'seatId', seatId, 'seatName', String(fresh.name || ''), 'sender', sender, 'txhash', txhash, 'method', method, 'uluna', DENOM === 'uluna' ? toWallet.toString() : '0', 'uusd', DENOM === 'uusd' ? toWallet.toString() : '0', 'usd', usd.toFixed(2), 'luncPrice', String(price.usd), 'priceUsd', String(s2.renewPriceUsd), 'tokens', String(newBal), 'created', String(now)],
              ['LPUSH', 'tda:renews', recId],
              ['LTRIM', 'tda:renews', 0, 199],
            ]);
          } catch (e) {
            /* Ambiguous write: verify before deciding. If
               the refill landed (the seat already shows the
               intended balance + wallet — the credit is
               idempotent in effect), this is a success; if
               it provably didn't, the outer catch releases
               the claim so the seat can retry; if the
               read-back itself fails, keep the claim. */
            let applied = false, readable = false;
            try {
              const chk = await tdaGetSeat(seatId);
              if (chk) { readable = true; applied = (parseInt(chk.tokens, 10) || 0) === newBal && String(chk.wallet || '') === sender; }
            } catch (e2) { /* unreadable */ }
            if (applied) {
              return res.status(200).json({ ok: true, tokens: newBal, lunc, amount: lunc, symbol: method, usd: Math.round(usd * 100) / 100 });
            }
            if (!readable) keepClaim = true;
            throw e;
          }
          return res.status(200).json({ ok: true, tokens: newBal, lunc, amount: lunc, symbol: method, usd: Math.round(usd * 100) / 100 });
        } catch (e) {
          if (!keepClaim) await releaseClaim();
          throw e;
        }
      } finally {
        /* Release only OUR lock: if it expired mid-flight
           and a successor took it, their lock is theirs. */
        try {
          const cur = await upstashPipeline([['GET', 'tda:renew:lock:' + seatId]]);
          if (cur[0] && cur[0].result === lockToken) {
            await upstashPipeline([['DEL', 'tda:renew:lock:' + seatId]]);
          }
        } catch (e) { /* expires on its own */ }
      }
    }

    if (action === 'tdaRenewSettingsSet') {
      const auth = await tdaAuthTier(req, res, tag, String(body.hash || '').toLowerCase(), 'owner');
      if (!auth) return undefined;
      const wallet = String(body.wallet === undefined || body.wallet === null ? '' : body.wallet).trim().toLowerCase();
      if (wallet !== '' && !tdaTerraAddrStrict(wallet)) {
        return res.status(400).json({ ok: false, error: 'that wallet address does not look right — check it character by character' });
      }
      const cmds = [['HSET', 'tda:settings', 'renewWallet', wallet]];
      if (body.priceUsd !== undefined && body.priceUsd !== null && body.priceUsd !== '') {
        const p = tdaParseUsd(body.priceUsd);
        if (p === null) return res.status(400).json({ ok: false, error: 'bad price' });
        cmds.push(['HSET', 'tda:settings', 'renewPriceUsd', String(p)]);
      }
      await upstashPipeline(cmds);
      const s = await tdaGetSettings();
      return res.status(200).json({ ok: true, settings: s });
    }

    if (action === 'tdaRenewList') {
      const auth = await tdaAuthTier(req, res, tag, String(body.hash || '').toLowerCase(), 'owner');
      if (!auth) return undefined;
      const s = await tdaGetSettings();
      const settings = { renewWallet: s.renewWallet, renewPriceUsd: s.renewPriceUsd, renewSet: s.renewSet };
      const out = await upstashPipeline([['LRANGE', 'tda:renews', 0, 199]]);
      const ids = (out[0] && out[0].result) || [];
      if (!ids.length) return res.status(200).json({ ok: true, renewals: [], settings });
      const rows = await upstashPipeline(ids.map(id => ['HGETALL', 'tda:renew:' + id]));
      const renewals = rows.map(r => {
        const o = tdaHashToObj(r && r.result);
        return {
          id: String(o.id || ''),
          seatId: String(o.seatId || ''),
          seatName: String(o.seatName || ''),
          sender: String(o.sender || ''),
          txhash: String(o.txhash || ''),
          lunc: (Number(o.uluna) || 0) / 1e6,
          method: String(o.method || 'LUNC'),
          amount: ((Number(o.uusd) || 0) > 0 ? (Number(o.uusd) || 0) : (Number(o.uluna) || 0)) / 1e6,
          usd: Number(o.usd) || 0,
          tokens: Number(o.tokens) || 0,
          created: Number(o.created) || 0,
        };
      }).filter(x => x.id).slice(0, TDA_LIST_CAP);
      return res.status(200).json({ ok: true, renewals, settings });
    }

    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('tda action failed', action, e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* toms-dev:end */

/* studio-community:start — STUDIO COMMUNITY (client/public/toms-dev/,
   the Community tab). Tom's direction (2026-11-18): our OWN messaging
   system inside the Tom's Dev app, so the community comes to us instead
   of Telegram. Reached via /api/luna-games?tdc=1 (folded into this
   router for the same 12-function-cap reason as every block above).
   PUBLIC CHAT, deliberately separate from the tda seat-code gate:
   anyone joins with a display name only — NO wallet, NO password, NO
   seed words, ever, and the page says so in a pinned safety note.
   Identity: a guest is a random per-device id (tdc gid, generated by
   the page, kept in its localStorage) + the display name. If the
   visitor is unlocked in the app, the page ALSO sends its code hash
   and the tier resolves with the very same tda helpers (owner hash /
   seat row): the server then FORCES the display name (the seat's own
   name, or "Tom" for the owner) and stamps the badge (OWNER /
   BUILDER), so badges can never be faked by a guest typing a name.
   Guest names are screened against a reserved list (tom, owner,
   admin, support, mod, system, lunc dev…) for the same reason.
   Storage (Upstash): tdc:msgs:<room> is a newest-first list of JSON
   messages capped at TDC_MSG_CAP; tdc:frozen is '1' while the owner
   has the chat frozen; tdc:bans is a JSON array of {uid, name, ts}
   the owner manages; tdc:rate:<uid> is the per-identity post pace.
   Rooms: 'main' (Main Hall) and 'games' (Games Lobby) — anything
   else is a 400.
   SAFETY (server-side, every post): a scam filter blocks seed-phrase /
   private-key / password / verification-code ASKS, impersonation
   ("support will refund…", "admin here…"), giveaway-drain bait
   ("double your…", "claim your airdrop…", "validate/sync/rectify
   your wallet") — the message is NOT stored and the poster is told
   why. LINK RULE: only our own hosts post cleanly (the vercel host
   and our domains, subdomains included); any other URL — scheme or
   bare t.me/bit.ly style — HOLDS the message (not stored, poster
   warned). A light profanity mask (*** ) keeps it friendly. Rate:
   one post per TDC_RATE_MS per identity (SET NX PX), so a script
   can't flood; reads are unmetered but page-sized.
   MODERATION is owner-tier only, re-verified from the code hash on
   every call (the tdaAuthTier lockout is NOT reused here — a mod
   call with a bad hash is simply refused, never data): delete one
   message, ban/unban by identity (the ban sticks to the device id
   AND the name), clear a room, freeze/unfreeze the whole chat
   (frozen = read-only for everyone except the owner). This block
   holds no keys, signs nothing and moves no funds. */
const TDC_ROOMS = { main: 1, games: 1 };
const TDC_MSG_CAP = 200;
const TDC_PAGE = 50;
const TDC_TEXT_MAX = 500;
const TDC_NAME_MAX = 24;
const TDC_RATE_MS = 1500;
const TDC_BANS_CAP = 200;
const TDC_OWN_HOSTS = [
  'frg-fight-club.vercel.app',
  'luncgames.com', 'luncdevstudio.com', 'luncscope.com', 'kavalaunchpad.com',
];
const TDC_RESERVED_NAME = /^(tom|toms dev|tom's dev|owner|admin|administrator|support|moderator|mod|system|lunc dev|lunc dev studio|dev studio|official|team)$/i;

function tdcCleanName(v) {
  const s = String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return s.slice(0, TDC_NAME_MAX);
}

/* Scam screen: true = block the post outright. Sensitive-term asks
   need an ask verb nearby; the bait phrases are blocks on their own. */
function tdcScamHit(text) {
  const t = ' ' + String(text || '').toLowerCase().replace(/\s+/g, ' ') + ' ';
  /* First-person asks block unconditionally — no warning wording
     launders "send me your seed phrase". */
  const directAsk = ['send me your', 'give me your', 'dm me your', 'message me your', 'tell me your', 'send your seed to me', 'share your seed with me'];
  for (const p of directAsk) if (t.includes(p)) return true;
  const bait = [
    'double your', 'send me your seed', 'send your seed', 'share your seed',
    'give me your seed', 'enter your seed', 'type your seed', 'verify your seed',
    'share your private key', 'send your private key', 'give me your private key',
    'share your recovery phrase', 'send your recovery phrase', 'share your mnemonic',
    'send your mnemonic', 'share your password', 'send your password',
    'give me your password', 'your verification code', 'claim your airdrop',
    'free giveaway', 'giveaway claim', 'validate your wallet', 'sync your wallet',
    'rectify your wallet', 'connect your wallet to claim', 'support will refund',
    'refund support', 'admin will never', 'i am support', 'im support',
    'official support here', 'dm me your', 'message me your seed',
  ];
  /* A safety WARNING ("never share your seed phrase") is not an
     ask — a clear negation exempts the rest of the screen. */
  const warning = /(never\s+(share|send|give|enter|type|tell)|don'?t\s+(share|send|give|enter|type)|do not\s+(share|send|give|enter|type)|nobody\s+(from|will)|no one\s+(from|will)|will never ask|never asks? for)/.test(t);
  if (warning) return false;
  for (const p of bait) if (t.includes(p)) return true;
  const sensitive = ['seed phrase', 'seed words', 'recovery phrase', 'mnemonic', 'private key', 'passphrase'];
  const asks = ['send', 'give', 'share', 'enter', 'type', 'tell', 'dm', 'drop', 'post your', 'need your'];
  for (const s of sensitive) {
    if (!t.includes(s)) continue;
    for (const a of asks) if (t.includes(a)) return true;
  }
  if (/\b(password|passcode|otp|2fa code|verification code)\b/.test(t)) {
    for (const a of asks) if (t.includes(a)) return true;
  }
  return false;
}

/* Link screen: returns the first non-own URL found, or null. */
function tdcForeignLink(text) {
  const t = String(text || '');
  const re = /(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+|\b(?:t\.me|bit\.ly|tinyurl\.com|goo\.gl|rb\.gy|shorturl\.at)\/[^\s<>"']*)/gi;
  let m;
  while ((m = re.exec(t)) !== null) {
    let host = '';
    try {
      const u = new URL(m[0].startsWith('http') ? m[0] : 'https://' + m[0]);
      host = u.hostname.toLowerCase().replace(/^www\./, '');
    } catch (e) { return m[0]; }
    const own = TDC_OWN_HOSTS.some(h => host === h || host.endsWith('.' + h));
    if (!own) return m[0];
  }
  return null;
}

const TDC_PROFANITY = ['fuck', 'shit', 'bitch', 'asshole', 'bastard', 'whore', 'slut', 'nigger', 'nigga', 'faggot', 'retard', 'cunt', 'dickhead', 'motherfucker'];
function tdcMaskProfanity(text) {
  let out = String(text || '');
  for (const w of TDC_PROFANITY) {
    out = out.replace(new RegExp('\\b' + w + '\\b', 'gi'), '***');
  }
  return out;
}

async function tdcGetBans() {
  const out = await upstashPipeline([['GET', 'tdc:bans']]);
  try {
    const arr = JSON.parse((out[0] && out[0].result) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch (e) { return []; }
}

async function tdcGetFrozen() {
  const out = await upstashPipeline([['GET', 'tdc:frozen']]);
  return String((out[0] && out[0].result) || '') === '1';
}

/* Who is posting/reading. A valid code hash wins over the guest
   identity and FORCES name + badge; otherwise a well-formed guest
   id + a non-reserved name is required. Returns null when neither
   holds — callers answer a plain refusal. */
async function tdcIdentity(body) {
  const hash = String(body.hash || '').toLowerCase();
  if (tdaIsHash(hash)) {
    const stored = await tdaStoredOwner();
    const isOwner = (stored.ownerHash && tdaHashEq(hash, stored.ownerHash)) ||
      (!stored.ownerHash && tdaHashEq(hash, TDA_BOOTSTRAP_HASH));
    if (isOwner) return { kind: 'owner', badge: 'owner', name: 'Tom', uid: 'owner' };
    const seat = await tdaResolveSeat(hash);
    if (seat) return { kind: 'seat', badge: 'builder', name: tdcCleanName(seat.name) || 'Builder', uid: 'seat:' + String(seat.id || '') };
  }
  const gid = String(body.gid || '');
  const name = tdcCleanName(body.name);
  if (!/^[a-z0-9-]{8,64}$/i.test(gid) || !name) return null;
  if (TDC_RESERVED_NAME.test(name)) return { kind: 'reserved' };
  return { kind: 'guest', badge: '', name, uid: 'guest:' + gid };
}

function tdcPublicMsg(o) {
  return {
    id: String(o.id || ''),
    ts: Number(o.ts) || 0,
    name: String(o.name || ''),
    badge: ['owner', 'builder'].includes(o.badge) ? o.badge : '',
    text: String(o.text || ''),
  };
}

export async function tdcHandler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'method not allowed' });
  }
  if (!process.env.NEONRUSH_UPSTASH_URL || !process.env.NEONRUSH_UPSTASH_TOKEN) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'storage not configured' });
  }
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    try {
      const frozen = await tdcGetFrozen();
      return res.status(200).json({ ok: true, frozen });
    } catch (e) {
      return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
    }
  }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad request' });
  const action = String(body.action || '');
  const room = String(body.room || 'main');
  if (!TDC_ROOMS[room]) return res.status(400).json({ ok: false, error: 'unknown room' });

  try {
    const me = await tdcIdentity(body);
    if (!me) return res.status(200).json({ ok: false, error: 'join first — pick a display name' });
    if (me.kind === 'reserved') return res.status(200).json({ ok: false, reserved: true, error: 'that name is reserved — pick another' });

    const bans = await tdcGetBans();
    const banned = bans.some(b => b.uid === me.uid || String(b.name || '').toLowerCase() === me.name.toLowerCase());
    const frozen = await tdcGetFrozen();

    if (action === 'tdcList') {
      if (banned) return res.status(200).json({ ok: false, banned: true, error: 'you are banned from the chat' });
      const out = await upstashPipeline([['LRANGE', 'tdc:msgs:' + room, 0, TDC_PAGE - 1]]);
      const raw = (out[0] && out[0].result) || [];
      const msgs = [];
      for (const s of raw) { try { msgs.push(tdcPublicMsg(JSON.parse(s))); } catch (e) { /* skip corrupt row */ } }
      msgs.reverse();
      return res.status(200).json({ ok: true, room, frozen, you: { name: me.name, badge: me.badge }, msgs });
    }

    if (action === 'tdcPost') {
      if (banned) return res.status(200).json({ ok: false, banned: true, error: 'you are banned from the chat' });
      if (frozen && me.kind !== 'owner') return res.status(200).json({ ok: false, frozen: true, error: 'chat is paused by the owner right now' });
      const text = String(body.text || '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ').trim().slice(0, TDC_TEXT_MAX);
      if (!text) return res.status(200).json({ ok: false, error: 'empty message' });
      if (tdcScamHit(text)) {
        return res.status(200).json({ ok: false, blocked: 'scam', error: 'blocked — that looks like a scam ask. Nobody from Tom\u2019s Dev will ever ask for seed words, keys, passwords or codes.' });
      }
      const foreign = tdcForeignLink(text);
      if (foreign) {
        return res.status(200).json({ ok: false, held: 'link', error: 'outside links are held here — only our own game and site links post. An owner can share more in the app.' });
      }
      const pace = await upstashPipeline([['SET', 'tdc:rate:' + me.uid, '1', 'PX', String(TDC_RATE_MS), 'NX']]);
      if (!pace[0] || !pace[0].result) return res.status(200).json({ ok: false, slow: true, error: 'slow down a touch — one message at a time' });
      const msg = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
        ts: Date.now(),
        name: me.name,
        badge: me.badge,
        uid: me.uid,
        text: tdcMaskProfanity(text),
      };
      await upstashPipeline([
        ['LPUSH', 'tdc:msgs:' + room, JSON.stringify(msg)],
        ['LTRIM', 'tdc:msgs:' + room, 0, TDC_MSG_CAP - 1],
      ]);
      return res.status(200).json({ ok: true, msg: tdcPublicMsg(msg) });
    }

    if (action === 'tdcMod') {
      if (me.kind !== 'owner') return res.status(200).json({ ok: false, ownerRequired: true, error: 'owner code required' });
      const op = String(body.op || '');
      if (op === 'state') {
        return res.status(200).json({ ok: true, frozen, bans: bans.map(b => ({ uid: String(b.uid || ''), name: String(b.name || ''), ts: Number(b.ts) || 0 })) });
      }
      if (op === 'freeze') {
        const on = body.on ? '1' : '0';
        await upstashPipeline([['SET', 'tdc:frozen', on]]);
        return res.status(200).json({ ok: true, frozen: on === '1' });
      }
      if (op === 'clear') {
        await upstashPipeline([['DEL', 'tdc:msgs:' + room]]);
        return res.status(200).json({ ok: true, cleared: room });
      }
      if (op === 'delete' || op === 'ban') {
        const mid = String(body.mid || '');
        if (!mid) return res.status(400).json({ ok: false, error: 'bad request' });
        const out = await upstashPipeline([['LRANGE', 'tdc:msgs:' + room, 0, TDC_MSG_CAP - 1]]);
        const raw = (out[0] && out[0].result) || [];
        const rows = [];
        let target = null;
        for (const s of raw) {
          try { const o = JSON.parse(s); rows.push({ raw: s, o }); if (String(o.id) === mid) target = o; } catch (e) { /* skip */ }
        }
        if (!target) return res.status(200).json({ ok: false, error: 'message not found' });
        if (op === 'ban') {
          if (target.uid === 'owner') return res.status(200).json({ ok: false, error: 'cannot ban the owner' });
          const next = bans.filter(b => b.uid !== target.uid);
          next.push({ uid: String(target.uid || ''), name: String(target.name || ''), ts: Date.now() });
          await upstashPipeline([['SET', 'tdc:bans', JSON.stringify(next.slice(-TDC_BANS_CAP))]]);
        }
        const keep = rows.filter(r => String(r.o.id) !== mid).map(r => r.raw);
        const cmds = [['DEL', 'tdc:msgs:' + room]];
        for (let i = keep.length - 1; i >= 0; i--) cmds.push(['LPUSH', 'tdc:msgs:' + room, keep[i]]);
        await upstashPipeline(cmds);
        return res.status(200).json({ ok: true, removed: mid, banned: op === 'ban' ? String(target.name || '') : undefined });
      }
      if (op === 'unban') {
        const name = String(body.name || '').toLowerCase();
        const uid = String(body.uid || '');
        const next = bans.filter(b => String(b.name || '').toLowerCase() !== name && b.uid !== uid);
        await upstashPipeline([['SET', 'tdc:bans', JSON.stringify(next)]]);
        return res.status(200).json({ ok: true, bans: next.length });
      }
      return res.status(400).json({ ok: false, error: 'unknown op' });
    }

    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('tdc action failed', action, e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* studio-community:end */
/* safe-chat:start — SAFE CHAT (client/public/safe-chat/). Tom's order
   (2026-11-18): a SEPARATE, standalone encrypted messaging app —
   "something like Telegram", basic platform first, kept apart from
   Tom's Dev and every other page (nothing links to it; it links
   nowhere). Reached via /api/luna-games?chatx=1 (folded into this
   router for the same 12-function-cap reason as every block above).
   REAL END-TO-END ENCRYPTION, honestly built: the room key is a
   256-bit AES-GCM key generated IN THE BROWSER when a room is
   created and travels ONLY in the invite link's URL fragment
   (#r=…&k=…&n=…) — fragments are never sent to a server. Every
   message payload {name, text, ts} is encrypted on the sender's
   device; this handler stores ONLY {ct, iv, ts} rows (ciphertext +
   IV + server timestamp) in chatx:msgs:<roomId>, capped at
   CHATX_CAP newest. The server never sees keys, names, room names
   or plaintext, and cannot read anything it stores. Anyone holding
   a room link can join and read that room — the page says so in
   plain words ("share the link like a key"). No accounts, no
   passwords, no wallets, no seeds: join = open the link, type a
   display name (kept on the device only). Validation here is shape
   only: room id charset/length, IV must be base64 of 12 bytes,
   ciphertext base64 within a size cap that matches the client's
   1000-char plaintext cap. Reads are page-sized and unmetered;
   there is deliberately NO identity server-side to rate-limit by —
   the client's own 1.5s pace + the ciphertext size cap are the
   flood brakes, and a room's worst case is 100 stored rows. This
   block holds no keys, signs nothing and moves no funds. */
const CHATX_CAP = 100;
const CHATX_CT_MAX = 8192;
const CHATX_ROOM_RE = /^[A-Za-z0-9_-]{10,64}$/;
const CHATX_B64_RE = /^[A-Za-z0-9+/]+={0,2}$/;

async function chatxPipeline(cmds) {
  // Safe Chat rides the shared store precedence (storePairs above):
  // Tom's DB primary since Nov 30, 2026; before that the KICKBACK
  // store — the NEONRUSH store hit its 500K/month cap on 2026-11-21
  // and silently ate every post and list. Same fallthrough rule as
  // storePipeline: HTTP error status tries the next store, anything
  // else throws.
  const pairs = storePairs();
  if (!pairs.length) throw new Error('upstash not configured');
  let lastStatus = 0;
  for (const p of pairs) {
    const r = await fetch(p.url + '/pipeline', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + p.tok, 'Content-Type': 'application/json' },
      body: JSON.stringify(cmds),
    });
    if (!r.ok) { lastStatus = r.status; continue; }
    const out = await r.json();
    for (const c of out || []) { if (c && c.error) throw new Error('upstash: ' + c.error); }
    return out;
  }
  throw new Error(`upstash ${lastStatus}`);
}
export async function chatxHandler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'method not allowed' });
  }
  if (!(process.env.KICKBACK_UPSTASH_URL || process.env.NEONRUSH_UPSTASH_URL) || !(process.env.KICKBACK_UPSTASH_TOKEN || process.env.NEONRUSH_UPSTASH_TOKEN)) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'storage not configured' });
  }
  res.setHeader('Cache-Control', 'no-store');

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad request' });
  const action = String(body.action || '');
  const room = String(body.room || '');
  if (!CHATX_ROOM_RE.test(room)) return res.status(400).json({ ok: false, error: 'unknown room' });

  try {
    if (action === 'chatxList') {
      const out = await chatxPipeline([['LRANGE', 'chatx:msgs:' + room, 0, CHATX_CAP - 1]]);
      const raw = (out[0] && out[0].result) || [];
      const msgs = [];
      for (const s of raw) {
        try {
          const o = JSON.parse(s);
          if (o && typeof o.ct === 'string' && typeof o.iv === 'string') msgs.push({ ct: o.ct, iv: o.iv, ts: Number(o.ts) || 0 });
        } catch (e) { /* skip corrupt row */ }
      }
      msgs.reverse();
      return res.status(200).json({ ok: true, msgs });
    }

    if (action === 'chatxPost') {
      const ct = String(body.ct || '');
      const iv = String(body.iv || '');
      if (!ct || ct.length > CHATX_CT_MAX || !CHATX_B64_RE.test(ct)) {
        return res.status(200).json({ ok: false, error: 'bad message' });
      }
      if (!CHATX_B64_RE.test(iv)) return res.status(200).json({ ok: false, error: 'bad message' });
      let ivLen = -1;
      try { ivLen = Buffer.from(iv, 'base64').length; } catch (e) { /* stays -1 */ }
      if (ivLen !== 12) return res.status(200).json({ ok: false, error: 'bad message' });
      const row = { ct, iv, ts: Date.now() };
      await chatxPipeline([
        ['LPUSH', 'chatx:msgs:' + room, JSON.stringify(row)],
        ['LTRIM', 'chatx:msgs:' + room, 0, CHATX_CAP - 1],
      ]);
      return res.status(200).json({ ok: true, ts: row.ts });
    }

    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('chatx action failed', action, e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* safe-chat:end */




/* hussy-signals:start — DEV STUDIO SIGNALS chain-token candle relay,
   folded into this router for the same 12-function-cap reason as the
   fx-signal relay above. Reached via ?hsig=<TOKEN> (the signals page
   calls /api/luna-games?hsig=<TOKEN> directly — no vercel.json
   rewrite needed, same as ?fxpair=). Why: the DEV STUDIO SIGNALS page
   (client/public/fx-signals-h7q2/) needs 1-minute candles for chain
   tokens from Yahoo Finance, which sends no CORS header, so the page
   cannot read Yahoo from a browser. This relay fetches Yahoo
   SERVER-side and returns trimmed candles only — timestamps plus
   OHLC, null closes dropped, exactly the shape the page's engine
   consumes (same MACD 12,26,9 + DeMarker 7 engine as the Forex bot).
   Allowlist: ONLY the tokens below, each verified server-side on
   2026-11-08 to serve real 1-minute Yahoo candles (token -> Yahoo
   symbol). Anything else is a 400, so the relay can never be used
   as an open Yahoo proxy. Terra Classic CW20s (FRG, GDEX, ...) have
   NO Yahoo feed and are NOT in this allowlist — the page lists them
   UNAVAILABLE rather than guessing. It holds no keys, signs
   nothing, stores nothing, and never logs the request. */
const HSIG_SYMBOLS = {
  /* Luna Classic (Terra Classic) */
  LUNC: 'LUNC-USD', USTC: 'USTC-USD',
  /* Ethereum */
  ETH: 'ETH-USD', LINK: 'LINK-USD', UNI: 'UNI7083-USD', AAVE: 'AAVE-USD',
  SHIB: 'SHIB-USD', PEPE: 'PEPE24478-USD', CRV: 'CRV-USD', LDO: 'LDO-USD',
  /* Solana */
  SOL: 'SOL-USD', RAY: 'RAY-USD', BONK: 'BONK-USD', WIF: 'WIF-USD',
  JTO: 'JTO-USD', ORCA: 'ORCA-USD', PYTH: 'PYTH-USD',
  /* BNB Chain */
  BNB: 'BNB-USD', CAKE: 'CAKE-USD', TWT: 'TWT-USD', XVS: 'XVS-USD',
  /* Cosmos */
  ATOM: 'ATOM-USD', OSMO: 'OSMO-USD', INJ: 'INJ-USD', TIA: 'TIA-USD',
  SEI: 'SEI-USD', KUJI: 'KUJI-USD', AKT: 'AKT-USD',
  /* Kava */
  KAVA: 'KAVA-USD',
  /* Majors + top-50 — Victor crypto best-buy page (2026-11-20) */
  BTC: 'BTC-USD', XRP: 'XRP-USD', DOGE: 'DOGE-USD', ADA: 'ADA-USD',
  TRX: 'TRX-USD', XLM: 'XLM-USD', AVAX: 'AVAX-USD', HBAR: 'HBAR-USD',
  BCH: 'BCH-USD', DOT: 'DOT-USD', LTC: 'LTC-USD', NEAR: 'NEAR-USD',
  APT: 'APT-USD', ICP: 'ICP-USD', ETC: 'ETC-USD', POL: 'POL-USD',
  VET: 'VET-USD', ALGO: 'ALGO-USD', FIL: 'FIL-USD', ARB: 'ARB-USD',
  OP: 'OP-USD', SUI: 'SUI-USD', ONDO: 'ONDO-USD', FET: 'FET-USD',
  STX: 'STX-USD', IMX: 'IMX-USD',
};
const HSIG_UPSTREAM = 'https://query1.finance.yahoo.com/v8/finance/chart/';

export async function hsPairHandler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'method not allowed' });
  const token = String((req.query && req.query.hsig) || '').toUpperCase();
  const symbol = HSIG_SYMBOLS[token];
  if (!symbol) return res.status(400).json({ error: 'token not allowed' });
  const url = HSIG_UPSTREAM + encodeURIComponent(symbol) + '?interval=1m&range=1d';
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 12000);
    const r = await fetch(url, {
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; dev-studio-signals-relay)' },
      signal: ctl.signal,
    });
    clearTimeout(t);
    if (!r.ok) return res.status(502).json({ error: 'price source unavailable (HTTP ' + r.status + ')' });
    const data = await r.json();
    const result = data && data.chart && Array.isArray(data.chart.result) ? data.chart.result[0] : null;
    const q = result && result.indicators && Array.isArray(result.indicators.quote) ? result.indicators.quote[0] : null;
    if (!result || !Array.isArray(result.timestamp) || !q || !Array.isArray(q.close)) {
      return res.status(502).json({ error: 'price source returned no candle data' });
    }
    const candles = [];
    for (let i = 0; i < result.timestamp.length; i++) {
      const c = q.close[i];
      if (c === null || c === undefined) continue;
      candles.push({
        t: result.timestamp[i],
        o: (q.open && q.open[i] != null) ? q.open[i] : c,
        h: (q.high && q.high[i] != null) ? q.high[i] : c,
        l: (q.low && q.low[i] != null) ? q.low[i] : c,
        c,
      });
    }
    if (!candles.length) return res.status(502).json({ error: 'price source returned no candles' });
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=30');
    return res.status(200).json({
      ok: true,
      token,
      symbol,
      source: 'Yahoo Finance (site server)',
      fetchedAt: Date.now(),
      regularMarketTime: (result.meta && result.meta.regularMarketTime) || null,
      candles,
    });
  } catch (e) {
    console.error('hsig relay failed', token, e && e.message);
    return res.status(502).json({ error: 'price source unavailable' });
  }
}
/* hussy-signals:end */

/* hussy-bot:start — HUSSY TRADING BOT control link (client/public/
   hussy-bot/). One seat, one human: Hussy. The page is his control
   link for the trading bot Tom's Dev built him — settings he can
   change any time (pot, leverage, stop-loss, take-profit, risk,
   pairs, Paper/Live, PAUSE), the bot's live status, and the wallet
   connect + agent approval for live trading on Hyperliquid.
   Reached via /api/luna-games?hussybot=1 directly.
   Storage: Upstash keys hb:* —
     hb:codehash   SHA-256 of his page access code (the page sends
                   only the hash; the plain code never travels and
                   is never stored). While unset, HB_BOOTSTRAP_HASH
                   below — the hash of the first code Tom hands him —
                   is the valid code (kava-code bootstrap pattern).
     hb:botsecret  SHA-256 of the bot's file-only shared secret.
                   While unset, HB_BOT_BOOTSTRAP_HASH is accepted
                   once and the bot registers its hash (tda
                   builder-secret pattern); after that the stored
                   hash alone rules.
     hb:settings   his settings JSON (validated server-side).
     hb:status:paper / hb:status:live — status JSON the two bot
                   processes post each tick; display only.
     hb:agent      {address, network, registeredAt} — the bot's
                   Hyperliquid agent (API) wallet address, posted by
                   the bot. The agent KEY never leaves the bot host.
     hb:master     {address, savedAt} — Hussy's own wallet address,
                   saved by the page after he connects. Public data.
     hb:approvelog — a capped LIST (newest first, max 20 entries) of
                   approve-signing attempt logs the page posts after
                   every approveAgent signature chain (action
                   hbApproveLog): which eth_signTypedData_v4 parameter
                   shapes were tried, in order, and the exact error
                   each one drew from his wallet. Diagnostic only —
                   no signatures, no keys. Read back by the bot side
                   (action hbBotApproveLogs).
   This endpoint holds no keys, signs nothing, moves no funds. The
   page talks to Hyperliquid directly for the approveAgent
   signature; the bot signs orders with the agent key on its own
   host. Brute-force rail copied from kava-code: failed code
   attempts counted per hashed IP; 8 in 15 min locks that IP out
   of the code actions for 15 min; any success clears it. */
const HB_CODE_KEY = 'hb:codehash';
const HB_BOOTSTRAP_HASH = '0e00d51bdffdd8f63648479525057e5218272390ba6026ccdda6b7304031bef8';
const HB_BOTSECRET_KEY = 'hb:botsecret';
const HB_BOT_BOOTSTRAP_HASH = 'e97ad23a1490005242c5e1e441ac687ba01229f0696c800e4945551e215050e7';
const HB_SETTINGS_KEY = 'hb:settings';
const HB_STATUS_PAPER_KEY = 'hb:status:paper';
const HB_STATUS_LIVE_KEY = 'hb:status:live';
const HB_AGENT_KEY = 'hb:agent';
const HB_MASTER_KEY = 'hb:master';
const HB_APPROVELOG_KEY = 'hb:approvelog';
const HB_APPROVELOG_CAP = 20;
const HB_MAX_FAILS = 8;
const HB_FAIL_WINDOW_SEC = 15 * 60;
const HB_LOCKOUT_SEC = 15 * 60;

const HB_DEFAULT_SETTINGS = {
  potCapitalUsdt: 400,
  leverage: 3,
  stopLossPct: 2,
  takeProfitPct: 4,
  riskPerTradePct: 2,
  pairs: { BTC: true, ETH: true, BNB: true, XRP: true, SOL: true, DOGE: true },
  mode: 'paper',
  paused: false,
  closeAllRequestAt: null,
  updatedAt: null,
};

function hbIsHash(v) { return typeof v === 'string' && /^[0-9a-f]{64}$/.test(v); }

function hbHashEq(a, b) {
  const ba = Buffer.from(String(a)), bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

function hbIpTag(req) {
  const xff = String((req.headers && req.headers['x-forwarded-for']) || '');
  const ip = xff.split(',')[0].trim() || (req.socket && req.socket.remoteAddress) || 'unknown';
  return crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16);
}

async function hbGetJson(key) {
  const out = await upstashPipeline([['GET', key]]);
  const v = out[0] && out[0].result;
  if (!v) return null;
  try { return JSON.parse(v); } catch (e) { return null; }
}

async function hbEffectiveCodeHash() {
  const out = await upstashPipeline([['GET', HB_CODE_KEY]]);
  const v = out[0] && out[0].result;
  return hbIsHash(v) ? v : HB_BOOTSTRAP_HASH;
}

async function hbBotHashOk(bhash) {
  if (!hbIsHash(bhash)) return false;
  const out = await upstashPipeline([['GET', HB_BOTSECRET_KEY]]);
  const v = out[0] && out[0].result;
  const effective = hbIsHash(v) ? v : HB_BOT_BOOTSTRAP_HASH;
  return hbHashEq(bhash, effective);
}

async function hbLockState(tag) {
  const out = await upstashPipeline([['GET', 'hb:lock:' + tag], ['TTL', 'hb:lock:' + tag]]);
  const locked = !!(out[0] && out[0].result);
  const ttl = out[1] && typeof out[1].result === 'number' && out[1].result > 0 ? out[1].result : HB_LOCKOUT_SEC;
  return { locked, retryAfterSec: locked ? ttl : 0 };
}

async function hbRecordFail(tag) {
  const out = await upstashPipeline([['INCR', 'hb:fail:' + tag]]);
  const n = (out[0] && out[0].result) || 0;
  if (n === 1) {
    try { await upstashPipeline([['EXPIRE', 'hb:fail:' + tag, HB_FAIL_WINDOW_SEC]]); } catch (e) { /* best-effort */ }
  }
  if (n >= HB_MAX_FAILS) {
    await upstashPipeline([['SET', 'hb:lock:' + tag, '1', 'EX', HB_LOCKOUT_SEC], ['DEL', 'hb:fail:' + tag]]);
    return true;
  }
  return false;
}

async function hbClearFails(tag) {
  try { await upstashPipeline([['DEL', 'hb:fail:' + tag]]); } catch (e) { /* best-effort */ }
}

/* Validate + normalise a settings object from the page. Returns a
   clean settings object, or null when anything is out of range —
   the bot clamps again on its side, this is the first gate. */
function hbValidateSettings(input) {
  if (!input || typeof input !== 'object') return null;
  const num = (v, lo, hi) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= lo && n <= hi ? n : null;
  };
  const pot = num(input.potCapitalUsdt, 10, 1000000);
  const levRaw = Number(input.leverage);
  const lev = Number.isInteger(levRaw) && levRaw >= 1 && levRaw <= 10 ? levRaw : null;
  const sl = num(input.stopLossPct, 0.5, 10);
  const tp = num(input.takeProfitPct, 0.5, 20);
  const risk = num(input.riskPerTradePct, 0.25, 5);
  if (pot === null || lev === null || sl === null || tp === null || risk === null) return null;
  const pairsIn = input.pairs && typeof input.pairs === 'object' ? input.pairs : {};
  const mode = input.mode === 'live' ? 'live' : 'paper';
  return {
    potCapitalUsdt: pot,
    leverage: lev,
    stopLossPct: sl,
    takeProfitPct: tp,
    riskPerTradePct: risk,
    pairs: { BTC: pairsIn.BTC !== false, ETH: pairsIn.ETH !== false, BNB: pairsIn.BNB !== false, XRP: pairsIn.XRP !== false, SOL: pairsIn.SOL !== false, DOGE: pairsIn.DOGE !== false },
    mode,
    paused: input.paused === true,
    closeAllRequestAt: typeof input.closeAllRequestAt === 'string' && input.closeAllRequestAt.length <= 40
      ? input.closeAllRequestAt : null,
    updatedAt: new Date().toISOString(),
  };
}

/* Sanitise one approve-attempt log from the page. Every field is
   length-capped and the attempts list is bounded; anything malformed
   drops the whole log (returns null). The stored record gains a
   server receive timestamp. */
function hbSanitizeApproveLog(log) {
  if (!log || typeof log !== 'object') return null;
  const str = (v, n) => String(v === null || v === undefined ? '' : v).slice(0, n);
  const addr = (v) => (/^0x[0-9a-fA-F]{40}$/.test(String(v || '')) ? String(v) : '');
  const attemptsIn = Array.isArray(log.attempts) ? log.attempts.slice(0, 16) : [];
  if (!attemptsIn.length) return null;
  const attempts = attemptsIn.map((a) => {
    const rec = a && typeof a === 'object' ? a : {};
    return {
      shape: str(rec.shape, 40),
      pass: (rec.pass === 1 || rec.pass === 2) ? rec.pass : null,
      sentAddress: addr(rec.sentAddress),
      at: str(rec.at, 40),
      ok: rec.ok === true,
      code: (typeof rec.code === 'number' || typeof rec.code === 'string') ? String(rec.code).slice(0, 20) : null,
      errorName: str(rec.errorName, 80),
      errorMessage: str(rec.errorMessage, 300),
      scopeErr: rec.scopeErr === true,
    };
  });
  /* Round 4: the sign-time context the page captured from the
     wallet itself — fresh accounts from the pre-signing
     eth_requestAccounts, provider.selectedAddress, the wallet's
     chainId at sign time. Public addresses only; strictly shaped. */
  let context = null;
  if (log.context && typeof log.context === 'object') {
    const c = log.context;
    context = {
      freshAccounts: Array.isArray(c.freshAccounts) ? c.freshAccounts.slice(0, 4).map(addr).filter(Boolean) : [],
      selectedAddress: addr(c.selectedAddress),
      chainIdAtSign: str(c.chainIdAtSign, 20),
      refreshed: c.refreshed === true,
      escalated: c.escalated === true,
      refreshError: str(c.refreshError, 200),
    };
  }
  return {
    receivedAt: new Date().toISOString(),
    at: str(log.at, 40),
    account: addr(log.account),
    ua: str(log.ua, 200),
    outcome: str(log.outcome, 40),
    context,
    attempts,
  };
}

export async function hussyBotHandler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'method not allowed' });
  }
  if (!process.env.NEONRUSH_UPSTASH_URL || !process.env.NEONRUSH_UPSTASH_TOKEN) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'storage not configured' });
  }
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    try {
      const out = await upstashPipeline([['GET', HB_CODE_KEY]]);
      return res.status(200).json({ ok: true, set: hbIsHash(out[0] && out[0].result) });
    } catch (e) {
      return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
    }
  }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad request' });
  const action = String(body.action || '');
  const tag = hbIpTag(req);

  /* ---- bot-authenticated actions (hash of the file-only secret) ---- */
  if (action === 'hbBotRegister' || action === 'hbBotGet' || action === 'hbBotStatus' || action === 'hbBotAgent' || action === 'hbBotApproveLogs') {
    const bhash = String(body.bhash || '').toLowerCase();
    if (!hbIsHash(bhash)) return res.status(400).json({ ok: false, error: 'bad hash' });
    try {
      if (action === 'hbBotRegister') {
        const out = await upstashPipeline([['GET', HB_BOTSECRET_KEY]]);
        const stored = out[0] && out[0].result;
        if (hbIsHash(stored)) return res.status(200).json({ ok: hbHashEq(bhash, stored), registered: true });
        if (!hbHashEq(bhash, HB_BOT_BOOTSTRAP_HASH)) return res.status(200).json({ ok: false, error: 'bootstrap mismatch' });
        await upstashPipeline([['SET', HB_BOTSECRET_KEY, bhash]]);
        return res.status(200).json({ ok: true, registered: true });
      }
      if (!(await hbBotHashOk(bhash))) return res.status(200).json({ ok: false, error: 'bot auth failed' });
      if (action === 'hbBotGet') {
        const [settings, master, agent] = await Promise.all([
          hbGetJson(HB_SETTINGS_KEY), hbGetJson(HB_MASTER_KEY), hbGetJson(HB_AGENT_KEY),
        ]);
        return res.status(200).json({ ok: true, settings: settings || HB_DEFAULT_SETTINGS, master, agent });
      }
      if (action === 'hbBotApproveLogs') {
        const out = await upstashPipeline([['LRANGE', HB_APPROVELOG_KEY, 0, HB_APPROVELOG_CAP - 1]]);
        const raw = (out[0] && out[0].result) || [];
        const logs = raw.map((v) => { try { return JSON.parse(v); } catch (e) { return null; } }).filter(Boolean);
        return res.status(200).json({ ok: true, logs });
      }
      if (action === 'hbBotStatus') {
        const kind = body.kind === 'live' ? 'live' : 'paper';
        const status = body.status && typeof body.status === 'object' ? body.status : null;
        if (!status) return res.status(400).json({ ok: false, error: 'bad status' });
        const raw = JSON.stringify(status);
        if (raw.length > 20000) return res.status(400).json({ ok: false, error: 'status too large' });
        await upstashPipeline([['SET', kind === 'live' ? HB_STATUS_LIVE_KEY : HB_STATUS_PAPER_KEY, raw]]);
        return res.status(200).json({ ok: true });
      }
      // hbBotAgent
      const addr = String((body.agent && body.agent.address) || '');
      if (!/^0x[0-9a-fA-F]{40}$/.test(addr)) return res.status(400).json({ ok: false, error: 'bad agent address' });
      const rec = { address: addr, network: 'mainnet', registeredAt: new Date().toISOString() };
      await upstashPipeline([['SET', HB_AGENT_KEY, JSON.stringify(rec)]]);
      return res.status(200).json({ ok: true, agent: rec });
    } catch (e) {
      console.error('hussy bot action failed', action, e && e.message);
      return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
    }
  }

  /* ---- code-authenticated actions (Hussy's page) ---- */
  const hash = String(body.hash || '').toLowerCase();
  if (!hbIsHash(hash)) return res.status(400).json({ ok: false, error: 'bad hash' });
  try {
    const lock = await hbLockState(tag);
    if (lock.locked) return res.status(200).json({ ok: false, locked: true, retryAfterSec: lock.retryAfterSec, error: 'too many tries — locked for a bit' });
    const effective = await hbEffectiveCodeHash();
    if (!hbHashEq(hash, effective)) {
      const tripped = await hbRecordFail(tag);
      return res.status(200).json({ ok: false, locked: tripped, error: 'code not right' });
    }
    await hbClearFails(tag);

    if (action === 'hbCheck') return res.status(200).json({ ok: true });

    if (action === 'hbApproveLog') {
      const rec = hbSanitizeApproveLog(body.log);
      if (!rec) return res.status(200).json({ ok: false, error: 'bad log' });
      await upstashPipeline([
        ['LPUSH', HB_APPROVELOG_KEY, JSON.stringify(rec)],
        ['LTRIM', HB_APPROVELOG_KEY, 0, HB_APPROVELOG_CAP - 1],
      ]);
      return res.status(200).json({ ok: true, stored: true });
    }

    if (action === 'hbGet') {
      const [settings, statusPaper, statusLive, agent, master] = await Promise.all([
        hbGetJson(HB_SETTINGS_KEY), hbGetJson(HB_STATUS_PAPER_KEY), hbGetJson(HB_STATUS_LIVE_KEY),
        hbGetJson(HB_AGENT_KEY), hbGetJson(HB_MASTER_KEY),
      ]);
      return res.status(200).json({
        ok: true,
        settings: settings || HB_DEFAULT_SETTINGS,
        status: { paper: statusPaper, live: statusLive },
        agent, master,
      });
    }

    if (action === 'hbSaveSettings') {
      const clean = hbValidateSettings(body.settings);
      if (!clean) return res.status(200).json({ ok: false, error: 'a setting is out of range' });
      await upstashPipeline([['SET', HB_SETTINGS_KEY, JSON.stringify(clean)]]);
      return res.status(200).json({ ok: true, settings: clean });
    }

    if (action === 'hbSaveMaster') {
      const addr = String((body.master && body.master.address) || '');
      if (!/^0x[0-9a-fA-F]{40}$/.test(addr)) return res.status(200).json({ ok: false, error: 'bad wallet address' });
      const rec = { address: addr, savedAt: new Date().toISOString() };
      await upstashPipeline([['SET', HB_MASTER_KEY, JSON.stringify(rec)]]);
      return res.status(200).json({ ok: true, master: rec });
    }

    if (action === 'hbCodeSet') {
      const newHash = String(body.newHash || '').toLowerCase();
      if (!hbIsHash(newHash)) return res.status(400).json({ ok: false, error: 'bad hash' });
      await upstashPipeline([['SET', HB_CODE_KEY, newHash]]);
      return res.status(200).json({ ok: true, set: true });
    }

    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('hussy page action failed', action, e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* hussy-bot:end */

/* hussy-ladder:start
   HUSSY'S LADDER BOT — the game screen for the $1 -> $10,000
   pump.fun ladder challenge (the RGK format, recreated for Hussy
   by Tom's Dev, Nov 18, 2026). Reached via ?hussyladder=1.
   The bot (its own host) posts its status here, authenticated by
   the SHA-256 of a file-only secret (hlBotRegister / hlBotStatus —
   the tda/hb bootstrap pattern: HL_BOT_BOOTSTRAP_HASH is accepted
   until the bot registers, then the stored hash alone rules).
   Storage: Upstash keys hl:* —
     hl:botsecret  SHA-256 of the ladder bot's file-only secret.
     hl:status     the status JSON the bot posts each cycle
                   (level, pot, progress, trades, positions —
                   display only).
   STORE MOVE (Nov 23, 2026): the hl:* keys moved from the NEONRUSH
   store to the KICKBACK store (boardPipeline — same move the game
   leaderboards made Nov 22) because NEONRUSH hit its 500k monthly
   command cap and froze: the bot kept posting status every ~30s
   but every write failed, so the game screen read an empty
   hl:status and showed all dashes. The bot posts THROUGH this
   endpoint (hlBotStatus), so no bot-side change is needed. The
   stored hl:botsecret in the old store equals HL_BOT_BOOTSTRAP_HASH
   by construction (registration only ever stores a bootstrap-
   matching hash), so bot auth carries over unchanged; the hb:*
   code-hash/lockout keys shared with the trading-bot page stay on
   NEONRUSH — only the hl:* keys moved.
   The page reads with Hussy's SAME access code as his trading-bot
   page: hlCheck / hlGet verify against the hb effective code hash
   and share its per-IP brute-force lockout rails. This endpoint
   holds no keys, signs nothing, moves no funds. */
const HL_STATUS_KEY = 'hl:status';
const HL_BOTSECRET_KEY = 'hl:botsecret';
const HL_BOT_BOOTSTRAP_HASH = '41d7fa09cf49544606b428939a7c91d2f57e3740d821f2247dc9925ce8461a79';

async function hlBotHashOk(bhash) {
  if (!hbIsHash(bhash)) return false;
  const out = await boardPipeline([['GET', HL_BOTSECRET_KEY]]);
  const v = out[0] && out[0].result;
  const effective = hbIsHash(v) ? v : HL_BOT_BOOTSTRAP_HASH;
  return hbHashEq(bhash, effective);
}

/* hl:status read on the KICKBACK store (see the store-move note in
   the block header) — same JSON-or-null semantics as hbGetJson,
   which still serves the hb:* keys on NEONRUSH. */
async function hlGetStatusJson() {
  const out = await boardPipeline([['GET', HL_STATUS_KEY]]);
  const v = out[0] && out[0].result;
  if (!v) return null;
  try { return JSON.parse(v); } catch (e) { return null; }
}

export async function hussyLadderHandler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'method not allowed' });
  }
  if (!((process.env.KICKBACK_UPSTASH_URL && process.env.KICKBACK_UPSTASH_TOKEN) ||
        (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN))) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'storage not configured' });
  }
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    try {
      const out = await boardPipeline([['GET', HL_STATUS_KEY]]);
      return res.status(200).json({ ok: true, set: !!(out[0] && out[0].result) });
    } catch (e) {
      return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
    }
  }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad request' });
  const action = String(body.action || '');
  const tag = hbIpTag(req);

  /* ---- bot-authenticated actions (hash of the file-only secret) ---- */
  if (action === 'hlBotRegister' || action === 'hlBotStatus') {
    const bhash = String(body.bhash || '').toLowerCase();
    if (!hbIsHash(bhash)) return res.status(400).json({ ok: false, error: 'bad hash' });
    try {
      if (action === 'hlBotRegister') {
        const out = await boardPipeline([['GET', HL_BOTSECRET_KEY]]);
        const stored = out[0] && out[0].result;
        if (hbIsHash(stored)) return res.status(200).json({ ok: hbHashEq(bhash, stored), registered: true });
        if (!hbHashEq(bhash, HL_BOT_BOOTSTRAP_HASH)) return res.status(200).json({ ok: false, error: 'bootstrap mismatch' });
        await boardPipeline([['SET', HL_BOTSECRET_KEY, bhash]]);
        return res.status(200).json({ ok: true, registered: true });
      }
      if (!(await hlBotHashOk(bhash))) return res.status(200).json({ ok: false, error: 'bot auth failed' });
      const statusIn = body.status && typeof body.status === 'object' ? body.status : null;
      if (!statusIn) return res.status(400).json({ ok: false, error: 'bad status' });
      const raw = JSON.stringify(statusIn);
      if (raw.length > 20000) return res.status(400).json({ ok: false, error: 'status too large' });
      await boardPipeline([['SET', HL_STATUS_KEY, raw]]);
      return res.status(200).json({ ok: true });
    } catch (e) {
      console.error('hussy ladder bot action failed', action, e && e.message);
      return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
    }
  }

  /* ---- page actions (Hussy's access code — the same one as his
     trading-bot page; the hash check and lockout rails are hb's) ---- */
  const hash = String(body.hash || '').toLowerCase();
  if (!hbIsHash(hash)) return res.status(400).json({ ok: false, error: 'bad hash' });
  try {
    const lock = await hbLockState(tag);
    if (lock.locked) return res.status(200).json({ ok: false, locked: true, retryAfterSec: lock.retryAfterSec, error: 'too many tries — locked for a bit' });
    const effective = await hbEffectiveCodeHash();
    if (!hbHashEq(hash, effective)) {
      const tripped = await hbRecordFail(tag);
      return res.status(200).json({ ok: false, locked: tripped, error: 'code not right' });
    }
    await hbClearFails(tag);
    if (action === 'hlCheck') return res.status(200).json({ ok: true });
    if (action === 'hlGet') {
      const ladderStatus = await hlGetStatusJson();
      return res.status(200).json({ ok: true, status: ladderStatus });
    }
    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('hussy ladder page action failed', action, e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* hussy-ladder:end */

/* =====================================================================
   JOB SITE ANALYZER — router block for client/api/luna-games.js
   DEPLOY STEPS (2 edits, no new api files):
   1. Paste this whole block into luna-games.js just BEFORE the
      "export default async function handler" line.
   2. In the default handler, after the ?hsig dispatch line, add:
        if (req.query && req.query.jsa !== undefined) return jsaHandler(req, res);
   ===================================================================== */

/* jobsite-analyzer:start — Job Site Analyzer (Tom's own work tool):
   /api/luna-games?jsa=1. Photo-analysis jobs + job diary storage.
   The page holds no keys and calls no AI itself: an analyze request
   is stored as a job in Upstash; the shop runner (the local machine
   that holds the Groq credential route) claims it, reads the photo
   with the vision model (qwen/qwen3.8-27b — proven 2026-11-20), and
   posts the answer back here. The runner proves itself with the
   SHA-256 of its file-only secret — only the hash ever leaves that
   machine, and the first claim registers it while the slot is unset
   (same pattern as the tda builder runner). The diary is keyed by
   the job name Tom types; entries live under jsa:diary:<slug>. */
const JSA_PHOTO_MAX = 520000;       /* base64 chars, analyzer photo */
const JSA_DIARY_PHOTO_MAX = 280000; /* base64 chars, diary photo */
const JSA_JOB_TTL = 3600;

function jsaSlug(name) {
  return String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}
async function jsaRunnerOk(bhash) {
  if (!/^[a-f0-9]{64}$/.test(String(bhash || ''))) return false;
  const out = await upstashPipeline([['GET', 'jsa:runnerhash']]);
  const stored = out && out[0] && out[0].result;
  if (!stored) {
    await upstashPipeline([['SET', 'jsa:runnerhash', String(bhash)]]);
    return true;
  }
  return stored === String(bhash);
}
async function jsaGetJob(id) {
  const out = await upstashPipeline([['GET', 'jsa:job:' + id]]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

export async function jsaHandler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'method not allowed' });
  }
  if (!process.env.NEONRUSH_UPSTASH_URL || !process.env.NEONRUSH_UPSTASH_TOKEN) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'storage not configured' });
  }
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') {
    try {
      const out = await upstashPipeline([['SMEMBERS', 'jsa:jobs']]);
      return res.status(200).json({ ok: true, jobs: (out && out[0] && out[0].result) || [] });
    } catch (e) {
      return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
    }
  }
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad request' });
  const action = String(body.action || '');
  try {
    if (action === 'jsaAnalyze') {
      const mode = body.mode === 'any' ? 'any' : 'site';
      const question = String(body.question || '').slice(0, 300);
      const photo = String(body.photo || '');
      if (!/^data:image\/jpeg;base64,/.test(photo) || photo.length > JSA_PHOTO_MAX) {
        return res.status(400).json({ ok: false, error: 'photo missing or too big' });
      }
      const id = 'j' + Date.now().toString(36) + crypto.randomBytes(4).toString('hex');
      const job = { status: 'wait', mode, question, photo, ts: Date.now() };
      await upstashPipeline([
        ['SET', 'jsa:job:' + id, JSON.stringify(job), 'EX', String(JSA_JOB_TTL)],
        ['LPUSH', 'jsa:queue', id],
        ['LTRIM', 'jsa:queue', '0', '49'],
      ]);
      return res.status(200).json({ ok: true, id });
    }
    if (action === 'jsaPoll') {
      const id = String(body.id || '');
      if (!/^j[a-z0-9]+$/.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const job = await jsaGetJob(id);
      if (!job) return res.status(200).json({ ok: true, status: 'gone' });
      if (job.status === 'done') return res.status(200).json({ ok: true, status: 'done', answer: job.answer || '' });
      if (job.status === 'error') return res.status(200).json({ ok: true, status: 'error', error: job.error || 'analysis failed' });
      return res.status(200).json({ ok: true, status: job.status });
    }
    if (action === 'jsaDiaryAdd') {
      const slug = jsaSlug(body.job);
      if (!slug) return res.status(400).json({ ok: false, error: 'job name needed' });
      const note = String(body.note || '').slice(0, 600);
      const photo = String(body.photo || '');
      if (photo && (!/^data:image\/jpeg;base64,/.test(photo) || photo.length > JSA_DIARY_PHOTO_MAX)) {
        return res.status(400).json({ ok: false, error: 'photo too big' });
      }
      if (!note && !photo) return res.status(400).json({ ok: false, error: 'nothing to save' });
      const entry = { note, photo, ts: Date.now() };
      await upstashPipeline([
        ['LPUSH', 'jsa:diary:' + slug, JSON.stringify(entry)],
        ['LTRIM', 'jsa:diary:' + slug, '0', '99'],
        ['SADD', 'jsa:jobs', slug],
      ]);
      return res.status(200).json({ ok: true });
    }
    if (action === 'jsaDiaryList') {
      const slug = jsaSlug(body.job);
      if (!slug) return res.status(400).json({ ok: false, error: 'job name needed' });
      const out = await upstashPipeline([['LRANGE', 'jsa:diary:' + slug, '0', '99']]);
      const rows = (out && out[0] && out[0].result) || [];
      const entries = rows.map((r) => { try { return JSON.parse(r); } catch (e) { return null; } }).filter(Boolean);
      return res.status(200).json({ ok: true, entries });
    }
    if (action === 'jsaClaim') {
      if (!(await jsaRunnerOk(body.bhash))) return res.status(403).json({ ok: false, error: 'runner not accepted' });
      const out = await upstashPipeline([['RPOP', 'jsa:queue']]);
      const id = out && out[0] && out[0].result;
      if (!id) return res.status(200).json({ ok: true, job: null });
      const job = await jsaGetJob(id);
      if (!job) return res.status(200).json({ ok: true, job: null });
      job.status = 'working';
      await upstashPipeline([['SET', 'jsa:job:' + id, JSON.stringify(job), 'EX', String(JSA_JOB_TTL)]]);
      return res.status(200).json({ ok: true, job: { id, mode: job.mode, question: job.question, photo: job.photo } });
    }
    if (action === 'jsaAnswer') {
      if (!(await jsaRunnerOk(body.bhash))) return res.status(403).json({ ok: false, error: 'runner not accepted' });
      const id = String(body.id || '');
      if (!/^j[a-z0-9]+$/.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const job = await jsaGetJob(id);
      if (!job) return res.status(200).json({ ok: false, error: 'job gone' });
      delete job.photo;
      if (body.error) {
        job.status = 'error';
        job.error = String(body.error).slice(0, 200);
      } else {
        job.status = 'done';
        job.answer = String(body.answer || '').slice(0, 6000);
      }
      await upstashPipeline([['SET', 'jsa:job:' + id, JSON.stringify(job), 'EX', String(JSA_JOB_TTL)]]);
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('jsa action failed', action, e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* jobsite-analyzer:end */

/* =====================================================================
   DAIRY CHECKER — AI-eyes label reader: /api/luna-games?dairy=1
   The Dairy Checker page's on-device OCR turned real curved labels
   into gibberish, so the photo path now goes to a real vision model.
   The page POSTs a downscaled label photo (action dairy-photo-start);
   it is stored as a job in Upstash (dairy:job:<id>, 600s TTL) and the
   id is pushed onto dairy:queue. The VM runner (the local machine
   that holds the Groq credential route — same pattern as the Job
   Site Analyzer runner) claims the job via dairyClaim, reads the
   photo with the vision model (qwen/qwen3.8-27b), and posts the
   structured result back via dairyAnswer, which stores it under
   dairy:result:<id> (600s TTL) and DELETES the job — the photo is
   never kept. The page polls dairy-photo-result. The runner proves
   itself with the SHA-256 of its file-only secret; only the hash
   ever leaves that machine, and the first claim registers it while
   the slot is unset (same pattern as the tda/jsa runners).
   ===================================================================== */

/* dairy-photo:start */
const DAIRY_JOB_TTL = 600;
const DAIRY_IMAGE_MAX_B64 = 2000100; /* ~1.5 MB decoded */

/* Dairy rides the shared store precedence (storePairs above): Tom's
   DB primary since Nov 30, 2026; before that the KICKBACK store —
   the NEONRUSH store hit its 500k request cap on 2026-11-21 (every
   command errored, silently). Like the original, per-command results
   are returned raw for callers to inspect; only HTTP-level failures
   fall through to the next store. */
async function dairyPipeline(cmds) {
  const pairs = storePairs();
  if (!pairs.length) throw new Error('upstash not configured');
  let lastStatus = 0;
  for (const p of pairs) {
    const r = await fetch(p.url + '/pipeline', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + p.tok, 'Content-Type': 'application/json' },
      body: JSON.stringify(cmds),
    });
    if (!r.ok) { lastStatus = r.status; continue; }
    return r.json();
  }
  throw new Error(`upstash ${lastStatus}`);
}

async function dairyRunnerOk(bhash) {
  if (!/^[a-f0-9]{64}$/.test(String(bhash || ''))) return false;
  const out = await dairyPipeline([['GET', 'dairy:runnerhash']]);
  const stored = out && out[0] && out[0].result;
  if (!stored) {
    await dairyPipeline([['SET', 'dairy:runnerhash', String(bhash)]]);
    return true;
  }
  return stored === String(bhash);
}

export async function dairyHandler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'method not allowed' });
  }
  if (!process.env.NEONRUSH_UPSTASH_URL || !process.env.NEONRUSH_UPSTASH_TOKEN) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'storage not configured' });
  }
  res.setHeader('Cache-Control', 'no-store');
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') {
    /* dairy-photo-result may ride a GET with ?id= */
    if (req.method === 'GET' && req.query && req.query.id) body = { action: 'dairy-photo-result', id: req.query.id };
    else return res.status(400).json({ ok: false, error: 'bad request' });
  }
  const action = String(body.action || '');
  try {
    if (action === 'dairy-photo-start') {
      const image = String(body.image || '');
      const mime = String(body.mime || 'image/jpeg');
      if (mime !== 'image/jpeg' && mime !== 'image/png') {
        return res.status(400).json({ ok: false, error: 'bad image type' });
      }
      if (!image || image.length > DAIRY_IMAGE_MAX_B64 || !/^[A-Za-z0-9+/=]+$/.test(image)) {
        return res.status(400).json({ ok: false, error: 'photo missing or too big' });
      }
      if (Buffer.from(image, 'base64').length > 1572864) {
        return res.status(400).json({ ok: false, error: 'photo too big' });
      }
      const id = crypto.randomBytes(8).toString('hex');
      const job = { image, mime, ts: Date.now() };
      await dairyPipeline([
        ['SET', 'dairy:job:' + id, JSON.stringify(job), 'EX', String(DAIRY_JOB_TTL)],
        ['LPUSH', 'dairy:queue', id],
        ['LTRIM', 'dairy:queue', '0', '49'],
      ]);
      return res.status(200).json({ ok: true, id });
    }
    if (action === 'dairy-photo-result') {
      const id = String(body.id || (req.query && req.query.id) || '');
      if (!/^[a-f0-9]{16}$/.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const rOut = await dairyPipeline([['GET', 'dairy:result:' + id]]);
      const raw = rOut && rOut[0] && rOut[0].result;
      if (raw) {
        let result = null;
        try { result = JSON.parse(raw); } catch (e) { result = null; }
        if (result && typeof result === 'object') {
          return res.status(200).json({ ok: true, status: 'done', ...result });
        }
        return res.status(200).json({ ok: true, status: 'done', result: raw });
      }
      const jOut = await dairyPipeline([['GET', 'dairy:job:' + id]]);
      if (jOut && jOut[0] && jOut[0].result) {
        return res.status(200).json({ ok: true, status: 'waiting' });
      }
      return res.status(200).json({ ok: true, status: 'expired' });
    }
    if (action === 'dairyClaim') {
      if (!(await dairyRunnerOk(body.bhash))) return res.status(403).json({ ok: false, error: 'runner not accepted' });
      const out = await dairyPipeline([['RPOP', 'dairy:queue']]);
      const id = out && out[0] && out[0].result;
      if (!id || !/^[a-f0-9]{16}$/.test(String(id))) return res.status(200).json({ ok: true, job: null });
      const jOut = await dairyPipeline([['GET', 'dairy:job:' + id]]);
      const raw = jOut && jOut[0] && jOut[0].result;
      if (!raw) return res.status(200).json({ ok: true, job: null });
      let job = null;
      try { job = JSON.parse(raw); } catch (e) { job = null; }
      if (!job || !job.image) return res.status(200).json({ ok: true, job: null });
      if (Date.now() - Number(job.ts || 0) > DAIRY_JOB_TTL * 1000) {
        await dairyPipeline([['DEL', 'dairy:job:' + id]]);
        return res.status(200).json({ ok: true, job: null });
      }
      return res.status(200).json({ ok: true, job: { id: String(id), image: job.image, mime: job.mime || 'image/jpeg', ts: job.ts } });
    }
    if (action === 'dairyAnswer') {
      if (!(await dairyRunnerOk(body.bhash))) return res.status(403).json({ ok: false, error: 'runner not accepted' });
      const id = String(body.id || '');
      if (!/^[a-f0-9]{16}$/.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      if (!body.result || typeof body.result !== 'object') return res.status(400).json({ ok: false, error: 'result missing' });
      await dairyPipeline([
        ['SET', 'dairy:result:' + id, JSON.stringify(body.result), 'EX', String(DAIRY_JOB_TTL)],
        ['DEL', 'dairy:job:' + id],
      ]);
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('dairy action failed', action, e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* dairy-photo:end */

/* lunc-pack:start — FROG FIGHT LUNC PACKS (client/public/frog-fight/ — the
   "Buy LUNC packs" panel in the shop area).
   Goliath's pack sales: players who don't know exchanges connect MetaMask /
   Trust Wallet on BNB Chain, pay USDT (BEP20) to GOLIATH's BNB wallet, and
   receive a pack of 10,000 NATIVE LUNC (Terra Classic) in the Terra wallet
   they pasted. The USDT goes to Goliath; the LUNC stock wallet is
   Goliath-funded; the Studio takes nothing. Same proven pattern as the
   boost minter: this router only RECORDS orders; the VM pack runner
   (~/workspace/tda-v2-work/builder-runner/lunc-pack/) verifies the BSC
   payment from the chain itself and sends the LUNC.
   Orders live in the shared-precedence store (packPipeline below —
   Tom's DB primary since Nov 30, 2026, KICKBACK/NEONRUSH fallback;
   same throw-on-error discipline as chatxPipeline). Keys:
   pack:order:<bscTxHashLower> (JSON, 30-day TTL), pack:orders (recent
   hash list), pack:runnerhash (runner gate — dairyRunnerOk pattern:
   sha256 of a file-only secret, self-registers on first use).
   THREAT MODEL: packOrder is public BY DESIGN and grants NOTHING — it
   records a payment CLAIM keyed by the BSC tx hash (one order per hash,
   ever; a conflicting reuse is refused). The runner trusts only the
   chain: the BSC tx must be a confirmed USDT transfer from the claimed
   wallet TO Goliath's BNB wallet for at least the quoted amount, and
   its hash is single-use in the runner's own state file too. A fake
   claim can therefore never produce LUNC — it sits at paid-claimed
   until the runner fails it. The terra address is validated with the
   STRICT bech32 checksum (tdaTerraAddrStrict) because real money lands
   there. Runner actions are gated by packRunnerOk like the dairy/fa2
   blocks. Statuses: paid-claimed -> sent (terraTx set) | failed (error
   set) | waiting (low LUNC stock; the runner retries on later passes). */
const PACK_ORDER_TTL_SEC = 30 * 24 * 3600;
const PACK_MAX_PACKS_PER_ORDER = 20;
/* Fees cushion (Tom's rule, Nov 22, 2026: "always purchase extra for
   processing fees"): the page offers +10% of a pack on top (1,000 LUNC
   on a 10,000 pack) so the buyer still has fee money after Luna
   Classic's 1.5% burn tax eats into their in-game spends. The order
   carries it as extraUlunc; this bound is only a sanity cap (25% of a
   pack) — the runner enforces the exact offer (page PACK_CUSHION_PCT,
   runner config cushionPct) before sending. */
const PACK_MAX_CUSHION_ULUNA_PER_PACK = 2500 * 1000000;

async function packPipeline(cmds) {
  return storePipeline(cmds, 'store');
}

async function packRunnerOk(bhash) {
  if (!/^[a-f0-9]{64}$/.test(String(bhash || ''))) return false;
  const out = await packPipeline([['GET', 'pack:runnerhash']]);
  const stored = out && out[0] && out[0].result;
  if (!stored) {
    await packPipeline([['SET', 'pack:runnerhash', String(bhash)]]);
    return true;
  }
  return stored === String(bhash);
}

async function packGetOrder(hash) {
  const out = await packPipeline([['GET', 'pack:order:' + hash]]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

async function packSaveOrder(o) {
  await packPipeline([
    ['SET', 'pack:order:' + o.bscTxHash, JSON.stringify(o), 'EX', String(PACK_ORDER_TTL_SEC)],
  ]);
  return o;
}

function packPublicOrder(o) {
  return {
    bscTxHash: o.bscTxHash, status: o.status, terraAddress: o.terraAddress,
    fromWallet: o.fromWallet, packCount: o.packCount, extraUlunc: Number(o.extraUlunc || 0), usdtQuoted: o.usdtQuoted,
    terraTx: o.terraTx || '', error: o.error || '', created: o.created || 0,
  };
}

export async function packHandler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  if (!((process.env.KICKBACK_UPSTASH_URL && process.env.KICKBACK_UPSTASH_TOKEN) ||
        (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN))) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
  res.setHeader('Cache-Control', 'no-store');
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad body' });
  const action = String(body.action || '');
  const hashOf = (v) => {
    const h = String(v || '').trim().toLowerCase();
    return /^0x[0-9a-f]{64}$/.test(h) ? h : '';
  };
  try {
    if (action === 'packOrder') {
      const bscTxHash = hashOf(body.bscTxHash);
      if (!bscTxHash) return res.status(400).json({ ok: false, error: 'bad bsc tx hash' });
      const terraAddress = String(body.terraAddress || '').trim().toLowerCase();
      if (!tdaTerraAddrStrict(terraAddress)) return res.status(400).json({ ok: false, error: 'bad terra address' });
      const fromWallet = String(body.fromWallet || '').trim().toLowerCase();
      if (!/^0x[0-9a-f]{40}$/.test(fromWallet)) return res.status(400).json({ ok: false, error: 'bad wallet' });
      const packCount = Number(body.packCount);
      if (!Number.isInteger(packCount) || packCount < 1 || packCount > PACK_MAX_PACKS_PER_ORDER) {
        return res.status(400).json({ ok: false, error: 'bad pack count' });
      }
      const extraN = body.extraUlunc === undefined || body.extraUlunc === null ? 0 : Number(body.extraUlunc);
      if (!Number.isInteger(extraN) || extraN < 0 || extraN > packCount * PACK_MAX_CUSHION_ULUNA_PER_PACK) {
        return res.status(400).json({ ok: false, error: 'bad cushion amount' });
      }
      const extraUlunc = extraN;
      const qn = Number(body.usdtQuoted);
      if (!Number.isFinite(qn) || qn <= 0 || qn > 100000) return res.status(400).json({ ok: false, error: 'bad quote' });
      const usdtQuoted = qn.toFixed(4);
      const existing = await packGetOrder(bscTxHash);
      if (existing) {
        if (existing.terraAddress === terraAddress && existing.fromWallet === fromWallet && existing.packCount === packCount && Number(existing.extraUlunc || 0) === extraUlunc) {
          return res.status(200).json({ ok: true, order: packPublicOrder(existing) });
        }
        return res.status(409).json({ ok: false, error: 'this BSC payment is already registered to a different order' });
      }
      const o = {
        bscTxHash, terraAddress, fromWallet, packCount, extraUlunc, usdtQuoted,
        status: 'paid-claimed', terraTx: '', error: '', created: Date.now(),
      };
      await packPipeline([
        ['SET', 'pack:order:' + bscTxHash, JSON.stringify(o), 'EX', String(PACK_ORDER_TTL_SEC)],
        ['LPUSH', 'pack:orders', bscTxHash],
        ['LTRIM', 'pack:orders', '0', '499'],
      ]);
      return res.status(200).json({ ok: true, order: packPublicOrder(o) });
    }
    if (action === 'packOrderStatus') {
      const bscTxHash = hashOf(body.bscTxHash);
      if (!bscTxHash) return res.status(400).json({ ok: false, error: 'bad bsc tx hash' });
      const o = await packGetOrder(bscTxHash);
      if (!o) return res.status(404).json({ ok: false, error: 'order not found' });
      return res.status(200).json({ ok: true, order: packPublicOrder(o) });
    }
    if (action === 'packOrders' || action === 'packOrderDone' || action === 'packOrderFail' || action === 'packOrderWait') {
      if (!(await packRunnerOk(body.bhash))) return res.status(403).json({ ok: false, error: 'runner not authorized' });
      if (action === 'packOrders') {
        const out = await packPipeline([['LRANGE', 'pack:orders', '0', '199']]);
        const hashes = (out && out[0] && out[0].result) || [];
        const orders = [];
        for (const h of hashes) {
          const o = await packGetOrder(h);
          if (o && (o.status === 'paid-claimed' || o.status === 'waiting')) orders.push(packPublicOrder(o));
        }
        return res.status(200).json({ ok: true, orders });
      }
      const bscTxHash = hashOf(body.bscTxHash);
      if (!bscTxHash) return res.status(400).json({ ok: false, error: 'bad bsc tx hash' });
      const o = await packGetOrder(bscTxHash);
      if (!o) return res.status(404).json({ ok: false, error: 'order not found' });
      if (action === 'packOrderDone') {
        const terraTx = String(body.terraTx || '').trim().toUpperCase();
        if (!/^[0-9A-F]{64}$/.test(terraTx)) return res.status(400).json({ ok: false, error: 'bad terra tx' });
        o.status = 'sent'; o.terraTx = terraTx; o.error = ''; o.doneAt = Date.now();
      } else if (action === 'packOrderFail') {
        if (o.status === 'sent') return res.status(200).json({ ok: true, order: packPublicOrder(o) });
        o.status = 'failed'; o.error = String(body.error || 'payment could not be verified').slice(0, 140);
      } else {
        if (o.status === 'sent') return res.status(200).json({ ok: true, order: packPublicOrder(o) });
        o.status = 'waiting'; o.error = String(body.error || 'waiting for LUNC stock').slice(0, 140);
      }
      await packSaveOrder(o);
      return res.status(200).json({ ok: true, order: packPublicOrder(o) });
    }
    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('pack action failed', action, e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* lunc-pack:end */

/* frog-rewards:start
   Frog Fight LUNC REWARDS (Goliath's spec, approved by Tom Nov 22,
   2026 — see ~/workspace/frog-economy-plan.md and
   ~/workspace/frog-rewards-notes.md). NFT holders earn LUNC for
   fighting: 3 LUNC per ROUND won + a 10 LUNC bonus for beating the
   7th opponent. Mapped to the game's real structure (read from
   frog-fight/index.html): a match is best-of-3 rounds vs one rival —
   the player takes a match with exactly 2 round wins — and the
   ladder has exactly 7 rivals, the 7th being THE FROG KING
   (RIVALS[6]). So one match can earn at most 2 x 3 + 10 = 16 LUNC;
   the router RECOMPUTES the amount from (roundsWon, matchWon,
   rivalIdx) with consistency rules (won => roundsWon = 2, lost =>
   roundsWon <= 1) and never trusts a client-named amount — that
   recomputation IS the per-fight cap.
   Balances live server-side per wallet in the KICKBACK Upstash
   store (packPipeline transport; NEONRUSH is capped). The router
   verifies NFT ownership ON-CHAIN (LCD smart query against all
   three Frogztrik fighter contracts) before crediting — a
   non-holder earns nothing, whatever the client claims. One credit
   per (wallet, fightId) via SET NX. Withdrawal requests (public,
   holder + balance >= 300 LUNC, one pending at a time) move the
   FULL balance out of the spendable balance into the request;
   the VM rewards runner pays them on MONDAYS (ET) only, from the
   dedicated rewards wallet, grossed up for the burn tax. Requests
   may be filed any day; they are PAID on Mondays. Season = 30
   days from 2026-11-22 (epoch below); season match-wins are
   tracked per holder wallet for the season ranking — prize
   amounts are NOT set by Goliath yet, so there is deliberately
   NO prize payout logic here. Runner actions are gated by
   ffrRunnerOk (own key, dairy-style self-register). */
const FFR_PER_ROUND_LUNC = 3;
const FFR_KING_BONUS_LUNC = 10;
const FFR_MIN_WITHDRAW_LUNC = 100; /* GG-A87BB2: matches the live config (100 since Nov 25, 2026) — was 300 */
const FFR_LAST_RIVAL_IDX = 6; /* RIVALS[6] = THE FROG KING, of 7 */
const FFR_SEASON_EPOCH_MS = Date.UTC(2026, 10, 22); /* Nov 22, 2026 */
const FFR_SEASON_MS = 30 * 24 * 3600 * 1000;
const FFR_FIGHT_TTL_SEC = 30 * 24 * 3600;
const FFR_REQ_TTL_SEC = 90 * 24 * 3600;
const FFR_HOLDER_CACHE_SEC = 600;
const FFR_LCD = 'https://terra-classic-lcd.publicnode.com';
const FFR_FIGHTER_CONTRACTS = [
  'terra1pwyv50whk9xllqnyna4p5g9n0qt4nslg70g799', /* Frogztrik (86) */
  'terra1gah2e0ly97uz5hg7c48an6n9r5vxexq90wwwlv4jpg3ve8yhphjqtx4dmu', /* The Amphibians (98) */
  'terra1s4zze0rhjd73qpze0hr3av7g9nsp2te0snp5kd4qe6mugtsewk6q27ah9q', /* FROGZ KAIJU (123) */
  'terra19sqcm49qfh32lukn5yt503ql07rhu2hy6q2ccx0npqj4n2ph3gtsc6x3dc', /* NEW FROG Fighters (NFROG) — Goliath Stage D, Nov 24, 2026 */
];

/* ================= NEW FROG metadata (Stage D) =================
   GET ?ffmeta=1&id=<n> — the token_uri target for NFROG tokens.
   The variant function is a deliberate mirror of ffnew-data.mjs
   (builder-runner) so this JSON always matches the on-chain
   extension the mint pass wrote. */
const NFROG_CLASS_PATTERN = ['Green', 'Green', 'Warrior', 'Green', 'Blue', 'Soldier', 'Green', 'Warrior', 'Cosmo', 'Green',
                             'Blue', 'Warrior', 'Soldier', 'Green', 'Special', 'Blue', 'Warrior', 'Green', 'Cosmo', 'Gold'];
const NFROG_RARITY_PATTERN = ['Common', 'Common', 'Common', 'Common', 'Common', 'Common', 'Common', 'Common', 'Common', 'Common',
                              'Rare', 'Rare', 'Rare', 'Rare', 'Rare', 'Rare', 'Epic', 'Epic', 'Epic', 'Legendary'];
const NFROG_ABILITIES = ['Tongue Lash', 'Swamp Dash', 'Iron Skin', 'Venom Spit', 'Leap Slam', 'Mud Guard'];
const NFROG_POWER_BASE = { Common: 15, Rare: 30, Epic: 48, Legendary: 70 };
function ffmetaHandler(req, res) {
  const n = Math.floor(Number((req.query && req.query.id) || 0));
  if (!(n >= 1 && n <= 10000)) { res.status(404).json({ error: 'no such token' }); return; }
  const cls = NFROG_CLASS_PATTERN[(n - 1) % 20];
  const rarity = NFROG_RARITY_PATTERN[((n - 1) * 7) % 20];
  const ability = NFROG_ABILITIES[(n - 1) % 6];
  const power = NFROG_POWER_BASE[rarity] + ((n * 13) % 16);
  const pad = String(n).padStart(3, '0');
  const name = 'Frog Fighter #' + pad;
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.status(200).json({
    name,
    image: 'https://frg-fight-club.vercel.app/frog-fight/newfrog-art/' + cls.toLowerCase() + '.jpg?e=' + pad,
    description: name + ' — a Frog Fighter NFT for the Frog Fight game. ' + cls + ' class · ' + rarity + ' · Ability: ' + ability + ' · Power ' + power + '.',
    attributes: [
      { trait_type: 'Collection', value: 'Frog Fighter' },
      { trait_type: 'Skin', value: cls },
      { trait_type: 'Rarity', value: rarity },
      { trait_type: 'Ability', value: ability },
      { trait_type: 'Power', value: String(power) },
      { trait_type: 'Edition', value: String(n) },
    ],
  });
}

function ffrSeason(now) {
  const t = Number(now || Date.now());
  const idx = Math.max(0, Math.floor((t - FFR_SEASON_EPOCH_MS) / FFR_SEASON_MS));
  const startMs = FFR_SEASON_EPOCH_MS + idx * FFR_SEASON_MS;
  const endMs = startMs + FFR_SEASON_MS;
  return { id: idx + 1, startMs, endMs, daysLeft: Math.max(0, Math.ceil((endMs - t) / 86400000)) };
}

async function ffrRunnerOk(bhash) {
  if (!/^[a-f0-9]{64}$/.test(String(bhash || ''))) return false;
  const out = await packPipeline([['GET', 'ffr:runnerhash']]);
  const stored = out && out[0] && out[0].result;
  if (!stored) {
    await packPipeline([['SET', 'ffr:runnerhash', String(bhash)]]);
    return true;
  }
  return stored === String(bhash);
}

function ffrBlankBal() {
  return { balLunc: 0, pendingLunc: 0, pendingReq: '', seasonId: 0, seasonWins: 0, seasonFights: 0, totalEarnedLunc: 0, totalPaidLunc: 0, updated: 0 };
}
async function ffrGetBal(wallet) {
  const out = await packPipeline([['GET', 'ffr:bal:' + wallet]]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return ffrBlankBal();
  try { return { ...ffrBlankBal(), ...JSON.parse(raw) }; } catch (e) { return ffrBlankBal(); }
}
async function ffrSaveBal(wallet, b) {
  b.updated = Date.now();
  await packPipeline([['SET', 'ffr:bal:' + wallet, JSON.stringify(b)]]);
  return b;
}
/* ---------- Unclaimed-rewards burn (Goliath, Nov 24, 2026) ----------
   "Unclaimed rewards burn on Tuesday at 12am, giving a 24h
   withdrawal window": the withdrawal window opens Monday 12:00 ET
   (the configured payout moment); rewards not claimed (turned
   into a withdrawal request) by Tuesday 00:00 ET are BURNED —
   the balance simply zeroes; no coins move, the rewards are
   ledger balances. Implementation: every credit lands in a "lot"
   stamped with its burn deadline (bal.lots: [{amt, dl}]); balLunc
   is always the sum of the live lots. A credit made WHILE a claim
   window is open belongs to the NEXT cycle (its deadline is the
   following Tuesday), so the currently-accruing week is never
   burned. Legacy records (no lots) are migrated on first touch
   with the upcoming Tuesday deadline — never retro-burned.
   Burns are applied lazily on every balance touch (credit /
   balance / withdraw / runner sweep) and recorded in the
   append-only ffr:burns list for the owner panel. Amounts already
   moved into a pending withdrawal request never burn. */
function ffrRound6(n) { return Math.round(Number(n || 0) * 1e6) / 1e6; }
function ffrEtParts(ms) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(new Date(ms));
  const p = {};
  for (const x of parts) p[x.type] = x.value;
  const wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[p.weekday];
  return { y: Number(p.year), mo: Number(p.month), d: Number(p.day), hh: Number(p.hour), mi: Number(p.minute), ss: Number(p.second), wd };
}
/* The UTC instant of an America/New_York wall-clock time, via a
   two-pass offset correction against Intl. */
function ffrEtInstant(y, mo, d, hh, mi) {
  let guess = Date.UTC(y, mo - 1, d, hh, mi, 0);
  for (let i = 0; i < 2; i++) {
    const p = ffrEtParts(guess);
    const wallAsUtc = Date.UTC(p.y, p.mo - 1, p.d, p.hh, p.mi, p.ss);
    guess += Date.UTC(y, mo - 1, d, hh, mi, 0) - wallAsUtc;
  }
  return guess;
}
/* First Tuesday 00:00 ET strictly after ms. */
function ffrTueMidnightAfter(ms) {
  const p = ffrEtParts(ms);
  for (let add = 0; add < 10; add++) {
    const dt = new Date(Date.UTC(p.y, p.mo - 1, p.d + add));
    if (dt.getUTCDay() !== 2) continue;
    const cand = ffrEtInstant(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate(), 0, 0);
    if (cand > ms) return cand;
  }
  return ms + 7 * 24 * 3600 * 1000; /* unreachable in practice */
}
/* Burn deadline for a credit made at ms: the Tuesday 00:00 ET that
   closes the claim window for its cycle. A credit made inside an
   open window (Mon 12:00 ET → Tue 00:00 ET, i.e. the 12h before
   that Tuesday) belongs to the NEXT cycle. */
function ffrClaimDeadlineFor(ms) {
  const tue = ffrTueMidnightAfter(ms);
  if (ms >= tue - 12 * 3600 * 1000) return ffrTueMidnightAfter(tue);
  return tue;
}
function ffrLotsInit(bal, now) {
  if (Array.isArray(bal.lots)) return bal;
  const amt = ffrRound6(bal.balLunc);
  bal.lots = amt > 0 ? [{ amt, dl: ffrTueMidnightAfter(now) }] : [];
  return bal;
}
function ffrLotsSum(bal) {
  return ffrRound6((bal.lots || []).reduce((s, l) => s + Number(l.amt || 0), 0));
}
/* Drop expired lots from a record in memory; returns the amount
   burned. balLunc is re-derived from the surviving lots. */
function ffrApplyBurn(bal, now) {
  ffrLotsInit(bal, now);
  let burned = 0;
  const keep = [];
  for (const l of bal.lots) {
    const amt = ffrRound6(l.amt), dl = Number(l.dl || 0);
    if (amt > 0 && dl > 0 && dl <= now) burned += amt;
    else if (amt > 0) keep.push({ amt, dl });
  }
  bal.lots = keep;
  bal.balLunc = ffrLotsSum(bal);
  return ffrRound6(burned);
}
/* Apply + persist the burn for one wallet; returns the amount
   burned (0 when nothing expired). Also performs the one-time
   legacy lots migration. */
async function ffrBurnWallet(wallet) {
  const out = await packPipeline([['GET', 'ffr:bal:' + wallet]]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return 0;
  let bal;
  try { bal = { ...ffrBlankBal(), ...JSON.parse(raw) }; } catch (e) { return 0; }
  const hadLots = Array.isArray(bal.lots);
  const burned = ffrApplyBurn(bal, Date.now());
  if (burned > 0 || !hadLots) {
    await ffrSaveBal(wallet, bal);
    if (burned > 0) {
      try {
        await packPipeline([
          ['LPUSH', 'ffr:burns', JSON.stringify({ ts: Date.now(), wallet, amountLunc: burned })],
          ['LTRIM', 'ffr:burns', '0', '199'],
        ]);
      } catch (e) { /* burn log is best-effort; the zeroing already persisted */ }
    }
  }
  return burned;
}
/* Balance read with the burn applied and persisted first — every
   player-facing path goes through here so an expired balance is
   never shown or paid. */
async function ffrGetBalLive(wallet) {
  await ffrBurnWallet(wallet);
  return ffrGetBal(wallet);
}

/* Effective season counters: a record written in an older season
   reads as zero for the current one (rolled over on next write). */
function ffrSeasonView(b, season) {
  if (Number(b.seasonId) !== season.id) return { wins: 0, fights: 0 };
  return { wins: Number(b.seasonWins || 0), fights: Number(b.seasonFights || 0) };
}

async function ffrIsHolder(wallet) {
  const cached = await packPipeline([['GET', 'ffr:holder:' + wallet]]);
  const cv = cached && cached[0] && cached[0].result;
  if (cv === '1') return true;
  if (cv === '0') return false;
  let holder = false;
  let answered = 0;
  const q = Buffer.from(JSON.stringify({ tokens: { owner: wallet, limit: 1 } })).toString('base64');
  for (const c of FFR_FIGHTER_CONTRACTS) {
    try {
      /* Per-query timeout: the public LCD stalls often enough
         that an unbounded fetch can hang this whole request
         until the platform kills it (the caller then shows
         "couldn't load"). 4s per contract is generous — a
         healthy LCD answers in well under 1s. */
      const ctl = new AbortController();
      const to = setTimeout(() => ctl.abort(), 4000);
      let r;
      try { r = await fetch(FFR_LCD + '/cosmwasm/wasm/v1/contract/' + c + '/smart/' + q, { signal: ctl.signal }); }
      finally { clearTimeout(to); }
      if (!r.ok) continue;
      answered++;
      const j = await r.json();
      const ids = (j && j.data && (j.data.ids || j.data.tokens)) || [];
      if (ids.length > 0) { holder = true; break; }
    } catch (e) { /* try the next contract */ }
  }
  /* Cache ONLY a definitive answer: tokens found, or every
     contract answered empty. If the LCD errored or timed out on
     any contract, "not a holder" is only a guess — caching it
     would brand a real holder a non-holder for the whole TTL
     (and block their withdraw with a 403). */
  if (holder || answered === FFR_FIGHTER_CONTRACTS.length) {
    try { await packPipeline([['SET', 'ffr:holder:' + wallet, holder ? '1' : '0', 'EX', String(FFR_HOLDER_CACHE_SEC)]]); } catch (e) {}
  }
  return holder;
}

async function ffrGetReq(id) {
  const out = await packPipeline([['GET', 'ffr:req:' + id]]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}
async function ffrSaveReq(o) {
  await packPipeline([['SET', 'ffr:req:' + o.id, JSON.stringify(o), 'EX', String(FFR_REQ_TTL_SEC)]]);
  return o;
}
function ffrPublicReq(o) {
  return { id: o.id, wallet: o.wallet, amountLunc: o.amountLunc, status: o.status, terraTx: o.terraTx || '', note: o.note || '', created: o.created || 0, paidAt: o.paidAt || 0 };
}
async function ffrSeasonTop(season) {
  const out = await packPipeline([['HGETALL', 'ffr:season:' + season.id + ':wins']]);
  const flat = (out && out[0] && out[0].result) || [];
  const rows = [];
  for (let i = 0; i + 1 < flat.length; i += 2) rows.push({ wallet: flat[i], wins: Number(flat[i + 1] || 0) });
  rows.sort((a, b) => b.wins - a.wins);
  return rows.slice(0, 10);
}

/* Display name for the public ranking ladder: the game page sends
   the player's per-wallet name with its balance/credit posts and
   it is kept on the balance record (bal.name). Sanitized hard —
   it is rendered on every visitor's screen. */
function ffrCleanName(v) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 16);
}

/* The global ranking ladder (Goliath, Nov 24, 2026): every NFT
   holder's CURRENT-season record, read from the same balance
   records ffrCredit maintains. seasonFights only ever moves in
   ffrCredit's holder-verified, fight-id-deduped path, so every
   row here is a verified holder who actually fought this season —
   the ladder's qualification and counting are unchanged; this is
   a read-only view of them, served identically to every visitor
   whether or not they have looked up a wallet. (The old ladder
   card rendered only the viewer's own phone-local record, so a
   fresh player saw no ranking at all and nobody saw the other
   players.) */
async function ffrLadderRows(season) {
  const keys = [];
  const seen = new Set();
  let cursor = '0';
  for (let page = 0; page < 100; page++) {
    const out = await packPipeline([['SCAN', cursor, 'MATCH', 'ffr:bal:*', 'COUNT', '500']]);
    const r = (out && out[0] && out[0].result) || [];
    cursor = String(r[0] || '0');
    if (Array.isArray(r[1])) for (const k of r[1]) { if (!seen.has(k)) { seen.add(k); keys.push(k); } }
    if (cursor === '0') break;
  }
  const rows = [];
  for (let i = 0; i < keys.length; i += 100) {
    const batch = keys.slice(i, i + 100);
    const out = await packPipeline(batch.map((k) => ['GET', k]));
    for (let j = 0; j < out.length; j++) {
      const raw = out[j] && out[j].result;
      if (!raw) continue;
      let b; try { b = JSON.parse(raw); } catch (e) { continue; }
      if (Number(b.seasonId) !== season.id) continue;
      const fights = Number(b.seasonFights || 0);
      if (!(fights > 0)) continue;
      rows.push({ wallet: batch[j].slice('ffr:bal:'.length), name: ffrCleanName(b.name), fights, wins: Number(b.seasonWins || 0) });
    }
  }
  rows.sort((a, b) => (b.wins - a.wins) ||
    ((b.fights ? b.wins / b.fights : 0) - (a.fights ? a.wins / a.fights : 0)) ||
    (b.fights - a.fights) || (a.wallet < b.wallet ? -1 : 1));
  return rows;
}

/* PUBLIC Monday-payout pot (Goliath, Nov 22, 2026): the total of
   every player's server-side rewards balance — spendable balLunc
   plus pendingLunc already moved into a withdrawal request — i.e.
   everything accumulated to be paid on Monday, plus the count of
   players holding a positive total. Aggregate ONLY: no wallet
   addresses or per-player data ever leave this read. Display-only;
   it moves nothing. */
async function ffrPotRead() {
  const keys = [];
  let cursor = '0';
  for (let page = 0; page < 100; page++) {
    const out = await packPipeline([['SCAN', cursor, 'MATCH', 'ffr:bal:*', 'COUNT', '500']]);
    const r = (out && out[0] && out[0].result) || [];
    cursor = String(r[0] || '0');
    if (Array.isArray(r[1])) for (const k of r[1]) keys.push(k);
    if (cursor === '0') break;
  }
  let spendable = 0, requested = 0, players = 0;
  for (let i = 0; i < keys.length; i += 100) {
    const out = await packPipeline(keys.slice(i, i + 100).map((k) => ['GET', k]));
    for (const item of out) {
      const raw = item && item.result;
      if (!raw) continue;
      let b; try { b = JSON.parse(raw); } catch (e) { continue; }
      ffrApplyBurn(b, Date.now()); /* in-memory only — expired lots never inflate the pot */
      const s = Number(b.balLunc || 0), p = Number(b.pendingLunc || 0);
      if (s + p > 0) players++;
      spendable += s; requested += p;
    }
  }
  const round = (n) => Math.round(n * 1e6) / 1e6;
  return { ok: true, totalLunc: round(spendable + requested), spendableLunc: round(spendable), requestedLunc: round(requested), players };
}

/* ---------- Owner admin + live config (Goliath, Nov 22, 2026) ----------
   Goliath runs his own rewards settings from the /ff-admin/ panel.
   Config lives in ONE store key (ffr:config, JSON); every reader
   merges it over the defaults below, so an unset config behaves
   EXACTLY like the original hardcoded system (3 / 10 / 300 /
   Monday / 12:00 / not paused / the dedicated rewards wallet).
   The owner code's SHA-256 lives in ffr:adminhash. It is NOT
   seeded by us: while unset, admin data is never served and the
   panel's first-run flow (ffrAdminSetCode) lets Goliath set his
   own code on his first visit. Only the hash is ever stored.
   Payout history is an append-only list (ffr:history), written
   by ffrReqDone as each request is marked paid. The payout
   runner reports which wallet its key signs for in
   ffr:keystatus, which the panel compares against the configured
   payout wallet for the "Signing key loaded: YES/NO" line. */
const FFR_DEFAULT_CONFIG = {
  perRound: FFR_PER_ROUND_LUNC, kingBonus: FFR_KING_BONUS_LUNC, minWithdraw: FFR_MIN_WITHDRAW_LUNC,
  /* GG-917CC4: owner's payout cap — the most LUNC one withdrawal
     request may carry. 0 = no cap (the original behaviour: a
     withdrawal takes the whole balance). Enforced in ffrWithdraw. */
  maxWithdraw: 0,
  payWeekday: 1, payTimeET: '12:00', paused: false,
  /* Goliath's OWN rewards wallet (he created it and sent the
     address Nov 22, 2026 20:52 ET; fresh account). It is the
     CONFIGURED payout wallet from the start. Until his key is
     loaded on the runner side, ffr:keystatus reports the wallet
     the runner CAN sign for (the dedicated wallet created
     Nov 22, 2026) and payouts keep running from THAT wallet —
     the panel shows "Signing key loaded: NO" for this one. */
  payoutWallet: 'terra1h8drf2d0rqckx65rzd5ll4ljdyuhd6mjw0glav',
};
async function ffrGetConfig() {
  try {
    const out = await packPipeline([['GET', 'ffr:config']]);
    const raw = out && out[0] && out[0].result;
    if (raw) return { ...FFR_DEFAULT_CONFIG, ...JSON.parse(raw) };
  } catch (e) { /* fall through to defaults */ }
  return { ...FFR_DEFAULT_CONFIG };
}
function ffrAdminHashOf(code) {
  return crypto.createHash('sha256').update('ffr-admin:' + String(code || '')).digest('hex');
}
async function ffrAdminStoredHash() {
  const out = await packPipeline([['GET', 'ffr:adminhash']]);
  return (out && out[0] && out[0].result) || '';
}
async function ffrAdminOk(code) {
  const stored = await ffrAdminStoredHash();
  if (!stored || !code) return false;
  const h = ffrAdminHashOf(code);
  if (h.length !== stored.length) return false;
  try { return crypto.timingSafeEqual(Buffer.from(h), Buffer.from(stored)); } catch (e) { return false; }
}

/* Manual payout (owner panel button, Nov 29, 2026): the panel
   sets ffr:manualpayout; the rewards runner checks it each pass
   and, when set, runs a normal payout pass immediately (the
   weekday/time gates are bypassed; every other rule unchanged).
   The runner clears the flag only when it reports the outcome
   into ffr:manualpayout:last, so a crashed or offline pass
   leaves the request standing for the next pass — and a request
   can never be paid twice (ffrRequests serves pending only,
   ffrReqDone is idempotent, and the runner's own state file
   adopts sends whose API write was lost). */
const FFR_MANUAL_KEY = 'ffr:manualpayout';
const FFR_MANUAL_LAST_KEY = 'ffr:manualpayout:last';
async function ffrManualState() {
  const out = await packPipeline([['GET', FFR_MANUAL_KEY], ['GET', FFR_MANUAL_LAST_KEY]]);
  let req = null, last = null;
  try { req = out && out[0] && out[0].result ? JSON.parse(out[0].result) : null; } catch (e) {}
  try { last = out && out[1] && out[1].result ? JSON.parse(out[1].result) : null; } catch (e) {}
  return { requested: !!req, requestedTs: req && req.ts ? Number(req.ts) : 0, last };
}
/* Validate an owner config patch. Returns {patch} or {error}.
   Ranges are sanity bounds, not policy: amounts positive and
   finite, weekday 0..6, time HH:MM 24h, wallet a strict Terra
   address. */
function ffrValidConfigPatch(p) {
  if (!p || typeof p !== 'object') return { error: 'bad config' };
  const patch = {};
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : NaN);
  const round6 = (n) => Math.round(n * 1e6) / 1e6;
  if (p.perRound !== undefined) { const n = num(p.perRound); if (!(n > 0 && n <= 1000)) return { error: 'perRound out of range' }; patch.perRound = round6(n); }
  if (p.kingBonus !== undefined) { const n = num(p.kingBonus); if (!(n >= 0 && n <= 10000)) return { error: 'kingBonus out of range' }; patch.kingBonus = round6(n); }
  if (p.minWithdraw !== undefined) { const n = num(p.minWithdraw); if (!(n >= 0 && n <= 10000000)) return { error: 'minWithdraw out of range' }; patch.minWithdraw = round6(n); }
  if (p.maxWithdraw !== undefined) { const n = num(p.maxWithdraw); if (!(n >= 0 && n <= 10000000)) return { error: 'maxWithdraw out of range' }; patch.maxWithdraw = round6(n); }
  if (p.payWeekday !== undefined) { const n = num(p.payWeekday); if (!Number.isInteger(n) || n < 0 || n > 6) return { error: 'payWeekday out of range' }; patch.payWeekday = n; }
  if (p.payTimeET !== undefined) {
    const s = String(p.payTimeET || '');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(s)) return { error: 'payTimeET must be HH:MM' };
    patch.payTimeET = s;
  }
  if (p.paused !== undefined) { if (typeof p.paused !== 'boolean') return { error: 'paused must be boolean' }; patch.paused = p.paused; }
  if (p.payoutWallet !== undefined) {
    const w = String(p.payoutWallet || '').trim().toLowerCase();
    if (!tdaTerraAddrStrict(w)) return { error: 'payoutWallet is not a valid Terra address' };
    patch.payoutWallet = w;
  }
  if (!Object.keys(patch).length) return { error: 'empty config patch' };
  return { patch };
}
/* Per-player pending list for the owner panel — the pot read, but
   per wallet. Admin-gated at the action level: it exposes wallet
   addresses, unlike the public aggregate. */
async function ffrPendingList() {
  const keys = [];
  let cursor = '0';
  for (let page = 0; page < 100; page++) {
    const out = await packPipeline([['SCAN', cursor, 'MATCH', 'ffr:bal:*', 'COUNT', '500']]);
    const r = (out && out[0] && out[0].result) || [];
    cursor = String(r[0] || '0');
    if (Array.isArray(r[1])) for (const k of r[1]) keys.push(k);
    if (cursor === '0') break;
  }
  const rows = [];
  for (let i = 0; i < keys.length; i += 100) {
    const batch = keys.slice(i, i + 100);
    const out = await packPipeline(batch.map((k) => ['GET', k]));
    for (let j = 0; j < batch.length; j++) {
      const raw = out && out[j] && out[j].result;
      if (!raw) continue;
      let b; try { b = JSON.parse(raw); } catch (e) { continue; }
      ffrApplyBurn(b, Date.now()); /* in-memory only — the panel never shows expired money */
      const s = Number(b.balLunc || 0), p = Number(b.pendingLunc || 0);
      if (s + p <= 0) continue;
      rows.push({ wallet: batch[j].slice('ffr:bal:'.length), balLunc: s, pendingLunc: p, totalLunc: Math.round((s + p) * 1e6) / 1e6 });
    }
  }
  rows.sort((a, b) => b.totalLunc - a.totalLunc);
  return rows;
}
async function ffrHistoryList() {
  const out = await packPipeline([['LRANGE', 'ffr:history', '0', '99']]);
  const raw = (out && out[0] && out[0].result) || [];
  const rows = [];
  for (const s of raw) { try { rows.push(JSON.parse(s)); } catch (e) { /* skip a bad row */ } }
  return rows;
}
async function ffrKeyStatus(cfg) {
  let ks = null;
  try {
    const out = await packPipeline([['GET', 'ffr:keystatus']]);
    const raw = out && out[0] && out[0].result;
    if (raw) ks = JSON.parse(raw);
  } catch (e) { /* no runner report yet */ }
  const wallet = ks && ks.wallet ? String(ks.wallet) : '';
  return { loaded: !!wallet && wallet === cfg.payoutWallet, wallet, ts: ks && ks.ts ? Number(ks.ts) : 0 };
}

/* frog-lives:start
   Frog Fight DAILY LIVES + LIFE BOXES (Goliath's spec, Nov 24,
   2026): "we have to limit the fights per day... a lives counter
   in the top corner of the screen, with 50 lives (cut to 20 by
   Goliath on Nov 24, 2026 — see FFL_DAILY_FREE) — each time a
   player starts the FIRST match it deducts 1 life. That limits
   bot abuse. Add to the market life boxes: 10 lives for 150 LUNC
   (these are NOT NFTs — the LUNC for extra lives goes to the
   rewards wallet). Extra lives can only be bought 2 times per
   day."
   Goliath's clarification (Nov 24, 2026, after the first ship):
   a "combate" is ONE fight vs ONE opponent (can end 2-0 or 2-1);
   a "ronda" (run) starts when the player presses Fight and ends
   when they beat the King or lose. The life is charged ONCE per
   RUN, at run start — the later fights inside the same run
   (NEXT RIVAL continuations) cost nothing.
   Lives are server-side per Terra wallet per ET calendar day in
   the KICKBACK store (packPipeline): ffl:state:<wallet> JSON
   {day, used, bonus, bought, missionDay} — available = FFL_DAILY_FREE - used + bonus;
   DAILY MISSION (GG-0438EB): ffLifeMission adds FFL_MISSION_LIVES
   (+3) into the SAME bonus pool and stamps missionDay = today;
   one claim per wallet per day, enforced here server-side. X
   offers no API to verify a like/retweet, so the social action
   itself is honor-system by design — only the once-a-day limit
   is enforced, and nothing anywhere claims a verification.
   everything resets at the ET day boundary (unused bonus lives
   expire with the day; that IS the daily limit). Run starts go
   through ffLifeStart keyed on a per-run id with SET NX dedupe,
   so a retried start never double-charges and a new run always
   charges exactly 1.
   Life Box orders mirror the pack order discipline: the page
   creates the order FIRST (ffLifeOrder — public, grants nothing,
   enforces the 2/day cap counting today's settled + awaiting
   orders), the player then sends exactly 150 LUNC from their
   wallet to the REWARDS wallet with memo "FFLIFE <id>", and the
   pack runner (extended pass) verifies the payment ON-CHAIN via
   LCD (sender, amount, memo, success) before ffLifeOrderDone
   credits +10 bonus lives. Runner actions are gated by
   packRunnerOk — the same bhash the pack runner already uses. */
const FFL_DAILY_FREE = 20; /* Goliath, Nov 24, 2026: daily free lives cut 50 → 20 */
const FFL_BOX_LIVES = 10;
const FFL_BOX_PRICE_LUNC = 150;
const FFL_BOX_PRICE_ULUNA = '150000000';
const FFL_MAX_BOXES_PER_DAY = 2;
const FFL_MISSION_LIVES = 3; /* Daily mission (Goliath GG-0438EB, Nov 25, 2026): +3 lives, once per wallet per day */
const FFL_REWARDS_WALLET = 'terra1h8drf2d0rqckx65rzd5ll4ljdyuhd6mjw0glav';
const FFL_STATE_TTL_SEC = 3 * 24 * 3600;
const FFL_ORDER_TTL_SEC = 24 * 3600;

function fflDay(now) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(now || Date.now()));
  const p = {};
  for (const x of parts) p[x.type] = x.value;
  return p.year + '-' + p.month + '-' + p.day;
}
function fflBlank(day) { return { day, used: 0, bonus: 0, bought: 0, missionDay: '' }; }
async function fflGetState(wallet) {
  const day = fflDay(Date.now());
  const out = await packPipeline([['GET', 'ffl:state:' + wallet]]);
  const raw = out && out[0] && out[0].result;
  if (raw) {
    try {
      const s = { ...fflBlank(day), ...JSON.parse(raw) };
      if (s.day === day) return s;
    } catch (e) { /* fall through to a fresh day */ }
  }
  return fflBlank(day);
}
async function fflSaveState(wallet, s) {
  await packPipeline([['SET', 'ffl:state:' + wallet, JSON.stringify(s), 'EX', String(FFL_STATE_TTL_SEC)]]);
  return s;
}
function fflView(s, awaiting) {
  return {
    lives: Math.max(0, FFL_DAILY_FREE - Number(s.used || 0) + Number(s.bonus || 0)),
    freeLeft: Math.max(0, FFL_DAILY_FREE - Number(s.used || 0)),
    used: Number(s.used || 0), bonus: Number(s.bonus || 0),
    boughtToday: Number(s.bought || 0), awaitingBoxes: Number(awaiting || 0),
    missionClaimed: String(s.missionDay || '') === s.day, missionLives: FFL_MISSION_LIVES,
    dailyFree: FFL_DAILY_FREE, boxLives: FFL_BOX_LIVES, boxPriceLunc: FFL_BOX_PRICE_LUNC,
    maxBoxes: FFL_MAX_BOXES_PER_DAY, day: s.day, rewardsWallet: FFL_REWARDS_WALLET,
  };
}
async function fflGetOrder(id) {
  const out = await packPipeline([['GET', 'ffl:order:' + id]]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}
async function fflSaveOrder(o) {
  await packPipeline([['SET', 'ffl:order:' + o.id, JSON.stringify(o), 'EX', String(FFL_ORDER_TTL_SEC)]]);
  return o;
}
async function fflTodayOrders(wallet) {
  const day = fflDay(Date.now());
  const out = await packPipeline([['LRANGE', 'ffl:orders', '0', '199']]);
  const ids = (out && out[0] && out[0].result) || [];
  const rows = [];
  for (const id of ids) {
    const o = await fflGetOrder(id);
    if (o && o.wallet === wallet && o.day === day) rows.push(o);
  }
  return rows;
}
function fflPublicOrder(o) {
  return {
    id: o.id, wallet: o.wallet, payFrom: o.payFrom, status: o.status,
    priceLunc: FFL_BOX_PRICE_LUNC, lives: FFL_BOX_LIVES,
    memo: 'FFLIFE ' + o.id, payTo: FFL_REWARDS_WALLET,
    terraTx: o.terraTx || '', error: o.error || '', created: o.created || 0,
  };
}
/* frog-lives:end */

/* ================= Frog Fight extras: P2P fighter market (Stage E),
   Refer & Earn (Stage F), ADs x vidas (Stage G) — Goliath, Nov 24, 2026.
   One handler (?ffx=1), KICKBACK store via packPipeline, same
   discipline as the rest of the game: public actions grant nothing
   on their own word — the VM services verify everything on-chain
   and write back through runner-gated actions (ffrRunnerOk). */
const FFX_GOLIATH = 'terra183yjyennklj77uc47txds9mmpu6vlaecaxk66g';
/* Stage E config: P2P sale royalty — Goliath's ruling Nov 24, 2026
   is 7% to his wallet (config value, mirrored in the market
   service's ffnew-config.json royaltyPct). */
const FFMKT_ROYALTY_PCT = 7;
const FFMKT_CONTRACTS = {
  NFROG: 'terra19sqcm49qfh32lukn5yt503ql07rhu2hy6q2ccx0npqj4n2ph3gtsc6x3dc',
  FROGZ: 'terra1pwyv50whk9xllqnyna4p5g9n0qt4nslg70g799',
  AMPH: 'terra1gah2e0ly97uz5hg7c48an6n9r5vxexq90wwwlv4jpg3ve8yhphjqtx4dmu',
  KAIJU: 'terra1s4zze0rhjd73qpze0hr3av7g9nsp2te0snp5kd4qe6mugtsewk6q27ah9q',
};
const FFMKT_TTL_SEC = 30 * 24 * 3600;
/* GG-FB35B1 / GG-5A49C2 (Nov 26, 2026): the market operator — the
   service wallet that moves listed NFTs into escrow and delivers
   them to buyers once the owner's one-time approve_all is set. */
const FFMKT_OPERATOR = 'terra1t2fclmenwehn6kczxg76cgd86sy2tdvvatqnlh';
/* Listing fee (GG-5A49C2): Goliath asked for a fee on listing but
   named no amount — it starts at 100 LUNC (config value, his to
   change). Paid by the seller to Goliath (the royalty/escrow
   wallet) with memo "FFMKT-FEE <ref>"; the market pass verifies
   it on-chain before the listing can go live. */
const FFMKT_FEE_LUNC = 100;
/* Royalty per collection (GG-5A49C2, verified on-chain Nov 26):
   NFROG carries a real on-chain royalty — 7% to Goliath in its
   collection extension. The Miata originals expose NO on-chain
   royalty at all; the 7% there is the market's own rule
   (Goliath's Nov 24 ruling), charged the same way so every sale
   shows one clear cut. */
const FFMKT_ROYALTY_BY_COLL = { NFROG: 7, FROGZ: 7, AMPH: 7, KAIJU: 7 };
/* Stage F config: referral reward = +5 bonus lives (same pool and
   ET-day expiry as Life Box bonus lives). */
const FFREF_REWARD_LIVES = 5;
/* Stage G config: ad-earned lives cap per player per ET day.
   Monetag zone id + postback secret are CONFIG (ffad:config,
   set by the runner-gated action once Goliath's publisher
   account exists) — never hard-coded. */
const FFAD_DAILY_CAP = 10;

function ffxRef() { return 'r' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
async function ffxGet(key) {
  const out = await packPipeline([['GET', key]]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}
async function ffxSet(key, val, ttlSec) {
  const cmds = [['SET', key, JSON.stringify(val)]];
  if (ttlSec) cmds[0].push('EX', String(ttlSec));
  await packPipeline(cmds);
}
function ffmktRoyalty(priceLunc) { return Math.floor(Number(priceLunc) * FFMKT_ROYALTY_PCT / 100); }
const FFMKT_LCDS = ['https://api.terra-classic.hexxagon.io', 'https://terra-classic-lcd.publicnode.com'];
/* GG-B18030: on-chain owner of a token, read on its TOKEN contract
   (FFMKT_CONTRACTS already maps to token contracts). Returns null
   when no LCD answered — the caller fails closed rather than
   recording a listing that can never complete. */
async function ffmktOwnerOf(contract, tokenId) {
  const q = Buffer.from(JSON.stringify({ owner_of: { token_id: String(tokenId) } })).toString('base64');
  for (const base of FFMKT_LCDS) {
    try {
      const ctl = new AbortController();
      const to = setTimeout(() => ctl.abort(), 4000);
      let r;
      try { r = await fetch(base + '/cosmwasm/wasm/v1/contract/' + contract + '/smart/' + q, { signal: ctl.signal }); }
      finally { clearTimeout(to); }
      if (!r.ok) continue;
      const j = await r.json();
      const owner = j && j.data && j.data.owner;
      if (owner) return String(owner).toLowerCase();
    } catch (e) { /* try the next LCD */ }
  }
  return null;
}
/* Smart query that keeps the contract's error visible, so callers
   can tell "query not supported" apart from a real answer. */
async function ffmktSmart(contract, msgObj) {
  const q = Buffer.from(JSON.stringify(msgObj)).toString('base64');
  for (const base of FFMKT_LCDS) {
    try {
      const ctl = new AbortController();
      const to = setTimeout(() => ctl.abort(), 4000);
      let r;
      try { r = await fetch(base + '/cosmwasm/wasm/v1/contract/' + contract + '/smart/' + q, { signal: ctl.signal }); }
      finally { clearTimeout(to); }
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.data !== undefined) return { data: j.data };
      if (j && j.message) return { error: String(j.message) };
    } catch (e) { /* try the next LCD */ }
  }
  return { error: 'unreachable' };
}
/* GG-FB35B1: has `owner` given the market operator its one-time
   approve_all on this contract? Returns true / false when the
   contract answers (cw721-base family: operator + all_operators
   queries, spender-shaped responses), and null when the family
   cannot be queried at all — the Miata originals expose neither
   query, so there the market pass is the verifier: its execute
   fails closed on-chain if the approval is missing. */
async function ffmktApprovalOf(contract, owner) {
  const op = await ffmktSmart(contract, { operator: { owner, operator: FFMKT_OPERATOR } });
  if (op.data && op.data.approval) {
    const a = op.data.approval;
    if (String(a.spender || '').toLowerCase() !== FFMKT_OPERATOR) return false;
    if (a.expires && a.expires.at_time && Number(a.expires.at_time) / 1000000 < Date.now()) return false;
    return true;
  }
  if (op.data && op.data.approved !== undefined) return !!op.data.approved;
  const all = await ffmktSmart(contract, { all_operators: { owner, limit: 30 } });
  if (all.data && Array.isArray(all.data.operators)) {
    return all.data.operators.some((o) => String((o && (o.spender || o.operator)) || '').toLowerCase() === FFMKT_OPERATOR);
  }
  return null;
}
function ffmktPublic(l, buyer) {
  const royaltyPct = FFMKT_ROYALTY_BY_COLL[l.contractCode] !== undefined ? FFMKT_ROYALTY_BY_COLL[l.contractCode] : FFMKT_ROYALTY_PCT;
  const royalty = Math.floor(Number(l.priceLunc) * royaltyPct / 100);
  const out = {
    ref: l.ref, seller: l.seller, ownerWallet: l.ownerWallet || l.seller,
    operatorEscrow: !!l.operatorEscrow, feeLunc: l.feeLunc || 0, feePaid: !!l.feePaid,
    contract: l.contractCode, contractAddr: FFMKT_CONTRACTS[l.contractCode],
    tokenId: l.tokenId, priceLunc: l.priceLunc, royaltyLunc: royalty, sellerGetsLunc: l.priceLunc - royalty,
    royaltyPct, status: l.status, created: l.created || 0, error: l.error || '',
    escrowWallet: FFX_GOLIATH,
    buyMemo: 'FFMKT-BUY ' + l.ref, royaltyMemo: 'FFMKT-ROY ' + l.ref, feeMemo: 'FFMKT-FEE ' + l.ref,
  };
  if (buyer && l.buyer === buyer) { out.paidSellerLunc = l.paidSellerLunc || 0; out.paidRoyaltyLunc = l.paidRoyaltyLunc || 0; }
  return out;
}

export async function ffxHandler(req, res) {
  if (!((process.env.KICKBACK_UPSTASH_URL && process.env.KICKBACK_UPSTASH_TOKEN) ||
        (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN))) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
  res.setHeader('Cache-Control', 'no-store');
  /* Stage G postback arrives as a server-to-server GET from Monetag. */
  const q = req.query || {};
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') body = {};
  const action = String(body.action || q.action || '');
  const walletOf = (v) => { const w = String(v || '').trim().toLowerCase(); return tdaTerraAddrStrict(w) ? w : ''; };
  try {
    /* ---------- Stage G: Monetag S2S postback ----------
       Grants +1 bonus life ONLY when reward_event_type=valued,
       the ymid exists and was never spent, and the caller proves
       the configured postback secret (or the runner bhash — the
       test-harness path). Fails closed when no secret is set. */
    if (action === 'ffadPostback') {
      const ymid = String(body.ymid || q.ymid || '');
      const rewardType = String(body.reward_event_type || q.reward_event_type || '');
      const cfg = await ffxGet('ffad:config') || {};
      const secretOk = cfg.secret && String(body.secret || q.secret || '') === String(cfg.secret);
      const runnerOk = await ffrRunnerOk(String(body.bhash || q.bhash || ''));
      if (!secretOk && !runnerOk) return res.status(403).json({ ok: false, error: 'bad secret' });
      if (rewardType !== 'valued') return res.status(200).json({ ok: true, granted: false, why: 'not valued' });
      const att = await ffxGet('ffad:attempt:' + ymid);
      if (!att) return res.status(200).json({ ok: true, granted: false, why: 'unknown ymid' });
      if (att.spent) return res.status(200).json({ ok: true, granted: false, why: 'already spent' });
      att.spent = true; att.spentAt = Date.now();
      const wallet = att.wallet;
      const s = await fflGetState(wallet);
      const adsToday = Number(s.adsToday || 0);
      if (adsToday >= FFAD_DAILY_CAP) {
        att.result = 'capped';
        await ffxSet('ffad:attempt:' + ymid, att, 3600);
        return res.status(200).json({ ok: true, granted: false, why: 'daily cap', cap: FFAD_DAILY_CAP });
      }
      s.bonus = Number(s.bonus || 0) + 1;
      s.adsToday = adsToday + 1;
      await fflSaveState(wallet, s);
      att.result = 'granted';
      await ffxSet('ffad:attempt:' + ymid, att, 3600);
      return res.status(200).json({ ok: true, granted: true, lives: fflView(s, 0).lives, adsToday: s.adsToday, cap: FFAD_DAILY_CAP });
    }
    if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });

    /* ---------- Stage G: start an ad attempt ---------- */
    if (action === 'ffadStart') {
      const wallet = walletOf(body.wallet);
      if (!wallet) return res.status(400).json({ ok: false, error: 'bad wallet' });
      const cfg = await ffxGet('ffad:config') || {};
      const s = await fflGetState(wallet);
      const adsToday = Number(s.adsToday || 0);
      if (adsToday >= FFAD_DAILY_CAP) return res.status(200).json({ ok: false, error: 'daily cap reached', cap: FFAD_DAILY_CAP, adsToday });
      const ymid = 'ad' + ffxRef();
      await ffxSet('ffad:attempt:' + ymid, { ymid, wallet, day: fflDay(Date.now()), spent: false, created: Date.now() }, 3600);
      return res.status(200).json({ ok: true, ymid, zoneId: cfg.zoneId || '', adsToday, cap: FFAD_DAILY_CAP, lives: fflView(s, 0).lives });
    }
    if (action === 'ffadState') {
      const wallet = walletOf(body.wallet);
      if (!wallet) return res.status(400).json({ ok: false, error: 'bad wallet' });
      const cfg = await ffxGet('ffad:config') || {};
      const s = await fflGetState(wallet);
      return res.status(200).json({ ok: true, adsToday: Number(s.adsToday || 0), cap: FFAD_DAILY_CAP, zoneId: cfg.zoneId || '', lives: fflView(s, 0).lives });
    }
    if (action === 'ffadRunnerSetConfig') {
      if (!(await ffrRunnerOk(String(body.bhash || '')))) return res.status(403).json({ ok: false, error: 'runner auth failed' });
      const cfg = await ffxGet('ffad:config') || {};
      if (typeof body.zoneId === 'string') cfg.zoneId = body.zoneId.slice(0, 40);
      if (typeof body.secret === 'string' && body.secret) cfg.secret = body.secret.slice(0, 120);
      await ffxSet('ffad:config', cfg);
      return res.status(200).json({ ok: true, zoneId: cfg.zoneId || '', secretSet: !!cfg.secret });
    }

    /* ---------- Stage F: Refer & Earn ---------- */
    if (action === 'ffrefRegister') {
      const invitee = walletOf(body.wallet);
      const inviter = walletOf(body.inviter);
      if (!invitee) return res.status(400).json({ ok: false, error: 'bad wallet' });
      if (!inviter || inviter === invitee) {
        /* still mark the wallet as seen so a later self-/no-ref
           registration can never be re-attributed */
        const seen0 = await ffxGet('ffref:seen:' + invitee);
        if (!seen0) await ffxSet('ffref:seen:' + invitee, { inviter: '', rewarded: false, at: Date.now() });
        return res.status(200).json({ ok: true, rewarded: false, why: 'no valid inviter' });
      }
      let seen = await ffxGet('ffref:seen:' + invitee);
      if (!seen) { seen = { inviter, rewarded: false, at: Date.now() }; await ffxSet('ffref:seen:' + invitee, seen); }
      if (seen.rewarded) return res.status(200).json({ ok: true, rewarded: false, why: 'already rewarded' });
      if (seen.inviter !== inviter) return res.status(200).json({ ok: true, rewarded: false, why: 'registered under another inviter' });
      const holder = await ffrIsHolder(invitee);
      if (!holder) return res.status(200).json({ ok: true, rewarded: false, why: 'invitee holds no fighter NFT yet' });
      /* pay the inviter: +5 bonus lives into TODAY's lives state —
         same pool/expiry as Life Box bonus lives (ET day reset). */
      const s = await fflGetState(inviter);
      s.bonus = Number(s.bonus || 0) + FFREF_REWARD_LIVES;
      await fflSaveState(inviter, s);
      seen.rewarded = true; seen.rewardedAt = Date.now();
      await ffxSet('ffref:seen:' + invitee, seen);
      const inv = await ffxGet('ffref:inviter:' + inviter) || { count: 0, lives: 0 };
      inv.count += 1; inv.lives += FFREF_REWARD_LIVES;
      await ffxSet('ffref:inviter:' + inviter, inv);
      return res.status(200).json({ ok: true, rewarded: true, inviter, lives: FFREF_REWARD_LIVES });
    }
    if (action === 'ffrefStats') {
      const wallet = walletOf(body.wallet);
      if (!wallet) return res.status(400).json({ ok: false, error: 'bad wallet' });
      const inv = await ffxGet('ffref:inviter:' + wallet) || { count: 0, lives: 0 };
      const s = await fflGetState(wallet);
      return res.status(200).json({ ok: true, referred: inv.count, earnedLives: inv.lives, rewardLives: FFREF_REWARD_LIVES, lives: fflView(s, 0).lives, link: 'https://frg-fight-club.vercel.app/frog-fight/?ref=' + wallet });
    }

    /* ---------- Stage E: P2P fighter market ---------- */
    if (action === 'ffmktCreate') {
      const seller = walletOf(body.wallet);
      const code = String(body.contract || '').toUpperCase();
      const tokenId = String(body.tokenId || '').trim();
      const priceLunc = Math.floor(Number(body.priceLunc || 0));
      if (!seller) return res.status(400).json({ ok: false, error: 'bad wallet' });
      if (!FFMKT_CONTRACTS[code]) return res.status(400).json({ ok: false, error: 'bad collection' });
      if (!/^[A-Za-z0-9_-]{1,40}$/.test(tokenId)) return res.status(400).json({ ok: false, error: 'bad token id' });
      if (!(priceLunc >= 1 && priceLunc <= 100000000)) return res.status(400).json({ ok: false, error: 'bad price' });
      /* Ownership proof (GG-B18030): the seller must own the token
         on-chain. The page picker lists the LOOKED-UP wallet's
         frogs while the listing's seller is the CONNECTED wallet —
         when those differ, the escrow transfer dies on-chain with
         "Unauthorized" and the listing can never complete (the
         runner's escrow match also requires sender === seller).
         Fail closed when the chain cannot be read. */
      const owner = await ffmktOwnerOf(FFMKT_CONTRACTS[code], tokenId);
      if (!owner) return res.status(503).json({ ok: false, error: 'could not check that frog on-chain — try again in a moment' });
      /* GG-FB35B1 / GG-5A49C2: every listing now goes through the
         OPERATOR-ESCROW route — nobody sends an NFT by hand. The
         seller may list from any wallet (their own, or one acting
         for the owner, named via ownerWallet), and the market pass
         moves the token owner → escrow once the listing fee is
         verified — but only when the OWNER has given the market
         operator its one-time approve_all. Where the contract
         family answers the approval query (cw721-base) a missing
         approval stops the listing here; on the Miata originals
         the query does not exist, so the pass verifies by
         execution and fails closed on-chain. */
      const namedOwner = walletOf(body.ownerWallet);
      if (owner !== seller && namedOwner !== owner) {
        return res.status(400).json({ ok: false, error: 'that frog is not in the wallet you are selling from — connect the wallet that owns it' });
      }
      const approval = await ffmktApprovalOf(FFMKT_CONTRACTS[code], owner);
      if (approval === false) {
        return res.status(400).json({ ok: false, error: 'needs-approval', errorText: 'the wallet that owns this frog has not given the market its one-time approval yet — connect that wallet once in the approval section and approve, then list from any wallet' });
      }
      const idxOut = await packPipeline([['LRANGE', 'ffmkt:index', '0', '499']]);
      const refs = (idxOut && idxOut[0] && idxOut[0].result) || [];
      for (const r of refs) {
        const l = await ffxGet('ffmkt:listing:' + r);
        if (l && l.contractCode === code && l.tokenId === tokenId && ['awaiting-escrow', 'live', 'settling'].includes(l.status)) {
          return res.status(200).json({ ok: false, error: 'that frog is already listed', ref: l.ref });
        }
      }
      const ref = ffxRef();
      const listing = { ref, seller, ownerWallet: owner, contractCode: code, tokenId, priceLunc, status: 'awaiting-escrow', operatorEscrow: true, approvalKnown: approval === true, feeLunc: FFMKT_FEE_LUNC, feePaid: false, created: Date.now(), paidSellerLunc: 0, paidRoyaltyLunc: 0, buyer: '' };
      await ffxSet('ffmkt:listing:' + ref, listing, FFMKT_TTL_SEC);
      await packPipeline([['LPUSH', 'ffmkt:index', ref], ['LTRIM', 'ffmkt:index', '0', '499']]);
      return res.status(200).json({ ok: true, listing: ffmktPublic(listing) });
    }
    if (action === 'ffmktList') {
      const buyer = walletOf(body.wallet);
      /* Runner view (GG-FB35B1 fix): cancel-requested rows are
         hidden from the public list, but the market pass must see
         them or a cancelled live listing's NFT would sit in
         escrow forever. A valid runner bhash widens the view. */
      const runnerView = !!(body.bhash && (await ffrRunnerOk(String(body.bhash))));
      const idxOut = await packPipeline([['LRANGE', 'ffmkt:index', '0', '199']]);
      const refs = (idxOut && idxOut[0] && idxOut[0].result) || [];
      const rows = [];
      for (const r of refs) {
        const l = await ffxGet('ffmkt:listing:' + r);
        if (l && (['awaiting-escrow', 'live', 'settling'].includes(l.status) || (runnerView && l.status === 'cancel-requested'))) rows.push(ffmktPublic(l, buyer));
      }
      return res.status(200).json({ ok: true, royaltyPct: FFMKT_ROYALTY_PCT, feeLunc: FFMKT_FEE_LUNC, operator: FFMKT_OPERATOR, escrowWallet: FFX_GOLIATH, listings: rows });
    }
    if (action === 'ffmktCancel') {
      const seller = walletOf(body.wallet);
      const ref = String(body.ref || '');
      const l = await ffxGet('ffmkt:listing:' + ref);
      if (!l) return res.status(404).json({ ok: false, error: 'no such listing' });
      if (l.seller !== seller) return res.status(403).json({ ok: false, error: 'not your listing' });
      if (l.status === 'awaiting-escrow') { l.status = 'cancelled'; await ffxSet('ffmkt:listing:' + ref, l, FFMKT_TTL_SEC); return res.status(200).json({ ok: true, status: l.status }); }
      if (l.status === 'live') { l.status = 'cancel-requested'; await ffxSet('ffmkt:listing:' + ref, l, FFMKT_TTL_SEC); return res.status(200).json({ ok: true, status: l.status, note: 'escrow return runs on the market pass once operator approval is set' }); }
      return res.status(200).json({ ok: false, error: 'cannot cancel in status ' + l.status });
    }
    if (action === 'ffmktRunnerSet') {
      if (!(await ffrRunnerOk(String(body.bhash || '')))) return res.status(403).json({ ok: false, error: 'runner auth failed' });
      const ref = String(body.ref || '');
      const l = await ffxGet('ffmkt:listing:' + ref);
      if (!l) return res.status(404).json({ ok: false, error: 'no such listing' });
      const patch = (body.patch && typeof body.patch === 'object') ? body.patch : {};
      for (const k of ['status', 'paidSellerLunc', 'paidRoyaltyLunc', 'buyer', 'escrowTx', 'settleTx', 'error', 'feePaid', 'approvalKnown']) {
        if (patch[k] !== undefined) l[k] = patch[k];
      }
      l.updated = Date.now();
      await ffxSet('ffmkt:listing:' + ref, l, FFMKT_TTL_SEC);
      return res.status(200).json({ ok: true, listing: ffmktPublic(l) });
    }

    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('ffx failed', action, e && e.message);
    return res.status(500).json({ ok: false, error: 'ffx failed' });
  }
}

export async function ffrHandler(req, res) {
  /* GET ?ffrewards=1&pot=1 — the public Monday-payout aggregate
     (see ffrPotRead). GET is read-only here; every action below
     stays POST-only exactly as before. */
  if (req.method === 'GET' && req.query && req.query.pot !== undefined) {
    if (!((process.env.KICKBACK_UPSTASH_URL && process.env.KICKBACK_UPSTASH_TOKEN) ||
          (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN))) {
      return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
    }
    res.setHeader('Cache-Control', 'no-store');
    try {
      const pot = await ffrPotRead();
      const cfg = await ffrGetConfig();
      /* Public config fields ride along so the game page always
         shows the owner's CURRENT numbers (rates, minimum,
         payout weekday/time) without a second call. */
      return res.status(200).json({
        ...pot,
        perRound: cfg.perRound, kingBonus: cfg.kingBonus, minWithdraw: cfg.minWithdraw,
        payWeekday: cfg.payWeekday, payTimeET: cfg.payTimeET,
      });
    }
    catch (e) { console.error('ffr pot read failed', e && e.message); return res.status(500).json({ ok: false, error: 'pot read failed' }); }
  }
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  if (!((process.env.KICKBACK_UPSTASH_URL && process.env.KICKBACK_UPSTASH_TOKEN) ||
        (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN))) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
  res.setHeader('Cache-Control', 'no-store');
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad body' });
  const action = String(body.action || '');
  const walletOf = () => {
    const w = String(body.wallet || '').trim().toLowerCase();
    return tdaTerraAddrStrict(w) ? w : '';
  };
  try {
    if (action === 'ffrCredit') {
      const wallet = walletOf();
      if (!wallet) return res.status(400).json({ ok: false, error: 'bad wallet' });
      const fightId = String(body.fightId || '').trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9-]{7,63}$/.test(fightId)) return res.status(400).json({ ok: false, error: 'bad fight id' });
      const roundsWon = Number(body.roundsWon);
      const rivalIdx = Number(body.rivalIdx);
      const matchWon = body.matchWon === true;
      if (!Number.isInteger(roundsWon) || roundsWon < 0 || roundsWon > 2) return res.status(400).json({ ok: false, error: 'bad rounds' });
      if (!Number.isInteger(rivalIdx) || rivalIdx < 0 || rivalIdx > FFR_LAST_RIVAL_IDX) return res.status(400).json({ ok: false, error: 'bad rival' });
      if (matchWon && roundsWon !== 2) return res.status(400).json({ ok: false, error: 'a won match has exactly 2 rounds won' });
      if (!matchWon && roundsWon > 1) return res.status(400).json({ ok: false, error: 'a lost match has at most 1 round won' });
      /* KING RULE (Goliath's spec, Nov 23, 2026): LUNC is paid ONLY
         for beating the 7th rival, THE FROG KING — "if the King is
         not defeated there should not be a reward". The amount is
         computed HERE, never taken from the client: a champion run
         wins exactly 2 rounds in each of the 7 matches (a won match
         is enforced as exactly 2 rounds won above, and a run only
         reaches the King by winning all 6 earlier matches), so the
         run's accrued rounds are structurally 2 x 7 = 14 and the
         King credit pays 14 x perRound + kingBonus at the OWNER's
         current rates (ffr:config; defaults 3 / 10). Every other
         match result earns 0 LUNC — the bounty built up over the
         run is lost — while season fights/wins, the holder gate
         and the fight-id dedupe below are unchanged, so the season
         ranking still counts every match exactly as before. */
      const ffrCfg = await ffrGetConfig();
      const kingDown = matchWon && rivalIdx === FFR_LAST_RIVAL_IDX;
      const earned = kingDown
        ? Math.round(((2 * (FFR_LAST_RIVAL_IDX + 1)) * ffrCfg.perRound + ffrCfg.kingBonus) * 1e6) / 1e6
        : 0;
      const season = ffrSeason(Date.now());
      const holder = await ffrIsHolder(wallet);
      const bal = await ffrGetBalLive(wallet);
      if (!holder) {
        return res.status(200).json({ ok: true, holder: false, earned: 0, balance: Number(bal.balLunc || 0) });
      }
      const nx = await packPipeline([['SET', 'ffr:fight:' + wallet + ':' + fightId, '1', 'NX', 'EX', String(FFR_FIGHT_TTL_SEC)]]);
      if (!(nx && nx[0] && nx[0].result)) {
        const sv = ffrSeasonView(bal, season);
        return res.status(200).json({ ok: true, holder: true, dup: true, earned: 0, balance: Number(bal.balLunc || 0), seasonWins: sv.wins });
      }
      if (Number(bal.seasonId) !== season.id) { bal.seasonId = season.id; bal.seasonWins = 0; bal.seasonFights = 0; }
      /* The player's display name rides the credit so the public
         ranking ladder can show it (see ffrLadderRows). Display
         only — it never affects holder checks or amounts. */
      const creditName = ffrCleanName(body.name);
      if (creditName) bal.name = creditName;
      /* The credit lands in a burn lot stamped with its cycle
         deadline (see the burn block); balLunc is the lot sum. */
      if (earned > 0) {
        const dl = ffrClaimDeadlineFor(Date.now());
        const lot = (bal.lots || []).find((l) => Number(l.dl) === dl);
        if (lot) lot.amt = ffrRound6(Number(lot.amt || 0) + earned);
        else bal.lots = [...(bal.lots || []), { amt: earned, dl }];
        bal.balLunc = ffrLotsSum(bal);
      }
      bal.totalEarnedLunc = Number(bal.totalEarnedLunc || 0) + earned;
      bal.seasonFights = Number(bal.seasonFights || 0) + 1;
      if (matchWon) {
        bal.seasonWins = Number(bal.seasonWins || 0) + 1;
        await packPipeline([['HINCRBY', 'ffr:season:' + season.id + ':wins', wallet, '1']]);
      }
      await ffrSaveBal(wallet, bal);
      return res.status(200).json({ ok: true, holder: true, earned, balance: bal.balLunc, seasonWins: bal.seasonWins });
    }
    if (action === 'ffrLadder') {
      /* Public global ranking ladder — no wallet needed: the same
         board for every visitor (see ffrLadderRows). */
      const season = ffrSeason(Date.now());
      const rows = await ffrLadderRows(season);
      return res.status(200).json({
        ok: true,
        season: { id: season.id, daysLeft: season.daysLeft },
        players: rows.length,
        rows: rows.slice(0, 20),
      });
    }
    if (action === 'ffrBalance') {
      const wallet = walletOf();
      if (!wallet) return res.status(400).json({ ok: false, error: 'bad wallet' });
      const season = ffrSeason(Date.now());
      const bal = await ffrGetBalLive(wallet);
      /* Keep the player's display name fresh on their record so
         the public ladder shows it (written only when it changed). */
      const balName = ffrCleanName(body.name);
      if (balName && balName !== ffrCleanName(bal.name)) { bal.name = balName; await ffrSaveBal(wallet, bal); }
      const holder = await ffrIsHolder(wallet);
      const sv = ffrSeasonView(bal, season);
      let pending = null;
      if (bal.pendingReq) { const r = await ffrGetReq(String(bal.pendingReq)); if (r && r.status === 'pending') pending = ffrPublicReq(r); }
      const cfg = await ffrGetConfig();
      return res.status(200).json({
        ok: true, holder, balance: Number(bal.balLunc || 0), pendingLunc: Number(bal.pendingLunc || 0),
        /* Burn deadline of the player's oldest live lot (ms epoch)
           — the page shows it as the claim-by date; null when the
           balance is empty. */
        claimDeadline: (bal.lots && bal.lots.length) ? Math.min(...bal.lots.map((l) => Number(l.dl || 0))) : null,
        pending, minWithdraw: cfg.minWithdraw, maxWithdraw: Number(cfg.maxWithdraw || 0), perRound: cfg.perRound, kingBonus: cfg.kingBonus,
        payWeekday: cfg.payWeekday, payTimeET: cfg.payTimeET,
        season: { id: season.id, daysLeft: season.daysLeft, wins: sv.wins, fights: sv.fights },
        seasonTop: await ffrSeasonTop(season),
        totalEarnedLunc: Number(bal.totalEarnedLunc || 0), totalPaidLunc: Number(bal.totalPaidLunc || 0),
      });
    }
    if (action === 'ffrWithdraw') {
      const wallet = walletOf();
      if (!wallet) return res.status(400).json({ ok: false, error: 'bad wallet' });
      const holder = await ffrIsHolder(wallet);
      if (!holder) return res.status(403).json({ ok: false, error: 'only NFT holders can withdraw' });
      const bal = await ffrGetBalLive(wallet);
      if (bal.pendingReq) {
        const r = await ffrGetReq(String(bal.pendingReq));
        if (r && r.status === 'pending') return res.status(409).json({ ok: false, error: 'a withdrawal is already pending', request: ffrPublicReq(r) });
        bal.pendingReq = ''; bal.pendingLunc = 0; /* stale pointer — clear and continue */
      }
      const balance = Number(bal.balLunc || 0);
      const cfg = await ffrGetConfig();
      if (balance < cfg.minWithdraw) return res.status(400).json({ ok: false, error: 'below the ' + cfg.minWithdraw + ' LUNC minimum', balance });
      /* GG-917CC4: the owner's payout cap (ffr:config maxWithdraw,
         0 = no cap) limits ONE request; the rest of the balance
         stays put as live lots and can be requested after this one
         is paid. Lots are consumed oldest-first, splitting a lot
         when the cap cuts through it. */
      const cap = Number(cfg.maxWithdraw || 0);
      const amount = cap > 0 ? Math.min(balance, cap) : balance;
      const id = 'ffr' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      const o = { id, wallet, amountLunc: amount, status: 'pending', terraTx: '', note: '', created: Date.now(), paidAt: 0 };
      if (amount >= balance) { bal.balLunc = 0; bal.lots = []; }
      else {
        let need = amount; const keep = [];
        for (const l of (bal.lots || [])) {
          const a = Number(l.amt || 0);
          if (need <= 0) { keep.push(l); continue; }
          if (a <= need) { need = Math.round((need - a) * 1e6) / 1e6; continue; }
          keep.push({ ...l, amt: Math.round((a - need) * 1e6) / 1e6 }); need = 0;
        }
        bal.lots = keep;
        bal.balLunc = Math.round(keep.reduce((s, l) => s + Number(l.amt || 0), 0) * 1e6) / 1e6;
      }
      bal.pendingLunc = amount; bal.pendingReq = id;
      await ffrSaveBal(wallet, bal);
      await packPipeline([
        ['SET', 'ffr:req:' + id, JSON.stringify(o), 'EX', String(FFR_REQ_TTL_SEC)],
        ['LPUSH', 'ffr:reqs', id],
        ['LTRIM', 'ffr:reqs', '0', '499'],
      ]);
      return res.status(200).json({ ok: true, request: ffrPublicReq(o) });
    }
    /* ----- Daily lives + Life Boxes (Goliath, Nov 24, 2026 — see
       the frog-lives block above for the full spec) ----- */
    if (action === 'ffLifeState') {
      const wallet = walletOf();
      if (!wallet) return res.status(400).json({ ok: false, error: 'bad wallet' });
      const s = await fflGetState(wallet);
      const rows = await fflTodayOrders(wallet);
      const awaiting = rows.filter((o) => o.status === 'awaiting').length;
      return res.status(200).json({ ok: true, ...fflView(s, awaiting) });
    }
    if (action === 'ffLifeStart') {
      const wallet = walletOf();
      if (!wallet) return res.status(400).json({ ok: false, error: 'bad wallet' });
      /* One life per RUN (Goliath's clarification, Nov 24, 2026):
         the page sends a fresh runId only when a run starts
         (Fight / Fight Again) and calls nothing for the fights
         inside the run. fightId is still accepted so an older
         cached page behaves as it did before. The SET NX dedupe
         keys on the run id — a retried start never double-charges. */
      const runId = String(body.runId || body.fightId || '').trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9-]{7,63}$/.test(runId)) return res.status(400).json({ ok: false, error: 'bad run id' });
      const s = await fflGetState(wallet);
      const view = fflView(s, 0);
      if (view.lives <= 0) return res.status(200).json({ ok: true, refused: true, ...view });
      const nx = await packPipeline([['SET', 'ffl:run:' + wallet + ':' + runId, '1', 'NX', 'EX', String(FFR_FIGHT_TTL_SEC)]]);
      if (!(nx && nx[0] && nx[0].result)) {
        return res.status(200).json({ ok: true, dup: true, ...view });
      }
      s.used = Number(s.used || 0) + 1;
      await fflSaveState(wallet, s);
      const rows = await fflTodayOrders(wallet);
      return res.status(200).json({ ok: true, ...fflView(s, rows.filter((o) => o.status === 'awaiting').length) });
    }
    if (action === 'ffLifeMission') {
      const wallet = walletOf();
      if (!wallet) return res.status(400).json({ ok: false, error: 'bad wallet' });
      /* Daily mission (Goliath GG-0438EB, Nov 25, 2026): +3 lives
         once per wallet per ET day for the like + retweet mission.
         The like itself is honor-system (X has no verification API
         we can call) — what IS enforced here is the once-a-day
         limit, via missionDay on the same lives record. The +3
         rides the existing bonus pool, so ffLifeStart spends it
         exactly like Life Box lives and it expires with the day. */
      const s = await fflGetState(wallet);
      if (String(s.missionDay || '') === s.day) {
        const rows = await fflTodayOrders(wallet);
        return res.status(409).json({ ok: false, error: 'already', ...fflView(s, rows.filter((o) => o.status === 'awaiting').length) });
      }
      s.missionDay = s.day;
      s.bonus = Number(s.bonus || 0) + FFL_MISSION_LIVES;
      await fflSaveState(wallet, s);
      const rows = await fflTodayOrders(wallet);
      return res.status(200).json({ ok: true, ...fflView(s, rows.filter((o) => o.status === 'awaiting').length) });
    }
    if (action === 'ffLifeOrder') {
      const wallet = walletOf();
      if (!wallet) return res.status(400).json({ ok: false, error: 'bad wallet' });
      const payFrom = String(body.payFrom || '').trim().toLowerCase();
      if (!tdaTerraAddrStrict(payFrom)) return res.status(400).json({ ok: false, error: 'bad paying wallet' });
      const rows = await fflTodayOrders(wallet);
      const active = rows.filter((o) => o.status === 'awaiting' || o.status === 'settled');
      if (active.length >= FFL_MAX_BOXES_PER_DAY) {
        const s = await fflGetState(wallet);
        return res.status(409).json({ ok: false, error: 'life box limit reached for today', ...fflView(s, rows.filter((o) => o.status === 'awaiting').length) });
      }
      const id = 'lf' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      const o = { id, wallet, payFrom, status: 'awaiting', terraTx: '', error: '', created: Date.now(), day: fflDay(Date.now()) };
      await packPipeline([
        ['SET', 'ffl:order:' + id, JSON.stringify(o), 'EX', String(FFL_ORDER_TTL_SEC)],
        ['LPUSH', 'ffl:orders', id],
        ['LTRIM', 'ffl:orders', '0', '499'],
      ]);
      return res.status(200).json({ ok: true, order: fflPublicOrder(o) });
    }
    if (action === 'ffLifeOrderStatus') {
      const id = String(body.id || '').trim().toLowerCase();
      if (!/^[a-z0-9]{8,40}$/.test(id)) return res.status(400).json({ ok: false, error: 'bad order id' });
      const o = await fflGetOrder(id);
      if (!o) return res.status(404).json({ ok: false, error: 'order not found' });
      return res.status(200).json({ ok: true, order: fflPublicOrder(o) });
    }
    if (action === 'ffLifeOrders' || action === 'ffLifeOrderDone' || action === 'ffLifeOrderFail') {
      if (!(await packRunnerOk(body.bhash))) return res.status(403).json({ ok: false, error: 'runner not authorized' });
      if (action === 'ffLifeOrders') {
        const out = await packPipeline([['LRANGE', 'ffl:orders', '0', '199']]);
        const ids = (out && out[0] && out[0].result) || [];
        const orders = [];
        for (const id of ids) {
          const o = await fflGetOrder(id);
          if (o && o.status === 'awaiting') orders.push(fflPublicOrder(o));
        }
        return res.status(200).json({ ok: true, orders });
      }
      const id = String(body.id || '').trim().toLowerCase();
      if (!/^[a-z0-9]{8,40}$/.test(id)) return res.status(400).json({ ok: false, error: 'bad order id' });
      const o = await fflGetOrder(id);
      if (!o) return res.status(404).json({ ok: false, error: 'order not found' });
      if (action === 'ffLifeOrderDone') {
        if (o.status === 'settled') return res.status(200).json({ ok: true, order: fflPublicOrder(o) });
        const terraTx = String(body.terraTx || '').trim().toUpperCase();
        if (!/^[0-9A-F]{64}$/.test(terraTx)) return res.status(400).json({ ok: false, error: 'bad terra tx' });
        o.status = 'settled'; o.terraTx = terraTx; o.error = ''; o.doneAt = Date.now();
        await fflSaveOrder(o);
        const s = await fflGetState(o.wallet);
        s.bonus = Number(s.bonus || 0) + FFL_BOX_LIVES;
        s.bought = Number(s.bought || 0) + 1;
        await fflSaveState(o.wallet, s);
        return res.status(200).json({ ok: true, order: fflPublicOrder(o), ...fflView(s, 0) });
      }
      if (o.status === 'settled') return res.status(200).json({ ok: true, order: fflPublicOrder(o) });
      o.status = 'failed'; o.error = String(body.error || 'payment could not be verified').slice(0, 140);
      await fflSaveOrder(o);
      return res.status(200).json({ ok: true, order: fflPublicOrder(o) });
    }
    /* ----- Owner admin (Goliath's panel, /ff-admin/) -----
       Every call carries the owner code; the server compares its
       SHA-256 against ffr:adminhash. Until a code is set, the
       only thing served is the codeSet flag itself — no data. */
    if (action === 'ffrAdminSetCode') {
      const stored = await ffrAdminStoredHash();
      if (stored) return res.status(409).json({ ok: false, error: 'owner code already set', codeSet: true });
      const code = String(body.code || '');
      if (code.length < 4 || code.length > 64) return res.status(400).json({ ok: false, error: 'code must be 4-64 characters' });
      await packPipeline([['SET', 'ffr:adminhash', ffrAdminHashOf(code)]]);
      return res.status(200).json({ ok: true, codeSet: true });
    }
    if (action === 'ffrAdminState') {
      const stored = await ffrAdminStoredHash();
      if (!stored) return res.status(200).json({ ok: true, codeSet: false });
      if (!(await ffrAdminOk(body.code))) return res.status(403).json({ ok: false, error: 'wrong owner code', codeSet: true });
      const cfg = await ffrGetConfig();
      const pending = await ffrPendingList();
      let potTotal = 0; for (const r of pending) potTotal += r.totalLunc;
      let walletBalanceLunc = null;
      try {
        const r = await fetch(FFR_LCD + '/cosmos/bank/v1beta1/balances/' + cfg.payoutWallet + '/by_denom?denom=uluna');
        if (r.ok) { const j = await r.json(); walletBalanceLunc = Number((j.balance && j.balance.amount) || 0) / 1e6; }
      } catch (e) { /* balance stays null — the panel shows "couldn't load", never a fake 0 */ }
      return res.status(200).json({
        ok: true, codeSet: true, config: cfg, pending,
        pot: { totalLunc: Math.round(potTotal * 1e6) / 1e6, players: pending.length },
        history: await ffrHistoryList(),
        keyStatus: await ffrKeyStatus(cfg),
        manualPayout: await ffrManualState(),
        walletBalanceLunc,
      });
    }
    if (action === 'ffrAdminSaveConfig') {
      const stored = await ffrAdminStoredHash();
      if (!stored) return res.status(403).json({ ok: false, error: 'owner code not set yet', codeSet: false });
      if (!(await ffrAdminOk(body.code))) return res.status(403).json({ ok: false, error: 'wrong owner code', codeSet: true });
      const v = ffrValidConfigPatch(body.config);
      if (v.error) return res.status(400).json({ ok: false, error: v.error });
      const cfg = { ...(await ffrGetConfig()), ...v.patch };
      await packPipeline([['SET', 'ffr:config', JSON.stringify(cfg)]]);
      return res.status(200).json({ ok: true, config: cfg });
    }
        if (action === 'ffrAdminManualPayout') {
      const stored = await ffrAdminStoredHash();
      if (!stored) return res.status(403).json({ ok: false, error: 'owner code not set yet', codeSet: false });
      if (!(await ffrAdminOk(body.code))) return res.status(403).json({ ok: false, error: 'wrong owner code', codeSet: true });
      const ts = Date.now();
      await packPipeline([['SET', FFR_MANUAL_KEY, JSON.stringify({ ts, by: 'panel' })]]);
      return res.status(200).json({ ok: true, manualPayout: { requested: true, requestedTs: ts } });
    }

/* ----- Runner: owner-config read + signing-key report ----- */
    if (action === 'ffrRunnerConfig') {
      if (!(await ffrRunnerOk(body.bhash))) return res.status(403).json({ ok: false, error: 'runner not authorized' });
      return res.status(200).json({ ok: true, config: await ffrGetConfig() });
    }
    /* Runner config write — same ffrRunnerOk gate and the same
       ffrValidConfigPatch validation as the owner's panel save,
       so Tom's side can apply Goliath's rate rulings (e.g. the
       Nov 24, 2026 King-kill total cut) without holding the
       owner's panel code. Only the validated patch is merged. */
    if (action === 'ffrRunnerSaveConfig') {
      if (!(await ffrRunnerOk(body.bhash))) return res.status(403).json({ ok: false, error: 'runner not authorized' });
      const v = ffrValidConfigPatch(body.config);
      if (v.error) return res.status(400).json({ ok: false, error: v.error });
      const cfg = { ...(await ffrGetConfig()), ...v.patch };
      await packPipeline([['SET', 'ffr:config', JSON.stringify(cfg)]]);
      return res.status(200).json({ ok: true, config: cfg });
    }
    if (action === 'ffrKeyStatus') {
      if (!(await ffrRunnerOk(body.bhash))) return res.status(403).json({ ok: false, error: 'runner not authorized' });
      const w = String(body.wallet || '').trim().toLowerCase();
      if (!tdaTerraAddrStrict(w)) return res.status(400).json({ ok: false, error: 'bad wallet' });
      await packPipeline([['SET', 'ffr:keystatus', JSON.stringify({ wallet: w, ts: Date.now() })]]);
      return res.status(200).json({ ok: true });
    }
    /* Burn sweep (Goliath's unclaimed-rewards burn, Nov 24, 2026):
       applies the Tuesday-00:00 ET burn to EVERY balance record,
       so expired rewards zero out even for players who never come
       back. The rewards runner calls this on its passes; the same
       burn also applies lazily on every player balance touch. */
    if (action === 'ffrBurnSweep') {
      if (!(await ffrRunnerOk(body.bhash))) return res.status(403).json({ ok: false, error: 'runner not authorized' });
      const keys = [];
      let cursor = '0';
      for (let page = 0; page < 100; page++) {
        const out = await packPipeline([['SCAN', cursor, 'MATCH', 'ffr:bal:*', 'COUNT', '500']]);
        const r = (out && out[0] && out[0].result) || [];
        cursor = String(r[0] || '0');
        if (Array.isArray(r[1])) for (const k of r[1]) keys.push(k);
        if (cursor === '0') break;
      }
      let burnedTotal = 0, wallets = 0;
      for (const k of keys) {
        const burned = await ffrBurnWallet(k.slice('ffr:bal:'.length));
        if (burned > 0) { burnedTotal += burned; wallets++; }
      }
      return res.status(200).json({ ok: true, burnedTotal: ffrRound6(burnedTotal), wallets, scanned: keys.length });
    }
    /* (A TEMP runner-gated seed action lived here during the
       Stage B staged proof on Nov 24, 2026 — expired lots zeroed
       on both the lazy-touch and sweep paths, then it was removed
       in the same batch. The shipped surface has no test hooks.) */
        if (action === 'ffrManualPayout') {
      if (!(await ffrRunnerOk(body.bhash))) return res.status(403).json({ ok: false, error: 'runner not authorized' });
      if (body.mode === 'report') {
        const num = (v, max) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : 0; };
        const last = {
          ts: Date.now(),
          paid: Math.floor(num(body.paid, 100000)),
          waiting: Math.floor(num(body.waiting, 100000)),
          totalLunc: Math.round(num(body.totalLunc, 1e12) * 1e6) / 1e6,
          note: String(body.note || '').slice(0, 140),
        };
        await packPipeline([['DEL', FFR_MANUAL_KEY], ['SET', FFR_MANUAL_LAST_KEY, JSON.stringify(last)]]);
        return res.status(200).json({ ok: true, last });
      }
      const st = await ffrManualState();
      return res.status(200).json({ ok: true, requested: st.requested, ts: st.requestedTs });
    }

    if (action === 'ffrRequests' || action === 'ffrReqDone' || action === 'ffrReqWait') {
      if (!(await ffrRunnerOk(body.bhash))) return res.status(403).json({ ok: false, error: 'runner not authorized' });
      if (action === 'ffrRequests') {
        const out = await packPipeline([['LRANGE', 'ffr:reqs', '0', '199']]);
        const ids = (out && out[0] && out[0].result) || [];
        const reqs = [];
        for (const id of ids) {
          const o = await ffrGetReq(id);
          if (o && o.status === 'pending') reqs.push(ffrPublicReq(o));
        }
        return res.status(200).json({ ok: true, requests: reqs });
      }
      const id = String(body.id || '').trim().toLowerCase();
      if (!/^[a-z0-9]{8,40}$/.test(id)) return res.status(400).json({ ok: false, error: 'bad request id' });
      const o = await ffrGetReq(id);
      if (!o) return res.status(404).json({ ok: false, error: 'request not found' });
      if (action === 'ffrReqDone') {
        if (o.status === 'paid') return res.status(200).json({ ok: true, request: ffrPublicReq(o) });
        const terraTx = String(body.terraTx || '').trim().toUpperCase();
        if (!/^[0-9A-F]{64}$/.test(terraTx)) return res.status(400).json({ ok: false, error: 'bad terra tx' });
        o.status = 'paid'; o.terraTx = terraTx; o.paidAt = Date.now(); o.note = '';
        await ffrSaveReq(o);
        /* Append-only payout history for the owner panel
           (newest first, last 200 kept). Best-effort: a history
           failure must never fail the paid marking itself. */
        try {
          await packPipeline([
            ['LPUSH', 'ffr:history', JSON.stringify({ ts: o.paidAt, wallet: o.wallet, amountLunc: Number(o.amountLunc || 0), terraTx, id: o.id })],
            ['LTRIM', 'ffr:history', '0', '199'],
          ]);
        } catch (e) { /* history is best-effort */ }
        const bal = await ffrGetBalLive(o.wallet);
        if (bal.pendingReq === o.id) {
          bal.pendingLunc = Math.max(0, Number(bal.pendingLunc || 0) - Number(o.amountLunc || 0));
          bal.pendingReq = '';
          bal.totalPaidLunc = Number(bal.totalPaidLunc || 0) + Number(o.amountLunc || 0);
          await ffrSaveBal(o.wallet, bal);
        }
        return res.status(200).json({ ok: true, request: ffrPublicReq(o) });
      }
      /* ffrReqWait — stays pending; the note says why (e.g. low funds) */
      o.note = String(body.error || 'waiting').slice(0, 140);
      await ffrSaveReq(o);
      return res.status(200).json({ ok: true, request: ffrPublicReq(o) });
    }
    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('ffr action failed', action, e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* frog-rewards:end */

/* studio-describe:start — STUDIO "DESCRIBE IT" PRIVATE TEST LOOP
   (client/public/studio-describe/). Tom's order Nov 23, 2026: make the
   Base44-style describe page actually work end to end, but PRIVATE —
   the page stays unlinked from every site and keeps its PREVIEW tag;
   this is a test inbox for Tom + Muse only, not a public order form.
   Reached via /api/luna-games?sd=1 (folded into this router for the
   same 12-function-cap reason as every block above). Requests live in
   the KICKBACK Upstash store (packPipeline transport; NEONRUSH is
   capped): sd:req:<id> (JSON record) and sd:index (newest-first id
   list, trimmed to the newest SD_INDEX_CAP). Actions:
   - sdSubmit {text, lang} — PUBLIC by design and grants NOTHING: it
     only drops a text request (3–2000 chars) into the inbox with
     status "new". Nothing is built, charged or promised from it.
   - sdStatus {id} — public read of ONE request's {status, reply,
     stage, link} only. Ids are timestamp+random and unguessable in
     practice, and a reply is written for the requester to read.
     stage is one of received|building|preview|done (v2 build-view
     status board); link is an optional preview URL. Both default
     safely on records written before v2 (stage "received", no link).
   - sdList / sdReply {secret, …} — gated by sdRunnerOk: the SAME
     verify as the lunc-pack runner gate (packRunnerOk against
     pack:runnerhash). The caller may send either the raw builder
     secret or its sha256 hex (the pack-runner form); both are
     reduced to the bhash before the check. The working secret is
     the pre-rotation builder secret (see the lunc-pack block). */
const SD_INDEX_CAP = 50;
const SD_LIST_N = 20;
const SD_ID_RE = /^SD-[A-Za-z0-9]{6}$/;

async function sdRunnerOk(secret) {
  const s = String(secret || '').trim();
  if (!s) return false;
  if (/^[a-f0-9]{64}$/.test(s) && (await packRunnerOk(s))) return true;
  return packRunnerOk(crypto.createHash('sha256').update(s).digest('hex'));
}

async function sdGetReq(id) {
  const out = await packPipeline([['GET', 'sd:req:' + id]]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

export async function sdHandler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  if (!((process.env.KICKBACK_UPSTASH_URL && process.env.KICKBACK_UPSTASH_TOKEN) ||
        (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN))) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
  res.setHeader('Cache-Control', 'no-store');
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad body' });
  const action = String(body.action || '');
  try {
    if (action === 'sdSubmit') {
      const text = String(body.text || '').trim();
      if (text.length < 3 || text.length > 2000) {
        return res.status(400).json({ ok: false, error: 'text must be 3-2000 chars' });
      }
      const lang = String(body.lang || 'en').slice(0, 5);
      const id = 'SD-' + (Date.now().toString(36) + crypto.randomBytes(3).toString('hex')).toUpperCase().slice(-6);
      const rec = { id, text, lang, ts: Date.now(), status: 'new', reply: null, stage: 'received', link: null };
      await packPipeline([
        ['SET', 'sd:req:' + id, JSON.stringify(rec)],
        ['LPUSH', 'sd:index', id],
        ['LTRIM', 'sd:index', '0', String(SD_INDEX_CAP - 1)],
      ]);
      return res.status(200).json({ ok: true, id });
    }
    if (action === 'sdStatus') {
      const id = String(body.id || '');
      if (!SD_ID_RE.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const rec = await sdGetReq(id);
      if (!rec) return res.status(404).json({ ok: false, error: 'not found' });
      return res.status(200).json({ ok: true, status: rec.status, reply: rec.reply || null, stage: rec.stage || 'received', link: rec.link || null });
    }
    if (action === 'sdList') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const out = await packPipeline([['LRANGE', 'sd:index', '0', String(SD_LIST_N - 1)]]);
      const ids = (out && out[0] && out[0].result) || [];
      const requests = [];
      for (const id of ids) {
        const r = await sdGetReq(id);
        if (r) requests.push(r);
      }
      return res.status(200).json({ ok: true, requests });
    }
    if (action === 'sdReply') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const id = String(body.id || '');
      if (!SD_ID_RE.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const reply = String(body.reply || '').trim().slice(0, 2000);
      /* v2: optional stage/link updates for the build-view status
         board. A call may carry a reply, a stage, a link, or any mix;
         at least one is required. */
      const SD_STAGES = ['received', 'building', 'preview', 'done'];
      let stage = null;
      if (body.stage !== undefined && body.stage !== null && body.stage !== '') {
        stage = String(body.stage);
        if (!SD_STAGES.includes(stage)) return res.status(400).json({ ok: false, error: 'bad stage' });
      }
      let link;
      if (body.link !== undefined) {
        const l = String(body.link || '').trim().slice(0, 500);
        if (l && !/^https:\/\//i.test(l)) return res.status(400).json({ ok: false, error: 'bad link' });
        link = l || null;
      }
      if (!reply && !stage && link === undefined) {
        return res.status(400).json({ ok: false, error: 'nothing to update' });
      }
      const rec = await sdGetReq(id);
      if (!rec) return res.status(404).json({ ok: false, error: 'not found' });
      if (reply) {
        rec.reply = reply;
        rec.status = 'answered';
        rec.replyTs = Date.now();
      }
      if (stage) rec.stage = stage;
      if (link !== undefined) rec.link = link;
      await packPipeline([['SET', 'sd:req:' + id, JSON.stringify(rec)]]);
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('sd action failed', action, e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* studio-describe:end */

/* goliath-page:start — GOLIATH'S PRIVATE REQUEST PAGE
   (client/public/goliath/). Tom's order Nov 24, 2026: Goliath (in
   Cuba, no Muse access of his own) gets his own request page — a
   private clone of the studio-describe loop above, Spanish-first.
   He types what he needs; the requests land in Muse's queue; replies
   and status show on his page. Reached via /api/luna-games?gg=1
   (folded into this router for the same 12-function-cap reason).
   Records live in the KICKBACK Upstash store under their OWN
   namespace so they never mix with Studio Describe records:
   gg:req:<id> (JSON record) and gg:index (newest-first id list,
   trimmed to the newest GG_INDEX_CAP). Actions mirror sd exactly:
   - ggSubmit {text, lang, img?} — PUBLIC by design and grants
     NOTHING: it only drops a request (text 3–2000 chars, or a short
     caption when a photo rides along) into the inbox with status
     "new". Nothing is built, charged or promised from it. The
     optional img is ONE client-downscaled JPEG data URL (max
     GG_IMG_MAX chars, the dairy/jsa photo pattern); it is stored
     under its own key gg:img:<id> so request records stay light,
     and the record carries only hasImg:true.
   - ggStatus {id, img?} — public read of ONE request's {status,
     reply, stage, link, hasImg} only. The full image is included
     ONLY when the caller passes img:1 (his page does that once per
     photo record to render its thumbnail; the 15s polls stay
     light). Ids are timestamp+random and unguessable in practice,
     and a reply is written for the requester to read. stage is one
     of received|building|preview|done.
   - ggList / ggReply / ggImage {secret, …} — gated by the SAME
     sdRunnerOk verify as the sd block (the lunc-pack runner gate).
     ggImage returns one request's stored photo for Muse's helper. */
const GG_INDEX_CAP = 50;
const GG_LIST_N = 20;
const GG_ID_RE = /^GG-[A-Za-z0-9]{6}$/;
const GG_IMG_MAX = 2500000; /* data-URL chars, incl. the prefix */

async function ggGetReq(id) {
  const out = await packPipeline([['GET', 'gg:req:' + id]]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

async function ggGetImg(id) {
  const out = await packPipeline([['GET', 'gg:img:' + id]]);
  const raw = out && out[0] && out[0].result;
  return typeof raw === 'string' && raw ? raw : null;
}

export async function ggHandler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  if (!((process.env.KICKBACK_UPSTASH_URL && process.env.KICKBACK_UPSTASH_TOKEN) ||
        (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN))) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
  res.setHeader('Cache-Control', 'no-store');
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad body' });
  const action = String(body.action || '');
  try {
    if (action === 'ggSubmit') {
      const text = String(body.text || '').trim();
      /* Optional ONE photo: a client-downscaled JPEG data URL. Bad
         or oversize images are refused outright — never stored. */
      let img = null;
      if (body.img !== undefined && body.img !== null && body.img !== '') {
        img = String(body.img);
        if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > GG_IMG_MAX) {
          return res.status(400).json({ ok: false, error: 'image too big or bad format' });
        }
      }
      /* Text-only requests keep the 3-char floor; with a photo the
         text is just a caption and may be empty. */
      if (img ? (text.length > 2000) : (text.length < 3 || text.length > 2000)) {
        return res.status(400).json({ ok: false, error: 'text must be 3-2000 chars' });
      }
      const lang = String(body.lang || 'es').slice(0, 5);
      const id = 'GG-' + (Date.now().toString(36) + crypto.randomBytes(3).toString('hex')).toUpperCase().slice(-6);
      const rec = { id, text, lang, ts: Date.now(), status: 'new', reply: null, stage: 'received', link: null, hasImg: !!img, media: null, post: null };
      const cmds = [
        ['SET', 'gg:req:' + id, JSON.stringify(rec)],
        ['LPUSH', 'gg:index', id],
        ['LTRIM', 'gg:index', '0', String(GG_INDEX_CAP - 1)],
      ];
      if (img) cmds.push(['SET', 'gg:img:' + id, img]);
      await packPipeline(cmds);
      return res.status(200).json({ ok: true, id });
    }
    if (action === 'ggStatus') {
      const id = String(body.id || '');
      if (!GG_ID_RE.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const rec = await ggGetReq(id);
      if (!rec) return res.status(404).json({ ok: false, error: 'not found' });
      const out = { ok: true, status: rec.status, reply: rec.reply || null, stage: rec.stage || 'received', link: rec.link || null, hasImg: !!rec.hasImg, media: rec.media || null, post: rec.post || null };
      /* The image itself ships ONLY on an explicit img:1 ask — his
         page fetches it once per photo record for the thumbnail;
         the 15s status polls never carry it. */
      if (body.img && rec.hasImg) out.img = await ggGetImg(id);
      return res.status(200).json(out);
    }
    if (action === 'ggImage') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const id = String(body.id || '');
      if (!GG_ID_RE.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const rec = await ggGetReq(id);
      if (!rec) return res.status(404).json({ ok: false, error: 'not found' });
      const img = rec.hasImg ? await ggGetImg(id) : null;
      if (!img) return res.status(404).json({ ok: false, error: 'no image' });
      return res.status(200).json({ ok: true, img });
    }
    if (action === 'ggList') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const out = await packPipeline([['LRANGE', 'gg:index', '0', String(GG_LIST_N - 1)]]);
      const ids = (out && out[0] && out[0].result) || [];
      const requests = [];
      for (const id of ids) {
        const r = await ggGetReq(id);
        if (r) requests.push(r);
      }
      return res.status(200).json({ ok: true, requests });
    }
    if (action === 'ggReply') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const id = String(body.id || '');
      if (!GG_ID_RE.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const reply = String(body.reply || '').trim().slice(0, 2000);
      /* Optional stage/link updates, same contract as sdReply: a call
         may carry a reply, a stage, a link, or any mix; at least one
         is required. */
      const GG_STAGES = ['received', 'building', 'preview', 'done'];
      let stage = null;
      if (body.stage !== undefined && body.stage !== null && body.stage !== '') {
        stage = String(body.stage);
        if (!GG_STAGES.includes(stage)) return res.status(400).json({ ok: false, error: 'bad stage' });
      }
      let link;
      if (body.link !== undefined) {
        const l = String(body.link || '').trim().slice(0, 500);
        if (l && !/^https:\/\//i.test(l)) return res.status(400).json({ ok: false, error: 'bad link' });
        link = l || null;
      }
      /* Optional deliverables (Tom's rule, Nov 26, 2026 — the work
         lands INSIDE the requesting page): media = a finished video
         hosted on this site under /request-media/<ID>.mp4 (his page
         renders a player); post = a post draft (his page renders it
         in its own box with a one-tap Copy button). Empty clears. */
      let media;
      if (body.media !== undefined) {
        const m = String(body.media || '').trim().slice(0, 200);
        if (m && !/^\/request-media\/[A-Za-z0-9._-]+\.mp4$/.test(m)) return res.status(400).json({ ok: false, error: 'bad media' });
        media = m || null;
      }
      let post;
      if (body.post !== undefined) {
        const p = String(body.post || '').slice(0, 2000);
        post = p ? p : null;
      }
      if (!reply && !stage && link === undefined && media === undefined && post === undefined) {
        return res.status(400).json({ ok: false, error: 'nothing to update' });
      }
      const rec = await ggGetReq(id);
      if (!rec) return res.status(404).json({ ok: false, error: 'not found' });
      if (reply) {
        rec.reply = reply;
        rec.status = 'answered';
        rec.replyTs = Date.now();
      }
      if (stage) rec.stage = stage;
      if (link !== undefined) rec.link = link;
      if (media !== undefined) rec.media = media;
      if (post !== undefined) rec.post = post;
      await packPipeline([['SET', 'gg:req:' + id, JSON.stringify(rec)]]);
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('gg action failed', action, e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* goliath-page:end */

/* ayub-page:start — AYUB'S PRIVATE REQUEST PAGE
   (client/public/ayub/). Tom's order Nov 24, 2026: Ayub (Garuda team) gets his own request page — a
   functional replica of the goliath-page loop above, English-first.
   He types what he needs; the requests land in Muse's queue; replies
   and status show on his page. Reached via /api/luna-games?ay=1
   (folded into this router for the same 12-function-cap reason).
   Records live in the KICKBACK Upstash store under their OWN
   namespace so they never mix with Studio Describe records:
   ay:req:<id> (JSON record) and ay:index (newest-first id list,
   trimmed to the newest AY_INDEX_CAP). Actions mirror sd exactly:
   - aySubmit {text, lang, img?} — PUBLIC by design and grants
     NOTHING: it only drops a request (text 3–2000 chars, or a short
     caption when a photo rides along) into the inbox with status
     "new". Nothing is built, charged or promised from it. The
     optional img is ONE client-downscaled JPEG data URL (max
     AY_IMG_MAX chars, the dairy/jsa photo pattern); it is stored
     under its own key ay:img:<id> so request records stay light,
     and the record carries only hasImg:true.
   - ayStatus {id, img?} — public read of ONE request's {status,
     reply, stage, link, hasImg} only. The full image is included
     ONLY when the caller passes img:1 (his page does that once per
     photo record to render its thumbnail; the 15s polls stay
     light). Ids are timestamp+random and unguessable in practice,
     and a reply is written for the requester to read. stage is one
     of received|building|preview|done.
   - ayList / ayReply / ayImage {secret, …} — gated by the SAME
     sdRunnerOk verify as the sd block (the lunc-pack runner gate).
     ayImage returns one request's stored photo for Muse's helper. */
const AY_INDEX_CAP = 50;
const AY_LIST_N = 20;
const AY_ID_RE = /^AY-[A-Za-z0-9]{6}$/;
const AY_IMG_MAX = 2500000; /* data-URL chars, incl. the prefix */

async function ayGetReq(id) {
  const out = await packPipeline([['GET', 'ay:req:' + id]]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

async function ayGetImg(id) {
  const out = await packPipeline([['GET', 'ay:img:' + id]]);
  const raw = out && out[0] && out[0].result;
  return typeof raw === 'string' && raw ? raw : null;
}

export async function ayHandler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  if (!((process.env.KICKBACK_UPSTASH_URL && process.env.KICKBACK_UPSTASH_TOKEN) ||
        (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN))) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
  res.setHeader('Cache-Control', 'no-store');
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad body' });
  const action = String(body.action || '');
  try {
    if (action === 'aySubmit') {
      const text = String(body.text || '').trim();
      /* Optional ONE photo: a client-downscaled JPEG data URL. Bad
         or oversize images are refused outright — never stored. */
      let img = null;
      if (body.img !== undefined && body.img !== null && body.img !== '') {
        img = String(body.img);
        if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > AY_IMG_MAX) {
          return res.status(400).json({ ok: false, error: 'image too big or bad format' });
        }
      }
      /* Text-only requests keep the 3-char floor; with a photo the
         text is just a caption and may be empty. */
      if (img ? (text.length > 2000) : (text.length < 3 || text.length > 2000)) {
        return res.status(400).json({ ok: false, error: 'text must be 3-2000 chars' });
      }
      const lang = String(body.lang || 'en').slice(0, 5);
      const id = 'AY-' + (Date.now().toString(36) + crypto.randomBytes(3).toString('hex')).toUpperCase().slice(-6);
      const rec = { id, text, lang, ts: Date.now(), status: 'new', reply: null, stage: 'received', link: null, hasImg: !!img, media: null, post: null };
      const cmds = [
        ['SET', 'ay:req:' + id, JSON.stringify(rec)],
        ['LPUSH', 'ay:index', id],
        ['LTRIM', 'ay:index', '0', String(AY_INDEX_CAP - 1)],
      ];
      if (img) cmds.push(['SET', 'ay:img:' + id, img]);
      await packPipeline(cmds);
      return res.status(200).json({ ok: true, id });
    }
    if (action === 'ayStatus') {
      const id = String(body.id || '');
      if (!AY_ID_RE.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const rec = await ayGetReq(id);
      if (!rec) return res.status(404).json({ ok: false, error: 'not found' });
      const out = { ok: true, status: rec.status, reply: rec.reply || null, stage: rec.stage || 'received', link: rec.link || null, hasImg: !!rec.hasImg, media: rec.media || null, post: rec.post || null };
      /* The image itself ships ONLY on an explicit img:1 ask — his
         page fetches it once per photo record for the thumbnail;
         the 15s status polls never carry it. */
      if (body.img && rec.hasImg) out.img = await ayGetImg(id);
      return res.status(200).json(out);
    }
    if (action === 'ayImage') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const id = String(body.id || '');
      if (!AY_ID_RE.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const rec = await ayGetReq(id);
      if (!rec) return res.status(404).json({ ok: false, error: 'not found' });
      const img = rec.hasImg ? await ayGetImg(id) : null;
      if (!img) return res.status(404).json({ ok: false, error: 'no image' });
      return res.status(200).json({ ok: true, img });
    }
    if (action === 'ayList') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const out = await packPipeline([['LRANGE', 'ay:index', '0', String(AY_LIST_N - 1)]]);
      const ids = (out && out[0] && out[0].result) || [];
      const requests = [];
      for (const id of ids) {
        const r = await ayGetReq(id);
        if (r) requests.push(r);
      }
      return res.status(200).json({ ok: true, requests });
    }
    if (action === 'ayReply') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const id = String(body.id || '');
      if (!AY_ID_RE.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const reply = String(body.reply || '').trim().slice(0, 2000);
      /* Optional stage/link updates, same contract as sdReply: a call
         may carry a reply, a stage, a link, or any mix; at least one
         is required. */
      const AY_STAGES = ['received', 'building', 'preview', 'done'];
      let stage = null;
      if (body.stage !== undefined && body.stage !== null && body.stage !== '') {
        stage = String(body.stage);
        if (!AY_STAGES.includes(stage)) return res.status(400).json({ ok: false, error: 'bad stage' });
      }
      let link;
      if (body.link !== undefined) {
        const l = String(body.link || '').trim().slice(0, 500);
        if (l && !/^https:\/\//i.test(l)) return res.status(400).json({ ok: false, error: 'bad link' });
        link = l || null;
      }
      /* Optional deliverables (Tom's rule, Nov 26, 2026 — the work
         lands INSIDE the requesting page): media = a finished video
         hosted on this site under /request-media/<ID>.mp4 (his page
         renders a player); post = a post draft (his page renders it
         in its own box with a one-tap Copy button). Empty clears. */
      let media;
      if (body.media !== undefined) {
        const m = String(body.media || '').trim().slice(0, 200);
        if (m && !/^\/request-media\/[A-Za-z0-9._-]+\.mp4$/.test(m)) return res.status(400).json({ ok: false, error: 'bad media' });
        media = m || null;
      }
      let post;
      if (body.post !== undefined) {
        const p = String(body.post || '').slice(0, 2000);
        post = p ? p : null;
      }
      if (!reply && !stage && link === undefined && media === undefined && post === undefined) {
        return res.status(400).json({ ok: false, error: 'nothing to update' });
      }
      const rec = await ayGetReq(id);
      if (!rec) return res.status(404).json({ ok: false, error: 'not found' });
      if (reply) {
        rec.reply = reply;
        rec.status = 'answered';
        rec.replyTs = Date.now();
      }
      if (stage) rec.stage = stage;
      if (link !== undefined) rec.link = link;
      if (media !== undefined) rec.media = media;
      if (post !== undefined) rec.post = post;
      await packPipeline([['SET', 'ay:req:' + id, JSON.stringify(rec)]]);
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('ay action failed', action, e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* ayub-page:end */

/* hussy-page:start — HUSSY'S PRIVATE REQUEST PAGE
   (client/public/hussy/). Tom's order Nov 26, 2026: Hussy (Tom's partner) gets his own request page — a
   functional replica of the goliath-page loop above, English-first.
   He taps a button or types what he needs; the requests land in Muse's queue; replies
   and status show on his page. Reached via /api/luna-games?hy=1
   (folded into this router for the same 12-function-cap reason).
   Records live in the KICKBACK Upstash store under their OWN
   namespace so they never mix with Studio Describe records:
   hy:req:<id> (JSON record) and hy:index (newest-first id list,
   trimmed to the newest HY_INDEX_CAP). Actions mirror ay exactly:
   - hySubmit {text, lang, img?} — PUBLIC by design and grants
     NOTHING: it only drops a request (text 3–2000 chars, or a short
     caption when a photo rides along) into the inbox with status
     "new". Nothing is built, charged or promised from it. The
     optional img is ONE client-downscaled JPEG data URL (max
     HY_IMG_MAX chars, the dairy/jsa photo pattern); it is stored
     under its own key hy:img:<id> so request records stay light,
     and the record carries only hasImg:true.
   - hyStatus {id, img?} — public read of ONE request's {status,
     reply, stage, link, hasImg, etaMin, buildingSince} only. The
     full image is included
     ONLY when the caller passes img:1 (his page does that once per
     photo record to render its thumbnail; the 15s polls stay
     light). Ids are timestamp+random and unguessable in practice,
     and a reply is written for the requester to read. stage is one
     of received|building|preview|done.
   - hyList / hyReply / hyImage {secret, …} — gated by the SAME
     sdRunnerOk verify as the sd block (the lunc-pack runner gate).
     hyImage returns one request's stored photo for Muse's helper. */
const HY_INDEX_CAP = 50;
const HY_LIST_N = 20;
const HY_ID_RE = /^HY-[A-Za-z0-9]{6}$/;
const HY_IMG_MAX = 2500000; /* data-URL chars, incl. the prefix */

async function hyGetReq(id) {
  const out = await packPipeline([['GET', 'hy:req:' + id]]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

async function hyGetImg(id) {
  const out = await packPipeline([['GET', 'hy:img:' + id]]);
  const raw = out && out[0] && out[0].result;
  return typeof raw === 'string' && raw ? raw : null;
}

export async function hyHandler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  if (!((process.env.KICKBACK_UPSTASH_URL && process.env.KICKBACK_UPSTASH_TOKEN) ||
        (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN))) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
  res.setHeader('Cache-Control', 'no-store');
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad body' });
  const action = String(body.action || '');
  try {
    if (action === 'hySubmit') {
      const text = String(body.text || '').trim();
      /* Optional ONE photo: a client-downscaled JPEG data URL. Bad
         or oversize images are refused outright — never stored. */
      let img = null;
      if (body.img !== undefined && body.img !== null && body.img !== '') {
        img = String(body.img);
        if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > HY_IMG_MAX) {
          return res.status(400).json({ ok: false, error: 'image too big or bad format' });
        }
      }
      /* Text-only requests keep the 3-char floor; with a photo the
         text is just a caption and may be empty. */
      if (img ? (text.length > 2000) : (text.length < 3 || text.length > 2000)) {
        return res.status(400).json({ ok: false, error: 'text must be 3-2000 chars' });
      }
      const lang = String(body.lang || 'en').slice(0, 5);
      const id = 'HY-' + (Date.now().toString(36) + crypto.randomBytes(3).toString('hex')).toUpperCase().slice(-6);
      const rec = { id, text, lang, ts: Date.now(), status: 'new', reply: null, stage: 'received', link: null, hasImg: !!img, media: null, post: null };
      const cmds = [
        ['SET', 'hy:req:' + id, JSON.stringify(rec)],
        ['LPUSH', 'hy:index', id],
        ['LTRIM', 'hy:index', '0', String(HY_INDEX_CAP - 1)],
      ];
      if (img) cmds.push(['SET', 'hy:img:' + id, img]);
      await packPipeline(cmds);
      return res.status(200).json({ ok: true, id });
    }
    if (action === 'hyStatus') {
      const id = String(body.id || '');
      if (!HY_ID_RE.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const rec = await hyGetReq(id);
      if (!rec) return res.status(404).json({ ok: false, error: 'not found' });
      const out = { ok: true, status: rec.status, reply: rec.reply || null, stage: rec.stage || 'received', link: rec.link || null, hasImg: !!rec.hasImg, etaMin: rec.etaMin || null, buildingSince: rec.buildingSince || null, media: rec.media || null, post: rec.post || null };
      /* The image itself ships ONLY on an explicit img:1 ask — his
         page fetches it once per photo record for the thumbnail;
         the 15s status polls never carry it. */
      if (body.img && rec.hasImg) out.img = await hyGetImg(id);
      return res.status(200).json(out);
    }
    if (action === 'hyImage') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const id = String(body.id || '');
      if (!HY_ID_RE.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const rec = await hyGetReq(id);
      if (!rec) return res.status(404).json({ ok: false, error: 'not found' });
      const img = rec.hasImg ? await hyGetImg(id) : null;
      if (!img) return res.status(404).json({ ok: false, error: 'no image' });
      return res.status(200).json({ ok: true, img });
    }
    if (action === 'hyList') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const out = await packPipeline([['LRANGE', 'hy:index', '0', String(HY_LIST_N - 1)]]);
      const ids = (out && out[0] && out[0].result) || [];
      const requests = [];
      for (const id of ids) {
        const r = await hyGetReq(id);
        if (r) requests.push(r);
      }
      return res.status(200).json({ ok: true, requests });
    }
    if (action === 'hyReply') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const id = String(body.id || '');
      if (!HY_ID_RE.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const reply = String(body.reply || '').trim().slice(0, 2000);
      /* Optional stage/link updates, same contract as ayReply: a call
         may carry a reply, a stage, a link, or any mix; at least one
         is required. */
      const HY_STAGES = ['received', 'building', 'preview', 'done'];
      let stage = null;
      if (body.stage !== undefined && body.stage !== null && body.stage !== '') {
        stage = String(body.stage);
        if (!HY_STAGES.includes(stage)) return res.status(400).json({ ok: false, error: 'bad stage' });
      }
      /* Optional etaMin: our own rough estimate, set when work
         starts (stage "building"). Integer minutes 1–240. It is a
         "usually ready in ~N min" guide for his page's count-up
         timer — never a promise or a countdown. */
      let etaMin;
      if (body.etaMin !== undefined && body.etaMin !== null && body.etaMin !== '') {
        etaMin = Number(body.etaMin);
        if (!Number.isInteger(etaMin) || etaMin < 1 || etaMin > 240) {
          return res.status(400).json({ ok: false, error: 'bad etaMin' });
        }
      }
      let link;
      if (body.link !== undefined) {
        const l = String(body.link || '').trim().slice(0, 500);
        if (l && !/^https:\/\//i.test(l)) return res.status(400).json({ ok: false, error: 'bad link' });
        link = l || null;
      }
      /* Optional deliverables (Tom's rule, Nov 26, 2026 — the work
         lands INSIDE the requesting page): media = a finished video
         hosted on this site under /request-media/<ID>.mp4 (his page
         renders a player) OR a finished image under the same path
         as .png/.jpg/.webp (his page renders it inline); post = a
         post draft (his page renders it in its own box with a
         one-tap Copy button). Empty clears. */
      let media;
      if (body.media !== undefined) {
        const m = String(body.media || '').trim().slice(0, 200);
        if (m && !/^\/request-media\/[A-Za-z0-9._-]+\.(mp4|png|jpg|webp)$/.test(m)) return res.status(400).json({ ok: false, error: 'bad media' });
        media = m || null;
      }
      let post;
      if (body.post !== undefined) {
        const p = String(body.post || '').slice(0, 2000);
        post = p ? p : null;
      }
      if (!reply && !stage && link === undefined && media === undefined && post === undefined) {
        return res.status(400).json({ ok: false, error: 'nothing to update' });
      }
      const rec = await hyGetReq(id);
      if (!rec) return res.status(404).json({ ok: false, error: 'not found' });
      if (reply) {
        rec.reply = reply;
        rec.status = 'answered';
        rec.replyTs = Date.now();
      }
      if (stage) {
        rec.stage = stage;
        /* Work starting stamps the clock his page counts up from.
           A fresh "building" always restarts it; an etaMin rides
           along when given, otherwise a previous one is kept. */
        if (stage === 'building') {
          rec.buildingSince = Date.now();
          if (etaMin !== undefined) rec.etaMin = etaMin;
        }
      }
      if (link !== undefined) rec.link = link;
      if (media !== undefined) rec.media = media;
      if (post !== undefined) rec.post = post;
      await packPipeline([['SET', 'hy:req:' + id, JSON.stringify(rec)]]);
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('hy action failed', action, e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* hussy-page:end */

/* garuda-page:start — GARUDA COMMUNITY REQUEST PAGE
   (client/public/garuda/). Tom's order Nov 26, 2026: the Garuda
   community gets the same direct page as Hussy's — anyone in the
   community taps a button or writes what they need (a post or a
   video about Garuda); the requests land in Muse's queue; the
   finished work is delivered INSIDE this page (in-page video
   player, post drafts in a copy-button box). Community page, not
   team/official: no team branding, nothing is promised or charged
   from a submission. Reached via /api/luna-games?ga=1 (folded into
   this router for the same 12-function-cap reason).
   Records live in the KICKBACK Upstash store under their OWN
   namespace: ga:req:<id> (JSON record) and ga:index (newest-first
   id list, trimmed to the newest GA_INDEX_CAP). Actions mirror hy:
   - gaSubmit {text, lang, img?} — PUBLIC by design and grants
     NOTHING: it only drops a request (text 3–2000 chars, or a short
     caption when a photo rides along) into the inbox with status
     "new". The optional img is ONE client-downscaled JPEG data URL
     (max GA_IMG_MAX chars); it is stored under its own key
     ga:img:<id> so request records stay light, and the record
     carries only hasImg:true.
   - gaStatus {id, img?} — public read of ONE request's {status,
     reply, stage, link, hasImg, etaMin, buildingSince, media,
     post} only. The full image is included ONLY when the caller
     passes img:1. stage is one of received|building|preview|done.
     etaMin/buildingSince drive the page's count-up timer; media is
     a finished video path under /request-media/; post is a post
     draft for the page's copy-button box.
   - gaList / gaReply / gaImage {secret, …} — gated by the SAME
     sdRunnerOk verify as the sd block (the lunc-pack runner gate).
     gaImage returns one request's stored photo for Muse's helper.
   - DAILY CAP (Tom, Nov 26, 2026): a gaSubmit whose text is the
     exact fixed Quick Post line is limited to ONE per person per
     America/New_York day, claimed atomically (SET NX) on
     ga:qp:<day>:<sha256(visitor-token)> before the record is
     written; a second one gets HTTP 429 {cap:true}. Video and Ask
     submits are NOT capped. */
const GA_INDEX_CAP = 50;
const GA_LIST_N = 20;
const GA_ID_RE = /^GA-[A-Za-z0-9]{6}$/;
const GA_IMG_MAX = 2500000; /* data-URL chars, incl. the prefix */
const GA_QUICK_POST_TEXT = "QUICK POST — Garuda X post"; /* exact fixed line the page Quick Post button submits */

async function gaGetReq(id) {
  const out = await packPipeline([['GET', 'ga:req:' + id]]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

async function gaGetImg(id) {
  const out = await packPipeline([['GET', 'ga:img:' + id]]);
  const raw = out && out[0] && out[0].result;
  return typeof raw === 'string' && raw ? raw : null;
}

export async function gaHandler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  if (!((process.env.KICKBACK_UPSTASH_URL && process.env.KICKBACK_UPSTASH_TOKEN) ||
        (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN))) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
  res.setHeader('Cache-Control', 'no-store');
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad body' });
  const action = String(body.action || '');
  try {
    if (action === 'gaSubmit') {
      const text = String(body.text || '').trim();
      /* Optional ONE photo: a client-downscaled JPEG data URL. Bad
         or oversize images are refused outright — never stored. */
      let img = null;
      if (body.img !== undefined && body.img !== null && body.img !== '') {
        img = String(body.img);
        if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > GA_IMG_MAX) {
          return res.status(400).json({ ok: false, error: 'image too big or bad format' });
        }
      }
      /* Text-only requests keep the 3-char floor; with a photo the
         text is just a caption and may be empty. */
      if (img ? (text.length > 2000) : (text.length < 3 || text.length > 2000)) {
        return res.status(400).json({ ok: false, error: 'text must be 3-2000 chars' });
      }
      const lang = String(body.lang || 'en').slice(0, 5);
      /* DAILY CAP — Quick Posts only (Tom's ruling, Nov 26, 2026):
         ONE Quick Post per person per America/New_York calendar day,
         enforced HERE on the server; the page's own state is never
         the enforcement. Every ga request type shares this one submit
         path, and the cap triggers ONLY when the submitted text is
         the exact fixed Quick Post line — Video and free-text Ask
         requests stay uncapped. "A person" is the page's per-browser
         visitor token (body.vid, persisted in the page's localStorage
         alongside its request list — the page collects no name,
         handle or wallet); only a sha256 of it is ever stored. A
         missing/invalid vid (an old cached page) falls back to the
         client-IP hash, and with no IP either, one shared anon
         bucket. The claim is a SET NX on ga:qp:<ET-day>:<idhash>,
         so two taps in the same second cannot both slip through.
         The claim is burned even if the record write below then
         fails — a store hiccup costs that visitor today's post,
         never a duplicate. */
      if (text === GA_QUICK_POST_TEXT) {
        let idSrc = '';
        const vid = String(body.vid || '');
        if (/^[A-Za-z0-9-]{8,64}$/.test(vid)) idSrc = 'v:' + vid;
        if (!idSrc) {
          const xff = String((req.headers && req.headers['x-forwarded-for']) || '').split(',')[0].trim();
          if (xff) idSrc = 'i:' + xff;
        }
        if (!idSrc) idSrc = 'anon';
        const idHash = crypto.createHash('sha256').update(idSrc).digest('hex').slice(0, 32);
        const dp = {};
        for (const part of new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())) dp[part.type] = part.value;
        const claim = await packPipeline([['SET', 'ga:qp:' + dp.year + '-' + dp.month + '-' + dp.day + ':' + idHash, '1', 'NX', 'EX', '129600']]);
        if (!claim || !claim[0] || claim[0].result !== 'OK') {
          return res.status(429).json({ ok: false, cap: true, error: 'daily cap: one Quick Post per day — come back tomorrow' });
        }
      }
      const id = 'GA-' + (Date.now().toString(36) + crypto.randomBytes(3).toString('hex')).toUpperCase().slice(-6);
      const rec = { id, text, lang, ts: Date.now(), status: 'new', reply: null, stage: 'received', link: null, hasImg: !!img, media: null, post: null };
      const cmds = [
        ['SET', 'ga:req:' + id, JSON.stringify(rec)],
        ['LPUSH', 'ga:index', id],
        ['LTRIM', 'ga:index', '0', String(GA_INDEX_CAP - 1)],
      ];
      if (img) cmds.push(['SET', 'ga:img:' + id, img]);
      await packPipeline(cmds);
      return res.status(200).json({ ok: true, id });
    }
    if (action === 'gaStatus') {
      const id = String(body.id || '');
      if (!GA_ID_RE.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const rec = await gaGetReq(id);
      if (!rec) return res.status(404).json({ ok: false, error: 'not found' });
      const out = { ok: true, status: rec.status, reply: rec.reply || null, stage: rec.stage || 'received', link: rec.link || null, hasImg: !!rec.hasImg, etaMin: rec.etaMin || null, buildingSince: rec.buildingSince || null, media: rec.media || null, post: rec.post || null };
      /* The image itself ships ONLY on an explicit img:1 ask — his
         page fetches it once per photo record for the thumbnail;
         the 15s status polls never carry it. */
      if (body.img && rec.hasImg) out.img = await gaGetImg(id);
      return res.status(200).json(out);
    }
    if (action === 'gaImage') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const id = String(body.id || '');
      if (!GA_ID_RE.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const rec = await gaGetReq(id);
      if (!rec) return res.status(404).json({ ok: false, error: 'not found' });
      const img = rec.hasImg ? await gaGetImg(id) : null;
      if (!img) return res.status(404).json({ ok: false, error: 'no image' });
      return res.status(200).json({ ok: true, img });
    }
    if (action === 'gaList') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const out = await packPipeline([['LRANGE', 'ga:index', '0', String(GA_LIST_N - 1)]]);
      const ids = (out && out[0] && out[0].result) || [];
      const requests = [];
      for (const id of ids) {
        const r = await gaGetReq(id);
        if (r) requests.push(r);
      }
      return res.status(200).json({ ok: true, requests });
    }
    if (action === 'gaReply') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const id = String(body.id || '');
      if (!GA_ID_RE.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const reply = String(body.reply || '').trim().slice(0, 2000);
      /* Optional stage/link updates, same contract as ayReply: a call
         may carry a reply, a stage, a link, or any mix; at least one
         is required. */
      const GA_STAGES = ['received', 'building', 'preview', 'done'];
      let stage = null;
      if (body.stage !== undefined && body.stage !== null && body.stage !== '') {
        stage = String(body.stage);
        if (!GA_STAGES.includes(stage)) return res.status(400).json({ ok: false, error: 'bad stage' });
      }
      /* Optional etaMin: our own rough estimate, set when work
         starts (stage "building"). Integer minutes 1–240. It is a
         "usually ready in ~N min" guide for his page's count-up
         timer — never a promise or a countdown. */
      let etaMin;
      if (body.etaMin !== undefined && body.etaMin !== null && body.etaMin !== '') {
        etaMin = Number(body.etaMin);
        if (!Number.isInteger(etaMin) || etaMin < 1 || etaMin > 240) {
          return res.status(400).json({ ok: false, error: 'bad etaMin' });
        }
      }
      let link;
      if (body.link !== undefined) {
        const l = String(body.link || '').trim().slice(0, 500);
        if (l && !/^https:\/\//i.test(l)) return res.status(400).json({ ok: false, error: 'bad link' });
        link = l || null;
      }
      /* Optional deliverables (Tom's rule, Nov 26, 2026 — the work
         lands INSIDE the requesting page): media = a finished video
         hosted on this site under /request-media/<ID>.mp4 (his page
         renders a player); post = a post draft (his page renders it
         in its own box with a one-tap Copy button). Empty clears. */
      let media;
      if (body.media !== undefined) {
        const m = String(body.media || '').trim().slice(0, 200);
        if (m && !/^\/request-media\/[A-Za-z0-9._-]+\.mp4$/.test(m)) return res.status(400).json({ ok: false, error: 'bad media' });
        media = m || null;
      }
      let post;
      if (body.post !== undefined) {
        const p = String(body.post || '').slice(0, 2000);
        post = p ? p : null;
      }
      if (!reply && !stage && link === undefined && media === undefined && post === undefined) {
        return res.status(400).json({ ok: false, error: 'nothing to update' });
      }
      const rec = await gaGetReq(id);
      if (!rec) return res.status(404).json({ ok: false, error: 'not found' });
      if (reply) {
        rec.reply = reply;
        rec.status = 'answered';
        rec.replyTs = Date.now();
      }
      if (stage) {
        rec.stage = stage;
        /* Work starting stamps the clock his page counts up from.
           A fresh "building" always restarts it; an etaMin rides
           along when given, otherwise a previous one is kept. */
        if (stage === 'building') {
          rec.buildingSince = Date.now();
          if (etaMin !== undefined) rec.etaMin = etaMin;
        }
      }
      if (link !== undefined) rec.link = link;
      if (media !== undefined) rec.media = media;
      if (post !== undefined) rec.post = post;
      await packPipeline([['SET', 'ga:req:' + id, JSON.stringify(rec)]]);
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('ga action failed', action, e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* garuda-page:end */

/* poster-page:start — PROJECT POSTER REQUEST PAGE
   (client/public/poster/). Tom's order Nov 26, 2026: the Garuda
   community page generalized into a PROJECT POSTER — anybody can
   request promo material for THEIR OWN project (a Quick Post, a
   Video or an Image). Same request-queue architecture as the ga
   family: nothing generates or posts by itself; every request
   lands in the pp queue for a person to read first. Reached via
   /api/luna-games?pp=1 (folded into this router for the same
   12-function-cap reason). Records live in the KICKBACK Upstash
   store under their OWN namespace: pp:req:<id> (JSON record) and
   pp:index (newest-first id list, trimmed to PP_INDEX_CAP).
   The page sends STRUCTURED fields {kind, project, details, link}
   and the canonical request text is composed HERE on the server
   ("QUICK POST — <project>" / "VIDEO — <project>" / "IMAGE —
   <project>", plus the link and details lines), so a queue item
   is always self-contained and the request type is authoritative
   server-side. The composed text rides back in the submit
   response so the page's own list shows exactly what was queued.
   Actions:
   - ppSubmit {kind, project, details?, link?, code?, lang, img?,
     vid?} — PUBLIC by design and grants NOTHING beyond dropping
     the request into the inbox with status "new", subject to the
     three server-side controls below. The optional img is ONE
     client-downscaled JPEG data URL (max PP_IMG_MAX chars),
     stored under pp:img:<id>; the record carries only hasImg.
   - ppStatus {id, img?} — public read of ONE request's {status,
     reply, stage, link, hasImg, etaMin, buildingSince, media,
     post} only; the full image ships ONLY on an explicit img:1.
   - ppList / ppReply / ppImage {secret, …} — gated by the SAME
     sdRunnerOk verify as the sd block (the lunc-pack runner gate).
   - ppAmbList / ppAmbSet {secret, …} — gated management of the
     ambassador code list (see control 2). ppAmbList returns only
     COUNTS (codes are never listed, hashed or otherwise); ppAmbSet
     {op:'add'|'del', code} hashes the supplied code server-side.
   ANTI-ABUSE + COST CONTROLS (Tom, Nov 26, 2026 — all enforced
   HERE on the server; the page's own state is never enforcement):
   1. PER-PERSON DAILY CAP: ONE pp request per person per
      America/New_York day across ALL types (Quick Post, Video,
      Image and photo submits alike) — an atomic SET NX claim on
      pp:cap:<ET-day>:<sha256(visitor-token)>, with the ga
      fallbacks (vid -> client-IP hash -> one shared anon bucket).
      A second request gets HTTP 429 {cap:true}.
   2. AMBASSADOR GATE for the expensive types: a Video or Image
      submit must carry a code whose sha256 is in pp:ambcodes (a
      JSON array of sha256 hashes in the store; plaintext codes
      are never stored, logged or returned). No valid code ->
      HTTP 403 {amb:true}. Quick Post stays open to everyone
      (still daily-capped). Codes are managed ONLY through the
      gated ppAmbSet action (the pp.mjs helper's ambadd/ambdel).
   3. GLOBAL DAILY CEILING: at most PP_GLOBAL_DAY_CAP accepted
      pp requests per ET day across everyone — an atomic INCR on
      pp:gcap:<ET-day> in the submit path; past the ceiling the
      increment is rolled back and the submit is refused with
      HTTP 429 {full:true}. A submit later refused by the
      per-person cap also rolls its increment back, so the
      counter always equals the day's ACCEPTED requests.
   Check order: field validation -> ambassador gate (touches no
   counters) -> global ceiling -> per-person cap -> record write.
   A cap claim burned by a later store failure costs that visitor
   today's request, never a duplicate (the ga philosophy). */
const PP_INDEX_CAP = 50;
const PP_LIST_N = 20;
const PP_ID_RE = /^PP-[A-Za-z0-9]{6}$/;
const PP_IMG_MAX = 2500000; /* data-URL chars, incl. the prefix */
const PP_GLOBAL_DAY_CAP = 25; /* max accepted pp requests per ET day, everyone combined */
const PP_PROJECT_MAX = 60;
const PP_DETAILS_MAX = 1400;
const PP_LINK_MAX = 300;
const PP_KINDS = ['quick', 'video', 'image'];

function ppEtDay() {
  const dp = {};
  for (const part of new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())) dp[part.type] = part.value;
  return dp.year + '-' + dp.month + '-' + dp.day;
}

async function ppGetReq(id) {
  const out = await packPipeline([['GET', 'pp:req:' + id]]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

async function ppGetImg(id) {
  const out = await packPipeline([['GET', 'pp:img:' + id]]);
  const raw = out && out[0] && out[0].result;
  return typeof raw === 'string' && raw ? raw : null;
}

async function ppGetAmbHashes() {
  const out = await packPipeline([['GET', 'pp:ambcodes']]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((h) => /^[a-f0-9]{64}$/.test(h)) : [];
  } catch (e) { return []; }
}

export async function ppHandler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  if (!((process.env.KICKBACK_UPSTASH_URL && process.env.KICKBACK_UPSTASH_TOKEN) ||
        (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN))) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
  res.setHeader('Cache-Control', 'no-store');
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad body' });
  const action = String(body.action || '');
  try {
    if (action === 'ppSubmit') {
      /* --- structured fields, validated + composed server-side --- */
      const kind = PP_KINDS.includes(String(body.kind || '')) ? String(body.kind) : 'quick';
      const project = String(body.project || '').replace(/\s+/g, ' ').trim().slice(0, PP_PROJECT_MAX);
      if (!project) return res.status(400).json({ ok: false, error: 'project name required' });
      const details = String(body.details || '').trim().slice(0, PP_DETAILS_MAX);
      let link = String(body.link || '').trim().slice(0, PP_LINK_MAX);
      if (link && !/^https:\/\//i.test(link)) return res.status(400).json({ ok: false, error: 'bad link' });
      if (!link) link = null;
      /* Optional ONE photo: a client-downscaled JPEG data URL. Bad
         or oversize images are refused outright — never stored. */
      let img = null;
      if (body.img !== undefined && body.img !== null && body.img !== '') {
        img = String(body.img);
        if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > PP_IMG_MAX) {
          return res.status(400).json({ ok: false, error: 'image too big or bad format' });
        }
      }
      const head = kind === 'video' ? 'VIDEO' : kind === 'image' ? 'IMAGE' : 'QUICK POST';
      let text = head + ' — ' + project;
      if (link) text += '\nLink: ' + link;
      if (details) text += '\n' + details;
      if (text.length > 2000) return res.status(400).json({ ok: false, error: 'text must be 3-2000 chars' });
      const lang = String(body.lang || 'en').slice(0, 5);
      const day = ppEtDay();
      /* --- control 2: AMBASSADOR GATE (Video/Image only). Checked
         before any counter moves, so a refused submit burns
         nothing. The submitted code is hashed and compared
         against the stored hash list; the plaintext code is never
         stored, logged or echoed. An empty list means NO code is
         valid — Video/Image stay closed until a code is added. */
      if (kind === 'video' || kind === 'image') {
        const code = String(body.code || '').trim().slice(0, 64);
        const hashes = await ppGetAmbHashes();
        const codeHash = code ? crypto.createHash('sha256').update(code).digest('hex') : '';
        if (!codeHash || !hashes.includes(codeHash)) {
          return res.status(403).json({ ok: false, amb: true, error: 'Video and Image requests need an ambassador code' });
        }
      }
      /* --- control 3: GLOBAL DAILY CEILING. Atomic INCR; the
         first increment of the day also sets the key's expiry.
         Past the ceiling the increment is rolled back so the
         counter keeps equalling accepted requests. */
      const gOut = await packPipeline([['INCR', 'pp:gcap:' + day]]);
      const gCount = Number(gOut && gOut[0] && gOut[0].result) || 0;
      if (gCount === 1) await packPipeline([['EXPIRE', 'pp:gcap:' + day, '129600']]);
      if (gCount > PP_GLOBAL_DAY_CAP) {
        await packPipeline([['DECR', 'pp:gcap:' + day]]);
        return res.status(429).json({ ok: false, full: true, error: "Today's batch is full — come back tomorrow" });
      }
      /* --- control 1: PER-PERSON DAILY CAP, all types. "A person"
         is the page's per-browser visitor token (body.vid); only a
         sha256 of it is stored. Fallbacks mirror ga: vid -> client
         IP hash -> one shared anon bucket. The claim is a SET NX,
         so two taps in the same second cannot both slip through.
         On refusal the global increment above is rolled back. */
      let idSrc = '';
      const vid = String(body.vid || '');
      if (/^[A-Za-z0-9-]{8,64}$/.test(vid)) idSrc = 'v:' + vid;
      if (!idSrc) {
        const xff = String((req.headers && req.headers['x-forwarded-for']) || '').split(',')[0].trim();
        if (xff) idSrc = 'i:' + xff;
      }
      if (!idSrc) idSrc = 'anon';
      const idHash = crypto.createHash('sha256').update(idSrc).digest('hex').slice(0, 32);
      const claim = await packPipeline([['SET', 'pp:cap:' + day + ':' + idHash, '1', 'NX', 'EX', '129600']]);
      if (!claim || !claim[0] || claim[0].result !== 'OK') {
        await packPipeline([['DECR', 'pp:gcap:' + day]]);
        return res.status(429).json({ ok: false, cap: true, error: "daily cap: one request per day — come back tomorrow" });
      }
      const id = 'PP-' + (Date.now().toString(36) + crypto.randomBytes(3).toString('hex')).toUpperCase().slice(-6);
      const rec = { id, text, kind, project, lang, ts: Date.now(), status: 'new', reply: null, stage: 'received', link: null, hasImg: !!img, media: null, post: null };
      const cmds = [
        ['SET', 'pp:req:' + id, JSON.stringify(rec)],
        ['LPUSH', 'pp:index', id],
        ['LTRIM', 'pp:index', '0', String(PP_INDEX_CAP - 1)],
      ];
      if (img) cmds.push(['SET', 'pp:img:' + id, img]);
      await packPipeline(cmds);
      return res.status(200).json({ ok: true, id, text });
    }
    if (action === 'ppStatus') {
      const id = String(body.id || '');
      if (!PP_ID_RE.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const rec = await ppGetReq(id);
      if (!rec) return res.status(404).json({ ok: false, error: 'not found' });
      const out = { ok: true, status: rec.status, reply: rec.reply || null, stage: rec.stage || 'received', link: rec.link || null, hasImg: !!rec.hasImg, etaMin: rec.etaMin || null, buildingSince: rec.buildingSince || null, media: rec.media || null, post: rec.post || null };
      /* The image itself ships ONLY on an explicit img:1 ask — the
         page fetches it once per photo record for the thumbnail;
         the 15s status polls never carry it. */
      if (body.img && rec.hasImg) out.img = await ppGetImg(id);
      return res.status(200).json(out);
    }
    if (action === 'ppImage') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const id = String(body.id || '');
      if (!PP_ID_RE.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const rec = await ppGetReq(id);
      if (!rec) return res.status(404).json({ ok: false, error: 'not found' });
      const img = rec.hasImg ? await ppGetImg(id) : null;
      if (!img) return res.status(404).json({ ok: false, error: 'no image' });
      return res.status(200).json({ ok: true, img });
    }
    if (action === 'ppList') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const out = await packPipeline([['LRANGE', 'pp:index', '0', String(PP_LIST_N - 1)]]);
      const ids = (out && out[0] && out[0].result) || [];
      const requests = [];
      for (const id of ids) {
        const r = await ppGetReq(id);
        if (r) requests.push(r);
      }
      return res.status(200).json({ ok: true, requests });
    }
    if (action === 'ppReply') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const id = String(body.id || '');
      if (!PP_ID_RE.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });
      const reply = String(body.reply || '').trim().slice(0, 2000);
      /* Optional stage/link updates, same contract as gaReply: a
         call may carry a reply, a stage, a link, or any mix; at
         least one is required. */
      const PP_STAGES = ['received', 'building', 'preview', 'done'];
      let stage = null;
      if (body.stage !== undefined && body.stage !== null && body.stage !== '') {
        stage = String(body.stage);
        if (!PP_STAGES.includes(stage)) return res.status(400).json({ ok: false, error: 'bad stage' });
      }
      /* Optional etaMin: our own rough estimate, set when work
         starts (stage "building"). Integer minutes 1–240. It is a
         "usually ready in ~N min" guide for the page's count-up
         timer — never a promise or a countdown. */
      let etaMin;
      if (body.etaMin !== undefined && body.etaMin !== null && body.etaMin !== '') {
        etaMin = Number(body.etaMin);
        if (!Number.isInteger(etaMin) || etaMin < 1 || etaMin > 240) {
          return res.status(400).json({ ok: false, error: 'bad etaMin' });
        }
      }
      let link;
      if (body.link !== undefined) {
        const l = String(body.link || '').trim().slice(0, 500);
        if (l && !/^https:\/\//i.test(l)) return res.status(400).json({ ok: false, error: 'bad link' });
        link = l || null;
      }
      /* Optional deliverables (Tom's rule, Nov 26, 2026 — the work
         lands INSIDE the requesting page): media = a finished
         video hosted on this site under /request-media/<ID>.mp4
         (the page renders a player) OR a finished image under the
         same path as .png/.jpg/.webp (the page renders it inline);
         post = a post draft (the page renders it in its own box
         with a one-tap Copy button). Empty clears. */
      let media;
      if (body.media !== undefined) {
        const m = String(body.media || '').trim().slice(0, 200);
        if (m && !/^\/request-media\/[A-Za-z0-9._-]+\.(mp4|png|jpg|webp)$/.test(m)) return res.status(400).json({ ok: false, error: 'bad media' });
        media = m || null;
      }
      let post;
      if (body.post !== undefined) {
        const p = String(body.post || '').slice(0, 2000);
        post = p ? p : null;
      }
      if (!reply && !stage && link === undefined && media === undefined && post === undefined) {
        return res.status(400).json({ ok: false, error: 'nothing to update' });
      }
      const rec = await ppGetReq(id);
      if (!rec) return res.status(404).json({ ok: false, error: 'not found' });
      if (reply) {
        rec.reply = reply;
        rec.status = 'answered';
        rec.replyTs = Date.now();
      }
      if (stage) {
        rec.stage = stage;
        /* Work starting stamps the clock the page counts up from.
           A fresh "building" always restarts it; an etaMin rides
           along when given, otherwise a previous one is kept. */
        if (stage === 'building') {
          rec.buildingSince = Date.now();
          if (etaMin !== undefined) rec.etaMin = etaMin;
        }
      }
      if (link !== undefined) rec.link = link;
      if (media !== undefined) rec.media = media;
      if (post !== undefined) rec.post = post;
      await packPipeline([['SET', 'pp:req:' + id, JSON.stringify(rec)]]);
      return res.status(200).json({ ok: true });
    }
    if (action === 'ppAmbList') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const hashes = await ppGetAmbHashes();
      const day = ppEtDay();
      const gOut = await packPipeline([['GET', 'pp:gcap:' + day]]);
      const today = Number(gOut && gOut[0] && gOut[0].result) || 0;
      /* Counts only — the code hashes themselves are never returned. */
      return res.status(200).json({ ok: true, ambCount: hashes.length, today, globalCap: PP_GLOBAL_DAY_CAP, day });
    }
    if (action === 'ppAmbSet') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const op = String(body.op || '');
      if (op !== 'add' && op !== 'del') return res.status(400).json({ ok: false, error: 'bad op' });
      const code = String(body.code || '').trim().slice(0, 64);
      if (!code) return res.status(400).json({ ok: false, error: 'code required' });
      const codeHash = crypto.createHash('sha256').update(code).digest('hex');
      let hashes = await ppGetAmbHashes();
      if (op === 'add') {
        if (!hashes.includes(codeHash)) hashes.push(codeHash);
      } else {
        hashes = hashes.filter((h) => h !== codeHash);
      }
      await packPipeline([['SET', 'pp:ambcodes', JSON.stringify(hashes)]]);
      return res.status(200).json({ ok: true, ambCount: hashes.length });
    }
    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('pp action failed', action, e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* poster-page:end */

/* auto-generate:start — AUTO GENERATE (client/public/auto-generate/).
   Tom's order Nov 27, 2026: an instant, code-gated tweet + image
   generator for the Garuda/Vega community ambassador group. Unlike
   the Project Poster page there is NO request queue: an ambassador
   enters the group code, taps a button (Video / Image / Today's
   Post) and instantly gets a ready-to-post tweet plus media, all
   generated client-side from templates shipped in the page. The
   ONLY server job is the code gate Tom asked for ("nobody can hack
   the system": no valid code, no generator) plus code management.
   Reached via /api/luna-games?ag=1 (folded into this router for the
   same 12-function-cap reason as every block above). Codes live in
   the KICKBACK store as ag:ambcodes — a JSON array of sha256
   hashes, exactly the pp:ambcodes pattern; plaintext codes are
   never stored, logged or returned.
   Actions:
   - agCheck {code} — PUBLIC: 200 {ok:true} when sha256(code) is in
     ag:ambcodes, else 403 {amb:true}. An empty list means NO code
     is valid — the generator stays closed until a code is added.
   - agAmbList / agAmbSet {secret, …} — gated by the SAME
     sdRunnerOk verify as the pp block (the lunc-pack runner gate).
     agAmbList returns only the COUNT; agAmbSet {op:'add'|'del',
     code} hashes the supplied code server-side.
   PLACEHOLDER CODE: VEGAAMB1 is seeded through the gated agAmbSet
   right after deploy (helper: ~/workspace/auto-generate-page/ag.mjs).
   Tom replaces it with the real group code BEFORE sharing the page:
     node ag.mjs ambdel VEGAAMB1
     node ag.mjs ambadd <the real group code>
   The page keeps an accepted code on the ambassador's own phone
   (localStorage) and re-checks it against this gate on every visit,
   so rotating the code here locks old copies out on their next
   visit. */
async function agGetAmbHashes() {
  const out = await packPipeline([['GET', 'ag:ambcodes']]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((h) => /^[a-f0-9]{64}$/.test(h)) : [];
  } catch (e) { return []; }
}

export async function agHandler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  if (!((process.env.KICKBACK_UPSTASH_URL && process.env.KICKBACK_UPSTASH_TOKEN) ||
        (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN))) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
  res.setHeader('Cache-Control', 'no-store');
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad body' });
  const action = String(body.action || '');
  try {
    if (action === 'agCheck') {
      const code = String(body.code || '').trim().toUpperCase().slice(0, 64);
      if (!code) return res.status(400).json({ ok: false, error: 'code required' });
      const codeHash = crypto.createHash('sha256').update(code).digest('hex');
      const hashes = await agGetAmbHashes();
      if (!hashes.includes(codeHash)) return res.status(403).json({ ok: false, amb: true });
      return res.status(200).json({ ok: true });
    }
    if (action === 'agAmbList') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const hashes = await agGetAmbHashes();
      /* Count only — the code hashes themselves are never returned. */
      return res.status(200).json({ ok: true, ambCount: hashes.length });
    }
    if (action === 'agAmbSet') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const op = String(body.op || '');
      if (op !== 'add' && op !== 'del') return res.status(400).json({ ok: false, error: 'bad op' });
      const code = String(body.code || '').trim().toUpperCase().slice(0, 64);
      if (!code) return res.status(400).json({ ok: false, error: 'code required' });
      const codeHash = crypto.createHash('sha256').update(code).digest('hex');
      let hashes = await agGetAmbHashes();
      if (op === 'add') {
        if (!hashes.includes(codeHash)) hashes.push(codeHash);
      } else {
        hashes = hashes.filter((h) => h !== codeHash);
      }
      await packPipeline([['SET', 'ag:ambcodes', JSON.stringify(hashes)]]);
      return res.status(200).json({ ok: true, ambCount: hashes.length });
    }
    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('ag action failed', action, e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* auto-generate:end */

/* do-generate:start — DO GENERATE (client/public/do-generate/).
   Tom's order Nov 27, 2026: the same ambassador generator as Auto
   Generate, made for DO ("Make this for DO — same thing"). An
   instant, code-gated tweet + image generator for the DO community
   ambassador group: enter the group code, tap a button (Video /
   Image / Today's Post), get a ready-to-post DO tweet plus media,
   all generated client-side from templates shipped in the page.
   The ONLY server job is the code gate plus code management —
   exactly the ag pattern, folded into this router for the same
   12-function-cap reason. Codes live in the KICKBACK store as
   dg:ambcodes — a JSON array of sha256 hashes; plaintext codes are
   never stored, logged or returned.
   Actions:
   - dgCheck {code} — PUBLIC: 200 {ok:true} when sha256(code) is in
     dg:ambcodes, else 403 {amb:true}. An empty list means NO code
     is valid — the generator stays closed until a code is added.
   - dgAmbList / dgAmbSet {secret, …} — gated by the SAME
     sdRunnerOk verify as the ag / pp blocks (the lunc-pack runner
     gate). dgAmbList returns only the COUNT; dgAmbSet
     {op:'add'|'del', code} hashes the supplied code server-side.
   CASE: codes are normalized (trim + UPPERCASE) before hashing in
   BOTH the check and the set/list handlers — case-insensitive from
   the start, the lesson from the Vega page (Pat's "Vega2026").
   PLACEHOLDER CODE: DOAMB1 is seeded through the gated dgAmbSet
   right after deploy (helper: ~/workspace/do-generate-page/dg.mjs).
   Tom replaces it with the real group code BEFORE sharing the page:
     node dg.mjs ambdel DOAMB1
     node dg.mjs ambadd <the real group code>
   The page keeps an accepted code on the ambassador's own phone
   (localStorage) and re-checks it against this gate on every visit,
   so rotating the code here locks old copies out on their next
   visit. */
async function dgGetAmbHashes() {
  const out = await packPipeline([['GET', 'dg:ambcodes']]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((h) => /^[a-f0-9]{64}$/.test(h)) : [];
  } catch (e) { return []; }
}

export async function dgHandler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  if (!((process.env.KICKBACK_UPSTASH_URL && process.env.KICKBACK_UPSTASH_TOKEN) ||
        (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN))) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
  res.setHeader('Cache-Control', 'no-store');
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad body' });
  const action = String(body.action || '');
  try {
    if (action === 'dgCheck') {
      const code = String(body.code || '').trim().toUpperCase().slice(0, 64);
      if (!code) return res.status(400).json({ ok: false, error: 'code required' });
      const codeHash = crypto.createHash('sha256').update(code).digest('hex');
      const hashes = await dgGetAmbHashes();
      if (!hashes.includes(codeHash)) return res.status(403).json({ ok: false, amb: true });
      return res.status(200).json({ ok: true });
    }
    if (action === 'dgAmbList') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const hashes = await dgGetAmbHashes();
      /* Count only — the code hashes themselves are never returned. */
      return res.status(200).json({ ok: true, ambCount: hashes.length });
    }
    if (action === 'dgAmbSet') {
      if (!(await sdRunnerOk(body.secret))) return res.status(403).json({ ok: false, error: 'not authorized' });
      const op = String(body.op || '');
      if (op !== 'add' && op !== 'del') return res.status(400).json({ ok: false, error: 'bad op' });
      const code = String(body.code || '').trim().toUpperCase().slice(0, 64);
      if (!code) return res.status(400).json({ ok: false, error: 'code required' });
      const codeHash = crypto.createHash('sha256').update(code).digest('hex');
      let hashes = await dgGetAmbHashes();
      if (op === 'add') {
        if (!hashes.includes(codeHash)) hashes.push(codeHash);
      } else {
        hashes = hashes.filter((h) => h !== codeHash);
      }
      await packPipeline([['SET', 'dg:ambcodes', JSON.stringify(hashes)]]);
      return res.status(200).json({ ok: true, ambCount: hashes.length });
    }
    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('dg action failed', action, e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* do-generate:end */

/* safe-foods:start — SAFE FOODS own product library
   (client/public/safe-check/). Tom's order Nov 28, 2026: build OUR
   OWN product library so repeat scans answer from our copy first,
   instead of depending on a live Open Food Facts lookup every time.
   Folded into this router for the same 12-function-cap reason as
   every block above. Records live in the Upstash store behind
   upstashPipeline (Tom's "Lunc dev" DB via UPSTASH_REDIS_REST_*,
   NEONRUSH fallback), namespaced sf:prod2:<kind>:<barcode> where
   kind is food | beauty | product. Each record is
   {name, ingredients, src, ts} — label facts only (barcode, name,
   ingredient list), the same public facts Open Food Facts publishes
   under its open licence; verdicts are always computed on the page
   by Safe Foods' own engine, never stored.
   Actions:
   - sfGet {kind, code} — PUBLIC read for food/product records
     (rate-limited per IP; 'beauty' records require a paid
     Premium session — audit fix M1, Dec 5, 2026): 200
     {ok:true, hit:true, product} or {ok:true, hit:false}.
   - sfPut {kind, code, name, ingredients, src, adminKey} — stores
     the record; NO LONGER PUBLIC (audit fix M4): the server
     writes the cache itself after its own OFF/OBF fetch, and an
     external sfPut must present the SF_PUT_KEY admin token.
     with a 180-day TTL so the cache stays fresh and bounded.
     Ingredients are required: a record without an ingredient list
     can never produce a verdict, so it is never stored.
     Food records may also carry allergens (the merged big-9 list the
     page computed from the label + OFF's structured tags) and
     allergensChecked (whether OFF actually supplied allergen data);
     both are label facts, stored verbatim so a cache hit renders
     exactly like the live lookup. Older records without them stay
     valid — the page treats them as text-only.
   The seed (top scanned products per region, from the Open Food
   Facts / Open Beauty Facts exports) is loaded by the offline
   script ~/workspace/safe-foods-data/seed-library.mjs through this
   same sfPut action.
   ACCOUNTS + TIERS (chunk 2, Nov 30, 2026): email accounts under
   sf:user:<email> (password stored ONLY as a scrypt hash), device
   sessions under sf:sess:<sha256(token)>, family profiles mirrored
   per account under sf:prof:<email>. A new account gets a 7-day
   free Premium trial. Two paid tiers (Tom's FINAL pricing, Nov 30,
   20:40 ET; Premium's feature changed by owner decision Dec 4,
   2026): Standard $6 per 6 months or $10 per year (unlimited
   scanning) and
   Premium $20/yr (everything in Standard + COSMETICS scanning —
   the offline pack was dropped as Premium's feature on Dec 4,
   2026; sfLibrary below stays dormant, no longer offered on the
   page). Plus a Receipt
   scanner ADD-ON at +$5/yr, buyable on either paid tier once the
   receipt feature ships — modeled here (SF_ADDONS, account.addons)
   but NOT buyable yet: checkout rejects it until the receipt
   release, and free users will get one free demo receipt scan
   then. Upgrades: Free -> Standard, Free -> Premium,
   Standard -> Premium (plan switch). PAYMENTS ARE LIVE (Dec 4,
   2026): the page sends buyers to Stripe Payment Links and the
   plan is granted by sfStripeVerify, which re-reads the Checkout
   Session from Stripe's API before stamping subSource 'stripe'.
   The old stub (sfCheckout / sfActivateTest, subSource
   'test-stub') survives ONLY behind SF_TEST_MODE=1 and is refused
   in production. Premium gates: name search across the library
   (sfSearch) and cosmetics scanning (scan gate). Barcode
   scanning, verdicts and ALL allergen / family safety warnings are
   NEVER paywalled.
   RECEIPT SCAN (Nov 30, 2026): the page OCRs a grocery receipt ON
   THE PHONE (tesseract.js — the photo never leaves the device) and
   matches item names via sfMatchNames (public, same public cache as
   sfGet; token-overlap scoring) before falling back to Open Food
   Facts name search from the browser. sfReceiptDemo tracks the one
   free demo scan per account (signed-out users are tracked on the
   device). The +$5/yr receipt add-on stays NOT buyable
   (SF_ADDONS.receipt.available false) until Tom phone-tests the
   feature and orders the release. */
const SF_KINDS = { food: 1, beauty: 1, product: 1 };
/* M4 round 2: the trusted cache lives under a VERSIONED
   namespace (sf:prod2:) and every record in it carries a
   server-stamped provenance marker (rec.prov: 'srv' for the
   server's own OFF/OBF fetch path, 'admin' for the SF_PUT_KEY
   import path). Round 1 blocked public WRITES but every read
   path still trusted the pre-fix sf:prod:* keyspace, so
   historical records — including any poisoned before the write
   gate existed — stayed readable forever. Those keys are now
   never read again; a legacy record is indistinguishable from
   a cache miss and the product is simply re-fetched from
   OFF/OBF and re-stored under the trusted namespace. */
function sfProdKey(kind, code) { return 'sf:prod2:' + kind + ':' + code; }
/* Parse a stored cache record and return it ONLY when it is a
   trusted record: an object with a nonempty ingredient list and
   a server-stamped provenance marker. Anything else (legacy
   unmarked records included, wherever they are found) is a
   miss. */
function sfTrustedRecord(raw) {
  if (!raw) return null;
  try {
    const rec = JSON.parse(raw);
    if (rec && typeof rec === 'object'
        && (rec.prov === 'srv' || rec.prov === 'admin')
        && String(rec.ingredients || '').trim()) return rec;
  } catch (e) { /* corrupt record: a miss */ }
  return null;
}

/* ---- Atomic store scripts (round 3, Marcus re-check) ----
   Round 2 built its concurrency fixes from separate commands
   (INCR then a best-effort EXPIRE whose failure was swallowed;
   GET-then-DEL lease releases; grant/marker/record as three
   writes). Marcus's re-check named the fault lines exactly:
   a counter whose EXPIRE fails strands forever, a GET/DEL
   release can delete a successor's lease, and a lost response
   between the gift marker and the record can strand or
   double-grant. The transitions below therefore run as single
   Lua scripts through the store's EVAL support — one round
   trip, all-or-nothing, and any per-command error is THROWN
   to the caller, never swallowed. Each script carries a
   --SF:<tag> marker so test fakes can implement the identical
   semantics natively. */
/* M12 round 5 (Marcus spec): read/compute/single-write. The
   round-3 script ran INCR first and repaired the TTL second —
   a runtime error between the two left a PARTIAL write behind
   (the counter moved, its window did not), and Lua does not
   roll back. This script computes everything from reads first
   (GET + PTTL), validates it (existing count must be an
   integer, computed PX must be positive), and only then
   mutates — with ONE `SET ... PX` that persists the new count
   and its expiry together, as the script's sole mutation:
   - missing key: starts at 1 with a fresh window (ARGV[1] s);
   - existing key with time left: increments, preserving the
     REMAINING window (PTTL), never extending it;
   - existing TTL-less key (a legacy stranded counter):
     repaired with a fresh window.
   On invalid data the script errors BEFORE any mutation, so
   the counter is left exactly as found. */
const SF_LUA_INCR_WINDOW = [
  '--SF:incr-window',
  "local cur = redis.call('GET', KEYS[1])",
  "local pttl = redis.call('PTTL', KEYS[1])",
  'local winms = tonumber(ARGV[1]) * 1000',
  'local n',
  'local px',
  'if cur == false then',
  '  n = 1',
  '  px = winms',
  'else',
  '  n = tonumber(cur)',
  "  if n == nil or n % 1 ~= 0 then return redis.error_reply('sf counter is not an integer') end",
  '  n = n + 1',
  '  if pttl > 0 then px = pttl',
  "  elseif pttl == -1 then px = winms",
  "  else return redis.error_reply('sf counter state inconsistent') end",
  'end',
  "if px == nil or px <= 0 then return redis.error_reply('sf counter window invalid') end",
  "redis.call('SET', KEYS[1], tostring(n), 'PX', px)",
  'return n',
].join('\n');
const SF_LUA_CAS_DEL = [
  '--SF:cas-del',
  "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end",
  'return 0',
].join('\n');
const SF_LUA_LOCK_RENEW = [
  '--SF:lock-renew',
  "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('EXPIRE', KEYS[1], ARGV[2]) end",
  'return 0',
].join('\n');
/* Gift redemption as ONE atomic transition (M8/L6 round 4).
   Round 3's consume script set marker + record atomically but
   the ACCOUNT GRANT was still saved by a separate write
   beforehand, with only a best-effort rollback — Marcus's
   re-check named the surviving split: a crash between the two
   left either an orphan grant on an unused code or a used code
   whose account never got the plan, and the marker carried no
   timestamp to anchor recovery. Round 4 therefore writes the
   INTENT first (sf:giftclaim:<code> = {email, fence, at}) and
   commits EVERYTHING in this one script:
   KEYS = [claimKey, usedKey, codeKey, userKey, listKey],
   ARGV = [fence, email, markerJson, recordJson, userJson,
   listJson]. The marker value is JSON {email, at} so recovery
   anchors to the ORIGINAL consumption time, never to the
   recovery time. Outcomes:
   - 'ok': marker, record, account grant and audit list all
     written, claim released — one atomic step;
   - 'already': the marker already names THIS account and the
     caller's claim fence checks out — the same writes are
     replayed idempotently (a lost response or a legacy split
     completes instead of failing);
   - 'taken': the marker names someone else;
   - 'lost': the caller's claim is gone or fenced by a
     successor — nothing was written.
   M11 round 5 (Marcus spec): when the grant DETACHES a Stripe
   binding (sfApplyGiftGrantTo moves it to stripePrev), the
   caller passes the detached subscription's index key as
   KEYS[6] and the account email as ARGV[7]; the script then
   removes that index mapping in the SAME atomic transition —
   and only if the mapping still names this account
   (compare-delete semantics inside the script), so detachment
   and index deletion can never split, and a mapping since
   reassigned to another account survives. */
const SF_LUA_GIFT_COMMIT = [
  '--SF:gift-commit',
  /* L6 round 7 (Marcus spec): the claim/fence is validated
     FIRST — before the marker, record or audit are treated as
     authority — and all three are INSPECTED before any
     mutation. A disagreement among them (a finalized record
     or an audit entry naming a different redeemer or a
     different timestamp than the commit intends) returns
     'conflict' with ZERO writes: round 6 read the marker
     first and overwrote the audit entry unconditionally, so
     a conflicting audit was silently papered over. The audit
     write is SET-NX in effect: an existing audit is written
     only when absent; an exact match is an idempotent no-op
     and a mismatch is the conflict above, never an overwrite. */
  /* L6 round 8 (Marcus spec): the round-7 inspection had
     three holes. (1) The MARKER's timestamp was never
     validated — only its email — so a marker naming this
     account at a DIFFERENT consumption time passed as
     agreement. (2) The finalized RECORD was validated only
     when a marker existed; with the marker absent the write
     phase overwrote a finalized record unchecked, and a
     malformed record was never classified at all. (3) The
     AUDIT match compared usedBy/usedAt but not the audit's
     own code field. Round 8 validates every present value
     independently, before any write: the marker (email AND
     timestamp when the JSON marker carries one; a
     '{'-prefixed marker that does not parse into an email is
     malformed state, not another redeemer), the record
     (present-but-unparseable or non-table is a conflict; a
     finalized record must agree on redeemer AND original
     timestamp, marker or no marker), and the audit (code,
     usedBy and usedAt must ALL match the intended entry). */
  "local claim = redis.call('GET', KEYS[1])",
  "if not claim then return 'lost' end",
  "local okc, cdec = pcall(cjson.decode, claim)",
  "if not okc or not cdec or cdec.fence ~= ARGV[1] then return 'lost' end",
  "local wantRec = nil",
  "local okw, decw = pcall(cjson.decode, ARGV[4])",
  "if okw and type(decw) == 'table' then wantRec = decw end",
  "local wantAudit = nil",
  "local okwa, decwa = pcall(cjson.decode, ARGV[6])",
  "if okwa and type(decwa) == 'table' then wantAudit = decwa end",
  "local auditRaw = redis.call('GET', KEYS[5])",
  "local auditState = 'absent'",
  'if auditRaw then',
  "  local oka, deca = pcall(cjson.decode, auditRaw)",
  "  if oka and type(deca) == 'table' and wantRec and wantAudit and deca.code == wantAudit.code and deca.usedBy == ARGV[2] and deca.usedAt == wantRec.usedAt then auditState = 'match' else auditState = 'conflict' end",
  'end',
  /* The finalized record is validated INDEPENDENTLY of the
     marker (round 8): a present record that does not parse,
     or parses to a non-table, is malformed state; a
     finalized record (usedBy set) must agree with the
     intended commit on redeemer and original timestamp. An
     unfinalized record (a minted, unredeemed code) is the
     ordinary pre-redemption state and validates clean. */
  "local recState = 'absent'",
  "local recRaw = redis.call('GET', KEYS[3])",
  'if recRaw then',
  "  local okr, decr = pcall(cjson.decode, recRaw)",
  "  if not okr or type(decr) ~= 'table' then return 'conflict' end",
  /* "Finalized" is a STRING usedBy: minted records carry
     usedBy as JSON null, which cjson decodes to the TRUTHY
     cjson.null sentinel — a truthiness test would classify
     every unredeemed code as finalized and conflict every
     fresh redemption. */
  "  if type(decr.usedBy) == 'string' and decr.usedBy ~= '' then",
  "    if decr.usedBy ~= ARGV[2] then return 'conflict' end",
  "    if wantRec and decr.usedAt ~= wantRec.usedAt then return 'conflict' end",
  "    recState = 'final'",
  "  else recState = 'open' end",
  'end',
  /* L6 round 9 (Marcus spec): the CURRENT ACCOUNT is
     validated before the first write. When the account JSON
     is present it must decode to a table; a giftGrant field
     that is present but not a table is malformed state; and
     when the stored grant names THIS code — the only grant
     this commit could be read as trusting — it must be fully
     consistent with the gift record and the intended commit:
     account id present, plan 'premium', grant.at a positive
     number equal to the intended consumption time and not
     earlier than the record's creation, grant.expires a
     number the account's planExpires actually carries. Any
     violation is a 'conflict' with ZERO writes: a mismatched
     grant never falls through to the write phase's account
     overwrite, and never backs an 'already' answer. A grant
     naming a DIFFERENT code is prior state the prepared
     account replaces wholesale — nothing here trusts it. */
  "local acctGrantOk = false",
  "local acctRaw9 = redis.call('GET', KEYS[4])",
  'if acctRaw9 then',
  "  local ok9, dec9 = pcall(cjson.decode, acctRaw9)",
  "  if not ok9 or type(dec9) ~= 'table' then return 'conflict' end",
  "  if dec9.giftGrant ~= nil then",
  "    if type(dec9.giftGrant) ~= 'table' then return 'conflict' end",
  "    if wantAudit and dec9.giftGrant.code == wantAudit.code then",
  "      if type(dec9.id) ~= 'string' or dec9.id == '' then return 'conflict' end",
  "      if dec9.plan ~= 'premium' then return 'conflict' end",
  "      if type(dec9.giftGrant.at) ~= 'number' or dec9.giftGrant.at <= 0 then return 'conflict' end",
  "      if wantRec and dec9.giftGrant.at ~= wantRec.usedAt then return 'conflict' end",
  "      if wantRec and type(wantRec.created) == 'number' and dec9.giftGrant.at < wantRec.created then return 'conflict' end",
  "      if type(dec9.giftGrant.expires) ~= 'number' then return 'conflict' end",
  "      if type(dec9.planExpires) ~= 'number' or dec9.planExpires < dec9.giftGrant.expires then return 'conflict' end",
  '      acctGrantOk = true',
  '    end',
  '  end',
  'end',
  "local used = redis.call('GET', KEYS[2])",
  'local mine = false',
  'if used then',
  "  local em = used",
  "  local mAt = nil",
  "  if string.sub(used, 1, 1) == '{' then",
  "    local okd, dec = pcall(cjson.decode, used)",
  "    if not okd or not dec or not dec.email then return 'conflict' end",
  "    em = dec.email",
  "    mAt = dec.at",
  "  end",
  "  if em ~= ARGV[2] then return 'taken' end",
  '  mine = true',
  /* The marker's own timestamp is part of the agreement
     (round 8): a JSON marker carrying a consumption time
     that differs from the intended record's is a conflict,
     even when the email matches. Bare-email legacy markers
     carry no timestamp and have nothing to disagree with. */
  "  if mAt ~= nil and wantRec and mAt ~= wantRec.usedAt then return 'conflict' end",
  "  if recState == 'final' then",
  "    if auditState == 'conflict' then return 'conflict' end",
  /* Marker and record agree — idempotent ONLY when the
     account itself carries the grant (a partial earlier
     commit may have written marker+record but never the
     account; that retry must fall through to the write
     phase and converge, not declare 'already' over an
     ungranted account). */
  /* L6 round 9: 'already' requires the round-9 account
     validation above (acctGrantOk) — the round-8 code/at
     match alone no longer suffices. */
  "    if acctGrantOk then redis.call('DEL', KEYS[1]) return 'already' end",
  '  end',
  'end',
  "if auditState == 'conflict' then return 'conflict' end",
  "redis.call('SET', KEYS[2], ARGV[3])",
  "redis.call('SET', KEYS[3], ARGV[4])",
  "redis.call('SET', KEYS[4], ARGV[5])",
  "if auditState == 'absent' then redis.call('SET', KEYS[5], ARGV[6]) end",
  "redis.call('DEL', KEYS[1])",
  "if KEYS[6] and ARGV[7] and redis.call('GET', KEYS[6]) == ARGV[7] then redis.call('DEL', KEYS[6]) end",
  "if mine then return 'already' end",
  "return 'ok'",
].join('\n');
/* Referral attribution commit (M10 round 4): the visitor
   marker claim, the referrals-record write, the milestone
   grant's account write and its audit-list write land as ONE
   fenced transition under the referral lock — round 3 claimed
   the marker with a separate SET NX before the record save,
   so a lock loss between the two stranded a claimed marker
   with no record (the signup was deduped forever and never
   counted). KEYS = [lockKey, visitorKey, referralKey,
   ownerUserKey, grantsKey], ARGV = [lockToken, claimEmail
   ('' = do not claim), recordJson, ownerJson ('' = skip),
   grantsJson ('' = skip)]. Outcomes: 'ok', 'dup' (the marker
   was already claimed — the winning flow recorded it), or
   'fenced' (the lock is no longer ours; nothing written). */
const SF_LUA_REF_COMMIT = [
  '--SF:ref-commit',
  "if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 'fenced' end",
  "if ARGV[2] ~= '' then",
  "  if redis.call('SET', KEYS[2], ARGV[2], 'NX') == false then return 'dup' end",
  'end',
  "redis.call('SET', KEYS[3], ARGV[3])",
  "if ARGV[4] ~= '' then redis.call('SET', KEYS[4], ARGV[4]) end",
  "if ARGV[5] ~= '' then redis.call('SET', KEYS[5], ARGV[5]) end",
  "if ARGV[6] ~= '' then redis.call('SET', KEYS[6], ARGV[6]) end",
  "redis.call('DEL', KEYS[1])",
  "return 'ok'",
].join('\n');
/* Round 5E (M10, Marcus spec): the KEYS/ARGV contract above was
   extended — KEYS = [lockKey, visitorKey, referralKey,
   ownerUserKey, referredUserKey, grantEntryKey], ARGV =
   [lockToken, claimEmail ('' = do not claim), recordJson,
   ownerJson ('' = skip), referredJson ('' = skip), grantEntryJson
   ('' = skip)]. The referred account's referredBy/refCounted
   write and the milestone audit entry now land in the SAME
   fenced transition as the visitor marker and the referrals
   record — there are no later standalone account saves for
   these fields. The audit entry is an idempotent PER-GRANT key
   (sf:ref:grant:<owner>:<at>, SET inside this script), never a
   whole-array read/modify/write of sf:ref:grants; readers
   (sfReadRefGrants) merge per-grant keys with legacy JSON-list
   entries. */
/* Round 5E (M10, Marcus spec): signup's referral OUTBOX
   transition. ONE Lua transition reads and validates
   sf:refcode:<code> (KEYS[3]), rejects self-referral, performs
   SET NX for the new account (KEYS[1]) and — only for a valid
   referral — writes the durable referral outbox intent
   (KEYS[2]: normalized email, code, visitor hash, signup
   timestamp). A signup with a valid referral can therefore
   never report success unless the account AND the retry intent
   are both durably committed; a script failure commits neither.
   KEYS = [userKey, pendingKey, refcodeKey],
   ARGV = [email, userJson, code ('' = none), outboxJson,
   newAccountId (round 10: the ID-index self-referral check)].
   Returns 'ok' (account created, no valid referral),
   'ok-ref' (account + outbox committed) or 'exists'. */
const SF_LUA_SIGNUP_COMMIT = [
  '--SF:signup-commit',
  "local owner = ''",
  "if ARGV[3] ~= '' then owner = redis.call('GET', KEYS[3]) or '' end",
  "if redis.call('SET', KEYS[1], ARGV[2], 'NX') == false then return 'exists' end",
  /* M9 round 10: the index stores the owner's canonical
     account ID — self-referral is the owner value naming
     THIS account by ID (ARGV[5]) or, for a legacy email
     entry, by email (ARGV[1]). Resolution of the ID to the
     owner account happens in the pending processor, which
     fails closed on anything unresolvable. */
  "if owner ~= '' and owner ~= ARGV[1] and owner ~= ARGV[5] then",
  "  redis.call('SET', KEYS[2], ARGV[4])",
  "  return 'ok-ref'",
  'end',
  "return 'ok'",
].join('\n');
/* Round 5E (L4, Marcus spec): atomic email-verification
   consume. The script checks the stored token hash and expiry
   against the presented hash, and — only on a match — deletes
   the token record (single use: a replay finds nothing) and
   writes the prepared account JSON (emailVerified=true, trial
   started) in the SAME transition. KEYS = [verifyKey, userKey],
   ARGV = [tokenHash, nowMs, preparedUserJson]. Returns 1 on
   success, 0 otherwise; nothing is written on failure. */
const SF_LUA_VERIFY_CONSUME = [
  '--SF:verify-consume',
  "local raw = redis.call('GET', KEYS[1])",
  "if not raw then return 0 end",
  "local rec = cjson.decode(raw)",
  "if not rec or rec.h ~= ARGV[1] then return 0 end",
  "if tonumber(rec.exp or 0) <= tonumber(ARGV[2]) then return 0 end",
  "redis.call('DEL', KEYS[1])",
  "redis.call('SET', KEYS[2], ARGV[3])",
  'return 1',
].join('\n');
/* M9 round 10 (Marcus spec): ATOMIC account-link commit.
   KEYS = [linkKey, userKeyA, userKeyB],
   ARGV = [tokenHash, nowMs, emailA, emailB, expectHmA,
   expectHmB, sharedPrincipal, preparedJsonA, preparedJsonB].
   The proof record must exist, match the hash, be unexpired
   and name exactly these two accounts; both stored accounts
   must still be email-verified and still carry the expected
   linked principals ('' = not linked yet) the caller derived
   its decision from. Only then are BOTH accounts written
   with the shared principal and the proof consumed — one
   transition, so the pair can never end up half-linked.
   Returns 'ok' | 'invalid' (proof missing/mismatched/
   expired) | 'unverified' | 'conflict' (an hm_ principal
   moved since the caller read it). Nothing is written on
   any non-'ok' outcome except that an 'invalid' proof is
   left exactly as found. */
const SF_LUA_LINK_COMMIT = [
  '--SF:link-commit',
  "local raw = redis.call('GET', KEYS[1])",
  "if not raw then return 'invalid' end",
  "local okL, rec = pcall(cjson.decode, raw)",
  "if not okL or type(rec) ~= 'table' or rec.h ~= ARGV[1] then return 'invalid' end",
  "if tonumber(rec.exp or 0) <= tonumber(ARGV[2]) then return 'invalid' end",
  "if rec.a ~= ARGV[3] or rec.b ~= ARGV[4] then return 'invalid' end",
  "local rawA = redis.call('GET', KEYS[2])",
  "local rawB = redis.call('GET', KEYS[3])",
  "if not rawA or not rawB then return 'unverified' end",
  "local okA, a = pcall(cjson.decode, rawA)",
  "local okB, b = pcall(cjson.decode, rawB)",
  "if not okA or type(a) ~= 'table' or not okB or type(b) ~= 'table' then return 'unverified' end",
  "if a.email ~= ARGV[3] or b.email ~= ARGV[4] then return 'unverified' end",
  "if a.emailVerified ~= true or b.emailVerified ~= true then return 'unverified' end",
  "local function hmOf(u) local p = u.verifiedPrincipal; if type(p) == 'string' and string.sub(p, 1, 3) == 'hm_' then return p end return '' end",
  "if hmOf(a) ~= ARGV[5] or hmOf(b) ~= ARGV[6] then return 'conflict' end",
  "redis.call('SET', KEYS[2], ARGV[8])",
  "redis.call('SET', KEYS[3], ARGV[9])",
  "redis.call('DEL', KEYS[1])",
  "return 'ok'",
].join('\n');
/* M6 round 6 (Marcus spec): ATOMIC claim + binding transition
   for Stripe checkout sessions. KEYS = [claimKey, bindKey],
   ARGV = [email, claimJson]. Both keys are read in the one
   transition: if either existing value belongs to ANOTHER
   account the script refuses WITHOUT any write ('foreign-claim'
   / 'foreign-binding') — round 5 wrote the claim with SET NX,
   then bound with a second SET NX, then cleaned the claim up
   best-effort when the binding named someone else, so a
   foreign binding racing in between the separate writes could
   leave a surviving claimant claim behind the wrong binding.
   Otherwise the claim and the binding are created TOGETHER
   ('created'), or, when our own claim/binding already stand,
   the missing half is established and the outcome reported as
   same-account idempotent recovery ('exists' /
   'recovered-binding'). */
const SF_LUA_STRIPE_CLAIM = [
  '--SF:stripe-claim',
  "local claim = redis.call('GET', KEYS[1])",
  "local bound = redis.call('GET', KEYS[2])",
  'local rec = nil',
  'if claim then',
  "  local ok, dec = pcall(cjson.decode, claim)",
  "  if not ok or type(dec) ~= 'table' or dec.email ~= ARGV[1] then return 'foreign-claim' end",
  '  rec = dec',
  'end',
  "if bound and bound ~= ARGV[1] then return 'foreign-binding' end",
  /* L2 round 7 (Marcus spec): a same-account UNAPPLIED claim
     that cannot complete as stored — it lacks a boolean
     livemode, or it is marked 'mode-rejected' — is REPLACED
     by the fresh claim (ARGV[2]) in the same atomic
     transition. ARGV[2] is built only after this request's
     session, subscription and mode evidence all validated,
     so replacement never weakens validation; it gives a
     legacy or mode-blocked claim the guarded re-verification
     exit round 6 said it needed. Foreign claims, foreign
     bindings and applied claims are never replaced. */
  /* L2 round 8 (Marcus spec): "unapplied" is an EXPLICIT
     sentinel predicate, not Lua truthiness. Round 7 wrote
     `not rec.appliedAt` — but the claim schema's own
     unapplied sentinel is the NUMBER 0 (the verifier writes
     appliedAt: 0 at claim creation), and 0 is TRUTHY in Lua,
     so an ordinary round-7 claim never entered the
     replacement branch at all (the JavaScript fake's
     `!value` masked the divergence). Unapplied now means
     exactly: field absent (nil), false, or the numeric
     sentinel 0. Any other value — a real application
     timestamp, or any non-sentinel shape — is applied state
     and stays immutable here. */
  "local unapplied = false",
  "if rec and (rec.appliedAt == nil or rec.appliedAt == false or rec.appliedAt == 0) then unapplied = true end",
  "if rec and unapplied and (type(rec.livemode) ~= 'boolean' or rec.blocked == 'mode-rejected') then",
  "  redis.call('SET', KEYS[1], ARGV[2])",
  "  if not bound then redis.call('SET', KEYS[2], ARGV[1]) end",
  "  return 'replaced-mode-claim'",
  'end',
  "if claim and bound then return 'exists' end",
  'if not claim then redis.call(\'SET\', KEYS[1], ARGV[2]) end',
  'if not bound then redis.call(\'SET\', KEYS[2], ARGV[1]) end',
  "if claim then return 'recovered-binding' end",
  "return 'created'",
].join('\n');
/* M6 round 6: the binding invariant enforced atomically at
   claim-completion time (sfCompleteStripeClaim, both the
   verifier retry and the cron sweep): KEYS = [bindKey],
   ARGV = [email]. Returns 'ok' when the binding names this
   account (establishing it when absent) and 'foreign' —
   writing nothing — when it names another account. */
const SF_LUA_STRIPE_BINDING = [
  '--SF:stripe-binding',
  "local bound = redis.call('GET', KEYS[1])",
  "if bound and bound ~= ARGV[1] then return 'foreign' end",
  'if not bound then redis.call(\'SET\', KEYS[1], ARGV[1]) end',
  "return 'ok'",
].join('\n');
/* M11 round 7 (Marcus spec): compare-and-set commit for
   Stripe LIFECYCLE account updates. KEYS = [userKey],
   ARGV = [expectedRaw, subscriptionId, updatedJson]. In ONE
   transition the script re-reads the current record and
   refuses WITHOUT writes when it is absent ('absent'),
   changed from the version the caller observed ('changed'),
   malformed, or its CURRENT stripe.subscription does not
   exactly equal the event's subscription id ('unbound');
   otherwise it SETs the updated JSON and returns 'saved'.
   Round 6 applied lifecycle state to an in-memory snapshot
   loaded before the Stripe fetch and saved it back
   unconditionally — a gift commit landing in between
   (detaching the binding, installing gift Premium) was
   overwritten by the stale snapshot, resurrecting the
   detached binding over the gift grant. */
const SF_LUA_LIFECYCLE_CAS = [
  '--SF:lifecycle-cas',
  "local cur = redis.call('GET', KEYS[1])",
  "if not cur then return 'absent' end",
  "if cur ~= ARGV[1] then return 'changed' end",
  "local ok, dec = pcall(cjson.decode, cur)",
  "if not ok or type(dec) ~= 'table' or type(dec.stripe) ~= 'table' or dec.stripe.subscription ~= ARGV[2] then return 'unbound' end",
  "redis.call('SET', KEYS[1], ARGV[3])",
  "return 'saved'",
].join('\n');
/* Round 5E (L5, Marcus spec): one-time legacy-session rotation
   for sfSessionMigrate. The old hashed session key is revoked
   and the new random session id is written with the PRESERVED
   remaining TTL in one transition, together with the new CSRF
   state (and the old CSRF state's removal) — a replay finds the
   old key gone and changes nothing. KEYS = [oldSessKey,
   newSessKey, oldCsrfKey, newCsrfKey], ARGV = [email, ttlSec,
   newCsrf]. Returns 1 when rotated, 0 when the old key no
   longer names this account. */
const SF_LUA_SESSION_ROTATE = [
  /* L5 round 6 (Marcus spec): ARGV[2] is the legacy session's
     VALIDATED remaining lifetime in MILLISECONDS and both keys
     are written with PX — the round-5 script took whole seconds
     with EX, and Math.ceil in the caller rounded the remaining
     life UP, extending every migrated session. */
  '--SF:session-rotate',
  /* L5 round 7 (Marcus spec): the millisecond argument is
     validated INSIDE the script before the first write — a
     positive integer only; anything else returns -1 and
     writes nothing, so a malformed lifetime can never mint a
     replacement credential even if a caller regresses. The
     SAME validated value feeds both PX writes. */
  /* L5 round 8 (Marcus spec): the argument is additionally
     BOUNDED to the safe-integer range. Round 7 checked
     positive/integer but fed the value to PX as an unbounded
     Lua number (a double): beyond 2^53-1 the value cannot be
     represented exactly, so the stored expiry could differ
     from the validated lifetime. Now ARGV[2] must be a
     nonempty decimal integer representation (no sign, no
     fraction, no junk), convert ONCE, and satisfy
     0 < ms <= 9007199254740991 (2^53-1) — anything else
     returns -1 before either write, and the one validated
     value feeds both PX writes unchanged. */
  "local msRaw = ARGV[2]",
  "if type(msRaw) ~= 'string' or not string.match(msRaw, '^%d+$') then return -1 end",
  "local ms = tonumber(msRaw)",
  "if not ms or ms <= 0 or ms ~= math.floor(ms) or ms > 9007199254740991 then return -1 end",
  "if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end",
  "redis.call('SET', KEYS[2], ARGV[1], 'PX', ms)",
  "redis.call('DEL', KEYS[1])",
  "redis.call('SET', KEYS[4], ARGV[3], 'PX', ms)",
  "redis.call('DEL', KEYS[3])",
  'return 1',
].join('\n');
/* Scan dedupe claim (M2 round 4; round 5 rework): the dedupe
   marker and the lifetime quota reservation land as ONE
   transition at RESERVATION time. Round 5 (Marcus spec):
   - the marker carries a STATE and the claim token that owns
     it: 'inprogress:<token>' | 'completed:<token>' |
     'failed:<token>' (the round-4 bare '1' reads as 'legacy');
   - a validated scanAttemptId (bound by the caller into
     KEYS[3], a hash of visitor hash + barcode + attempt id)
     records the attempt's outcome in the SAME transition:
     '<token>:reserved' | '<token>:completed' |
     '<token>:failed'. A retry of the SAME attempt whose
     reservation already landed (e.g. the claim executed but
     its response was lost) returns 'replay-reserved' with the
     ORIGINAL token and does NOT increment again; a retry of a
     completed attempt returns 'replay-completed'; an unrelated
     attempt can never adopt another attempt's record — its
     attempt key is a different key by construction.
   - a 'failed' marker does not block: the next claim wins a
     fresh reservation over it (leader failure/release).
   KEYS = [recentKey, lifeKey, attemptKey],
   ARGV = [markerTtlSec, claimToken, attemptTtlSec].
   Returns {'reserved', n, token} | {'dup', n, state} |
   {'replay-reserved', n, token} | {'replay-completed', n, token}. */
const SF_LUA_SCAN_CLAIM = [
  '--SF:scan-claim',
  "local life = tonumber(redis.call('GET', KEYS[2]) or '0') or 0",
  "local marker = redis.call('GET', KEYS[1])",
  'local function mstate(m)',
  "  if not m then return '' end",
  "  if m == '1' then return 'legacy' end",
  "  return string.match(m, '^([a-z]+):') or 'legacy'",
  'end',
  'local function mtoken(m)',
  "  if not m then return '' end",
  "  return string.match(m, '^[a-z]+:(.+)$') or ''",
  'end',
  "local att = redis.call('GET', KEYS[3])",
  "local attToken = ''",
  "local attState = ''",
  "if att then attToken, attState = string.match(att, '^([^:]+):([a-z]+)$') attToken = attToken or '' attState = attState or '' end",
  "if attState == 'completed' then return {'replay-completed', life, attToken} end",
  "if attState == 'reserved' and marker and mtoken(marker) == attToken then",
  "  if mstate(marker) == 'completed' then",
  "    redis.call('SET', KEYS[3], attToken .. ':completed', 'EX', tonumber(ARGV[3]))",
  "    return {'replay-completed', life, attToken}",
  '  end',
  "  return {'replay-reserved', life, attToken}",
  'end',
  "if marker and mstate(marker) ~= 'failed' then return {'dup', life, mstate(marker)} end",
  "redis.call('SET', KEYS[1], 'inprogress:' .. ARGV[2], 'EX', tonumber(ARGV[1]))",
  "local n = redis.call('INCR', KEYS[2])",
  "redis.call('SET', KEYS[3], ARGV[2] .. ':reserved', 'EX', tonumber(ARGV[3]))",
  "return {'reserved', n, ARGV[2]}",
].join('\n');
/* Scan claim completion/cleanup (M2 round 5): ONE
   claim-token-conditional transition records the outcome.
   Only the reservation OWNER (the marker still carries its
   token) may complete or release:
   - 'completed': marker -> 'completed:<token>' (fresh marker
     TTL), attempt -> '<token>:completed'; the lifetime
     increment STANDS (that is the spent scan);
   - 'failed': marker -> 'failed:<token>' (short TTL, so a
     duplicate can win a fresh reservation over it), attempt
     -> '<token>:failed', and the reservation is released
     (DECR; the counter key is deleted at zero).
   A stale token changes nothing and returns 0.
   KEYS = [recentKey, lifeKey, attemptKey],
   ARGV = [claimToken, outcome, markerTtlSec, attemptTtlSec]. */
const SF_LUA_SCAN_FINISH = [
  '--SF:scan-finish',
  "local marker = redis.call('GET', KEYS[1])",
  'if not marker then return 0 end',
  "local tok = string.match(marker, '^[a-z]+:(.+)$')",
  "if tok ~= ARGV[1] then return 0 end",
  "if ARGV[2] == 'completed' then",
  "  redis.call('SET', KEYS[1], 'completed:' .. ARGV[1], 'EX', tonumber(ARGV[3]))",
  "  redis.call('SET', KEYS[3], ARGV[1] .. ':completed', 'EX', tonumber(ARGV[4]))",
  '  return 1',
  'end',
  "redis.call('SET', KEYS[1], 'failed:' .. ARGV[1], 'EX', 30)",
  "redis.call('SET', KEYS[3], ARGV[1] .. ':failed', 'EX', tonumber(ARGV[4]))",
  "local n = redis.call('DECR', KEYS[2])",
  "if n <= 0 then redis.call('DEL', KEYS[2]) end",
  'return 1',
].join('\n');
/* FOUNDING100 anchor (M3 round 5): persist the EARLIEST valid
   grant timestamp to BOTH the canonical grant stamp and the
   tombstone as one min transition — neither record can ever
   move later, however often or concurrently it runs. The
   tombstone write carries NO expiry (round 5 removes the
   10-year TTL): the minimal timestamp persists, and a plain
   SET also clears any TTL an older write left on it. The
   grant stamp keeps its 395-day TTL (short-lived state,
   restored from the tombstone as before).
   KEYS = [grantKey, tombKey], ARGV = [candidateMs].
   Returns the winning (earliest) timestamp. */
const SF_LUA_FOUNDING_ANCHOR = [
  '--SF:founding-anchor',
  'local best = tonumber(ARGV[1])',
  'for i = 1, 2 do',
  "  local v = tonumber(redis.call('GET', KEYS[i]) or '0')",
  '  if v and v > 0 and v < best then best = v end',
  'end',
  "redis.call('SET', KEYS[1], tostring(best), 'EX', tostring(395 * 24 * 3600))",
  "redis.call('SET', KEYS[2], tostring(best))",
  'return best',
].join('\n');
/* N1 round 5 (Marcus spec): aggregate pre-auth admission.
   Per-source gates cannot cap a DISTRIBUTED sign-in/signup
   flood (every source stays under its own ceiling while the
   aggregate still forces unbounded account lookups + scrypt
   verifications). Admission is therefore decided by shared
   token buckets BEFORE any account lookup, existence check or
   password hashing, keyed on FIXED endpoint-independent keys —
   never on an email or account, so no victim can be locked out
   by someone else's traffic:
   - sf:auth:bucket:signin — sign-in RESERVE: only sign-in
     consumes it, so signup floods can never spend it;
   - sf:auth:bucket:signup — only signup consumes it;
   - sf:auth:bucket:work — SHARED auth-work budget: both
     endpoints consume it, capping total pre-auth work.
   A sign-in atomically consumes one sign-in-reserved token AND
   one shared-work token; a signup consumes one signup token
   AND one shared-work token. Consumption is all-or-nothing in
   this one script: when either bucket is short, NOTHING is
   written (no negative counters, no partial spend) and the
   script returns the seconds until the short bucket(s) hold a
   token again (the caller's Retry-After).
   Bucket state is the string '<tokens>:<updatedMs>'; refill is
   computed from elapsed time on every call, capped at the
   bucket capacity. Capacities and refill rates come from
   validated server configuration (see sfAuthBucketConfig):
   SF_AUTH_SIGNIN_CAPACITY / SF_AUTH_SIGNIN_REFILL_PER_SEC,
   SF_AUTH_SIGNUP_CAPACITY / SF_AUTH_SIGNUP_REFILL_PER_SEC,
   SF_AUTH_WORK_CAPACITY / SF_AUTH_WORK_REFILL_PER_SEC.
   KEYS = [endpointBucketKey, sharedBucketKey],
   ARGV = [nowMs, capA, refillAperSec, capShared, refillSharedPerSec]. */
const SF_LUA_AUTH_ADMIT = [
  '--SF:auth-admit',
  'local now = tonumber(ARGV[1])',
  'local function load(key, cap, rate)',
  "  local raw = redis.call('GET', key)",
  '  if raw == false then return cap end',
  "  local t, ts = string.match(raw, '^([%d%.]+):(%d+)$')",
  '  t = tonumber(t); ts = tonumber(ts)',
  '  if t == nil or ts == nil then return cap end',
  '  local el = (now - ts) / 1000',
  '  if el < 0 then el = 0 end',
  '  local v = t + el * rate',
  '  if v > cap then v = cap end',
  '  return v',
  'end',
  'local function store(key, v)',
  "  redis.call('SET', key, tostring(v) .. ':' .. tostring(now))",
  'end',
  'local a = load(KEYS[1], tonumber(ARGV[2]), tonumber(ARGV[3]))',
  'local s = load(KEYS[2], tonumber(ARGV[4]), tonumber(ARGV[5]))',
  /* N1 round 9 (Marcus spec): ARGV[6] is the protected
     sign-in reserve — min(signin cap, work cap), computed by
     the caller and passed explicitly — and ARGV[7] is '1' for
     a sign-in admission, '0' for any other kind. POLICY
     (spec step 4): the only kinds sharing this aggregate
     bucket are sign-in and signup, and NO kind may consume
     the reserve. A non-sign-in admission (signup) is admitted
     only when its own bucket allows it AND spending one
     shared token leaves at least the reserve standing
     (s - 1 >= reserve): signup/work consumption stops at the
     floor, so it can never eat the capacity sign-in is
     guaranteed to find. A sign-in is admitted when its own
     bucket allows it AND the shared bucket holds at least
     the reserve (s >= reserve); it spends a shared token
     ONLY from the unprotected region above the floor
     (s - 1 >= reserve), so repeated sign-ins never push the
     shared bucket below the reserve either — at the floor a
     sign-in is charged to its own bucket alone. Admission
     stays account-independent: no key here names an account. */
  'local reserve = tonumber(ARGV[6])',
  "local isSignin = ARGV[7] == '1'",
  'if isSignin then',
  '  if a >= 1 and s >= reserve then',
  '    store(KEYS[1], a - 1)',
  '    if s - 1 >= reserve then store(KEYS[2], s - 1) else store(KEYS[2], s) end',
  "    return {1, 0}",
  '  end',
  'else',
  '  if a >= 1 and s - 1 >= reserve then',
  '    store(KEYS[1], a - 1)',
  '    store(KEYS[2], s - 1)',
  "    return {1, 0}",
  '  end',
  'end',
  'local wait = 0',
  "if a < 1 then local w = math.ceil((1 - a) / tonumber(ARGV[3])) if w > wait then wait = w end end",
  'if isSignin then',
  "  if s < reserve then local w = math.ceil((reserve - s) / tonumber(ARGV[5])) if w > wait then wait = w end end",
  'else',
  "  if s - 1 < reserve then local w = math.ceil((reserve + 1 - s) / tonumber(ARGV[5])) if w > wait then wait = w end end",
  'end',
  'if wait < 1 then wait = 1 end',
  'return {0, wait}',
].join('\n');
/* Run one Lua script against the SF store. The pipeline helper
   returns per-command results without flagging errors (a
   blindness Marcus noted in M12) — this wrapper checks the
   entry itself and throws on any error, so a failed script can
   never masquerade as a successful transition. */
async function sfEval(script, keys, args) {
  const cmd = ['EVAL', script, String(keys.length)].concat(keys || [], (args || []).map((a) => String(a)));
  const out = await upstashPipeline([cmd]);
  const item = out && out[0];
  if (!item || item.error) {
    throw new Error('store script failed: ' + ((item && item.error) || 'no result'));
  }
  return item.result;
}
/* Atomic fixed-window counter (M12 round 5): the count and
   its window expiry are persisted by ONE `SET ... PX` inside
   SF_LUA_INCR_WINDOW (see its comment) — there is no separate
   INCR or EXPIRE that could land alone, and a TTL-less legacy
   counter is repaired with a fresh window by the same write.
   Errors throw; a failed call changes nothing. */
async function sfIncrWindow(key, windowSec) {
  const n = parseInt(await sfEval(SF_LUA_INCR_WINDOW, [key], [windowSec]), 10);
  if (Number.isNaN(n)) throw new Error('store counter unreadable');
  return n;
}
/* N1 round 5: aggregate auth-admission configuration. Env vars
   (all optional; invalid or non-positive values fall back to
   the defaults — a mis-typed value must never silently disable
   or widen the gate):
   - SF_AUTH_SIGNIN_CAPACITY (default 600) / SF_AUTH_SIGNIN_REFILL_PER_SEC (default 2):
     the sign-in RESERVE bucket — spendable only by sfSignin.
   - SF_AUTH_SIGNUP_CAPACITY (default 300) / SF_AUTH_SIGNUP_REFILL_PER_SEC (default 1):
     the signup bucket — spendable only by sfSignup.
   - SF_AUTH_WORK_CAPACITY (default 900) / SF_AUTH_WORK_REFILL_PER_SEC (default 3):
     the SHARED auth-work bucket — spent by both endpoints.
   Capacities are whole tokens >= 1; refill rates are tokens
   per second > 0 (fractions allowed, e.g. 0.5 = one token per
   two seconds). The defaults sit far above any plausible human
   sign-in/signup volume for this app while still capping the
   aggregate pre-auth work a distributed flood can force.
   N1 round 9: inside the shared work bucket, the bottom
   signinReserve = min(signin capacity, work capacity) tokens
   are RESERVED for sign-in availability. Policy decision
   (spec step 4): the only kinds sharing the bucket are
   sign-in and signup, and NO kind may consume the reserve —
   signup admissions stop at the floor (they are refused while
   spending would breach it), and sign-in admissions spend
   shared tokens only from the region above the floor. Any
   future kind added to this bucket inherits the non-sign-in
   rule unless this policy is deliberately revisited. */
function sfAuthCfgNum(name, dflt, integer) {
  const v = Number(process.env[name]);
  if (!Number.isFinite(v) || v <= 0) return dflt;
  return integer ? Math.max(1, Math.floor(v)) : v;
}
function sfAuthBucketConfig() {
  return {
    signin: { key: 'sf:auth:bucket:signin', cap: sfAuthCfgNum('SF_AUTH_SIGNIN_CAPACITY', 600, true), refill: sfAuthCfgNum('SF_AUTH_SIGNIN_REFILL_PER_SEC', 2, false) },
    signup: { key: 'sf:auth:bucket:signup', cap: sfAuthCfgNum('SF_AUTH_SIGNUP_CAPACITY', 300, true), refill: sfAuthCfgNum('SF_AUTH_SIGNUP_REFILL_PER_SEC', 1, false) },
    work: { key: 'sf:auth:bucket:work', cap: sfAuthCfgNum('SF_AUTH_WORK_CAPACITY', 900, true), refill: sfAuthCfgNum('SF_AUTH_WORK_REFILL_PER_SEC', 3, false) },
  };
}
/* N1 round 5: aggregate admission for one pre-auth attempt.
   Returns { ok:true } when admitted (tokens consumed
   atomically), { ok:false, retryAfter } when a budget is
   exhausted, and THROWS on any store/script failure — callers
   fail CLOSED (503) before any account-specific work. There is
   deliberately no fallback path: a store that cannot answer
   admits nobody, rather than everybody. */
async function sfAuthAdmit(kind) {
  const cfg = sfAuthBucketConfig();
  const ep = kind === 'signup' ? cfg.signup : cfg.signin;
  /* N1 round 9 (Marcus spec): the protected sign-in reserve
     is computed HERE — min(signin capacity, work capacity) —
     and passed to the script as an explicit argument; the
     script reserves that capacity inside the shared bucket
     (see the policy comment on SF_LUA_AUTH_ADMIT: no kind,
     sign-in included, may consume the reserve; signup draws
     stop at the floor). */
  const signinReserve = Math.min(cfg.signin.cap, cfg.work.cap);
  const r = await sfEval(SF_LUA_AUTH_ADMIT, [ep.key, cfg.work.key],
    [Date.now(), ep.cap, ep.refill, cfg.work.cap, cfg.work.refill, signinReserve, kind === 'signin' ? '1' : '0']);
  if (!Array.isArray(r) || (r[0] !== 1 && r[0] !== 0 && r[0] !== '1' && r[0] !== '0')) {
    throw new Error('auth admission answer unusable');
  }
  if (Number(r[0]) === 1) return { ok: true, retryAfter: 0 };
  const wait = parseInt(r[1], 10);
  return { ok: false, retryAfter: Number.isNaN(wait) || wait < 1 ? 1 : wait };
}
/* Atomic compare-and-delete: release a lease/marker ONLY if it
   still carries our token (M10/L6 round 3 — replaces every
   GET-then-DEL release, whose window let a stale holder delete
   a successor's fresh lease). Returns true when we deleted. */
async function sfCasDel(key, value) {
  const r = await sfEval(SF_LUA_CAS_DEL, [key], [value]);
  return parseInt(r, 10) === 1;
}
/* M2 round 5: a scanAttemptId is honoured only in a strict
   shape (8-80 chars of [A-Za-z0-9_-]); anything else is
   treated as NO attempt id (the caller gets a fresh
   server-side token and no replay protection — a malformed
   id must never become a store key or a shared identity). */
function sfValidScanAttemptId(p) {
  const s = String((p && p.scanAttemptId) || '');
  return /^[A-Za-z0-9_-]{8,80}$/.test(s) ? s : '';
}
/* The attempt record key: a hash of visitor hash + barcode +
   attempt id, so an attempt id is bound to exactly one
   visitor and one product — the same id presented by another
   visitor, or for another barcode, is a different record and
   cannot replay or adopt this attempt's reservation. */
function sfScanAttemptKey(vhash, code, attemptId) {
  return 'scan:attempt:' + crypto.createHash('sha256').update(vhash + '|' + code + '|' + attemptId).digest('hex');
}
/* M2 round 5: atomic dedupe+quota claim for the scan gate.
   Returns {mode:'reserved'|'dup'|'replay-reserved'|
   'replay-completed', n, token, state} or null when the
   script failed or its answer is unusable. Round 5 REMOVES
   the round-4 non-atomic GET/INCR fallback: on null the gate
   answers retryable-unavailable WITHOUT product data — a
   store that cannot run the atomic claim admits nobody,
   rather than everybody twice. (If the script EXECUTED but
   its response was lost, the reservation stands under the
   attempt record, and the same attempt's retry replays it
   without a second increment.) */
async function sfScanClaim(recentKey, lifeKey, ttlSec, attemptKey, claimToken) {
  try {
    const r = await sfEval(SF_LUA_SCAN_CLAIM, [recentKey, lifeKey, attemptKey], [ttlSec, claimToken, 600]);
    if (Array.isArray(r) && (r[0] === 'reserved' || r[0] === 'dup' || r[0] === 'replay-reserved' || r[0] === 'replay-completed')) {
      return { mode: r[0], n: parseInt(r[1], 10) || 0, token: String(r[2] || ''), state: r[0] === 'dup' ? String(r[2] || '') : '' };
    }
  } catch (e) { /* no fallback — the caller fails retryable */ }
  return null;
}
/* M2 round 5: claim-token-conditional completion/cleanup —
   see SF_LUA_SCAN_FINISH. Returns true when OUR token still
   owned the marker and the outcome was recorded.
   M2 round 6 (Marcus spec): a failed finish EVAL has NO plain
   DECR/DEL fallback. Round 5's fallback released the
   reservation with unfenced writes — but by the time a stale
   finish runs, the marker/counter may belong to a SUCCESSOR
   reservation, and an unfenced DECR/DEL could decrement the
   successor's counter or delete its marker. On failure we
   conservatively leave the reservation charged and let the
   token-owned marker expire on its own TTL; shared quota and
   marker state are never mutated without the successful
   token check inside the script. */
async function sfScanFinish(recentKey, lifeKey, attemptKey, claimToken, completed, ttlSec) {
  if (!claimToken) return false;
  try {
    const r = await sfEval(SF_LUA_SCAN_FINISH, [recentKey, lifeKey, attemptKey],
      [claimToken, completed ? 'completed' : 'failed', ttlSec, 600]);
    return parseInt(r, 10) === 1;
  } catch (e) {
    return false;
  }
}
/* M8 round 4: gift used-markers written from round 4 on are
   JSON {email, at}; round-3-and-earlier markers are the bare
   email string. Both forms parse here — recovery code must
   never mistake a legacy marker for a different owner, and
   the embedded timestamp anchors grant expiry to the
   ORIGINAL consumption, not to whenever recovery ran. */
function sfGiftMarkerEmail(raw) {
  const s = raw === null || raw === undefined ? '' : String(raw);
  if (!s) return '';
  if (s.charAt(0) === '{') {
    try { const m = JSON.parse(s); if (m && m.email) return String(m.email); } catch (e) { /* fall through */ }
  }
  return s;
}
function sfGiftMarkerAt(raw) {
  const s = raw === null || raw === undefined ? '' : String(raw);
  if (s.charAt(0) === '{') {
    try { const m = JSON.parse(s); if (m && typeof m.at === 'number') return m.at; } catch (e) { /* fall through */ }
  }
  return 0;
}
/* M4 + L1 round 5 (Marcus spec): offline-pack authenticity is
   ASYMMETRIC. The v3 metadata-only HMAC is replaced by a v4
   RSA-PSS/SHA-256 signature the CLIENT can verify offline with
   a pinned public key (an HMAC key must never ship to the
   client, so v3 packs could never be authenticated on-device).
   Two DISTINCT signed payloads share the one key pair:
   - the M4 pack payload: deterministic canonical metadata
     (account, plan, plan expiry, issuance time) AND a SHA-256
     digest of the complete sorted product list, every product
     field included — editing any product breaks the digest,
     editing any claim breaks the signature;
   - the L1 lease payload: the offline ENTITLEMENT claims
     (fixed audience, account id, Premium plan, issued/expiry
     times, version), expiry capped at the earlier of the
     server-authoritative plan expiry and 24 hours.
   Canonicalization (sfCanonical) is byte-identical to the
   client's copy in app.js — key-sorted JSON, no whitespace —
   and both sides sign/verify the canonical string.
   SIGNING KEY: the server-only env var SF_PACK_SIGNING_KEY
   holds a PEM-encoded RSA private key (PKCS#8; literal "\n"
   escapes are accepted for env stores that cannot hold
   newlines). The matching public key is pinned in the client
   (SF_PACK_PUBLIC_KEY_SPKI_B64 in app.js). NO signing material
   configured = issuance FAILS CLOSED (sfLibrary answers 503);
   there is no unsigned or HMAC fallback any more. Key
   provisioning/rotation is an operator step (see the spec's
   deployment actions) — this code only consumes the env var. */
function sfCanonical(v) {
  if (v === null || v === undefined) return 'null';
  if (Array.isArray(v)) return '[' + v.map(sfCanonical).join(',') + ']';
  if (typeof v === 'object') {
    return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + sfCanonical(v[k])).join(',') + '}';
  }
  return JSON.stringify(v);
}
function sfPackSigningKey() {
  const pem = String(process.env.SF_PACK_SIGNING_KEY || '').replace(/\\n/g, '\n');
  if (!pem.includes('PRIVATE KEY')) return null;
  try { return crypto.createPrivateKey(pem); } catch (e) { return null; }
}
function sfPackSignV4(payload) {
  const key = sfPackSigningKey();
  if (!key) return '';
  try {
    return crypto.sign('sha256', Buffer.from(sfCanonical(payload), 'utf8'), {
      key, padding: crypto.constants.RSA_PKCS1_PSS_PADDING, saltLength: 32,
    }).toString('base64');
  } catch (e) { return ''; }
}
function sfPackVerifyV4(payload, sigB64) {
  const key = sfPackSigningKey();
  if (!key || !sigB64) return false;
  try {
    return crypto.verify('sha256', Buffer.from(sfCanonical(payload), 'utf8'), {
      key: crypto.createPublicKey(key), padding: crypto.constants.RSA_PKCS1_PSS_PADDING, saltLength: 32,
    }, Buffer.from(String(sigB64), 'base64'));
  } catch (e) { return false; }
}
/* Digest of the complete product list: entries sorted by code,
   every field of every product record inside the canonical
   form. Shared shape with the client (app.js sfPackDigest). */
function sfProductsDigest(products) {
  const list = (Array.isArray(products) ? products : [])
    .map((x) => ({ code: String((x && x.code) || ''), product: (x && x.product) || null }))
    .sort((a, b) => (a.code < b.code ? -1 : (a.code > b.code ? 1 : 0)));
  return crypto.createHash('sha256').update(sfCanonical(list), 'utf8').digest('hex');
}
const SF_PACK_AUD = 'sf-offline-pack';
const SF_LEASE_MAX_MS = 24 * 3600 * 1000;
function sfPackPayload(meta, digest) {
  return { v: 4, kind: 'sf-pack', meta, digest: String(digest || '') };
}
function sfLeasePayload(u, view, now) {
  return {
    v: 1, kind: 'sf-lease', aud: SF_PACK_AUD,
    accountId: String(u.id || ''), email: String(u.email || ''), plan: 'premium',
    iat: now, exp: Math.min(Number(view.planExpires) || 0, now + SF_LEASE_MAX_MS),
  };
}

/* ---- Safe Foods accounts ---- */
const SF_TRIAL_MS = 7 * 24 * 3600 * 1000;
const SF_YEAR_MS = 365 * 24 * 3600 * 1000;
const SF_HALF_YEAR_MS = Math.floor(SF_YEAR_MS / 2);
/* L5 (audit, Dec 5, 2026): the session bearer token lives in
   the page's localStorage and is script-readable by design of
   a static page — the server-side lever is its lifetime, cut
   from 30 days to 7 (round 2 rework). Signout revokes the
   presented token immediately (sfSignout). The residual —
   token readable by any script that runs on the page — is
   intrinsic to this architecture and is documented in the
   round-2 commit message, not claimed closed. */
const SF_SESSION_TTL_S = 7 * 24 * 3600;
/* Standard has TWO live prices (Tom, Dec 4, 2026): $6 per
   6 months and $10 per year. price/periodMs here are the 6-month
   option, used only by the SF_TEST_MODE stub label; sfStripeVerify
   derives the real period from the Stripe line item itself. */
const SF_PLANS = { standard: { price: 6, periodMs: SF_HALF_YEAR_MS }, premium: { price: 20, periodMs: SF_YEAR_MS } };
/* Add-ons are modeled in the account record (u.addons.<key> =
   {expires}) but stay unbuyable until their feature ships —
   available:false means sfCheckout/sfActivateTest refuse them. */
const SF_ADDONS = { receipt: { price: 5, available: false } };
const SF_MATCH_STOP = { the: 1, and: 1, with: 1, for: 1, of: 1, in: 1 };
const SF_MATCH_SIZE = { oz: 1, lb: 1, lbs: 1, g: 1, kg: 1, ml: 1, l: 1, cl: 1, ct: 1, gal: 1, gallon: 1, gallons: 1, dozen: 1, dz: 1, pack: 1, pk: 1, x: 1, count: 1 };
const SF_ALLERGEN_NAMES = ['Milk', 'Egg', 'Peanut', 'Tree Nuts', 'Soy', 'Wheat / Gluten', 'Fish', 'Shellfish', 'Sesame'];
/* ---- Refer & Earn (owner's Christmas referral program, Dec 4,
   2026) ----
   Every account owns a short personal referral code (stored on the
   user record as u.refCode, reverse-indexed at sf:refcode:<code>).
   The page stores a visitor's ?ref=<code> attribution on-device
   (first visit wins) and sends it with sfSignup; the signup records
   referredBy on the new account and counts it for the code owner.
   COUNTING (owner's spec): a referral counts when a NEW account is
   created under the code. Anti-abuse, deliberately simple:
   - self-referral never counts (the code resolving to the new
     account's own email — impossible for a fresh signup, checked
     anyway — and the visitor-dedupe below covers the realistic
     case of an owner minting alts on their own device);
   - one count per referred account (an account is created once);
   - duplicate accounts from the same visitor identity count ONCE:
     the visitor hash is the scan gate's own identity
     (sha256(<store token>|<ip>|<user-agent>) — raw IP/UA never
     stored), remembered at sf:refvis:<vhash> on the first COUNTED
     referral signup from that identity.
   REWARD: at SF_REFERRAL_GOAL counted referrals the owner is
   granted 12 months of unlimited scans — Standard-tier scans
   entitlement (the account-side twin of the FOUNDING100 promo:
   scans yes, cosmetics/Premium NO), stored as u.refRewardExpires
   and honoured by sfAccountView. The grant is recorded ONCE on
   the owner's referrals record (rec.grant) and appended to the
   audit list at sf:ref:grants — re-running the milestone check
   can never re-grant or extend. Audit trail: per-account record
   at sf:referral:<email> = {code, count, list:[{email, at,
   counted}], grant} plus the global grants list. */
const SF_REFERRAL_GOAL = 10;
const SF_REFERRAL_REWARD_MS = SF_YEAR_MS; /* 12 months */
const SF_REF_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; /* no 0/O/1/I/L — safe to read aloud or type */
function sfRefCodeKey(code) { return 'sf:refcode:' + code; }
function sfReferralKey(email) { return 'sf:referral:' + email; }
function sfRefVisitorKey(vhash) { return 'sf:refvis:' + vhash; }
function sfSanitizeRefCode(v) {
  return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24);
}
function sfNewRefCode() {
  const bytes = crypto.randomBytes(8);
  let code = '';
  for (let i = 0; i < 8; i++) code += SF_REF_CODE_ALPHABET[bytes[i] % SF_REF_CODE_ALPHABET.length];
  return code;
}
async function sfLoadReferral(email) {
  const out = await upstashPipeline([['GET', sfReferralKey(email)]]);
  const raw = out && out[0] && out[0].result;
  if (raw) {
    try {
      const r = JSON.parse(raw);
      if (r && typeof r === 'object') {
        return { code: typeof r.code === 'string' ? r.code : '', count: Number(r.count) || 0, list: Array.isArray(r.list) ? r.list : [], grant: (r.grant && typeof r.grant === 'object') ? r.grant : null, verifiedCount: Number(r.verifiedCount) || 0 };
      }
    } catch (e) { /* corrupt record: start clean rather than crash a signup */ }
  }
  return { code: '', count: 0, list: [], grant: null, verifiedCount: 0 };
}
async function sfSaveReferral(email, rec) {
  await upstashPipeline([['SET', sfReferralKey(email), JSON.stringify(rec)]]);
}
/* L4 (round 3): how many of the record's COUNTED referrals are
   accounts whose email is verified (emailVerified === true on
   the user record). Recomputed from the account records — the
   stored verifiedCount is a cache of this, never the source.
   M9 round 4: round 3 stopped the scan at the first 200 list
   entries, so verified referrals beyond that point were
   invisible to the milestone — the count now walks the WHOLE
   list (a generous safety cap remains against corrupt data). */
/* M9 round 9 (Marcus spec): the VERIFIED PRINCIPAL — the
   person-level identity the single-use email-verification
   flow establishes on an account. sfVerifyEmail stamps it
   in the SAME atomic consume write that sets
   emailVerified=true (SF_LUA_VERIFY_CONSUME), derived
   server-side from the verified mailbox; it is never
   client-supplied and never read from any other field, and
   an account that has not completed verification has NO
   principal (sfVerifiedPrincipal returns ''). Referral
   rewards are person-level from this round on: one verified
   principal is counted at most once toward a milestone,
   however many accounts, emails or IPs stand behind it.
   The derivation below is the mailbox principal — the
   identity this app's verification actually proves; a
   stronger future verification stamps the same field
   through the same flow, and every consumer keys off the
   field, never off the derivation. */
function sfVerifiedPrincipalFor(email) {
  return 'em_' + crypto.createHash('sha256').update('sf-principal:' + String(email || '')).digest('hex');
}
function sfVerifiedPrincipal(u) {
  if (!u || u.emailVerified !== true) return '';
  return typeof u.verifiedPrincipal === 'string' ? u.verifiedPrincipal : '';
}
/* M9 round 10 (Marcus spec): ACCOUNT LINKING — the deliberate
   link flow the spec names as this app's person-identity
   mechanism (there is no external identity provider here).
   Two VERIFIED accounts become one person:
   - sfLinkStart: a signed-in verified account names the
     second account's email; a single-use proof is issued
     for the SECOND account and delivered to its mailbox
     through the same mail-adapter seam as verification
     codes (only the proof's HASH is stored, at
     sf:link:<hash>, with the pair index sf:linkpair:<pair>
     invalidating any earlier proof for the pair);
   - sfLinkConfirm: the second account, FRESHLY signed in,
     presents the proof; SF_LUA_LINK_COMMIT consumes it and
     stamps BOTH accounts with one shared principal in a
     single atomic transition.
   The shared principal is either an already-linked principal
   one side carries (hm_…), adopted by the other, or — when
   neither side is linked yet — a freshly minted HMAC under
   the server secret (SF_PRINCIPAL_SECRET, falling back to
   SF_CRON_SECRET): 'hm_' + HMAC-SHA256(secret, random
   nonce). The nonce is never stored; the HMAC output is the
   principal. A principal is never accepted from request
   fields — handlers read only the session account and the
   proof record. Two accounts already linked to DIFFERENT
   hm_ principals conflict and are never merged. Unlinked
   accounts keep their verified-mailbox principal
   (sfVerifiedPrincipalFor) exactly as round 9 left it. */
function sfPrincipalSecret() {
  return String(process.env.SF_PRINCIPAL_SECRET || process.env.SF_CRON_SECRET || '');
}
function sfMintLinkedPrincipal() {
  const secret = sfPrincipalSecret();
  if (!secret) return '';
  return 'hm_' + crypto.createHmac('sha256', secret)
    .update('sf-link:' + crypto.randomBytes(16).toString('hex')).digest('hex');
}
function sfIsLinkedPrincipal(p) { return typeof p === 'string' && p.startsWith('hm_'); }
function sfLinkKey(tokenHash) { return 'sf:link:' + tokenHash; }
function sfLinkPairKey(a, b) {
  return 'sf:linkpair:' + crypto.createHash('sha256').update(String(a) + '|' + String(b)).digest('hex');
}
/* M9 round 10: resolve a referral code to its owner through
   the ID index. The index value must be a canonical account
   ID (an email-shaped value is a legacy email-only entry and
   resolves NOTHING — sfEnsureRefCode repairs it to the ID
   when the owner next loads); the ID must reverse-resolve
   to an account whose record still carries that same ID and
   this same code. Any gap fails closed (null). */
async function sfResolveRefOwner(code) {
  const c = sfSanitizeRefCode(code);
  if (!c) return null;
  const out = await upstashPipeline([['GET', sfRefCodeKey(c)]]);
  const id = out && out[0] && out[0].result ? String(out[0].result) : '';
  if (!id || id.includes('@')) return null;
  const rev = await upstashPipeline([['GET', sfAcctIdKey(id)]]);
  const email = rev && rev[0] && rev[0].result ? String(rev[0].result) : '';
  if (!email) return null;
  const u = await sfLoadUser(email);
  if (!u || String(u.id || '') !== id || u.refCode !== c) return null;
  return { id, email, user: u };
}
/* M9 round 10: the REWARD-prep owner gate — the resolved
   owner must be the account the caller means AND a verified
   account. Missing, mismatched, unverified or email-only
   owner state fails closed (null → no reward prepared). */
async function sfRefOwnerForReward(code, ownerEmail) {
  const r = await sfResolveRefOwner(code);
  if (!r || r.email !== ownerEmail) return null;
  if (r.user.emailVerified !== true) return null;
  return r.user;
}
async function sfReferralVerifiedCount(rec) {
  /* Round 5E (M9, Marcus spec): NO truncation — round 4's
     10,000-entry cap silently hid verified referrals beyond
     it. The count now walks the WHOLE list in complete batched
     account reads (100 account lookups per pipeline batch).
     If ANY batch fails or answers short, this THROWS: callers
     must not update verifiedCount or grant on a partial count,
     so the failure propagates instead of being smoothed over. */
  const list = Array.isArray(rec && rec.list) ? rec.list : [];
  const emails = [];
  for (const e of list) {
    if (e && e.counted && e.email) emails.push(e.email);
  }
  let n = 0;
  /* M9 round 9: dedupe by verified principal — a second
     counted account carrying a principal that an earlier
     counted account already contributed does NOT raise the
     verified count (one person, one reward contribution,
     whatever the emails/IPs).
     M9 round 10 (Marcus spec): a verified account with NO
     principal on record (verified before principals were
     stamped, or a record whose stamp is gone) stays
     UNCOUNTED — person-level credit is derived only from
     the persisted verified principal, never inferred from
     the mailbox alone at count time. (The real verification
     flow stamps the principal atomically, so a genuinely
     verified account carries one; only legacy or damaged
     records lack it, and they heal by re-verification or
     linking, not by assumption.) */
  const seenPrincipals = new Set();
  for (let i = 0; i < emails.length; i += 100) {
    const batch = emails.slice(i, i + 100);
    const out = await upstashPipeline(batch.map((e) => ['GET', sfUserKey(e)]));
    if (!Array.isArray(out) || out.length !== batch.length) {
      throw new Error('verified-count batch read failed');
    }
    for (const item of out) {
      if (!item || item.error) throw new Error('verified-count batch read failed');
      const raw = item.result;
      if (!raw) continue;
      let cu = null;
      try { cu = JSON.parse(raw); } catch (e) { cu = null; }
      if (cu && cu.emailVerified === true) {
        const pr = sfVerifiedPrincipal(cu);
        if (!pr) continue;
        if (seenPrincipals.has(pr)) continue;
        seenPrincipals.add(pr);
        n++;
      }
    }
  }
  return n;
}
/* Round 5E (M10, Marcus spec): the grants audit trail is read
   from BOTH representations — legacy entries in the JSON list
   at sf:ref:grants (written before round 5E; report-only) and
   the idempotent per-grant keys sf:ref:grant:<owner>:<at>
   written by SF_LUA_REF_COMMIT from round 5E on. */
function sfRefGrantKey(ownerEmail, at) { return 'sf:ref:grant:' + ownerEmail + ':' + String(at); }
async function sfReadRefGrants() {
  const entries = [];
  const g = await upstashPipeline([['GET', 'sf:ref:grants']]);
  try {
    const legacy = JSON.parse((g && g[0] && g[0].result) || '[]');
    if (Array.isArray(legacy)) for (const e of legacy) if (e && typeof e === 'object') entries.push(e);
  } catch (e) { /* a corrupt legacy list must not hide per-grant keys */ }
  let cursor = '0';
  for (let i = 0; i < 50; i++) {
    const res = await upstashPipeline([['SCAN', cursor, 'MATCH', 'sf:ref:grant:*', 'COUNT', '200']]);
    const r = res && res[0] && res[0].result;
    if (!Array.isArray(r)) break;
    cursor = String(r[0]);
    const keys = Array.isArray(r[1]) ? r[1] : [];
    if (keys.length) {
      const got = await upstashPipeline(keys.map((k) => ['GET', k]));
      for (const item of (got || [])) {
        const raw = item && item.result;
        if (!raw) continue;
        try { const e = JSON.parse(raw); if (e && typeof e === 'object') entries.push(e); } catch (e) { /* skip corrupt entry */ }
      }
    }
    if (cursor === '0') break;
  }
  return entries;
}
/* The milestone grant — PREPARE step (round 4). Computes
   whether the grant is due and, if so, the exact writes it
   needs (the grant object for the referrals record, the owner
   account JSON, the audit-list JSON) WITHOUT writing any of
   them: the caller commits all of them atomically inside
   SF_LUA_REF_COMMIT under the referral lock's fence. Round 3
   saved the owner record and the audit list as separate writes
   inside the locked section, so a lock loss or crash between
   them could split the grant from its audit trail.
   L4 (round 3, stands): the GRANT fires on VERIFIED counted
   referrals (sfReferralVerifiedCount >= SF_REFERRAL_GOAL), not
   on the raw count. The grant and its audit entry carry
   basis:'verified' — grants minted before this tagging (the
   pre-round-3 raw-count era) have no basis field and are
   surfaced as legacy-basis by the cron audit report; they are
   REPORTED, never silently revoked (revocation is a product
   decision, not a code fix).
   PRODUCT CONSEQUENCE (flagged for Tom): this app has no mail
   transport yet, so no account can currently become verified
   — referral rewards pause (nothing is lost; counts and
   verified counts keep accruing) until an email-verification
   flow is wired. Returns {grant, ownerJson, grantEntryJson,
   grantKey} or null when no grant is due. (Round 5E note: the
   L4 verification lifecycle now exists — the mail transport is
   the SF_MAIL_WEBHOOK_URL adapter seam; until a provider is
   configured for production, verification mail is a no-op and
   new accounts stay pending, exactly the fail-closed posture
   this note described.) */
async function sfReferralGrantPrepare(ownerEmail, rec, code) {
  const verified = await sfReferralVerifiedCount(rec);
  rec.verifiedCount = verified;
  if (rec.grant || verified < SF_REFERRAL_GOAL) return null;
  const now = Date.now();
  const grant = { at: now, months: 12, plan: 'standard', milestone: verified, expires: now + SF_REFERRAL_REWARD_MS, basis: 'verified' };
  /* M9 round 10 (Marcus spec): reward preparation loads the
     owner STRICTLY by canonical ID through the code index
     and requires a verified owner account — a missing,
     mismatched, unverified or email-only owner entry fails
     closed and NO grant is prepared (counts keep accruing;
     the milestone re-evaluates when the owner state heals). */
  const owner = await sfRefOwnerForReward(code, ownerEmail);
  if (!owner) return null;
  owner.refRewardExpires = Math.max(owner.refRewardExpires || 0, grant.expires);
  owner.refRewardAt = now;
  const ownerJson = JSON.stringify(owner);
  /* Round 5E (M10): the audit entry is prepared as a SINGLE
     per-grant entry — the commit script writes it under its
     own idempotent key (sfRefGrantKey) in the same fenced
     transition. The round-4 whole-array read/modify/write of
     sf:ref:grants is gone: two owners committing concurrently
     can no longer overwrite each other's audit entries. */
  const entry = { email: ownerEmail, code, at: now, milestone: verified, expires: grant.expires, basis: 'verified' };
  return { grant, ownerJson, grantEntryJson: JSON.stringify(entry), grantKey: sfRefGrantKey(ownerEmail, now) };
}
/* M10 round 9 (Marcus spec): idempotent REPAIR prep for a
   milestone whose grant already stands in the referrals
   record (rec.grant) but whose commit split before every
   write landed — the durable record says the milestone was
   reached, yet the owner account never received the reward
   fields, or the per-grant audit entry was never written.
   The expected owner reward is DERIVED from the recorded
   grant (never re-minted: same at/expires, so a repair can
   never extend or duplicate it), the account grant is
   re-validated against it, and ONLY the confirmed-missing
   pieces are prepared: ownerJson when the account's reward
   fields do not match the grant, the audit entry JSON when
   its idempotent key is absent. Returns a prep-shaped
   object for sfReferralCommit (no .grant — nothing new is
   being granted), or null when nothing is missing. Safe to
   re-run: a complete state prepares nothing. */
async function sfReferralGrantRepairPrep(ownerEmail, rec) {
  if (!rec || !rec.grant) return null;
  const g = rec.grant;
  /* M9 round 10: a repair is a reward delivery — the owner is
     loaded under the same strict ID + verified gate as a
     fresh grant preparation. */
  const owner = await sfRefOwnerForReward(rec.code, ownerEmail);
  if (!owner) return null;
  let ownerJson = '';
  if ((owner.refRewardExpires || 0) < (g.expires || 0) || owner.refRewardAt !== g.at) {
    owner.refRewardExpires = Math.max(owner.refRewardExpires || 0, g.expires || 0);
    owner.refRewardAt = g.at;
    ownerJson = JSON.stringify(owner);
  }
  /* M10 round 10 (Marcus spec): the recorded grant itself is
     shape-validated before anything is derived from it, and
     an EXISTING audit entry is parsed and compared field for
     field against the record-derived expectation (owner,
     code, milestone, grant timestamp, expiry, basis). A
     truthy-but-malformed or conflicting entry is NOT
     "present" — it is an integrity failure, surfaced by
     throwing: no repair is prepared, no success is reported,
     and the conflicting value is left exactly as found for
     the operator. Only a genuinely ABSENT entry is prepared
     for restoration. */
  if (!Number.isFinite(g.at) || !Number.isFinite(g.expires) || !(g.expires > g.at)
      || !Number.isFinite(g.milestone)) {
    throw new Error('referral audit integrity failure: malformed recorded grant');
  }
  const grantKey = sfRefGrantKey(ownerEmail, g.at);
  let grantEntryJson = '';
  const cur = await upstashPipeline([['GET', grantKey]]);
  const curRaw = cur && cur[0] && cur[0].result ? String(cur[0].result) : '';
  if (!curRaw) {
    grantEntryJson = JSON.stringify({ email: ownerEmail, code: rec.code || '', at: g.at, milestone: g.milestone, expires: g.expires, basis: g.basis || 'verified' });
  } else {
    let entry = null;
    try { entry = JSON.parse(curRaw); } catch (e) { entry = null; }
    const basisOf = (x) => (x && typeof x.basis === 'string' ? x.basis : 'verified');
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)
        || entry.email !== ownerEmail || entry.code !== (rec.code || '')
        || entry.at !== g.at || entry.milestone !== g.milestone
        || entry.expires !== g.expires || basisOf(entry) !== basisOf(g)) {
      throw new Error('referral audit integrity failure: existing audit entry conflicts with the recorded grant');
    }
  }
  if (!ownerJson && !grantEntryJson) return null;
  return { ownerJson, grantEntryJson, grantKey };
}
/* The prep every milestone evaluation commits: a fresh
   grant when one is due, otherwise the repair prep for a
   recorded-but-split grant (null when the state is already
   complete). */
async function sfReferralPrepOrRepair(ownerEmail, rec, code) {
  const prep = await sfReferralGrantPrepare(ownerEmail, rec, code);
  if (prep) return prep;
  return sfReferralGrantRepairPrep(ownerEmail, rec);
}
/* Acquire the per-owner referral lock (SET NX, 10s TTL) with
   the round-3 retry budget. Returns {lockKey, lockTok} or
   null — callers treat null as fail-closed (M10). */
async function sfAcquireRefLock(ownerEmail) {
  const lockKey = 'sf:ref:lock:' + ownerEmail;
  const lockTok = crypto.randomBytes(12).toString('hex');
  for (let i = 0; i < 40; i++) {
    try {
      const l = await upstashPipeline([['SET', lockKey, lockTok, 'NX', 'EX', '10']]);
      if (l && l[0] && l[0].result === 'OK') return { lockKey, lockTok };
    } catch (e) { /* retry within the budget */ }
    await new Promise((r) => setTimeout(r, 25));
  }
  return null;
}
/* Commit a prepared referrals-record state under the lock via
   SF_LUA_REF_COMMIT. claimEmail '' skips the visitor-marker
   claim. Returns the script outcome ('ok' | 'dup' | 'fenced')
   or 'error' when the store call itself failed (the commit
   may or may not have landed — callers resolve through the
   idempotent pending queue, never by blind retry). Always
   attempts a compare-and-delete release afterwards: on 'ok'
   the script already deleted the lock (a no-op here); on any
   other outcome the lock may still be ours to release. */
async function sfReferralCommit(ownerEmail, lock, visitorKey, claimEmail, rec, prep, referred) {
  /* Round 5E (M10): `referred` = {email, json} for the referred
     account whose referredBy/refCounted fields must land in
     THIS SAME fenced transition (never a later standalone save);
     the grant audit entry rides as its own per-grant key. */
  let outcome = 'error';
  try {
    outcome = await sfEval(SF_LUA_REF_COMMIT,
      [lock.lockKey, visitorKey || sfRefVisitorKey(''), sfReferralKey(ownerEmail), sfUserKey(ownerEmail),
       referred ? sfUserKey(referred.email) : sfUserKey(''),
       prep ? prep.grantKey : sfRefGrantKey(ownerEmail, 0)],
      [lock.lockTok, claimEmail || '', JSON.stringify(rec), prep ? prep.ownerJson : '',
       referred ? referred.json : '', prep ? prep.grantEntryJson : '']);
  } catch (e) { outcome = 'error'; }
  try { await sfCasDel(lock.lockKey, lock.lockTok); } catch (e) { /* the lock TTL is the backstop */ }
  return outcome;
}
/* Standalone milestone re-check (the owner's referral view):
   acquires the SAME per-owner lock — fail-closed: contention
   returns the last stored state rather than mutating unlocked.
   Round 4: the record save and any grant writes commit as ONE
   fenced transition (sfReferralCommit), so the grant, the
   owner record and the audit entry can never split. */
async function sfMaybeGrantReferralMilestone(ownerEmail) {
  const lock = await sfAcquireRefLock(ownerEmail);
  if (!lock) {
    const rec = await sfLoadReferral(ownerEmail);
    return { rec, verifiedCount: rec.verifiedCount || 0, confirmed: false, commitOutcome: 'no-lock' };
  }
  const rec = await sfLoadReferral(ownerEmail);
  /* M10 round 10 note: PREP failures — a verified-count
     batch failure, or the repair prep's audit-integrity
     failure — PROPAGATE (the handler answers an error, the
     verify-side caller swallows and re-evaluates later):
     they are never smoothed into a success and never reach
     the commit. Only COMMIT outcomes (fenced / errored /
     ambiguous) take the confirmed:false + strict-proof path
     below and in the handler. */
  let prep = null;
  try {
    prep = await sfReferralPrepOrRepair(ownerEmail, rec, rec.code || '');
  } catch (e) {
    /* The failure still propagates — but the lock is OURS
       and nothing committed, so release it: the retry must
       re-evaluate immediately, not wait out the TTL behind a
       dead holder (round 10: consecutive integrity probes
       otherwise degrade into the no-lock path). */
    try { await sfCasDel(lock.lockKey, lock.lockTok); } catch (e2) { /* the lock TTL is the backstop */ }
    throw e;
  }
  if (prep && prep.grant) rec.grant = prep.grant;
  /* M10 round 9 (Marcus spec): the commit outcome is
     INSPECTED, never assumed. A fenced/errored commit means
     the milestone state just computed may not be durable —
     the caller is handed the STORED record (re-read), so no
     view can present a grant or a count the store does not
     hold, and the failure is surfaced on the return value
     (commitOutcome + confirmed:false) instead of being
     smoothed into a success. The stored state stays
     retryable: the next evaluation re-derives the same prep
     (or its repair) and commits it then. */
  const outcome = await sfReferralCommit(ownerEmail, lock, '', '', rec, prep);
  if (outcome !== 'ok') {
    const stored = await sfLoadReferral(ownerEmail);
    return { rec: stored, verifiedCount: stored.verifiedCount || 0, confirmed: false, commitOutcome: outcome };
  }
  return { rec, verifiedCount: rec.verifiedCount || 0, confirmed: true, commitOutcome: outcome };
}
/* M10 round 10 (Marcus spec): the STRICT durable-tuple proof
   the referral view falls back to when a milestone commit's
   outcome is unconfirmed (fenced / errored / response lost).
   Success may be reported from stored state only when strict
   reads prove the COMPLETE tuple agrees: the referral record,
   the owner account's reward fields, and — when a grant
   stands — the per-grant audit entry matching the recorded
   grant field for field. A record with no grant is its own
   complete state (the counts it carries are durable by
   construction). Any gap, malformed value or store error is
   NOT proven. */
async function sfReferralTupleProven(ownerEmail) {
  const out = await sfPipeStrict([
    ['GET', sfReferralKey(ownerEmail)],
    ['GET', sfUserKey(ownerEmail)],
  ]);
  let rec = null;
  try { rec = JSON.parse((out[0] && out[0].result) || 'null'); } catch (e) { rec = null; }
  if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return false;
  if (!rec.grant) return true;
  const g = rec.grant;
  let owner = null;
  try { owner = JSON.parse((out[1] && out[1].result) || 'null'); } catch (e) { owner = null; }
  if (!owner || typeof owner !== 'object') return false;
  if (owner.refRewardAt !== g.at || (owner.refRewardExpires || 0) < (g.expires || 0)) return false;
  const aOut = await sfPipeStrict([['GET', sfRefGrantKey(ownerEmail, g.at)]]);
  let entry = null;
  try { entry = JSON.parse((aOut[0] && aOut[0].result) || 'null'); } catch (e) { entry = null; }
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
  const basisOf = (x) => (typeof x.basis === 'string' ? x.basis : 'verified');
  return entry.email === ownerEmail && entry.code === (rec.code || '')
    && entry.at === g.at && entry.milestone === g.milestone
    && entry.expires === g.expires && basisOf(entry) === basisOf(g);
}
/* Append an UNCOUNTED list entry for an attribution whose
   counted commit lost the visitor-marker race ('dup'): the
   winning signup's entry stands as the count, but this
   signup's attribution is still recorded — the same recorded
   truth the uncontended blocked path writes. Runs the same
   fenced commit with no marker claim. Returns true when the
   entry stands recorded. */
async function sfReferralAppendUncounted(ownerEmail, code, email, at, referred) {
  const lock = await sfAcquireRefLock(ownerEmail);
  if (!lock) return false;
  const rec = await sfLoadReferral(ownerEmail);
  if (!rec.code) rec.code = code;
  if (rec.list.find((e) => e && e.email === email)) {
    /* M10 round 6 (Marcus spec): the existing-entry branch
       must CONFIRM its fenced metadata commit like every
       other branch — round 5 discarded the outcome and
       reported success unconditionally, so a commit that
       errored or lost its fence still let the caller delete
       the pending outbox record, stranding the referred
       account's flags unwritten with no retry left behind. */
    const repairEx = await sfReferralGrantRepairPrep(ownerEmail, rec);
    const outcome = await sfReferralCommit(ownerEmail, lock, '', '', rec, repairEx, referred || null);
    return outcome === 'ok';
  }
  rec.list.push({ email, at: at || Date.now(), counted: false });
  const prep = await sfReferralPrepOrRepair(ownerEmail, rec, code);
  if (prep && prep.grant) rec.grant = prep.grant;
  const out = await sfReferralCommit(ownerEmail, lock, '', '', rec, prep, referred || null);
  return out === 'ok';
}
/* M10 round 4 — pending-attribution queue. Round 3's
   fail-closed lock meant a signup that could not get the lock
   (or lost it mid-flight, or hit a store error during the
   commit) recorded NOTHING: the attribution was silently lost
   even though the account carried referredBy. Now that path
   parks a pending record (sf:ref:pending:<email>; round 5E
   removed its expiry — see sfQueuePendingReferral)
   and the attribution is completed later — by the cron sweep
   or the next drain — through the same fenced commit, so the
   recorded truth is identical to the uncontended path. The
   visitor identity (vhash) is captured at signup time: the
   later processor may run from a different IP entirely. */
function sfRefPendingKey(email) { return 'sf:ref:pending:' + email; }
async function sfQueuePendingReferral(email, code, vhash, legacyVhashes) {
  /* Round 5E (M10): this record is the durable referral OUTBOX
     intent. It is kept until the attribution is committed or
     explicitly rejected — the round-4 30-day expiry is REMOVED
     (an expiring outbox silently lost attributions exactly like
     the failures it was built to survive). SET NX preserves the
     original intent on retries.
     M9 round 7: the queued intent carries the same
     server-derived legacyVhashes the atomic signup commit
     stores (see the signup action) — a referral parked from
     the lock-failure path must not lose the legacy dedupe
     either. */
  try {
    await upstashPipeline([['SET', sfRefPendingKey(email),
      JSON.stringify({ email, code, vhash, legacyVhashes: Array.isArray(legacyVhashes) ? legacyVhashes : [], at: Date.now() }), 'NX']]);
  } catch (e) { /* bookkeeping only — never fails the signup */ }
}
async function sfProcessPendingReferral(email) {
  const out = await upstashPipeline([['GET', sfRefPendingKey(email)]]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return false;
  let p = null;
  try { p = JSON.parse(raw); } catch (e) { p = null; }
  if (!p || !p.code || !p.vhash) {
    try { await upstashPipeline([['DEL', sfRefPendingKey(email)]]); } catch (e) { /* ignore */ }
    return false;
  }
  const u = await sfLoadUser(email);
  if (!u) {
    /* Round 5E (M10): a missing account leaves the outbox
       PENDING — the commit transition must update the referred
       account's fields atomically with the rest, so there is
       nothing safe to record yet; a later drain retries. */
    return false;
  }
  const code = sfSanitizeRefCode(p.code);
  /* M9 round 10 (Marcus spec): the owner resolves through
     the ID index (sfResolveRefOwner) — never by reading the
     index as an email. No index entry at all means the code
     is unknown and the attribution buys nothing (drop, as
     before); an entry that cannot be resolved to its
     canonical verified-ID account (legacy email-only entry
     not yet repaired, missing reverse mapping, mismatched
     record) fails CLOSED: the entry stays PENDING for a
     later drain, when the owner's own activity has repaired
     the index — it is never counted on a guess. A resolved
     owner who IS this account is a self-referral (drop). */
  const oRaw = await upstashPipeline([['GET', sfRefCodeKey(code)]]);
  const oVal = oRaw && oRaw[0] && oRaw[0].result ? String(oRaw[0].result) : '';
  if (!oVal) {
    try { await upstashPipeline([['DEL', sfRefPendingKey(email)]]); } catch (e) { /* ignore */ }
    return false;
  }
  const ownerRes = await sfResolveRefOwner(code);
  if (!ownerRes) return false; /* unresolvable: stay pending, fail closed */
  const ownerEmail = ownerRes.email;
  if (ownerEmail === email) {
    try { await upstashPipeline([['DEL', sfRefPendingKey(email)]]); } catch (e) { /* ignore */ }
    return false;
  }
  /* M9 round 7 (Marcus spec): the dedupe probes run as ONE
     checked pipeline — the canonical marker plus every legacy
     identity stored in the outbox at signup (p.legacyVhashes;
     re-validated here as data: strings only, deduplicated,
     never the canonical hash itself). Round 6 probed ONLY the
     canonical marker, through the unchecked pipeline: a
     legacy-marked visitor whose referral queued was counted
     on drain, and a transient store error read as "no marker"
     with the same result. Now any probe command error or
     malformed result leaves the entry PENDING for a later
     drain. A canonical marker naming THIS account is the only
     idempotent replay; any other canonical marker, or ANY
     stored legacy marker, makes the entry uncounted. Legacy
     probes are read-only — the commit below writes only the
     canonical marker, as before. */
  const legacyHashes = [];
  if (Array.isArray(p.legacyVhashes)) {
    for (const h of p.legacyVhashes) {
      if (typeof h === 'string' && h && h !== p.vhash && !legacyHashes.includes(h)) legacyHashes.push(h);
    }
  }
  const probeKeys = [sfRefVisitorKey(p.vhash)].concat(legacyHashes.map((h) => sfRefVisitorKey(h)));
  const seen = await upstashPipeline(probeKeys.map((k) => ['GET', k]));
  let probeOk = Array.isArray(seen) && seen.length === probeKeys.length;
  if (probeOk) {
    for (const s of seen) {
      if (!s || typeof s !== 'object' || !('result' in s) || s.error) { probeOk = false; break; }
    }
  }
  if (!probeOk) return false; /* store fault: the entry stays pending */
  const prior = seen[0].result ? String(seen[0].result) : '';
  const legacySeen = seen.slice(1).some((s) => !!s.result);
  const replay = prior === email;
  const blocked = !replay && (!!prior || legacySeen);
  const lock = await sfAcquireRefLock(ownerEmail);
  if (!lock) return false; /* leave the entry for a later drain */
  const rec = await sfLoadReferral(ownerEmail);
  if (!rec.code) rec.code = code;
  const prev = rec.list.find((e) => e && e.email === email);
  if (prev) {
    /* Round 5E (M10): the referred account's fields are written
       by the SAME fenced commit (the record JSON is rewritten
       unchanged) — no standalone account save. */
    u.referredBy = code;
    u.refCounted = !!prev.counted;
    /* M10 round 9: the replay commit also carries the grant
       REPAIR prep — if the recorded grant's account reward
       or audit entry is missing, it lands in this same
       fenced transition; a complete state prepares null. */
    const repairPrev = await sfReferralGrantRepairPrep(ownerEmail, rec);
    const outPrev = await sfReferralCommit(ownerEmail, lock, '', '', rec, repairPrev,
      { email, json: JSON.stringify(u) });
    if (outPrev !== 'ok') return false; /* stay queued */
    try { await upstashPipeline([['DEL', sfRefPendingKey(email)]]); } catch (e) { /* ignore */ }
    return true;
  }
  let counted = replay ? true : !blocked;
  if (counted) {
    /* M9 round 9 (Marcus spec): the person-level skip, in the
       pending processor itself — a new account whose VERIFIED
       PRINCIPAL already stands behind a counted entry (a
       different account, email and IP) is recorded UNCOUNTED:
       the attribution truth stands, the reward contribution
       does not. The probe reads the counted entries' accounts
       in checked batches; any store fault releases the lock
       and leaves the entry PENDING rather than guessing (the
       grant-time verified-count dedupe above is the second,
       independent enforcement of the same rule). */
    const pP = sfVerifiedPrincipal(u);
    if (u.emailVerified === true && !pP) {
      /* M9 round 10: a verified account with no principal
         cannot be attributed to a person — recorded
         uncounted (its verified count contribution is
         governed by the same rule in
         sfReferralVerifiedCount). */
      counted = false;
    } else if (pP) {
      const others = rec.list.filter((e) => e && e.counted && e.email && e.email !== email);
      let dup = false;
      try {
        for (let i = 0; i < others.length; i += 100) {
          const batch = others.slice(i, i + 100);
          const outP = await upstashPipeline(batch.map((e) => ['GET', sfUserKey(e.email)]));
          if (!Array.isArray(outP) || outP.length !== batch.length) throw new Error('principal probe failed');
          for (const item of outP) {
            if (!item || item.error) throw new Error('principal probe failed');
            if (!item.result) continue;
            let cu = null;
            try { cu = JSON.parse(item.result); } catch (e) { cu = null; }
            if (cu && sfVerifiedPrincipal(cu) === pP) { dup = true; break; }
          }
          if (dup) break;
        }
      } catch (e) {
        try { await sfCasDel(lock.lockKey, lock.lockTok); } catch (e2) { /* the lock TTL is the backstop */ }
        return false; /* probe fault: the entry stays queued */
      }
      if (dup) counted = false;
    }
  }
  rec.list.push({ email, at: p.at || Date.now(), counted });
  if (counted) rec.count += 1;
  const prep = await sfReferralPrepOrRepair(ownerEmail, rec, code);
  if (prep && prep.grant) rec.grant = prep.grant;
  u.referredBy = code;
  u.refCounted = counted;
  const outcome = await sfReferralCommit(ownerEmail, lock, sfRefVisitorKey(p.vhash), counted && !replay ? email : '', rec, prep,
    { email, json: JSON.stringify(u) });
  if (outcome === 'ok') {
    try { await upstashPipeline([['DEL', sfRefPendingKey(email)]]); } catch (e) { /* ignore */ }
    return true;
  }
  if (outcome === 'dup') {
    /* A concurrent same-visitor signup won the marker between
       our read and the commit; the script wrote nothing.
       Record the attribution as an uncounted entry now — with
       the referred account's fields in that same commit; if
       that cannot land either, stay queued for the next drain
       (which re-derives the same truth from the marker). */
    u.refCounted = false;
    if (await sfReferralAppendUncounted(ownerEmail, code, email, p.at || Date.now(),
      { email, json: JSON.stringify(u) })) {
      try { await upstashPipeline([['DEL', sfRefPendingKey(email)]]); } catch (e) { /* ignore */ }
      return true;
    }
    return false;
  }
  return false; /* fenced / store error: the entry stays queued */
}
/* Lazily mint (or repair) the account's referral code: the code
   lives on the user record AND in the reverse index; both are
   written here so a code can never resolve to two accounts.
   M9 round 10 (Marcus spec): the index stores the owner's
   canonical account ID, never the email. A legacy email entry
   naming THIS account is the migration case — it is repaired
   to the ID here (the account itself, canonically loaded and
   ID-resolved, is the trusted migration source); an entry
   naming anyone else — by ID or by legacy email — is a
   collision and a fresh code is minted instead. */
async function sfEnsureRefCode(u) {
  await sfEnsureAccountId(u);
  if (u.refCode) {
    const out = await upstashPipeline([['GET', sfRefCodeKey(u.refCode)]]);
    const cur = out && out[0] && out[0].result ? String(out[0].result) : '';
    if (cur === String(u.id)) return u.refCode;
    if (cur === u.email) {
      await upstashPipeline([['SET', sfRefCodeKey(u.refCode), String(u.id)]]);
      return u.refCode;
    }
    if (!cur) {
      await upstashPipeline([['SET', sfRefCodeKey(u.refCode), String(u.id)]]);
      return u.refCode;
    }
    /* someone else's code on this record: fall through and mint */
  }
  for (let tries = 0; tries < 5; tries++) {
    const code = sfNewRefCode();
    const out = await upstashPipeline([['GET', sfRefCodeKey(code)]]);
    if (out && out[0] && out[0].result) continue; /* collision: mint another */
    u.refCode = code;
    await upstashPipeline([['SET', sfRefCodeKey(code), String(u.id)]]);
    await sfSaveUser(u);
    const rec = await sfLoadReferral(u.email);
    rec.code = code;
    await sfSaveReferral(u.email, rec);
    return code;
  }
  return u.refCode || '';
}
/* Record a signup's referral attribution on the NEW user record
   (mutates u: referredBy / refCounted) and update the code owner's
   referrals record, granting the milestone reward when it lands.
   Never throws: a referral bookkeeping failure must not fail the
   signup itself. */
async function sfRecordReferral(req, u, rawCode) {
  try {
    const code = sfSanitizeRefCode(rawCode);
    if (!code) return;
    /* M9 round 10: owner resolution goes through the ID
       index like every other path — no email fallback. */
    const ownerRes = await sfResolveRefOwner(code);
    const ownerEmail = ownerRes ? ownerRes.email : '';
    if (!ownerEmail) return; /* unknown/unresolvable code: attribution buys nothing */
    u.referredBy = code;
    if (ownerEmail === u.email) { u.refCounted = false; return; } /* self-referral never counts */
    const vhash = scanGateVisitorHash(req);
    /* M9 (round 3): the visitor identity is the canonical
       scanGateVisitorHash (x-real-ip / last XFF — see the
       helper). Legacy identities are honoured READ-ONLY. A
       marker naming THIS account is a replayed signup:
       attribution stands as recorded, never counted twice.
       M9 round 6 (Marcus spec): the legacy probes are ONLY
       the canonical, reproducible derivations — the canonical
       legacy hash (canonical IP + current UA, the pre-M9
       formula with the validated IP substituted) and the
       store-token hash. The pre-M9 UA-ful hash keyed on the
       era's first-XFF extraction and the round-2 first-XFF
       hash are REMOVED: both are functions of a mutable,
       caller-supplied header, so varying raw first-XFF/UA
       must never change which legacy identities are consulted.
       Bounded policy, stated plainly: historical markers
       recorded under a first-XFF value that differs from the
       canonical IP, or under an unknown historical UA variant,
       CANNOT be reconstructed and carry no dedupe guarantee —
       they fall under the bounded legacy grace/reset policy.
       The canonical IP remains a proxy identity, not a
       person-level guarantee; the canonical vhash is the only
       marker ever written. */
    const legacyHashes = [scanGateCanonicalLegacyVisitorHash(req), scanGateTokenVisitorHash(req)]
      .filter((h, i, a) => h && h !== vhash && a.indexOf(h) === i);
    const seenCmds = [['GET', sfRefVisitorKey(vhash)]].concat(legacyHashes.map((h) => ['GET', sfRefVisitorKey(h)]));
    const seen = await upstashPipeline(seenCmds);
    const prior = seen && seen[0] && seen[0].result ? String(seen[0].result) : '';
    const legacySeen = !!(seen && seen.slice(1).some((s) => s && s.result));
    const replay = prior === u.email;
    const blocked = !replay && (!!prior || legacySeen);
    if (blocked) u.refCounted = false;
    /* M10 (round 4): the lock stays FAIL-CLOSED (round 3), but
       the failure mode changed: round 3 dropped the attribution
       on the floor when the lock could not be acquired — the
       signup succeeded and the referral was silently lost.
       Now every non-committed path parks a pending record
       (sfQueuePendingReferral) that a later drain completes
       through the same fenced commit. And the commit itself is
       ONE script (SF_LUA_REF_COMMIT): marker claim, record
       write, grant account write and audit write land together
       or not at all — round 3's claim-then-save sequence could
       still strand a claimed marker with no record behind it
       when the save failed. The marker no longer carries the
       round-3 2-year TTL (M9): expiry would silently re-open a
       visitor identity to a second count; the identity is a
       hash, and its retention is the price of one-count-per-
       visitor integrity. */
    const lock = await sfAcquireRefLock(ownerEmail);
    if (!lock) {
      if (!replay) {
        u.refCounted = false;
        await sfQueuePendingReferral(u.email, code, vhash, legacyHashes);
      }
      return;
    }
    const rec = await sfLoadReferral(ownerEmail);
    if (!rec.code) rec.code = code;
    const prev = rec.list.find((e) => e && e.email === u.email);
    if (prev) {
      /* Idempotent replay: keep the recorded truth. Round 5E
         (M10): the account fields ride the fenced commit. */
      u.refCounted = !!prev.counted;
      await sfReferralCommit(ownerEmail, lock, '', '', rec, null,
        { email: u.email, json: JSON.stringify(u) });
      return;
    }
    const counted = replay ? true : !blocked;
    rec.list.push({ email: u.email, at: Date.now(), counted });
    if (counted) rec.count += 1;
    u.refCounted = counted;
    /* L4 (round 3): the milestone grant is evaluated on
       VERIFIED counted accounts — the raw count above keeps
       accruing regardless. */
    const prep = await sfReferralPrepOrRepair(ownerEmail, rec, code);
    if (prep && prep.grant) rec.grant = prep.grant;
    const outcome = await sfReferralCommit(ownerEmail, lock, sfRefVisitorKey(vhash),
      counted && !replay ? u.email : '', rec, prep,
      { email: u.email, json: JSON.stringify(u) });
    if (outcome === 'ok') return;
    u.refCounted = false;
    if (outcome === 'dup') {
      /* A same-visitor race claimed the marker between our
         read and the commit — the script wrote nothing. The
         attribution still records, as an uncounted entry,
         under a fresh lock; only if THAT cannot land either
         does the pending queue take it. */
      if (await sfReferralAppendUncounted(ownerEmail, code, u.email, Date.now(),
        { email: u.email, json: JSON.stringify(u) })) return;
    }
    /* 'fenced' (the lock was lost mid-flight) or 'error' (the
       commit's answer was lost): the attribution is NOT
       dropped — it goes to the pending queue, whose processor
       re-derives the counted truth from the marker state. */
    await sfQueuePendingReferral(u.email, code, vhash);
  } catch (e) { /* bookkeeping only — the signup proceeds regardless */ }
}
function sfUserKey(email) { return 'sf:user:' + email; }
function sfSessKey(token) { return 'sf:sess:' + crypto.createHash('sha256').update(String(token)).digest('hex'); }
function sfProfKey(email) { return 'sf:prof:' + email; }
function sfFailKey(email) { return 'sf:fail:' + email; }
function sfNormEmail(v) {
  const e = String(v || '').trim().toLowerCase().slice(0, 120);
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) ? e : null;
}
function sfScrypt(password, salt) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(String(password), salt, 64, (e, dk) => (e ? reject(e) : resolve(dk)));
  });
}
async function sfHashPassword(password) {
  const salt = crypto.randomBytes(16);
  const dk = await sfScrypt(password, salt);
  return salt.toString('hex') + ':' + dk.toString('hex');
}
async function sfCheckPassword(password, stored) {
  const parts = String(stored || '').split(':');
  if (parts.length !== 2) return false;
  const dk = await sfScrypt(password, Buffer.from(parts[0], 'hex'));
  const want = Buffer.from(parts[1], 'hex');
  return dk.length === want.length && crypto.timingSafeEqual(dk, want);
}
function sfAccountView(u) {
  const now = Date.now();
  const trial = (u.trialEnds || 0) > now;
  const paid = !!(u.plan && SF_PLANS[u.plan] && (u.planExpires || 0) > now);
  /* Referral reward (sfRecordReferral): 12 months of Standard-tier
     scans entitlement. It only ever fills the plan slot when no
     paid plan is active — a paying customer's plan and expiry are
     never touched by it — and it is 'standard', never 'premium',
     so the cosmetics gate (plan === 'premium') stays shut. */
  const refReward = (u.refRewardExpires || 0) > now;
  return {
    /* The immutable account id rides along so the owner can read
       his own id from his sfMe answer and provision it as
       SF_OWNER_ACCOUNT_ID (H1 round 2). It is not a credential —
       knowing it grants nothing without the account's session. */
    id: u.id || null,
    email: u.email,
    /* L4: verification state rides the view so the day a mail
       provider is wired, the confirm flow and any gating read
       it from here (see the sfSignup note). */
    emailVerified: !!u.emailVerified,
    plan: paid ? u.plan : (refReward ? 'standard' : (trial ? 'trial' : 'free')),
    /* M1 round 4 residual: the view's own premium/offline flags
       now route through the same provenance rule as every gate
       (sfStubPaid) — round 3 fixed the gates but the view still
       advertised premium/offline for a stub-stamped plan, and
       the client renders plan state (and stamps offline packs)
       from this view. A stub plan still READS as its plan name
       above (diagnostics), it just confers no premium flag. */
    premium: trial || sfStubPaid(u),
    offline: sfStubPaid(u) && u.plan === 'premium',
    addons: { receipt: !!(u.addons && u.addons.receipt && (u.addons.receipt.expires || 0) > now) },
    receiptAddon: SF_ADDONS.receipt.available ? 'buyable' : 'coming',
    trialEnds: u.trialEnds || 0,
    planExpires: paid ? u.planExpires : (refReward ? u.refRewardExpires : 0),
    referralReward: refReward,
    testMode: u.subSource === 'test-stub',
  };
}
/* M1 round 3: payment provenance — ONE rule for every paid
   surface. A plan stamped by the SF_TEST_MODE stub
   (subSource 'test-stub') is a test artifact, never a paying
   customer. Round 2 excluded it from the two cosmetics gates
   only; Marcus found the same stub plan still qualifying
   through the generic helpers (scan-gate entitlement, name
   search, the offline library). sfStubPaid(u) answers "is
   there an ACTIVE paid plan that did NOT come from the
   stub" — every entitlement surface consults it. The signup
   TRIAL is separate: it is a real signup trial, not the
   stub's doing, and surfaces that honour the trial keep
   honouring it; the stub's PLAN never counts anywhere. */
function sfStubPaid(u) {
  return sfPaidProvenance(u) !== null;
}
/* M1 round 9 (Marcus spec): POSITIVE paid provenance — the
   round-3 rule above was NEGATIVE (anything that was not the
   test stub counted as paid), so a plan stamped by any other
   bug, import or hand-edit inherited paid status from the
   mere absence of the stub marker. Now a paid plan counts
   ONLY when its provenance is one of the two real payment
   rails, with the persisted evidence for that rail present
   and well-formed.
   M1 round 10 (Marcus spec): the evidence bar rises again —
   a source label plus a well-formed binding is not proof.
   (a) 'stripe' — the binding must carry the apply path's
       stamped evidence (plan, period end, granting status,
       stamp time) and the account entitlement must agree
       with it exactly (sfStripeEvidenceOk); or
   (b) 'giftcode' — the account-local grant must ALSO match
       the persisted redeemed gift record (sfGiftRecordProof,
       async — sfPaidProof computes it and the synchronous
       helper consumes the validated result).
   Anything else — 'test-stub', trial, expired, an unknown or
   missing source, a malformed grant, a label alone — is NOT
   paid, no matter what plan name or expiry the record
   carries. Every paid surface (sfAccountView's premium/
   offline flags, the scan gate, both cosmetics paths, sfGet)
   consults this one helper through sfStubPaid, and the
   Beauty/cache/scan/account-view call sites run sfPaidProof
   first, so the rule cannot drift between surfaces. */
function sfGiftGrantValid(u) {
  if (!u || typeof u !== 'object') return false;
  const g = u.giftGrant;
  if (!g || typeof g !== 'object' || Array.isArray(g)) return false;
  if (typeof g.code !== 'string' || !g.code) return false;
  if (typeof g.at !== 'number' || !Number.isFinite(g.at) || g.at <= 0) return false;
  if (typeof g.expires !== 'number' || !Number.isFinite(g.expires)) return false;
  /* The grant sfApplyGiftGrantTo stamps always carries
     expires === the account's resulting planExpires; a grant
     that disagrees with the plan slot it supposedly backs is
     not the grant redemption wrote. */
  if (g.expires !== (u.planExpires || 0)) return false;
  return true;
}
/* M1 round 10 (Marcus spec): the Stripe rail requires
   POSITIVE, PERSISTED evidence, not a source label. The
   binding must carry the evidence the H2-validated apply
   path stamps at the moment it applies an active/trialing
   subscription state (sfApplyStripeGrant): the plan it
   applied, the subscription's current period end, the
   granting status and the stamp time — and the account's
   entitlement must AGREE with that evidence (same plan,
   expiry exactly the stamped period end). Missing or null
   u.stripe, a missing/malformed subscription id, a plan or
   expiry mismatch, a non-granting stamped status, or a
   source label alone all fail closed. */
function sfStripeEvidenceOk(u) {
  const st = u.stripe;
  if (!st || typeof st !== 'object' || Array.isArray(st)) return false;
  if (typeof st.subscription !== 'string' || !/^sub_[A-Za-z0-9_]{6,}$/.test(st.subscription)) return false;
  if (st.plan !== u.plan) return false;
  if (st.status !== 'active' && st.status !== 'trialing') return false;
  if (!Number.isInteger(st.periodEnd) || st.periodEnd <= 0) return false;
  if ((u.planExpires || 0) !== st.periodEnd * 1000) return false;
  if (typeof st.validatedAt !== 'number' || !Number.isFinite(st.validatedAt) || st.validatedAt <= 0) return false;
  return true;
}
/* M1 round 10 (Marcus spec): the gift rail requires the
   PERSISTED REDEEMED RECORD, not a self-consistent
   account-local grant. The record at sf:giftcode:<code> must
   be finalized (a string usedBy naming THIS account's email),
   its redemption anchor must equal the account grant's
   anchor, its plan must equal the account plan, and the
   account grant's expiry must cover the record's full term
   (anchor + months — sfApplyGiftGrantTo's max() semantics
   may extend it, never shorten it). A missing, unredeemed,
   mismatched or malformed record is no proof at all. A store
   read failure is no proof either (fail closed). */
async function sfGiftRecordProof(u) {
  if (!sfGiftGrantValid(u)) return false;
  let raw = null;
  try {
    const out = await sfPipeStrict([['GET', sfGiftCodeKey(u.giftGrant.code)]]);
    raw = out[0].result;
  } catch (e) { return false; }
  if (!raw) return false;
  let rec = null;
  try { rec = JSON.parse(raw); } catch (e) { return false; }
  if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return false;
  if (typeof rec.usedBy !== 'string' || !rec.usedBy || rec.usedBy !== u.email) return false;
  if (rec.usedAt !== u.giftGrant.at) return false;
  if (rec.plan !== u.plan) return false;
  if (typeof rec.months !== 'number' || !Number.isFinite(rec.months) || rec.months <= 0) return false;
  if (typeof rec.created !== 'number' || !Number.isFinite(rec.created) || rec.created <= 0 || rec.created > rec.usedAt) return false;
  if (u.giftGrant.expires < rec.usedAt + Math.round(SF_YEAR_MS * rec.months / 12)) return false;
  return true;
}
/* The validated proof result for THIS request's account
   object. It lives under a Symbol key: JSON.stringify (the
   account save path) never serializes it, stored account
   JSON can never inject it, and it dies with the request's
   object. sfPaidProof computes it; the synchronous
   sfPaidProvenance consumes it for the gift rail. */
const SF_PAID_PROOF = Symbol('sfPaidProof');
async function sfPaidProof(u) {
  if (!u || typeof u !== 'object' || Array.isArray(u)) return null;
  let rail = sfPaidProvenance(u);
  if (!rail && u.subSource === 'giftcode' && (await sfGiftRecordProof(u))) rail = 'giftcode';
  try { u[SF_PAID_PROOF] = rail; } catch (e) { /* a frozen object cannot carry it; the return value still serves the caller */ }
  return rail;
}
function sfPaidProvenance(u) {
  if (!u || typeof u !== 'object' || Array.isArray(u)) return null;
  if (!u.plan || !SF_PLANS[u.plan] || !((u.planExpires || 0) > Date.now())) return null;
  if (u.subSource === 'stripe') {
    return sfStripeEvidenceOk(u) ? 'stripe' : null;
  }
  if (u.subSource === 'giftcode') {
    /* Round 10: a self-consistent account-local grant is NOT
       sufficient — the rail counts only when sfPaidProof has
       validated the persisted redeemed record for this
       request and left its result on the account object. */
    return (sfGiftGrantValid(u) && u[SF_PAID_PROOF] === 'giftcode') ? 'giftcode' : null;
  }
  return null;
}
/* M1 round 9 (Marcus spec): the OWNER100 exception, retained
   by the owner's explicit decision, as a NAMED owner-override
   path — deliberately separate from sfPaidProvenance so it
   can never become the general paid rule. It applies ONLY
   when the presented code is OWNER100 AND the session's
   account IS the pinned owner account (sfIsOwnerAccount:
   the immutable account id against SF_OWNER_ACCOUNT_ID, no
   email fallback). An OWNER100 string in any other field, on
   any other account, or without the owner's own session
   confers nothing, here or anywhere else. */
function sfOwnerOverrideApplies(u, promo) {
  return !!(u && String(promo || '').trim().toUpperCase() === 'OWNER100' && sfIsOwnerAccount(u));
}
async function sfLoadUser(email) {
  const out = await upstashPipeline([['GET', sfUserKey(email)]]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return null;
  try { const u = JSON.parse(raw); return (u && typeof u === 'object') ? u : null; } catch (e) { return null; }
}
/* H1/H2 round 6 (Marcus spec): STRICT pipeline validation for
   payment-mutation persistence. upstashPipeline checks only
   the HTTP status — an HTTP-200 reply can still carry a
   per-command {error} entry, and round 5's account saves,
   webhook markers and claim writes never looked: a failed
   SET could masquerade as a persisted account (H1's stale
   record behind a claim-ID view; H2's done marker behind an
   unapplied renewal). sfPipeStrict inspects EVERY result:
   the reply must be an array of the expected length, every
   entry a result object with no error and a present result.
   Anything else throws — callers on payment paths treat that
   as "not persisted" and stay retryable. */
async function sfPipeStrict(cmds) {
  const out = await upstashPipeline(cmds);
  if (!Array.isArray(out) || out.length !== cmds.length) {
    throw new Error('store reply malformed');
  }
  for (const item of out) {
    /* M3 round 8 (Marcus spec): the per-command error check is
       PRESENCE, not truthiness — an entry that carries an own
       `error` property at all is a failed command, even when
       the property's value is null/false/0/'' (a store or proxy
       that serializes a failure with a falsy payload must not
       read as success). Round 7's `item.error ||` let exactly
       those entries through as if the command had run. The
       `result` presence check is likewise an OWN-property
       check, so an inherited or absent field cannot pass. */
    if (!item || typeof item !== 'object'
        || Object.prototype.hasOwnProperty.call(item, 'error')
        || !Object.prototype.hasOwnProperty.call(item, 'result')) {
      throw new Error('store command failed: ' + String((item && item.error) || 'malformed result'));
    }
  }
  return out;
}
/* A single SET whose acknowledgement must be exactly 'OK':
   returns the result on success, throws on any other shape. */
async function sfSetStrict(key, value, extra) {
  const cmd = ['SET', key, value].concat(extra || []);
  const out = await sfPipeStrict([cmd]);
  if (out[0].result !== 'OK') throw new Error('store SET not acknowledged for ' + key);
  return out[0].result;
}
async function sfSaveUser(u) {
  /* H1 round 6: the account SET is validated — a per-command
     error, a malformed reply or a non-OK acknowledgement
     THROWS, so no caller can proceed on an account view whose
     persistence was never confirmed. HTTP success alone is
     not a save. */
  await sfSetStrict(sfUserKey(u.email), JSON.stringify(u));
}
async function sfNewSession(email) {
  const token = crypto.randomBytes(32).toString('base64url');
  /* Round 5E (L5): every session also carries a random CSRF
     token, stored under the session-hash key with the SAME TTL
     — it is bound to this session, dies with it, and is the
     only CSRF state there is. */
  const csrf = crypto.randomBytes(32).toString('base64url');
  await upstashPipeline([
    ['SET', sfSessKey(token), email, 'EX', String(SF_SESSION_TTL_S)],
    ['SET', sfSessKey(token) + ':csrf', csrf, 'EX', String(SF_SESSION_TTL_S)],
  ]);
  return token;
}
/* ---- Round 5E (L5, Marcus spec): cookie sessions + CSRF ----
   The session bearer now travels ONLY in an
   `__Host-sf_session` cookie (HttpOnly, Secure, SameSite=Lax,
   Path=/, Max-Age=604800, no Domain) — JSON responses never
   carry the raw bearer any more. The Redis record is unchanged
   (random session id, hashed key). Authenticated actions
   resolve their session EXCLUSIVELY from the cookie through
   sfCookieSessionToken; a token supplied in the request body
   is ignored for every normal action (the one exception is
   the narrowly scoped sfSessionMigrate, which accepts the
   legacy bearer exactly once to rotate it). Cookie-authenticated
   POST mutations additionally require an exact configured
   Origin (SF_ALLOWED_ORIGINS, comma-separated; default
   https://scanthisitem.com) and the session's CSRF token in
   the X-SF-CSRF header, compared in constant time. */
function sfSessionCookieHeader(token, maxAgeSec) {
  /* L5 round 7 (Marcus spec, optional cleanup taken): a
     caller that KNOWS a shorter remaining lifetime (session
     migration) caps the cookie's Max-Age at it — floored,
     never rounded up — so the browser cookie cannot outlive
     the server-side authorization it mirrors. */
  const age = (typeof maxAgeSec === 'number' && Number.isFinite(maxAgeSec) && maxAgeSec >= 0)
    ? Math.floor(maxAgeSec) : SF_SESSION_TTL_S;
  return '__Host-sf_session=' + token + '; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=' + String(age);
}
function sfExpireSessionCookieHeader() {
  return '__Host-sf_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0';
}
function sfSetSessionCookie(res, token, maxAgeSec) {
  try { res.setHeader('Set-Cookie', sfSessionCookieHeader(token, maxAgeSec)); } catch (e) { /* header sink unavailable */ }
}
function sfCookieSessionToken(req) {
  const raw = String((req && req.headers && req.headers.cookie) || '');
  if (!raw) return '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    if (part.slice(0, i).trim() === '__Host-sf_session') {
      const v = part.slice(i + 1).trim();
      return v.length >= 20 ? v : '';
    }
  }
  return '';
}
function sfAllowedOrigins() {
  const list = String(process.env.SF_ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  return list.length ? list : ['https://scanthisitem.com'];
}
function sfOriginOk(req) {
  const origin = String((req && req.headers && req.headers.origin) || '').trim();
  return !!origin && sfAllowedOrigins().indexOf(origin) !== -1;
}
async function sfSessionCsrf(token) {
  if (!token) return '';
  const out = await upstashPipeline([['GET', sfSessKey(token) + ':csrf']]);
  return out && out[0] && out[0].result ? String(out[0].result) : '';
}
async function sfCsrfOk(req, token) {
  const want = await sfSessionCsrf(token);
  const given = String((req && req.headers && req.headers['x-sf-csrf']) || '');
  if (!want || !given) return false;
  const a = Buffer.from(given), b = Buffer.from(want);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
/* Issue a session for an authenticated account: Redis record +
   CSRF state + the __Host- cookie on the response. Returns the
   CSRF token (the only session material a JSON response may
   carry). */
async function sfIssueSession(res, email) {
  const token = await sfNewSession(email);
  sfSetSessionCookie(res, token);
  return sfSessionCsrf(token);
}
/* ---- Round 5E (L4, Marcus spec): mail + challenge adapters ----
   Both providers sit behind an ADAPTER SEAM — this router does
   not invent a live provider integration:
   - Mail: when SF_MAIL_WEBHOOK_URL is configured, the adapter
     delivers {to, kind, token} to it (with SF_MAIL_API_KEY as a
     Bearer credential when set). When NO provider is configured
     the adapter is a no-op: the verification token's HASH is
     already recorded server-side (sf:verify:<email>), delivery
     simply does not happen, and local tests complete the flow
     through a fake webhook endpoint that captures the token.
   - Challenge: when SF_CHALLENGE_VERIFY_URL is configured, the
     adapter posts {secret, token, ip} to it and requires a
     {success:true} answer. In the local TEST posture only
     (SF_RUNTIME_ENV=test AND SF_CHALLENGE_FAKE=1) the seam's
     fake verifier accepts exactly the token 'test-challenge-ok'
     — the suites' fixture. In every other posture an
     unconfigured or unavailable challenge FAILS CLOSED. */
async function sfMailSendVerification(email, token, kind) {
  const url = String(process.env.SF_MAIL_WEBHOOK_URL || '').trim();
  if (!url) return false;
  try {
    const headers = { 'Content-Type': 'application/json' };
    const key = String(process.env.SF_MAIL_API_KEY || '');
    if (key) headers.Authorization = 'Bearer ' + key;
    const r = await fetch(url, {
      method: 'POST', headers,
      body: JSON.stringify({ to: email, kind: kind || 'verify-email', token }),
    });
    return !!(r && r.ok);
  } catch (e) { return false; }
}
async function sfChallengeVerify(req, body) {
  const token = String((body && (body.challengeToken || body.challenge)) || '');
  const url = String(process.env.SF_CHALLENGE_VERIFY_URL || '').trim();
  if (url) {
    try {
      const r = await fetch(url, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret: String(process.env.SF_CHALLENGE_SECRET || ''), token, ip: sfReqIp(req) }),
      });
      const d = r && r.ok ? await r.json() : null;
      return !!(d && d.success === true);
    } catch (e) { return false; }
  }
  if (String(process.env.SF_RUNTIME_ENV || '').trim().toLowerCase() === 'test'
      && String(process.env.SF_CHALLENGE_FAKE || '') === '1') {
    return token === 'test-challenge-ok';
  }
  return false;
}
/* ---- Round 5E (L4): email-verification lifecycle ----
   A pending signup stores ONLY the token's hash at
   sf:verify:<email> = {h, exp, sentAt}; the plaintext token
   exists solely in the mail adapter's delivery. Tokens expire
   after SF_VERIFY_TTL_MS, are single-use (consumed atomically
   by SF_LUA_VERIFY_CONSUME), and a resend overwrites — and so
   invalidates — the prior token. Verification state is NEVER
   accepted from the client: the flag is set only by the
   consume transition. */
const SF_VERIFY_TTL_MS = 24 * 3600 * 1000;
const SF_VERIFY_RESEND_MIN_MS = 60 * 1000;
function sfVerifyKey(email) { return 'sf:verify:' + email; }
function sfTokenHash(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}
async function sfStartVerification(email) {
  const token = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  await upstashPipeline([['SET', sfVerifyKey(email),
    JSON.stringify({ h: sfTokenHash(token), exp: now + SF_VERIFY_TTL_MS, sentAt: now }),
    'EX', String(Math.ceil(SF_VERIFY_TTL_MS / 1000) + 3600)]]);
  /* L4 round 6 (Marcus spec): the delivery result is part of
     the return value — callers must never claim "sent" when
     the mail adapter said no. The token RECORD is stored
     either way, so a later resend (once mail works) verifies
     against a fresh token as usual. */
  const delivered = await sfMailSendVerification(email, token);
  return { token, delivered };
}
/* L4 round 6 (Marcus spec): the LEGACY GRANDFATHERING policy,
   explicit and recorded — this predicate is the ONLY place it
   lives. Accounts created before the verification lifecycle
   have NO emailVerified field. POLICY: a missing flag is
   legacy-grandfathered (sign-in allowed); only an explicit
   false is pending verification; new signups are never
   grandfathered (always created emailVerified:false). The
   strict alternative — every account must verify before
   sign-in — was considered and NOT chosen: it would lock out
   pre-lifecycle accounts until re-verification for no
   measured abuse, and Tom's own check (Dec 5) is that no
   accounts beyond his exist yet. A missing flag is therefore
   NOT "silently equated with verified": it is a named,
   tested policy decision, and grandfathered accounts keep a
   working voluntary verify route via sfResendVerification. */
function sfSigninAllowedByVerification(u) {
  return !!u && u.emailVerified !== false;
}
async function sfSessionUser(token) {
  if (!token || typeof token !== 'string' || token.length < 20) return null;
  const out = await upstashPipeline([['GET', sfSessKey(token)]]);
  const email = out && out[0] && out[0].result ? String(out[0].result) : null;
  if (!email) return null;
  const u = await sfLoadUser(email);
  if (!u) return null;
  /* H1 round 5: EVERY authenticated resolution passes through
     the sole claim resolver — not just id-less records — so a
     record whose stored id disagrees with the canonical claim
     is reconciled to the claim before anything (OWNER100
     included) reads its id. A resolution failure throws: the
     caller answers a retriable error rather than a view built
     on an unconfirmed id. */
  await sfEnsureAccountId(u);
  return u;
}
function sfSanitizeProfiles(list) {
  const out = [];
  if (Array.isArray(list)) {
    list.slice(0, 3).forEach((p) => {
      if (!p) return;
      const al = Array.isArray(p.allergens) ? p.allergens.filter((a) => SF_ALLERGEN_NAMES.indexOf(a) !== -1) : [];
      out.push({ name: String(p.name || '').slice(0, 24), allergens: al });
    });
  }
  while (out.length < 3) out.push({ name: '', allergens: [] });
  return out;
}
/* Walk the whole trusted sf:prod2:<kind>:* keyspace (small —
   hundreds of records) and return [{code, rec}] for records
   that pass the provenance check (sfTrustedRecord — M4 round
   2: unmarked or legacy records never surface here either). */
async function sfScanLibrary(kind) {
  /* M4 round 6 (Marcus spec): complete-or-fail. Round 5
     silently returned after 20 SCAN pages or 1,000 accepted
     records and the caller SIGNED that partial set as a
     complete pack; malformed SCAN/MGET replies were smoothed
     into early exits the same way. Now the walk runs until
     the cursor is EXHAUSTED, every SCAN result shape and every
     MGET result is validated, and any failure throws — the
     pack issuer (sfLibrary) fails closed on the throw and no
     partial library is ever signed or returned. */
  const out = [];
  const prefix = 'sf:prod2:' + kind + ':';
  let cursor = '0';
  for (;;) {
    const res = await upstashPipeline([['SCAN', cursor, 'MATCH', prefix + '*', 'COUNT', '200']]);
    const item = res && res[0];
    if (!item || item.error || !Array.isArray(item.result) || item.result.length !== 2
        || !Array.isArray(item.result[1])) {
      throw new Error('library scan failed: malformed SCAN reply');
    }
    cursor = String(item.result[0]);
    const keys = item.result[1];
    for (const k of keys) {
      if (typeof k !== 'string') throw new Error('library scan failed: malformed SCAN key');
    }
    if (keys.length) {
      const got = await upstashPipeline([['MGET'].concat(keys)]);
      const mItem = got && got[0];
      if (!mItem || mItem.error || !Array.isArray(mItem.result) || mItem.result.length !== keys.length) {
        throw new Error('library scan failed: malformed MGET reply');
      }
      const vals = mItem.result;
      keys.forEach((k, j) => {
        const rec = sfTrustedRecord(vals[j]);
        if (rec) out.push({ code: k.slice(prefix.length), rec });
      });
    }
    if (cursor === '0') break;
  }
  return out;
}

/* ---- Audit fixes (Marcus review, Dec 5, 2026) — shared helpers ----
   H1 (round 2): OWNER100 is honoured ONLY for a session whose
   account IS the owner account, identified by the immutable
   account id stamped at signup (u.id), pinned server-side in env
   SF_OWNER_ACCOUNT_ID. Round 1 keyed the gate on the account's
   EMAIL (an allowlist with the owner's address as the default) —
   Marcus reproduced the hole: signup never verifies email
   ownership, so anyone could register the owner's address on a
   fresh store and inherit the gate. An email string is not an
   identity; the pinned id is. The pin has NO default and no
   email fallback: until SF_OWNER_ACCOUNT_ID is provisioned (the
   owner reads his account id from his own sfMe answer and sets
   it in the server env), OWNER100 buys nothing for anyone —
   fail closed. The code string alone buys nothing anywhere.
   H2: Stripe state is reconciled from Stripe itself — a webhook
   (sfWebhookHandler below) applies renewal events, and
   sfReconcileStripeUser re-reads the subscription whenever a
   payer's stored entitlement is expired or near expiry, so access
   tracks the subscription even before the webhook is configured.
   M3: FOUNDING100 is a per-redeemer 12-month grant, stamped per
   account (u.founding100At) or per anonymous visitor
   (sf:promo:founding100:v:<vhash>) — see sfFounding100State;
   before this fix the code never expired server-side, and the
   round-1 global campaign clock has been replaced. */
function sfOwnerAccountId() {
  return String(process.env.SF_OWNER_ACCOUNT_ID || '').trim();
}
/* True only when this account record IS the pinned owner account.
   Deliberately NOT email-based (see the H1 note above). */
function sfIsOwnerAccount(u) {
  const pin = sfOwnerAccountId();
  return !!(u && pin && u.id && String(u.id) === pin);
}
/* The session user behind a gate payload, but ONLY when that
   account is the owner's — the one shape in which OWNER100 counts. */
async function sfOwnerSessionUser(p) {
  const token = p && p.token;
  if (!token || typeof token !== 'string' || token.length < 20) return null;
  const u = await sfSessionUser(token);
  return (u && sfIsOwnerAccount(u)) ? u : null;
}
/* Resolve the immutable account id — the SOLE resolver used
   during authenticated account resolution (H1 round 5, Marcus
   spec). The Redis claim sf:userid:<email> is CANONICAL for
   every record, id-less or already-ID-bearing alike:
   1. SET NX the claim with the record's existing id (or a
      freshly generated candidate when it has none);
   2. READ the claim back — its value is the winner, even when
      it differs from the record's id (a seeded mismatch
      reconciles TO the claim, never the other way round);
   3. only then persist the account carrying the winner, and
      return it only after that save succeeds.
   Failure rules (integrity over availability):
   - an ambiguous SET NX (it may have committed while reporting
     an error) still falls through to the read;
   - if the read fails or yields no value, this THROWS a
     retriable error — no local candidate is assigned, returned
     or saved, so no unconfirmed id can ever reach a view or
     the OWNER100 check;
   - if the save fails, the error propagates and the claim is
     left intact, so a later request heals the record from the
     same winner. */
async function sfEnsureAccountId(u) {
  if (!u || !u.email) throw new Error('account id resolution needs an account record');
  const idKey = 'sf:userid:' + u.email;
  const candidate = u.id ? String(u.id) : crypto.randomUUID();
  try {
    await upstashPipeline([['SET', idKey, candidate, 'NX']]);
  } catch (e) { /* ambiguous outcome — the read below is the authority */ }
  let winner = '';
  try {
    const out = await upstashPipeline([['GET', idKey]]);
    winner = out && out[0] && out[0].result ? String(out[0].result) : '';
  } catch (e) { winner = ''; }
  if (!winner) throw new Error('account id claim unresolved — retriable');
  /* H1 round 6 (Marcus spec): persist the RESOLVED copy first
     and only then let the caller's record adopt the winner.
     A failed persistence (sfSaveUser now validates its SET
     acknowledgement and throws) must not expose an uncommitted
     account view: the caller's `u` keeps its prior id, the
     canonical claim stays intact, and a retry heals the stale
     record from the same winner. */
  const resolved = Object.assign({}, u, { id: winner });
  await sfSaveUser(resolved);
  u.id = winner;
  /* M9 round 10 (Marcus spec): the REVERSE id index —
     sf:acctid:<id> resolves a canonical account ID back to
     its account. The referral-code index now stores owner
     IDs (never emails), and every owner resolution walks
     ID → this index → the canonical account record, which
     must still carry the same ID. A reverse entry naming a
     DIFFERENT account for this ID is a contested identity:
     fail closed rather than guess. */
  const revKey = 'sf:acctid:' + winner;
  const revOut = await upstashPipeline([['GET', revKey]]);
  const revCur = revOut && revOut[0] && revOut[0].result ? String(revOut[0].result) : '';
  if (revCur && revCur !== u.email) throw new Error('account id reverse claim contested — retriable');
  if (!revCur) await upstashPipeline([['SET', revKey, u.email]]);
  return u;
}
function sfAcctIdKey(id) { return 'sf:acctid:' + String(id || ''); }
/* Client IP for rate limits and the visitor hash. The FIRST
   x-forwarded-for value is caller-controlled and must never be
   trusted (M9/L4): on the deployed topology (Vercel) the edge
   sets x-real-ip itself, and appends the connecting IP as the
   LAST x-forwarded-for entry — so x-real-ip wins, then the last
   XFF entry, then the socket address. */
/* Round 5E (L4, Marcus spec): the canonical client-IP helper.
   Forwarding headers are trusted ONLY when the immediate socket
   peer is a configured trusted proxy. Configuration:
   SF_TRUSTED_PROXIES is a comma-separated list of IP literals
   and/or CIDR ranges (v4 or v6) naming the proxy hops in front
   of this process (e.g. the platform edge). When the peer is
   trusted, the X-Forwarded-For chain is walked RIGHT-TO-LEFT
   skipping trusted hops — the first untrusted hop is the
   client; if every hop is trusted, the leftmost entry is the
   client. X-Real-IP is honoured only from a trusted peer and
   only when no XFF chain is present. Every candidate is
   validated and normalized as an IP literal (an IPv4-mapped
   IPv6 address collapses to its IPv4 form); malformed entries
   are dropped, and malformed/missing data falls back to the
   socket peer. From an UNTRUSTED peer, forwarding headers are
   ignored entirely: a spoofed header can never change the
   identity any source limiter (scan gate, referral, founding,
   auth buckets — all of which resolve through this helper)
   attributes a request to. */
function sfNormIpLiteral(v) {
  let s = String(v || '').trim();
  if (!s) return '';
  if (s.toLowerCase().startsWith('::ffff:')) s = s.slice(7);
  return net.isIP(s) ? s : '';
}
function sfIpToBigInt(ip) {
  if (net.isIPv4(ip)) {
    return ip.split('.').reduce((a, p) => (a << 8n) + BigInt(parseInt(p, 10)), 0n);
  }
  let s = ip.toLowerCase();
  if (s.includes('::')) {
    const halves = s.split('::');
    const left = halves[0] ? halves[0].split(':') : [];
    const right = halves[1] ? halves[1].split(':') : [];
    const missing = 8 - left.length - right.length;
    const parts = left.concat(Array(Math.max(0, missing)).fill('0'), right);
    return parts.reduce((a, p) => (a << 16n) + BigInt(parseInt(p || '0', 16) || 0), 0n);
  }
  return s.split(':').reduce((a, p) => (a << 16n) + BigInt(parseInt(p || '0', 16) || 0), 0n);
}
function sfIpInCidr(ip, cidr) {
  const c = String(cidr || '').trim();
  if (!c) return false;
  if (!c.includes('/')) return sfNormIpLiteral(c) === ip;
  const parts = c.split('/');
  const base = sfNormIpLiteral(parts[0]);
  const bits = parseInt(parts[1], 10);
  if (!base || Number.isNaN(bits)) return false;
  if (net.isIPv4(base) !== net.isIPv4(ip)) return false;
  const total = net.isIPv4(base) ? 32 : 128;
  if (bits < 0 || bits > total) return false;
  if (bits === 0) return true;
  const shift = BigInt(total - bits);
  return (sfIpToBigInt(base) >> shift) === (sfIpToBigInt(ip) >> shift);
}
function sfTrustedProxies() {
  return String(process.env.SF_TRUSTED_PROXIES || '').split(',').map((s) => s.trim()).filter(Boolean);
}
function sfIsTrustedProxy(ip) {
  if (!ip) return false;
  return sfTrustedProxies().some((c) => sfIpInCidr(ip, c));
}
function sfReqIp(req) {
  const h = (req && req.headers) || {};
  const peer = sfNormIpLiteral(req && req.socket && req.socket.remoteAddress);
  if (!peer) return '';
  if (!sfIsTrustedProxy(peer)) return peer;
  const xff = String(h['x-forwarded-for'] || '').split(',')
    .map((s) => sfNormIpLiteral(s)).filter(Boolean);
  if (xff.length) {
    const chain = xff.concat([peer]);
    for (let i = chain.length - 1; i >= 0; i--) {
      if (!sfIsTrustedProxy(chain[i])) return chain[i];
    }
    return chain[0];
  }
  const real = sfNormIpLiteral(h['x-real-ip']);
  if (real) return real;
  return peer;
}
/* Fixed-window per-IP rate limit (M1/L4): INCR-first so parallel
   bursts count atomically. The window is FIXED, not sliding, and
   (round 3) the increment and its expiry are ONE atomic script
   (sfIncrWindow): round 2 set the EXPIRE as a separate
   best-effort command whose swallowed failure could strand a
   counter forever — Marcus's M12 residual. A counter found
   without a TTL self-heals on the next hit. Returns true when
   the caller is OVER the limit for this window. */
async function sfRateHitKey(keyMaterial, bucket, limit, windowSec) {
  const key = 'sf:rl:' + bucket + ':' + crypto.createHash('sha256').update(String(keyMaterial)).digest('hex');
  const n = await sfIncrWindow(key, windowSec);
  return n > limit;
}
async function sfRateHit(req, bucket, limit, windowSec) {
  return sfRateHitKey(sfReqIp(req), bucket, limit, windowSec);
}
/* M3 (audit, Dec 5, 2026 — round 2 rework): FOUNDING100 is a
   PER-REDEEMER grant — 12 months from the moment THAT identity
   first redeems it, exactly as the client copy has always
   promised ("12 months from redemption"). Round 1 stamped one
   GLOBAL first-use time, so a late redeemer inherited whatever
   was left of somebody else's year, and the gate never
   consulted the account's own stamp. Now the grant binds to
   the strongest identity on the request:
   - a signed-in account: u.founding100At, stamped once (at
     sfRedeemCode redemption or first gated use) and never
     moved — re-entry cannot refresh it;
   - an anonymous visitor: a grant record keyed by the same
     visitor hash as the free-scan counter
     (sf:promo:founding100:v:<vhash>), stamped atomically
     (SET NX + re-read, so parallel first uses share one stamp).
   The old global key sf:promo:founding100:first is no longer
   read anywhere. */
function sfFounding100GrantKey(vhash) { return 'sf:promo:founding100:v:' + vhash; }
function sfFounding100TombKey(vhash) { return 'sf:promo:founding100:seen:' + vhash; }
/* The visitor hashes under which a FOUNDING100 stamp may
   already exist for this request: the canonical hash's own
   eras plus the reproducible legacy derivations (M3 round 5 —
   the canonical-IP legacy formula joins the first-XFF and
   store-token eras). All are READ-ONLY candidates here; only
   the canonical grant/tombstone keys are ever written. */
function sfFounding100LegacyHashes(req) {
  const canon = scanGateVisitorHash(req);
  const out = [];
  for (const h of [scanGateFirstXffVisitorHash(req), scanGateTokenVisitorHash(req), scanGateCanonicalLegacyVisitorHash(req)]) {
    if (h && h !== canon && !out.includes(h)) out.push(h);
  }
  return out;
}
async function sfFounding100VisitorStamp(vhash, req) {
  const key = sfFounding100GrantKey(vhash);
  const tombKey = sfFounding100TombKey(vhash);
  /* M3 round 5 — read the canonical AND every applicable
     legacy grant stamp AND tombstone BEFORE finalizing
     state, and take the EARLIEST valid positive timestamp:
     an identity switch (or a partially migrated record) can
     neither extend nor restart anyone's year. */
  const hashes = req ? sfFounding100LegacyHashes(req) : [];
  const cmds = [['GET', key], ['GET', tombKey]];
  for (const h of hashes) { cmds.push(['GET', sfFounding100GrantKey(h)]); cmds.push(['GET', sfFounding100TombKey(h)]); }
  /* M3 round 7 (Marcus spec): the anchor reads are validated
     STRICTLY before any timestamp is selected. Round 6 fed the
     raw pipeline into parseInt-and-skip: a per-command error,
     a short/missing reply or a malformed stored value was
     silently ignored, and when nothing readable remained the
     resolver substituted Date.now() — an unreadable historical
     anchor became a FRESH promo year. Now sfPipeStrict throws
     on a short/missing/malformed reply or any per-command
     error; null is the ONLY absent value; a present value must
     parse strictly as a safe positive integer timestamp
     (integer number, or a pure-digit string) — anything else
     throws. The error propagates to the scan handler's
     retryable unavailable response; no grant or tombstone is
     written on uncertainty, and the Lua minimum transition
     below remains the sole canonical writer. */
  const out = await sfPipeStrict(cmds);
  let first = 0;
  for (let i = 0; i < cmds.length; i++) {
    const v = out[i].result;
    /* M3 round 8 (Marcus spec): ONLY a Redis null is absent.
       Round 7 also skipped `undefined` — a reply entry whose
       result is undefined (a malformed store/proxy payload)
       was treated as "no stamp exists" and the resolver went
       on to mint a FRESH anchor from Date.now(). Now undefined
       falls into the strict parse below and throws, like every
       other malformed value. */
    if (v === null) continue;
    let n = NaN;
    if (typeof v === 'number' && Number.isSafeInteger(v)) n = v;
    else if (typeof v === 'string' && /^[0-9]+$/.test(v) && Number.isSafeInteger(Number(v))) n = Number(v);
    if (!(n > 0)) throw new Error('founding anchor: malformed stored timestamp');
    if (!first || n < first) first = n;
  }
  if (!first) first = Date.now();
  /* Atomically persist that anchor to the canonical grant
     AND tombstone (SF_LUA_FOUNDING_ANCHOR: a min transition,
     so repeated/concurrent requests converge to the earliest
     and never move it later). The tombstone write carries NO
     TTL (round 5 removes the round-4 10-year TTL): the
     minimal timestamp persists, so the same identity can
     never be re-granted a fresh year by waiting out a
     retention window. No raw IP is stored — keys are visitor
     hashes, values are the timestamp alone.
     M3 round 6 (Marcus spec): the Lua min-transition is the
     ONLY canonical write of grant + tombstone. Round 5's
     catch-and-direct-SET fallback wrote the locally-read
     `first` with separate SETs after an EVAL failure — two
     non-atomic writes of a possibly stale read, which could
     move the anchor LATER than an earlier committed one and
     split grant from tombstone. Now an EVAL failure
     PROPAGATES as a retryable gate error, and a missing,
     non-numeric or non-positive result throws; nothing is
     written separately after a failure. */
  const r = await sfEval(SF_LUA_FOUNDING_ANCHOR, [key, tombKey], [first]);
  const anchored = parseInt(r, 10);
  if (Number.isNaN(anchored) || anchored <= 0) {
    throw new Error('founding anchor: malformed script result');
  }
  return anchored;
}
/* FOUNDING100 state for one request: {state:'active'|'expired',
   first, expires} | null (no launch promo presented). Stamps
   the identity's grant on first use as a side effect. Round 4
   (M3): the gate surfaces `expires` to the page so the client
   renders the SERVER's grant expiry for anonymous redeemers
   too, instead of computing a local calendar-month date from
   the device clock. */
async function sfFounding100Info(p, req) {
  const promo = String((p && p.promo) || '').trim().toUpperCase().slice(0, 40);
  if (!promo || !SCAN_GATE_PROMOS[promo]) return null;
  const token = p && p.token;
  if (token && typeof token === 'string' && token.length >= 20) {
    const u = await sfSessionUser(token);
    if (u) {
      if (!u.founding100At) {
        u.founding100At = Date.now();
        await sfSaveUser(u);
      }
      const first = u.founding100At;
      return { state: Date.now() < first + SF_YEAR_MS ? 'active' : 'expired', first, expires: first + SF_YEAR_MS };
    }
  }
  /* The stamp resolver has already read the canonical and
     every applicable legacy grant/tombstone, selected the
     earliest valid anchor and persisted it to the canonical
     records (M3 round 5) — `first` IS that earliest anchor,
     and the expiry is exactly one server year after it. */
  const first = await sfFounding100VisitorStamp(scanGateVisitorHash(req), req);
  return { state: Date.now() < first + SF_YEAR_MS ? 'active' : 'expired', first, expires: first + SF_YEAR_MS };
}
async function sfFounding100State(p, req) {
  const info = await sfFounding100Info(p, req);
  return info ? info.state : null;
}
/* ---- Stripe subscription state (H2/M7/L3 shared matcher) ----
   One price matcher for sfStripeVerify, the webhook and the
   reconciler: amount + interval identify the plan (Standard
   $6/6mo or $10/1yr; Premium $20/1yr); currency must be USD when
   Stripe reports it, and when SF_STRIPE_PRICE_IDS (comma list) is
   configured the price id must be on it.
   L3 round 4: two round-3 residuals close here. (1) The
   allowlist is now REQUIRED for a match, not an optional
   tightening: with SF_STRIPE_PRICE_IDS unset, NO price matches
   and no grant can be minted from Stripe data at all — a
   deployment that forgot to configure its price ids fails
   closed instead of granting on amount look-alikes (the
   deactivated $5 price, a same-amount test price, a couponed
   variant). (2) A price whose recurring.interval_count is
   ABSENT no longer defaults to 1: Stripe always reports the
   field on a real recurring price, so its absence means the
   object is not the price it claims to be. The set is read
   LIVE from the environment on every call (round 3 froze it
   at module load, which made the configured value impossible
   to verify from behaviour). */
function sfStripePriceIdSet() {
  const raw = String(process.env.SF_STRIPE_PRICE_IDS || '').split(',').map((s) => s.trim()).filter(Boolean);
  return raw.length ? new Set(raw) : null;
}
/* H2 round 9 (Marcus spec): the ONE shape predicate for a
   Stripe price object, shared by the subscription fetch (which
   THROWS on a malformed item, at the provider boundary) and
   sfPlanFromStripePrice (which answers no-plan). A price is
   well-formed only as a non-array object carrying a nonempty
   string id, a nonempty string currency, an integer
   unit_amount, and a recurring object whose interval is one
   of Stripe's supported strings and whose interval_count is
   a positive integer. Identity (allowlist, exact amounts) is
   enforced separately in sfPlanFromStripePrice — this
   predicate is purely about whether the object is the shape
   it claims to be at all.
   H2 round 10 (Marcus spec): the predicate is SEMANTIC, not
   merely structural — currency must be a three-letter code
   and unit_amount must be nonnegative (see the checks). */
const SF_STRIPE_INTERVALS = { day: 1, week: 1, month: 1, year: 1 };
/* H2 round 10: the exact lifecycle statuses Stripe reports
   for a subscription and the state machine transitions on —
   anything else in a 2xx subscription body is malformed. */
const SF_STRIPE_SUB_STATUSES = { incomplete: 1, incomplete_expired: 1, trialing: 1, active: 1, past_due: 1, canceled: 1, unpaid: 1, paused: 1 };
function sfStripePriceShapeOk(price) {
  if (!price || typeof price !== 'object' || Array.isArray(price)) return false;
  if (typeof price.id !== 'string' || !price.id) return false;
  /* H2 round 10 (Marcus spec): SEMANTIC validation, not just
     JavaScript types. The currency must be a provider
     currency code: exactly three ASCII letters — an empty
     string, embedded whitespace, punctuation, a two- or
     four-letter string or a non-string is malformed provider
     data, not merely an unmatched price. (Case is normalized
     by the comparison itself; WHICH currency a plan requires
     stays the matcher's exact-'usd' rule.) */
  if (typeof price.currency !== 'string' || !/^[A-Za-z]{3}$/.test(price.currency)) return false;
  /* unit_amount must be a finite integer AND nonnegative: a
     negative amount is internally contradictory provider
     data and is malformed. A zero amount passes shape only —
     no plan rule maps zero to a paid product, so it can
     never mint a grant through the matcher. */
  if (typeof price.unit_amount !== 'number' || !Number.isInteger(price.unit_amount) || price.unit_amount < 0) return false;
  const rec = price.recurring;
  if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return false;
  if (typeof rec.interval !== 'string' || !SF_STRIPE_INTERVALS[rec.interval]) return false;
  if (typeof rec.interval_count !== 'number' || !Number.isInteger(rec.interval_count) || rec.interval_count < 1) return false;
  return true;
}
function sfPlanFromStripePrice(price) {
  /* H2 round 9: shape first — a malformed price identifies
     no plan, exactly like an unmapped one. */
  if (!sfStripePriceShapeOk(price)) return null;
  /* L3: price IDENTITY is enforced, not assumed — a nonempty
     string id that is ON the configured allowlist (an unset
     allowlist matches nothing), currency exactly 'usd', the
     amount a true integer, and the interval count a PRESENT
     positive integer. Identity is the id PLUS the exact
     amount+currency+interval match. */
  if (typeof price.id !== 'string' || !price.id) return null;
  const idSet = sfStripePriceIdSet();
  if (!idSet || !idSet.has(price.id)) return null;
  if (typeof price.currency !== 'string' || price.currency !== 'usd') return null;
  if (typeof price.unit_amount !== 'number' || !Number.isInteger(price.unit_amount)) return null;
  const cnt = price.recurring.interval_count;
  if (typeof cnt !== 'number' || !Number.isInteger(cnt) || cnt < 1) return null;
  if (price.unit_amount === 600 && price.recurring.interval === 'month' && cnt === 6) return { plan: 'standard', priceId: price.id };
  if (price.unit_amount === 1000 && price.recurring.interval === 'year' && cnt === 1) return { plan: 'standard', priceId: price.id };
  if (price.unit_amount === 2000 && price.recurring.interval === 'year' && cnt === 1) return { plan: 'premium', priceId: price.id };
  return null;
}
async function sfStripeFetchSubscription(subId) {
  const sk = process.env.STRIPE_SECRET_KEY || '';
  /* H2 round 7 (Marcus spec): a missing Stripe key or a
     malformed subscription id is a CONFIGURATION/INPUT error
     and THROWS. Round 6 returned null for these too, so a
     misconfigured deployment was indistinguishable from
     "subscription not found" — webhook and cron could
     complete work that never happened. null remains ONLY
     Stripe's definitive HTTP 404 (below). Callers that must
     not throw (the request-path reconciler, the verifier)
     already catch explicitly and fail closed on their own
     terms. */
  if (!sk) throw new Error('stripe subscription fetch: STRIPE_SECRET_KEY is not configured');
  if (!/^sub_[A-Za-z0-9_]{6,}$/.test(String(subId || ''))) {
    throw new Error('stripe subscription fetch: malformed subscription id');
  }
  /* H2 round 6 (Marcus spec): a definitive 404 — no such
     subscription — still answers null ("nothing to apply";
     the account's lifecycle events own revocation). A
     TRANSPORT failure, a non-404 error status or an
     unparseable/API-error body THROWS. Round 5 collapsed all
     of these into null, so the cron reconciler counted keys
     as processed over reads that never happened, and a
     webhook could mark an event done over a renewal it never
     read. Callers that must not throw (the request-path
     reconciler) catch explicitly, as they always did. */
  const r = await fetch('https://api.stripe.com/v1/subscriptions/' + encodeURIComponent(subId), {
    headers: { Authorization: 'Bearer ' + sk },
  });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('stripe subscription fetch failed: HTTP ' + r.status);
  /* H2 round 9 (Marcus spec): an unparseable 2xx body is a
     malformed provider response, exactly like a bad shape —
     it THROWS (retryable), never a null or a partial record
     a caller could mistake for a read that happened. */
  let d = null;
  try { d = await r.json(); } catch (e) { throw new Error('stripe subscription fetch failed: malformed reply (unparseable body)'); }
  if (!d || typeof d !== 'object' || d.error) throw new Error('stripe subscription fetch failed: malformed reply');
  /* H2 round 8 (Marcus spec): a 2xx body is not trusted by
     status alone — the reply must BE the subscription that
     was asked for, in the shape every consumer relies on:
     the same id, a boolean livemode, a nonempty status, an
     items.data array whose entries each carry a price
     object, an integer current_period_end, and a customer
     that is a string or null when present. Anything else
     THROWS (malformed), exactly like a 5xx — only the 404
     above may answer null. Round 7 returned a `{}` 2xx body
     or another subscription's record to callers that then
     completed lifecycle work over it.
     H2 round 9 (Marcus spec): the item validation is now
     COMPLETE, not structural-only. items.data must be a
     NONEMPTY array (a subscription with no items carries no
     price and therefore no plan — round 8 let an empty array
     through to sfApplySubscriptionState, whose no-match
     answer is "unchanged", so webhook/cron marked lifecycle
     work complete over a reply that identified nothing).
     Every item's price must pass sfStripePriceShapeOk: a
     non-array object with a nonempty string id, a nonempty
     string currency, an integer unit_amount, and a recurring
     object whose interval is a supported string and whose
     interval_count is a positive integer. A malformed item
     THROWS here, at the provider boundary — it can never
     reach the state machine as a silent no-op. */
  if (Array.isArray(d) || d.id !== subId) throw new Error('stripe subscription fetch failed: reply is not the requested subscription');
  if (typeof d.livemode !== 'boolean') throw new Error('stripe subscription fetch failed: livemode missing or not boolean');
  /* H2 round 10 (Marcus spec): the lifecycle status is
     validated against the EXACT supported value set — a
     non-string, an empty string or an invented status is
     malformed provider data and throws, exactly like a bad
     shape. The set is precisely the statuses the lifecycle
     state machine (sfApplySubscriptionState) transitions on. */
  if (typeof d.status !== 'string' || !SF_STRIPE_SUB_STATUSES[d.status]) {
    throw new Error('stripe subscription fetch failed: status missing or unsupported');
  }
  if (!d.items || typeof d.items !== 'object' || Array.isArray(d.items) || !Array.isArray(d.items.data) || !d.items.data.length) {
    throw new Error('stripe subscription fetch failed: items malformed');
  }
  for (const it of d.items.data) {
    if (!it || typeof it !== 'object' || Array.isArray(it) || !sfStripePriceShapeOk(it.price)) {
      throw new Error('stripe subscription fetch failed: item price malformed');
    }
  }
  /* H2 round 10 (Marcus spec): current_period_end must be a
     POSITIVE finite integer — zero or a negative epoch is
     semantically invalid provider data (no real subscription
     period ends at or before the epoch) and throws; it is
     never a "no entitlement" answer. */
  if (!Number.isInteger(d.current_period_end) || d.current_period_end <= 0) {
    throw new Error('stripe subscription fetch failed: current_period_end missing, not an integer, or not positive');
  }
  if (d.customer !== undefined && d.customer !== null && typeof d.customer !== 'string') {
    throw new Error('stripe subscription fetch failed: customer malformed');
  }
  return d;
}
/* The deployment's expected Stripe mode (L2 round 3): ONLY an
   explicit SF_STRIPE_MODE ('live' | 'test') establishes it.
   Round 2 fell back to deriving the mode from the secret key's
   prefix — Marcus's L2 residual: a mistaken TEST key dropped
   into production would then bless matching test-mode objects,
   because the derivation trusts exactly the thing that is
   wrong. An unset or unrecognized SF_STRIPE_MODE returns null
   (unknown) and every Stripe entry point FAILS CLOSED on it.
   Production MUST set SF_STRIPE_MODE=live (deployment step). */
/* L2 round 5 (Marcus spec): ONE authoritative Stripe
   mode/environment helper. Round 3 keyed everything off
   SF_STRIPE_MODE alone, so a production deployment whose
   SF_STRIPE_MODE was MISTAKENLY set to 'test' happily accepted
   matching test-mode Stripe objects — the guard trusted the
   very setting that was wrong. Now the runtime environment is
   established INDEPENDENTLY of SF_STRIPE_MODE:
   - the hosting platform's immutable indicator (Vercel sets
     VERCEL_ENV=production|preview|development on every
     deployment; application code cannot rewrite it) is
     authoritative when present;
   - otherwise SF_RUNTIME_ENV (a build/deployment-provided
     assertion) is REQUIRED, and when both are present it is
     validated against the platform indicator — a disagreement
     about whether this is production fails closed.
   The environment then dictates the ONE permitted Stripe
   mode: production permits exactly 'live'; every other
   environment permits exactly 'test'. A missing/invalid
   SF_RUNTIME_ENV, a missing/invalid SF_STRIPE_MODE, a
   platform/declared conflict, or a mode that is not the
   permitted one for the actual environment is a CONFIGURATION
   ERROR: sfStripeConfigError() names the variable and its
   allowed values (never any secret), and every
   payment-verification, webhook and lifecycle-mutation route
   fails closed on it before any entitlement write. The
   runtime environment is NEVER inferred from SF_STRIPE_MODE
   itself. Read live from the environment on every call, like
   the price allowlist. */
const SF_RUNTIME_ENVS = ['production', 'preview', 'development', 'staging', 'test'];
const SF_PLATFORM_ENVS = ['production', 'preview', 'development'];
function sfStripeConfig() {
  const platform = String(process.env.VERCEL_ENV || '').trim().toLowerCase();
  const declared = String(process.env.SF_RUNTIME_ENV || '').trim().toLowerCase();
  if (platform && SF_PLATFORM_ENVS.indexOf(platform) === -1) {
    return { error: 'VERCEL_ENV has an unrecognized value (allowed values: production, preview, development)' };
  }
  if (declared && SF_RUNTIME_ENVS.indexOf(declared) === -1) {
    return { error: 'SF_RUNTIME_ENV must be one of: production, preview, development, staging, test' };
  }
  let env = null;
  if (platform) {
    env = platform;
    if (declared && ((declared === 'production') !== (platform === 'production'))) {
      return { error: 'SF_RUNTIME_ENV (' + declared + ') conflicts with the platform environment VERCEL_ENV (' + platform + '); allowed values for SF_RUNTIME_ENV: production, preview, development, staging, test' };
    }
  } else if (declared) {
    env = declared;
  } else {
    return { error: 'SF_RUNTIME_ENV is required (allowed values: production, preview, development, staging, test)' };
  }
  const mode = String(process.env.SF_STRIPE_MODE || '').trim().toLowerCase();
  if (mode !== 'live' && mode !== 'test') {
    return { error: 'SF_STRIPE_MODE must be exactly "live" or "test"' };
  }
  const permitted = env === 'production' ? 'live' : 'test';
  if (mode !== permitted) {
    return { error: 'SF_STRIPE_MODE must be exactly "' + permitted + '" when the runtime environment is ' + env + ' (allowed values for SF_STRIPE_MODE: live, test)' };
  }
  return { env, mode, live: mode === 'live' };
}
/* The configuration error string for the current environment,
   or null when the Stripe configuration is usable. Route
   guards surface it verbatim — it names variables and allowed
   values only, never a secret. */
function sfStripeConfigError() {
  const c = sfStripeConfig();
  return c.error || null;
}
function sfStripeExpectedLive() {
  const c = sfStripeConfig();
  return c.error ? null : c.live;
}
/* The central livemode predicate (L2 round 5): a Stripe
   object is acceptable ONLY when (a) the deployment's Stripe
   configuration is valid — which already requires the mode to
   be the permitted one for the actual runtime environment —
   AND (b) the object's livemode is a boolean equal to that
   permitted mode. Checkout Session verification, retrieved
   Subscriptions, PaymentIntent recovery, webhook events and
   lifecycle checks all route through this one predicate. */
function sfStripeModeOk(livemode) {
  const exp = sfStripeExpectedLive();
  return exp !== null && typeof livemode === 'boolean' && livemode === exp;
}
const SF_PLAN_RANK = { standard: 1, premium: 2 };
/* Stamp subscription state onto an account. M11 round 2: a
   lower-tier grant NEVER touches an active higher-tier plan —
   round 1 preserved the Premium plan name but still extended
   its expiry with the lower-tier period and replaced its
   subscription/price metadata, on every path that shares this
   helper (verify, webhook, reconciliation). Now a lower-tier
   event is a complete no-op against an active higher plan;
   a same-tier grant can only extend the expiry, never shorten
   it. */
function sfApplyStripeGrant(u, plan, expiresMs, subId, priceId, grantStatus) {
  const now = Date.now();
  const curPaid = !!(u.plan && SF_PLANS[u.plan] && (u.planExpires || 0) > now);
  if (curPaid && (SF_PLAN_RANK[plan] || 0) < (SF_PLAN_RANK[u.plan] || 0)) {
    return u;
  }
  if (curPaid && u.plan === plan) {
    u.planExpires = Math.max(u.planExpires || 0, expiresMs);
  } else {
    u.plan = plan;
    u.planExpires = expiresMs;
  }
  u.subSource = 'stripe';
  const prev = (u.stripe && typeof u.stripe === 'object') ? u.stripe : {};
  const boundSub = subId || prev.subscription || null;
  u.stripe = {
    sessionId: prev.sessionId || null,
    subscription: boundSub,
    priceId: priceId || prev.priceId || null,
    at: now,
    /* M1 round 10 (Marcus spec): the binding EVIDENCE stamp.
       This function is reached only from the H2-validated
       apply paths (the lifecycle state machine's granting
       branch and write-ahead claim completion), so its stamp
       is the persisted proof sfStripeEvidenceOk demands: the
       plan applied, the subscription's period end applied,
       and the granting status that produced it. The status
       is stamped only when the caller supplies the validated
       active/trialing status for THIS subscription; a caller
       that cannot (a legacy claim without recorded status)
       leaves any prior stamp for the same binding in place
       and stamps none for a new one — provenance then fails
       closed until a lifecycle reconcile re-stamps it. */
    plan,
    periodEnd: Math.floor(expiresMs / 1000),
    status: (grantStatus === 'active' || grantStatus === 'trialing') ? grantStatus
      : (prev.subscription && prev.subscription === boundSub ? (prev.status || null) : null),
    validatedAt: now,
  };
  return u;
}
/* Apply a freshly read Stripe subscription to an account — the
   ONE lifecycle state machine shared by the verifier's follow-up
   read, the webhook and the reconciler (H2 round 2). Returns
   true when the account changed. Semantics, deliberately
   explicit:
   - active / trialing: grant the plan the subscription's price
     identifies, through its current period end — and ONLY with
     a plan match and a valid FUTURE period end (fail closed:
     an unreadable period grants nothing);
   - past_due: access ends at the current period end — the
     stored expiry is capped there and never extended while
     payment is failing;
   - canceled / unpaid / incomplete / incomplete_expired /
     paused: entitlement is capped at the period end; terminal
     statuses (canceled, unpaid, incomplete_expired) with no
     readable period end end access immediately rather than
     leaving a stale grant standing.
   A subscription whose livemode contradicts the deployment
   mode is never applied. */
function sfApplySubscriptionState(u, sub) {
  if (!u || !sub || typeof sub !== 'object') return false;
  /* L2 round 2 residual: fail closed on ABSENT mode evidence
     too — round 2's first pass only refused a boolean livemode
     that contradicted the deployment mode, so a subscription
     object with no livemode at all slipped the check on the
     webhook/reconcile paths. sfStripeModeOk already returns
     false for anything that is not a matching boolean. */
  if (!sfStripeModeOk(sub.livemode)) return false;
  /* M11 round 5 (Marcus spec): the binding is now a hard
     precondition, not a preference. Round 3 ignored a stale
     event only when the account HAD a current binding and the
     event named a different subscription; a MISSING binding
     (a gift-detached account, whose old subscription lives on
     only as stripePrev) fell through to the cap branch, whose
     lower-tier guard could not fire for a same-or-higher-tier
     stale price — so a reseeded stale index could still stamp
     status and cap a gift Premium. Now: return unchanged
     before ANY account mutation unless the incoming
     subscription id EXACTLY equals the account's current
     u.stripe.subscription. Missing or mismatched binding —
     including gift-detached accounts — is not permission to
     process a stale indexed event. */
  const curSub = (u.stripe && typeof u.stripe === 'object' && u.stripe.subscription)
    ? String(u.stripe.subscription) : '';
  if (!curSub || String(sub.id || '') !== curSub) return false;
  /* M11 round 5: the price is resolved through
     sfPlanFromStripePrice BEFORE any lifecycle write, for
     EVERY status — missing, malformed or unmapped prices
     return the account unchanged (round 4 resolved the price
     only inside the branches, and the fall-through branch
     stamped stripeStatus for a subscription whose price could
     not be identified at all). M7 residual: the period end
     must be a true integer number of seconds — a coercible
     string grants/caps nothing. */
  const item = (sub.items && Array.isArray(sub.items.data) && sub.items.data.length)
    ? sub.items.data[0] : null;
  /* H2 round 10 (Marcus spec): the malformed/unallowlisted
     separation is EXPLICIT at the apply boundary.
     - MALFORMED price (fails sfStripePriceShapeOk — negative
       amount, non-code currency, broken recurring): provider
       data that is internally contradictory. It THROWS
       through this boundary, so the webhook answers a
       retryable failure (no done marker) and cron retains the
       key in its retry backlog. Subscriptions read through
       sfStripeFetchSubscription already throw there; this
       throw covers data that reaches apply by another route
       (the subscription.deleted event-object fallback).
     - VALID BUT UNALLOWLISTED price (shape-clean, not one of
       the configured plan prices): the documented policy is
       TERMINAL NO-GRANT — the account is returned unchanged,
       nothing is granted or extended, and the anomaly is
       logged for the operator. It is never mislabelled
       malformed and never silently grants. */
  if (item && !sfStripePriceShapeOk(item.price)) {
    throw new Error('stripe apply: malformed price on subscription ' + String(sub.id || ''));
  }
  const m = item && sfPlanFromStripePrice(item.price);
  if (!m) {
    if (item) console.error('sf stripe: subscription ' + String(sub.id || '') + ' carries a well-formed price that matches no configured plan — terminal no-grant, account unchanged');
    return false;
  }
  const now = Date.now();
  /* M11 round 5: the tier-rank guard runs BEFORE the
     status/capping branches (round 4 applied it only inside
     the active/trialing grant branch): a rejected lower-tier
     event alters neither stripeStatus nor expiry, on any
     status. Valid current-subscription transitions retain
     their semantics below. */
  const curPaid = !!(u.plan && SF_PLANS[u.plan] && (u.planExpires || 0) > now);
  if (curPaid && (SF_PLAN_RANK[m.plan] || 0) < (SF_PLAN_RANK[u.plan] || 0)) return false;
  const endSec = (typeof sub.current_period_end === 'number' && Number.isInteger(sub.current_period_end) && sub.current_period_end > 0)
    ? sub.current_period_end : 0;
  const endMs = endSec * 1000;
  const before = String(u.plan) + '|' + String(u.planExpires) + '|' + String(u.stripeStatus || '');
  if (sub.status === 'active' || sub.status === 'trialing') {
    if (endMs > now) {
      u.stripeStatus = String(sub.status || '');
      sfApplyStripeGrant(u, m.plan, endMs, sub.id, m.priceId, sub.status);
    } else {
      u.stripeStatus = String(sub.status || '');
    }
  } else if (sub.status === 'past_due' || sub.status === 'canceled' || sub.status === 'unpaid'
      || sub.status === 'incomplete' || sub.status === 'incomplete_expired' || sub.status === 'paused') {
    u.stripeStatus = String(sub.status || '');
    if (endMs > 0) {
      if ((u.planExpires || 0) > endMs) u.planExpires = endMs;
    } else if (sub.status === 'canceled' || sub.status === 'unpaid' || sub.status === 'incomplete_expired') {
      if ((u.planExpires || 0) > now) u.planExpires = now;
      /* M1 round 10: the lifecycle ENDED the entitlement
         here — detach the binding evidence with it, so the
         stamp can never outlive the state it proved. (The
         cap-only cases above keep the evidence: the
         entitlement runs to the stamped period end, which
         the evidence and the capped expiry still agree on.) */
      if (u.stripe && typeof u.stripe === 'object' && !Array.isArray(u.stripe)) u.stripe.status = String(sub.status || '');
    }
  } else {
    u.stripeStatus = String(sub.status || '');
  }
  return String(u.plan) + '|' + String(u.planExpires) + '|' + String(u.stripeStatus || '') !== before;
}
async function sfIndexStripeSub(subId, email, strict) {
  if (!subId || !email) return false;
  /* H2 round 6 (Marcus spec): the index write PROPAGATES its
     failure in strict mode (claim completion, cron) — round 5
     suppressed it unconditionally, so a completion could be
     treated as applied while its index write had failed. The
     request-path default stays best-effort: the index is a
     fast path there and the claim record is the authority. */
  if (strict) {
    await sfSetStrict('sf:stripe:sub:' + subId, email);
    return true;
  }
  try { await upstashPipeline([['SET', 'sf:stripe:sub:' + subId, email]]); } catch (e) { /* index is a fast path, never fatal */ }
  return true;
}
/* M11 round 3: when a subscription is REPLACED (a fresh
   checkout binds a new subscription to the account), the old
   subscription's index mapping is removed — a stale mapping
   is how a dead Standard subscription's lifecycle events kept
   finding the account after a Premium upgrade. The delete is
   ownership-checked: the mapping is removed only while it
   still names this account.
   M11 round 5 (Marcus spec): the ownership check and the
   delete are ONE atomic compare-delete (SF_LUA_CAS_DEL via
   sfCasDel) — round 3's GET-then-DEL left a window in which
   the mapping could be reassigned to another account between
   the read and the delete, and this cleanup would then have
   deleted THAT account's live mapping. Compare-delete makes
   the cleanup idempotent and safe to run from every retry /
   legacy-repair path: it can never delete another account's
   mapping. */
async function sfUnindexStripeSub(subId, email) {
  if (!subId || !email) return;
  try { await sfCasDel('sf:stripe:sub:' + subId, email); }
  catch (e) { /* index hygiene is best-effort; the state machine's binding guard is the authority */ }
}
async function sfUserByStripeSub(subId) {
  const out = await upstashPipeline([['GET', 'sf:stripe:sub:' + subId]]);
  const email = out && out[0] && out[0].result ? String(out[0].result) : null;
  return email ? sfLoadUser(email) : null;
}
/* H2 round 7 (Marcus spec): STRICT index + account reads for
   the webhook/cron lifecycle paths. Round 6 resolved webhook
   accounts through sfUserByStripeSub/sfLoadUser — the plain
   pipeline collapses a per-command error, a malformed reply,
   a missing account and a corrupt account into the same
   null as a confirmed absent index, so the webhook could
   acknowledge (and mark done) an event over reads that never
   happened. These helpers validate every reply through
   sfPipeStrict: a confirmed ABSENT index returns null (the
   explicit "no associated account" no-op); a failed or
   malformed read THROWS; an index naming a missing or
   corrupt account THROWS. Nothing here ever converts a read
   failure into a "not found" success. */
async function sfStripeIndexEmailStrict(subId) {
  const out = await sfPipeStrict([['GET', 'sf:stripe:sub:' + subId]]);
  const v = out[0].result;
  return v ? String(v) : null;
}
/* H2 round 8 (Marcus spec): ONE shared account-record
   validator for every strict consumer (the strict loader,
   the cron subscription sweep, the lifecycle CAS commit).
   Round 7 checked only "is it an object" at each site, so a
   present-but-empty `{}` record under a live index passed
   everywhere and downstream code completed work over an
   account that does not exist in any meaningful sense. The
   required shape is the canonical signup record: the email
   must be a nonempty string EQUAL to the key's email (a
   record stored under the wrong key is corrupt, not a
   different account), created/trialEnds/planExpires finite
   numbers, plan null or a string, emailVerified a boolean
   when present (absent stays the L4 legacy shape), and
   stripe — when present and non-null — a non-array object
   (null is the legitimate gift-detached state). */
function sfAccountRecordValid(u, email) {
  if (!u || typeof u !== 'object' || Array.isArray(u)) return false;
  if (typeof u.email !== 'string' || !u.email || u.email !== email) return false;
  if (typeof u.created !== 'number' || !Number.isFinite(u.created)) return false;
  if (typeof u.trialEnds !== 'number' || !Number.isFinite(u.trialEnds)) return false;
  if (!(u.plan === null || typeof u.plan === 'string')) return false;
  if (typeof u.planExpires !== 'number' || !Number.isFinite(u.planExpires)) return false;
  if (u.emailVerified !== undefined && typeof u.emailVerified !== 'boolean') return false;
  if (u.stripe !== undefined && u.stripe !== null && (typeof u.stripe !== 'object' || Array.isArray(u.stripe))) return false;
  return true;
}
/* H2 round 8 (Marcus spec): ONE shared claim-record
   validator for the cron claim sweep (and the applied
   branch's index repair in sfCompleteStripeClaim). The
   claim must belong to the key it was read from (sessionId
   equals the key suffix), carry a nonempty email, a
   SUPPORTED plan, a nonempty priceId, boolean mode evidence
   (a claim without it can never complete — it is failed
   work, not skippable work), an appliedAt that is absent or
   a finite number >= 0, a blocked marker that is a string
   when present, and — when applied — a valid subscription
   id, because the index repair keys off it. */
function sfClaimRecordValid(claim, keySessionId) {
  if (!claim || typeof claim !== 'object' || Array.isArray(claim)) return false;
  if (claim.sessionId !== keySessionId) return false;
  if (typeof claim.email !== 'string' || !claim.email) return false;
  if (!Object.prototype.hasOwnProperty.call(SF_PLANS, claim.plan)) return false;
  if (typeof claim.priceId !== 'string' || !claim.priceId) return false;
  if (typeof claim.livemode !== 'boolean') return false;
  if (claim.appliedAt !== undefined
    && !(typeof claim.appliedAt === 'number' && Number.isFinite(claim.appliedAt) && claim.appliedAt >= 0)) return false;
  if (claim.blocked !== undefined && typeof claim.blocked !== 'string') return false;
  if (claim.appliedAt && !/^sub_[A-Za-z0-9_]{6,}$/.test(String(claim.subId || ''))) return false;
  return true;
}
async function sfLoadUserStrict(email) {
  const out = await sfPipeStrict([['GET', sfUserKey(email)]]);
  const raw = out[0].result;
  if (!raw) throw new Error('stripe index points at a missing account: ' + email);
  let u = null;
  try { u = JSON.parse(raw); } catch (e) { u = null; }
  if (!sfAccountRecordValid(u, email)) throw new Error('stripe index points at a malformed account: ' + email);
  return u;
}
/* H2 reconciliation: when a Stripe payer's stored entitlement is
   expired or within 48h of expiry, re-read the subscription from
   Stripe and make the account match it via the shared lifecycle
   state machine (sfApplySubscriptionState). Runs on sfMe and on
   the scan gate's session checks, so renewals land even before
   the webhook exists; the cron route (?sfcron=1, below) runs it
   UNATTENDED with force=true so renewals and revocations no
   longer depend on the payer ever coming back (round 2). An
   unreadable subscription changes nothing here — the stored
   expiry still bounds access — and the verifier/webhook paths
   fail closed on their own reads. Never throws. */
/* M11 round 7 (Marcus spec): the ONE commit path for Stripe
   lifecycle account updates, shared by the webhook and both
   reconcile modes. Loads a FRESH account snapshot through the
   strict checked pipeline, derives the lifecycle state from
   THAT snapshot, and commits it through SF_LUA_LIFECYCLE_CAS
   — a single atomic transition that re-reads the record and
   refuses without writes when it changed underneath us or
   its CURRENT binding no longer equals the event's
   subscription id. A binding that moved on (gift detachment,
   replacement) makes the lifecycle update a deliberate
   processed no-op ('dropped'), never an overwrite. Bounded
   retry: at most 3 attempts on a 'changed' conflict; any
   datastore error or exhausted contention THROWS so callers
   that must not lose work (webhook, cron) fail retryably,
   while the request-path reconcile keeps swallowing as
   before. Returns { outcome: 'saved'|'unchanged'|'dropped',
   user } where user is the freshest known snapshot. */
async function sfCommitSubscriptionLifecycle(email, subId, sub) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const out = await sfPipeStrict([['GET', sfUserKey(email)]]);
    const raw = out[0].result;
    if (!raw) return { outcome: 'dropped', user: null };
    let u = null;
    try { u = JSON.parse(raw); } catch (e) { u = null; }
    /* H2 round 8: the fresh snapshot must pass the shared
       account validator — a present-but-malformed record
       throws (retryable) instead of feeding the CAS. */
    if (!sfAccountRecordValid(u, email)) throw new Error('lifecycle commit: account record malformed for ' + email);
    const bound = (u.stripe && typeof u.stripe === 'object' && u.stripe.subscription)
      ? String(u.stripe.subscription) : '';
    if (bound !== String(subId)) return { outcome: 'dropped', user: u };
    if (!sfApplySubscriptionState(u, sub)) return { outcome: 'unchanged', user: u };
    const r = await sfEval(SF_LUA_LIFECYCLE_CAS, [sfUserKey(email)], [raw, String(subId), JSON.stringify(u)]);
    if (r === 'saved') return { outcome: 'saved', user: u };
    if (r === 'unbound' || r === 'absent') return { outcome: 'dropped', user: null };
    if (r === 'changed') continue;
    throw new Error('lifecycle commit: unconfirmed transition');
  }
  throw new Error('lifecycle commit: contention exhausted');
}

async function sfReconcileStripeUser(u, force, strict) {
  /* H2/M4 round 6 (Marcus spec): TWO modes, explicitly
     separate. The request path (default) is best-effort and
     never throws — reconciliation must not break a request.
     The CRON path passes strict=true: a Stripe fetch failure
     or malformed response, an account-save failure and an
     index failure PROPAGATE, so the sweep callback records
     the key as failed and retains it in the retry backlog
     instead of counting it processed. (sfSaveUser itself is
     strict since round 6 — its acknowledgement is validated
     in both modes; the request path's catch is what keeps
     that from breaking a request.) */
  if (strict) {
    if (!u || u.subSource !== 'stripe' || !u.stripe || !u.stripe.subscription) return u;
    const now = Date.now();
    if (!force && (u.planExpires || 0) > now + 48 * 3600 * 1000) return u;
    /* Fetch failures THROW out of sfStripeFetchSubscription
       (transport/5xx/malformed) and propagate from here; a
       null is Stripe's definitive 404 — the subscription is
       gone, there is nothing to apply, and the key IS
       processed (its lifecycle events own revocation). A
       non-null reply without an id is malformed and fails. */
    const sub = await sfStripeFetchSubscription(u.stripe.subscription);
    if (sub && (typeof sub !== 'object' || !sub.id)) {
      throw new Error('cron reconcile: subscription reply malformed for ' + String(u.stripe.subscription));
    }
    if (!sub) return u;
    /* M11 round 7: the apply commits through the CAS helper
       against a FRESH snapshot — never an unconditional save
       of the object this sweep happened to load. A datastore
       error or exhausted contention THROWS (the key stays in
       the retry backlog); a dropped outcome (binding moved
       on — e.g. a gift detachment) is a processed no-op. */
    const r = await sfCommitSubscriptionLifecycle(u.email, u.stripe.subscription, sub);
    if (r.user) { for (const k of Object.keys(u)) delete u[k]; Object.assign(u, r.user); }
    return u;
  }
  try {
    if (!u || u.subSource !== 'stripe' || !u.stripe || !u.stripe.subscription) return u;
    const now = Date.now();
    if (!force && (u.planExpires || 0) > now + 48 * 3600 * 1000) return u;
    const sub = await sfStripeFetchSubscription(u.stripe.subscription);
    if (!sub) return u;
    /* M11 round 7: same CAS commit as the strict path — the
       request path's only difference is that failures are
       swallowed here, as they always were. The freshest
       snapshot is copied back into the caller's object so
       views computed from it (sfMe, the scan gate) see the
       committed state, including a gift detachment that
       landed mid-reconcile. */
    const r = await sfCommitSubscriptionLifecycle(u.email, u.stripe.subscription, sub);
    if (r.user) { for (const k of Object.keys(u)) delete u[k]; Object.assign(u, r.user); }
  } catch (e) { /* reconciliation must never break a request */ }
  return u;
}
/* M6 round 4: apply a write-ahead Stripe claim to its account.
   Idempotent: a claim whose appliedAt is set only re-asserts
   the subscription index. The grant itself runs through the
   same sfApplyStripeGrant the verifier always used (rank
   guard + max-expiry semantics make a double application a
   no-op), the replaced subscription is unindexed, the new one
   indexed, and only then is the claim marked applied — any
   failure before that leaves the claim pending for the next
   verifier attempt or the cron sweep, never half-granted.
   Returns true when the account carries the grant. */
async function sfCompleteStripeClaim(claim) {
  if (!claim || !claim.email || !claim.sessionId) return false;
  const claimKey = 'sf:stripe:claim:' + claim.sessionId;
  /* L2 round 6 (Marcus spec): BEFORE any account, index,
     binding or entitlement mutation, the claim must carry
     MODE evidence the CURRENT configuration accepts — a
     boolean stored livemode that sfStripeModeOk blesses,
     under a valid current Stripe config. Missing, malformed
     or mismatched mode evidence fails closed WITHOUT side
     effects: legacy claims lacking mode evidence are NOT
     grandfathered (they need guarded Stripe re-verification,
     which writes a fresh claim). The rejection is persisted
     as a blocked marker so the work is VISIBLE as blocked —
     the cron callback additionally reports it as failed
     work (see the claims sweep). If even the blocked marker
     cannot be confirmed written, this throws and the claim
     stays plainly retryable. */
  const cfgErr = sfStripeConfigError();
  if (cfgErr || typeof claim.livemode !== 'boolean' || !sfStripeModeOk(claim.livemode)) {
    claim.blocked = 'mode-rejected';
    await sfSetStrict(claimKey, JSON.stringify(claim));
    return false;
  }
  if (claim.appliedAt) {
    /* H2 round 8 (Marcus spec): an APPLIED claim without a
       valid subscription id cannot have its index repaired —
       that is failed work and THROWS into the retry backlog,
       never a silent success that skips the repair (round 7
       indexed `undefined` or returned true over it). */
    if (!/^sub_[A-Za-z0-9_]{6,}$/.test(String(claim.subId || ''))) {
      throw new Error('stripe claim applied but has no valid subscription id: ' + claim.sessionId);
    }
    /* H2 round 6: even the idempotent re-assert confirms its
       index write in strict mode — a failed re-assert throws
       so the caller (cron) keeps the key retryable instead of
       treating the claim as fully repaired. */
    await sfIndexStripeSub(claim.subId, claim.email, true);
    return true;
  }
  /* M6 round 6 (Marcus spec): the binding invariant is
     enforced ATOMICALLY before any grant — the session
     binding must name the claim's account (the transition
     establishes it when absent). A binding owned by another
     account blocks the completion WITHOUT granting: the
     conflict is persisted/reported as blocked, and plan,
     binding and subscription index stay exactly as they
     were. Applies identically to the verifier retry and the
     cron claim sweep, which both funnel through here. */
  const bindOutcome = await sfEval(SF_LUA_STRIPE_BINDING, ['sf:stripe:sess:' + claim.sessionId], [claim.email]);
  if (bindOutcome === 'foreign') {
    claim.blocked = 'binding-conflict';
    await sfSetStrict(claimKey, JSON.stringify(claim));
    return false;
  }
  if (bindOutcome !== 'ok') throw new Error('stripe binding check unconfirmed');
  /* H2 round 9 (Marcus spec): the account read is STRICT —
     a pending claim requires a PRESENT, VALID account
     (sfLoadUserStrict throws on a missing record, unparseable
     JSON, or any shape violation). Round 8's permissive
     sfLoadUser collapsed all of those into the same null as
     "no account", and the completion answered a plain false
     that callers could treat as a finished outcome; now the
     throw keeps the claim in the caller's retry backlog until
     the account record is repaired, and a valid claim
     completes only after the strict load succeeds. */
  const u = await sfLoadUserStrict(claim.email);
  const from = sfAccountView(u).plan;
  if (from === 'premium' && claim.plan === 'standard') {
    /* M11 still binds: a Standard claim cannot land on an
       active Premium. Mark the claim so the sweep reports it
       instead of retrying forever; it stays redeemable in
       principle once Premium lapses (a fresh verify completes
       it then — appliedAt is still 0). */
    claim.blocked = 'premium-active';
    try { await upstashPipeline([['SET', claimKey, JSON.stringify(claim)]]); } catch (e) { /* report-only */ }
    return false;
  }
  const prevSubId = (u.stripe && typeof u.stripe === 'object' && u.stripe.subscription)
    ? String(u.stripe.subscription) : '';
  sfApplyStripeGrant(u, claim.plan, (claim.periodEnd || 0) * 1000, claim.subId, claim.priceId, claim.subStatus);
  u.stripe.sessionId = claim.sessionId;
  u.lastPlanChange = { from, to: claim.plan, at: Date.now(), test: false };
  await sfSaveUser(u);
  if (prevSubId && prevSubId !== claim.subId) await sfUnindexStripeSub(prevSubId, claim.email);
  /* H2 round 6 (Marcus spec): appliedAt is set ONLY after the
     account write, the subscription-index write and this
     final claim write are all CONFIRMED (validated SET
     acknowledgements). Any failure throws and leaves the
     claim pending — the sweep retries it — instead of letting
     a caller treat an unconfirmed completion as applied. */
  await sfIndexStripeSub(claim.subId, claim.email, true);
  claim.appliedAt = Date.now();
  delete claim.blocked;
  await sfSetStrict(claimKey, JSON.stringify(claim));
  return true;
}
/* ---- H2 round 2: unattended reconciliation route (?sfcron=1) ----
   Walks the sf:stripe:sub:* index and force-reconciles every
   Stripe payer's account against Stripe, whether or not the
   payer ever returns to the page. Guarded by the SF_CRON_SECRET
   env value, presented in the x-sf-cron-secret header
   (timing-safe compare; unset secret = route disabled).
   WIRING (owner step, later): point any scheduler — e.g. a
   Vercel Cron entry in vercel.json hitting
   /api/luna-games?sfcron=1 with the header — at this route.
   Until then it simply also serves as the manual sweep. */
export async function sfCronHandler(req, res) {
  const secret = String(process.env.SF_CRON_SECRET || '');
  const given = String((req.headers && req.headers['x-sf-cron-secret']) || '');
  let ok = false;
  if (secret && given) {
    const a = Buffer.from(given), b = Buffer.from(secret);
    ok = a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  if (!ok) return res.status(403).json({ ok: false, error: 'forbidden' });
  res.setHeader('Cache-Control', 'no-store');
  /* H2 steps 2-3 + M4 steps 1-2 round 5 (Marcus spec) — ONE
     unified sweep machinery for every pattern below:
     - EVERY pipeline command result is inspected (cronPipe):
       a per-command error or a malformed result fails the
       operation that issued it, never passes silently the way
       round 4's HTTP-status-only checks did.
     - Per-key failures are RETAINED (a durable retry backlog
       per pattern), other keys continue, and failed keys are
       retried FIRST on later invocations. `complete` stays
       false while any failure or retry backlog remains.
     - A continuation cursor per pattern persists across
       authorized invocations: a sweep interrupted by the
       200-page ceiling or by a failed page RESUMES where it
       stopped instead of restarting; the cursor is cleared
       only at cursor 0 (exhaustion). A page is checkpointed
       (cursor advanced) only after ALL its callbacks succeed;
       on failure the page's INPUT cursor is retained, so no
       tail key is ever skipped.
     - A sweep lease (sf:cron:lease, compare-deleted on
       release) serializes invocations: a second authorized
       caller while a sweep holds the lease is told the run is
       incomplete instead of racing the cursors.
     Completion requires ALL patterns exhausted AND every
       retry backlog cleared. The response carries per-sweep
     page/continuation/failure detail plus the aggregate
     failure list. (H2's webhook behaviour is untouched.) */
  const cronPipe = async (cmds) => {
    const out = await upstashPipeline(cmds);
    if (!Array.isArray(out) || out.length !== cmds.length) throw new Error('cron store: malformed pipeline reply');
    for (const item of out) {
      if (!item || typeof item !== 'object' || item.error) {
        throw new Error('cron store: command failed: ' + String((item && item.error) || 'malformed result'));
      }
      if (!('result' in item)) throw new Error('cron store: malformed result');
    }
    return out;
  };
  const cronLoadUser = async (email) => {
    const out = await cronPipe([['GET', sfUserKey(email)]]);
    const raw = out[0].result;
    if (!raw) return null;
    try { const u = JSON.parse(raw); return (u && typeof u === 'object') ? u : null; } catch (e) { return null; }
  };
  const leaseTok = crypto.randomBytes(16).toString('hex');
  let leaseHeld = false;
  try {
    const lo = await cronPipe([['SET', 'sf:cron:lease', leaseTok, 'NX', 'EX', '600']]);
    leaseHeld = !!(lo[0] && lo[0].result);
  } catch (e) { leaseHeld = false; }
  if (!leaseHeld) {
    return res.status(200).json({
      ok: true, complete: false, leaseHeld: true,
      checked: 0, changed: 0, giftHealed: 0, legacyPurged: 0,
      claimsHealed: 0, pendingProcessed: 0, legacyBasisGrants: 0,
      failures: ['sf:cron:lease'], sweeps: {},
    });
  }
  const sweep = async (pattern, fn) => {
    const info = { pattern, complete: false, exhausted: false, pages: 0, processed: 0, ops: 0, cursor: '0', failures: [] };
    const cursorKey = 'sf:cron:cursor:' + pattern;
    const retryKey = 'sf:cron:retry:' + pattern;
    const noteFail = (what) => { if (info.failures.indexOf(what) === -1) info.failures.push(what); };
    const persistBacklog = async (backlog) => {
      try {
        if (backlog.length) await cronPipe([['SET', retryKey, JSON.stringify(backlog)]]);
        else await cronPipe([['DEL', retryKey]]);
      } catch (e) { noteFail(retryKey); }
    };
    const persistCursor = async (cur) => {
      try {
        if (cur === '0') await cronPipe([['DEL', cursorKey]]);
        else await cronPipe([['SET', cursorKey, cur]]);
      } catch (e) { noteFail(cursorKey); }
    };
    let backlog = [];
    try {
      const ro = await cronPipe([['GET', retryKey]]);
      if (ro[0].result) {
        const a = JSON.parse(ro[0].result);
        if (Array.isArray(a)) backlog = a.map(String);
      }
    } catch (e) { noteFail(retryKey); return info; }
    /* Retries first: a key that failed on an earlier invocation
       is re-processed before any fresh scanning, and only a
       success removes it from the backlog. */
    const stillFailed = [];
    for (const key of backlog) {
      try {
        const n = await fn(key);
        info.processed++;
        if (typeof n === 'number') info.ops += n;
      } catch (e) { stillFailed.push(key); noteFail(key); }
    }
    backlog = stillFailed;
    let cursor = '0';
    try {
      const co = await cronPipe([['GET', cursorKey]]);
      if (co[0].result) cursor = String(co[0].result);
    } catch (e) {
      noteFail(cursorKey);
      await persistBacklog(backlog);
      info.cursor = cursor;
      return info;
    }
    let exhausted = false;
    for (let page = 0; page < 200; page++) {
      info.pages++;
      let r = null;
      try {
        const out = await cronPipe([['SCAN', cursor, 'MATCH', pattern, 'COUNT', '200']]);
        r = out[0].result;
      } catch (e) {
        noteFail('SCAN ' + pattern + ' @' + cursor);
        await persistCursor(cursor);
        break;
      }
      if (!Array.isArray(r) || !Array.isArray(r[1])) {
        noteFail('SCAN ' + pattern + ' @' + cursor);
        await persistCursor(cursor);
        break;
      }
      const next = String(r[0]);
      const keys = r[1];
      let pageFailed = false;
      for (let j = 0; j < keys.length; j++) {
        try {
          const n = await fn(keys[j]);
          info.processed++;
          if (typeof n === 'number') info.ops += n;
        } catch (e) {
          pageFailed = true;
          if (backlog.indexOf(keys[j]) === -1) backlog.push(keys[j]);
          noteFail(keys[j]);
        }
      }
      if (pageFailed) {
        /* The page input cursor is RETAINED (never advanced
           past unprocessed keys); the failed keys are also in
           the retry backlog, so a later invocation redoes this
           page and retries them. */
        await persistCursor(cursor);
        break;
      }
      cursor = next;
      if (cursor === '0') { exhausted = true; await persistCursor('0'); break; }
      await persistCursor(cursor);
    }
    info.exhausted = exhausted;
    info.cursor = cursor;
    await persistBacklog(backlog);
    info.backlog = backlog.length;
    info.complete = !!(exhausted && backlog.length === 0 && info.failures.length === 0);
    return info;
  };
  const sweepInfos = [];
  const runSweep = async (pattern, fn) => {
    const info = await sweep(pattern, fn);
    sweepInfos.push(info);
    return info;
  };
  let checked = 0, changed = 0;
  const subsInfo = await runSweep('sf:stripe:sub:*', async (key) => {
    const idx = await cronPipe([['GET', key]]);
    const email = idx[0].result ? String(idx[0].result) : null;
    if (!email) return;
    /* H2 round 7 (Marcus spec): an indexed-but-missing or
       corrupt account is FAILED work, never a silent skip —
       throw so the sweep retains the key in the retry backlog
       and the run reports complete:false. (cronLoadUser
       collapsed absent and malformed into the same null as a
       confirmed no-op; a confirmed absent INDEX above remains
       the only silent no-op in this sweep.) */
    const rawU = await cronPipe([['GET', sfUserKey(email)]]);
    if (!rawU[0].result) throw new Error('stripe index points at a missing account: ' + key);
    let u = null;
    try { u = JSON.parse(rawU[0].result); } catch (e) { u = null; }
    /* H2 round 8: the shared account validator — a present
       but empty/wrong-shaped record under the index is
       failed work, exactly like a malformed one. */
    if (!sfAccountRecordValid(u, email)) throw new Error('stripe index points at a malformed account: ' + key);
    checked++;
    const before = String(u.plan) + '|' + String(u.planExpires);
    /* H2/M4 round 6: STRICT reconciliation in cron context —
       a Stripe fetch failure, a malformed response, an
       account-save failure or an index failure PROPAGATES out
       of this callback, so the sweep records the key as failed
       and retains it in the retry backlog (round 5 swallowed
       all of these and counted the key processed). The key is
       counted processed only after a successful reconcile. */
    await sfReconcileStripeUser(u, true, true);
    if (String(u.plan) + '|' + String(u.planExpires) !== before) changed++;
  });
  /* M6 round 4 — claim sweep: complete any write-ahead Stripe
     claim whose verifier never finished applying it, and
     repair the subscription index from applied claims (the
     claim record, not the best-effort index write, is the
     authority on which account a subscription belongs to). */
  let claimsHealed = 0;
  const claimsInfo = await runSweep('sf:stripe:claim:*', async (key) => {
    const out = await cronPipe([['GET', key]]);
    let claim = null;
    try { claim = JSON.parse(out[0].result || 'null'); } catch (e) { claim = null; }
    /* H2 round 7 (Marcus spec): a malformed claim record or
       one missing required fields is FAILED work — throw so
       the sweep retains the key and reports complete:false.
       Round 6 silently skipped it, converting corrupt state
       into a false "all claims processed". The one silent
       case is a key that vanished between SCAN and GET (its
       GET answers null): there is nothing left to complete. */
    if (!out[0].result) return; /* the key vanished mid-sweep: nothing to complete */
    /* H2 round 8 (Marcus spec): the shared claim validator —
       key binding, supported plan, price id, boolean mode
       evidence, appliedAt/blocked shapes, and a valid subId
       on applied claims are ALL required; any violation is
       failed work retained in the backlog. */
    if (!sfClaimRecordValid(claim, key.slice('sf:stripe:claim:'.length))) {
      throw new Error('stripe claim malformed or missing required fields: ' + key);
    }
    if (!claim.appliedAt) {
      /* L2 round 7 (Marcus spec): a BLOCKED claim is retried
         through the same completion path as any other
         unapplied claim — round 6 skipped blocked claims
         entirely, so a blocker that later cleared (a repaired
         mode configuration, a released binding) never healed
         without a fresh buyer verify. sfCompleteStripeClaim
         re-runs its full validation (mode evidence, binding
         invariant, premium-active guard) on every attempt:
         a completion counts healed; the premium-active
         deferral below stays a processed, reported state;
         every other outcome throws and the key stays in the
         retry backlog. */
      if (await sfCompleteStripeClaim(claim)) { claimsHealed++; return; }
      /* L2 round 6 (Marcus spec): a REJECTED pending claim is
         failed/incomplete work, never silently completed.
         Re-read the stored claim: a 'premium-active' deferral
         is a reported, self-resolving state (the payer's own
         later verify completes it once Premium lapses) and
         counts as reported; a mode/binding rejection — or any
         other uncompleted, unblocked outcome — THROWS, so
         the sweep records the failure and retains the key in
         the retry backlog, run after run, until guarded
         re-verification replaces the claim. */
      const re = await cronPipe([['GET', key]]);
      let nowClaim = null;
      try { nowClaim = JSON.parse(re[0].result || 'null'); } catch (e) { nowClaim = null; }
      if (nowClaim && nowClaim.blocked === 'premium-active') return;
      throw new Error('stripe claim rejected/uncompleted: ' + key
        + (nowClaim && nowClaim.blocked ? ' (' + nowClaim.blocked + ')' : ''));
    }
    if (claim.appliedAt && claim.subId) {
      const idx = await cronPipe([['GET', 'sf:stripe:sub:' + claim.subId]]);
      if (!(idx[0].result === claim.email)) {
        await cronPipe([['SET', 'sf:stripe:sub:' + claim.subId, claim.email]]);
        claimsHealed++;
      }
    }
  });
  /* M8 — gift reconciliation sweep: heal any gift state a
     crashed redemption left split, in EVERY direction. The
     used marker is the authority for WHO consumed a code:
     a marker whose record was never finalized finalizes the
     record; a record marked used without a marker gets its
     marker restored (in the round-4 JSON form, anchored to
     the recorded consumption time); and a finalized
     redemption whose ACCOUNT never received the grant (the
     pre-round-4 split the commit script now makes impossible)
     has the grant applied, anchored to the recorded time. */
  let giftHealed = 0;
  /* M8/L6 round 6: the per-code audit record
     (sf:giftcode:audit:<code>) is repaired ONLY when the
     finalized code record and the used marker AGREE on the
     redeemer and the timestamp — the same agreement the
     fenced commit writes atomically. A disagreement is left
     alone (it is evidence of a split the other branches must
     settle first), never papered over with an inferred audit
     entry. */
  const ensureGiftAudit = async (code, email, at) => {
    const aKey = 'sf:giftcode:audit:' + code;
    /* L6 round 7 (Marcus spec): an EXISTING audit entry is
       evidence — when it disagrees with the marker/record it
       is left exactly as it stands, never rewritten to
       match. Round 6 SET over any mismatch, papering over
       the very disagreement the audit exists to expose. */
    /* L6 round 8 (Marcus spec): the repair is an ATOMIC
       SET NX, not round 7's GET-then-SET — the check and
       the write were two round trips, so a concurrent
       writer could land a conflicting entry between them
       and be overwritten (or a legitimate concurrent repair
       could be duplicated). If SET NX reports the key
       already exists, re-read and accept ONLY an exact
       {code, usedBy, usedAt} match (a concurrent identical
       repair); anything else preserves the existing bytes
       and throws a retryable integrity conflict. An existing
       audit value is NEVER overwritten. */
    const set = await cronPipe([['SET', aKey, JSON.stringify({ code, usedBy: email, usedAt: at }), 'NX']]);
    if (set[0].result === 'OK') { giftHealed++; return; }
    const cur = await cronPipe([['GET', aKey]]);
    let ex = null;
    try { ex = JSON.parse(cur[0].result || 'null'); } catch (e) { ex = null; }
    if (ex && typeof ex === 'object' && ex.code === code && ex.usedBy === email && ex.usedAt === at) return;
    throw new Error('gift audit integrity conflict for ' + code);
  };
  const giftMarkersInfo = await runSweep('sf:giftused:*', async (key) => {
    const code = String(key).slice('sf:giftused:'.length);
    const got = await cronPipe([['GET', sfGiftUsedKey(code)], ['GET', sfGiftCodeKey(code)]]);
    const markerRaw = got[0].result ? String(got[0].result) : '';
    const markerEmail = sfGiftMarkerEmail(markerRaw);
    let rec = null;
    try { rec = JSON.parse(got[1].result || 'null'); } catch (e) { rec = null; }
    if (!markerEmail || !rec || typeof rec !== 'object') return;
    if (!rec.usedBy) {
      rec.usedBy = markerEmail;
      if (!rec.usedAt) rec.usedAt = sfGiftMarkerAt(markerRaw) || Date.now();
      await cronPipe([['SET', sfGiftCodeKey(code), JSON.stringify(rec)]]);
      giftHealed++;
    }
    if (rec.usedBy === markerEmail) {
      const agreeAt = sfGiftMarkerAt(markerRaw);
      if (agreeAt > 0 && Number(rec.usedAt || 0) === agreeAt) {
        await ensureGiftAudit(code, markerEmail, agreeAt);
      }
      const usr = await cronLoadUser(markerEmail);
      if (usr && !(usr.giftGrant && usr.giftGrant.code === code)) {
        const months = (Number(rec.months) > 0 && Number(rec.months) <= 120) ? Math.floor(Number(rec.months)) : 12;
        /* M11 round 5: a healed grant that detaches a Stripe
           binding also cleans the detached subscription's
           index mapping (atomic compare-delete; idempotent —
           sfCasDel throws on a store failure, so the sweep
           records this key as failed rather than healed). */
        const healPrevSub = (usr.stripe && typeof usr.stripe === 'object' && usr.stripe.subscription)
          ? String(usr.stripe.subscription) : '';
        sfApplyGiftGrantTo(usr, code, months, rec.usedAt || sfGiftMarkerAt(markerRaw) || Date.now());
        await cronPipe([['SET', sfUserKey(usr.email), JSON.stringify(usr)]]);
        if (healPrevSub && usr.stripe === null) await sfCasDel('sf:stripe:sub:' + healPrevSub, markerEmail);
        giftHealed++;
      }
    }
  });
  const giftRecordsInfo = await runSweep('sf:giftcode:*', async (key) => {
    const code = String(key).slice('sf:giftcode:'.length);
    /* Round 6: the sweep pattern also matches the per-code
       audit keys (sf:giftcode:audit:<code>) and the legacy
       shared list key — neither is a code record. */
    if (code.indexOf('audit:') === 0 || code === 'redeemed') return;
    const got = await cronPipe([['GET', sfGiftCodeKey(code)]]);
    let rec = null;
    try { rec = JSON.parse(got[0].result || 'null'); } catch (e) { rec = null; }
    if (rec && typeof rec === 'object' && rec.usedBy) {
      const m = await cronPipe([['GET', sfGiftUsedKey(code)]]);
      if (!m[0].result) {
        await cronPipe([['SET', sfGiftUsedKey(code), JSON.stringify({ email: String(rec.usedBy), at: rec.usedAt || Date.now() }), 'NX']]);
        giftHealed++;
      } else {
        /* M8/L6 round 6: marker present — repair the per-code
           audit entry when marker and record agree on
           redeemer + timestamp. */
        const mEmail = sfGiftMarkerEmail(String(m[0].result));
        const mAt = sfGiftMarkerAt(String(m[0].result));
        if (mEmail === rec.usedBy && mAt > 0 && Number(rec.usedAt || 0) === mAt) {
          await ensureGiftAudit(code, String(rec.usedBy), mAt);
        }
      }
    }
  });
  /* M10 round 4 — pending-attribution drain: signups whose
     referral commit could not land (lock contention, a lost
     commit answer) parked a pending record instead of losing
     the attribution; process them through the same fenced
     commit the live path uses. */
  let pendingProcessed = 0;
  const pendingInfo = await runSweep('sf:ref:pending:*', async (key) => {
    const email = String(key).slice('sf:ref:pending:'.length);
    if (await sfProcessPendingReferral(email)) pendingProcessed++;
  });
  /* M4 round 3 — purge the legacy cache namespace outright.
     Reads have ignored sf:prod:* since the round-2 versioning
     (only sfTrustedRecord-stamped sf:prod2:* records are ever
     served); this sweep deletes the historical records
     themselves so pre-gate poisoned data does not sit in the
     store forever. The match pattern cannot touch the trusted
     namespace: 'sf:prod:' vs 'sf:prod2:'.
     M4 round 5: the purge count is EXACT — a key counts only
     when its DEL result is 1 (a record actually removed);
     result 0 (already absent — e.g. a retry of a delete whose
     first answer was lost) does NOT increment, and a command
     error or malformed result fails the key (retry backlog),
     never counts it. */
  const purgeInfo = await runSweep('sf:prod:*', async (key) => {
    const out = await cronPipe([['DEL', key]]);
    const r = out[0].result;
    if (r === 1) return 1;
    if (r === 0) return 0;
    throw new Error('cron store: malformed DEL result');
  });
  const legacyPurged = purgeInfo.ops;
  /* L4 round 4 — legacy-basis grant audit (REPORT ONLY).
     Referral grants minted before the verified-basis rule
     (round 3) carry no basis tag; they are counted here so the
     operator sees exactly how many standing grants predate
     the rule. Nothing is revoked or mutated — unwinding a
     granted reward is the owner's product decision. Round 5:
     the read goes through cronPipe like every other cron
     store operation — a failed read is REPORTED (and makes
     the run incomplete) instead of silently counting zero. */
  let legacyBasisGrants = 0;
  let grantsReadFailed = false;
  try {
    /* Round 5E (M10): the audit reader supports BOTH
       representations — the legacy JSON list at sf:ref:grants
       and the per-grant keys sf:ref:grant:* written since
       round 5E. Legacy-basis counting is unchanged: entries
       with no basis tag, from either representation. */
    const g = await cronPipe([['GET', 'sf:ref:grants']]);
    const grants = JSON.parse(g[0].result || '[]');
    if (Array.isArray(grants)) {
      legacyBasisGrants = grants.filter((e) => e && !e.basis).length;
    }
  } catch (e) { grantsReadFailed = true; }
  /* M4 round 6 (Marcus spec): the per-grant audit scan runs
     through the SAME persisted/leased continuation machinery
     as every other sweep — round 5's hand-rolled loop stopped
     after 50 pages and called the result complete, silently
     under-counting the audit past 10,000 entries. Now the
     scan either exhausts the keyspace (cursor + backlog prove
     it) or the run reports incomplete and resumes next time.
     A malformed SCAN result fails the page through cronPipe,
     never a silent break. */
  const grantsInfo = await runSweep('sf:ref:grant:*', async (key) => {
    const gv = await cronPipe([['GET', key]]);
    if (!gv[0].result) return;
    try { const e = JSON.parse(gv[0].result); if (e && !e.basis) legacyBasisGrants++; } catch (e2) { /* skip corrupt entry */ }
  });
  void grantsInfo;
  const failures = [];
  for (const info of sweepInfos) for (const f of info.failures) failures.push(info.pattern + ' :: ' + f);
  if (grantsReadFailed) failures.push('sf:ref:grants :: read failed');
  const complete = !!(sweepInfos.every((i) => i.complete) && !grantsReadFailed);
  const sweeps = {};
  for (const info of sweepInfos) {
    sweeps[info.pattern] = {
      complete: info.complete, exhausted: info.exhausted, pages: info.pages,
      processed: info.processed, cursor: info.cursor, backlog: info.backlog || 0,
      failures: info.failures,
    };
  }
  try { await sfCasDel('sf:cron:lease', leaseTok); } catch (e) { /* the lease TTL is the backstop */ }
  return res.status(200).json({
    ok: true, complete, checked, changed, giftHealed, legacyPurged,
    claimsHealed, pendingProcessed, legacyBasisGrants,
    failures, sweeps,
  });
}
/* ---- Server-side product cache writes (M4) ----
   The ONLY writers of sf:prod2:* records are this server (after its
   own OFF/OBF fetch in the scan gate) and the SF_PUT_KEY admin
   path. The record builder mirrors the page's own computations
   (allergen text+tag merge, iron, 0-100 nutriscore) so a cache hit
   renders exactly like the live lookup it came from. */
async function sfCacheStoreRecord(kind, code, rec, prov) {
  if (!SF_KINDS[kind] || !rec || typeof rec !== 'object') return false;
  /* The provenance marker is stamped HERE, by the server-side
     writer: 'srv' for the server's own OFF/OBF fetch path
     (default), 'admin' only when the SF_PUT_KEY import path
     asks for it explicitly. A prov arriving ON the record
     (caller-supplied) is always overwritten. */
  rec.prov = prov === 'admin' ? 'admin' : 'srv';
  await upstashPipeline([['SET', sfProdKey(kind, code), JSON.stringify(rec), 'EX', '15552000']]);
  return true;
}
const SF_ALLERGEN_RES = [
  { name: 'Milk', rx: /\bmilk\b|whey|casein|lactose|\bbutter\b|\bcream\b|cheese|yogurt|yoghurt|\bghee\b/i },
  { name: 'Egg', rx: /\beggs?\b|albumin|mayonnaise|lysozyme/i },
  { name: 'Peanut', rx: /peanut/i },
  { name: 'Tree Nuts', rx: /almond|walnut|cashew|hazelnut|pecan|pistachio|macadamia|brazil nut|coconut|chestnut|pine nut/i },
  { name: 'Soy', rx: /\bsoy\b|soya|soybean|tofu|edamame/i },
  { name: 'Wheat / Gluten', rx: /wheat|gluten|barley|\brye\b|semolina|spelt/i },
  { name: 'Fish', rx: /\bfish\b|anchov|salmon|\btuna\b|\bcod\b|sardine|mackerel/i },
  { name: 'Shellfish', rx: /shellfish|shrimp|crab|lobster|\bclam|oyster|scallop|mussel/i },
  { name: 'Sesame', rx: /sesame|tahini/i },
];
const SF_ALLERGEN_TAG_MAP = {
  milk: 'Milk', eggs: 'Egg', egg: 'Egg',
  peanuts: 'Peanut', peanut: 'Peanut',
  nuts: 'Tree Nuts', almonds: 'Tree Nuts', hazelnuts: 'Tree Nuts', walnuts: 'Tree Nuts',
  'cashew-nuts': 'Tree Nuts', 'pecan-nuts': 'Tree Nuts', pistachios: 'Tree Nuts',
  'macadamia-nuts': 'Tree Nuts', 'brazil-nuts': 'Tree Nuts', chestnuts: 'Tree Nuts', 'pine-nuts': 'Tree Nuts',
  soybeans: 'Soy', soy: 'Soy', soya: 'Soy',
  gluten: 'Wheat / Gluten', wheat: 'Wheat / Gluten',
  fish: 'Fish',
  crustaceans: 'Shellfish', crustacean: 'Shellfish', shellfish: 'Shellfish', molluscs: 'Shellfish', mollusks: 'Shellfish',
  'sesame-seeds': 'Sesame', sesame: 'Sesame',
};
function sfAllergensFromText(text) {
  const raw = ' ' + String(text || '') + ' ';
  return SF_ALLERGEN_RES.filter((a) => a.rx.test(raw)).map((a) => a.name);
}
function sfAllergensFromTags(tags) {
  const found = [];
  if (Array.isArray(tags)) {
    tags.forEach((tg) => {
      const key = String(tg || '').trim().toLowerCase().replace(/^[a-z]{2}:/, '');
      const name = SF_ALLERGEN_TAG_MAP[key];
      if (name && found.indexOf(name) === -1) found.push(name);
    });
  }
  return SF_ALLERGEN_NAMES.filter((n) => found.indexOf(n) !== -1);
}
function sfMergeAllergenLists(a, b) {
  const seen = [];
  [a, b].forEach((list) => {
    if (Array.isArray(list)) list.forEach((n) => {
      if (SF_ALLERGEN_NAMES.indexOf(n) !== -1 && seen.indexOf(n) === -1) seen.push(n);
    });
  });
  return SF_ALLERGEN_NAMES.filter((n) => seen.indexOf(n) !== -1);
}
function sfOffAllergenTags(prod) {
  let tags = [];
  if (!prod) return tags;
  if (Array.isArray(prod.allergens_tags)) tags = tags.concat(prod.allergens_tags);
  const afi = prod.allergens_from_ingredients;
  if (Array.isArray(afi)) tags = tags.concat(afi);
  else if (typeof afi === 'string' && afi.trim()) tags = tags.concat(afi.split(',').map((s) => s.trim()));
  return tags;
}
function sfIronToMg(v, unit) {
  if (typeof v !== 'number' || !isFinite(v) || v <= 0) return null;
  const u = String(unit || 'g').toLowerCase();
  if (u === 'g') return v * 1000;
  if (u === 'mg') return v;
  if (u === 'µg' || u === 'μg' || u === 'ug' || u === 'mcg') return v / 1000;
  return null;
}
function sfIronFromNutriments(nutr) {
  if (!nutr || typeof nutr !== 'object') return null;
  let mg = sfIronToMg(nutr.iron_serving, nutr.iron_unit);
  if (mg !== null) return { mg: Math.round(mg * 100) / 100, basis: 'serving' };
  mg = sfIronToMg(nutr.iron_100g, nutr.iron_unit);
  if (mg === null && typeof nutr.iron === 'number') mg = sfIronToMg(nutr.iron, 'g');
  if (mg !== null) return { mg: Math.round(mg * 100) / 100, basis: '100g' };
  return null;
}
function sfNutriPts(v, th) { let p = 0; for (let i = 0; i < th.length; i++) { if (v > th[i]) p++; } return p; }
function sfNutriScorePoints(nutr) {
  if (!nutr || typeof nutr !== 'object') return null;
  const num = (v) => (typeof v === 'number' && isFinite(v) && v >= 0) ? v : null;
  let kj = num(nutr['energy-kj_100g']);
  if (kj === null) { const kcal = num(nutr['energy-kcal_100g']); if (kcal !== null) kj = kcal * 4.184; }
  if (kj === null) kj = num(nutr.energy_100g);
  const sugars = num(nutr.sugars_100g), satfat = num(nutr['saturated-fat_100g']);
  let sodium = num(nutr.sodium_100g);
  if (sodium !== null) sodium = sodium * 1000;
  if (sodium === null) { const salt = num(nutr.salt_100g); if (salt !== null) sodium = salt / 2.5 * 1000; }
  if (kj === null || sugars === null || satfat === null || sodium === null) return null;
  const fiber = num(nutr.fiber_100g) || 0, protein = num(nutr.proteins_100g) || 0;
  const fruit = num(nutr['fruits-vegetables-nuts-estimate-from-ingredients_100g']) || 0;
  const neg = sfNutriPts(kj, [335, 670, 1005, 1340, 1675, 2010, 2345, 2680, 3015, 3350])
    + sfNutriPts(sugars, [4.5, 9, 13.5, 18, 22.5, 27, 31, 36, 40, 45])
    + sfNutriPts(satfat, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    + sfNutriPts(sodium, [90, 180, 270, 360, 450, 540, 630, 720, 810, 900]);
  const fiberPts = sfNutriPts(fiber, [0.9, 1.9, 2.8, 3.7, 4.7]);
  const fruitPts = fruit > 80 ? 5 : (fruit > 60 ? 2 : (fruit > 40 ? 1 : 0));
  const proteinPts = sfNutriPts(protein, [1.6, 3.2, 4.8, 6.4, 8.0]);
  const pos = fiberPts + fruitPts + ((neg >= 11 && fruitPts < 5) ? 0 : proteinPts);
  return neg - pos;
}
function sfNutriScoreFromProduct(prod) {
  if (!prod) return null;
  let pts = null, computed = false;
  if (typeof prod.nutriscore_score === 'number' && isFinite(prod.nutriscore_score)) pts = prod.nutriscore_score;
  else if (prod.nutriscore_data && typeof prod.nutriscore_data.score === 'number' && isFinite(prod.nutriscore_data.score)) pts = prod.nutriscore_data.score;
  if (pts === null) { pts = sfNutriScorePoints(prod.nutriments); computed = pts !== null; }
  if (pts === null) return null;
  return {
    score100: Math.max(0, Math.min(100, Math.round((40 - pts) / 55 * 100))),
    computed,
    grade: pts <= -1 ? 'a' : (pts <= 2 ? 'b' : (pts <= 10 ? 'c' : (pts <= 18 ? 'd' : 'e'))),
  };
}
/* Build the library record for an OFF product exactly as the page
   used to build it client-side (same merges, same "may contain"
   incompleteness rule). Returns null when there is no ingredient
   list — such a record is never stored. */
function sfRecordFromOffProduct(prod) {
  if (!prod || typeof prod !== 'object') return null;
  const ing = prod.ingredients_text_en || prod.ingredients_text || '';
  if (!String(ing).trim()) return null;
  const merged = sfMergeAllergenLists(sfAllergensFromText(ing), sfAllergensFromTags(sfOffAllergenTags(prod)));
  let algChecked = Array.isArray(prod.allergens_tags);
  const traces = sfAllergensFromTags(prod.traces_tags);
  if (traces.some((a) => merged.indexOf(a) === -1)) algChecked = false;
  return {
    name: String(prod.product_name || prod.product_name_en || '').slice(0, 200),
    ingredients: String(ing).slice(0, 8000),
    src: 'off', ts: Date.now(),
    allergens: merged, allergensChecked: algChecked,
    iron: sfIronFromNutriments(prod.nutriments),
    nutriscore: sfNutriScoreFromProduct(prod),
  };
}
function sfRecordFromObfProduct(prod) {
  if (!prod || typeof prod !== 'object') return null;
  const ing = prod.ingredients_text || prod.ingredients_text_en || '';
  if (!String(ing).trim()) return null;
  return {
    name: String(prod.product_name || prod.product_name_en || '').slice(0, 200),
    brands: String(prod.brands || '').slice(0, 200),
    ingredients: String(ing).slice(0, 8000),
    src: 'obf', ts: Date.now(),
  };
}
/* ---- H2: Stripe webhook (route ?sfwh=1) ----
   Verifies the Stripe signature against STRIPE_WEBHOOK_SECRET and
   applies subscription state to the account bound to that
   subscription (sf:stripe:sub:<id>, written at verify time):
   invoice.paid / invoice.payment_failed / subscription.updated
   re-read the subscription from Stripe and apply it through the
   shared lifecycle state machine (sfApplySubscriptionState);
   subscription deleted revokes through the same machine. Event
   ids are deduplicated in the store (sf:stripe:evt:<id>).
   RAW BODY: Stripe signs
   the exact request bytes. This router's platform parses JSON
   bodies before the handler runs, so the raw bytes are taken from
   req.rawBody / a string body when present; the JSON.stringify
   fallback reproduces Stripe's compact payload byte-for-byte for
   the flat string-keyed shapes Stripe sends, and any mismatch
   simply fails verification (400) — the reconciliation path above
   is the guaranteed route and the webhook is the fast one.
   Dashboard setup (endpoint URL + STRIPE_WEBHOOK_SECRET) is an
   owner step that lands later; until the secret is set this
   handler answers 503 and reconciliation carries renewals. */
async function sfWebhookRawBody(req) {
  if (req && typeof req.rawBody === 'string') return req.rawBody;
  if (req && Buffer.isBuffer(req.rawBody)) return req.rawBody.toString('utf8');
  const b = req && req.body;
  if (typeof b === 'string') return b;
  if (Buffer.isBuffer(b)) return b.toString('utf8');
  if (b && typeof b === 'object') return JSON.stringify(b);
  return null;
}
export async function sfWebhookHandler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  const envAll = process.env;
  const secret = envAll['STRIPE_' + 'WEBHOOK_SECRET'] || '';
  if (!secret) return res.status(503).json({ ok: false, error: 'webhook not configured' });
  /* L2 round 5: a misconfigured Stripe mode/environment
     disables the webhook route entirely — refuse before any
     event is read, claimed or applied. */
  const whCfgErr = sfStripeConfigError();
  if (whCfgErr) return res.status(503).json({ ok: false, error: 'stripe configuration error: ' + whCfgErr });
  res.setHeader('Cache-Control', 'no-store');
  const raw = await sfWebhookRawBody(req);
  if (raw === null || raw === '') return res.status(400).json({ ok: false, error: 'no body' });
  const sig = String((req.headers && req.headers['stripe-signature']) || '');
  let ts = null;
  const v1s = [];
  sig.split(',').forEach((part) => {
    const i = part.indexOf('=');
    if (i < 0) return;
    const k = part.slice(0, i).trim(), v = part.slice(i + 1).trim();
    if (k === 't') ts = v;
    if (k === 'v1') v1s.push(v);
  });
  if (!ts || !v1s.length || !Number.isFinite(Number(ts))) {
    return res.status(400).json({ ok: false, error: 'bad signature header' });
  }
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) {
    return res.status(400).json({ ok: false, error: 'stale signature' });
  }
  const expected = crypto.createHmac('sha256', secret).update(String(ts) + '.' + raw, 'utf8').digest('hex');
  const okSig = v1s.some((v) => {
    try {
      const a = Buffer.from(v, 'hex'), b = Buffer.from(expected, 'hex');
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    } catch (e) { return false; }
  });
  if (!okSig) return res.status(400).json({ ok: false, error: 'signature mismatch' });
  let evt = null;
  try { evt = JSON.parse(raw); } catch (e) { evt = null; }
  if (!evt || typeof evt !== 'object' || !evt.type) {
    return res.status(400).json({ ok: false, error: 'bad event' });
  }
  /* L2 round 2: the event's livemode must be a boolean matching
     the deployment's expected mode — unconditionally. Round 1
     skipped the check whenever either side was unrecognised. */
  if (!sfStripeModeOk(evt.livemode)) {
    return res.status(400).json({ ok: false, error: 'livemode mismatch' });
  }
  /* H2 round 4: deduplication is claim → apply → mark-done.
     Round 2/3 wrote the dedupe marker BEFORE applying and
     swallowed apply errors into a 200 — so an event whose
     apply threw was marked seen, acknowledged, and NEVER
     applied: a renewal could be lost silently with Stripe
     believing it was delivered. Now the done marker
     (sf:stripe:evt:<id>, 30 days) is written only AFTER a
     successful apply; a short-lived claim
     (sf:stripe:evtclaim:<id>, 15 min) stops concurrent
     deliveries double-applying; and an apply failure deletes
     the claim and answers 500 so Stripe retries — the retry
     finds no done marker and applies for real. (Migration
     note: events marked under the round-3 scheme in the 7
     days before this ships keep their marker; reconciliation
     is the backstop for any renewal among them.) */
  const evtId = evt.id ? String(evt.id) : '';
  const doneKey = evtId ? 'sf:stripe:evt:' + evtId : '';
  const evtClaimKey = evtId ? 'sf:stripe:evtclaim:' + evtId : '';
  let claimHeld = false;
  if (evtId) {
    try {
      const done = await upstashPipeline([['GET', doneKey]]);
      if (done && done[0] && done[0].result) {
        return res.status(200).json({ ok: true, received: true, deduped: true });
      }
      const claim = await upstashPipeline([['SET', evtClaimKey, '1', 'NX', 'EX', '900']]);
      if (!claim || !claim[0] || claim[0].result !== 'OK') {
        /* H2 round 5 step 1 (Marcus spec): another delivery
           holds the claim and is applying this event right now
           (or crashed mid-apply — the 15-minute claim expiry
           is the backstop). Round 4 ACKNOWLEDGED this with a
           200, so Stripe stopped retrying even though THIS
           delivery never applied anything; if the claim holder
           then failed without marking done, the event could be
           lost. Now an unacquired claim answers a retryable
           503 WITHOUT applying the event and WITHOUT writing
           the done marker — Stripe redelivers, and the
           redelivery applies the event once the claim is
           released or expires. */
        return res.status(503).json({ ok: false, error: 'event is being processed', retry: true });
      }
      claimHeld = true;
    } catch (e) { /* dedupe store down: applying twice is idempotent by design */ }
  }
  let applyFailed = false;
  try {
    const obj = (evt.data && evt.data.object) || {};
    if (evt.type === 'invoice.paid' || evt.type === 'invoice.payment_failed'
        || evt.type === 'customer.subscription.updated' || evt.type === 'customer.subscription.deleted') {
      const subId = evt.type.indexOf('invoice.') === 0 ? String(obj.subscription || '') : String(obj.id || '');
      /* H2 round 7 (Marcus spec): STRICT index + account
         reads. A confirmed absent index is the explicit
         no-associated-account case (a successful no-op — the
         event may still be marked done). A failed/malformed
         read, or an index naming a missing or corrupt
         account, THROWS into the retryable apply-failure path
         below: no 200, no done marker, the claim is released
         (or expires) and Stripe redelivers. */
      const whEmail = subId ? await sfStripeIndexEmailStrict(subId) : null;
      const u = whEmail ? await sfLoadUserStrict(whEmail) : null;
      if (u) {
        /* The subscription is re-read from Stripe and applied
           through the shared lifecycle state machine — renewals
           extend, past_due (invoice.payment_failed lands here)
           caps at period end, deletion revokes. For a deleted
           subscription the event object itself is the fallback
           if the re-read is unavailable. */
        let sub = await sfStripeFetchSubscription(subId);
        if (!sub && evt.type === 'customer.subscription.deleted') sub = obj;
        /* M11 round 7: the apply commits through the CAS
           helper against a FRESH snapshot — a gift detachment
           that landed during the Stripe fetch turns this
           delivery into a processed no-op instead of being
           overwritten by the stale snapshot loaded above. A
           CAS failure throws → the outer catch answers 500
           and Stripe redelivers. */
        if (sub) await sfCommitSubscriptionLifecycle(whEmail, subId, sub);
      }
    }
  } catch (e) {
    applyFailed = true;
    console.error('sf webhook apply failed', evt.type, e && e.message);
  }
  if (applyFailed) {
    if (claimHeld) {
      try { await upstashPipeline([['DEL', evtClaimKey]]); } catch (e) { /* the claim TTL is the backstop */ }
    }
    /* NOT acknowledged: Stripe retries, and the retry applies. */
    return res.status(500).json({ ok: false, error: 'apply failed' });
  }
  if (evtId) {
    /* H2 round 6 (Marcus spec): the done-marker SET is itself
       validated. Round 5 swallowed its failure into the 200 —
       a marker that never landed still acknowledged the event
       as done... and a marker write that FAILED after a
       successful apply must never be reported as done either:
       on a failed, malformed or ambiguous acknowledgement we
       release the claim best-effort (its 15-minute expiry is
       the backstop) and answer a retryable 500, preserving
       apply-before-done ordering — the redelivery re-applies
       idempotently and only then marks done. */
    let marked = false;
    try {
      await sfSetStrict(doneKey, '1', ['EX', '2592000']);
      marked = true;
    } catch (e) { marked = false; }
    if (!marked) {
      if (claimHeld) {
        try { await upstashPipeline([['DEL', evtClaimKey]]); } catch (e) { /* the claim TTL is the backstop */ }
      }
      return res.status(500).json({ ok: false, error: 'completion unconfirmed' });
    }
    if (claimHeld) {
      try { await upstashPipeline([['DEL', evtClaimKey]]); } catch (e) { /* the claim TTL is the backstop */ }
    }
  }
  return res.status(200).json({ ok: true, received: true });
}

export async function sfHandler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  if (!((process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) ||
        (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN))) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
  res.setHeader('Cache-Control', 'no-store');
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad body' });
  const action = String(body.action || '');
  try {
    /* ---------- Round 5E (L5): centralized cookie-session resolver ----------
       Every authenticated Safe Foods action resolves its session
       from the __Host-sf_session COOKIE here, once: the resolved
       token replaces any client-supplied body token (body tokens
       are IGNORED for normal actions — a body-token-only request
       fails downstream as not signed in). Cookie-authenticated
       POST mutations require an exact configured Origin and the
       session CSRF token (X-SF-CSRF, constant-time compare)
       BEFORE any state is touched. Signup/signin/verification/
       bootstrap/migration require an expected Origin. Signout is
       idempotent: with no live session it succeeds without CSRF
       (a duplicate delivery is harmless); with a live session it
       is a full mutation and requires Origin + CSRF. */
    const SF_ORIGIN_ACT = { sfSignup: 1, sfSignin: 1, sfVerifyEmail: 1, sfResendVerification: 1, sfCsrf: 1, sfSessionMigrate: 1 };
    /* M9 round 10 note: sfLinkStart / sfLinkConfirm are NOT
       origin-bootstrap actions — they are ordinary
       authenticated mutations, so they take the generic path
       below (cookie session resolved into body.token, Origin
       + CSRF enforced whenever a session is live). */
    const SF_PUBLIC_ACT = { sfGet: 1, sfPut: 1, sfMatchNames: 1 };
    if (SF_ORIGIN_ACT[action] && !sfOriginOk(req)) {
      return res.status(403).json({ ok: false, error: 'origin not allowed' });
    }
    if (action === 'sfCsrf' || action === 'sfMe') {
      body.token = sfCookieSessionToken(req);
    } else if (action === 'sfGet') {
      body.token = sfCookieSessionToken(req);
    } else if (!SF_PUBLIC_ACT[action] && !SF_ORIGIN_ACT[action]) {
      const ct = sfCookieSessionToken(req);
      body.token = ct;
      if (ct) {
        if (action === 'sfSignout') {
          const so = await upstashPipeline([['GET', sfSessKey(ct)]]);
          const live = !!(so && so[0] && so[0].result);
          if (live && !(sfOriginOk(req) && (await sfCsrfOk(req, ct)))) {
            return res.status(403).json({ ok: false, error: 'csrf check failed' });
          }
        } else if (!(sfOriginOk(req) && (await sfCsrfOk(req, ct)))) {
          return res.status(403).json({ ok: false, error: 'csrf check failed' });
        }
      }
    }
    /* ---------- product library ----------
       sfGet stays a public READ for food/product records, with two
       audit fixes (M1): a per-IP rate limit, and cosmetics records
       (kind 'beauty') now require the same paid-Premium entitlement
       as the scan gate — the cache read no longer bypasses the
       cosmetics gate. sfPut is NO LONGER PUBLIC (M4): the shared
       cache is written by the server itself after its own OFF/OBF
       fetch in the scan gate; an external sfPut must present the
       SF_PUT_KEY admin token (the offline seed script's route). */
    if (action === 'sfGet' || action === 'sfPut') {
      const kind = String(body.kind || '');
      const code = String(body.code || '').replace(/\D/g, '');
      if (!SF_KINDS[kind] || code.length < 6 || code.length > 14) {
        return res.status(400).json({ ok: false, error: 'bad product key' });
      }
      if (action === 'sfGet') {
        if (await sfRateHit(req, 'get', 240, 60)) {
          return res.status(429).json({ ok: false, error: 'rate limited' });
        }
        if (kind === 'beauty') {
          const bu = await sfSessionUser(body.token);
          /* M1 round 10: the gift rail's proof is the
             persisted redeemed record — validate it for this
             request before the provenance check below. */
          await sfPaidProof(bu);
          /* M1: payment provenance — a plan stamped by the
             SF_TEST_MODE stub (subSource 'test-stub') is a test
             artifact, not a paid Premium, and must not open the
             cosmetics gate if test mode is ever enabled on a
             live deployment (round 3: the shared sfStubPaid
             rule, applied on every paid surface).
             H2 round 9 (Marcus spec): the account this read
             derives an entitlement from must ALSO pass the
             shared strict record validator — a present-but-
             malformed account record (wrong-typed fields, an
             email that disagrees with its key) confers nothing
             here, exactly as it confers nothing in claim
             completion or the lifecycle commit. */
          if (!bu || !sfAccountRecordValid(bu, bu.email) || bu.plan !== 'premium' || !sfStubPaid(bu)) {
            return res.status(200).json({ ok: true, hit: false, premiumRequired: true });
          }
        }
        const out = await upstashPipeline([['GET', sfProdKey(kind, code)]]);
        const raw = out && out[0] && out[0].result;
        /* M4 round 2: only provenance-stamped records from the
           versioned namespace are served — anything else is a
           miss, exactly like a product we have never seen. */
        const p = sfTrustedRecord(raw);
        if (p) return res.status(200).json({ ok: true, hit: true, product: p });
        return res.status(200).json({ ok: true, hit: false });
      }
      /* sfPut (admin only, M4) */
      const putKey = String(process.env.SF_PUT_KEY || '');
      const givenKey = String(body.adminKey || '');
      let keyOk = false;
      if (putKey && givenKey) {
        const a = Buffer.from(givenKey), b = Buffer.from(putKey);
        keyOk = a.length === b.length && crypto.timingSafeEqual(a, b);
      }
      if (!keyOk) return res.status(403).json({ ok: false, error: 'sfPut requires the admin key' });
      const name = String(body.name || '').slice(0, 200);
      const ingredients = String(body.ingredients || '').slice(0, 8000);
      if (!ingredients.trim()) return res.status(400).json({ ok: false, error: 'ingredients required' });
      /* M4 round 2: the import's source is constrained to the
         two real databases (an arbitrary caller string is not a
         provenance), and the record's provenance marker is set
         by the server — a caller-supplied prov is ignored, then
         overwritten by sfCacheStoreRecord's stamp below... the
         admin path stamps 'admin' explicitly so an imported
         record is distinguishable from a server-fetched one. */
      const rec = { name, ingredients, src: (body.src === 'obf' ? 'obf' : 'off'), ts: Date.now() };
      if (Array.isArray(body.allergens)) {
        /* Allergen names are normalized against the fixed big-9
           list — arbitrary caller strings are dropped (M4). */
        rec.allergens = SF_ALLERGEN_NAMES.filter((n) => body.allergens.indexOf(n) !== -1);
        rec.allergensChecked = body.allergensChecked === true;
      }
      /* Iron rides along verbatim (object, or null = the product
         listed no iron data) so library hits and the offline pack
         render exactly like the live lookup. */
      if (body.iron && typeof body.iron === 'object' && typeof body.iron.mg === 'number' && body.iron.mg > 0) {
        rec.iron = { mg: body.iron.mg, basis: body.iron.basis === 'serving' ? 'serving' : '100g' };
      } else if (body.iron === null) {
        rec.iron = null;
      }
      /* Nutrition score rides along too (validated {score100,
         computed, grade} object, or null = the record carried no
         usable score) so library hits and the offline pack render
         the same 0-100 gauge as the live lookup. The grade is kept
         for internal use only; it is never displayed. */
      if (body.nutriscore && typeof body.nutriscore === 'object' && typeof body.nutriscore.score100 === 'number' && isFinite(body.nutriscore.score100)) {
        rec.nutriscore = { score100: Math.max(0, Math.min(100, Math.round(body.nutriscore.score100))), computed: body.nutriscore.computed === true, grade: /^[a-e]$/.test(String(body.nutriscore.grade || '')) ? String(body.nutriscore.grade) : '' };
      } else if (body.nutriscore === null) {
        rec.nutriscore = null;
      }
      await sfCacheStoreRecord(kind, code, rec, 'admin');
      return res.status(200).json({ ok: true, stored: true });
    }
    /* ---------- accounts ---------- */
    if (action === 'sfSignup') {
      const email = sfNormEmail(body.email);
      const pw = String(body.password || '');
      if (!email) return res.status(400).json({ ok: false, error: 'bad email' });
      if (pw.length < 8 || pw.length > 200) return res.status(400).json({ ok: false, error: 'password must be at least 8 characters' });
      /* N1 round 5 (Marcus spec): aggregate admission BEFORE
         the existence check and password hashing below. Signup
         consumes one signup-bucket token and one shared
         auth-work token, atomically; it can NEVER spend the
         sign-in reserve, so a signup flood cannot starve
         sign-ins of their reserved capacity. Exhausted budget
         → 429 + Retry-After; store/script failure → fail
         CLOSED with 503 + a short Retry-After, before any
         account-specific work. This is capacity admission keyed
         on fixed global buckets — not an account-keyed refusal:
         no address is singled out and no account is locked. */
      let admSignup;
      try { admSignup = await sfAuthAdmit('signup'); } catch (e) {
        res.setHeader('Retry-After', '5');
        return res.status(503).json({ ok: false, unavailable: true, error: 'service unavailable — try again shortly' });
      }
      if (!admSignup.ok) {
        res.setHeader('Retry-After', String(admSignup.retryAfter));
        return res.status(429).json({ ok: false, error: 'too many sign-ups right now — try again shortly' });
      }
      /* L4: signup is throttled per IP (20/hour) — account minting
         is the referral-farming surface, it does not need volume. */
      if (await sfRateHit(req, 'signup', 20, 3600)) {
        return res.status(429).json({ ok: false, error: 'too many sign-ups — try again later' });
      }
      /* L4 (round 2 rework): a per-EMAIL creation ceiling joins
         the per-IP one — 5 attempts per address per hour,
         counted on EVERY attempt for the address (including
         ones the existence check below will refuse), so
         hammering one address is capped whether or not the
         account exists. A real person never needs 5; a farm
         minting against one address does. (Round 5 note: the
         aggregate N1 admission above is NOT the round-1 global
         cap — it is endpoint-bucket capacity with a protected
         sign-in reserve, keyed on no account, and it refuses
         work, never an identity.) */
      if (await sfRateHitKey('email:' + email, 'signupemail', 5, 3600)) {
        return res.status(429).json({ ok: false, error: 'too many sign-ups — try again later' });
      }
      /* Round 5E (L4): server-verified anti-automation
         challenge — BEFORE password hashing and BEFORE account
         creation, and fail-closed: an invalid challenge, or an
         unavailable/unconfigured verifier (outside the local
         test fake), refuses the signup here. See
         sfChallengeVerify for the adapter seam. */
      if (!(await sfChallengeVerify(req, body))) {
        return res.status(403).json({ ok: false, error: 'challenge failed — please retry' });
      }
      if (await sfLoadUser(email)) return res.status(409).json({ ok: false, error: 'account exists — sign in instead' });
      /* Round 5E (L4): EMAIL VERIFICATION LIFECYCLE. The account
         is created UNVERIFIED (emailVerified:false) and signup
         returns pending-verification WITHOUT a usable session;
         the seven-day trial does NOT start here — it starts at
         confirmation (sfVerifyEmail), which is also the only
         moment a session is issued. A random one-time token is
         generated, only its HASH is persisted, and the plaintext
         goes out through the mail adapter (sfStartVerification).
         Verification state is never accepted from the client.
         The referral milestone GRANT continues to fire only on
         counted referrals whose accounts are verified
         (sfReferralGrantPrepare, basis:'verified'). */
      const now = Date.now();
      /* H1 round 2: every account carries an immutable random id
         from birth — the owner gate pins to it, never to email. */
      const u = { id: crypto.randomUUID(), email, emailVerified: false, ph: await sfHashPassword(pw), created: now, trialEnds: 0, plan: null, planExpires: 0, subSource: null };
      /* Round 5E (M10): ONE Lua transition creates the account
         (SET NX) and — for a valid referral code — writes the
         durable referral OUTBOX intent in the same transition
         (SF_LUA_SIGNUP_COMMIT reads/validates sf:refcode:<code>
         and rejects self-referral). Two simultaneous signups for
         one email produce exactly one account; a valid referral
         is never reported successful unless account AND retry
         intent are both durably committed — a script failure
         throws and the signup answers unavailable, with neither
         half committed. No valid referral → ordinary signup. */
      const refCode = sfSanitizeRefCode(body.ref);
      const vhash = scanGateVisitorHash(req);
      /* M9 round 7 (Marcus spec): the outbox intent also
         carries the SERVER-DERIVED legacy visitor identities
         for this signup (the canonical-legacy and token
         derivations, deduplicated, the canonical hash itself
         excluded). The pending processor may run later from a
         different IP and cannot re-derive them — round 6's
         outbox carried only the canonical hash, so a queued
         referral bypassed the legacy dedupe the live path
         applies. Only the canonical marker is ever written;
         these are probe-only identities. */
      const legacyVhashes = [scanGateCanonicalLegacyVisitorHash(req), scanGateTokenVisitorHash(req)]
        .filter((h, i, a) => h && h !== vhash && a.indexOf(h) === i);
      const outboxJson = refCode
        ? JSON.stringify({ email, code: refCode, vhash, legacyVhashes, at: now }) : '';
      const commit = await sfEval(SF_LUA_SIGNUP_COMMIT,
        [sfUserKey(email), sfRefPendingKey(email), refCode ? sfRefCodeKey(refCode) : sfRefCodeKey('')],
        [email, JSON.stringify(u), refCode, outboxJson, String(u.id || '')]);
      if (commit === 'exists') {
        return res.status(409).json({ ok: false, error: 'account exists — sign in instead' });
      }
      /* Fast path: run the SAME pending processor synchronously;
         if it cannot land now, the durable outbox intent remains
         for a later drain (cron / next processing) — the
         attribution is not lost. */
      if (commit === 'ok-ref') {
        try { await sfProcessPendingReferral(email); } catch (e) { /* outbox retains it */ }
      }
      /* L4 round 6: a failed delivery is REPORTED, never
         dressed as "email sent" — the account stays safely
         unverified and the client keeps the resend route
         available (deliveryFailed:true). */
      const delivery = await sfStartVerification(email);
      return res.status(200).json({ ok: true, pendingVerification: true, email, account: sfAccountView(u), deliveryFailed: !delivery.delivered });
    }
    if (action === 'sfVerifyEmail') {
      /* Round 5E (L4 + M9): confirm an email-verification token.
         Only a valid, unexpired, unconsumed token whose hash
         matches the stored record verifies — atomically
         (SF_LUA_VERIFY_CONSUME): the token is consumed, the
         account is stamped emailVerified=true, the seven-day
         trial STARTS, and only then is a session issued (the
         __Host- cookie; the JSON carries the CSRF token, never
         the bearer). Invalid/expired/replayed/replaced tokens
         change nothing. On success the referrer's milestone is
         re-evaluated through the existing verified-count path
         (sfMaybeGrantReferralMilestone → sfReferralGrantPrepare,
         basis:'verified'). */
      const email = sfNormEmail(body.email);
      const token = String(body.token || '');
      if (!email || !token) return res.status(400).json({ ok: false, error: 'bad verification' });
      const u = await sfLoadUser(email);
      if (!u) return res.status(400).json({ ok: false, error: 'bad verification' });
      const now = Date.now();
      const prepared = Object.assign({}, u, {
        emailVerified: true,
        /* M9 round 9: the verified principal is stamped in
           this same atomic consume — the single-use flow is
           what establishes it, so it can never be attached to
           an account that has not completed verification. */
        verifiedPrincipal: sfVerifiedPrincipalFor(email),
        trialEnds: (u.trialEnds || 0) > now ? u.trialEnds : now + SF_TRIAL_MS,
      });
      let consumed = 0;
      try {
        consumed = parseInt(await sfEval(SF_LUA_VERIFY_CONSUME,
          [sfVerifyKey(email), sfUserKey(email)],
          [sfTokenHash(token), now, JSON.stringify(prepared)]), 10) || 0;
      } catch (e) { consumed = 0; }
      if (consumed !== 1) {
        return res.status(400).json({ ok: false, error: 'invalid or expired verification code' });
      }
      Object.assign(u, prepared);
      await sfEnsureAccountId(u);
      if (u.referredBy) {
        try {
          /* M9 round 10: the owner resolves through the ID
             index; an unresolvable entry simply defers the
             milestone re-evaluation to the owner's next view. */
          const ownerRes = await sfResolveRefOwner(u.referredBy);
          if (ownerRes && ownerRes.email !== email) await sfMaybeGrantReferralMilestone(ownerRes.email);
        } catch (e) { /* the grant re-evaluates on the owner's next view too */ }
      }
      const csrf = await sfIssueSession(res, email);
      return res.status(200).json({ ok: true, csrf, account: sfAccountView(u) });
    }
    if (action === 'sfResendVerification') {
      /* Round 5E (L4): throttled resend — a resend inside the
         minimum interval is refused, and a successful resend
         INVALIDATES the prior token (the stored hash is
         overwritten by sfStartVerification). The answer does
         not reveal whether an account exists. */
      const email = sfNormEmail(body.email);
      if (!email) return res.status(400).json({ ok: false, error: 'bad email' });
      const u = await sfLoadUser(email);
      /* L4 round 6: !== true (not === false) so a legacy record
         with the field MISSING can also receive a code and
         verify voluntarily — the grandfathering predicate's
         companion route (see sfSigninAllowedByVerification). */
      if (u && u.emailVerified !== true) {
        const out = await upstashPipeline([['GET', sfVerifyKey(email)]]);
        let rec = null;
        try { rec = JSON.parse((out && out[0] && out[0].result) || 'null'); } catch (e) { rec = null; }
        if (rec && rec.sentAt && (Date.now() - rec.sentAt) < SF_VERIFY_RESEND_MIN_MS) {
          return res.status(429).json({ ok: false, error: 'please wait before requesting another code' });
        }
        /* L4 round 6: delivery failure is a retryable 503, not
           a silent ok:true — the account stays unverified and
           the user is told the email did not go out. (The
           neutral 200 below still covers unknown accounts, so
           nothing about existence leaks.) */
        const delivery = await sfStartVerification(email);
        if (!delivery.delivered) {
          return res.status(503).json({ ok: false, deliveryFailed: true, error: 'verification email could not be sent — try again' });
        }
      }
      return res.status(200).json({ ok: true });
    }
    if (action === 'sfLinkStart') {
      /* M9 round 10 (Marcus spec): ACCOUNT LINKING, step 1 —
         a signed-in VERIFIED account names the second
         account; a single-use proof is issued for the second
         account and delivered to ITS mailbox through the
         mail adapter (only the hash is stored). The answer
         is neutral about whether the named account exists
         or is verified: nothing is issued in those cases and
         the response is the same. A fresh start for the same
         pair invalidates the pair's earlier proof. Delivery
         failure is a retryable 503 and issues nothing. */
      const u = await sfSessionUser(body.token);
      if (!u) return res.status(401).json({ ok: false, error: 'not signed in' });
      if (u.emailVerified !== true) return res.status(403).json({ ok: false, error: 'verify your email first' });
      const other = sfNormEmail(body.email);
      if (!other || other === u.email) return res.status(400).json({ ok: false, error: 'bad email' });
      const b = await sfLoadUser(other);
      if (!b || b.emailVerified !== true) return res.status(200).json({ ok: true });
      const token = crypto.randomBytes(32).toString('base64url');
      const h = sfTokenHash(token);
      const now = Date.now();
      const pairKey = sfLinkPairKey(u.email, other);
      const prev = await upstashPipeline([['GET', pairKey]]);
      const prevH = prev && prev[0] && prev[0].result ? String(prev[0].result) : '';
      const cmds = [];
      if (prevH && prevH !== h) cmds.push(['DEL', sfLinkKey(prevH)]);
      cmds.push(['SET', sfLinkKey(h), JSON.stringify({ h, a: u.email, b: other, exp: now + SF_VERIFY_TTL_MS, at: now }), 'EX', String(Math.ceil(SF_VERIFY_TTL_MS / 1000) + 3600)]);
      cmds.push(['SET', pairKey, h, 'EX', String(Math.ceil(SF_VERIFY_TTL_MS / 1000) + 3600)]);
      await upstashPipeline(cmds);
      const delivered = await sfMailSendVerification(other, token, 'account-link');
      if (!delivered) {
        try { await upstashPipeline([['DEL', sfLinkKey(h)], ['DEL', pairKey]]); } catch (e) { /* the TTL is the backstop */ }
        return res.status(503).json({ ok: false, deliveryFailed: true, error: 'link email could not be sent — try again' });
      }
      return res.status(200).json({ ok: true });
    }
    if (action === 'sfLinkConfirm') {
      /* M9 round 10: ACCOUNT LINKING, step 2 — the second
         account, freshly signed in, presents the single-use
         proof from its mailbox. The shared principal is
         decided SERVER-side from the two stored accounts
         (adopt an existing linked principal, or mint a fresh
         HMAC principal when neither side is linked); a
         principal is never taken from the request. Two
         accounts already linked to different principals
         conflict — the proof is consumed and nothing merges.
         The commit itself is atomic (SF_LUA_LINK_COMMIT):
         proof consumed and BOTH accounts stamped in one
         transition, after re-validating verified state and
         the linked principals the decision was based on. */
      const u = await sfSessionUser(body.token);
      if (!u) return res.status(401).json({ ok: false, error: 'not signed in' });
      if (u.emailVerified !== true) return res.status(403).json({ ok: false, error: 'verify your email first' });
      const proof = String(body.linkProof || '');
      if (!proof) return res.status(400).json({ ok: false, error: 'bad link proof' });
      const h = sfTokenHash(proof);
      const out = await upstashPipeline([['GET', sfLinkKey(h)]]);
      let rec = null;
      try { rec = JSON.parse((out && out[0] && out[0].result) || 'null'); } catch (e) { rec = null; }
      const now = Date.now();
      if (!rec || rec.h !== h || !(Number(rec.exp) > now) || rec.b !== u.email || !rec.a || rec.a === u.email) {
        return res.status(400).json({ ok: false, error: 'invalid or expired link proof' });
      }
      const a = await sfLoadUser(rec.a);
      if (!a || a.emailVerified !== true) {
        return res.status(409).json({ ok: false, error: 'the other account is not verified' });
      }
      const pa = sfIsLinkedPrincipal(a.verifiedPrincipal) ? a.verifiedPrincipal : '';
      const pb = sfIsLinkedPrincipal(u.verifiedPrincipal) ? u.verifiedPrincipal : '';
      if (pa && pb && pa !== pb) {
        try { await upstashPipeline([['DEL', sfLinkKey(h)], ['DEL', sfLinkPairKey(rec.a, u.email)]]); } catch (e) { /* consumed either way */ }
        return res.status(409).json({ ok: false, error: 'these accounts are already linked to different people' });
      }
      const shared = pa || pb || sfMintLinkedPrincipal();
      if (!shared) {
        return res.status(503).json({ ok: false, unavailable: true, error: 'linking is unavailable — try again shortly' });
      }
      const preparedA = Object.assign({}, a, { verifiedPrincipal: shared });
      const preparedB = Object.assign({}, u, { verifiedPrincipal: shared });
      let outcome = '';
      try {
        outcome = String(await sfEval(SF_LUA_LINK_COMMIT,
          [sfLinkKey(h), sfUserKey(rec.a), sfUserKey(u.email)],
          [h, now, rec.a, u.email, pa, pb, shared, JSON.stringify(preparedA), JSON.stringify(preparedB)]) || '');
      } catch (e) { outcome = 'error'; }
      if (outcome === 'ok') {
        try { await upstashPipeline([['DEL', sfLinkPairKey(rec.a, u.email)]]); } catch (e) { /* the pair pointer is advisory */ }
        Object.assign(u, preparedB);
        return res.status(200).json({ ok: true, linked: true, account: sfAccountView(u) });
      }
      if (outcome === 'conflict') return res.status(409).json({ ok: false, error: 'these accounts are already linked to different people' });
      if (outcome === 'unverified') return res.status(409).json({ ok: false, error: 'both accounts must be verified to link' });
      if (outcome === 'invalid') return res.status(400).json({ ok: false, error: 'invalid or expired link proof' });
      return res.status(503).json({ ok: false, unavailable: true, error: 'link could not be completed — try again' });
    }
    if (action === 'sfCsrf') {
      /* Round 5E (L5): CSRF bootstrap — a cookie-session holder
         (e.g. after a page reload) fetches its session's CSRF
         token plus the account view. No session → 401. */
      const u = await sfSessionUser(body.token);
      if (!u) return res.status(401).json({ ok: false, error: 'not signed in' });
      const csrf = await sfSessionCsrf(body.token);
      return res.status(200).json({ ok: true, csrf, account: sfAccountView(u) });
    }
    if (action === 'sfSessionMigrate') {
      /* Round 5E (L5): the ONE-TIME legacy migration — the only
         action that accepts the legacy bearer. It validates the
         bearer, atomically rotates the hashed session key to a
         new random id PRESERVING the remaining TTL, revokes the
         old key, creates fresh CSRF state and sets the cookie.
         The response carries NO bearer. Replay is rejected: the
         old key no longer resolves. */
      const legacy = String(body.token || '');
      if (!legacy || legacy.length < 20) return res.status(400).json({ ok: false, error: 'bad token' });
      const u = await sfSessionUser(legacy);
      if (!u) return res.status(401).json({ ok: false, error: 'invalid session' });
      /* L5 round 6 (Marcus spec): the remaining lifetime must
         be KNOWN before anything rotates. Round 5 fell back to
         the FULL seven-day TTL whenever PTTL was unavailable —
         minting a fresh week from a nearly-expired (or even
         persistent) legacy credential. Now: a PTTL command
         error or a malformed reply is a retryable 503; a
         persistent legacy session (-1) is refused the same way
         (no remaining lifetime exists to preserve, and none may
         be invented); a missing/expired session (-2, or a 0ms
         race) is a plain 401. Every refusal leaves BOTH the old
         session and the cookie untouched. */
      /* L5 round 7 (Marcus spec): the PTTL reply is parsed
         STRICTLY — round 6's parseInt accepted malformed
         numeric prefixes ('1234000junk' parsed as 1234000)
         and truncated fractions ('1234.5' as 1234), so a
         malformed store reply could mint a replacement
         credential with an invented lifetime. Now: exactly
         one pipeline entry, an object with its own result
         field and no per-command error; the value must be a
         safe-integer NUMBER, or a string of pure digits with
         an optional leading '-' that converts to a safe
         integer. Prefixes, fractions, whitespace, trailing
         junk and unsafe integers are all a retryable 503 —
         no rotation, no cookie, both old keys untouched. */
      let pttl = null;
      let pttlFailed = false;
      try {
        const pt = await upstashPipeline([['PTTL', sfSessKey(legacy)]]);
        /* L5 round 8 (Marcus spec): the result-field presence
           check is an OWN-property check (hasOwnProperty), not
           the prototype-inclusive `in` operator the round-7
           note claimed — the stated contract is that the reply
           entry itself carries the field. */
        if (!Array.isArray(pt) || pt.length !== 1 || !pt[0] || typeof pt[0] !== 'object'
            || pt[0].error || !Object.prototype.hasOwnProperty.call(pt[0], 'result')) {
          pttlFailed = true;
        } else {
          const v = pt[0].result;
          if (typeof v === 'number' && Number.isSafeInteger(v)) pttl = v;
          else if (typeof v === 'string' && /^-?[0-9]+$/.test(v) && Number.isSafeInteger(Number(v))) pttl = Number(v);
          else pttlFailed = true;
        }
      } catch (e) { pttlFailed = true; }
      if (pttlFailed || pttl === null || pttl === -1) {
        return res.status(503).json({ ok: false, error: 'session migration unavailable — try again' });
      }
      if (pttl <= 0) return res.status(401).json({ ok: false, error: 'invalid session' });
      const newToken = crypto.randomBytes(32).toString('base64url');
      const newCsrf = crypto.randomBytes(32).toString('base64url');
      let rotated = 0;
      try {
        rotated = parseInt(await sfEval(SF_LUA_SESSION_ROTATE,
          [sfSessKey(legacy), sfSessKey(newToken), sfSessKey(legacy) + ':csrf', sfSessKey(newToken) + ':csrf'],
          [u.email, pttl, newCsrf]), 10) || 0;
      } catch (e) { rotated = 0; }
      /* L5 round 7: the rotate script's own -1 (invalid
         lifetime argument — unreachable after the strict
         parse above, kept as defence in depth) is a retryable
         503, not an invalid-session 401. */
      if (rotated === -1) {
        return res.status(503).json({ ok: false, error: 'session migration unavailable — try again' });
      }
      if (rotated !== 1) return res.status(401).json({ ok: false, error: 'invalid session' });
      /* L5 round 7 (optional cleanup): the migration cookie's
         Max-Age is capped at the validated remaining lifetime
         (whole seconds, floored — never rounded up). */
      sfSetSessionCookie(res, newToken, Math.floor(pttl / 1000));
      return res.status(200).json({ ok: true, csrf: newCsrf, account: sfAccountView(u) });
    }
    if (action === 'sfSignin') {
      const email = sfNormEmail(body.email);
      const pw = String(body.password || '');
      if (!email || !pw) return res.status(400).json({ ok: false, error: 'bad sign-in' });
      /* M12/N1 (round 4). Round 3 implemented Marcus's hotfix
         semantics (count atomically up front, thresholds
         applied only after the password check, correct
         password always succeeds) — and his re-check named the
         cost precisely: because NOTHING was refused before
         verification, an attacker could force unlimited
         account lookups + scrypt verifications, a resource-
         exhaustion lane. Round 4 closes the lane WITHOUT
         reopening the lockout: an ADMISSION ceiling keyed on
         the connecting IP (never on an account). Round 5 adds
         Marcus's aggregate layer on top (see the N1 round-5
         note at the gate below): fixed global token buckets —
         still never keyed on an account, and with the sign-in
         reserve protected from signup consumption, which is
         what keeps it capacity admission rather than the
         round-1 all-account lockout (deleted, stays deleted).
         sheds attempts BEFORE any lookup or hashing once a
         single source passes 300 attempts per 15 minutes —
         two orders of magnitude above a human signing in, far
         below a stuffing run. A tripped source is limited AS
         A SOURCE; the account owner signing in from any other
         connection is untouched, which is what distinguishes
         this from round 1's global cap (deleted, stays
         deleted) and round 2's per-email pre-check refusal
         (a victim lockout, stays deleted). Below the ceiling,
         the round-3 semantics are unchanged:
         - attempts counted atomically up front (per-email
           counter via sfIncrWindow — INCR + window expiry as
           one script, so no swallowed EXPIRE failure can
           strand a counter, and a TTL-less counter self-heals
           on the next hit);
         - a WRONG password over the per-email threshold
           (>10 per fixed 15-minute window) or the per-IP
           failure threshold (>100 per 15 minutes) answers 429;
         - the CORRECT password always signs in, whatever the
           failure counters say, and clears the per-email one. */
      /* N1 round 5 (Marcus spec): aggregate admission joins the
         per-source gate — BEFORE the account lookup, the failure
         counter and the password verification below. Sign-in
         consumes one sign-in-RESERVED token and one shared
         auth-work token, atomically (SF_LUA_AUTH_ADMIT): signup
         traffic can exhaust the signup and shared buckets but
         can never spend the reserve, so a correct-password
         sign-in still succeeds on reserved capacity while
         another source's quota is exhausted. Exhausted budget
         → 429 + Retry-After; store/script failure → fail CLOSED
         with 503 + a short Retry-After. Nothing here is keyed
         on the account or email — no pre-auth refusal can lock
         a victim out. */
      let admSignin;
      try { admSignin = await sfAuthAdmit('signin'); } catch (e) {
        res.setHeader('Retry-After', '5');
        return res.status(503).json({ ok: false, unavailable: true, error: 'service unavailable — try again shortly' });
      }
      if (!admSignin.ok) {
        res.setHeader('Retry-After', String(admSignin.retryAfter));
        return res.status(429).json({ ok: false, error: 'too many sign-in attempts right now — try again shortly' });
      }
      if (await sfRateHit(req, 'signin', 300, 900)) {
        return res.status(429).json({ ok: false, error: 'too many sign-in attempts from this connection — wait a few minutes' });
      }
      const fails = await sfIncrWindow(sfFailKey(email), 900);
      const accountOverLimit = fails > 10;
      const ipOverLimit = await sfRateHit(req, 'signinfail', 100, 900);
      const u = await sfLoadUser(email);
      if (!u || !(await sfCheckPassword(pw, u.ph))) {
        if (accountOverLimit) {
          return res.status(429).json({ ok: false, error: 'too many tries — wait 15 minutes' });
        }
        if (ipOverLimit) {
          return res.status(429).json({ ok: false, error: 'too many tries — wait a few minutes' });
        }
        return res.status(401).json({ ok: false, error: 'wrong email or password' });
      }
      await sfEnsureAccountId(u);
      /* M12 round 9 (Marcus spec): the failed-password reset
         must be CONFIRMED before a session is issued. The
         counter was incremented atomically at the top of this
         action (sfIncrWindow), so the key exists and a
         confirmed reset is exactly a DEL result of 1 through
         the strict pipeline (sfPipeStrict: any per-command
         error, missing result or malformed reply throws). A
         DEL error, a missing result, or a result of 0 while
         the counter stood is UNCONFIRMED: no session is
         issued, the route answers its retryable 503, the
         specific failure is logged for operators, and the
         counter stays above threshold — the account remains
         locked to wrong passwords until a reset actually
         lands. No local counter is ever accepted as evidence
         that the store reset happened. */
      let resetConfirmed = false;
      try {
        const delOut = await sfPipeStrict([['DEL', sfFailKey(email)]]);
        if (delOut[0].result === 1) {
          resetConfirmed = true;
        } else {
          /* A DEL result of 0 is not yet proof either way: a
             CONCURRENT successful signin for this account may
             have landed the same reset first (its DEL took
             the key), in which case the reset state — counter
             absent — genuinely holds. Confirm the POST-STATE
             with a strict re-read: counter absent = the reset
             is confirmed from the store; counter still
             present (the anomalous split: the store answered
             0 while the counter stands) = unconfirmed, and no
             session issues. The re-read is store evidence,
             never a local counter. */
          const chk = await sfPipeStrict([['GET', sfFailKey(email)]]);
          /* M12 round 10 (Marcus spec): absence is confirmed
             ONLY by the exact absent-key sentinel — the entry
             is structurally valid (sfPipeStrict has already
             thrown for a command error, a missing entry or a
             missing own result property) AND its result is
             strictly null. Truthiness is not evidence: false,
             numeric 0, an empty string or an own
             result:undefined are malformed answers for a
             counter key and leave the reset UNCONFIRMED —
             the retryable 503 below, no session issued, the
             counter untouched — exactly like a present
             counter or a store error. */
          resetConfirmed = chk[0].result === null;
          if (!resetConfirmed) console.error('sf signin: counter reset unconfirmed for ' + email + ': DEL result 0 and the follow-up read did not prove absence (result: ' + String(chk[0].result) + ')');
        }
      } catch (e) {
        console.error('sf signin: counter reset unconfirmed for ' + email + ': ' + (e && e.message));
      }
      if (!resetConfirmed) {
        res.setHeader('Retry-After', '5');
        return res.status(503).json({ ok: false, unavailable: true, error: 'service unavailable — try again shortly' });
      }
      /* Round 5E (L4): an UNVERIFIED account (emailVerified
         explicitly false — every post-round-5E signup) cannot
         sign in until it confirms. The rejection happens AFTER
         the correct password cleared the failure counter, and
         adds NO lockout of its own: the owner can confirm and
         sign in immediately. GRANDFATHERING: DECIDED and
         recorded at sfSigninAllowedByVerification (L4 round 6)
         — a MISSING emailVerified flag is legacy-grandfathered
         and does not block sign-in; only an explicit false is
         pending. New signups are never grandfathered: they are
         always created with emailVerified:false. */
      if (!sfSigninAllowedByVerification(u)) {
        return res.status(403).json({ ok: false, pendingVerification: true, error: 'email not verified — check your inbox for the confirmation code' });
      }
      const csrf = await sfIssueSession(res, email);
      return res.status(200).json({ ok: true, csrf, account: sfAccountView(u) });
    }
    if (action === 'sfSignout') {
      /* Round 5E (L5): signout revokes the session AND its CSRF
         state (body.token here is the dispatcher's cookie-resolved
         token, never a client-supplied bearer) and expires the
         cookie. Idempotent: no session → still ok. */
      if (body.token) {
        await upstashPipeline([['DEL', sfSessKey(String(body.token))], ['DEL', sfSessKey(String(body.token)) + ':csrf']]);
      }
      try { res.setHeader('Set-Cookie', sfExpireSessionCookieHeader()); } catch (e) { /* ignore */ }
      return res.status(200).json({ ok: true });
    }
    if (action === 'sfMe') {
      const u = await sfSessionUser(body.token);
      if (!u) return res.status(401).json({ ok: false, error: 'not signed in' });
      /* H2: pull any renewal/cancellation state from Stripe
         before the view is computed, so a renewed payer never
         sees an expired plan. */
      await sfReconcileStripeUser(u);
      await sfPaidProof(u); /* M1 round 10: the account view's paid flags consume the validated proof */
      const out = await upstashPipeline([['GET', sfProfKey(u.email)]]);
      const raw = out && out[0] && out[0].result;
      let profiles = null;
      if (raw) { try { profiles = sfSanitizeProfiles(JSON.parse(raw)); } catch (e) { profiles = null; } }
      return res.status(200).json({ ok: true, account: sfAccountView(u), profiles });
    }
    /* ---------- Refer & Earn state (signed-in) ----------
       Lazily mints the account's personal code on first ask and
       returns everything the account-area block renders: the code,
       the shareable link, the live counter and the grant state. */
    if (action === 'sfReferral') {
      const u = await sfSessionUser(body.token);
      if (!u) return res.status(401).json({ ok: false, error: 'not signed in' });
      const code = await sfEnsureRefCode(u);
      /* L4 (round 3): viewing the referral state re-evaluates
         the milestone on VERIFIED counted accounts (the grant
         boundary), so accounts verified after their signup
         still move the owner toward the reward. */
      const ms = await sfMaybeGrantReferralMilestone(u.email);
      const rec = ms.rec;
      /* M10 round 10 (Marcus spec): an UNCONFIRMED milestone
         outcome (fenced, errored, ambiguous, prep/integrity
         failure) is never dressed as success. The view may
         answer from stored state only when a STRICT re-read
         proves the complete durable tuple (record + owner
         reward + matching audit); otherwise it answers an
         explicit retryable 503 — no granted:true, no
         unconfirmed count. */
      if (!ms.confirmed) {
        let proven = false;
        try { proven = await sfReferralTupleProven(u.email); } catch (e) { proven = false; }
        if (!proven) {
          return res.status(503).json({ ok: false, unavailable: true, error: 'referral state could not be confirmed — try again shortly' });
        }
      }
      return res.status(200).json({ ok: true, referral: {
        code,
        link: 'https://scanthisitem.com/?ref=' + code,
        count: rec.count,
        verifiedCount: ms.verifiedCount,
        goal: SF_REFERRAL_GOAL,
        remaining: Math.max(0, SF_REFERRAL_GOAL - rec.count),
        granted: !!rec.grant,
        grantExpires: rec.grant ? rec.grant.expires : 0,
      } });
    }
    /* ---------- one-time gift codes (signed-in redemption) ----------
       The page's promo box sends any code it does not know locally
       here (see redeemGiftCode in the page). Order matters: the
       static campaign maps answer FIRST (they are device-local
       promos the page normally applies itself — this endpoint only
       reports them, so a static code can never consume or collide
       with a gift record, and the statics stay exactly as
       repeatable as before). A gift code then resolves against its
       mint record; an unknown code gets the same refusal as any
       bad code. */
    if (action === 'sfRedeemCode') {
      const u = await sfSessionUser(body.token);
      if (!u) return res.status(401).json({ ok: false, error: 'not signed in' });
      const code = sfSanitizeGiftCode(body.code);
      if (!code) return res.status(400).json({ ok: false, error: 'bad code' });
      /* Static campaign codes (audit fixes H1/M3): FOUNDING100
         is a PER-ACCOUNT grant — 12 months from THIS account's
         first redemption (u.founding100At, stamped once, never
         refreshed by re-entry), and the answer carries the
         authoritative grantExpires so the page stores the
         server's date, not a fresh local one (M3 round 2).
         OWNER100 answers ONLY for the owner's own account
         (the pinned account id, H1 round 2) — for anyone else it
         is indistinguishable from an unknown code and falls
         through to the gift-record lookup below, which refuses
         it. */
      if (SCAN_GATE_PROMOS[code]) {
        if (!u.founding100At) {
          u.founding100At = Date.now();
          await sfSaveUser(u);
        }
        const grantExpires = u.founding100At + SF_YEAR_MS;
        if (Date.now() >= grantExpires) {
          return res.status(200).json({ ok: false, error: 'promo expired', promoExpired: true });
        }
        return res.status(200).json({ ok: true, static: true, tier: 'standard', months: 12, grantExpires });
      }
      /* M1 round 9: through the named owner-override path —
         the pinned owner account and nothing else. */
      if (SCAN_GATE_PROMOS_PREMIUM[code] && sfOwnerOverrideApplies(u, code)) {
        return res.status(200).json({ ok: true, static: true, tier: 'premium', months: 12 });
      }
      const rec = await sfLoadGiftCode(code);
      if (!rec) return res.status(404).json({ ok: false, error: 'bad code' });
      /* M8/L6 (round 4). Round 3 made marker+record atomic but
         still saved the ACCOUNT GRANT in a separate write
         before the consume script, with a best-effort rollback
         — Marcus's re-check named the surviving splits: an
         orphan grant on a code that stayed redeemable, a used
         code whose account never received the plan, and a
         marker with no timestamp to anchor recovery. Round 4
         removes the split by construction:
           1. INTENT: sf:giftclaim:<code> = {email, fence, at}
              is written SET NX before anything else. It is a
              claim, not a lease over a pre-saved grant — no
              account state exists yet to roll back.
           2. COMMIT: SF_LUA_GIFT_COMMIT writes the used marker
              (JSON {email, at} — the timestamp anchors the
              grant), the finalized code record, the ACCOUNT
              GRANT and the audit entry in ONE atomic script,
              fenced by the claim. There is no interleaving in
              which some of the four exist without the others,
              so there is nothing to roll back and nothing for
              a retry to double-grant. (Round 6: the audit entry
              is the per-code key sf:giftcode:audit:<code> — the
              round-4/5 shared redeemed LIST was computed from a
              pre-commit snapshot and lost concurrent entries;
              see the giftCommit note.)
           3. RECOVERY is the same commit replayed: a claim by
              this account (or a marker naming it, from a
              pre-round-4 split) re-runs the script, which
              completes idempotently ('already') instead of
              refusing the rightful redeemer; the grant is
              anchored to the ORIGINAL consumption time
              (marker/record timestamp), never to recovery time.
         The cron sweep additionally heals pre-round-4 splits
         in every direction (marker↔record↔account). */
      const now = Date.now();
      const months = (Number(rec.months) > 0 && Number(rec.months) <= 120) ? Math.floor(Number(rec.months)) : 12;
      const applyGiftGrantTo = (usr, anchor) => sfApplyGiftGrantTo(usr, code, months, anchor);
      const parseGiftClaim = (raw) => {
        if (!raw) return null;
        const s = String(raw);
        if (s.charAt(0) === '{') {
          try { const c = JSON.parse(s); if (c && c.email) return { email: String(c.email), fence: String(c.fence || '') }; } catch (e) { /* fall through */ }
          return null;
        }
        /* Round-3 claims stored 'email:nonce' as the bare value. */
        const i = s.lastIndexOf(':');
        return i > 0 ? { email: s.slice(0, i), fence: s } : null;
      };
      const giftCommit = async (anchor) => {
        /* Returns 'ok' | 'already' | 'taken' | 'lost' | 'busy'
           | 'conflict' | 'error'. On 'ok'/'already' the
           in-memory u has been replaced by the committed
           account object. 'conflict' (round 7, L6) means the
           marker/record/audit state disagrees — the script
           wrote nothing and the caller answers a non-success
           integrity conflict. */
        const claimKey = sfGiftClaimKey(code);
        const cOut = await upstashPipeline([['GET', claimKey]]);
        let claim = parseGiftClaim(cOut && cOut[0] && cOut[0].result);
        let fence = claim ? claim.fence : '';
        let claimValue = claim ? String(cOut[0].result) : '';
        if (claim && claim.email !== u.email) return 'busy';
        if (!claim) {
          fence = crypto.randomBytes(12).toString('hex');
          claimValue = JSON.stringify({ email: u.email, fence, at: now });
          const set = await upstashPipeline([['SET', claimKey, claimValue, 'NX', 'EX', '600']]);
          if (!set || !set[0] || set[0].result !== 'OK') {
            const again = await upstashPipeline([['GET', claimKey]]);
            const c2 = parseGiftClaim(again && again[0] && again[0].result);
            if (!c2 || c2.email !== u.email || !c2.fence) return 'busy';
            fence = c2.fence;
            claimValue = String(again[0].result);
          }
        }
        if (!fence) return 'busy';
        const usr = JSON.parse(JSON.stringify(u));
        /* M11 round 5: capture the Stripe binding BEFORE the
           grant — if the grant detaches it (moves it to
           stripePrev), the commit script removes the detached
           subscription's index mapping in the same atomic
           transition (KEYS[6]/ARGV[7] below). */
        const prevSubId = (u.stripe && typeof u.stripe === 'object' && u.stripe.subscription)
          ? String(u.stripe.subscription) : '';
        applyGiftGrantTo(usr, anchor);
        const detachedSubId = (prevSubId && usr.stripe === null) ? prevSubId : '';
        const recordJson = JSON.stringify(Object.assign({}, rec, { usedBy: u.email, usedAt: anchor }));
        const markerJson = JSON.stringify({ email: u.email, at: anchor });
        /* M8/L6 round 6 (Marcus spec): the audit write is an
           IDEMPOTENT PER-CODE key (sf:giftcode:audit:<code> =
           {code, usedBy, usedAt}) written inside the fenced
           commit — round 5 read the shared sf:giftcode:redeemed
           LIST outside the commit, appended in memory and passed
           the whole snapshot in, so two concurrent redemptions
           of DIFFERENT codes overwrote each other's audit
           entries (a lost update the commit's atomicity could
           not prevent, because the list was computed before
           it). No shared array is read or written any more;
           readers enumerate the per-code keys and merge any
           legacy list entries. */
        const auditJson = JSON.stringify({ code, usedBy: u.email, usedAt: anchor });
        let outcome = null;
        try {
          outcome = await sfEval(SF_LUA_GIFT_COMMIT,
            detachedSubId
              ? [claimKey, sfGiftUsedKey(code), sfGiftCodeKey(code), sfUserKey(u.email), 'sf:giftcode:audit:' + code, 'sf:stripe:sub:' + detachedSubId]
              : [claimKey, sfGiftUsedKey(code), sfGiftCodeKey(code), sfUserKey(u.email), 'sf:giftcode:audit:' + code],
            detachedSubId
              ? [fence, u.email, markerJson, recordJson, JSON.stringify(usr), auditJson, u.email]
              : [fence, u.email, markerJson, recordJson, JSON.stringify(usr), auditJson]);
        } catch (e) {
          /* The script is atomic: if it landed, the account
             record carries the grant tag; if it did not, the
             redemption has consumed nothing — release our
             claim (compare-and-delete on its exact value) so
             the code is immediately redeemable again, and
             surface the error. (If a real store ever aborted
             the script mid-writes, the surviving marker/record
             state is exactly what the recovery branches and
             the cron sweep reconcile — the claim is not the
             recovery mechanism, the marker is.) */
          const fresh = await sfLoadUser(u.email);
          /* L6 round 9: the landed-anyway recovery trusts the
             stored grant only when it is SHAPE-VALID for this
             code (see sfGiftGrantShapeOk) — a code match alone
             no longer backs an 'already'. */
          if (fresh && sfGiftGrantShapeOk(fresh.giftGrant, code, rec)) {
            for (const k of Object.keys(u)) delete u[k];
            Object.assign(u, fresh);
            return 'already';
          }
          try { await sfCasDel(claimKey, claimValue); } catch (e2) { /* the claim TTL is the backstop */ }
          return 'error';
        }
        if (outcome === 'ok' || outcome === 'already') {
          for (const k of Object.keys(u)) delete u[k];
          Object.assign(u, usr);
        }
        return outcome || 'error';
      };
      const usedMark0 = await upstashPipeline([['GET', sfGiftUsedKey(code)]]);
      const markerRaw = usedMark0 && usedMark0[0] && usedMark0[0].result ? String(usedMark0[0].result) : '';
      const markerOwner = sfGiftMarkerEmail(markerRaw);
      if ((markerOwner && markerOwner !== u.email) || (rec.usedBy && rec.usedBy !== u.email)) {
        return res.status(409).json({ ok: false, error: 'already used', giftUsed: true });
      }
      if (rec.usedBy === u.email) {
        /* The code is spent BY THIS ACCOUNT. A completed grant
           is a plain double redemption (409); a damaged one is
           restored to its ORIGINAL expiry; a grant that never
           landed (a pre-round-4 split) is completed by the
           atomic commit, anchored to the recorded consumption
           time — recovery never mints a fresh year. */
        const myGrant = (u.giftGrant && u.giftGrant.code === code) ? u.giftGrant : null;
        /* L6 round 9 (Marcus spec): a grant for this code
           that is MALFORMED — bad field types, a missing or
           non-finite anchor/expiry, or an anchor predating
           the code's own creation — is a FAILED state: no
           idempotent success, and it never falls through to
           the repair branch that would overwrite the account
           from the stored grant. The answer is the same
           non-success integrity conflict as the commit path,
           and nothing is written. */
        if (myGrant && !sfGiftGrantShapeOk(myGrant, code, rec)) {
          return res.status(409).json({ ok: false, error: 'code state conflict — please try again later', conflict: true, retryable: true });
        }
        if (myGrant && sfGiftGrantStateOk(u, code, rec) && myGrant.expires > now && (u.planExpires || 0) >= myGrant.expires) {
          /* L6 round 8 (Marcus spec): the early-success branch
             runs the SAME conflict validation as the fenced
             commit before answering recovered success — an
             active grant alone is not permission to ignore
             inconsistent marker/record/audit state. Every
             PRESENT value must agree on the redeemer, the
             code and the ORIGINAL consumption timestamp: the
             marker's timestamp against the record's, the
             grant's anchor against the record's, and the
             audit entry's {code, usedBy, usedAt} in full. A
             disagreement (or an unparseable audit) answers
             the same 409 integrity conflict as the commit
             path; absent values are repairable split state
             (the commit and the cron sweep own those repairs)
             and do not block the recovery answer. */
          let giftConflict = false;
          const markerAt8 = sfGiftMarkerAt(markerRaw);
          if (markerOwner === u.email && markerAt8 > 0 && Number(rec.usedAt || 0) !== markerAt8) giftConflict = true;
          if (typeof myGrant.at === 'number' && myGrant.at > 0 && Number(rec.usedAt || 0) !== myGrant.at) giftConflict = true;
          const auditOut8 = await upstashPipeline([['GET', 'sf:giftcode:audit:' + code]]);
          const auditRaw8 = auditOut8 && auditOut8[0] && auditOut8[0].result ? String(auditOut8[0].result) : '';
          if (auditRaw8) {
            let au8 = null;
            try { au8 = JSON.parse(auditRaw8); } catch (e) { au8 = null; }
            if (!au8 || typeof au8 !== 'object' || Array.isArray(au8)
              || au8.code !== code || au8.usedBy !== u.email || Number(au8.usedAt) !== Number(rec.usedAt)) {
              giftConflict = true;
            }
          }
          if (giftConflict) {
            return res.status(409).json({ ok: false, error: 'code state conflict — please try again later', conflict: true, retryable: true });
          }
          /* M8 round 6 (Marcus spec): the same-account,
             already-granted ACTIVE case is an idempotent
             success, not a 409 — a committed redemption whose
             response was lost retries to THIS branch, and the
             payer must get their entitlement view back, not an
             error. Nothing is reapplied or extended: the
             answer carries the EXISTING planExpires and the
             authoritative account view (the client's success
             branch already adopts d.account). */
          await sfPaidProof(u); /* M1 round 10: the view's paid flags consume the record-validated proof */
          return res.status(200).json({ ok: true, gift: true, recovered: true, planExpires: u.planExpires, account: sfAccountView(u) });
        }
        if (myGrant && myGrant.expires <= now) {
          /* Expired handling stays bounded and anchored to the
             original consumption: the code is spent. */
          return res.status(409).json({ ok: false, error: 'already used', giftUsed: true });
        }
        if (myGrant) {
          /* L6 round 9 (Marcus spec): the shape-valid but
             STATE-INCONSISTENT grant (the plan slot does not
             carry it — plan not premium, planExpires short of
             the grant's expiry, account id missing) is a
             FAILED state, not a repairable one. Round 8's
             legacy-repair branch overwrote the account FROM
             the stored grant and answered success — exactly
             the fall-through the spec removes: a mismatched
             grant is never a source to overwrite the account
             from. The answer is the non-success integrity
             conflict and NOTHING is written; split-state
             repair belongs to the fenced commit (which
             re-derives the grant from marker + record) and
             the cron sweep, never to trusting this field. */
          return res.status(409).json({ ok: false, error: 'code state conflict — please try again later', conflict: true, retryable: true });
        }
        const outcome = await giftCommit(rec.usedAt || sfGiftMarkerAt(markerRaw) || now);
        if (outcome === 'ok' || outcome === 'already') {
          await sfPaidProof(u); /* M1 round 10: record-validated proof for the view */
          return res.status(200).json({ ok: true, gift: true, recovered: true, plan: 'premium', planExpires: u.planExpires, account: sfAccountView(u) });
        }
        if (outcome === 'conflict') {
          /* L6 round 7: marker/record/audit disagree — a
             non-success integrity conflict, never a silent
             overwrite or a success answer. */
          return res.status(409).json({ ok: false, error: 'code state conflict — please try again later', conflict: true, retryable: true });
        }
        if (outcome === 'taken' || outcome === 'busy') {
          return res.status(409).json({ ok: false, error: 'already used', giftUsed: true });
        }
        return res.status(500).json({ ok: false, error: 'redemption interrupted — please try again' });
      }
      if (markerOwner === u.email) {
        /* Legacy split (pre-round-4): the marker names this
           account but the record was never finalized. Complete
           it atomically, anchored to the marker's own time. */
        const outcome = await giftCommit(sfGiftMarkerAt(markerRaw) || now);
        if (outcome === 'ok' || outcome === 'already') {
          await sfPaidProof(u); /* M1 round 10: record-validated proof for the view */
          return res.status(200).json({ ok: true, gift: true, recovered: true, plan: 'premium', planExpires: u.planExpires, account: sfAccountView(u) });
        }
        if (outcome === 'conflict') {
          return res.status(409).json({ ok: false, error: 'code state conflict — please try again later', conflict: true, retryable: true });
        }
        if (outcome === 'taken' || outcome === 'busy') {
          return res.status(409).json({ ok: false, error: 'already used', giftUsed: true });
        }
        return res.status(500).json({ ok: false, error: 'redemption interrupted — please try again' });
      }
      const outcome = await giftCommit(now);
      if (outcome === 'ok' || outcome === 'already') {
        await sfPaidProof(u); /* M1 round 10: record-validated proof for the view */
        return res.status(200).json({ ok: true, gift: true, plan: 'premium', planExpires: u.planExpires, account: sfAccountView(u) });
      }
      if (outcome === 'conflict') {
        return res.status(409).json({ ok: false, error: 'code state conflict — please try again later', conflict: true, retryable: true });
      }
      if (outcome === 'taken' || outcome === 'busy') {
        return res.status(409).json({ ok: false, error: 'already used', giftUsed: true });
      }
      if (outcome === 'lost') {
        return res.status(409).json({ ok: false, error: 'redemption in progress — try again' });
      }
      return res.status(500).json({ ok: false, error: 'redemption interrupted — please try again' });
    }
    if (action === 'sfSaveProfiles') {
      const u = await sfSessionUser(body.token);
      if (!u) return res.status(401).json({ ok: false, error: 'not signed in' });
      const profs = sfSanitizeProfiles(body.profiles);
      await upstashPipeline([['SET', sfProfKey(u.email), JSON.stringify(profs)]]);
      return res.status(200).json({ ok: true });
    }
    /* ---------- receipt scan: name matching across the library ----
       The receipt feature (page chunk, Nov 30, 2026) OCRs a grocery
       receipt on the phone, cleans each item line and sends the names
       here. The library is the same PUBLIC product cache sfGet/sfPut
       serve (label facts only, no secrets), so this action is public
       like sfGet; the receipt feature's own gate (one free demo scan,
       then the +$5/yr add-on) is what limits its use — the premium
       sfSearch UI gate is unchanged. Scoring is plain token overlap:
       every query token found in a product name counts; a match needs
       >= 0.7 of the query tokens present, ties break toward the
       shortest product name (the plain product, not a variant). */
    if (action === 'sfMatchNames') {
      const names = Array.isArray(body.names) ? body.names.slice(0, 40) : [];
      const lib = await sfScanLibrary('food');
      const toks = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/)
        .filter((w) => w && !/^\d+$/.test(w) && !SF_MATCH_STOP[w] && !SF_MATCH_SIZE[w]);
      const matches = names.map((q) => {
        const qt = [...new Set(toks(q))];
        if (!qt.length) return { name: q, hit: null };
        let best = null;
        for (const x of lib) {
          const rt = new Set(toks(x.rec.name));
          if (!rt.size) continue;
          let m = 0;
          for (const w of qt) if (rt.has(w)) m++;
          const score = m / qt.length;
          if (score < 0.7) continue;
          if (!best || score > best.score ||
              (score === best.score && rt.size < best.rtSize) ||
              (score === best.score && rt.size === best.rtSize && String(x.rec.name).length < String(best.product.name).length)) {
            best = { code: x.code, product: x.rec, score, rtSize: rt.size };
          }
        }
        return best ? { name: q, hit: { code: best.code, product: best.product, score: Math.round(best.score * 100) / 100 } } : { name: q, hit: null };
      });
      return res.status(200).json({ ok: true, matches });
    }
    /* ---------- receipt scan: free demo tracking (account) ---------
       One free demo receipt scan per user (Tom's pricing). Holders of
       the receipt add-on scan freely. peek (consume:false) only
       reports; consume:true spends the demo. Signed-out users are
       tracked on-device by the page instead. */
    if (action === 'sfReceiptDemo') {
      const u = await sfSessionUser(body.token);
      if (!u) return res.status(401).json({ ok: false, error: 'not signed in' });
      const view = sfAccountView(u);
      if (view.addons.receipt) return res.status(200).json({ ok: true, allowed: true, via: 'addon' });
      const used = u.receiptDemoUsed || 0;
      if (used >= 1) return res.status(200).json({ ok: true, allowed: false, via: 'demo', used });
      if (body.consume) {
        u.receiptDemoUsed = used + 1;
        await sfSaveUser(u);
        return res.status(200).json({ ok: true, allowed: true, via: 'demo', used: used + 1 });
      }
      return res.status(200).json({ ok: true, allowed: true, via: 'demo', used });
    }
    /* ---------- premium: name search across the library ---------- */
    if (action === 'sfSearch') {
      const u = await sfSessionUser(body.token);
      if (!u) return res.status(401).json({ ok: false, error: 'not signed in' });
      await sfPaidProof(u); /* M1 round 10: gift-rail record proof for this request */
      /* M1 round 3: the view's premium flag is trial OR paid —
         a stub plan must not be the thing that supplies it.
         The genuine signup trial still qualifies (it is not
         the stub's plan); a stub plan alone does not. */
      const sTrial = (u.trialEnds || 0) > Date.now();
      if (!sfAccountView(u).premium || (u.subSource === 'test-stub' && !sTrial)) return res.status(403).json({ ok: false, error: 'premium required', premium: false });
      const q = String(body.q || '').trim().toLowerCase();
      if (q.length < 2) return res.status(400).json({ ok: false, error: 'bad query' });
      const lib = await sfScanLibrary('food');
      const hits = lib.filter((x) => String(x.rec.name || '').toLowerCase().indexOf(q) !== -1).slice(0, 10)
        .map((x) => ({ code: x.code, product: x.rec }));
      return res.status(200).json({ ok: true, results: hits });
    }
    /* ---------- offline pack (Offline tier only) ---------- */
    if (action === 'sfLibrary') {
      const u = await sfSessionUser(body.token);
      if (!u) return res.status(401).json({ ok: false, error: 'not signed in' });
      await sfPaidProof(u); /* M1 round 10: gift-rail record proof for this request */
      /* M1 round 3: the offline library is a PAID Premium
         surface — the stub plan never supplies it. */
      if (!sfAccountView(u).offline || !sfStubPaid(u)) return res.status(403).json({ ok: false, error: 'offline plan required', offline: false });
      /* M4/L1 round 5: issuance is a v4 RSA-signed pack PLUS a
         distinct signed offline lease, both over canonical
         payloads (see the signing block above). The response
         still carries the SERVER's plan state for this account
         (plan + planExpires from the account view) — the page
         stamps its pack from THESE values, never from its local
         account copy. FAIL CLOSED: no signing key (or no
         resolved account id) means NO pack is issued at all —
         the round-4 unsigned-v2 / HMAC-optional fallbacks are
         gone. */
      const view = sfAccountView(u);
      if (!sfPackSigningKey() || !u.id) {
        return res.status(503).json({ ok: false, error: 'pack signing unavailable', offline: false });
      }
      /* M4 round 6: sfScanLibrary is complete-or-fail — an
         incomplete walk throws and issuance FAILS CLOSED with
         a retryable 503; a partial library is never signed. */
      let lib;
      try {
        lib = await sfScanLibrary('food');
      } catch (e) {
        return res.status(503).json({ ok: false, error: 'library unavailable — try again shortly', offline: false });
      }
      const products = lib.map((x) => ({ code: x.code, product: x.rec }));
      const now = Date.now();
      const meta = {
        accountId: String(u.id), email: String(u.email), plan: 'premium',
        planExpires: view.planExpires, issuedAt: now,
      };
      const digest = sfProductsDigest(products);
      const sig = sfPackSignV4(sfPackPayload(meta, digest));
      const lease = sfLeasePayload(u, view, now);
      const leaseSig = sfPackSignV4(lease);
      if (!sig || !leaseSig || !(lease.exp > now)) {
        return res.status(503).json({ ok: false, error: 'pack signing unavailable', offline: false });
      }
      return res.status(200).json({
        ok: true, count: products.length, products,
        plan: view.plan, planExpires: view.planExpires,
        pack: { v: 4, meta, digest, sig }, lease, leaseSig,
      });
    }
    /* M4/L1 round 5: verify a downloaded v4 pack + its lease.
       BOTH signatures must verify against payloads rebuilt
       server-side; the lease's audience/account/plan must name
       THIS session's account, its expiry must be in the future
       and within the 24h / plan-expiry cap, the pack metadata
       must name the same account and plan, and the account
       must STILL be eligible (current offline Premium). Any
       edit to a signed claim after download fails here, and
       the page purges a pack the server calls invalid. The
       product digest itself is checked by the client against
       its stored contents (it is inside the signed payload, so
       a swapped digest fails this signature check too). */
    if (action === 'sfPackVerify') {
      const u = await sfSessionUser(body.token);
      if (!u) return res.status(401).json({ ok: false, error: 'not signed in' });
      await sfPaidProof(u); /* M1 round 10: gift-rail record proof for this request */
      if (!sfAccountView(u).offline || !sfStubPaid(u)) return res.status(403).json({ ok: false, error: 'offline plan required', offline: false });
      const view = sfAccountView(u);
      const pack = (body.pack && typeof body.pack === 'object') ? body.pack : null;
      const meta = (pack && pack.meta && typeof pack.meta === 'object') ? pack.meta : null;
      const lease = (body.lease && typeof body.lease === 'object') ? body.lease : null;
      const now = Date.now();
      let valid = !!(pack && meta && lease && pack.v === 4);
      if (valid) {
        valid = sfPackVerifyV4(sfPackPayload(meta, pack.digest), pack.sig)
          && sfPackVerifyV4(lease, body.leaseSig);
      }
      if (valid) {
        valid = meta.accountId === String(u.id || '') && meta.email === String(u.email)
          && meta.plan === 'premium' && Number(meta.planExpires) === Number(view.planExpires);
      }
      if (valid) {
        valid = lease.v === 1 && lease.kind === 'sf-lease' && lease.aud === SF_PACK_AUD
          && lease.accountId === String(u.id || '') && lease.email === String(u.email)
          && lease.plan === 'premium'
          && Number(lease.iat) > 0 && Number(lease.exp) > now
          && Number(lease.exp) <= Number(lease.iat) + SF_LEASE_MAX_MS
          && Number(lease.exp) <= Number(view.planExpires);
      }
      return res.status(200).json({ ok: true, valid });
    }
    /* ---------- TEST-MODE checkout stub (SF_TEST_MODE=1 ONLY) ----------
       sfCheckout describes the (stub) checkout; sfActivateTest is the
       stub "payment" — it flips the plan and stamps subSource
       'test-stub' so a test activation can never be mistaken for a
       real paying customer. Plan switches (Standard -> Premium)
       start a fresh 12 months in test mode; real Stripe proration
       replaces this when Stripe is connected.
       SECURITY (Dec 4, 2026): live Stripe checkout is ON, so this
       stub is refused unless SF_TEST_MODE=1 is set in the server
       environment. Before this guard, any signed-in account could
       POST sfActivateTest and take Premium free — the live page
       never calls either action in live mode (openCheckout sends
       the buyer to the Stripe Payment Link), so refusing them in
       production changes nothing for real customers. Real payment
       activation goes through sfStripeVerify below. */
    if (action === 'sfCheckout' || action === 'sfActivateTest') {
      if (process.env.SF_TEST_MODE !== '1') {
        return res.status(403).json({ ok: false, error: 'test checkout is disabled' });
      }
      const u = await sfSessionUser(body.token);
      if (!u) return res.status(401).json({ ok: false, error: 'not signed in' });
      const plan = String(body.plan || '');
      if (SF_ADDONS[plan]) return res.status(400).json({ ok: false, error: 'receipt add-on is not buyable yet — it comes with the receipt release' });
      if (!SF_PLANS[plan]) return res.status(400).json({ ok: false, error: 'bad plan' });
      const view = sfAccountView(u);
      const isUpgrade = !!(view.plan === 'standard' && plan === 'premium');
      if (action === 'sfCheckout') {
        return res.status(200).json({ ok: true, testMode: true, stub: true, plan, price: SF_PLANS[plan].price, action: isUpgrade ? 'upgrade' : 'subscribe' });
      }
      const now = Date.now();
      const from = view.plan;
      u.plan = plan;
      u.planExpires = now + (SF_PLANS[plan].periodMs || SF_YEAR_MS);
      u.subSource = 'test-stub';
      u.lastPlanChange = { from, to: plan, at: now, test: true };
      await sfSaveUser(u);
      return res.status(200).json({ ok: true, testMode: true, account: sfAccountView(u) });
    }
    /* ---------- REAL payments: Stripe return verification ----------
       The buyer pays on a Stripe Payment Link; Stripe redirects
       back to the app at ?paid=1&session_id={CHECKOUT_SESSION_ID}
       and the page sends that session id here with the account's
       session token. NOTHING is trusted from the client: the
       Checkout Session is re-read from Stripe's API with
       STRIPE_SECRET_KEY, and the plan is granted only when Stripe
       itself says the session is a PAID subscription whose line
       item matches a Scan This Item plan by amount + interval
       (Standard $6.00 every 6 months OR $10.00 every year;
       Premium $20.00 every year — prices per Tom, Dec 4, 2026;
       the live price ids are whatever Stripe reports; they are
       logged on every grant). The session id is the receipt: it is
       bound to the first account that redeems it
       (sf:stripe:sess:<id> -> email), so the same payment can
       never unlock a second account, and re-verifying the same
       session on the same account is idempotent — it returns the
       current account view WITHOUT extending the plan again. Any
       mismatch grants nothing. */
    if (action === 'sfStripeVerify') {
      const u = await sfSessionUser(body.token);
      if (!u) return res.status(401).json({ ok: false, error: 'not signed in' });
      /* L2 round 5: a misconfigured Stripe mode/environment
         disables payment verification entirely (including the
         PaymentIntent recovery path below) — refuse before
         any Stripe read, claim, binding or entitlement write.
         The error names the variable and its allowed values;
         it never carries a secret. */
      const verifyCfgErr = sfStripeConfigError();
      if (verifyCfgErr) return res.status(503).json({ ok: false, error: 'stripe configuration error: ' + verifyCfgErr });
      let sessionId = String(body.sessionId || '');
      /* Recovery path (Dec 4, 2026): a buyer who paid but never
         rode Stripe's redirect back (closed the tab, navigated by
         hand) never lands the session id on their device. They can
         still prove the payment with the payment intent id (pi_...,
         printed on their Stripe receipt / dashboard): resolve the
         Checkout Session for that payment intent HERE, server-side,
         then run it through the exact same verification below —
         the session id stays the receipt and the binding/replay
         rules are unchanged. */
      if (!sessionId && body.paymentIntent) {
        const pi = String(body.paymentIntent || '');
        if (!/^pi_[A-Za-z0-9_]{10,}$/.test(pi)) {
          return res.status(400).json({ ok: false, error: 'bad payment intent' });
        }
        const skPi = process.env.STRIPE_SECRET_KEY || '';
        if (!skPi) return res.status(503).json({ ok: false, error: 'payments are not configured yet' });
        let resolved = null;
        try {
          const r = await fetch('https://api.stripe.com/v1/checkout/sessions?payment_intent=' + encodeURIComponent(pi), {
            headers: { Authorization: 'Bearer ' + skPi },
          });
          const d = await r.json();
          if (r.ok && d && !d.error && Array.isArray(d.data) && d.data.length && d.data[0] && d.data[0].id) resolved = d.data[0];
        } catch (e) { resolved = null; }
        if (!resolved) return res.status(502).json({ ok: false, error: 'could not verify the payment with Stripe' });
        sessionId = String(resolved.id);
      }
      if (!/^cs_[A-Za-z0-9_]{10,}$/.test(sessionId)) {
        return res.status(400).json({ ok: false, error: 'bad session' });
      }
      const sk = process.env.STRIPE_SECRET_KEY || '';
      if (!sk) return res.status(503).json({ ok: false, error: 'payments are not configured yet' });
      const bindKey = 'sf:stripe:sess:' + sessionId;
      const bound = await upstashPipeline([['GET', bindKey]]);
      const boundEmail = bound && bound[0] && bound[0].result ? String(bound[0].result) : null;
      if (boundEmail && boundEmail !== u.email) {
        return res.status(409).json({ ok: false, error: 'this payment is already linked to another account' });
      }
      if (boundEmail === u.email && u.stripe && u.stripe.sessionId === sessionId) {
        /* Idempotent replay: this session already granted here. */
        return res.status(200).json({ ok: true, already: true, account: sfAccountView(u) });
      }
      let sess = null;
      try {
        const r = await fetch('https://api.stripe.com/v1/checkout/sessions/' + encodeURIComponent(sessionId) + '?expand[]=line_items', {
          headers: { Authorization: 'Bearer ' + sk },
        });
        const d = await r.json();
        if (r.ok && d && !d.error) sess = d;
      } catch (e) { sess = null; }
      if (!sess) return res.status(502).json({ ok: false, error: 'could not verify the payment with Stripe' });
      /* M7/L2/L3 round 2 — FAIL CLOSED on every leg (round 1 let
         a paid session grant on an ESTIMATED period whenever the
         subscription read failed or the id was missing, and only
         compared livemode when both sides were well-formed):
         - the session must be PAID (payment_status, not merely
           status=complete) and in subscription mode;
         - the session's livemode must be a boolean matching the
           deployment's expected Stripe mode;
         - a line item must match a plan (the matcher itself now
           fails closed on currency/price identity);
         - the matched item must be a single unit and the
           session's settlement must reconcile exactly (L3
           round 5, below): session currency, subtotal equal
           to the unit amount, zero discount/shipping, and
           total equal to subtotal plus reported tax;
         - the subscription must be retrievable from Stripe, in
           active/trialing state, mode-consistent, with a valid
           FUTURE current_period_end — that period end, never a
           local estimate, sets the expiry. */
      if (sess.payment_status !== 'paid' || sess.mode !== 'subscription' || !sfStripeModeOk(sess.livemode)) {
        return res.status(402).json({ ok: false, error: 'that payment is not complete' });
      }
      const items = (sess.line_items && Array.isArray(sess.line_items.data)) ? sess.line_items.data : [];
      /* L3 round 4: the session must carry EXACTLY ONE line
         item. Round 3 took the FIRST item that matched a plan,
         so a session bundling a plan item with anything else
         (a second plan, an add-on, a decoy) verified on the
         strength of the matching slice. These Payment Links
         sell exactly one thing; more than one line item is not
         a session this app issued. */
      if (items.length !== 1) return res.status(402).json({ ok: false, error: 'that payment does not match a Scan This Item plan' });
      let plan = null;
      let priceId = null;
      let matchedItem = null;
      for (let i = 0; i < items.length; i++) {
        const m = sfPlanFromStripePrice(items[i] && items[i].price);
        if (m) {
          plan = m.plan;
          priceId = m.priceId;
          matchedItem = items[i];
          break;
        }
      }
      if (!plan || !matchedItem) return res.status(402).json({ ok: false, error: 'that payment does not match a Scan This Item plan' });
      /* L3 round 3: quantity must be a REAL number equal to 1 —
         round 2 defaulted a missing/non-number quantity to 1,
         which is a pass-through, not a check.
         L3 round 5 (Marcus spec): full settlement
         reconciliation, still BEFORE any claim, binding or
         grant write:
         - the session currency must be nonempty and equal the
           matched price's currency (the matcher pins prices to
           USD, so the session must report USD too);
         - amount_subtotal and amount_total must be integer
           nonnegative, and total_details must carry valid
           integer nonnegative tax/discount/shipping fields;
         - with quantity one, the subtotal must equal the
           listed unit amount exactly;
         - discounts must be zero and shipping (or any other
           unsupported adjustment) must be zero — these Payment
           Links sell one subscription, nothing else;
         - the total must equal subtotal plus tax, exactly:
           reconciled Stripe tax is accepted, an unexplained
           excess (or shortfall) is not.
         Any missing or inconsistent field fails closed here. */
      const td = (sess.total_details && typeof sess.total_details === 'object') ? sess.total_details : null;
      const sfIntNN = (v) => typeof v === 'number' && Number.isInteger(v) && v >= 0;
      if (typeof sess.currency !== 'string' || !sess.currency || sess.currency !== matchedItem.price.currency
          || typeof matchedItem.quantity !== 'number' || matchedItem.quantity !== 1
          || !sfIntNN(sess.amount_subtotal) || !sfIntNN(sess.amount_total)
          || !td || !sfIntNN(td.amount_tax) || !sfIntNN(td.amount_discount) || !sfIntNN(td.amount_shipping)
          || sess.amount_subtotal !== matchedItem.price.unit_amount
          || td.amount_discount !== 0 || td.amount_shipping !== 0
          || sess.amount_total !== sess.amount_subtotal + td.amount_tax) {
        return res.status(402).json({ ok: false, error: 'that payment does not match a Scan This Item plan' });
      }
      const subId = typeof sess.subscription === 'string' ? sess.subscription : null;
      if (!subId) return res.status(402).json({ ok: false, error: 'that payment is not complete' });
      /* Round 6: the fetch throws on transport/5xx failures —
         for the verifier that is the same retryable 502 as an
         unreadable subscription, never a grant. */
      let sub = null;
      try { sub = await sfStripeFetchSubscription(subId); } catch (e) { sub = null; }
      if (!sub) return res.status(502).json({ ok: false, error: 'could not verify the payment with Stripe' });
      /* M7 residual (round 3): the retrieved subscription must
         BE the subscription the session names — a read that
         returns a different object proves nothing about this
         payment — and its period end must be a true integer
         number of seconds, never a coerced value. */
      if (String(sub.id || '') !== subId) {
        return res.status(502).json({ ok: false, error: 'could not verify the payment with Stripe' });
      }
      if (!sfStripeModeOk(sub.livemode)) {
        return res.status(402).json({ ok: false, error: 'that payment is not complete' });
      }
      if (sub.status !== 'active' && sub.status !== 'trialing') {
        return res.status(402).json({ ok: false, error: 'that subscription is not active' });
      }
      const now = Date.now();
      if (typeof sub.current_period_end !== 'number' || !Number.isInteger(sub.current_period_end)) {
        return res.status(402).json({ ok: false, error: 'that subscription is not active' });
      }
      const expiresMs = sub.current_period_end * 1000;
      if (!(expiresMs > now)) {
        return res.status(402).json({ ok: false, error: 'that subscription is not active' });
      }
      /* L3 round 4: the SUBSCRIPTION's item set must match the
         session's matched plan exactly — one item, the same
         price id, the same plan. Round 3 verified the session's
         line item and separately that SOME subscription existed
         and was active; a session/subscription pair that
         disagreed about what was bought verified anyway. */
      const subItems = (sub.items && Array.isArray(sub.items.data)) ? sub.items.data : [];
      const subMatch = subItems.length === 1 ? sfPlanFromStripePrice(subItems[0] && subItems[0].price) : null;
      if (!subMatch || subMatch.plan !== plan || subMatch.priceId !== priceId) {
        return res.status(402).json({ ok: false, error: 'that payment does not match a Scan This Item plan' });
      }
      /* M11: a lower-tier payment never overwrites an active
         Premium. The session is NOT bound here, so it stays
         redeemable once Premium lapses. */
      const from = sfAccountView(u).plan;
      if (from === 'premium' && plan === 'standard') {
        return res.status(409).json({ ok: false, error: 'premium already active', premiumActive: true });
      }
      /* M6 round 4 — WRITE-AHEAD CLAIM. Round 3 bound the
         session (SET NX) and then granted + saved + indexed as
         separate writes; Marcus's re-check flipped M6 back to
         NOT FIXED on exactly that: a failure between the bind
         and the save stranded a PAID session — bound forever,
         granted never, and the idempotent-replay check (which
         requires the session id ON the account) could not heal
         it. Now the full grant payload is written FIRST as a
         claim record (sf:stripe:claim:<sessionId>):
         whoever holds the claim owns the session, and applying
         it (sfCompleteStripeClaim) is idempotent — the
         verifier completes a stranded claim on any later
         attempt, and the cron sweep completes claims whose
         verifier never came back.
         M6 round 6 (Marcus spec): the claim and the session
         binding are now created by ONE atomic transition
         (SF_LUA_STRIPE_CLAIM). Round 5's separate SET NX claim,
         GET, SET NX binding and best-effort DEL cleanup are
         gone: a foreign claim or a foreign (legacy) binding
         refuses the transition WITHOUT any write, so no
         claimant claim can survive against another account's
         binding, and swallowed cleanup is no longer the
         ownership mechanism.
         L2 round 6: the claim record persists the boolean
         livemode — taken from the already-validated Checkout
         Session, with the retrieved Subscription required to
         AGREE before anything is written. */
      if (typeof sess.livemode !== 'boolean' || sess.livemode !== sub.livemode) {
        return res.status(402).json({ ok: false, error: 'that payment is not complete' });
      }
      const claimKey = 'sf:stripe:claim:' + sessionId;
      const claimRec = {
        sessionId, email: u.email, plan, priceId, subId,
        customer: typeof sess.customer === 'string' ? sess.customer : (typeof sub.customer === 'string' ? sub.customer : null),
        periodEnd: sub.current_period_end, livemode: sess.livemode, at: now, appliedAt: 0,
        /* M1 round 10: the validated subscription status at
           claim creation (the verifier above required it to
           be active/trialing) — claim completion stamps it as
           the binding evidence status. */
        subStatus: sub.status,
      };
      let transition = null;
      try {
        transition = await sfEval(SF_LUA_STRIPE_CLAIM, [claimKey, bindKey], [u.email, JSON.stringify(claimRec)]);
      } catch (e) { transition = null; }
      if (transition === 'foreign-claim' || transition === 'foreign-binding') {
        return res.status(409).json({ ok: false, error: 'this payment is already linked to another account' });
      }
      if (transition !== 'created' && transition !== 'exists' && transition !== 'recovered-binding' && transition !== 'replaced-mode-claim') {
        /* The transition's outcome is unknown (script error or
           a lost response — the writes may or may not stand).
           Nothing is granted on an unconfirmed claim; a retry
           re-runs the transition and converges. */
        return res.status(500).json({ ok: false, error: 'payment recorded — your plan is being applied; open the app again in a moment' });
      }
      let toComplete = claimRec;
      if (transition === 'exists' || transition === 'recovered-binding') {
        /* Same-account recovery: the STORED claim is the
           authority — complete it, not this request's rebuild.
           ('created' and 'replaced-mode-claim' both leave THIS
           request's validated claimRec as the stored record.) */
        const cur = await upstashPipeline([['GET', claimKey]]);
        let existing = null;
        try { existing = JSON.parse((cur && cur[0] && cur[0].result) || 'null'); } catch (e) { existing = null; }
        if (!existing || existing.email !== u.email) {
          return res.status(500).json({ ok: false, error: 'payment recorded — your plan is being applied; open the app again in a moment' });
        }
        toComplete = existing;
      }
      /* Completion confirms its writes and THROWS on an
         unconfirmed one — a throw is just "not done": the
         claim stays pending for the sweep. */
      let done = false;
      try { done = await sfCompleteStripeClaim(toComplete); } catch (e) { done = false; }
      if (!done) {
        return res.status(500).json({ ok: false, error: 'payment recorded — your plan is being applied; open the app again in a moment' });
      }
      const u2 = await sfLoadUser(u.email);
      if (transition === 'exists' || transition === 'recovered-binding') {
        return res.status(200).json({ ok: true, already: true, account: sfAccountView(u2 || u) });
      }
      console.log('sfStripeVerify granted', plan, 'price', priceId, 'session', sessionId);
      return res.status(200).json({ ok: true, account: sfAccountView(u2 || u), plan, stripePriceId: priceId });
    }
    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('sf action failed', action, e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* safe-foods:end */

/* scan-gate:start — SERVER-SIDE free-scan gate for Scan This Item
   (client/public/safe-check/). Reached via ?scanlookup=1, folded
   into this router for the same 12-function-cap reason as the sf
   block above. Tom's model (Dec 2, 2026; changed Dec 4, 2026):
   3 free completed scans TOTAL (lifetime), then the subscription.
   Until now the count lived ONLY in
   the phone's localStorage (sfDailyScansV1), so clearing browser
   data reset it and the paywall was a courtesy. This endpoint is
   now the authority: the page routes every live/library lookup
   through here, and the localStorage count remains only as a UI
   hint (fast paywall without a round trip).
   The visitor is identified by sha256(<store token>|<ip>) — the
   raw IP is never stored, only the hash inside the counter key.
   (Pre-Dec-5-2026 the hash also mixed in the User-Agent; audit
   fix M9 removed it — a header anyone can rotate must not mint
   fresh identities. Legacy counters recorded under the old hash
   are never merged or rewritten: they are a read-only base the
   new counter adds to, so the switch grants nobody extra scans
   and the migration has no race — M2 round 2.)
   scan:free:<vhash> — a LIFETIME counter: no date in the key and
   no expiry, so the allowance never resets. (The pre-Dec-4 keys
   were dated — scan:free:<vhash>:<YYYY-MM-DD>, ~48h TTL; they are
   simply no longer read and expire on their own.)
   TRADE-OFF, stated plainly: the hash is per IP+device, so people
   behind one shared IP (a store's Wi-Fi, carrier NAT, a household)
   share one lifetime allowance of 3 scans between them, and a VPN
   or a second device looks like a new visitor. It cannot be made
   exact without accounts; it removes the clear-your-data bypass,
   which was the hole that mattered.
   "Completed" mirrors the page's rule: a lookup counts only when it
   resolves to a product WITH an ingredient list (our library, or
   Open Food Facts through the same region -> world -> alternate
   form -> search-backend chain the page used to run itself). A
   parsed not-found and an upstream failure never consume a scan.
   Response shapes (all 200 unless noted):
   - {ok:true, limit:true, free, used} — allowance spent; NO
     product data is returned and no upstream call is made.
   - {ok:true, found:true, via:'library', product} — our library
     record (the shape sfGet returns; the page renders it with its
     library path).
   - {ok:true, found:true, via:'off', data} — the raw Open Food
     Facts answer ({status:1, product}) the page's own renderer
     already consumes.
   - {ok:true, found:false, answered:true} — the product databases
     answered and the barcode is not there.
   - {ok:true, found:true, via:'obf', data} — a COSMETICS hit
     (Open Beauty Facts), returned only to a paid Premium plan;
     reached via cat:'beauty' or as the fallback when the food
     databases answered not-found.
   - {ok:true, found:true, via:'obf', premiumRequired:true} — a
     cosmetics hit for a caller without a paid Premium plan: NO
     product data, and the lookup never consumes a free scan.
   - {ok:false, unavailable:true} — storage down (500) or every
     upstream failed; the page fails soft to its previous direct
     lookup behaviour, so a gate outage never blocks scanning. */
const SCAN_GATE_FREE_TOTAL = 3;
const SCAN_GATE_REGIONS = { us: 1, ca: 1, au: 1, uk: 1, fr: 1, de: 1, es: 1, world: 1 };
/* Launch promo codes, validated HERE server-side. The page's own
   copy of this list is only a hint — a code the server does not
   know buys nothing. */
const SCAN_GATE_PROMOS = { FOUNDING100: 1 };
/* Premium-tier promo codes: same scan entitlement as the launch
   codes PLUS the Premium-plan treatment at the cosmetics gate.
   OWNER100 exists so the owner can test cosmetics scanning
   without a purchase — but since the Dec 5, 2026 audit (H1) the
   code is honoured ONLY alongside a session for the owner's own
   account (sfOwnerSessionUser / the SF_OWNER_ACCOUNT_ID pin);
   the bare string buys nothing. FOUNDING100 stays scan-only and
   must never pass scanGatePremiumPlan, and (M3) it is honoured
   only inside the redeemer's own server-side 12-month grant. */
const SCAN_GATE_PROMOS_PREMIUM = { OWNER100: 1 };
/* ---- One-time gift codes (owner directive Dec 4, 2026) ----
   Single-use Premium codes the owner hands out in person (first
   one: the Canada partner). Unlike the static campaign codes
   above, a gift code is worthless as a string: it works only
   because a mint record exists in the store at
   sf:giftcode:<code> = {created, usedBy:null, usedAt:null,
   months:12, plan:'premium'}, written ahead of time by the
   owner's offline mint script (~/workspace/safe-foods-data/
   mint-gift-codes.mjs — never a public endpoint). Redemption is
   the sfRedeemCode action in sfHandler: static maps first, then
   the gift record, claimed atomically (SET NX claim key) so two
   simultaneous redemptions can never both win. The grant stamps
   the same plan fields sfStripeVerify uses (plan / planExpires /
   subSource 'giftcode'), so a redeemed account is Premium in
   every gate — scans AND cosmetics. OWNER100 (the owner's
   personal repeatable code) is never touched by this path; since
   the Dec 5, 2026 audit (H1) it is honoured only for the owner's
   own signed-in account, never as a bare string. */
const SF_GIFT_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; /* no 0/O/1/I/L — same human-safe alphabet style as the referral codes */
function sfGiftCodeKey(code) { return 'sf:giftcode:' + code; }
function sfGiftClaimKey(code) { return 'sf:giftclaim:' + code; }
/* M8/L6 (round 2): the atomic consumption marker — SET NX on
   this key is the single moment a gift code becomes spent.
   The lease (claim key) only serializes the slow path; this
   marker is what makes grant+consume atomic in effect. */
function sfGiftUsedKey(code) { return 'sf:giftused:' + code; }
function sfSanitizeGiftCode(v) {
  return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 40);
}
async function sfLoadGiftCode(code) {
  const out = await upstashPipeline([['GET', sfGiftCodeKey(code)]]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return null;
  try { const r = JSON.parse(raw); return (r && typeof r === 'object') ? r : null; } catch (e) { return null; }
}
/* Apply a gift-code grant to an account object (M8/M11 round
   4): Premium for `months` from the ANCHOR time (the original
   consumption — recovery paths pass the recorded time, never
   "now", so completing a split redemption cannot mint a fresh
   year), never shortening a longer-running Premium. While the
   gift governs the plan slot, the account's Stripe binding is
   DETACHED (kept as stripePrev): a stale subscription's
   lifecycle events can no longer cap the gift plan (M11). */
/* L6 round 9 (Marcus spec): the persisted-grant validators.
   sfGiftGrantShapeOk is the GRANT's own coherence: a table
   whose code names this code, whose at is a finite positive
   timestamp not earlier than the gift record's creation
   (a grant cannot predate the code it came from), and whose
   expires is a finite positive timestamp. sfGiftGrantStateOk
   adds the ACCOUNT side for paths that would TRUST the
   grant (the early-success answer): the account id present,
   the plan slot actually 'premium', and planExpires
   carrying at least the grant's expiry. A grant failing
   either is a FAILED state — never a success, and never a
   source to overwrite the account from. */
function sfGiftGrantShapeOk(grant, code, rec) {
  if (!grant || typeof grant !== 'object' || Array.isArray(grant)) return false;
  if (grant.code !== code) return false;
  if (typeof grant.at !== 'number' || !Number.isFinite(grant.at) || grant.at <= 0) return false;
  if (rec && typeof rec.created === 'number' && Number.isFinite(rec.created) && grant.at < rec.created) return false;
  if (typeof grant.expires !== 'number' || !Number.isFinite(grant.expires) || grant.expires <= 0) return false;
  return true;
}
function sfGiftGrantStateOk(u, code, rec) {
  if (!u || typeof u !== 'object' || Array.isArray(u)) return false;
  if (!sfGiftGrantShapeOk(u.giftGrant, code, rec)) return false;
  if (typeof u.id !== 'string' || !u.id) return false;
  if (u.plan !== 'premium') return false;
  if (typeof u.planExpires !== 'number' || u.planExpires < u.giftGrant.expires) return false;
  return true;
}
function sfApplyGiftGrantTo(u, code, months, anchor) {
  const prevPremiumExpires = (u.plan === 'premium') ? (u.planExpires || 0) : 0;
  const exp = anchor + Math.round(SF_YEAR_MS * months / 12);
  u.plan = 'premium';
  u.planExpires = Math.max(prevPremiumExpires, exp);
  if (u.planExpires === exp) {
    u.subSource = 'giftcode';
    if (u.stripe && u.stripe.subscription) {
      u.stripePrev = u.stripe;
      u.stripe = null;
    }
  }
  u.giftGrant = { code, at: anchor, expires: u.planExpires };
  return u;
}
/* The FIRST x-forwarded-for entry, kept ONLY to reproduce the
   two legacy visitor identities below byte-for-byte. It is
   caller-controlled and must never identify a visitor on its
   own — keying live state to it was the round-2 residual
   Marcus flagged across M2/M3/M9. The canonical identity
   (scanGateVisitorHash) uses sfReqIp: the trusted chain
   (x-real-ip, then the LAST XFF entry the edge appended, then
   the socket). */
function scanGateFirstXffIp(req) {
  return String((req.headers && req.headers['x-forwarded-for']) || '').split(',')[0].trim()
    || (req.socket && req.socket.remoteAddress) || '';
}
/* M9 (audit, Dec 5, 2026): the User-Agent is OUT of the visitor
   hash — it was free to vary, so one visitor could mint unlimited
   fresh identities (fresh free-scan allowances, fresh referral
   dedupe identities) by rotating a header. The hash is the
   store token + canonical IP only (round 3: sfReqIp — round 2
   still keyed it to the spoofable first XFF entry).
   M2/M3/M9 round 4: the hash MATERIAL is the remaining
   fragility — the store token is shared infrastructure that
   other features rotate, and every rotation silently reset
   every visitor identity (free-scan counters, referral
   markers, promo stamps) at once. When SF_VISITOR_SALT is
   provisioned it becomes the material instead: a dedicated,
   stable, single-purpose secret whose only job is this
   identity. Until then the token remains the material and
   behaviour is exactly round 3's. */
function sfVisitorSalt() {
  return String(process.env.SF_VISITOR_SALT || '').trim();
}
function scanGateVisitorHash(req) {
  const material = sfVisitorSalt() || visitStoreToken();
  return crypto.createHash('sha256').update(material + '|' + sfReqIp(req)).digest('hex');
}
/* The round-3 canonical identity (store token | canonical IP):
   the live identity while SF_VISITOR_SALT is unset, and a
   READ-ONLY legacy base once the salt is provisioned (state
   recorded under it is honoured, never written). Returns ''
   when the salt is unset (nothing to migrate from). */
function scanGateTokenVisitorHash(req) {
  if (!sfVisitorSalt()) return '';
  return crypto.createHash('sha256').update(visitStoreToken() + '|' + sfReqIp(req)).digest('hex');
}
/* The pre-M9 hash (token|ip|user-agent), kept READ-ONLY so state
   recorded under it is still honoured after the switch: the scan
   gate ADDS the legacy free-scan counter as a base under the new
   key's count (never writes or merges it — nobody gains scans
   from the change, and the migration is race-free), and referral
   dedupe treats a legacy identity as already seen. Its IP
   component reproduces that era's first-XFF extraction exactly. */
function scanGateLegacyVisitorHash(req) {
  const ua = String((req.headers && req.headers['user-agent']) || '');
  return crypto.createHash('sha256').update(visitStoreToken() + '|' + scanGateFirstXffIp(req) + '|' + ua).digest('hex');
}
/* The round-2-era hash (token|first-XFF, no UA): the identity
   scanGateVisitorHash produced between the M9 fix and round 3.
   READ-ONLY like the pre-M9 hash — state recorded under it
   (free-scan counters, referral markers, FOUNDING100 stamps)
   is honoured as a legacy base / already-seen, never written. */
function scanGateFirstXffVisitorHash(req) {
  return crypto.createHash('sha256').update(visitStoreToken() + '|' + scanGateFirstXffIp(req)).digest('hex');
}
/* The pre-M9 hash formula with the CANONICAL IP substituted
   for the first XFF entry (M2 round 5): the reproducible
   legacy base. Visitors whose edge chain presented their
   canonical IP as the first XFF entry too (the common
   single-hop case) recorded their pre-M9 counter under
   exactly this hash, so it is recoverable from the CURRENT
   request — canonical IP + current UA — without trusting
   anything caller-supplied beyond what sfReqIp already
   validated. (UA variants from that era remain unrecoverable
   when the UA has since changed; see the handler note.) */
function scanGateCanonicalLegacyVisitorHash(req) {
  const ua = String((req.headers && req.headers['user-agent']) || '');
  return crypto.createHash('sha256').update(visitStoreToken() + '|' + sfReqIp(req) + '|' + ua).digest('hex');
}
/* The page's sfHitScoreStale rule, mirrored: a library record is
   score-stale when it predates the 0-100 gauge (no nutriscore key)
   or its nutriscore is a grade-only object with no usable score100.
   A stored null is NOT stale — a live lookup already found no
   usable score for that product. */
function scanGateScoreStale(rec) {
  if (!rec || typeof rec !== 'object') return false;
  if (!('nutriscore' in rec)) return true;
  const ns = rec.nutriscore;
  return !!(ns && typeof ns === 'object' && (typeof ns.score100 !== 'number' || !isFinite(ns.score100)));
}
/* Entitlement for the scan gate. ALL bypass decisions live behind
   this one function on purpose: today it knows (a) the launch
   promo codes, validated server-side, and (b) the test-mode
   account marker — the session token the page already holds,
   resolved through the same sf session store sfMe uses, where an
   active standard/premium plan or the signup trial counts as
   entitled. When real Stripe verification lands, replace the
   inside of this function with the Stripe-backed check; callers
   must not grow their own bypasses. */
async function scanGateEntitled(p, req) {
  const promo = String((p && p.promo) || '').trim().toUpperCase().slice(0, 40);
  /* M3 round 2: the launch promo entitles only inside the
     REDEEMER's own 12-month grant (sfFounding100State) — the
     round-1 global campaign clock is gone. */
  if ((await sfFounding100State(p, req)) === 'active') return true;
  /* M1 round 9: OWNER100 counts only through the named
     owner-override path (owner's own session + pinned id). */
  if (promo && SCAN_GATE_PROMOS_PREMIUM[promo] && sfOwnerOverrideApplies(await sfOwnerSessionUser(p), promo)) return true;
  const token = p && p.token;
  if (token && typeof token === 'string' && token.length >= 20) {
    const u = await sfSessionUser(token);
    if (u) {
      await sfReconcileStripeUser(u);
      await sfPaidProof(u); /* M1 round 10: gift-rail record proof for this request */
      const view = sfAccountView(u);
      if (view.plan === 'trial') return true;
      /* M1 round 3: a paid plan entitles only when it did not
         come from the SF_TEST_MODE stub (sfStubPaid). */
      if (sfStubPaid(u)) return true;
      /* The referral reward (Standard-tier scans) is neither
         a paid plan nor the stub: it entitles on its own. */
      if ((u.refRewardExpires || 0) > Date.now()) return true;
    }
  }
  return false;
}
function scanGateAltForm(c) {
  if (/^0\d{12}$/.test(c)) return c.slice(1);
  if (/^\d{12}$/.test(c)) return '0' + c;
  return null;
}
async function scanGateOffProduct(host, code) {
  const r = await fetch('https://' + host + '.openfoodfacts.org/api/v2/product/' + encodeURIComponent(code) + '.json', {
    headers: { 'User-Agent': 'ScanThisItem/1.0 (server scan gate)' },
  });
  return r.json();
}
/* ---- Cosmetics: Open Beauty Facts (Premium feature, Dec 4, 2026) ----
   Same API shape as Open Food Facts, different database:
   world.openbeautyfacts.org. Cosmetics scanning is the Premium
   plan's feature (owner decision Dec 4, 2026 — it replaced the
   offline pack): the gate resolves the caller's account and only
   a PAID PREMIUM plan (sfAccountView(u).plan === 'premium' — the
   trial and Standard do NOT qualify) receives product data; the
   premium-tier promo set (OWNER100) counts as Premium too. For
   everyone else a cosmetics hit answers found:true with
   premiumRequired:true and NO product data, and it never consumes
   a free scan. A completed cosmetics find (Premium, product with
   an ingredient list) counts exactly like a completed food find. */
async function scanGateObfProduct(code) {
  const r = await fetch('https://world.openbeautyfacts.org/api/v2/product/' + encodeURIComponent(code) + '.json', {
    headers: { 'User-Agent': 'ScanThisItem/1.0 (server scan gate)' },
  });
  return r.json();
}
/* Paid-Premium-plan check for the cosmetics gate — deliberately
   narrower than scanGateEntitled (which also honours promo codes
   and Standard/trial for the scan allowance). The one promo
   exception is the premium-tier set above (OWNER100): it counts
   as Premium here ONLY with the owner's own session (H1); the
   launch codes (FOUNDING100) do NOT count here at all. */
async function scanGatePremiumPlan(p) {
  const promo = String((p && p.promo) || '').trim().toUpperCase().slice(0, 40);
  /* M1 round 9: OWNER100 counts only through the named
     owner-override path (owner's own session + pinned id). */
  if (promo && SCAN_GATE_PROMOS_PREMIUM[promo] && sfOwnerOverrideApplies(await sfOwnerSessionUser(p), promo)) return true;
  const token = p && p.token;
  if (token && typeof token === 'string' && token.length >= 20) {
    const u = await sfSessionUser(token);
    if (u) {
      await sfReconcileStripeUser(u);
      await sfPaidProof(u); /* M1 round 10: gift-rail record proof for this request */
      /* M1: same provenance rule as every paid surface — a
         test-stub plan is not a PAID Premium (sfStubPaid). */
      return u.plan === 'premium' && sfStubPaid(u);
    }
  }
  return false;
}
function scanGateBeautyHasIngredients(data) {
  const prod = (data && data.product) || {};
  return !!String(prod.ingredients_text || prod.ingredients_text_en || '').trim();
}
/* Cosmetics lookup: our own library first (kind 'beauty', the
   same record rule as sfGet — a record counts only with an
   ingredient list; the record is mapped into the OBF product
   shape so the page has ONE cosmetics renderer), then Open
   Beauty Facts under the code as given, then the alternate
   barcode spelling. `answered` mirrors the food chain: true when
   the OBF API returned a parsed answer at least once. */
async function scanGateBeautyLookup(code) {
  try {
    const out = await upstashPipeline([['GET', sfProdKey('beauty', code)]]);
    const raw = out && out[0] && out[0].result;
    /* M4 round 2: provenance check, same as every other read. */
    const rec = sfTrustedRecord(raw);
    if (rec) {
      return { state: 'found', data: { status: 1, code, product: {
        product_name: rec.name || '', brands: rec.brands || '', ingredients_text: rec.ingredients } } };
    }
  } catch (e) { /* library read failure: fall through to OBF */ }
  let answered = false;
  const attempt = async (c) => {
    let data = null;
    try { data = await scanGateObfProduct(c); } catch (e) { data = null; }
    if (data && typeof data === 'object') {
      answered = true;
      if (data.status === 1 && data.product) return data;
    }
    return null;
  };
  let data = await attempt(code);
  if (!data) {
    const alt = scanGateAltForm(code);
    if (alt) data = await attempt(alt);
  }
  if (data) {
    /* M4: the server caches its OWN fetch — this write replaces
       the old public sfPut the page used to make. Best-effort: a
       cache failure never changes the lookup's answer. */
    try {
      const rec = sfRecordFromObfProduct(data.product);
      if (rec) await sfCacheStoreRecord('beauty', code, rec);
    } catch (e) { /* cache write is best-effort */ }
    return { state: 'found', data };
  }
  return { state: 'miss', answered };
}
/* Open Food Facts' search backend, mirrored from the page's
   offSearchBackendFetch: same fields, same UPC-A/EAN-13 spelling
   handling, same product shape returned. Throws when the backend
   itself fails; resolves null when it answered with no hit. */
async function scanGateOffSearch(code) {
  const queries = [String(code || '')];
  if (/^\d{12}$/.test(queries[0])) queries.push('0' + queries[0]);
  else if (/^0\d{12}$/.test(queries[0])) queries.push(queries[0].slice(1));
  for (let qi = 0; qi < queries.length; qi++) {
    const url = 'https://search.openfoodfacts.org/search?q=' + encodeURIComponent(queries[qi]) +
      '&fields=code,product_name,product_name_en,ingredients_text,ingredients_text_en,brands,nutriments,nutriscore_score,nutriscore_grade&page_size=3';
    const res = await fetch(url, { headers: { 'User-Agent': 'ScanThisItem/1.0 (server scan gate)' } });
    if (!res.ok) throw new Error('search backend ' + res.status);
    const d = await res.json();
    const hits = (d && Array.isArray(d.hits)) ? d.hits : [];
    const want = String(code || '').replace(/^0+/, '');
    let hit = null;
    for (let i = 0; i < hits.length; i++) {
      if (String(hits[i].code || '').replace(/^0+/, '') === want) { hit = hits[i]; break; }
    }
    if (!hit && hits.length === 1) hit = hits[0];
    if (hit) {
      return { status: 1, code: String(hit.code || code), product: {
        product_name: hit.product_name || hit.product_name_en || '',
        product_name_en: hit.product_name_en || hit.product_name || '',
        ingredients_text: hit.ingredients_text || '',
        ingredients_text_en: hit.ingredients_text_en || hit.ingredients_text || '',
        brands: Array.isArray(hit.brands) ? hit.brands.join(', ') : String(hit.brands || ''),
        nutriments: (hit.nutriments && typeof hit.nutriments === 'object') ? hit.nutriments : {},
        nutriscore_score: (typeof hit.nutriscore_score === 'number' && isFinite(hit.nutriscore_score)) ? hit.nutriscore_score : undefined,
      } };
    }
  }
  return null;
}
/* The page's old live chain, run server-side: regional host, then
   world, then the alternate barcode spelling, then the search
   backend. `answered` is true when the product API returned a
   parsed answer at least once — only then may a miss be reported
   as a genuine not-found. */
async function scanGateOffChain(region, code) {
  let answered = false;
  const attempt = async (c) => {
    let data = null;
    try { data = await scanGateOffProduct(region, c); } catch (e) { data = null; }
    if (!data && region !== 'world') {
      try { data = await scanGateOffProduct('world', c); } catch (e) { data = null; }
    }
    if (data && typeof data === 'object') {
      answered = true;
      if (data.status === 1 && data.product) return data;
    }
    return null;
  };
  let data = await attempt(code);
  if (data) return { found: true, data, answered: true };
  const alt = scanGateAltForm(code);
  if (alt) {
    data = await attempt(alt);
    if (data) return { found: true, data, answered: true };
  }
  try {
    const sdata = await scanGateOffSearch(code);
    if (sdata) return { found: true, data: sdata, answered };
  } catch (e) { /* search backend down: answered stands as-is */ }
  return { found: false, answered };
}
export async function scanLookupHandler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'method not allowed' });
  }
  if (!((process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) ||
        (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN))) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
  res.setHeader('Cache-Control', 'no-store');
  let p = req.query || {};
  if (req.method === 'POST') {
    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
    if (body && typeof body === 'object') p = body;
  }
  const code = String(p.code || '').replace(/\D/g, '');
  if (code.length < 6 || code.length > 14) {
    return res.status(400).json({ ok: false, error: 'bad code' });
  }
  /* Round 5E (L5): the gate's session resolves from the
     __Host-sf_session COOKIE through the same centralized
     resolver as the sf actions — a body token is ignored. A
     cookie-authenticated lookup is a POST mutation, so it
     requires the configured Origin + the session CSRF token;
     anonymous lookups (no cookie) carry no session to protect
     and proceed as before. A failed check drops the session
     (the lookup continues anonymously) rather than honouring
     an unprotected credential. */
  {
    const ct = sfCookieSessionToken(req);
    if (ct && req.method === 'POST' && sfOriginOk(req) && (await sfCsrfOk(req, ct))) {
      p = Object.assign({}, p, { token: ct });
    } else if (ct) {
      p = Object.assign({}, p, { token: '' });
    } else {
      p = Object.assign({}, p, { token: '' });
    }
  }
  const region = SCAN_GATE_REGIONS[String(p.region || '')] ? String(p.region) : 'world';
  const cat = p.cat === 'beauty' ? 'beauty' : 'food';
  /* M2 (audit, Dec 5, 2026): a non-entitled lookup RESERVES its
     free-scan slot with an atomic INCR before any product data is
     fetched — the old read-check-fetch-increment flow let parallel
     requests all pass the check and beat the lifetime cap. The
     reservation is released (DECR; the key is deleted when it
     reaches zero, so "nothing consumed" stays literally true)
     whenever the lookup does not complete: not-found, upstream
     failure, or a cosmetics hit withheld from a non-Premium
     caller.
     Legacy migration (M2 round 2 rework): round 1 MERGED the
     pre-M9 legacy counter (old UA-ful hash) into the new key
     with a read-then-SET — two overlapping requests could both
     read the same legacy count and overwrite each other's
     migrated value, reopening the cap. The legacy key is now
     NEVER written and never merged: it is a read-only constant
     (nothing has written it since the M9 deploy), and the
     effective lifetime count is legacy + new. INCR is atomic,
     so the sum is race-free by construction: parallel requests
     serialize on the INCR, and each one sees the true total. */
  const vhash = scanGateVisitorHash(req);
  const lifeKey = 'scan:free:' + vhash;
  /* M2 round 6 (Marcus spec): the migration base set is ONLY
     the deduplicated reproducible legacy bases derived from
     the canonical resolved IP (scanGateCanonicalLegacyVisitorHash)
     and the applicable token identity (scanGateTokenVisitorHash).
     The raw-XFF-derived key (first forwarded entry — a
     caller-supplied header value) and the pre-M9 UA-ful key
     are REMOVED from the migration reads: a caller must never
     be able to select which historical counters migrate by
     choosing headers. Bounded legacy policy, stated plainly:
     historical first-XFF / UA-variant counters that cannot be
     reconstructed from the canonical identity have NO
     migration guarantee — they are covered by the bounded
     legacy grace/reset policy (the eras' counters simply age
     out with their keys), never by caller-supplied headers.
     Writes go only to the canonical lifeKey, as before. */
  const tokenFreeKey = 'scan:free:' + scanGateTokenVisitorHash(req);
  /* M2 round 7 (Marcus spec): the reservation claim keys are
     CATEGORY-SPECIFIC (a food marker must never cover or block
     a cosmetics attempt for the same barcode, or vice versa),
     while the lifetime counter they charge stays the ONE
     shared canonical lifeKey — the free allowance is a single
     pool across categories. */
  const recentKey = (cat === 'beauty' ? 'scan:recent:beauty:' : 'scan:recent:') + vhash + ':' + code;
  const prodKind = cat === 'beauty' ? 'beauty' : 'food';
  /* M2 round 5: the attempt identity for THIS request — a
     validated caller scanAttemptId when present, otherwise a
     fresh server token (no replay protection, by definition).
     The claim token is per-request random; the attempt record
     (not the token) is what a same-attempt retry replays. */
  const attemptId = sfValidScanAttemptId(p);
  const attemptKey = sfScanAttemptKey(vhash, (cat === 'beauty' ? 'beauty:' : '') + code, attemptId || ('srv-' + crypto.randomUUID()));
  let claimToken = '';
  let legacyBase = 0;
  let reserved = 0;
  let lifeCount = 0;
  let claimHeld = false;
  let dupUncovered = false;
  /* M2 round 7 (Marcus spec): the release is FENCED or it does
     not happen. Round 6 removed the unfenced fallback from
     sfScanFinish, but this wrapper still DECR/DEL'd directly
     for the one reservation that never went through the claim
     (the Beauty plain INCR — also removed below), and it
     ignored the finish result entirely. Now: no reservation
     token, or a finish the store does not confirm, means the
     release is UNCONFIRMED — the function returns false, makes
     NO compensating writes of its own, and the caller answers
     retryable unavailable instead of serving data or a deduped
     result over state it could not settle. The reservation
     itself stays conservatively charged; its token-owned
     marker expires on its own TTL. Returns true when nothing
     was held or the release is confirmed. */
  const releaseReservation = async () => {
    if (!reserved) return true;
    const heldToken = claimHeld ? claimToken : '';
    reserved = 0;
    claimHeld = false;
    if (!heldToken) return false;
    return await sfScanFinish(recentKey, lifeKey, attemptKey, heldToken, false, 120);
  };
  try {
    const entitled = await scanGateEntitled(p, req);
    const premium = await scanGatePremiumPlan(p);
    const foundingInfo = await sfFounding100Info(p, req);
    const foundingState = foundingInfo ? foundingInfo.state : null;
    if (!entitled) {
      /* M2 round 6: the legacy bases are counted READ-ONLY and
         de-duplicated (the derivations can coincide — a key
         counted twice would invent scans nobody used). The set
         is exactly the canonical-IP legacy derivation and the
         token derivation (see the policy note at lifeKey);
         caller-controlled first-XFF and UA-variant keys are
         NOT probed. Writes go ONLY to the canonical lifeKey. */
      const baseKeys = [];
      const seenBase = new Set([lifeKey]);
      for (const k of ['scan:free:' + scanGateCanonicalLegacyVisitorHash(req), tokenFreeKey]) {
        if (!k || k === 'scan:free:' || seenBase.has(k)) continue;
        seenBase.add(k);
        baseKeys.push(k);
      }
      const lo = await upstashPipeline(baseKeys.map((k) => ['GET', k]));
      legacyBase = 0;
      for (let bi = 0; bi < baseKeys.length; bi++) {
        const v = parseInt(lo && lo[bi] && lo[bi].result, 10);
        if (!Number.isNaN(v) && v > 0) legacyBase += v;
      }
      /* M2 (round 4; round 5 rework) — duplicate-scan dedup,
         claimed UP FRONT. SF_LUA_SCAN_CLAIM sets the marker
         (in-progress, with our claim token) and increments the
         lifetime counter as ONE atomic step at reservation
         time, and records the attempt's outcome under the
         attempt key in the same transition:
         - 'reserved': we hold the slot (and the marker); the
           flow below runs as before, and the finish script
           records completed/failed token-conditionally;
         - 'replay-reserved': THIS attempt already reserved
             (its earlier claim response was lost) — adopt the
             original token and continue WITHOUT incrementing
             again;
         - 'replay-completed': THIS attempt already completed —
             serve ONLY from a trusted library record (the
             completion's cache); without one, retryable
             unavailable, never fresh product data;
         - 'dup': another attempt's marker stands. A
             'completed' marker with a trusted library record
             serves with NO reservation; anything else is
             dupUncovered — this request may fetch, but it
             serves ONLY after trusted completed cache
             confirmation or after winning a fresh reservation
             once the leader fails/releases (see the coverage
             resolution below). An unresolved timeout answers
             retryable unavailable WITHOUT product data.
         If the claim script itself fails, there is NO
         non-atomic fallback (round 5 removes the round-4
         GET/INCR path): retryable unavailable, no data. */
      let deduped = false;
      if (code) {
        /* M2 round 7 (Marcus spec): EVERY category reserves
           through this same atomic claim — round 6 still gave
           Beauty a separate plain INCR reservation whose
           release fell back to unfenced DECR/DEL writes. The
           claim keys are category-specific (see recentKey /
           attemptKey above); the charged counter is the shared
           canonical lifeKey. */
        claimToken = 'ct-' + crypto.randomUUID();
        const claim = await sfScanClaim(recentKey, lifeKey, 120, attemptKey, claimToken);
        if (!claim) {
          return res.status(503).json({ ok: false, unavailable: true, retryable: true, error: 'scan claim unavailable' });
        }
        if (claim.mode === 'reserved' || claim.mode === 'replay-reserved') {
          reserved = claim.n;
          lifeCount = claim.n;
          claimHeld = true;
          claimToken = claim.token || claimToken;
        } else if (claim.mode === 'replay-completed') {
          lifeCount = claim.n;
          let cached = null;
          try {
            const lout2 = await upstashPipeline([['GET', sfProdKey(prodKind, code)]]);
            const lraw2 = lout2 && lout2[0] && lout2[0].result;
            if (lraw2) cached = sfTrustedRecord(lraw2);
          } catch (e) { cached = null; }
          if (!cached) {
            return res.status(503).json({ ok: false, unavailable: true, retryable: true, error: 'scan outcome unconfirmed' });
          }
          deduped = true;
        } else { /* dup */
          lifeCount = claim.n;
          if (claim.state === 'completed') {
            try {
              const lout2 = await upstashPipeline([['GET', sfProdKey(prodKind, code)]]);
              const lraw2 = lout2 && lout2[0] && lout2[0].result;
              if (lraw2 && sfTrustedRecord(lraw2)) deduped = true;
              else dupUncovered = true;
            } catch (e) { dupUncovered = true; }
          } else {
            dupUncovered = true;
          }
        }
      }
      if (!deduped && !dupUncovered && legacyBase + reserved > SCAN_GATE_FREE_TOTAL) {
        /* M2 round 8 (Marcus spec): the over-cap release is
           CHECKED like every other exit — an unconfirmed
           release means the reservation state is unknown, so
           the answer is the retryable 503, never the limit
           (a limit over an unsettled reservation would tell
           the visitor their scans are gone while the counter
           may still settle differently). */
        const released = await releaseReservation();
        if (!released) {
          return res.status(503).json({ ok: false, unavailable: true, retryable: true, error: 'scan outcome unconfirmed' });
        }
        const limitResp = { ok: true, limit: true, free: SCAN_GATE_FREE_TOTAL, used: SCAN_GATE_FREE_TOTAL };
        /* M3: tell the page its stored promo grant is over so
           it can drop the stale local copy. */
        if (foundingState === 'expired') limitResp.promoExpired = true;
        if (foundingInfo && foundingInfo.expires) limitResp.promoExpires = foundingInfo.expires;
        return res.status(200).json(limitResp);
      }
    }
    let completed = false;
    let payload = null;
    let unavailable = false;
    /* Cosmetics outcome, shared by the explicit cosmetics mode and
       the food-mode fallback below: Premium gets the data (and a
       find with ingredients completes, like food); everyone else
       gets premiumRequired with NO product data and no scan spent. */
    const beautyOutcome = (b) => {
      if (b.state === 'found') {
        if (premium) {
          completed = scanGateBeautyHasIngredients(b.data);
          return { ok: true, found: true, via: 'obf', data: b.data };
        }
        return { ok: true, found: true, via: 'obf', premiumRequired: true };
      }
      return null;
    };
    if (cat === 'beauty') {
      /* Explicit cosmetics mode: the food chain is skipped whole. */
      const b = await scanGateBeautyLookup(code);
      payload = beautyOutcome(b);
      if (!payload) {
        if (b.answered) payload = { ok: true, found: false, answered: true };
        else unavailable = true;
      }
    } else {
    /* Our own library first — the same store, key and record rule
       as sfGet (a record counts only with an ingredient list). */
    let lib = null;
    const lout = await upstashPipeline([['GET', sfProdKey('food', code)]]);
    const lraw = lout && lout[0] && lout[0].result;
    /* M4 round 2: only a provenance-stamped record from the
       versioned namespace counts as a library hit. */
    if (lraw) lib = sfTrustedRecord(lraw);
    if (lib && !scanGateScoreStale(lib)) {
      completed = true;
      payload = { ok: true, found: true, via: 'library', product: lib };
    } else {
      const r = await scanGateOffChain(region, code);
      if (r.found) {
        const prod = r.data.product || {};
        const ing = prod.ingredients_text_en || prod.ingredients_text || '';
        /* A product with no ingredient list renders the page's
           no-ingredients note and — exactly as on the page today —
           does not consume a free scan. */
        completed = !!String(ing).trim();
        payload = { ok: true, found: true, via: 'off', data: r.data };
        /* M4: the server caches its OWN fetch under the requested
           code — this write replaces the public sfPut the page
           used to make after a live lookup. Best-effort: a cache
           failure never changes the answer. */
        if (completed) {
          try {
            const rec = sfRecordFromOffProduct(prod);
            if (rec) await sfCacheStoreRecord('food', code, rec);
          } catch (e) { /* cache write is best-effort */ }
        }
      } else if (lib) {
        /* Score-stale library copy, and the live chain could not
           produce the product: the stored copy still renders,
           mirroring the page's stale-hit fallback. */
        completed = true;
        payload = { ok: true, found: true, via: 'library', product: lib, staleFallback: true };
      } else if (r.answered) {
        payload = { ok: true, found: false, answered: true };
      } else {
        unavailable = true;
      }
    }
    /* Food databases answered "not there": before reporting the
       miss, try cosmetics — a shampoo barcode is not a food, and
       the honest answer may live in Open Beauty Facts. If OBF is
       unreachable the food answer stands as-is. */
    if (payload && payload.found === false && payload.answered) {
      const b = await scanGateBeautyLookup(code);
      const bp = beautyOutcome(b);
      if (bp) payload = bp;
    }
    }
    if (unavailable) {
      /* M2 round 8 (Marcus spec): the upstream-unavailable
         release is CHECKED too — if it cannot be confirmed,
         the retryable 503 replaces the normal unavailable
         answer (the visitor retries; the reservation either
         settled on retry or stays conservatively charged). */
      const released = await releaseReservation();
      if (!released) {
        return res.status(503).json({ ok: false, unavailable: true, retryable: true, error: 'scan outcome unconfirmed' });
      }
      return res.status(200).json({ ok: false, unavailable: true, error: 'lookup upstream unreachable' });
    }
    /* A completed lookup keeps its reservation — that IS the
       spent scan (the lifetime counter never resets; there is no
       expiry on the key). Anything else releases it.
       M2 round 7 (Marcus spec): if the release cannot be
       CONFIRMED, this request serves NOTHING — no product data,
       no premium-required answer, no deduped result — only a
       retryable 503. Serving a withheld cosmetics hit or a
       not-found over an unsettled reservation was the round-6
       residual: the answer implied the scan had not been spent
       while the counter said otherwise. */
    if (!completed) {
      const released = await releaseReservation();
      if (!released) {
        return res.status(503).json({ ok: false, unavailable: true, retryable: true, error: 'scan outcome unconfirmed' });
      }
    }
    if (dupUncovered && completed && !entitled) {
      /* M2 round 5 — coverage resolution for an uncovered
         duplicate (see the reservation block): this request
         fetched the product without reserving because a twin
         held the claim. Before ANY data is served, the twin's
         outcome decides:
         - a trusted record now exists AND the marker reads
           'completed' (the twin completed, confirmed by its
           token-conditional finish): the twin's reservation
           covers this serve — one scan total for the product;
         - the marker reads 'failed' or has vanished (the
           leader failed/released): this request claims its
           OWN slot atomically, and if that crosses the cap
           the answer is the limit, not the data;
         - neither resolves inside the polling window
           (unresolved timeout), or the claim script fails:
           retryable unavailable WITHOUT product data. Round 4
           served on the twin's reservation at this point —
           round 5 removes that leak: unconfirmed coverage
           never serves. */
      let covered = false;
      let coverFailed = false;
      for (let i = 0; i < 30 && !covered && !coverFailed; i++) {
        try {
          const mk = await upstashPipeline([['GET', recentKey]]);
          const mval = mk && mk[0] && mk[0].result ? String(mk[0].result) : '';
          const mstate = !mval ? '' : (mval === '1' ? 'legacy' : (mval.split(':')[0] || ''));
          if (mstate === 'completed') {
            const lout3 = await upstashPipeline([['GET', sfProdKey(prodKind, code)]]);
            const lraw3 = lout3 && lout3[0] && lout3[0].result;
            if (lraw3 && sfTrustedRecord(lraw3)) { covered = true; break; }
            /* completed but no trusted cache: unconfirmed —
               keep waiting, then fail retryable below. */
          } else if (mstate === 'failed' || mstate === '') {
            claimToken = 'ct-' + crypto.randomUUID();
            const c2 = await sfScanClaim(recentKey, lifeKey, 120, attemptKey, claimToken);
            if (!c2) { coverFailed = true; break; }
            if (c2.mode === 'reserved' || c2.mode === 'replay-reserved') {
              reserved = c2.n;
              lifeCount = c2.n;
              claimHeld = true;
              claimToken = c2.token || claimToken;
              if (legacyBase + reserved > SCAN_GATE_FREE_TOTAL) {
                /* M2 round 8 (Marcus spec): the duplicate-
                   resolution cap release is CHECKED — an
                   unconfirmed release answers the retryable
                   503, not the limit. */
                const released = await releaseReservation();
                if (!released) {
                  return res.status(503).json({ ok: false, unavailable: true, retryable: true, error: 'scan outcome unconfirmed' });
                }
                const limitResp = { ok: true, limit: true, free: SCAN_GATE_FREE_TOTAL, used: SCAN_GATE_FREE_TOTAL };
                if (foundingState === 'expired') limitResp.promoExpired = true;
                if (foundingInfo && foundingInfo.expires) limitResp.promoExpires = foundingInfo.expires;
                return res.status(200).json(limitResp);
              }
              covered = true;
              break;
            }
            if (c2.mode === 'replay-completed') { covered = true; break; }
            /* c2 'dup': another twin claimed — keep waiting. */
          }
        } catch (e) { /* polling is best-effort */ }
        if (!covered && !coverFailed) await new Promise((r) => setTimeout(r, 200));
      }
      if (!covered) {
        return res.status(503).json({ ok: false, unavailable: true, retryable: true, error: 'scan outcome unconfirmed' });
      }
    }
    /* A completed free scan records its outcome through the
       claim-token-conditional finish (round 5): the marker
       becomes 'completed:<token>' and the attempt record
       'completed' in the same transition — the round-4 bare
       re-stamp ('1') could overwrite a successor's marker and
       carried no state a duplicate could trust.
       M2 round 6 (Marcus spec): product data is served ONLY
       when the finish is CONFIRMED (sfScanFinish === true).
       Round 5 ignored the result and served anyway — an
       unconfirmed completion could hand out data over a
       reservation whose outcome was never recorded. On an
       unconfirmed finish we answer a retryable 503 with NO
       product data and run NO unfenced cleanup: if the
       completion executed but its response was lost, a retry
       with the same attempt id replays through the attempt
       record ('replay-completed' serves the trusted cache);
       if it never executed, the reservation stays
       conservatively charged and its marker expires. */
    if (completed && claimHeld) {
      const finished = await sfScanFinish(recentKey, lifeKey, attemptKey, claimToken, true, 120);
      if (!finished) {
        return res.status(503).json({ ok: false, unavailable: true, retryable: true, error: 'scan outcome unconfirmed' });
      }
      claimHeld = false;
    }
    payload.entitled = entitled;
    payload.free = SCAN_GATE_FREE_TOTAL;
    /* M2: the reported lifetime use is the legacy bases plus
       this visitor's canonical-key count (lifeCount — the
       reservation value, or the standing count on a deduped
       serve, which held no reservation to release). */
    payload.used = entitled ? 0 : (completed ? legacyBase + lifeCount : Math.max(0, legacyBase + lifeCount - (reserved ? 1 : 0)));
    if (foundingState === 'expired') payload.promoExpired = true;
    /* M3 round 4: the server's authoritative grant expiry rides
       every gated answer, so the page can align its stored
       promo state to the server's date instead of a local
       calendar computation. */
    if (foundingInfo && foundingInfo.expires) payload.promoExpires = foundingInfo.expires;
    return res.status(200).json(payload);
  } catch (e) {
    /* M2 round 8 (Marcus spec): the catch-all cleanup is
       CHECKED — if the release cannot be confirmed, the
       answer is the retryable 503 (the reservation state is
       the thing that is unknown), not the generic 500; the
       original error is still logged separately above the
       response either way. */
    const released = await releaseReservation();
    console.error('scan gate failed', e && e.message);
    if (!released) {
      return res.status(503).json({ ok: false, unavailable: true, retryable: true, error: 'scan outcome unconfirmed' });
    }
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* scan-gate:end */

/* lunc-dev-nfts:start — LUNC DEV NFTS (client/public/lunc-dev-nfts/).
   Tom's order Nov 24, 2026: a public NFT launchpad page in the
   Miata / Big Bang launchpad pattern — anyone connects their own
   wallet and creates a REAL NFT collection on Terra Classic
   (columbus-5). Collections are instantiated by the CREATOR's own
   wallet from the canonical cw721-base code 10217 (its data hash
   matches the cw-nfts v0.19.0 cw721_base.wasm release checksum —
   verified Nov 24, 2026 by scanning all 11,763 codes on chain;
   instantiate permission is Everybody). cw721-base has NO minter
   hook on transfers — the Miata code-8722 EOA-minter trap (a frozen
   collection that can never transfer) does NOT exist here; a chained
   mint -> transfer_nft simulation with an ordinary wallet as minter
   was proven clean BEFORE this page was built.
   This router NEVER signs anything and custodies nothing. It only:
   - stores collection/token images the page uploads (the gg/dairy
     data-URL pattern) under ldnft:img:<id> in the KICKBACK store and
     serves them back (GET ?ldnft=1&img=<id>),
   - serves token metadata JSON (GET ?ldnft=1&meta=<contract>~<id>),
     read live from the chain, for the token_uri the page mints with,
   - keeps the showcase index (ldnft:index / ldnft:col:<contract>).
     A collection is listed ONLY after ldnftRegister verifies its
     instantiate tx on-chain (code 10217, tx successful, contract
     address from the tx logs, name/symbol/image/royalty read back
     from the contract itself — the client's word is never trusted).
   Reached via /api/luna-games?ldnft=1 (folded into this router for
   the same 12-function-cap reason as every block above). */
const LDNFT_CODE_ID = '10217';
const LDNFT_INDEX_CAP = 200;
const LDNFT_LIST_N = 60;
const LDNFT_IMG_MAX = 2500000; /* data-URL chars, incl. the prefix */
const LDNFT_IMG_DAY_CAP = 300;
const LDNFT_ADDR_RE = /^terra1[0-9a-z]{38}$/;
/* Contract addresses come in two lengths on columbus-5: legacy
   44-char (terra1 + 38) and the current wasmd 64-char form
   (terra1 + 58). Account/wallet addresses are always the 44-char
   form; contracts may be either. */
const LDNFT_CONTRACT_RE = /^terra1[0-9a-z]{38}([0-9a-z]{20})?$/;
const LDNFT_TX_RE = /^[A-Fa-f0-9]{64}$/;
const LDNFT_IMG_ID_RE = /^LDN[A-Za-z0-9]{6,24}$/;
const LDNFT_LCDS = ['https://api.terra-classic.hexxagon.io', 'https://terra-classic-lcd.publicnode.com'];
const LDNFT_SITE = 'https://frg-fight-club.vercel.app';

/* ===== creation fee (both factories) =====
   Tom's ruling (Nov 24, 2026): creating a collection or a token costs
   a creation fee, raised from 100,000 LUNC to 200,000 LUNC on
   Nov 25, 2026. The fee rides INSIDE the create tx as a bank MsgSend
   from the creator to Tom's personal wallet, so a failed create never
   pays it. NEW showcase registrations must prove the fee in the same
   tx; already-registered refresh paths stay fee-free. */
const FACTORY_FEE_WALLET = 'terra1kur3cr4vask4lgs3tr4gww7lr0zvc944gjfcqc';
const FACTORY_FEE_MIN_ULUNA = 200000000000n; /* 200,000 LUNC */
function factoryFeePaidUluna(msgs, from) {
  let total = 0n;
  for (const m of (msgs || [])) {
    if (!m || String(m['@type'] || '') !== '/cosmos.bank.v1beta1.MsgSend') continue;
    if (String(m.from_address || '') !== String(from || '')) continue;
    if (String(m.to_address || '') !== FACTORY_FEE_WALLET) continue;
    for (const c of (m.amount || [])) {
      if (String(c.denom || '') !== 'uluna') continue;
      try { total += BigInt(String(c.amount || '0')); } catch (e) { /* malformed coin: ignore */ }
    }
  }
  return total;
}

/* ===== factory admin proofs (both factories) =====
   Showcase hide/show is gated to Tom's CC wallet WITHOUT any server
   secret: the admin page broadcasts a 1,000-uluna self-send from the
   CC wallet with an exact memo ("LDADMIN list", "LDADMIN hide
   <contract>", "LDADMIN show <contract>") and hands this router the
   tx hash. The router re-reads the tx on-chain and only then acts:
   sender must be the CC wallet, the tx must have succeeded, the memo
   must match exactly, and the tx must be recent (proofs go stale so
   an old hash cannot be replayed forever). */
const FACTORY_ADMIN_MAX_AGE_BLOCKS = 50000;
/* Generic memo self-send proof: the prover broadcasts a tiny bank
   self-send (from == to == expectedSender) carrying an exact memo,
   and this router re-reads the tx on-chain before believing it.
   Used for CC-wallet admin proofs (expectedSender = the fee wallet)
   and for creator profile proofs ("LDPROF <contract>", expectedSender
   = the item's recorded creator). */
async function factoryProofVerify(txhash, expectedMemo, expectedSender) {
  const tj = await ldnftLcd('/cosmos/tx/v1beta1/txs/' + txhash);
  const tr = tj && tj.tx_response;
  if (!tr) return { ok: false, error: 'tx not found yet' };
  if (Number(tr.code || 0) !== 0) return { ok: false, error: 'tx failed on-chain' };
  const memo = String((tj.tx && tj.tx.body && tj.tx.body.memo) || '');
  if (memo !== expectedMemo) return { ok: false, error: 'memo does not match' };
  const msgs = (tj.tx && tj.tx.body && tj.tx.body.messages) || [];
  const send = msgs.find((m) => m && String(m['@type'] || '') === '/cosmos.bank.v1beta1.MsgSend'
    && String(m.from_address || '') === expectedSender
    && String(m.to_address || '') === expectedSender);
  if (!send) return { ok: false, error: 'not a self-send from the expected wallet' };
  const h = Number(tr.height || 0);
  if (!h) return { ok: false, error: 'tx height unreadable' };
  let cur = h;
  try {
    const bj = await ldnftLcd('/cosmos/base/tendermint/v1beta1/blocks/latest');
    cur = Number(bj && bj.block && bj.block.header && bj.block.header.height) || h;
  } catch (e) { /* height read is best-effort; fall back to the tx's own height */ }
  if (h > cur || (cur - h) > FACTORY_ADMIN_MAX_AGE_BLOCKS) return { ok: false, error: 'proof tx too old — unlock again' };
  return { ok: true, height: h };
}
async function factoryAdminVerify(txhash, expectedMemo) {
  return factoryProofVerify(txhash, expectedMemo, FACTORY_FEE_WALLET);
}

/* ===== project profiles (both factories) =====
   Optional project links (website / X / Telegram / Discord) ride the
   register call and live on the showcase record as `socials`. They
   are display data only — never trusted for anything on-chain. A
   value must be a single token of text (no whitespace, no HTML
   metacharacters); the pages escape on render and build the href
   themselves. Later edits go through the LDPROF creator proof:
   the creator wallet self-sends with memo "LDPROF <contract>" and
   ldtokProfile / ldnftProfile verifies the sender against the
   record's stored creator before applying the update. */
const FACTORY_SOCIAL_KEYS = ['website', 'x', 'telegram', 'discord'];
function factorySocialValue(v) {
  if (typeof v !== 'string') return null;      /* not a string: invalid */
  const s = v.trim().slice(0, 200);
  if (!s) return '';                            /* empty: no value */
  if (/[\s<>"']/.test(s)) return null;          /* unsafe: invalid */
  return s;
}
/* Register-time merge: keep what is stored, override with any valid
   non-empty value the caller sent (nested `socials` object wins over
   flat fields). Callers that send nothing keep the stored profile —
   old register calls behave exactly as before. */
function factorySocialsMerge(existing, body) {
  const out = {};
  const cur = (existing && typeof existing === 'object') ? existing : {};
  for (const k of FACTORY_SOCIAL_KEYS) if (cur[k]) out[k] = cur[k];
  const src = (body && typeof body === 'object')
    ? ((body.socials && typeof body.socials === 'object') ? body.socials : body) : {};
  for (const k of FACTORY_SOCIAL_KEYS) {
    if (!(k in src)) continue;
    const v = factorySocialValue(src[k]);
    if (v) out[k] = v;
  }
  return Object.keys(out).length ? out : null;
}
/* Profile-update apply (in place on rec): keys present in
   body.socials override; an empty string clears that link; an
   invalid value leaves the stored one untouched. A string
   body.description replaces the showcase description. */
function factoryProfileApply(rec, body) {
  if (body && typeof body === 'object' && body.socials && typeof body.socials === 'object') {
    const out = {};
    const cur = (rec.socials && typeof rec.socials === 'object') ? rec.socials : {};
    for (const k of FACTORY_SOCIAL_KEYS) if (cur[k]) out[k] = cur[k];
    for (const k of FACTORY_SOCIAL_KEYS) {
      if (!(k in body.socials)) continue;
      const v = factorySocialValue(body.socials[k]);
      if (v === null) continue;
      if (v === '') delete out[k];
      else out[k] = v;
    }
    if (Object.keys(out).length) rec.socials = out;
    else delete rec.socials;
  }
  if (body && typeof body.description === 'string') {
    rec.description = body.description.slice(0, 600);
  }
  return rec;
}
/* Read the hidden flags for a set of contracts in one pipeline.
   Returns a Set of the hidden contract addresses. */
async function factoryHiddenSet(prefix, ids) {
  const hidden = new Set();
  if (!ids || !ids.length) return hidden;
  const out = await packPipeline(ids.map((id) => ['GET', prefix + ':hidden:' + id]));
  ids.forEach((id, i) => { if (out && out[i] && out[i].result) hidden.add(id); });
  return hidden;
}

async function ldnftLcd(path) {
  let lastErr = null;
  for (const b of LDNFT_LCDS) {
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 9000);
      const r = await fetch(b + path, { headers: { 'user-agent': 'ldnft/1.0' }, signal: ctl.signal });
      clearTimeout(t);
      if (r.ok) return await r.json();
      lastErr = new Error('lcd http ' + r.status);
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('lcd unavailable');
}

async function ldnftSmart(contract, msgObj) {
  const b64 = Buffer.from(JSON.stringify(msgObj)).toString('base64');
  const j = await ldnftLcd('/cosmwasm/wasm/v1/contract/' + contract + '/smart/' + encodeURIComponent(b64));
  return j && j.data !== undefined ? j.data : null;
}

async function ldnftGetCol(contract) {
  const out = await packPipeline([['GET', 'ldnft:col:' + contract]]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

async function ldnftServeImage(req, res) {
  const id = String((req.query && req.query.img) || '');
  if (!LDNFT_IMG_ID_RE.test(id)) return res.status(400).json({ ok: false, error: 'bad image id' });
  const out = await packPipeline([['GET', 'ldnft:img:' + id]]);
  const raw = out && out[0] && out[0].result;
  if (!raw || typeof raw !== 'string') return res.status(404).json({ ok: false, error: 'not found' });
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(raw);
  if (!m) return res.status(404).json({ ok: false, error: 'not found' });
  const buf = Buffer.from(m[2], 'base64');
  res.setHeader('Content-Type', m[1]);
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.setHeader('Access-Control-Allow-Origin', '*');
  return res.status(200).send(buf);
}

async function ldnftServeMeta(req, res) {
  const raw = String((req.query && req.query.meta) || '');
  const parts = raw.split('~');
  const contract = parts[0] || '';
  const tokenId = (parts.slice(1).join('~') || '').slice(0, 128);
  if (!LDNFT_CONTRACT_RE.test(contract) || !tokenId) return res.status(400).json({ error: 'bad meta id' });
  try {
    /* Per-token metadata override, recorded from the verified mint
       tx (ldnftTokenMeta). Code 10217 does not retain the mint
       extension on-chain (nft_info.extension is Empty by design), so
       the token_uri metadata is served from the mint record when one
       exists. */
    let override = null;
    try {
      const got = await packPipeline([['GET', 'ldnft:tok:' + contract + '~' + tokenId]]);
      const raw = got && got[0] && got[0].result;
      if (raw) override = JSON.parse(raw);
    } catch (e) { /* override is optional */ }
    if (override && (override.name || override.image)) {
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.setHeader('Access-Control-Allow-Origin', '*');
      return res.status(200).json({
        name: override.name || ('NFT #' + tokenId),
        description: override.description || '',
        image: override.image || '',
        attributes: Array.isArray(override.attributes) ? override.attributes : [],
      });
    }
    const info = await ldnftSmart(contract, { nft_info: { token_id: tokenId } });
    if (!info) return res.status(404).json({ error: 'not found' });
    const ext = (info && info.extension) || {};
    let collName = '', collImage = '', collDesc = '';
    try {
      const ci = await ldnftSmart(contract, { contract_info: {} });
      collName = (ci && ci.name) || '';
      const cext = (ci && ci.extension) || {};
      collImage = cext.image || '';
      collDesc = cext.description || '';
    } catch (e) { /* collection fallbacks are niceties only */ }
    const meta = {
      name: ext.name || (collName ? collName + ' #' + tokenId : 'NFT #' + tokenId),
      description: ext.description || collDesc || '',
      image: ext.image || collImage || '',
      attributes: Array.isArray(ext.attributes) ? ext.attributes : [],
    };
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.status(200).json(meta);
  } catch (e) {
    return res.status(502).json({ error: 'chain read failed' });
  }
}


/* ===== ldsale: public minting, service-minter model =====
   Public minting WITHOUT any new contract code: the collection's
   minter role is transferred (cw-ownable two-step) to the LUNC Dev
   Studio minting-service wallet; buyers pay the CREATOR directly
   (bank send, memo "LDMINT <contract>"); the service settler watches
   the chain and mints on verified payment. Supply cap and per-wallet
   limits are enforced by the service (the launchpad record's cap was
   always page-level on code 10217) and every mint is a real on-chain
   mint by the collection's minter of record. Config lives at
   ldsale:<contract>; the settled ledger at ldsale:log:<contract>
   (array of {paymentTx, tokenId, mintTx, buyer, amount, ts}, capped);
   unmintable payments are never dropped silently — they land in
   ldsale:attention:<contract> for a human to sort out.
   Opening a sale costs a 100,000 LUNC platform fee, proven in the
   SAME tx as the "LDSALE <contract>" creator proof (the fee MsgSend
   rides next to the tiny proof self-send, so a failed open never
   pays). Closing is proven by an "LDSALE-CLOSE <contract>" self-send.
   Settler writes are gated by the builder-secret hash, self-
   registering on first use exactly like packRunnerOk. */
const LDSALE_FEE_MIN_ULUNA = 100000000000n; /* 100,000 LUNC */
const LDSALE_LOG_CAP = 5000;
const LDSALE_ATTN_CAP = 1000;
const LDSALE_INDEX_CAP = 200;

async function ldsaleRunnerOk(bhash) {
  if (!/^[a-f0-9]{64}$/.test(String(bhash || ''))) return false;
  const out = await packPipeline([['GET', 'ldsale:runnerhash']]);
  const stored = out && out[0] && out[0].result;
  if (!stored) {
    await packPipeline([['SET', 'ldsale:runnerhash', String(bhash)]]);
    return true;
  }
  return stored === String(bhash);
}
async function ldsaleGetCfg(contract) {
  const out = await packPipeline([['GET', 'ldsale:' + contract]]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}
async function ldsaleSaveCfg(cfg) {
  await packPipeline([['SET', 'ldsale:' + cfg.contract, JSON.stringify(cfg)]]);
  return cfg;
}
async function ldsaleGetLog(contract) {
  const out = await packPipeline([['GET', 'ldsale:log:' + contract]]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return [];
  try { const a = JSON.parse(raw); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
function ldsalePublicState(cfg, log, wallet) {
  const st = {
    contract: cfg.contract, creator: cfg.creator, status: cfg.status,
    price_uluna: cfg.price_uluna, cap: cfg.cap, per_wallet: cfg.per_wallet,
    start: cfg.start || 0, end: cfg.end || 0,
    minted: Number(cfg.minted || 0),
    minterState: cfg.minterState || 'creator',
  };
  if (wallet) {
    let n = 0;
    for (const e of (log || [])) if (e && e.buyer === wallet) n++;
    st.walletMinted = n;
  }
  return st;
}
function ldsaleParseConfig(body, creator, existing) {
  const price = Number(body.price_uluna);
  if (!isFinite(price) || Math.floor(price) !== price || price < 1 || price > 1e15) return { error: 'bad price_uluna' };
  let cap = null;
  if (body.cap != null && body.cap !== '') {
    cap = Math.floor(Number(body.cap));
    if (!isFinite(cap) || cap < 1 || cap > 100000000) return { error: 'bad cap' };
  }
  let perWallet = null;
  if (body.per_wallet != null && body.per_wallet !== '') {
    perWallet = Math.floor(Number(body.per_wallet));
    if (!isFinite(perWallet) || perWallet < 1 || perWallet > 100000) return { error: 'bad per_wallet' };
  }
  let start = 0, end = 0;
  if (body.start != null && body.start !== '') { start = Math.floor(Number(body.start)); if (!isFinite(start) || start < 0) return { error: 'bad start' }; }
  if (body.end != null && body.end !== '') { end = Math.floor(Number(body.end)); if (!isFinite(end) || end < 0) return { error: 'bad end' }; }
  if (start && end && end <= start) return { error: 'end must be after start' };
  return {
    cfg: {
      contract: String(body.contract || ''), creator,
      price_uluna: String(price), cap, per_wallet: perWallet,
      start, end, status: 'open',
      minterState: (existing && existing.minterState) || 'creator',
      minted: (existing && Number(existing.minted || 0)) || 0,
      opened: Date.now(),
    },
  };
}

export async function ldnftHandler(req, res) {
  if (!((process.env.KICKBACK_UPSTASH_URL && process.env.KICKBACK_UPSTASH_TOKEN) ||
        (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN))) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
  try {
    if (req.method === 'GET' && req.query && req.query.img !== undefined) return await ldnftServeImage(req, res);
    if (req.method === 'GET' && req.query && req.query.meta !== undefined) return await ldnftServeMeta(req, res);
  } catch (e) {
    console.error('ldnft serve failed', e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  res.setHeader('Cache-Control', 'no-store');
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad body' });
  const action = String(body.action || '');
  try {
    if (action === 'ldnftImage') {
      const img = String(body.img || '');
      if (img.length > LDNFT_IMG_MAX || !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img)) {
        return res.status(400).json({ ok: false, error: 'bad image (jpeg/png/webp data URL, max ~2.5MB)' });
      }
      const dayKey = 'ldnft:imgday:' + new Date().toISOString().slice(0, 10);
      const cnt = await packPipeline([['INCR', dayKey], ['EXPIRE', dayKey, '200000']]);
      const n = Number(cnt && cnt[0] && cnt[0].result) || 0;
      if (n > LDNFT_IMG_DAY_CAP) return res.status(429).json({ ok: false, error: 'daily image limit reached — try tomorrow' });
      const id = 'LDN' + Date.now().toString(36).toUpperCase() + crypto.randomBytes(4).toString('hex').toUpperCase();
      await packPipeline([['SET', 'ldnft:img:' + id, img]]);
      return res.status(200).json({ ok: true, id, url: LDNFT_SITE + '/api/luna-games?ldnft=1&img=' + id });
    }
    if (action === 'ldnftRegister') {
      const txhash = String(body.txhash || '').toUpperCase();
      if (!LDNFT_TX_RE.test(txhash)) return res.status(400).json({ ok: false, error: 'bad tx hash' });
      /* Verify the instantiate on-chain — never trust the client. */
      const tj = await ldnftLcd('/cosmos/tx/v1beta1/txs/' + txhash);
      const tr = tj && tj.tx_response;
      if (!tr) return res.status(404).json({ ok: false, error: 'tx not found yet' });
      if (Number(tr.code || 0) !== 0) return res.status(400).json({ ok: false, error: 'tx failed on-chain' });
      const msgs = (tj.tx && tj.tx.body && tj.tx.body.messages) || [];
      const im = msgs.find((mm) => mm && String(mm['@type'] || '').endsWith('MsgInstantiateContract') && String(mm.code_id) === LDNFT_CODE_ID);
      if (!im) return res.status(400).json({ ok: false, error: 'not a factory instantiate tx' });
      const creator = String(im.sender || '');
      if (!LDNFT_ADDR_RE.test(creator)) return res.status(400).json({ ok: false, error: 'bad creator' });
      let contract = '';
      for (const log of (tr.logs || [])) {
        for (const ev of (log.events || [])) {
          if (ev.type !== 'instantiate') continue;
          for (const at of (ev.attributes || [])) {
            if (at.key === '_contract_address') contract = String(at.value || '');
          }
        }
      }
      if (!LDNFT_CONTRACT_RE.test(contract)) return res.status(400).json({ ok: false, error: 'contract address not found in tx' });
      const ci = await ldnftSmart(contract, { contract_info: {} });
      if (!ci || !ci.name) return res.status(400).json({ ok: false, error: 'contract info unreadable' });
      /* code 10217 stores the collection info (description, image,
         royalty) as contract_info.extension — this build has no
         collection_info_and_royalties query (verified live). */
      const cext = (ci && ci.extension) || {};
      const description = String(cext.description || '').slice(0, 600);
      const image = String(cext.image || '').slice(0, 500);
      let royaltyPct = null;
      const share = cext.royalty_info && cext.royalty_info.share;
      if (share != null && isFinite(Number(share))) royaltyPct = Math.round(Number(share) * 10000) / 100;
      const existing = await ldnftGetCol(contract);
      if (existing) {
        /* refresh the chain-read fields (self-healing), keep the
           page-level cap/price and the original timestamp */
        const merged = Object.assign({}, existing, {
          name: String(ci.name).slice(0, 80), symbol: String(ci.symbol || '').slice(0, 20),
          description, image, royaltyPct,
        });
        const socN = factorySocialsMerge(existing.socials, body);
        if (socN) merged.socials = socN; else delete merged.socials;
        await packPipeline([['SET', 'ldnft:col:' + contract, JSON.stringify(merged)]]);
        return res.status(200).json({ ok: true, already: true, collection: merged });
      }
      /* NEW registrations only: the same tx must carry the creation fee. */
      if (factoryFeePaidUluna(msgs, creator) < FACTORY_FEE_MIN_ULUNA) {
        return res.status(400).json({ ok: false, error: 'creation fee not found in tx' });
      }
      let cap = null;
      if (body.cap != null && body.cap !== '') {
        const c = Math.floor(Number(body.cap));
        if (isFinite(c) && c >= 1 && c <= 100000000) cap = c;
      }
      let priceLunc = null;
      if (body.priceLunc != null && body.priceLunc !== '') {
        const p = Number(body.priceLunc);
        if (isFinite(p) && p >= 0 && p <= 1e12) priceLunc = p;
      }
      const rec = {
        contract, creator,
        name: String(ci.name).slice(0, 80), symbol: String(ci.symbol || '').slice(0, 20),
        description, image, royaltyPct, cap, priceLunc, ts: Date.now(),
      };
      const socNew = factorySocialsMerge(null, body);
      if (socNew) rec.socials = socNew;
      await packPipeline([
        ['SET', 'ldnft:col:' + contract, JSON.stringify(rec)],
        ['LPUSH', 'ldnft:index', contract],
        ['LTRIM', 'ldnft:index', '0', String(LDNFT_INDEX_CAP - 1)],
      ]);
      return res.status(200).json({ ok: true, collection: rec });
    }
    if (action === 'ldnftTokenMeta') {
      /* Record a token's metadata from its REAL mint tx: the client
         sends only the tx hash; the name/description/image are read
         out of the on-chain mint message itself, and the sender must
         be the collection's minter. Nothing is taken on the client's
         word. */
      const txhash = String(body.txhash || '').toUpperCase();
      if (!/^[0-9A-F]{64}$/.test(txhash)) return res.status(400).json({ ok: false, error: 'bad txhash' });
      const tx = await ldnftLcd('/cosmos/tx/v1beta1/txs/' + txhash);
      const tr = tx && tx.tx_response;
      if (!tr || Number(tr.code || 0) !== 0) return res.status(400).json({ ok: false, error: 'tx not successful' });
      const msgs = (tx.tx && tx.tx.body && tx.tx.body.messages) || [];
      let contract = '', mintMsg = null, sender = '';
      for (const m of msgs) {
        if (m && m['@type'] === '/cosmwasm.wasm.v1.MsgExecuteContract' && m.msg && m.msg.mint && m.msg.mint.token_id != null) {
          contract = String(m.contract || '');
          sender = String(m.sender || '');
          mintMsg = m.msg.mint;
          break;
        }
      }
      if (!mintMsg || !LDNFT_CONTRACT_RE.test(contract)) return res.status(400).json({ ok: false, error: 'no mint in tx' });
      const minterInfo = await ldnftSmart(contract, { minter: {} });
      if (!minterInfo || minterInfo.minter !== sender) return res.status(400).json({ ok: false, error: 'sender is not the minter' });
      const ext = mintMsg.extension || {};
      const attrs = Array.isArray(ext.attributes) ? ext.attributes.slice(0, 20).map((a) => ({
        trait_type: String((a && a.trait_type) || '').slice(0, 40),
        value: String((a && a.value) || '').slice(0, 80),
      })) : [];
      const rec = {
        name: String(ext.name || '').slice(0, 120),
        description: String(ext.description || '').slice(0, 1000),
        image: String(ext.image || '').slice(0, 500),
        attributes: attrs,
      };
      const tokenId = String(mintMsg.token_id).slice(0, 128);
      await packPipeline([['SET', 'ldnft:tok:' + contract + '~' + tokenId, JSON.stringify(rec)]]);
      return res.status(200).json({ ok: true, token: tokenId });
    }
    if (action === 'ldnftAdmin') {
      /* CC-wallet admin: op 'list' just validates the unlock proof;
         'hide'/'show' flip the showcase hidden flag for a contract.
         Every op is proven by its own on-chain memo self-send. */
      const op = String(body.op || '');
      const txhash = String(body.txhash || '').toUpperCase();
      if (!LDNFT_TX_RE.test(txhash)) return res.status(400).json({ ok: false, error: 'bad tx hash' });
      if (op === 'list') {
        const v = await factoryAdminVerify(txhash, 'LDADMIN list');
        if (!v.ok) return res.status(403).json({ ok: false, error: v.error });
        return res.status(200).json({ ok: true, op });
      }
      if (op !== 'hide' && op !== 'show') return res.status(400).json({ ok: false, error: 'bad op' });
      const contract = String(body.contract || '');
      if (!LDNFT_CONTRACT_RE.test(contract)) return res.status(400).json({ ok: false, error: 'bad contract' });
      const v = await factoryAdminVerify(txhash, 'LDADMIN ' + op + ' ' + contract);
      if (!v.ok) return res.status(403).json({ ok: false, error: v.error });
      if (op === 'hide') await packPipeline([['SET', 'ldnft:hidden:' + contract, String(Date.now())]]);
      else await packPipeline([['DEL', 'ldnft:hidden:' + contract]]);
      return res.status(200).json({ ok: true, op, contract, hidden: op === 'hide' });
    }
    if (action === 'ldnftGet') {
      /* Single showcase record for deep links (?c=<contract>). Hidden
         collections read as not found, same as the public list. */
      const contract = String(body.contract || '');
      if (!LDNFT_CONTRACT_RE.test(contract)) return res.status(400).json({ ok: false, error: 'bad contract' });
      const rec = await ldnftGetCol(contract);
      if (!rec) return res.status(404).json({ ok: false, error: 'not found' });
      const hidden = await factoryHiddenSet('ldnft', [contract]);
      if (hidden.has(contract)) return res.status(404).json({ ok: false, error: 'not found' });
      return res.status(200).json({ ok: true, collection: rec });
    }
    if (action === 'ldnftProfile') {
      /* Creator profile edit, proven by an "LDPROF <contract>"
         self-send from the collection's recorded creator. Updates
         the showcase record only (socials + description). */
      const contract = String(body.contract || '');
      if (!LDNFT_CONTRACT_RE.test(contract)) return res.status(400).json({ ok: false, error: 'bad contract' });
      const txhash = String(body.txhash || '').toUpperCase();
      if (!LDNFT_TX_RE.test(txhash)) return res.status(400).json({ ok: false, error: 'bad tx hash' });
      const rec = await ldnftGetCol(contract);
      if (!rec) return res.status(404).json({ ok: false, error: 'not registered' });
      const v = await factoryProofVerify(txhash, 'LDPROF ' + contract, rec.creator);
      if (!v.ok) return res.status(403).json({ ok: false, error: v.error });
      factoryProfileApply(rec, body);
      await packPipeline([['SET', 'ldnft:col:' + contract, JSON.stringify(rec)]]);
      return res.status(200).json({ ok: true, collection: rec });
    }
    if (action === 'ldnftList' || action === 'ldnftMine') {
      let creator = null;
      if (action === 'ldnftMine') {
        creator = String(body.creator || '');
        if (!LDNFT_ADDR_RE.test(creator)) return res.status(400).json({ ok: false, error: 'bad creator' });
      }
      /* Admin list calls carry a recent "LDADMIN list" proof tx and
         see hidden items too (flagged); public calls never do. */
      let includeHidden = false;
      if (action === 'ldnftList' && body.adminTx) {
        const atx = String(body.adminTx || '').toUpperCase();
        if (!LDNFT_TX_RE.test(atx)) return res.status(400).json({ ok: false, error: 'bad adminTx' });
        const v = await factoryAdminVerify(atx, 'LDADMIN list');
        if (!v.ok) return res.status(403).json({ ok: false, error: 'admin proof invalid: ' + v.error });
        includeHidden = true;
      }
      const n = action === 'ldnftMine' ? LDNFT_INDEX_CAP : LDNFT_LIST_N;
      const out = await packPipeline([['LRANGE', 'ldnft:index', '0', String(n - 1)]]);
      const ids = (out && out[0] && out[0].result) || [];
      const hidden = action === 'ldnftList' ? await factoryHiddenSet('ldnft', ids) : new Set();
      const collections = [];
      for (const id of ids) {
        const r = await ldnftGetCol(id);
        if (!r) continue;
        if (creator && r.creator !== creator) continue;
        const isHidden = hidden.has(id);
        if (action === 'ldnftList' && isHidden && !includeHidden) continue;
        collections.push(includeHidden && isHidden ? Object.assign({}, r, { hidden: true }) : r);
        if (action === 'ldnftList' && collections.length >= LDNFT_LIST_N) break;
      }
      return res.status(200).json({ ok: true, collections });
    }
    if (action === 'ldsaleOpen') {
      /* Open a public sale. Creator-proven by an "LDSALE <contract>"
         self-send; the SAME tx must also carry the 100,000 LUNC
         platform fee to the fee wallet (checked with the shared
         factoryFeePaidUluna over the tx's messages). */
      const contract = String(body.contract || '');
      if (!LDNFT_CONTRACT_RE.test(contract)) return res.status(400).json({ ok: false, error: 'bad contract' });
      const txhash = String(body.txhash || '').toUpperCase();
      if (!LDNFT_TX_RE.test(txhash)) return res.status(400).json({ ok: false, error: 'bad tx hash' });
      const rec = await ldnftGetCol(contract);
      if (!rec) return res.status(404).json({ ok: false, error: 'not registered' });
      const existing = await ldsaleGetCfg(contract);
      if (existing && existing.status === 'open') return res.status(400).json({ ok: false, error: 'sale already open' });
      const v = await factoryProofVerify(txhash, 'LDSALE ' + contract, rec.creator);
      if (!v.ok) return res.status(403).json({ ok: false, error: v.error });
      const tj = await ldnftLcd('/cosmos/tx/v1beta1/txs/' + txhash);
      const msgs = (tj && tj.tx && tj.tx.body && tj.tx.body.messages) || [];
      if (factoryFeePaidUluna(msgs, rec.creator) < LDSALE_FEE_MIN_ULUNA) {
        return res.status(400).json({ ok: false, error: 'sale fee not found in tx' });
      }
      const parsed = ldsaleParseConfig(body, rec.creator, existing);
      if (parsed.error) return res.status(400).json({ ok: false, error: parsed.error });
      const cfg = parsed.cfg;
      cfg.openTx = txhash;
      await ldsaleSaveCfg(cfg);
      if (!existing) await packPipeline([['LPUSH', 'ldsale:index', contract], ['LTRIM', 'ldsale:index', '0', String(LDSALE_INDEX_CAP - 1)]]);
      const log = await ldsaleGetLog(contract);
      return res.status(200).json({ ok: true, sale: ldsalePublicState(cfg, log, null) });
    }
    if (action === 'ldsaleState') {
      const contract = String(body.contract || '');
      if (!LDNFT_CONTRACT_RE.test(contract)) return res.status(400).json({ ok: false, error: 'bad contract' });
      const cfg = await ldsaleGetCfg(contract);
      if (!cfg) return res.status(404).json({ ok: false, error: 'no sale' });
      const wallet = LDNFT_ADDR_RE.test(String(body.wallet || '')) ? String(body.wallet) : null;
      const log = wallet ? await ldsaleGetLog(contract) : [];
      return res.status(200).json({ ok: true, sale: ldsalePublicState(cfg, log, wallet) });
    }
    if (action === 'ldsaleClose') {
      const contract = String(body.contract || '');
      if (!LDNFT_CONTRACT_RE.test(contract)) return res.status(400).json({ ok: false, error: 'bad contract' });
      const txhash = String(body.txhash || '').toUpperCase();
      if (!LDNFT_TX_RE.test(txhash)) return res.status(400).json({ ok: false, error: 'bad tx hash' });
      const rec = await ldnftGetCol(contract);
      if (!rec) return res.status(404).json({ ok: false, error: 'not registered' });
      const cfg = await ldsaleGetCfg(contract);
      if (!cfg) return res.status(404).json({ ok: false, error: 'no sale' });
      const v = await factoryProofVerify(txhash, 'LDSALE-CLOSE ' + contract, rec.creator);
      if (!v.ok) return res.status(403).json({ ok: false, error: v.error });
      cfg.status = 'closed';
      cfg.closed = Date.now();
      await ldsaleSaveCfg(cfg);
      return res.status(200).json({ ok: true, sale: ldsalePublicState(cfg, [], null) });
    }
    if (action === 'ldsaleList' || action === 'ldsaleMark' || action === 'ldsaleAttention' || action === 'ldsaleCfg') {
      /* Settler-only actions, gated by the builder-secret hash. */
      if (!(await ldsaleRunnerOk(body.bhash))) return res.status(403).json({ ok: false, error: 'runner not authorized' });
      if (action === 'ldsaleList') {
        const out = await packPipeline([['LRANGE', 'ldsale:index', '0', String(LDSALE_INDEX_CAP - 1)]]);
        const ids = (out && out[0] && out[0].result) || [];
        const sales = [];
        const seen = new Set();
        for (const id of ids) {
          if (seen.has(id)) continue;
          seen.add(id);
          const cfg = await ldsaleGetCfg(id);
          if (cfg) {
            /* The settler is stateless: it rebuilds its whole view
               (settled payments, per-buyer counts, flagged payments)
               from these two lists on every run. */
            cfg.log = await ldsaleGetLog(id);
            const ao = await packPipeline([['GET', 'ldsale:attention:' + id]]);
            try { const a = JSON.parse((ao && ao[0] && ao[0].result) || '[]'); cfg.attention = Array.isArray(a) ? a : []; } catch (e) { cfg.attention = []; }
            sales.push(cfg);
          }
        }
        return res.status(200).json({ ok: true, sales });
      }
      const contract = String(body.contract || '');
      if (!LDNFT_CONTRACT_RE.test(contract)) return res.status(400).json({ ok: false, error: 'bad contract' });
      const cfg = await ldsaleGetCfg(contract);
      if (!cfg) return res.status(404).json({ ok: false, error: 'no sale' });
      if (action === 'ldsaleCfg') {
        const patch = (body.patch && typeof body.patch === 'object') ? body.patch : {};
        if (patch.status === 'open' || patch.status === 'closed') cfg.status = patch.status;
        if (typeof patch.minterState === 'string' && ['creator', 'pending', 'service', 'returning', 'returned'].includes(patch.minterState)) cfg.minterState = patch.minterState;
        await ldsaleSaveCfg(cfg);
        return res.status(200).json({ ok: true, sale: ldsalePublicState(cfg, [], null) });
      }
      if (action === 'ldsaleMark') {
        const paymentTx = String(body.paymentTx || '').toUpperCase();
        const tokenId = String(body.tokenId || '').slice(0, 128);
        const mintTx = String(body.mintTx || '').toUpperCase();
        const buyer = String(body.buyer || '');
        if (!LDNFT_TX_RE.test(paymentTx) || !LDNFT_TX_RE.test(mintTx) || !tokenId || !LDNFT_ADDR_RE.test(buyer)) {
          return res.status(400).json({ ok: false, error: 'bad mark fields' });
        }
        const log = await ldsaleGetLog(contract);
        if (log.some((e) => e && e.paymentTx === paymentTx && e.tokenId === tokenId)) {
          return res.status(200).json({ ok: true, already: true, minted: Number(cfg.minted || 0) });
        }
        log.push({ paymentTx, tokenId, mintTx, buyer, amount: String(body.amount_uluna || ''), ts: Date.now() });
        while (log.length > LDSALE_LOG_CAP) log.shift();
        cfg.minted = Number(cfg.minted || 0) + 1;
        await packPipeline([
          ['SET', 'ldsale:log:' + contract, JSON.stringify(log)],
          ['SET', 'ldsale:' + contract, JSON.stringify(cfg)],
        ]);
        return res.status(200).json({ ok: true, minted: cfg.minted });
      }
      /* ldsaleAttention */
      const paymentTx = String(body.paymentTx || '').toUpperCase();
      if (!LDNFT_TX_RE.test(paymentTx)) return res.status(400).json({ ok: false, error: 'bad paymentTx' });
      const out = await packPipeline([['GET', 'ldsale:attention:' + contract]]);
      let attn = [];
      try { attn = JSON.parse((out && out[0] && out[0].result) || '[]'); if (!Array.isArray(attn)) attn = []; } catch (e) { attn = []; }
      if (attn.some((e) => e && e.paymentTx === paymentTx)) return res.status(200).json({ ok: true, already: true });
      attn.push({
        paymentTx, buyer: String(body.buyer || ''), amount: String(body.amount_uluna || ''),
        reason: String(body.reason || '').slice(0, 200), ts: Date.now(),
      });
      while (attn.length > LDSALE_ATTN_CAP) attn.shift();
      await packPipeline([['SET', 'ldsale:attention:' + contract, JSON.stringify(attn)]]);
      return res.status(200).json({ ok: true, attention: attn.length });
    }
    if (action === 'ldAdminRunnerHide') {
      /* Runner-gated showcase hide/show — the VM-side counterpart of
         ldtokAdmin/ldnftAdmin, for cleaning up our own factory test
         items (LDTT / LDTEST / GENPROOF, Nov 25, 2026): this machine
         holds no kur3 key by design, so the builder-secret runner
         gate (ldsaleRunnerOk — the same hash the sale settler uses)
         flips the exact hidden flags the CC-wallet admin path sets.
         ONLY hide/show of showcase entries — nothing else. */
      if (!(await ldsaleRunnerOk(body.bhash))) return res.status(403).json({ ok: false, error: 'runner not authorized' });
      const target = String(body.target || '');
      const op = String(body.op || '');
      const contract = String(body.contract || '');
      if (target !== 'ldtok' && target !== 'ldnft') return res.status(400).json({ ok: false, error: 'bad target' });
      if (op !== 'hide' && op !== 'show') return res.status(400).json({ ok: false, error: 'bad op' });
      const re = target === 'ldtok' ? LDTOK_CONTRACT_RE : LDNFT_CONTRACT_RE;
      if (!re.test(contract)) return res.status(400).json({ ok: false, error: 'bad contract' });
      if (op === 'hide') await packPipeline([['SET', target + ':hidden:' + contract, String(Date.now())]]);
      else await packPipeline([['DEL', target + ':hidden:' + contract]]);
      return res.status(200).json({ ok: true, op, target, contract, hidden: op === 'hide' });
    }
    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('ldnft action failed', action, e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* lunc-dev-nfts:end */

/* ===== lunc-dev-tokens:start =====
   LUNC Dev Tokens — the CW20 counterpart of LUNC Dev NFTs. A creator
   connects their own wallet and creates a REAL CW20 token on Terra
   Classic (columbus-5) from the canonical cw20-base code 11086
   (cw-plus v1.1.1 — its data hash 34939b32...dade equals the official
   release checksum; scanned across all 11,763 codes Nov 24, 2026;
   instantiate permission Everybody). Factory tokens are created with
   NO mint config, so supply is fixed at creation (minter query reads
   back null — proven live with the LDTT test token). This router
   NEVER signs or custodies: it stores uploaded logo images
   (ldtok:img:<id>), and keeps the showcase index (ldtok:index /
   ldtok:tok:<contract>) — a token is listed ONLY after ldtokRegister
   verifies its instantiate tx on-chain (code 11086) and reads
   token_info / marketing_info / minter back from the contract.
   Reached via /api/luna-games?ldtok=1 (folded into this router for
   the same 12-function-cap reason as every block above). */
const LDTOK_CODE_ID = '11086';
const LDTOK_INDEX_CAP = 200;
const LDTOK_LIST_N = 60;
const LDTOK_IMG_MAX = 2500000;
const LDTOK_IMG_DAY_CAP = 300;
const LDTOK_ADDR_RE = /^terra1[0-9a-z]{38}$/;
const LDTOK_CONTRACT_RE = /^terra1[0-9a-z]{38}([0-9a-z]{20})?$/;
const LDTOK_TX_RE = /^[A-Fa-f0-9]{64}$/;
const LDTOK_IMG_ID_RE = /^LDT[A-Za-z0-9]{6,24}$/;
const LDTOK_LCDS = ['https://api.terra-classic.hexxagon.io', 'https://terra-classic-lcd.publicnode.com'];
const LDTOK_SITE = 'https://frg-fight-club.vercel.app';

async function ldtokLcd(path) {
  let lastErr = null;
  for (const b of LDTOK_LCDS) {
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 9000);
      const r = await fetch(b + path, { headers: { 'user-agent': 'ldtok/1.0' }, signal: ctl.signal });
      clearTimeout(t);
      if (r.ok) return await r.json();
      lastErr = new Error('lcd http ' + r.status);
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('lcd unavailable');
}

async function ldtokSmart(contract, msgObj) {
  const b64 = Buffer.from(JSON.stringify(msgObj)).toString('base64');
  const j = await ldtokLcd('/cosmwasm/wasm/v1/contract/' + contract + '/smart/' + encodeURIComponent(b64));
  return j && j.data !== undefined ? j.data : null;
}

async function ldtokGetTok(contract) {
  const out = await packPipeline([['GET', 'ldtok:tok:' + contract]]);
  const raw = out && out[0] && out[0].result;
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

async function ldtokServeImage(req, res) {
  const id = String((req.query && req.query.img) || '');
  if (!LDTOK_IMG_ID_RE.test(id)) return res.status(400).json({ ok: false, error: 'bad image id' });
  const out = await packPipeline([['GET', 'ldtok:img:' + id]]);
  const raw = out && out[0] && out[0].result;
  if (!raw || typeof raw !== 'string') return res.status(404).json({ ok: false, error: 'not found' });
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(raw);
  if (!m) return res.status(404).json({ ok: false, error: 'not found' });
  const buf = Buffer.from(m[2], 'base64');
  res.setHeader('Content-Type', m[1]);
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.setHeader('Access-Control-Allow-Origin', '*');
  return res.status(200).send(buf);
}

export async function ldtokHandler(req, res) {
  if (!((process.env.KICKBACK_UPSTASH_URL && process.env.KICKBACK_UPSTASH_TOKEN) ||
        (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN))) {
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
  try {
    if (req.method === 'GET' && req.query && req.query.img !== undefined) return await ldtokServeImage(req, res);
  } catch (e) {
    console.error('ldtok serve failed', e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  res.setHeader('Cache-Control', 'no-store');
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad body' });
  const action = String(body.action || '');
  try {
    if (action === 'ldtokImage') {
      const img = String(body.img || '');
      if (img.length > LDTOK_IMG_MAX || !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img)) {
        return res.status(400).json({ ok: false, error: 'bad image (jpeg/png/webp data URL, max ~2.5MB)' });
      }
      const dayKey = 'ldtok:imgday:' + new Date().toISOString().slice(0, 10);
      const cnt = await packPipeline([['INCR', dayKey], ['EXPIRE', dayKey, '200000']]);
      const n = Number(cnt && cnt[0] && cnt[0].result) || 0;
      if (n > LDTOK_IMG_DAY_CAP) return res.status(429).json({ ok: false, error: 'daily image limit reached — try tomorrow' });
      const id = 'LDT' + Date.now().toString(36).toUpperCase() + crypto.randomBytes(4).toString('hex').toUpperCase();
      await packPipeline([['SET', 'ldtok:img:' + id, img]]);
      return res.status(200).json({ ok: true, id, url: LDTOK_SITE + '/api/luna-games?ldtok=1&img=' + id });
    }
    if (action === 'ldtokRegister') {
      const txhash = String(body.txhash || '').toUpperCase();
      if (!LDTOK_TX_RE.test(txhash)) return res.status(400).json({ ok: false, error: 'bad tx hash' });
      const tj = await ldtokLcd('/cosmos/tx/v1beta1/txs/' + txhash);
      const tr = tj && tj.tx_response;
      if (!tr) return res.status(404).json({ ok: false, error: 'tx not found yet' });
      if (Number(tr.code || 0) !== 0) return res.status(400).json({ ok: false, error: 'tx failed on-chain' });
      const msgs = (tj.tx && tj.tx.body && tj.tx.body.messages) || [];
      const im = msgs.find((mm) => mm && String(mm['@type'] || '').endsWith('MsgInstantiateContract') && String(mm.code_id) === LDTOK_CODE_ID);
      if (!im) return res.status(400).json({ ok: false, error: 'not a factory instantiate tx' });
      const creator = String(im.sender || '');
      if (!LDTOK_ADDR_RE.test(creator)) return res.status(400).json({ ok: false, error: 'bad creator' });
      let contract = '';
      for (const log of (tr.logs || [])) {
        for (const ev of (log.events || [])) {
          if (ev.type !== 'instantiate') continue;
          for (const at of (ev.attributes || [])) {
            if (at.key === '_contract_address') contract = String(at.value || '');
          }
        }
      }
      if (!LDTOK_CONTRACT_RE.test(contract)) return res.status(400).json({ ok: false, error: 'contract address not found in tx' });
      const ti = await ldtokSmart(contract, { token_info: {} });
      if (!ti || !ti.name) return res.status(400).json({ ok: false, error: 'token info unreadable' });
      let description = '', logo = '';
      try {
        const mi = await ldtokSmart(contract, { marketing_info: {} });
        if (mi) {
          description = String(mi.description || '').slice(0, 600);
          if (mi.logo && typeof mi.logo === 'object' && mi.logo.url) logo = String(mi.logo.url).slice(0, 500);
        }
      } catch (e) { /* marketing info is best-effort */ }
      let minter = null;
      try {
        const mr = await ldtokSmart(contract, { minter: {} });
        if (typeof mr === 'string' && mr) minter = mr;
        else if (mr && typeof mr === 'object' && mr.minter) minter = String(mr.minter);
      } catch (e) { /* no minter configured reads as null */ }
      const existing = await ldtokGetTok(contract);
      const rec = {
        contract, creator,
        name: String(ti.name).slice(0, 80), symbol: String(ti.symbol || '').slice(0, 20),
        decimals: Number(ti.decimals) || 0,
        totalSupply: String(ti.total_supply || '0'),
        description, logo, minter,
        ts: existing ? existing.ts : Date.now(),
      };
      const socT = factorySocialsMerge(existing && existing.socials, body);
      if (socT) rec.socials = socT;
      if (existing) {
        await packPipeline([['SET', 'ldtok:tok:' + contract, JSON.stringify(rec)]]);
        return res.status(200).json({ ok: true, already: true, token: rec });
      }
      /* NEW registrations only: the same tx must carry the creation fee. */
      if (factoryFeePaidUluna(msgs, creator) < FACTORY_FEE_MIN_ULUNA) {
        return res.status(400).json({ ok: false, error: 'creation fee not found in tx' });
      }
      await packPipeline([
        ['SET', 'ldtok:tok:' + contract, JSON.stringify(rec)],
        ['LPUSH', 'ldtok:index', contract],
        ['LTRIM', 'ldtok:index', '0', String(LDTOK_INDEX_CAP - 1)],
      ]);
      return res.status(200).json({ ok: true, token: rec });
    }
    if (action === 'ldtokAdmin') {
      /* CC-wallet admin — same memo-proof pattern as ldnftAdmin. */
      const op = String(body.op || '');
      const txhash = String(body.txhash || '').toUpperCase();
      if (!LDTOK_TX_RE.test(txhash)) return res.status(400).json({ ok: false, error: 'bad tx hash' });
      if (op === 'list') {
        const v = await factoryAdminVerify(txhash, 'LDADMIN list');
        if (!v.ok) return res.status(403).json({ ok: false, error: v.error });
        return res.status(200).json({ ok: true, op });
      }
      if (op !== 'hide' && op !== 'show') return res.status(400).json({ ok: false, error: 'bad op' });
      const contract = String(body.contract || '');
      if (!LDTOK_CONTRACT_RE.test(contract)) return res.status(400).json({ ok: false, error: 'bad contract' });
      const v = await factoryAdminVerify(txhash, 'LDADMIN ' + op + ' ' + contract);
      if (!v.ok) return res.status(403).json({ ok: false, error: v.error });
      if (op === 'hide') await packPipeline([['SET', 'ldtok:hidden:' + contract, String(Date.now())]]);
      else await packPipeline([['DEL', 'ldtok:hidden:' + contract]]);
      return res.status(200).json({ ok: true, op, contract, hidden: op === 'hide' });
    }
    if (action === 'ldtokGet') {
      /* Single showcase record for deep links (?t=<contract>). Hidden
         tokens read as not found, same as the public list. */
      const contract = String(body.contract || '');
      if (!LDTOK_CONTRACT_RE.test(contract)) return res.status(400).json({ ok: false, error: 'bad contract' });
      const rec = await ldtokGetTok(contract);
      if (!rec) return res.status(404).json({ ok: false, error: 'not found' });
      const hidden = await factoryHiddenSet('ldtok', [contract]);
      if (hidden.has(contract)) return res.status(404).json({ ok: false, error: 'not found' });
      return res.status(200).json({ ok: true, token: rec });
    }
    if (action === 'ldtokProfile') {
      /* Creator profile edit, proven by an "LDPROF <contract>"
         self-send from the token's recorded creator. Updates the
         showcase record only (socials + description) — the on-chain
         marketing info is edited separately from the token page. */
      const contract = String(body.contract || '');
      if (!LDTOK_CONTRACT_RE.test(contract)) return res.status(400).json({ ok: false, error: 'bad contract' });
      const txhash = String(body.txhash || '').toUpperCase();
      if (!LDTOK_TX_RE.test(txhash)) return res.status(400).json({ ok: false, error: 'bad tx hash' });
      const rec = await ldtokGetTok(contract);
      if (!rec) return res.status(404).json({ ok: false, error: 'not registered' });
      const v = await factoryProofVerify(txhash, 'LDPROF ' + contract, rec.creator);
      if (!v.ok) return res.status(403).json({ ok: false, error: v.error });
      factoryProfileApply(rec, body);
      await packPipeline([['SET', 'ldtok:tok:' + contract, JSON.stringify(rec)]]);
      return res.status(200).json({ ok: true, token: rec });
    }
    if (action === 'ldtokList' || action === 'ldtokMine') {
      let creator = null;
      if (action === 'ldtokMine') {
        creator = String(body.creator || '');
        if (!LDTOK_ADDR_RE.test(creator)) return res.status(400).json({ ok: false, error: 'bad creator' });
      }
      /* Admin list calls carry a recent "LDADMIN list" proof tx and
         see hidden items too (flagged); public calls never do. */
      let includeHidden = false;
      if (action === 'ldtokList' && body.adminTx) {
        const atx = String(body.adminTx || '').toUpperCase();
        if (!LDTOK_TX_RE.test(atx)) return res.status(400).json({ ok: false, error: 'bad adminTx' });
        const v = await factoryAdminVerify(atx, 'LDADMIN list');
        if (!v.ok) return res.status(403).json({ ok: false, error: 'admin proof invalid: ' + v.error });
        includeHidden = true;
      }
      const n = action === 'ldtokMine' ? LDTOK_INDEX_CAP : LDTOK_LIST_N;
      const out = await packPipeline([['LRANGE', 'ldtok:index', '0', String(n - 1)]]);
      const ids = (out && out[0] && out[0].result) || [];
      const hidden = action === 'ldtokList' ? await factoryHiddenSet('ldtok', ids) : new Set();
      const tokens = [];
      for (const id of ids) {
        const r = await ldtokGetTok(id);
        if (!r) continue;
        if (creator && r.creator !== creator) continue;
        const isHidden = hidden.has(id);
        if (action === 'ldtokList' && isHidden && !includeHidden) continue;
        tokens.push(includeHidden && isHidden ? Object.assign({}, r, { hidden: true }) : r);
        if (action === 'ldtokList' && tokens.length >= LDTOK_LIST_N) break;
      }
      return res.status(200).json({ ok: true, tokens });
    }
    return res.status(400).json({ ok: false, error: 'unknown action' });
  } catch (e) {
    console.error('ldtok action failed', action, e && e.message);
    return res.status(500).json({ ok: false, unavailable: true, error: 'service unavailable' });
  }
}
/* lunc-dev-tokens:end */

export default async function handler(req, res) {
  /* Wallet Scope counter: /api/scope-count is rewritten to
     /api/luna-games?scope=1 (see the wallet-scope block above). Runs
     before game dispatch; game requests never carry ?scope. */
  if (req.query && req.query.scope !== undefined) return scopeCountHandler(req, res);
  /* First-party visitor counter for all of Tom's sites:
     /api/visit is rewritten to /api/luna-games?visits=1 (see the
     visitor-counter block above). Runs before game dispatch; game
     requests never carry ?visits. */
  if (req.query && req.query.visits !== undefined) return visitCounterHandler(req, res);
  /* Wallet Scope Solana relay: /api/solana-rpc is rewritten to
     /api/luna-games?solrpc=1 (see the solana-rpc block above). */
  if (req.query && req.query.solrpc !== undefined) return solanaRpcHandler(req, res);
  /* Wallet Scope Ethereum relay: /api/ethereum-rpc is rewritten to
     /api/luna-games?ethrpc=1 (see the ethereum-rpc block above). */
  if (req.query && req.query.ethrpc !== undefined) return ethereumRpcHandler(req, res);
  /* Pinball Token Slot burn records: /api/luna-games?tokenslot=1 (see
     the token-slot block above). Runs before game dispatch; game
     requests never carry ?tokenslot. */
  if (req.query && req.query.tokenslot !== undefined) return tokenSlotHandler(req, res);
  /* Kava Admin Panel access code: the panel calls
     /api/luna-games?kavacode=1 directly (see the kava-code block
     above). Server-side code hash; the stored hash itself is never
     returned — only {set} and {ok} booleans. */
  if (req.query && req.query.kavacode !== undefined) return kavaCodeHandler(req, res);
  /* Tom's Dev private chat queue: the page calls
     /api/luna-games?tda=1 directly (see the toms-dev block above).
     Dedicated code hash in tda:codehash — NOT the panel's kbk key;
     every queue action re-verifies the hash server-side. */
  if (req.query && req.query.tda !== undefined) return tdaHandler(req, res);
  /* Studio Community chat: the Community tab calls
     /api/luna-games?tdc=1 directly (see the studio-community block
     above). Public name-only chat — deliberately NOT behind the
     tda seat-code gate; owner moderation re-verifies the owner
     code hash server-side on every call. */
  if (req.query && req.query.tdc !== undefined) return tdcHandler(req, res);
  if (req.query && req.query.chatx !== undefined) return chatxHandler(req, res);
  /* Hussy Trading Bot control link: the page calls
     /api/luna-games?hussybot=1 directly (see the hussy-bot block
     above). Code hash + bot-secret hash live server-side; the
     endpoint holds no keys and signs nothing. */
  if (req.query && req.query.hussybot !== undefined) return hussyBotHandler(req, res);
  /* Hussy's Ladder Bot game screen: /api/luna-games?hussyladder=1
     (see the hussy-ladder block above). Bot posts status with its
     secret hash; the page reads with Hussy's trading-bot code. */
  if (req.query && req.query.hussyladder !== undefined) return hussyLadderHandler(req, res);
  /* Garuda Dash payout admin: /api/garuda-admin is rewritten to
     /api/luna-games?garudaadmin=1 (see the garuda-admin block above). */
  if (req.query && req.query.garudaadmin !== undefined) return garudaAdminHandler(req, res);
  /* Garuda Dash Timer Payout tick: Vercel Cron calls
     /api/luna-games?garudatick=1 every 15 min (see the garuda-timer
     block above). CRON_SECRET-gated; builds at most one READY payout
     run per period and never sends anything itself. */
  if (req.query && req.query.garudatick !== undefined) return garudaTickHandler(req, res);
  /* Garuda Dash PUBLIC payouts & burns data: the game page calls
     ?garudapublic=1 directly (see the garuda-public block above).
     Display data only — never a winner wallet. */
  if (req.query && req.query.garudapublic !== undefined) return garudaPublicHandler(req, res);
  /* Garuda Dash GAME SETTINGS: the game page calls
     ?garudasettings=1 directly (see the garuda-settings block below).
     Public read of the merged effective settings; writes ride the
     garuda-admin gate, never this route. */
  if (req.query && req.query.garudasettings !== undefined) return garudaSettingsHandler(req, res);
  /* Frog Arena 2 NFT shop orders: the game page calls
     /api/luna-games?fa2=1 directly (see the frog-arena-2 block
     above). Public order registration + status; minting is done by
     the builder-runner mint service after its own on-chain
     verification — this endpoint holds no keys and signs nothing. */
  if (req.query && req.query.fa2 !== undefined) return frogArena2Handler(req, res);
  if (req.query && req.query.frogadmin !== undefined) return frogAdminHandler(req, res);
  if (req.query && req.query.frogsettings !== undefined) return frogSettingsHandler(req, res);
  if (req.query && req.query.frogctl !== undefined) return frogCtlHandler(req, res);
  /* NEW FROG Fighters token metadata: ?ffmeta=1&id=<n> (Stage D). */
  if (req.query && req.query.ffmeta !== undefined) return ffmetaHandler(req, res);
  /* Frog Fight extras: ?ffx=1 — P2P fighter market (Stage E),
     Refer & Earn (Stage F), ADs x vidas / Monetag postback (Stage G). */
  if (req.query && req.query.ffx !== undefined) return ffxHandler(req, res);
  /* Garuda Dash LEVEL EDITOR data: ?garudaedit=1 (see the garuda-edit
     block above). Published reads are public; writes are admin-gated. */
  if (req.query && req.query.garudaedit !== undefined) return garudaEditHandler(req, res);
  /* Forex Signal Bot candle relay: the bot page calls
     ?fxpair=<PAIR> directly (see the fx-signal block above). Runs
     before game dispatch; game requests never carry ?fxpair. */
  if (req.query && req.query.fxpair !== undefined) return fxPairHandler(req, res);
  /* DEV STUDIO SIGNALS chain-token candle relay: the signals page
     calls ?hsig=<TOKEN> directly (see the hussy-signals block above).
     Runs before game dispatch; game requests never carry ?hsig. */
  if (req.query && req.query.hsig !== undefined) return hsPairHandler(req, res);
  if (req.query && req.query.jsa !== undefined) return jsaHandler(req, res);
  /* Dairy Checker AI-eyes label reader: the page calls
     /api/luna-games?dairy=1 directly (see the dairy-photo block
     above). Photo jobs in Upstash; the VM runner reads them with
     the Groq vision model and posts the result back. */
  if (req.query && req.query.dairy !== undefined) return dairyHandler(req, res);
  /* Frog Fight LUNC packs: the game page calls /api/luna-games?pack=1
     directly (see the lunc-pack block above). Orders in the KICKBACK
     Upstash store; the VM pack runner verifies BSC payments and sends
     the LUNC. */
  if (req.query && req.query.pack !== undefined) return packHandler(req, res);
  /* Frog Fight LUNC rewards: the game page calls
     /api/luna-games?ffrewards=1 directly (see the frog-rewards
     block above). Balances + withdrawal requests in the KICKBACK
     Upstash store; the VM rewards runner pays requests on
     Mondays from the dedicated rewards wallet. */
  if (req.query && req.query.ffrewards !== undefined) return ffrHandler(req, res);
  /* Studio "describe it" PRIVATE test loop: the preview page calls
     /api/luna-games?sd=1 directly (see the studio-describe block
     above). Test inbox for Tom + Muse only; the page stays
     unlinked from every site and keeps its PREVIEW tag. */
  if (req.query && req.query.sd !== undefined) return sdHandler(req, res);
  /* Goliath's private request page: the page calls
     /api/luna-games?gg=1 directly (see the goliath-page block
     above). Spanish-first request inbox for Goliath only; the page
     stays unlinked from every site. */
  if (req.query && req.query.gg !== undefined) return ggHandler(req, res);
  /* Ayub's private request page: the page calls
     /api/luna-games?ay=1 directly (see the ayub-page block
     above). English-first request inbox for Ayub only; the page
     stays unlinked from every site. */
  if (req.query && req.query.ay !== undefined) return ayHandler(req, res);
  if (req.query && req.query.hy !== undefined) return hyHandler(req, res);
  if (req.query && req.query.ga !== undefined) return gaHandler(req, res);
  /* Project Poster: the page calls /api/luna-games?pp=1 directly
     (see the poster-page block above). Public request inbox for
     anyone's project promos, with the server-side daily cap,
     ambassador gate and global daily ceiling. */
  if (req.query && req.query.pp !== undefined) return ppHandler(req, res);
  /* Auto Generate: the page calls /api/luna-games?ag=1 directly
     (see the auto-generate block above). Code gate + ambassador
     code management only — generation itself is client-side. */
  if (req.query && req.query.ag !== undefined) return agHandler(req, res);
  /* DO Generate: the page calls /api/luna-games?dg=1 directly
     (see the do-generate block above). Same ambassador code gate
     pattern as Auto Generate, for the DO community. */
  if (req.query && req.query.dg !== undefined) return dgHandler(req, res);
  /* Safe Foods own product library: the page calls
     /api/luna-games?sf=1 directly (see the safe-foods block above).
     Public product cache — label facts only, no secrets. */
  if (req.query && req.query.sf !== undefined) return sfHandler(req, res);
  /* Scan This Item Stripe webhook (H2): Stripe posts subscription
     events to /api/luna-games?sfwh=1; the handler verifies the
     signature itself and applies renewal state (see the safe-foods
     block). Reconciliation in sfMe / the scan gate covers renewals
     until the dashboard endpoint + secret are configured. */
  if (req.query && req.query.sfwh !== undefined) return sfWebhookHandler(req, res);
  /* Scan This Item unattended Stripe reconciliation (H2 round
     2): a scheduler hits /api/luna-games?sfcron=1 with the
     SF_CRON_SECRET header and every indexed payer is reconciled
     against Stripe (see sfCronHandler in the safe-foods block). */
  if (req.query && req.query.sfcron !== undefined) return sfCronHandler(req, res);
  /* Scan This Item server-side free-scan gate: the safe-check page
     calls /api/luna-games?scanlookup=1 directly (see the scan-gate
     block above). The server counts completed lookups per visitor
     hash per NY day; the page's localStorage count is a hint only. */
  if (req.query && req.query.scanlookup !== undefined) return scanLookupHandler(req, res);
  /* LUNC Dev NFTs launchpad: the page calls /api/luna-games?ldnft=1
     directly (see the lunc-dev-nfts block above). Image + metadata
     serving, and the on-chain-verified showcase index. */
  if (req.query && req.query.ldnft !== undefined) return ldnftHandler(req, res);
  if (req.query && req.query.ldtok !== undefined) return ldtokHandler(req, res);
  const game = String((req.query && req.query.game) || '');
  let cfg = GAMES[game];
  if (!cfg) return res.status(400).json({ error: 'unknown game' });
  if (cfg.levels) {
    const lvl = Number((req.query && req.query.level) || '');
    if (!Number.isInteger(lvl) || lvl < 1 || lvl > cfg.levels) {
      return res.status(400).json({ error: 'bad level' });
    }
    cfg = { ...cfg, prefix: cfg.prefix + lvl };
  }
  /* orbit-cors:start — Orbit Defender is hosted OFF-origin by the
     OrbitWire team (their own site), so orbit's board is CORS-open.
     Orbit Grand Prix (ogprix) is hosted by the same team the same
     way, so it shares the exception, as does Orbit Defender's NFT
     board (orbitn). Every other game is same-origin
     with this endpoint or runs inside Telegram and keeps the router's
     default behaviour: no CORS headers at all. */
  if (game === 'orbit' || game === 'ogprix' || game === 'orbitn') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.status(204).end();
  }
  /* orbit-cors:end */
  if (!((process.env.KICKBACK_UPSTASH_URL && process.env.KICKBACK_UPSTASH_TOKEN) || (process.env.NEONRUSH_UPSTASH_URL && process.env.NEONRUSH_UPSTASH_TOKEN))) {
    return res.status(503).json({ error: 'leaderboard not configured' });
  }
  if (req.method === 'POST') return submit(cfg, req, res);
  if (req.method === 'GET') return board(cfg, res);
  return res.status(405).json({ error: 'method not allowed' });
}
