/* =====================================================================
   LP WITHDRAW — wallet layer (lpwallet.js)
   The three-wallet connect is the PROVEN implementation copied from
   Frog Fight / Garuda Dash (Keplr + Galaxy Station + LUNCDash — the
   same code Tom phone-verified there): do not hand-edit the connect
   machinery. LP-specific parts: the Terraswap FRG-LUNC LP balance +
   pool reads, and lpWithdraw (the ffb-approve execute pattern:
   @cosmjs/cosmwasm-stargate SigningCosmWasmClient, direct signer for
   Keplr/Galaxy, terra_signAmino for LUNCDash). This page holds NO
   keys — the connected wallet signs everything.
   ===================================================================== */
/* one-time stale-session sweep (2026-12-30 fee-fix build): Galaxy
   sessions created by the pre-fix kit versions (the CosmosKit WC
   path, and gx pairings made before this build) can hold dead
   topics that a restore would try to resurrect — Galaxy answers
   those with 'Fail session_request'. On first load of this build,
   drop the WalletConnect v2 storage and the gx session key so the
   next Galaxy connect pairs fresh. The LUNCDash legacy session
   ('walletconnect' + 'cosmes.wallet.luncdash.wcSession') and this
   page's own progress records are deliberately NOT touched. */
(function(){
  try {
    if (localStorage.getItem('lpkit.sweep.20261230b')) return;
    const drop = [];
    for (let i = 0; i < localStorage.length; i++){
      const k = localStorage.key(i);
      if (!k) continue;
      if (k.indexOf('wc@2:') === 0 || k.indexOf('cosmoskit') === 0 || k.indexOf('@cosmos-kit') === 0 || k === 'lpkit.galaxy.wcSession') drop.push(k);
    }
    for (const k of drop) localStorage.removeItem(k);
    localStorage.setItem('lpkit.sweep.20261230b', '1');
  } catch (e) {}
})();
const LP_PAIR = 'terra1a63458gqlpsj5pza0csr09230cljc74acygxhf04lys05nryepeqv67uzp';
const LP_TOKEN = 'terra1j70zrpfwv7a3hp02589f9lc5es0z60mry3zqxf799vx9vlanhhlsvl6jqf';
const LP_FRG = 'terra14rfnhc2aru7jp304lht3yf903necsnrt4cxd464cftsfcksw0rtsgundnt';
const GD_RPC = 'https://terra-classic-rpc.publicnode.com';
let fa2DashWc = null;   /* retained LUNCDash WC connector (the DEX keeps the same handle for its amino sign path) */
/* LCD base: publicnode. A localStorage override exists ONLY so sandboxed
   QA (no direct browser egress) can relay the same endpoint — production
   players always read the real LCD directly. */
const GD_LCD = (() => { try { return localStorage.getItem('lpWithdrawLcdOverride') || 'https://terra-classic-lcd.publicnode.com'; } catch (e) { return 'https://terra-classic-lcd.publicnode.com'; } })();
const GD_CHAIN_ID = 'columbus-5';
let gdWallet = '';            /* address whose Garudas are loaded */
let gdWalletConnected = false;/* true ONLY for a live Keplr connect this session */
let gdWalletVia = '';         /* which connect route set gdWallet: 'keplr' | 'galaxy' | 'station' | '' (paste) */
let lpState = { lpRaw: '0', pool: null };   /* LP balance (raw string) + last pool read for gdWallet */

function gdShortAddr(a){ return a && a.length > 20 ? a.slice(0, 10) + '…' + a.slice(-6) : (a || ''); }

async function gdSmartC(contract, queryObj){
  const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(queryObj))));
  const r = await fetch(GD_LCD + '/cosmwasm/wasm/v1/contract/' + contract + '/smart/' + encodeURIComponent(b64));
  if (!r.ok) throw new Error('chain ' + r.status);
  const j = await r.json();
  return j.data;
}

/* ================= LP reads =================
   The connected wallet's Terraswap FRG-LUNC LP balance plus the
   pair's live pool state (reserves + total share) — the glue turns
   those into the share % and the FRG/LUNC estimates. */
async function lpReadState(addr){
  const bal = await gdSmartC(LP_TOKEN, { balance: { address: addr } });
  const pool = await gdSmartC(LP_PAIR, { pool: {} });
  return { lpRaw: String((bal && bal.balance) || '0'), pool: pool || null };
}
function gdRenderPanel(msg) {
  const st = $('nftStatus');
  if (st && msg) st.textContent = msg;
  const cb = $('nftConnectBtn');
  if (cb) cb.textContent = (gdWalletConnected && gdWalletVia === 'keplr') ? ('✅ ' + gdShortAddr(gdWallet)) : '🔗 CONNECT KEPLR';
  const gb = $('nftGalaxyBtn');
  if (gb) gb.textContent = (gdWalletConnected && gdWalletVia === 'galaxy') ? ('✅ ' + gdShortAddr(gdWallet)) : '🌌 CONNECT GALAXY STATION';
  const db = $('nftDashRowBtn');
  if (db) db.textContent = (gdWalletConnected && (gdWalletVia === 'station' || gdWalletVia === 'luncdash')) ? ('✅ ' + gdShortAddr(gdWallet)) : '🚀 CONNECT LUNCDASH';
}
async function gdApplyWallet(addr, connected, via) {
  gdWallet = addr; gdWalletConnected = !!connected; gdWalletVia = connected ? (via || 'keplr') : '';
  lpState = { lpRaw: '0', pool: null };
  gdRenderPanel('Reading the chain for ' + gdShortAddr(addr) + '…');
  try {
    lpState = await lpReadState(addr);
    gdRenderPanel('Connected: ' + gdShortAddr(addr));
  } catch (e) {
    gdRenderPanel('Chain read failed — check your connection and try again.');
  }
  if (window.__lpOnWallet) window.__lpOnWallet({ addr, connected: gdWalletConnected, via: gdWalletVia, lpRaw: lpState.lpRaw, pool: lpState.pool });
}
const gdIsMobileUA = /Android|webOS|iPhone|iPad|iPod/i.test(navigator.userAgent);
function gdDeepLinkKeplrMobile(){
  window.location.href = 'keplrwallet://web-browser?url=' + encodeURIComponent(window.location.href);
}
async function gdWaitForKeplr(timeoutMs){
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs){
    if (window.keplr) return window.keplr;
    await new Promise(r => setTimeout(r, 120));
  }
  return null;
}
async function gdConnectKeplr(){
  $('nftStatus').textContent = 'Opening Keplr…';
  let provider = await gdWaitForKeplr(gdIsMobileUA ? 2500 : 1200);
  if (!provider || !window.keplr){
    if (gdIsMobileUA){ $('nftStatus').textContent = 'Keplr not found — opening the Keplr app…'; gdDeepLinkKeplrMobile(); return; }
    provider = await gdWaitForKeplr(4000);
    if (!window.keplr){ $('nftStatus').textContent = 'Keplr not found. On a phone, open this page inside the Keplr app browser. On a computer, install the Keplr extension.'; return; }
  }
  try {
    await window.keplr.enable(GD_CHAIN_ID);
    const key = await window.keplr.getKey(GD_CHAIN_ID);
    if (!key || !key.bech32Address) throw new Error('no key');
    await gdApplyWallet(key.bech32Address, true);
  } catch (e) {
    $('nftStatus').textContent = 'Keplr connection was declined or failed — nothing connected.';
  }
}
/* ---- power-dive shockwave: nearby GROUND walkers/bats in radius ---- */
function gdValidAddr(a){ return /^terra1[02-9ac-hj-np-z]{38}$/.test(String(a || '')); }
/* the connected CosmosKit chain wallet + its registry/pretty names
   (Grand Prix declares these beside setWalletAddress, which Garuda
   does not port — gdApplyWallet is its loader instead) */
let kitChainWallet = null;
let kitWalletName = '';      /* 'keplr-extension' | 'keplr-mobile' | 'station-extension' | 'station-mobile' | 'galaxy-station' */
let kitPrettyName = '';      /* its pretty name ('Galaxy Station', 'Station', …) */
function gdKitHint(msg){ const st = $('nftStatus'); if (st) st.textContent = msg; }
function gdShowPairFail(msg){
  const b = $('nftPairBox'); if (b) b.classList.remove('on');
  const inp = $('nftPairUri'); if (inp) inp.value = '';
  gdPairExtras(false);
  gdKitHint(msg);
}
/* the ported core calls showPairBox/hidePairBox for the raw wc:
   pairing link — here they drive MY GARUDA's own pair box. */
function showPairBox(uri){
  const inp = $('nftPairUri');
  if (inp) inp.value = uri;
  const b = $('nftPairBox');
  if (b) b.classList.add('on');
}
function hidePairBox(){
  const b = $('nftPairBox');
  if (b) b.classList.remove('on');
  const inp = $('nftPairUri');
  if (inp) inp.value = '';
  gdPairExtras(false);
}
/* A finished connect lands in the SAME loader the Keplr row uses —
   owned + staked Garudas, stolen #115 excluded by the on-chain
   cross-checks inside gdLoadGarudas, exactly as before. */
function gdKitApplyAddress(addr, via){
  hidePairBox();
  if (!gdValidAddr(addr)){
    gdShowPairFail('That wallet returned an address this chain cannot read — nothing connected.');
    return Promise.resolve(false);
  }
  return Promise.resolve(gdApplyWallet(addr, true, via)).then(() => true);
}
/* normalizeKitLibs lives in the ported core but ends by calling
   gdKitAdopt() — a name the core's mount path also uses. Declared
   here (hoisted) so the core can stay byte-close to Grand Prix. */
function gdKitAdopt(){ return kitScanAdopt(); }
/* raw esm.sh modules -> the shape normalizeKitLibs returns, with
   the extra decode error GP's hook path never produced: the WC
   bundle imports @walletconnect/* submodules that carry their own
   copies of @cosmjs packages, and mixing the two copies makes the
   chain-wallet constructors throw Realm-brand errors ("Expected a
   Uint8Array" / "not a valid instance"). When that shape appears,
   drop the WC bundle's own Galaxy factory and pass its base
   classes through — same classes GP's full-bundle hook used. */
function normalizeGdKitLibs(raw){
  try { return normalizeKitLibs(raw); }
  catch (e) {
    const msg = String((e && e.message) || e);
    if (!/Uint8Array|valid instance|Realm|instanceof/.test(msg)) throw e;
    const cleaned = Object.assign({}, raw);
    try {
      const wc = Object.assign({}, raw.walletconnect);
      delete wc.GalaxyClient; delete wc.ChainGalaxyStation; delete wc.GalaxyStationWallet;
      cleaned.walletconnect = wc;
    } catch (e2) {}
    return normalizeKitLibs(cleaned);
  }
}
/* button wiring — the rows themselves (no picker modal in Garuda) */
$('nftGalaxyBtn').onclick = () => { gdShowPairFail(''); gxConnect(); };
$('nftDashRowBtn').onclick = () => { gdShowPairFail(''); kitConnect('station'); };
/* COPY LINK on the LUNCDash pairing sheet: copies the raw wc: URI
   so it can be pasted into the LUNCDash app's WalletConnect
   scanner. (The OPEN LUNCDASH anchor's href is set per-pairing by
   gdPairExtras — the app's own luncdash:// deep link, wrapped in
   a package-pinned Android intent on Android.) */
const gdPairCopyBtn = $('nftPairCopy');
if (gdPairCopyBtn) gdPairCopyBtn.onclick = () => {
  const inp = $('nftPairUri');
  const uri = inp ? inp.value : '';
  if (!uri) return;
  const copied = () => gdKitHint('Pairing link copied — open LUNCDash, paste it into its WalletConnect scanner, and approve. Your LP position then loads here.');
  if (navigator.clipboard && navigator.clipboard.writeText)
    navigator.clipboard.writeText(uri).then(copied).catch(() => { try { inp.select(); document.execCommand('copy'); copied(); } catch (e) {} });
  else { try { inp.select(); document.execCommand('copy'); copied(); } catch (e) {} }
};
/* OPEN LUNCDASH watchdog: the button hands the pairing link
   straight to the app (package-pinned intent on Android, the
   app's luncdash:// scheme elsewhere) — never a website. If this
   page is still in front a few seconds later, the app didn't
   take it: say so plainly (not installed / didn't answer) and
   point at COPY LINK / paste-view instead. Leaving the page (the
   app opening) or a landed session keeps the warning quiet. */
const gdPairOpenBtn = $('nftPairOpen');
if (gdPairOpenBtn) gdPairOpenBtn.onclick = () => {
  if (!gdPairOpenBtn.href || gdPairOpenBtn.href.endsWith('#')) return;
  setTimeout(() => {
    if (!document.hidden && !(typeof gdWalletVia !== 'undefined' && gdWalletVia))
      gdKitHint('Still here? If the LUNCDash app didn\u2019t open, it may not be installed on this phone. Tap COPY LINK, open LUNCDash yourself, and paste the link into its WalletConnect scanner.');
  }, 2500);
};
/* returning from the wallet app: the core re-checks for a landed
   session on pageshow / visibility (registered by the core). The
   boot restore runs once here — with no stored WC/cosmos-kit state
   it returns immediately and never loads the stack. */

/* ---- LUNCDash row: legacy WalletConnect v1 to the LUNC Dash
   app's OWN bridge. LUNC Dash is a standalone wallet app (Android
   package com.luncdash.wallet) holding its own keys \u2014 NOT a
   Station front-end (Tom's correction, Nov 10: "Not Station.").
   It does not speak WalletConnect v2; it speaks legacy WC v1 over
   its own bridge, https://walletconnect.luncdash.com \u2014 the exact
   stack luncback.com's wallet layer runs (the cosmes-based
   LuncDashController vendored in this project's FRG app): bridge
   session cached under cosmes' own LUNC Dash key, pairing URI
   handed to this page's pair box instead of a navigation. The
   client library is @walletconnect/legacy-client from esm.sh,
   loaded lazily on first use. Phone handoff follows the pairing-
   sheet pattern the CL8Y ecosystem documents for LUNC Dash
   ("Open {wallet}" + "Copy pairing link"): the pair box carries
   the raw wc: URI, a QR of it, an OPEN LUNCDASH button and a
   COPY LINK button for the app's own WalletConnect scanner. The
   OPEN button hands the URI DIRECTLY to the app — the cosmes
   luncdash://wallet_connect deep-link scheme, package-pinned to
   com.luncdash.wallet via an Android intent:// on Android
   (Tom, Nov 10: "It has to open directly to the app wallet not
   the web page" — an earlier build opened the luncdash.com
   walletconnect web route, a dead page; that route is gone).
   Read-only: only the session's accounts are read \u2014 no request
   is ever sent to the wallet. */
const GD_DASH_WC_KEY = 'cosmes.wallet.luncdash.wcSession';
let gdDashWcPromise = null;
function gdDashLoadLegacyClient(){
  if (!gdDashWcPromise){
    gdDashWcPromise = import('https://esm.sh/@walletconnect/client@1.8.0?bundle')
      .then(m => m.default || m.WalletConnect || m)
      .catch(err => { gdDashWcPromise = null; throw err; });
  }
  return gdDashWcPromise;
}
/* pair-box extras used ONLY by the LUNCDash pairing sheet (QR +
   OPEN/COPY actions). Galaxy's showPairBox never reveals them and
   every hide path turns them back off. */
let gdDashQrPromise = null;
function gdDashRenderQr(uri){
  const cv = $('nftPairQr');
  if (!cv) return;
  if (!gdDashQrPromise){
    gdDashQrPromise = import('https://esm.sh/qrcode@1.5.4?bundle')
      .then(m => m.default || m)
      .catch(err => { gdDashQrPromise = null; throw err; });
  }
  gdDashQrPromise.then(QR => {
    if (!QR || typeof QR.toCanvas !== 'function') return;
    QR.toCanvas(cv, uri, { width: 180, margin: 1 }, err => { if (!err) cv.style.display = 'block'; });
  }).catch(() => { /* QR is a bonus \u2014 the raw link + COPY LINK still work */ });
}
/* The LUNCDash app's own deep link — the cosmes LUNC Dash scheme
   (CL8Y's production Terra Classic apps ship this exact builder,
   walletConnectPairing.ts: "Cosmes LUNC Dash scheme — do not
   invent a second one"):
     luncdash://wallet_connect?payload%3D<uri-encoded wc: URI>
   On Android the OPEN button wraps the same link in a
   package-pinned intent:// so Chrome hands it to
   com.luncdash.wallet itself and can never fall back to a
   browser or a website; everywhere else the raw scheme link is
   used. No luncdash.com route anywhere in this row. */
function gdLuncDashDeepLink(uri){
  return 'luncdash://wallet_connect?' + encodeURIComponent('payload=' + encodeURIComponent(uri));
}
function gdLuncDashOpenHref(uri){
  if (typeof gdIsMobileUA !== 'undefined' && gdIsMobileUA && /Android/i.test(navigator.userAgent || ''))
    return 'intent://wallet_connect?' + encodeURIComponent('payload=' + encodeURIComponent(uri)) + '#Intent;scheme=luncdash;package=com.luncdash.wallet;end;';
  return gdLuncDashDeepLink(uri);
}
function gdPairExtras(on, uri){
  const acts = $('nftPairActs');
  if (acts) acts.style.display = on ? 'flex' : 'none';
  const cv = $('nftPairQr');
  if (cv && !on) cv.style.display = 'none';
  if (on && uri){
    const a = $('nftPairOpen');
    if (a) a.href = gdLuncDashOpenHref(uri);
    gdDashRenderQr(uri);
  }
}
function showDashPairBox(uri){
  showPairBox(uri);
  gdPairExtras(true, uri);
}
let gdDashBusy = false;
function gdLuncDashConnect(){
  if (gdDashBusy) return Promise.resolve(false);
  gdDashBusy = true;
  gdKitHint('Opening LUNCDash\u2026 getting a pairing link from the LUNCDash WalletConnect bridge.');
  return gdDashLoadLegacyClient().then(WC => {
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem(GD_DASH_WC_KEY) || 'null'); } catch (e) {}
    const wc = new WC({ bridge: 'https://walletconnect.luncdash.com', qrcode: false, session: cached || undefined });
    fa2DashWc = wc;
    return new Promise((resolve) => {
      let settled = false;
      const done = (ok, val) => { if (!settled){ settled = true; gdDashBusy = false; resolve(ok ? val : false); } };
      wc.on('session_update', (_err, payload) => {
        const acc = payload && payload.params && payload.params[0] && payload.params[0].accounts;
        if (acc && acc[0]){
          try { localStorage.setItem(GD_DASH_WC_KEY, JSON.stringify(wc.session)); } catch (e) {}
          done(true, acc[0]);
        }
      });
      wc.on('disconnect', () => {
        try { localStorage.removeItem(GD_DASH_WC_KEY); } catch (e) {}
        gdShowPairFail('LUNCDash closed the WalletConnect session before an address came back \u2014 nothing connected. Tap CONNECT LUNCDASH to try again.');
        done(false);
      });
      if (wc.connected && cached && cached.accounts && cached.accounts[0]){
        try { localStorage.setItem(GD_DASH_WC_KEY, JSON.stringify(wc.session)); } catch (e) {}
        done(true, cached.accounts[0]);
        return;
      }
      if (wc.connected){ try { wc.killSession(); } catch (e) {} }
      wc.createSession().then(() => {
        const uri = wc.uri;
        if (!uri) throw new Error('no pairing URI');
        showDashPairBox(uri);
        gdKitHint(gdIsMobileUA
          ? 'Tap OPEN LUNCDASH below \u2014 the LUNCDash app opens with this connection; approve it there. If the app doesn\u2019t open, tap COPY LINK and paste it into LUNCDash\u2019s WalletConnect scanner.'
          : 'Scan the QR code with the LUNCDash app\u2019s WalletConnect scanner \u2014 or copy the pairing link into it. Approve in the app and your LP position loads here.');
        wc.on('connect', (err, payload) => {
          if (err){ gdShowPairFail('LUNCDash declined the connection \u2014 nothing connected. Tap CONNECT LUNCDASH to try again.'); done(false); return; }
          const acc = (payload && payload.params && payload.params[0] && payload.params[0].accounts) || wc.accounts || [];
          if (!acc[0]){ gdShowPairFail('LUNCDash connected but returned no Terra Classic address \u2014 nothing connected.'); done(false); return; }
          try { localStorage.setItem(GD_DASH_WC_KEY, JSON.stringify(wc.session)); } catch (e) {}
          done(true, acc[0]);
        });
      }).catch(err => {
        gdShowPairFail("The LUNCDash WalletConnect bridge didn\u2019t answer" + (err && err.message ? ': ' + String(err.message).slice(0, 90) : '') + ' \u2014 nothing connected. Tap CONNECT LUNCDASH to try again.');
        done(false);
      });
    }).then(addr => addr ? gdKitApplyAddress(addr, 'luncdash') : false);
  }).catch(err => {
    gdDashBusy = false;
    gdShowPairFail("The WalletConnect library couldn\u2019t load" + (err && err.message ? ': ' + String(err.message).slice(0, 90) : '') + ' \u2014 nothing connected. Tap CONNECT LUNCDASH to try again.');
    return false;
  });
}
/* returning visit: if a LUNCDash session was approved earlier and
   is still cached, adopt its address quietly (the cosmes restore
   pattern \u2014 nothing loads when no session is cached). */
function gdLuncDashRestore(){
  if (typeof gdWalletVia !== 'undefined' && gdWalletVia) return;
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(GD_DASH_WC_KEY) || 'null'); } catch (e) {}
  if (!cached || !cached.accounts || !cached.accounts[0]) return;
  gdDashLoadLegacyClient().then(WC => {
    if (gdWalletVia) return;
    const wc = new WC({ bridge: 'https://walletconnect.luncdash.com', qrcode: false, session: cached });
    fa2DashWc = wc;
    if (wc.connected && wc.accounts && wc.accounts[0]) gdKitApplyAddress(wc.accounts[0], 'luncdash');
  }).catch(() => { /* a stale session restores nothing; the row still works */ });
}
/* ---- the chain definition: the LNC app's chainDef.js, verbatim
   (LCD/RPC inlined from its config.js — the publicnode endpoints).
   Columbus-5 is not in the upstream chain-registry package
   CosmosKit consumes, so the app ships its own Chain + AssetList.
   (Ported from LUNC Grand Prix, which ported it from the LNC app.) */
const TERRA_CLASSIC_CHAIN = {
  $schema: '../chain.schema.json',
  chain_name: 'terraclassic',
  status: 'live',
  network_type: 'mainnet',
  pretty_name: 'Terra Classic',
  chain_id: 'columbus-5',
  bech32_prefix: 'terra',
  daemon_name: 'terrad',
  node_home: '$HOME/.terra',
  slip44: 330,
  fees: {
    fee_tokens: [
      { denom: 'uluna', fixed_min_gas_price: 0.15, low_gas_price: 0.15, average_gas_price: 0.15, high_gas_price: 0.15 },
    ],
  },
  staking: { staking_tokens: [{ denom: 'uluna' }] },
  codebase: { git_repo: 'https://github.com/classic-terra/core', recommended_version: 'v4.1.1', compatible_versions: ['v4.1.1'] },
  apis: {
    rpc: [{ address: 'https://terra-classic-rpc.publicnode.com', provider: 'PublicNode' }],
    rest: [{ address: 'https://terra-classic-lcd.publicnode.com', provider: 'PublicNode' }],
    grpc: [],
  },
  explorers: [{ kind: 'Terra Finder', url: 'https://finder.terraclassic.community/mainnet', tx_page: 'https://finder.terraclassic.community/mainnet/tx/${txHash}' }],
};
const TERRA_CLASSIC_ASSETS = {
  $schema: '../assetlist.schema.json',
  chain_name: 'terraclassic',
  assets: [
    {
      description: 'The native staking and gas token of Terra Classic.',
      denom_units: [
        { denom: 'uluna', exponent: 0 },
        { denom: 'luna', exponent: 6 },
      ],
      base: 'uluna',
      name: 'Terra Luna Classic',
      display: 'luna',
      symbol: 'LUNC',
      logo_URIs: { png: 'https://raw.githubusercontent.com/cosmos/chain-registry/master/terraclassic/images/lunc.png' },
      coingecko_id: 'terra-luna',
    },
  ],
};

/* ---- the custom Galaxy Station WalletConnect wallet: the LNC
   app's wallets.js, ported near-verbatim (the base classes arrive
   with the lazily loaded @cosmos-kit/walletconnect bundle, so the
   classes are built by this factory at load time). Galaxy Station
   is not listed in the WalletConnect explorer registry, so no
   upstream CosmosKit package exists for it; in its in-app browser
   it injects window.station, covered by the Station entry — this
   entry adds the standard pairing flow for other browsers. */
/* Galaxy Station's genuine logo — the favicon its own site
   serves; the wallet info below carries it, and the wallet-select
   modal's Galaxy row shows the same art. */
const GALAXY_STATION_LOGO = 'https://station.terraclassic.community/favicon.svg';
function galaxyKitFrom(wc){
  /* Galaxy Station has no WalletConnect Explorer listing (no
     listing ID), so WCClient's Explorer lookup leaves wcCloudInfo
     undefined and initAppUrl() throws before it can fall back to
     the registry `mobile` links below — leaving redirect
     permanently false and the modal stuck on the QR view. Seed an
     empty wcCloudInfo so the fallback is reached (the same
     pattern @cosmos-kit/keplr-mobile uses). */
  class GalaxyClient extends wc.WCClient {
    async initWCCloudInfo() {
      this.wcCloudInfo = { mobile: {} };
    }
  }
  const galaxyStationInfo = {
    name: 'galaxy-station',
    prettyName: 'Galaxy Station',
    logo: GALAXY_STATION_LOGO,
    mode: 'wallet-connect',
    mobileDisabled: false,
    rejectMessage: {
      source: 'Request rejected',
    },
    downloads: [
      {
        link: 'https://station.terraclassic.community',
      },
    ],
    supportedChains: ['terraclassic'],
    walletconnect: {
      name: 'Galaxy Station',
      /* Galaxy Station returns base64-encoded pubkeys; with the
         client default ('hex') account decoding after approval
         would be wrong. */
      encoding: 'base64',
      mobile: {
        /* Real app links, proven in the FRG app — NOT the project
           website. Android goes through the Hexxagon intent link;
           iOS only answers to its native scheme (the HTTPS site
           just loads the web dashboard and strands the user). */
        native: {
          ios: 'galaxystation:',
          android: 'https://station.hexxagon.io/wcV2',
        },
      },
      /* Composes the pairing deep link from the native app URL +
         the WalletConnect URI, modeled on @cosmos-kit/keplr-mobile:
           iOS:     galaxystation://wcV2?<encoded wc uri>
           Android: https://station.hexxagon.io/wcV2?<encoded wc uri>
                    #Intent;package=io.hexxagon.station;scheme=galaxystation;end; */
      formatNativeUrl: (appUrl, wcUri, os, _name) => {
        const encodedWcUrl = encodeURIComponent(wcUri);
        switch (os) {
          case 'ios':
            return `galaxystation://wcV2?${encodedWcUrl}`;
          case 'android':
            return `${appUrl}?${encodedWcUrl}#Intent;package=io.hexxagon.station;scheme=galaxystation;end;`;
          default:
            return `galaxystation://wcV2?${encodedWcUrl}`;
        }
      },
    },
  };
  class ChainGalaxyStation extends wc.ChainWC {
    constructor(walletInfo, chainInfo) {
      super(walletInfo, chainInfo, GalaxyClient);
    }
  }
  class GalaxyStationWallet extends wc.WCWallet {
    constructor(walletInfo) {
      super(walletInfo, ChainGalaxyStation, GalaxyClient);
    }
  }
  return { GalaxyClient, ChainGalaxyStation, GalaxyStationWallet, galaxyStationInfo };
}

/* ---- the CosmosKit libraries, loaded lazily as ES modules from
   esm.sh (plain, non-bundled entry points — the ?bundle build of
   @cosmos-kit/keplr fails to resolve on esm.sh; the plain entries
   resolve their own dependency graph and were smoke-verified on
   2026-10-28). Nothing is fetched until a connect or a restore
   actually needs the stack, and a load failure is said out loud
   with the paste fallback left standing. The Buffer shim comes
   first (the LNC app's polyfills.js does the same): WCClient
   decodes account pubkeys with the global Buffer. */
const KIT_PROJECT_ID = '7e363f1ed5d676ecc4ae2d40c5b83fbf';   /* the Reown project id the owner's other apps use */
const KIT_CHAIN_NAME = 'terraclassic';   /* CosmosKit lookup key (chainDef chain_name) */
const GD_GAS_PRICE = 28.325;   /* uluna per gas unit (kit signer options + the withdraw execute) */
/* fee buffer (2026-12-30): a node's required fee is ceil(gas x min
   gas price) — a fee computed at exactly that line can land 1 uluna
   short and be rejected at broadcast (observed live on the Tom &
   Jerry airdrop page: code 13, short by exactly 1 uluna), and any
   gas-price wobble breaks it the same way. Every explicit fee in
   this kit is therefore bumped x1.05 and rounded UP to the next
   whole LUNC (lpBufferedFeeAmount). 'auto' fees are priced off
   GD_FEE_GAS_PRICE (the same +5%) at the signing client instead —
   cosmjs already ceils its 'auto' fee math, the bump covers the
   price side. */
const GD_FEE_GAS_PRICE = (GD_GAS_PRICE * 1.05).toFixed(5);
function lpBufferedFeeAmount(gas){
  const base = Math.ceil(Number(gas) * GD_GAS_PRICE);
  return String(Math.ceil(base * 1.05 / 1000000) * 1000000);
}

const KIT_APP_URL = 'https://frg-fight-club.vercel.app/lp-withdraw/';
const GX_APP_NAME = 'Garuda Claim — LUNC Dev Studio';   /* metadata name for the cosmes-pattern Galaxy module below */
const KIT_URLS = {
  buffer: 'https://esm.sh/buffer@6.0.3?bundle',
  core: 'https://esm.sh/@cosmos-kit/core@2.18.1',
  keplr: 'https://esm.sh/@cosmos-kit/keplr@2.17.1',
  station: 'https://esm.sh/@cosmos-kit/station@2.15.1',
  walletconnect: 'https://esm.sh/@cosmos-kit/walletconnect@2.15.1',
  stargate: 'https://esm.sh/@cosmjs/stargate@0.33.1?bundle',
};
let kitTestHook = null;   /* headless hook only — { manager } or { libs } (or the libs themselves); never set in play */
let kitLibsCache = null;
let kitLibsPromise = null;
function kitHook(){
  if (kitTestHook) return kitTestHook;
  return null;
}
function normalizeKitLibs(libs){
  if (!libs || !libs.core || !libs.core.WalletManager || !libs.keplr || !libs.station || !libs.walletconnect)
    throw new Error('the CosmosKit libraries loaded incomplete');
  if (!libs.cosmjs || !libs.cosmjs.SigningStargateClient || !libs.cosmjs.GasPrice)
    throw new Error('the signing library loaded incomplete');
  const out = {
    core: libs.core, keplr: libs.keplr, station: libs.station, walletconnect: libs.walletconnect,
    cosmjs: libs.cosmjs, galaxy: galaxyKitFrom(libs.walletconnect),
    chain: TERRA_CLASSIC_CHAIN, assets: TERRA_CLASSIC_ASSETS,
  };
  kitLibsCache = out;
  return out;
}
function loadKitLibs(){
  if (kitLibsCache) return Promise.resolve(kitLibsCache);
  const hook = kitHook();
  const hookLibs = hook && (hook.libs || (hook.core ? hook : null));
  if (hookLibs)
    return Promise.resolve().then(() => (typeof hookLibs === 'function' ? hookLibs() : hookLibs))
      .then(raw => (raw && raw.galaxy) ? raw : normalizeGdKitLibs(raw));
  if (!kitLibsPromise){
    kitLibsPromise = Promise.resolve()
      .then(() => import(KIT_URLS.buffer))
      .then(bm => {
        if (typeof globalThis !== 'undefined' && !globalThis.Buffer && bm && bm.Buffer) globalThis.Buffer = bm.Buffer;
        if (typeof window !== 'undefined' && !window.global) window.global = window;
      })
      .then(() => Promise.all([import(KIT_URLS.core), import(KIT_URLS.keplr), import(KIT_URLS.station), import(KIT_URLS.walletconnect), import(KIT_URLS.stargate)]))
      .then(([core, keplr, station, walletconnect, stargate]) => normalizeKitLibs({
        core, keplr, station, walletconnect,
        cosmjs: { SigningStargateClient: stargate && stargate.SigningStargateClient, GasPrice: stargate && stargate.GasPrice },
      }))
      .catch(err => { kitLibsPromise = null; throw err; });
  }
  return kitLibsPromise;
}

/* ---- the WalletManager: the LNC app's ChainProvider wiring
   (wallets = keplr group + station group + the custom Galaxy
   wallet; the same sign-client options, with this game's name
   and URL; signer gas price at the game's buy rate — the
   reference sets signingCosmwasm only, the game adds
   signingStargate at the same price because its one signature is
   a stargate MsgSend). onMounted runs un-awaited: it initializes
   every WalletConnect client (network work) before it restores
   stored accounts, and a connect must not queue behind that — a
   chain wallet's own connect() initializes its client itself.
   The restore path awaits it under a ceiling instead. */
let kitManager = null;
let kitMountedPromise = null;
function kitNoopActions(){
  return { viewOpen(){}, viewWalletRepo(){}, data(){}, state(){}, message(){}, clientState(){}, clientMessage(){}, render(){} };
}
function ensureKitManager(){
  if (kitManager) return Promise.resolve(kitManager);
  const hook = kitHook();
  if (hook && hook.manager){
    kitManager = hook.manager;
    kitMountedPromise = Promise.resolve().then(() => (kitManager.onMounted ? kitManager.onMounted() : undefined)).catch(() => {});
    kitMountedPromise.then(() => { gdKitAdopt(); });
    return Promise.resolve(kitManager);
  }
  return loadKitLibs().then(kit => {
    const wallets = [...kit.keplr.wallets, ...kit.station.wallets,
      new kit.galaxy.GalaxyStationWallet(kit.galaxy.galaxyStationInfo)];
    const wm = new kit.core.WalletManager(
      [kit.chain], wallets, new kit.core.Logger('WARN'), false, true, undefined,
      [kit.assets], 'icns',
      { signClient: { projectId: KIT_PROJECT_ID, metadata: {
          name: 'FRG-LUNC LP Withdraw', description: 'Withdraw FRG-LUNC LP from the Terraswap pool — your wallet signs.', url: KIT_APP_URL, icons: [],
          redirect: { native: KIT_APP_URL, universal: KIT_APP_URL } } } },
      { signingCosmwasm: () => ({ gasPrice: kit.cosmjs.GasPrice.fromString(GD_GAS_PRICE + 'uluna') }),
        signingStargate: () => ({ gasPrice: kit.cosmjs.GasPrice.fromString(GD_GAS_PRICE + 'uluna') }) },
      undefined, undefined);
    try {
      const acts = kitNoopActions();
      wm.setActions(acts);
      (wm.walletRepos || []).forEach(repo => {
        if (repo.setActions) repo.setActions(acts);
        (repo.wallets || []).forEach(w => { if (w.setActions) w.setActions(acts); });
      });
      (wm.mainWallets || []).forEach(w => { if (w.setActions) w.setActions(acts); });
    } catch (e) {}
    kitManager = wm;
    kitMountedPromise = Promise.resolve().then(() => wm.onMounted()).catch(() => {});
    /* backstop: when the mount (and its stored-account restore)
       finishes — whenever that is — adopt whatever it found */
    kitMountedPromise.then(() => { gdKitAdopt(); });
    return wm;
  });
}

/* while a WalletConnect pairing waits, the client holds the
   pairing URI (client.qrUrl). On a phone the client redirects
   into the wallet app itself (client.redirect) and no box is
   needed; anywhere else the box offers the raw link for the
   wallet's own WalletConnect scanner — the honest desktop path
   now that the generic modal is gone. */
function watchPairing(cw, pretty){
  let stopped = false, timer = null;
  const tick = () => {
    if (stopped) return;
    try {
      const client = cw.client;
      const uri = client && client.qrUrl && client.qrUrl.data;
      if (uri && !(client && client.redirect)){
        showPairBox(uri);
        gdKitHint('Approve the connection in ' + pretty + ' — or paste the pairing link shown below into its WalletConnect scanner.');
      }
    } catch (e) {}
    if (!stopped) timer = setTimeout(tick, 500);
  };
  timer = setTimeout(tick, 600);
  return { stop(){ stopped = true; if (timer) clearTimeout(timer); } };
}

/* ---- connect ---- */
function injectedKeplr(){ try { return (typeof window !== 'undefined' && window.keplr) || null; } catch (e) { return null; } }
function injectedStation(){ try { return (typeof window !== 'undefined' && window.station) || null; } catch (e) { return null; } }
const KIT_ENTRIES = [
  { id: 'keplr', label: 'Keplr', resolve(){ return injectedKeplr() ? 'keplr-extension' : 'keplr-mobile'; } },
  { id: 'galaxy', label: 'Galaxy Station', resolve(){ return 'galaxy-station'; } },
  { id: 'station', label: 'LUNCDash', resolve(){ return injectedStation() ? 'station-extension' : null; } },
];
function kitEntry(id){ for (const e of KIT_ENTRIES) if (e.id === id) return e; return null; }
function kitFailLine(cw, pretty){
  if (cw && cw.isWalletNotExist)
    return pretty + " isn't available in this browser — open this page inside the " + pretty + ' app, or pick another wallet.';
  if (cw && cw.isWalletRejected)
    return 'Connection rejected in ' + pretty + ' — nothing connected. Tap its connect button to try again.';
  const msg = cw && cw.message ? String(cw.message) : '';
  return pretty + " couldn't connect" + (msg ? ': ' + msg.slice(0, 90) : '') + ' — nothing connected. Tap its connect button to try again.';
}
let kitConnecting = '';
function kitConnect(entryId, opts){
  const quiet = !!(opts && opts.quiet);
  const entry = kitEntry(entryId);
  if (!entry || kitConnecting) return Promise.resolve(false);
  const walletName = entry.resolve();
  if (!walletName){
    if (entryId === 'station' && !quiet && typeof gdLuncDashConnect === 'function')
      return gdLuncDashConnect();
    if (!quiet)
      gdShowPairFail(entry.label + ' only connects inside the ' + entry.label + " app's own browser — open this page there, or pick another wallet.");
    return Promise.resolve(false);
  }
  kitConnecting = entryId;
  /* (no wallet-picker modal in Garuda Dash 2014 the panel rows ARE the picker) */
  if (!quiet) gdKitHint('Opening ' + entry.label + '…');
  return ensureKitManager()
    .then(wm => {
      const cw = wm.getChainWallet(KIT_CHAIN_NAME, walletName);
      if (!cw) throw new Error('the ' + entry.label + ' wallet is not registered');
      const pretty = cw.walletPrettyName || entry.label;
      if (!quiet) gdKitHint('Approve the connection in ' + pretty + ' — then come back to this page…');
      const watch = watchPairing(cw, pretty);
      return Promise.resolve().then(() => cw.connect())
        .then(() => { watch.stop(); return { cw, pretty }; })
        .catch(err => { watch.stop(); throw err; });
    })
    .then(({ cw, pretty }) => {
      kitConnecting = '';
      hidePairBox();
      if (cw.isWalletConnected && cw.address){
        kitChainWallet = cw; kitWalletName = walletName; kitPrettyName = pretty;
        return gdKitApplyAddress(cw.address, entryId);
      }
      if (!quiet) gdShowPairFail(kitFailLine(cw, pretty));
      return false;
    })
    .catch(err => {
      kitConnecting = '';
      hidePairBox();
      console.log('[gd-nft] ' + entry.label + ' connect failed: ' + (err && err.message));
      if (!quiet)
        gdShowPairFail(entry.label + " couldn't connect" + (err && err.message ? ': ' + String(err.message).slice(0, 90) : '') + ' — nothing connected. Tap its connect button to try again.');
      return false;
    });
}
/* DISCONNECT tears the CosmosKit session down too (best effort —
   exported for the page glue; the panel itself has no disconnect
   button, matching the Keplr row's behavior). */
function kitDisconnect(){
  const cw = kitChainWallet;
  kitChainWallet = null; kitWalletName = ''; kitPrettyName = '';
  if (cw && typeof cw.disconnect === 'function')
    return Promise.resolve().then(() => cw.disconnect()).catch(() => {});
  return Promise.resolve();
}

/* ---- session restore: on load and on pageshow, adopt a live
   CosmosKit session silently. Detection first: CosmosKit keeps
   the current wallet under its own localStorage key (and the WC
   sign clients theirs under wc@2:*) — with neither present and
   no test hook injected there is nothing to restore and the
   stack is not even loaded. */
const KIT_WALLET_NAMES = ['keplr-extension', 'keplr-mobile', 'station-extension'];   /* 'galaxy-station' removed 2026-12-30: Galaxy runs on the cosmes-pattern gx module below, never the CosmosKit WC path (broken at sign time) */
function kitHasStoredState(){
  try {
    if (localStorage.getItem('cosmos-kit@2:core//current-wallet')) return true;
  } catch (e) {}
  try {
    if (typeof localStorage.key === 'function' && typeof localStorage.length === 'number'){
      for (let i = 0; i < localStorage.length; i++){
        const k = localStorage.key(i);
        if (k && (k.indexOf('wc@2:') === 0 || k.indexOf('cosmos-kit@2:') === 0)) return true;
      }
    }
  } catch (e) {}
  return false;
}
function kitScanAdopt(){
  if (!kitManager || gdWalletVia) return false;
  for (const name of KIT_WALLET_NAMES){
    let cw = null;
    try { cw = kitManager.getChainWallet(KIT_CHAIN_NAME, name); } catch (e) {}
    if (cw && cw.isWalletConnected && cw.address && gdValidAddr(cw.address)){
      kitChainWallet = cw; kitWalletName = name; kitPrettyName = cw.walletPrettyName || name;
      gdKitApplyAddress(cw.address, name === 'galaxy-station' ? 'galaxy' : 'station');
      return true;
    }
  }
  return false;
}
let kitAdopting = false;
function kitRestoreSession(){
  if (kitAdopting) return Promise.resolve(false);
  if (gdWalletVia) return Promise.resolve(true);
  if (!kitHook() && !kitHasStoredState()) return Promise.resolve(false);
  kitAdopting = true;
  return ensureKitManager()
    .then(() => Promise.race([kitMountedPromise || Promise.resolve(), new Promise(r => setTimeout(r, 6000))]))
    .then(() => kitScanAdopt())
    .catch(err => { console.log('[gd-nft] CosmosKit restore skipped: ' + (err && err.message)); return false; })
    .then(ok => { kitAdopting = false; return ok; });
}
/* boot: restore first; with a stored address inside a wallet's own
   browser, quietly upgrade the read-only restore to a live session
   with that wallet (the behavior the injected-Keplr boot had). */
function kitBootFlow(){
  return kitRestoreSession().then(() => {
    if (gdWalletVia || !gdWallet || gdWalletConnected) return;
    if (injectedStation()) kitConnect('station', { quiet: true });
  });
}
/* coming back to the page re-runs the stored-session check — the
   return path matters: approving in the wallet app backgrounds
   this page, and the session can land in CosmosKit's store while
   this page's own connect promise never resolves */
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function')
  window.addEventListener('pageshow', () => { kitRestoreSession(); });
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function')
  document.addEventListener('visibilitychange', () => {
    const vis = document.visibilityState ? document.visibilityState === 'visible' : !document.hidden;
    if (vis) kitRestoreSession();
  });


/* boot the stored-session restore for the two new rows (no-op
   without stored WC state — see kitRestoreSession). */
try { kitBootFlow(); } catch (e) {}
try { gdLuncDashRestore(); } catch (e) {}


/* ================= LP — withdraw execute (ffb-approve pattern) =================
   Keplr / Galaxy: the chain wallet's offline signer +
   SigningCosmWasmClient.execute with an 'auto' fee (simulation
   sets it). LUNCDash: an amino signer over the retained
   WalletConnect connector (terra_signAmino) and an explicit fee,
   then broadcast. The message is a CW20 send of LP tokens to the
   pair with the withdraw_liquidity hook — the pair pays the FRG +
   LUNC back to the sender. No funds ride on the execute itself, so
   it pays no burn tax; gas is set generously (600k) because a
   withdraw does two payouts. */
let lpCwPromise = null;
function lpLoadCw(){
  if (!lpCwPromise){
    lpCwPromise = import('https://esm.sh/@cosmjs/cosmwasm-stargate@0.33.1?bundle')
      .catch(err => { lpCwPromise = null; throw err; });
  }
  return lpCwPromise;
}
async function lpWithdraw(amountRaw) {
  if (!gdWalletConnected || !gdWallet) throw new Error('Connect your wallet first.');
  const amt = String(amountRaw || '');
  if (!/^[0-9]+$/.test(amt) || BigInt(amt) <= 0n) throw new Error('Enter an LP amount first.');
  const hook = btoa(unescape(encodeURIComponent(JSON.stringify({ withdraw_liquidity: {} }))));
  const execMsg = { send: { contract: LP_PAIR, amount: amt, msg: hook } };
  const cw = await lpLoadCw();
  const libs = await loadKitLibs();
  const gasPrice = libs.cosmjs.GasPrice.fromString(GD_GAS_PRICE + 'uluna');
  if (gdWalletVia === 'luncdash' || (gdWalletVia === 'station' && !kitChainWallet)) {
    const wc = fa2DashWc;
    if (!wc || !wc.connected) throw new Error('LUNCDash session is not live — tap CONNECT LUNCDASH again.');
    const accJ = await fetch(GD_LCD + '/cosmos/auth/v1beta1/accounts/' + gdWallet).then(r => r.json()).catch(() => null);
    const pubKey = accJ && accJ.account && accJ.account.pub_key;
    if (!pubKey || !pubKey.key) throw new Error('This wallet has no on-chain account yet — it needs a first transaction before it can sign.');
    const dashSigner = {
      getAccounts: async () => [{ address: gdWallet, algo: 'secp256k1', pubkey: Uint8Array.from(atob(pubKey.key), c => c.charCodeAt(0)) }],
      signAmino: async (signerAddress, signDoc) => {
        if (signerAddress !== gdWallet) throw new Error('LUNCDash signer address mismatch.');
        if (/Android|iPhone|iPad/i.test(navigator.userAgent)) { try { window.location.href = gdLuncDashOpenHref(); } catch (e) {} }
        const res = await Promise.race([
          wc.sendCustomRequest({ id: Math.floor(Math.random() * 1e9), jsonrpc: '2.0', method: 'terra_signAmino', params: [signDoc] }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('LUNCDash sign timed out after 120 seconds — nothing was sent.')), 120000)),
        ]);
        const r0 = Array.isArray(res) ? res[0] : res;
        if (!r0 || !r0.signed || !r0.signature) throw new Error('LUNCDash did not return a signature — nothing was sent.');
        return { signed: r0.signed, signature: r0.signature };
      },
    };
    const gas = 600000;
    const fee = { amount: [{ denom: 'uluna', amount: lpBufferedFeeAmount(gas) }], gas: String(gas) };
    const msg = { typeUrl: '/cosmwasm.wasm.v1.MsgExecuteContract',
      value: { sender: gdWallet, contract: LP_TOKEN, msg: new TextEncoder().encode(JSON.stringify(execMsg)), funds: [] } };
    const signing = await cw.SigningCosmWasmClient.connectWithSigner(GD_RPC, dashSigner, { gasPrice });
    const delivered = await signing.signAndBroadcast(gdWallet, [msg], fee, '');
    if (delivered.code) throw new Error('Withdraw failed on-chain (code ' + delivered.code + ').');
    return { transactionHash: delivered.transactionHash };
  }
  let signer = null;
  if (gdWalletVia === 'keplr') {
    if (!window.keplr) throw new Error('Keplr is not available in this browser.');
    await window.keplr.enable(GD_CHAIN_ID);
    signer = window.keplr.getOfflineSigner(GD_CHAIN_ID);
  } else if (gdWalletVia === 'galaxy') {
    signer = await gxGetSigner();
  } else if (kitChainWallet) {
    const cwlt = kitChainWallet;
    if (typeof cwlt.initOfflineSigner === 'function') { try { await cwlt.initOfflineSigner('direct'); } catch (e) {} }
    signer = cwlt.offlineSigner || (cwlt.client && typeof cwlt.client.getOfflineSigner === 'function' ? await cwlt.client.getOfflineSigner(GD_CHAIN_ID) : null);
    if (!signer) throw new Error('This wallet cannot sign here — try Keplr or LUNCDash.');
  }
  if (!signer) throw new Error('No signer available — connect Keplr, Galaxy Station or LUNCDash.');
  const client = await cw.SigningCosmWasmClient.connectWithSigner(GD_RPC, signer, { gasPrice: libs.cosmjs.GasPrice.fromString(GD_FEE_GAS_PRICE + 'uluna') });
  const result = await client.execute(gdWallet, LP_TOKEN, execMsg, 'auto');
  return { transactionHash: result.transactionHash };
}

async function lpExecGeneric(contract, execMsgObj) {
  if (!gdWalletConnected || !gdWallet) throw new Error('Connect your wallet first.');
  if (!/^terra1[02-9ac-hj-np-z]{38,58}$/.test(String(contract || ''))) throw new Error('That contract address does not look right.');
  const execMsg = execMsgObj;
  const cw = await lpLoadCw();
  const libs = await loadKitLibs();
  const gasPrice = libs.cosmjs.GasPrice.fromString(GD_GAS_PRICE + 'uluna');
  if (gdWalletVia === 'luncdash' || (gdWalletVia === 'station' && !kitChainWallet)) {
    const wc = fa2DashWc;
    if (!wc || !wc.connected) throw new Error('LUNCDash session is not live — tap CONNECT LUNCDASH again.');
    const accJ = await fetch(GD_LCD + '/cosmos/auth/v1beta1/accounts/' + gdWallet).then(r => r.json()).catch(() => null);
    const pubKey = accJ && accJ.account && accJ.account.pub_key;
    if (!pubKey || !pubKey.key) throw new Error('This wallet has no on-chain account yet — it needs a first transaction before it can sign.');
    const dashSigner = {
      getAccounts: async () => [{ address: gdWallet, algo: 'secp256k1', pubkey: Uint8Array.from(atob(pubKey.key), c => c.charCodeAt(0)) }],
      signAmino: async (signerAddress, signDoc) => {
        if (signerAddress !== gdWallet) throw new Error('LUNCDash signer address mismatch.');
        if (/Android|iPhone|iPad/i.test(navigator.userAgent)) { try { window.location.href = gdLuncDashOpenHref(); } catch (e) {} }
        const res = await Promise.race([
          wc.sendCustomRequest({ id: Math.floor(Math.random() * 1e9), jsonrpc: '2.0', method: 'terra_signAmino', params: [signDoc] }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('LUNCDash sign timed out after 120 seconds — nothing was sent.')), 120000)),
        ]);
        const r0 = Array.isArray(res) ? res[0] : res;
        if (!r0 || !r0.signed || !r0.signature) throw new Error('LUNCDash did not return a signature — nothing was sent.');
        return { signed: r0.signed, signature: r0.signature };
      },
    };
    const gas = 600000;
    const fee = { amount: [{ denom: 'uluna', amount: lpBufferedFeeAmount(gas) }], gas: String(gas) };
    const msg = { typeUrl: '/cosmwasm.wasm.v1.MsgExecuteContract',
      value: { sender: gdWallet, contract: contract, msg: new TextEncoder().encode(JSON.stringify(execMsg)), funds: [] } };
    const signing = await cw.SigningCosmWasmClient.connectWithSigner(GD_RPC, dashSigner, { gasPrice });
    const delivered = await signing.signAndBroadcast(gdWallet, [msg], fee, '');
    if (delivered.code) throw new Error('Claim failed on-chain (code ' + delivered.code + ').');
    return { transactionHash: delivered.transactionHash };
  }
  let signer = null;
  if (gdWalletVia === 'keplr') {
    if (!window.keplr) throw new Error('Keplr is not available in this browser.');
    await window.keplr.enable(GD_CHAIN_ID);
    signer = window.keplr.getOfflineSigner(GD_CHAIN_ID);
  } else if (gdWalletVia === 'galaxy') {
    signer = await gxGetSigner();
  } else if (kitChainWallet) {
    const cwlt = kitChainWallet;
    if (typeof cwlt.initOfflineSigner === 'function') { try { await cwlt.initOfflineSigner('direct'); } catch (e) {} }
    signer = cwlt.offlineSigner || (cwlt.client && typeof cwlt.client.getOfflineSigner === 'function' ? await cwlt.client.getOfflineSigner(GD_CHAIN_ID) : null);
    if (!signer) throw new Error('This wallet cannot sign here — try Keplr or LUNCDash.');
  }
  if (!signer) throw new Error('No signer available — connect Keplr, Galaxy Station or LUNCDash.');
  const client = await cw.SigningCosmWasmClient.connectWithSigner(GD_RPC, signer, { gasPrice: libs.cosmjs.GasPrice.fromString(GD_FEE_GAS_PRICE + 'uluna') });
  const result = await client.execute(gdWallet, contract, execMsg, 'auto');
  return { transactionHash: result.transactionHash };
}

/* ============ LP — multi-message execute (unstake pattern) ============
   Same signer paths as lpExecGeneric, but broadcasts several
   MsgExecuteContract messages in ONE transaction. Needed for the
   Garuda unstake flow, which on-chain is always two messages in one
   tx: a GRDX increase_allowance (the pool pulls its 5 GRDX unstake
   fee during the call) followed by the pool's unstake message.
   dashGas: fixed gas for the LUNCDash amino path (no simulation
   there); the direct-signer path simulates with an 'auto' fee. */
async function lpExecMulti(list, dashGas) {
  if (!gdWalletConnected || !gdWallet) throw new Error('Connect your wallet first.');
  if (!Array.isArray(list) || !list.length) throw new Error('Nothing to send.');
  for (const it of list) {
    if (!it || !/^terra1[02-9ac-hj-np-z]{38,58}$/.test(String(it.contract || ''))) throw new Error('A contract address does not look right.');
    if (!it.msg || typeof it.msg !== 'object') throw new Error('A message does not look right.');
  }
  const cw = await lpLoadCw();
  const libs = await loadKitLibs();
  const gasPrice = libs.cosmjs.GasPrice.fromString(GD_GAS_PRICE + 'uluna');
  const encMsgs = list.map(it => ({ typeUrl: '/cosmwasm.wasm.v1.MsgExecuteContract',
    value: { sender: gdWallet, contract: it.contract, msg: new TextEncoder().encode(JSON.stringify(it.msg)), funds: [] } }));
  if (gdWalletVia === 'luncdash' || (gdWalletVia === 'station' && !kitChainWallet)) {
    const wc = fa2DashWc;
    if (!wc || !wc.connected) throw new Error('LUNCDash session is not live — tap CONNECT LUNCDASH again.');
    const accJ = await fetch(GD_LCD + '/cosmos/auth/v1beta1/accounts/' + gdWallet).then(r => r.json()).catch(() => null);
    const pubKey = accJ && accJ.account && accJ.account.pub_key;
    if (!pubKey || !pubKey.key) throw new Error('This wallet has no on-chain account yet — it needs a first transaction before it can sign.');
    const dashSigner = {
      getAccounts: async () => [{ address: gdWallet, algo: 'secp256k1', pubkey: Uint8Array.from(atob(pubKey.key), c => c.charCodeAt(0)) }],
      signAmino: async (signerAddress, signDoc) => {
        if (signerAddress !== gdWallet) throw new Error('LUNCDash signer address mismatch.');
        if (/Android|iPhone|iPad/i.test(navigator.userAgent)) { try { window.location.href = gdLuncDashOpenHref(); } catch (e) {} }
        const res = await Promise.race([
          wc.sendCustomRequest({ id: Math.floor(Math.random() * 1e9), jsonrpc: '2.0', method: 'terra_signAmino', params: [signDoc] }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('LUNCDash sign timed out after 120 seconds — nothing was sent.')), 120000)),
        ]);
        const r0 = Array.isArray(res) ? res[0] : res;
        if (!r0 || !r0.signed || !r0.signature) throw new Error('LUNCDash did not return a signature — nothing was sent.');
        return { signed: r0.signed, signature: r0.signature };
      },
    };
    const gas = Math.max(600000, Number(dashGas) || 1000000);
    const fee = { amount: [{ denom: 'uluna', amount: lpBufferedFeeAmount(gas) }], gas: String(gas) };
    const signing = await cw.SigningCosmWasmClient.connectWithSigner(GD_RPC, dashSigner, { gasPrice });
    const delivered = await signing.signAndBroadcast(gdWallet, encMsgs, fee, '');
    if (delivered.code) throw new Error('Transaction failed on-chain (code ' + delivered.code + ').');
    return { transactionHash: delivered.transactionHash };
  }
  let signer = null;
  if (gdWalletVia === 'keplr') {
    if (!window.keplr) throw new Error('Keplr is not available in this browser.');
    await window.keplr.enable(GD_CHAIN_ID);
    signer = window.keplr.getOfflineSigner(GD_CHAIN_ID);
  } else if (gdWalletVia === 'galaxy') {
    signer = await gxGetSigner();
  } else if (kitChainWallet) {
    const cwlt = kitChainWallet;
    if (typeof cwlt.initOfflineSigner === 'function') { try { await cwlt.initOfflineSigner('direct'); } catch (e) {} }
    signer = cwlt.offlineSigner || (cwlt.client && typeof cwlt.client.getOfflineSigner === 'function' ? await cwlt.client.getOfflineSigner(GD_CHAIN_ID) : null);
    if (!signer) throw new Error('This wallet cannot sign here — try Keplr or LUNCDash.');
  }
  if (!signer) throw new Error('No signer available — connect Keplr, Galaxy Station or LUNCDash.');
  const client = await cw.SigningCosmWasmClient.connectWithSigner(GD_RPC, signer, { gasPrice: libs.cosmjs.GasPrice.fromString(GD_FEE_GAS_PRICE + 'uluna') });
  const result = await client.signAndBroadcast(gdWallet, encMsgs, 'auto');
  if (result.code) throw new Error('Transaction failed on-chain (code ' + result.code + ').');
  return { transactionHash: result.transactionHash };
}

/* ================= Galaxy Station — cosmes-pattern WC v2 =================
   FIX (2026-12-30): the CosmosKit Galaxy path is broken at SIGN time.
   @cosmos-kit/walletconnect's WCClient calls openApp() BEFORE it sends
   the sign request, and openApp() builds the deep link from
   qrUrl.data — the pairing URI created at CONNECT time, which is
   never cleared after the session is established. Galaxy Station
   treats any incoming wcV2 URI as a brand-new session proposal, so
   at sign time the phone is navigated to Galaxy carrying the
   already-consumed pairing URI: Galaxy shows its "request to
   connect" screen for that dead pairing and rejects it with
   "Error: Fail session_request". The genuine cosmos_signDirect /
   cosmos_signAmino session request on the established topic is
   never delivered (the navigation happens first and backgrounds
   the page), so nothing ever broadcasts — on a 105-message tx and
   on a 21-message tx alike.
   This module replaces the Galaxy connect + sign path with the
   exact pattern the FRG Fight Club games run in production (cosmes
   WalletConnectV2 + GalaxyStationController in client/src): ONE
   SignClient for the page's lifetime, the session topic stored
   after connect, signing via a cosmos_signAmino SESSION REQUEST on
   that existing topic (the games' Galaxy wallet is constructed
   with useAmino=true), and — on mobile — the app brought forward
   with the BARE app link (no WC URI attached) only AFTER the
   request has been fired. Keplr (injected) and LUNCDash (legacy
   WC v1) paths are unchanged. */
const GX_WC_KEY = 'lpkit.galaxy.wcSession';
const GX_SIGN_CLIENT_URL = '/lpwallet-vendor/sign-client.bundle.js?v=01d67024'; /* self-hosted @walletconnect/sign-client@2.21.0 + Buffer, esbuild bundle served from this site — no CDN fetch anywhere in the Galaxy connect/sign path */
let gxClient = null;
let gxClientPromise = null;
let gxAccount = null;        /* { address, pubkeyBytes } */
let gxBusy = false;
let gxRestoring = false;

function gxStoredSession(){
  try { const j = JSON.parse(localStorage.getItem(GX_WC_KEY) || 'null'); return (j && j.topic) ? j : null; } catch (e) { return null; }
}
function gxStoreSession(topic){
  try { localStorage.setItem(GX_WC_KEY, JSON.stringify({ topic, chainIds: [GD_CHAIN_ID] })); } catch (e) {}
}
function gxClearSession(){
  try { localStorage.removeItem(GX_WC_KEY); } catch (e) {}
  gxAccount = null;
}
function gxLoadClient(){
  if (gxClient) return Promise.resolve(gxClient);
  if (!gxClientPromise){
    gxClientPromise = Promise.resolve()
      .then(() => import(GX_SIGN_CLIENT_URL))
      .then(m => {
        if (typeof globalThis !== 'undefined' && !globalThis.Buffer && m && m.Buffer) globalThis.Buffer = m.Buffer;
        if (typeof window !== 'undefined' && !window.global) window.global = window;
        return m;
      })
      .then(m => {
        const SignClient = (m && (m.default || m.SignClient)) || m;
        if (!SignClient || typeof SignClient.init !== 'function') throw new Error('the WalletConnect sign client loaded incomplete');
        const pageUrl = window.location.origin + window.location.pathname;
        return SignClient.init({ projectId: KIT_PROJECT_ID, metadata: {
          name: GX_APP_NAME, description: 'Terra Classic tool — your wallet signs everything; this page holds no keys.', url: pageUrl, icons: [],
          redirect: { native: pageUrl, universal: pageUrl } } });
      })
      .then(client => {
        gxClient = client;
        try {
          client.on('session_delete', ({ topic }) => { const s = gxStoredSession(); if (s && s.topic === topic) gxClearSession(); });
          client.on('session_expire', ({ topic }) => { const s = gxStoredSession(); if (s && s.topic === topic) gxClearSession(); });
        } catch (e) {}
        return client;
      })
      .catch(err => { gxClientPromise = null; throw err; });
  }
  return gxClientPromise;
}
/* the session object for the stored topic, or null when gone/expired */
function gxSessionObj(client){
  const s = gxStoredSession();
  if (!s) return null;
  let sess = null;
  try { sess = client.session.get(s.topic); } catch (e) {}
  if (!sess) return null;
  if (sess.expiry && sess.expiry * 1000 < Date.now() + 1000) return null;
  return sess;
}
/* cosmes isConnected pattern: ping the topic, race a timeout */
async function gxPing(client, topic, timeoutMs){
  const ping = client.ping({ topic }).then(() => true).catch(() => false);
  const timeout = new Promise(r => setTimeout(() => r(false), timeoutMs));
  return Promise.race([ping, timeout]);
}
async function gxFetchAccount(client, topic){
  const resp = await client.request({ topic, chainId: 'cosmos:' + GD_CHAIN_ID,
    request: { method: 'cosmos_getAccounts', params: {} } });
  const a = Array.isArray(resp) ? resp[0] : null;
  if (!a || !a.address) throw new Error('Galaxy Station returned no account.');
  let pubkeyBytes = new Uint8Array(0);
  try { if (a.pubkey) pubkeyBytes = Uint8Array.from(atob(String(a.pubkey)), c => c.charCodeAt(0)); } catch (e) {}
  gxAccount = { address: a.address, pubkeyBytes };
  return gxAccount;
}
/* Galaxy pairing deep link for a FRESH pairing URI — connect time
   only (the same construction the kit's galaxyStationInfo
   formatNativeUrl and the games' GALAXY_LINKS use). NEVER used at
   sign time: re-presenting a pairing URI at sign time is the bug
   this module fixes. */
function gxPairingLink(uri){
  const enc = encodeURIComponent(uri);
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'galaxystation://wcV2?' + enc;
  if (/Android/i.test(ua)) return 'https://station.hexxagon.io/wcV2?' + enc + '#Intent;package=io.hexxagon.station;scheme=galaxystation;end;';
  return 'galaxystation://wcV2?' + enc;
}
/* bring the Galaxy app forward at SIGN time: the BARE app link, no
   WalletConnect URI attached — the games' cosmes patch does exactly
   this, after the request has been fired on the existing topic. */
function gxBringAppForward(){
  if (!gdIsMobileUA) return;
  try {
    if (/Android/i.test(navigator.userAgent || '')) window.location.href = 'https://station.hexxagon.io/wcV2';
    else window.location.href = 'galaxystation://wcV2';
  } catch (e) {}
}
async function gxConnect(){
  if (gxBusy) return false;
  gxBusy = true;
  gdKitHint('Opening Galaxy Station…');
  try {
    const client = await gxLoadClient();
    let sess = gxSessionObj(client);
    if (sess && !(await gxPing(client, sess.topic, 4000))){ gxClearSession(); sess = null; }
    if (!sess){
      const { uri, approval } = await client.connect({ requiredNamespaces: { cosmos: {
        chains: ['cosmos:' + GD_CHAIN_ID],
        methods: ['cosmos_getAccounts', 'cosmos_signAmino', 'cosmos_signDirect'],
        events: ['chainChanged', 'accountsChanged'] } } });
      if (uri){
        if (gdIsMobileUA){
          gdKitHint('Approve the connection in Galaxy Station — then come back to this page…');
          try { window.location.href = gxPairingLink(uri); } catch (e) {}
        } else {
          showPairBox(uri);
          gdKitHint('Approve the connection in Galaxy Station — or paste the pairing link shown below into its WalletConnect scanner.');
        }
      }
      const session = await approval();
      gxStoreSession(session.topic);
      hidePairBox();
      sess = session;
    }
    const acc = await gxFetchAccount(client, sess.topic);
    gxBusy = false;
    return gdKitApplyAddress(acc.address, 'galaxy');
  } catch (err) {
    gxBusy = false;
    hidePairBox();
    console.log('[gx] Galaxy connect failed: ' + (err && err.message));
    gdShowPairFail('Galaxy Station couldn\'t connect' + (err && err.message ? ': ' + String(err.message).slice(0, 90) : '') + ' — nothing connected. Tap CONNECT GALAXY STATION to try again.');
    return false;
  }
}
/* silent restore: adopt a stored Galaxy session on load / return —
   the games' cosmes restore pattern (stored topic + ping). */
async function gxRestore(){
  if (gxRestoring || gdWalletVia) return false;
  if (!gxStoredSession()) return false;
  gxRestoring = true;
  try {
    const client = await gxLoadClient();
    const sess = gxSessionObj(client);
    if (!sess){ gxClearSession(); gxRestoring = false; return false; }
    if (!(await gxPing(client, sess.topic, 4000))){ gxRestoring = false; return false; }
    const acc = await gxFetchAccount(client, sess.topic);
    gxRestoring = false;
    if (gdWalletVia) return false;
    return gdKitApplyAddress(acc.address, 'galaxy');
  } catch (e) { gxRestoring = false; return false; }
}
/* the amino offline signer the send paths consume — the games'
   Galaxy wallet signs amino (cosmes KeplrWalletConnectV2 built
   with useAmino=true for Galaxy Station). */
async function gxGetSigner(){
  const client = await gxLoadClient();
  const sess = gxSessionObj(client);
  if (!sess) throw new Error('Galaxy Station session is not live — tap CONNECT GALAXY STATION again.');
  if (!gxAccount || !gxAccount.address) await gxFetchAccount(client, sess.topic);
  const topic = sess.topic;
  const address = gxAccount.address;
  const pubkeyBytes = gxAccount.pubkeyBytes;
  return {
    getAccounts: async () => [{ address, algo: 'secp256k1', pubkey: pubkeyBytes }],
    signAmino: async (signerAddress, signDoc) => {
      if (signerAddress !== address) throw new Error('Galaxy signer address mismatch.');
      const pending = client.request({ topic, chainId: 'cosmos:' + GD_CHAIN_ID,
        request: { method: 'cosmos_signAmino', params: { signerAddress, signDoc,
          signOptions: { preferNoSetFee: true, preferNoSetMemo: true } } } });
      gxBringAppForward();
      const resp = await pending;
      if (!resp || !resp.signature) throw new Error('Galaxy Station did not return a signature — nothing was sent.');
      return { signed: resp.signed || signDoc, signature: resp.signature };
    },
  };
}
try { gxRestore(); } catch (e) {}
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function')
  window.addEventListener('pageshow', () => { gxRestore(); });
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function')
  document.addEventListener('visibilitychange', () => {
    const vis = document.visibilityState ? document.visibilityState === 'visible' : !document.hidden;
    if (vis) gxRestore();
  });

/* ---- panel wiring (connect rows) ---- */
$('nftConnectBtn').onclick = gdConnectKeplr;
{ const gb = $('nftGalaxyBtn'); if (gb) gb.onclick = () => gxConnect(); }
{ const db = $('nftDashRowBtn'); if (db) db.onclick = () => gdLuncDashConnect(); }

/* bridge for the page glue: wallet state + the withdraw execute,
   without the glue touching the copied kit stack. */
window.__lpwallet = {
  contracts: { pair: LP_PAIR, lpToken: LP_TOKEN, frg: LP_FRG },
  state: () => ({ addr: gdWallet, connected: gdWalletConnected, via: gdWalletVia, lpRaw: lpState.lpRaw, pool: lpState.pool }),
  withdraw: lpWithdraw,
  execute: lpExecGeneric,
  executeMulti: lpExecMulti,
  refresh: () => { if (gdWallet) return gdApplyWallet(gdWallet, gdWalletConnected, gdWalletVia); },
};
