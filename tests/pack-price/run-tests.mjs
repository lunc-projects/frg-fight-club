#!/usr/bin/env node
/*
 * Pack price-of-record fix — automated proof suite (Dec 4, 2026; v2
 * revision the same day).
 *
 * Runs the REAL router packHandler (client/api/luna-games.js, this
 * branch) and the REAL patched pack runner (runners/lunc-pack/
 * pack-runner.mjs: verifyBscPayment, runReconSweep, runPackPass)
 * against fully local fakes: an in-memory Upstash pipeline, canned
 * CoinPaprika / CoinGecko responses, and a canned BSC JSON-RPC. The
 * runner's API calls are routed by the fake fetch to the REAL
 * packHandler, so the runner<->router loop is exercised end to end.
 * No production store is touched, no live payment is made, nothing
 * is deployed.
 *
 * v2 coverage beyond v1: the legacy fallback is GONE (an order with
 * no usdtServerQuoted fails closed as a legacy hold — v1's C3 check
 * asserted the fallback and was superseded by the C3/C4 checks here);
 * a claim inside tolerance but BELOW the server price (the runner
 * accepts only the server amount); and the payment-sent-before-
 * rejection path (the router stores an auditable rejection record,
 * the runner's sweep verifies the chain payment and parks it as
 * awaiting-owner-decision — no delivery, no refund).
 *
 * Also runs one CONTROL case against the ORIGINAL (pre-fix) runner
 * source to prove the vulnerability the patch closes: the old code
 * accepts a payment that merely matches a manipulated client claim.
 *
 * Usage: node tests/pack-price/run-tests.mjs [path-to-original-pack-runner.mjs]
 * Exit code 0 = every check passed.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROUTER_URL = new URL('../../client/api/luna-games.js', import.meta.url);
const PATCHED_RUNNER = path.join(HERE, '../../runners/lunc-pack/pack-runner.mjs');
const ORIGINAL_RUNNER = process.argv[2] || '';

/* ---------- environment: fake store only, never a real one ---------- */
delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;
delete process.env.NEONRUSH_UPSTASH_URL;
delete process.env.NEONRUSH_UPSTASH_TOKEN;
process.env.KICKBACK_UPSTASH_URL = 'https://fake-store.test';
process.env.KICKBACK_UPSTASH_TOKEN = 'test-token-not-a-secret';

/* ---------- constants (from the production records) ---------- */
const TERRA = 'terra1h0dhxdlagun804q0tqd5u2g86r2wxhhf25jdw5'; /* a real, strict-checksum Terra address */
const FROM = '0x1111111111111111111111111111111111111111';
const GOLIATH_BNB = '0x0054b0F95D500d280A8d4a77dEEcecF970770EA3';
const USDT = '0x55d398326f99059fF775485246999027B3197955';
const PRICE = 0.0000525; /* controlled LUNC/USD used by the fake feeds */
const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';

/* The expected quote, recomputed in the test from first principles
   (the page's formula): ceil4(price * totalLunc * 1.05), totalLunc =
   packs * 10,000 + cushion. For 1 pack + cushion at PRICE: 0.6064. */
function expectedQuote(price, packCount, extraUlunc) {
  const totalLunc = packCount * 10000 + Number(extraUlunc || 0) / 1000000;
  return (Math.ceil(price * totalLunc * 1.05 * 10000) / 10000).toFixed(4);
}
const CUSHION_1 = 1000 * 1000000; /* +1,000 LUNC cushion for 1 pack, in uluna */
const EXPECTED = expectedQuote(PRICE, 1, CUSHION_1);

/* ---------- fake store (Upstash pipeline over an in-memory map) ---------- */
const store = new Map(); const lists = new Map();
function runCmd(c) {
  const [op, k, v] = c;
  if (op === 'SET') { store.set(k, v); return 'OK'; }
  if (op === 'GET') return store.has(k) ? store.get(k) : null;
  if (op === 'LPUSH') { const a = lists.get(k) || []; a.unshift(v); lists.set(k, a); return a.length; }
  if (op === 'LTRIM') { const a = lists.get(k) || []; lists.set(k, a.slice(Number(c[2]), Number(c[3]) + 1)); return 'OK'; }
  if (op === 'LRANGE') { const a = lists.get(k) || []; return a.slice(Number(c[2]), Number(c[3]) + 1); }
  throw new Error('fake store: unimplemented cmd ' + op);
}
const jsonRes = (data, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => data });

/* ---------- fake BSC state ---------- */
const bsc = { paidBase: 0n, from: FROM };
function usdtBase(decimalStr) {
  const [w, f = ''] = String(decimalStr).split('.');
  return BigInt(w) * (10n ** 18n) + BigInt((f + '0'.repeat(18)).slice(0, 18));
}
function bscResult(method) {
  if (method === 'eth_getTransactionReceipt') {
    const topic = (a) => '0x' + a.replace('0x', '').padStart(64, '0');
    return {
      status: '0x1', blockNumber: '0x64',
      logs: bsc.paidBase === null ? [] : [{ address: USDT, topics: [TRANSFER_TOPIC, topic(bsc.from), topic(GOLIATH_BNB)], data: '0x' + bsc.paidBase.toString(16).padStart(64, '0') }],
    };
  }
  if (method === 'eth_getTransactionByHash') return { from: bsc.from, to: USDT };
  if (method === 'eth_blockNumber') return '0x6e'; /* 110 -> 10 confirmations over block 100 */
  if (method === 'eth_getBlockByNumber') return { timestamp: '0x' + Math.floor(Date.now() / 1000).toString(16) };
  throw new Error('fake bsc: unimplemented ' + method);
}

/* ---------- the one fake fetch for everything ---------- */
const feed = { paprika: 'ok', gecko: 'ok', price: PRICE };
/* The runner's API base points here; the fake fetch dispatches those
   calls to the REAL packHandler (assigned by the e2e sections), so
   runner<->router behavior is tested end to end. The life-box surface
   (ffrewards) is not under test and answers an empty order list. */
let apiHandler = null;
globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  if (u.startsWith('https://fake-api.test/')) {
    if (u.includes('ffrewards=1')) return jsonRes({ ok: true, orders: [] });
    if (!apiHandler) throw new Error('fake fetch: no apiHandler assigned');
    const res = mockRes();
    await apiHandler({ method: 'POST', body: JSON.parse(opts.body), query: {} }, res);
    return jsonRes(res.body, res.statusCode);
  }
  if (u.startsWith('https://fake-store.test/')) {
    const cmds = JSON.parse(opts.body);
    return jsonRes(cmds.map((c) => { try { return { result: runCmd(c) }; } catch (e) { return { error: e.message }; } }));
  }
  if (u === 'https://api.coinpaprika.com/v1/tickers/lunc-terra-classic') {
    if (feed.paprika !== 'ok') throw new Error('fake feed down');
    return jsonRes({ quotes: { USD: { price: feed.price } } });
  }
  if (u.startsWith('https://api.coingecko.com/')) {
    if (feed.gecko !== 'ok') throw new Error('fake feed down');
    return jsonRes({ 'terra-luna': { usd: feed.price } });
  }
  if (u === 'https://fake-bsc.test') {
    const body = JSON.parse(opts.body);
    return jsonRes({ jsonrpc: '2.0', id: body.id, result: bscResult(body.method) });
  }
  throw new Error('fake fetch: unexpected URL ' + u);
};

/* ---------- tiny harness ---------- */
const results = [];
function check(name, cond, detail = '') {
  results.push({ name, pass: !!cond, detail });
  console.log((cond ? 'PASS' : 'FAIL') + '  ' + name + (detail ? '  — ' + detail : ''));
}
function mockRes() {
  return { statusCode: 0, body: null, headers: {},
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.statusCode = c; return this; },
    json(o) { this.body = o; return this; } };
}
let hashN = 0;
const nextHash = () => '0x' + (hashN++).toString(16).padStart(64, 'f');
async function createOrder(packHandler, body) {
  const res = mockRes();
  await packHandler({ method: 'POST', body, query: {} }, res);
  return res;
}
const baseOrder = (usdtQuoted, extra = {}) => ({
  action: 'packOrder', bscTxHash: nextHash(), terraAddress: TERRA, fromWallet: FROM,
  packCount: 1, extraUlunc: CUSHION_1, usdtQuoted, ...extra,
});
const storedOrder = (hash) => { const raw = store.get('pack:order:' + hash); return raw ? JSON.parse(raw) : null; };

/* ================= ROUTER CASES ================= */
console.log('--- router: packOrder price of record (expected server quote = ' + EXPECTED + ' at LUNC $' + PRICE + ') ---');

/* (a1) manipulated HIGH claim — the observed 9999.9900 pattern */
{
  store.clear(); feed.paprika = 'ok'; feed.gecko = 'ok';
  const { packHandler } = await import(ROUTER_URL.href + '?case=a1');
  const b = baseOrder('9999.9900');
  const res = await createOrder(packHandler, b);
  check('A1 manipulated claim 9999.9900 is REJECTED', res.statusCode === 400 && /quote mismatch/.test(res.body.error || ''), 'status ' + res.statusCode + ', error: ' + (res.body && res.body.error));
  check('A1 no order was stored', !storedOrder(b.bscTxHash));
}
/* (a2) manipulated LOW claim (half the real price) */
{
  store.clear();
  const { packHandler } = await import(ROUTER_URL.href + '?case=a2');
  const low = (Number(EXPECTED) / 2).toFixed(4);
  const b = baseOrder(low);
  const res = await createOrder(packHandler, b);
  check('A2 too-low claim ' + low + ' is REJECTED', res.statusCode === 400 && /quote mismatch/.test(res.body.error || ''), 'status ' + res.statusCode);
  check('A2 no order was stored', !storedOrder(b.bscTxHash));
}
/* (b) correct claim -> order carries the SERVER computation */
{
  store.clear();
  const { packHandler } = await import(ROUTER_URL.href + '?case=b');
  const b = baseOrder(EXPECTED);
  const res = await createOrder(packHandler, b);
  const o = storedOrder(b.bscTxHash);
  check('B correct claim creates the order', res.statusCode === 200 && res.body.ok === true && !!o, 'status ' + res.statusCode);
  check('B order price of record is the server computation', !!o && o.usdtQuoted === EXPECTED && o.usdtServerQuoted === EXPECTED, 'stored usdtQuoted=' + (o && o.usdtQuoted));
  check('B client claim kept as a claim only', !!o && o.usdtClaimed === EXPECTED && o.priceSource === 'coinpaprika' && typeof o.luncUsd === 'number', 'usdtClaimed=' + (o && o.usdtClaimed) + ', source=' + (o && o.priceSource));
}
/* (b2) claim inside the 2% drift band -> accepted, server value still rules */
{
  store.clear();
  const { packHandler } = await import(ROUTER_URL.href + '?case=b2');
  const near = (Number(EXPECTED) * 1.015).toFixed(4);
  const b = baseOrder(near);
  const res = await createOrder(packHandler, b);
  const o = storedOrder(b.bscTxHash);
  check('B2 claim inside tolerance (' + near + ') is accepted', res.statusCode === 200 && !!o, 'status ' + res.statusCode);
  check('B2 stored price is the SERVER value, not the claim', !!o && o.usdtQuoted === EXPECTED && o.usdtClaimed === near, 'usdtQuoted=' + (o && o.usdtQuoted) + ', claimed=' + (o && o.usdtClaimed));
}
/* (d1) both feeds down, cold cache -> fail closed */
{
  store.clear(); feed.paprika = 'fail'; feed.gecko = 'fail';
  const { packHandler } = await import(ROUTER_URL.href + '?case=d1');
  const b = baseOrder(EXPECTED);
  const res = await createOrder(packHandler, b);
  check('D1 no price available -> order creation FAILS CLOSED (503)', res.statusCode === 503, 'status ' + res.statusCode);
  check('D1 no order was stored', !storedOrder(b.bscTxHash));
  feed.paprika = 'ok'; feed.gecko = 'ok';
}
/* (d2) cached price older than the staleness bound is never used */
{
  store.clear();
  const { packHandler } = await import(ROUTER_URL.href + '?case=d2');
  const realNow = Date.now;
  const t0 = realNow();
  const b1 = baseOrder(EXPECTED);
  const r1 = await createOrder(packHandler, b1); /* primes the price cache at t0 */
  check('D2 priming order created', r1.statusCode === 200, 'status ' + r1.statusCode);
  feed.paprika = 'fail'; feed.gecko = 'fail';
  Date.now = () => t0 + 6 * 60 * 1000; /* 6 minutes later: beyond the 5-minute bound */
  const b2 = baseOrder(EXPECTED);
  const r2 = await createOrder(packHandler, b2);
  Date.now = realNow; feed.paprika = 'ok'; feed.gecko = 'ok';
  check('D2 stale cached price (6 min, feeds down) -> FAILS CLOSED (503)', r2.statusCode === 503, 'status ' + r2.statusCode);
  check('D2 no order was stored on the stale price', !storedOrder(b2.bscTxHash));
}
/* (d3) cached price INSIDE the bound may be used when feeds flap */
{
  store.clear();
  const { packHandler } = await import(ROUTER_URL.href + '?case=d3');
  const realNow = Date.now;
  const t0 = realNow();
  const b1 = baseOrder(EXPECTED);
  await createOrder(packHandler, b1);
  const o1 = storedOrder(b1.bscTxHash);
  feed.paprika = 'fail'; feed.gecko = 'fail';
  Date.now = () => t0 + 4 * 60 * 1000; /* 4 minutes: inside the 5-minute bound */
  const b2 = baseOrder(EXPECTED);
  const r2 = await createOrder(packHandler, b2);
  const o2 = storedOrder(b2.bscTxHash);
  Date.now = realNow; feed.paprika = 'ok'; feed.gecko = 'ok';
  check('D3 cached price inside the bound (4 min) still prices the order', r2.statusCode === 200 && !!o2 && o2.usdtServerQuoted === EXPECTED && !!o1 && o2.priceAt === o1.priceAt, 'status ' + r2.statusCode + ', priceAt identical to the priming fetch (cached price reused, not refetched): ' + (!!o2 && !!o1 && o2.priceAt === o1.priceAt));
}

/* ================= RUNNER CASES ================= */
console.log('--- runner: verifyBscPayment against the server quote ---');
const runnerCfg = {
  bscRpc: 'https://fake-bsc.test', usdtContract: USDT, goliathBnb: GOLIATH_BNB,
  usdtDecimals: 18, minConfirmations: 2, maxAgeDays: 7, paymentAsset: 'token',
};
const mkOrder = (fields) => ({ bscTxHash: nextHash(), fromWallet: FROM, created: Date.now(), ...fields });

{
  const { verifyBscPayment } = await import(pathToFileURL(PATCHED_RUNNER).href);
  /* (c1) payment matching ONLY a manipulated client claim -> rejected */
  const o = mkOrder({ usdtServerQuoted: EXPECTED, usdtQuoted: '0.1000', usdtClaimed: '0.1000' });
  bsc.paidBase = usdtBase('0.1000');
  const v1 = await verifyBscPayment(runnerCfg, o);
  check('C1 patched runner REJECTS payment matching only the manipulated claim', !!v1.error && v1.error.includes(EXPECTED), 'verdict: ' + JSON.stringify(v1));
  /* (c2) payment matching the server price -> accepted */
  bsc.paidBase = usdtBase(EXPECTED);
  const v2 = await verifyBscPayment(runnerCfg, o);
  check('C2 patched runner ACCEPTS payment matching the server price', v2.ok === true && v2.paidHuman === EXPECTED, 'verdict: ' + JSON.stringify(v2));
  /* (c3) legacy order (no server field): v2 FAILS CLOSED — the v1
     fallback to the stored client quote is removed. Even a payment
     matching the old stored quote in full settles nothing. */
  const legacy = mkOrder({ usdtQuoted: '0.5000' });
  bsc.paidBase = usdtBase('0.5000');
  const v3 = await verifyBscPayment(runnerCfg, legacy);
  check('C3 legacy order FAILS CLOSED as a legacy hold (no fallback to the client quote)', v3.legacyHold === true && !!v3.error && !v3.ok, 'verdict: ' + JSON.stringify(v3));
}

/* ================= WITHIN-TOLERANCE-BELOW (v2) ================= */
console.log('--- claim inside tolerance but BELOW the server price ---');
{
  store.clear(); lists.clear();
  const { packHandler } = await import(ROUTER_URL.href + '?case=e');
  const SERVER10 = expectedQuote(PRICE, 10, 10 * CUSHION_1); /* 6.0638 */
  const claimBelow = (Number(SERVER10) * 0.99).toFixed(4);   /* 1% under: 6.0032 */
  const b = baseOrder(claimBelow, { packCount: 10, extraUlunc: 10 * CUSHION_1 });
  const res = await createOrder(packHandler, b);
  const o = storedOrder(b.bscTxHash);
  check('E1 claim 1% BELOW the server price (inside the 2% tolerance) is accepted', res.statusCode === 200 && !!o, 'status ' + res.statusCode + ', server=' + SERVER10 + ', claim=' + claimBelow);
  check('E1 the authoritative price is the SERVER value, not the lower claim', !!o && o.usdtServerQuoted === SERVER10 && o.usdtQuoted === SERVER10 && o.usdtClaimed === claimBelow, 'stored usdtQuoted=' + (o && o.usdtQuoted) + ', claimed=' + (o && o.usdtClaimed));
  const { verifyBscPayment } = await import(pathToFileURL(PATCHED_RUNNER).href + '?case=e');
  bsc.paidBase = usdtBase(claimBelow);
  const vLow = await verifyBscPayment(runnerCfg, o);
  check('E2 payment matching only the lower claim is REJECTED', !!vLow.error && vLow.error.includes(SERVER10), 'verdict: ' + JSON.stringify(vLow));
  bsc.paidBase = usdtBase(SERVER10);
  const vFull = await verifyBscPayment(runnerCfg, o);
  check('E3 payment matching the server price is ACCEPTED', vFull.ok === true && vFull.paidHuman === SERVER10, 'verdict: ' + JSON.stringify(vFull));
}

/* ================= REJECTED-CLAIM RECONCILIATION (v2) ================= */
console.log('--- payment sent BEFORE the server rejected the order ---');
{
  store.clear(); lists.clear();
  const { packHandler } = await import(ROUTER_URL.href + '?case=r');
  apiHandler = packHandler;
  const { runReconSweep } = await import(pathToFileURL(PATCHED_RUNNER).href + '?case=r');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'packfix-recon-'));
  const secretFile = path.join(dir, 'secret.txt');
  fs.writeFileSync(secretFile, 'test-secret-not-real');
  const sweepCfg = {
    apiBase: 'https://fake-api.test/?pack=1', bscRpc: 'https://fake-bsc.test',
    usdtContract: USDT, goliathBnb: GOLIATH_BNB, usdtDecimals: 18,
    secretFile, stateFile: path.join(dir, 'state.json'),
  };
  const getRejected = (h) => { const raw = store.get('pack:rejected:' + h); return raw ? JSON.parse(raw) : null; };

  /* (r1) the buyer PAID the correct amount, but the submitted claim
     was manipulated -> the server rejects, no order exists, and the
     money would be invisible without the rejection record. */
  const b = baseOrder('9999.9900');
  const res = await createOrder(packHandler, b);
  check('R1 manipulated claim is REJECTED (400)', res.statusCode === 400, 'status ' + res.statusCode);
  const rec = getRejected(b.bscTxHash);
  check('R1 an auditable rejection record is stored, with the server price at the time', !!rec && rec.usdtServerQuoted === EXPECTED && rec.usdtClaimed === '9999.9900' && rec.status === 'rejected' && rec.recon === null && rec.fromWallet === FROM, 'record: ' + JSON.stringify(rec && { server: rec.usdtServerQuoted, claimed: rec.usdtClaimed, status: rec.status }));
  check('R1 no order was created', !storedOrder(b.bscTxHash));

  /* (r2) the sweep verifies the real payment on BSC and parks it —
     awaiting a manual owner decision. No order, no delivery, no refund. */
  bsc.paidBase = usdtBase(EXPECTED); bsc.from = FROM;
  const sw1 = await runReconSweep(sweepCfg, () => {});
  const rec2 = getRejected(b.bscTxHash);
  check('R2 sweep parks the verified payment as awaiting-owner-decision', sw1.recorded === 1 && !!rec2.recon && rec2.recon.outcome === 'awaiting-owner-decision' && rec2.recon.paidUsdt === EXPECTED && rec2.recon.paymentFound === true, 'sweep: ' + JSON.stringify(sw1) + ', recon: ' + JSON.stringify(rec2 && rec2.recon));
  check('R2 still no order exists (nothing delivered, nothing refunded)', !storedOrder(b.bscTxHash));

  /* (r2b) idempotent: a second sweep records nothing and the audit
     record is not rewritten. */
  const sw2 = await runReconSweep(sweepCfg, () => {});
  const rec2b = getRejected(b.bscTxHash);
  check('R2b second sweep is a no-op (idempotent)', sw2.recorded === 0 && !!rec2b.recon && rec2b.recon.checkedAt === rec2.recon.checkedAt, 'sweep: ' + JSON.stringify(sw2));

  /* (r3) a rejected claim with NO payment behind it is recorded too,
     as no-payment-found — the trail distinguishes real money from
     fake claims. */
  const b3 = baseOrder('9999.9900');
  await createOrder(packHandler, b3);
  bsc.paidBase = null; /* the tx carries no USDT transfer to the pack wallet */
  const sw3 = await runReconSweep(sweepCfg, () => {});
  const rec3 = getRejected(b3.bscTxHash);
  check('R3 payment-less rejected claim is recorded as no-payment-found', sw3.recorded === 1 && !!rec3.recon && rec3.recon.outcome === 'no-payment-found' && rec3.recon.paymentFound === false, 'sweep: ' + JSON.stringify(sw3) + ', recon: ' + JSON.stringify(rec3 && rec3.recon));
  bsc.paidBase = 0n;
}

/* ================= LEGACY ORDER, FULL PASS (v2) ================= */
console.log('--- legacy order through a full runner pass ---');
{
  store.clear(); lists.clear();
  const { packHandler } = await import(ROUTER_URL.href + '?case=c4');
  apiHandler = packHandler;
  const { runPackPass } = await import(pathToFileURL(PATCHED_RUNNER).href + '?case=c4');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'packfix-c4-'));
  const secretFile = path.join(dir, 'secret.txt');
  fs.writeFileSync(secretFile, 'test-secret-not-real');
  const stateFile = path.join(dir, 'state.json');
  const cfgFile = path.join(dir, 'config.json');
  fs.writeFileSync(cfgFile, JSON.stringify({
    apiBase: 'https://fake-api.test/?pack=1', bscRpc: 'https://fake-bsc.test',
    usdtContract: USDT, goliathBnb: GOLIATH_BNB, usdtDecimals: 18, minConfirmations: 2, maxAgeDays: 7,
    secretFile, stateFile, packLunc: 10000, cushionPct: 10,
    stockWallet: TERRA, factoryLib: '/nonexistent/factory-lib.mjs',
  }));
  /* Seed a pre-fix order directly (its true record shape: no server
     field at all) and pay its old stored quote in full on fake BSC. */
  const hash = nextHash();
  const legacyOrder = {
    bscTxHash: hash, terraAddress: TERRA, fromWallet: FROM, packCount: 1, extraUlunc: 0,
    usdtQuoted: '0.5000', status: 'paid-claimed', terraTx: '', error: '', created: Date.now(),
  };
  store.set('pack:order:' + hash, JSON.stringify(legacyOrder));
  lists.set('pack:orders', [hash]);
  bsc.paidBase = usdtBase('0.5000'); bsc.from = FROM;
  const result = await runPackPass(() => {}, cfgFile);
  const st = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
  const after = storedOrder(hash);
  check('C4 the pass HOLDS the legacy order and settles nothing', result.held === 1 && result.processed === 0, 'result: ' + JSON.stringify(result));
  check('C4 the hold is recorded in the runner state file as legacyHold', !!(st.legacyHold && st.legacyHold[hash] && /legacy order/.test(st.legacyHold[hash].reason || '')), 'state keys: ' + Object.keys(st.legacyHold || {}).length);
  check('C4 the order leaves the queue FAILED, carrying the explicit legacy reason', !!after && after.status === 'failed' && /legacy order/.test(after.error || ''), 'status=' + (after && after.status) + ', error=' + (after && after.error));
}
/* (c0) CONTROL: the ORIGINAL runner accepts the manipulated-claim payment */
if (ORIGINAL_RUNNER) {
  const { verifyBscPayment } = await import(pathToFileURL(ORIGINAL_RUNNER).href + '?control=1');
  const o = mkOrder({ usdtQuoted: '0.1000', usdtClaimed: '0.1000' });
  bsc.paidBase = usdtBase('0.1000');
  const v0 = await verifyBscPayment(runnerCfg, o);
  check('C0 CONTROL: original runner ACCEPTED payment matching the manipulated claim (the bug)', v0.ok === true, 'verdict: ' + JSON.stringify(v0));
} else {
  console.log('SKIP  C0 control (no original runner path given)');
}

const failed = results.filter((r) => !r.pass);
console.log('---');
console.log(results.length + ' checks, ' + (results.length - failed.length) + ' passed, ' + failed.length + ' failed');
process.exit(failed.length ? 1 : 0);
