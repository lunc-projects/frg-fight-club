#!/usr/bin/env node
/*
 * pack-runner.mjs — Frog Fight LUNC pack settler (Goliath's pack sales).
 *
 * Mirrors ffb-mint.mjs: one pass reads pending pack orders from the
 * luna-games API (?pack=1, KICKBACK Upstash store), verifies each payment
 * ON BNB CHAIN from the chain itself, then sends the pack LUNC from the
 * STOCK wallet on Terra Classic. Buyer money (USDT) never touches this
 * runner — it goes straight to Goliath's BNB wallet; this runner only
 * ships the goods.
 *
 * Order lifecycle (API side): paid-claimed -> sent | failed | waiting.
 *   paid-claimed  the game page recorded a payment CLAIM; nothing is
 *                 trusted until verifyBscPayment() confirms it on BSC.
 *   sent          LUNC delivered; the Terra tx hash is recorded.
 *   failed        payment could not be verified (final reason recorded).
 *   waiting       payment verified but the stock wallet cannot cover
 *                 the order right now — retried on later passes, never
 *                 partial, never silent (API + log line both say so).
 *
 * Safety:
 *   - A BSC tx hash settles at most ONE order, ever (state file), and
 *     the API keys orders by hash as a second lock.
 *   - Payment checks: receipt success, >= minConfirmations, block age
 *     <= maxAgeDays, sender == the claimed wallet, a USDT Transfer to
 *     goliathBnb (or a native transfer in paymentAsset:'native' mode),
 *     and paid >= the SERVER-computed quote (order.usdtServerQuoted,
 *     stored by the router at order creation — Dec 4, 2026 fix) minus
 *     0.01 rounding slack. The client's submitted claim is never a
 *     price reference here; see verifyBscPayment for the legacy
 *     fallback for orders created before the router fix.
 *   - Stock guard before every send; low stock stops the whole pass.
 *   - Fees cushion (order.extraUlunc): must be exactly the configured
 *     offer (cushionPct of a pack per pack) or 0 — anything else fails
 *     the order before any chain work; delivery is packs + cushion,
 *     grossed up so the buyer receives the full total net of burn tax.
 *   - pack-paused file = Emergency Stop (fail closed, like ffb-paused).
 *   - The runner secret is read from a file; only its SHA-256 ever
 *     leaves this machine (the API gate self-registers it, dairy-style).
 *   - No key or mnemonic is ever printed: the stock wallet comes from
 *     the Token Factory lib, which reads its own key file internally
 *     and asserts the derived address matches the expected wallet.
 *
 * Run standalone:  node pack-runner.mjs [path-to-config.json]
 * Or the parent wires runPackPass() into runner.mjs like fa2/ffb.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';

const lc = (v) => String(v || '').toLowerCase();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function loadCfg(cfgPath) {
  const p = cfgPath || process.env.PACK_CONFIG || path.join(HERE, 'config.json');
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}
function stateFileOf(cfg) { return cfg.stateFile || path.join(HERE, 'pack-state.json'); }
function loadState(cfg) {
  try {
    const s = JSON.parse(fs.readFileSync(stateFileOf(cfg), 'utf8'));
    if (s && typeof s === 'object' && s.processed && s.failed) {
      if (!s.lifeProcessed) s.lifeProcessed = {};
      return s;
    }
  } catch (e) { /* first run */ }
  return { processed: {}, failed: {}, lifeProcessed: {} };
}
function saveState(cfg, s) { fs.writeFileSync(stateFileOf(cfg), JSON.stringify(s, null, 2)); }

function bhash(cfg) {
  return crypto.createHash('sha256').update(fs.readFileSync(cfg.secretFile)).digest('hex');
}

async function api(cfg, body) {
  const ctl = new AbortController();
  const to = setTimeout(() => ctl.abort(), 30000);
  try {
    const r = await fetch(cfg.apiBase, {
      method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const d = await r.json().catch(() => null);
    if (!r.ok || !d || d.ok !== true) throw new Error('api ' + r.status + ' ' + ((d && d.error) || ''));
    return d;
  } finally { clearTimeout(to); }
}

/* ---------- BSC (read-only JSON-RPC) ---------- */
let rpcId = 0;
async function bscRpc(cfg, method, params) {
  const ctl = new AbortController();
  const to = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(cfg.bscRpc, {
      method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: ++rpcId, method, params }),
    });
    if (!r.ok) throw new Error('bsc rpc http ' + r.status);
    const d = await r.json();
    if (d.error) throw new Error('bsc rpc: ' + (d.error.message || 'error'));
    return d.result;
  } finally { clearTimeout(to); }
}
const hexToBig = (h) => BigInt(h || '0x0');
function unitsFromDecimal(str, decimals) {
  const parts = String(str).split('.');
  const whole = parts[0] || '0';
  const frac = ((parts[1] || '') + '0'.repeat(decimals)).slice(0, decimals);
  return BigInt(whole) * (10n ** BigInt(decimals)) + BigInt(frac || '0');
}
function humanFromBase(v, decimals) {
  const base = 10n ** BigInt(decimals);
  const whole = v / base;
  const frac = (v % base).toString().padStart(decimals, '0').slice(0, 4);
  return whole.toString() + '.' + frac;
}

/* Verify one order's BSC payment from the chain itself.
   Returns { ok:true, paidHuman } | { pending:true } | { error:'final reason' }.
   Throws only on transient RPC trouble (caller leaves the order pending). */
export async function verifyBscPayment(cfg, order) {
  const hash = lc(order.bscTxHash);
  const receipt = await bscRpc(cfg, 'eth_getTransactionReceipt', [hash]);
  const tx = await bscRpc(cfg, 'eth_getTransactionByHash', [hash]);
  if (!receipt && !tx) {
    const ageMin = (Date.now() - (order.created || Date.now())) / 60000;
    if (ageMin > 10) return { error: 'payment transaction not found on BNB Chain' };
    return { pending: true };
  }
  if (!receipt) return { pending: true };
  if (receipt.status !== '0x1') return { error: 'payment transaction failed on BNB Chain' };
  if (tx && lc(tx.from) !== lc(order.fromWallet)) return { error: 'payment came from a different wallet than the order claims' };
  const head = hexToBig(await bscRpc(cfg, 'eth_blockNumber', []));
  const confs = head - hexToBig(receipt.blockNumber);
  if (confs < BigInt(cfg.minConfirmations ?? 2)) return { pending: true };
  const block = await bscRpc(cfg, 'eth_getBlockByNumber', [receipt.blockNumber, false]);
  const ts = Number(hexToBig(block && block.timestamp));
  const ageSec = Date.now() / 1000 - ts;
  if (ageSec > (cfg.maxAgeDays ?? 7) * 86400) return { error: 'payment is too old to settle a pack order' };
  if (ageSec < -3600) return { error: 'payment block timestamp is in the future' };

  const dec = Number(cfg.usdtDecimals ?? 18);
  /* Price of record (Dec 4, 2026 fix): the SERVER-computed quote the
     router stored at order creation (order.usdtServerQuoted). The
     client's submitted claim (order.usdtClaimed) is NEVER a price
     reference. Orders created before the router fix carry no
     usdtServerQuoted; for those legacy orders the stored usdtQuoted
     is the only reference that exists, so it is used as a fallback —
     every order created after the fix takes the server field. */
  const quotedRef = (order.usdtServerQuoted != null && order.usdtServerQuoted !== '')
    ? order.usdtServerQuoted
    : order.usdtQuoted;
  const needed = unitsFromDecimal(quotedRef, dec);
  const slack = 10n ** BigInt(Math.max(0, dec - 2)); /* 0.01 of the unit */
  let paid = 0n;
  if ((cfg.paymentAsset || 'token') === 'native') {
    if (!tx) return { pending: true };
    if (lc(tx.to) === lc(cfg.goliathBnb) && lc(tx.from) === lc(order.fromWallet)) paid = hexToBig(tx.value);
  } else {
    const fromTopic = '0x' + lc(order.fromWallet).replace('0x', '').padStart(64, '0');
    const toTopic = '0x' + lc(cfg.goliathBnb).replace('0x', '').padStart(64, '0');
    for (const log of receipt.logs || []) {
      if (lc(log.address) !== lc(cfg.usdtContract)) continue;
      const topics = (log.topics || []).map(lc);
      if (topics[0] !== TRANSFER_TOPIC) continue;
      if (topics[1] === fromTopic && topics[2] === toTopic) paid += hexToBig(log.data);
    }
  }
  if (paid <= 0n) return { error: 'no payment to the pack wallet found in this transaction' };
  if (paid + slack < needed) {
    return { error: 'paid ' + humanFromBase(paid, dec) + ' — the pack price was ' + quotedRef };
  }
  return { ok: true, paidHuman: humanFromBase(paid, dec) };
}

/* ---------- Terra stock wallet (factory lib; key read inside the lib) ---------- */
let libP = null;
function factoryLib(cfg) {
  if (!libP) libP = import(pathToFileURL(cfg.factoryLib).href);
  return libP;
}
async function stockCtx(cfg) {
  const lib = await factoryLib(cfg);
  const wallet = await lib.getWallet(); /* lib asserts its own expected address */
  const addr = (await wallet.getAccounts())[0].address;
  if (lc(addr) !== lc(cfg.stockWallet)) {
    throw new Error('stock wallet mismatch: config says ' + cfg.stockWallet + ' but the signing lib derived a different wallet — refusing to send');
  }
  const client = await lib.stargate(wallet);
  return { lib, wallet, client };
}
function sendAmountUluna(cfg, wantUluna) {
  const want = BigInt(wantUluna); /* what the buyer must RECEIVE (packs + cushion) */
  if (!cfg.grossUpTax) return want;
  const keep = BigInt(Math.round((1 - Number(cfg.burnTaxRate ?? 0.015)) * 10000));
  return (want * 10000n + keep - 1n) / keep; /* ceil(want / (1 - tax)) */
}
/* The fees cushion the page offers (Tom's rule: always purchase extra
   for processing fees): +cushionPct% of a pack per pack, carried on the
   order as extraUlunc. An order's cushion must be exactly 0 (buyer
   unticked it / legacy order) or exactly this — anything else means
   the page and this runner disagree on the offer, so the order fails
   loudly instead of shipping a wrong amount. */
function cushionUlunaFor(cfg, packs) {
  const perPack = BigInt(Math.round(cfg.packLunc * 1e6));
  const pct100 = BigInt(Math.round(Number(cfg.cushionPct ?? 10) * 100));
  return (perPack * pct100 / 10000n) * BigInt(packs);
}
function orderTotalUluna(cfg, order) {
  return BigInt(Math.round(cfg.packLunc * 1e6)) * BigInt(order.packCount) + BigInt(Math.trunc(Number(order.extraUlunc || 0)));
}
async function sendPackLunc(cfg, client, terraAddress, wantUluna) {
  const send = sendAmountUluna(cfg, wantUluna);
  const result = await client.sendTokens(cfg.stockWallet, terraAddress, [{ denom: 'uluna', amount: send.toString() }], 'auto');
  if (result.code !== 0) throw new Error('terra send failed code ' + result.code + ' ' + (result.rawLog || ''));
  return { txHash: String(result.transactionHash).toUpperCase(), sentUluna: send.toString() };
}

/* ---------- Frog Fight LIFE BOXES (Goliath, Nov 24, 2026) ----------
   Life Box orders ride THIS pass (no new cron): the page creates
   the order in the luna-games API (?ffrewards=1, frog-lives block),
   the player sends exactly 150 LUNC to the REWARDS wallet with
   memo "FFLIFE <id>", and this pass verifies the payment ON-CHAIN
   via LCD — the tx must be a successful MsgSend of exactly the
   box price from the order's paying wallet to the rewards wallet
   carrying the order's memo — then the API credits +10 lives.
   A Terra tx hash settles at most one life order, ever (state
   file lifeProcessed), mirroring the pack discipline. Buyer money
   goes straight to Goliath's rewards wallet; this pass sends
   nothing on Terra. */
const FFL_REWARDS_WALLET = 'terra1h8drf2d0rqckx65rzd5ll4ljdyuhd6mjw0glav';
const FFL_PRICE_ULUNA = '150000000';

async function ffrApi(cfg, body) {
  const base = cfg.ffrApiBase || String(cfg.apiBase || '').replace('pack=1', 'ffrewards=1');
  const ctl = new AbortController();
  const to = setTimeout(() => ctl.abort(), 30000);
  try {
    const r = await fetch(base, {
      method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const d = await r.json().catch(() => null);
    if (!r.ok || !d || d.ok !== true) throw new Error('ffr api ' + r.status + ' ' + ((d && d.error) || ''));
    return d;
  } finally { clearTimeout(to); }
}

async function lcdFetch(cfg, url) {
  const ctl = new AbortController();
  const to = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    if (!r.ok) throw new Error('lcd http ' + r.status);
    return await r.json();
  } finally { clearTimeout(to); }
}

/* The txs-by-event read differs per LCD: publicnode's gateway
   wants ?events=, Hexxagon's wants ?query= (verified live Nov 24,
   2026 — Hexxagon answers events= with 500 "query cannot be
   empty"). Try every base x both styles; the first response that
   carries a tx_responses array wins. */
async function lcdTxSearch(cfg, queryStr) {
  const bases = [cfg.terraLcd, 'https://api.terra-classic.hexxagon.io'].filter(Boolean);
  const q = encodeURIComponent(queryStr);
  let last = null;
  for (const base of bases) {
    const b = base.replace(/\/$/, '');
    for (const param of ['events', 'query']) {
      try {
        const d = await lcdFetch(cfg, b + '/cosmos/tx/v1beta1/txs?' + param + '=' + q + '&pagination.limit=50&order_by=ORDER_BY_DESC');
        if (d && Array.isArray(d.tx_responses)) return d;
        last = new Error('lcd reply had no tx_responses');
      } catch (e) { last = e; }
    }
  }
  throw last || new Error('lcd unreachable');
}

/* Find this order's payment among the rewards wallet's recent
   incoming txs. Returns { txHash } | { error } | null (not seen
   yet — the order stays awaiting for a later pass). */
async function findLifePayment(cfg, order) {
  const rewards = lc(cfg.rewardsWallet || FFL_REWARDS_WALLET);
  const price = String(cfg.lifePriceUluna || FFL_PRICE_ULUNA);
  const d = await lcdTxSearch(cfg, "transfer.recipient='" + rewards + "'");
  const rows = (d && d.tx_responses) || [];
  for (const tr of rows) {
    if (Number(tr.code || 0) !== 0) continue;
    const body = (tr.tx && tr.tx.body) || {};
    if (String(body.memo || '') !== String(order.memo || '')) continue;
    let matched = false, sawSend = false;
    for (const m of body.messages || []) {
      if (!String(m['@type'] || '').endsWith('.MsgSend')) continue;
      if (lc(m.to_address) !== rewards) continue;
      sawSend = true;
      const amt = (m.amount || []).find((c) => c.denom === 'uluna');
      if (lc(m.from_address) === lc(order.payFrom) && amt && String(amt.amount) === price) matched = true;
    }
    if (matched) return { txHash: String(tr.txhash).toUpperCase() };
    if (sawSend) return { error: 'payment memo matched but the sender or amount was wrong (need exactly ' + (Number(price) / 1e6) + ' LUNC from the wallet that placed the order)' };
    return { error: 'payment memo matched but no LUNC transfer to the rewards wallet was found in that transaction' };
  }
  return null;
}

async function runLifePass(cfg, bh, log, state) {
  let orders = [];
  try {
    const d = await ffrApi(cfg, { action: 'ffLifeOrders', bhash: bh });
    orders = d.orders || [];
  } catch (e) {
    log('[life] could not read life orders: ' + e.message);
    return;
  }
  if (!orders.length) { log('[life] no pending life orders.'); return; }
  log('[life] ' + orders.length + ' pending life order(s).');
  for (const order of orders) {
    const prev = state.lifeProcessed[order.id];
    if (prev) {
      /* crash between chain verify and the API write — adopt, never re-credit blindly (the API dedupes by order status too) */
      try { await ffrApi(cfg, { action: 'ffLifeOrderDone', bhash: bh, id: order.id, terraTx: prev.terraTx }); log('[life] ' + order.id + ': adopted settled payment ' + prev.terraTx); }
      catch (e) { log('[life] adopt ' + order.id + ' failed: ' + e.message); }
      continue;
    }
    let found = null;
    try { found = await findLifePayment(cfg, order); }
    catch (e) { log('[life] ' + order.id + ': LCD check hit a snag (' + e.message + ') — will retry next pass.'); continue; }
    if (!found) { log('[life] ' + order.id + ': payment not seen yet.'); continue; }
    if (found.error) {
      try { await ffrApi(cfg, { action: 'ffLifeOrderFail', bhash: bh, id: order.id, error: found.error }); } catch (e) { log('[life] fail-mark ' + order.id + ': ' + e.message); }
      log('[life] ' + order.id + ' FAILED: ' + found.error);
      continue;
    }
    state.lifeProcessed[order.id] = { terraTx: found.txHash, wallet: order.wallet, at: new Date().toISOString() };
    saveState(cfg, state);
    try {
      await ffrApi(cfg, { action: 'ffLifeOrderDone', bhash: bh, id: order.id, terraTx: found.txHash });
      log('[life] ' + order.id + ': payment verified (' + found.txHash + ') -> +10 lives credited to ' + order.wallet);
    } catch (e) {
      log('[life] done-mark ' + order.id + ' failed (' + e.message + ') — state file has it, next pass adopts.');
    }
  }
}

/* ---------- one pass ---------- */
export async function runPackPass(log = console.log, cfgPath) {
  const cfg = loadCfg(cfgPath);
  if (fs.existsSync(path.join(HERE, 'pack-paused'))) {
    log('[pack] PAUSED (pack-paused file present) — nothing processed.');
    return { skipped: 'paused' };
  }
  /* Life Boxes settle inside this same pass (Goliath, Nov 24,
     2026) — independent of the pack gates below, and a life
     failure never blocks pack settlement. */
  try {
    await runLifePass(cfg, bhash(cfg), log, loadState(cfg));
  } catch (e) { log('[life] pass error: ' + e.message); }
  if (!/^0x[0-9a-fA-F]{40}$/.test(cfg.goliathBnb || '') || /^0x0{40}$/.test(cfg.goliathBnb || '')) {
    log('[pack] GOLIATH_BNB is not set in config — pack sales are not open; nothing processed.');
    return { skipped: 'no-goliath' };
  }
  const state = loadState(cfg);
  const bh = bhash(cfg);
  let orders = [];
  try {
    const d = await api(cfg, { action: 'packOrders', bhash: bh });
    orders = d.orders || [];
  } catch (e) {
    log('[pack] could not read orders: ' + e.message);
    return { error: e.message };
  }
  if (!orders.length) { log('[pack] no pending orders.'); return { processed: 0 }; }
  log('[pack] ' + orders.length + ' pending order(s).');
  let done = 0, failed = 0, waiting = 0, attempts = 0;
  let ctx = null; /* stock wallet context, loaded lazily on first verified order */

  for (const order of orders) {
    if (attempts >= (cfg.maxPerPass || 5)) break;
    const hash = lc(order.bscTxHash);
    if (state.processed[hash]) {
      /* crash between the Terra send and the API write — adopt, never re-send */
      try { await api(cfg, { action: 'packOrderDone', bhash: bh, bscTxHash: hash, terraTx: state.processed[hash].terraTx }); done++; }
      catch (e) { log('[pack] adopt ' + hash + ' failed: ' + e.message); }
      continue;
    }
    if (state.failed[hash]) {
      try { await api(cfg, { action: 'packOrderFail', bhash: bh, bscTxHash: hash, error: state.failed[hash].error || 'payment could not be verified' }); } catch (e) { /* retried next pass */ }
      continue;
    }
    attempts++;
    /* Fees cushion check first (cheap, local, deterministic): the
       order's extraUlunc must be exactly the configured offer or 0.
       A mismatch fails the order with the reason shown to the player. */
    const extraUluna = BigInt(Math.trunc(Number(order.extraUlunc || 0)));
    let v;
    if (extraUluna !== 0n && extraUluna !== cushionUlunaFor(cfg, order.packCount)) {
      v = { error: 'fees cushion amount does not match the pack offer' };
    } else {
      try { v = await verifyBscPayment(cfg, order); }
      catch (e) { log('[pack] verify ' + hash + ' hit a snag (' + e.message + ') — will retry next pass.'); continue; }
    }
    if (v.pending) { log('[pack] ' + hash + ': payment not confirmed yet.'); continue; }
    if (v.error) {
      state.failed[hash] = { at: new Date().toISOString(), error: v.error, order };
      saveState(cfg, state);
      try { await api(cfg, { action: 'packOrderFail', bhash: bh, bscTxHash: hash, error: v.error }); }
      catch (e) { log('[pack] fail-mark ' + hash + ': ' + e.message); }
      failed++;
      log('[pack] ' + hash + ' FAILED: ' + v.error);
      continue;
    }
    /* payment verified — stock check before sending anything */
    try {
      if (!ctx) ctx = await stockCtx(cfg);
      const bal = BigInt(await ctx.lib.ulunaBalance(cfg.stockWallet));
      const totalWant = orderTotalUluna(cfg, order); /* packs + cushion — what the buyer must RECEIVE */
      const needSend = sendAmountUluna(cfg, totalWant);
      const buffer = BigInt(Math.round((cfg.feeBufferLunc ?? 50) * 1e6));
      if (bal < needSend + buffer) {
        const msg = 'waiting for LUNC stock — stock wallet holds ' + (Number(bal) / 1e6).toFixed(2) + ' LUNC, this order needs ' + (Number(needSend) / 1e6).toFixed(2) + ' LUNC';
        try { await api(cfg, { action: 'packOrderWait', bhash: bh, bscTxHash: hash, error: msg }); }
        catch (e) { log('[pack] wait-mark ' + hash + ': ' + e.message); }
        waiting++;
        log('[pack] LOW STOCK — ' + msg + '. Pass stops here; the order stays WAITING (never partial, never silent).');
        break;
      }
      const sent = await sendPackLunc(cfg, ctx.client, order.terraAddress, totalWant);
      state.processed[hash] = {
        terraTx: sent.txHash, sentUluna: sent.sentUluna, packs: order.packCount,
        extraUluna: extraUluna.toString(), totalUluna: totalWant.toString(),
        terra: order.terraAddress, usdtPaid: v.paidHuman, at: new Date().toISOString(),
      };
      saveState(cfg, state);
      try { await api(cfg, { action: 'packOrderDone', bhash: bh, bscTxHash: hash, terraTx: sent.txHash }); }
      catch (e) { log('[pack] done-mark ' + hash + ' failed (' + e.message + ') — state file has it, next pass adopts.'); }
      done++;
      log('[pack] ' + hash + ': payment verified -> sent ' + (Number(totalWant) / 1e6) + ' LUNC (' + (cfg.packLunc * order.packCount) + ' packs + ' + (Number(extraUluna) / 1e6) + ' fees cushion) to ' + order.terraAddress + ' (terra ' + sent.txHash + ')');
      await sleep(1500);
    } catch (e) {
      log('[pack] send for ' + hash + ' errored: ' + e.message + ' — left pending, will retry next pass.');
    }
  }
  log('[pack] pass done: ' + done + ' sent, ' + failed + ' failed, ' + waiting + ' waiting.');
  return { processed: done, failed, waiting };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  runPackPass(console.log, process.argv[2]).then((r) => {
    console.log('[pack] result:', JSON.stringify(r));
    process.exit(0);
  }).catch((e) => { console.error('[pack] pass error:', e && e.message); process.exit(1); });
}
