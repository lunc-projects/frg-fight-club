/* =====================================================================
   TOM & JERRY — LAST AIRDROP (wallet layer, lpwallet.js)
   Built on the proven LP-withdraw kit: the three-wallet connect is
   the production implementation copied from Frog Fight / Garuda
   Dash (Keplr + Galaxy Station + LUNCDash). Page-specific parts:
   the fixed send list (21 NFT holders, equal split per NFT across
   all 60 Tom vs Jerry NFTs), the tax-wallet balance reads, and the
   FIVE-leg send: one transaction per asset (TOM, JERRY, TomJerry,
   SPIKE — 21 CW20 transfers each — plus one LUNC transaction of 21
   bank sends), one signature per leg. (The first build sent all
   105 messages in a single transaction; Galaxy Station could not
   confirm a transaction that size — its WalletConnect session
   dropped into "reconnecting" — so the send is split into legs of
   normal size.) This page holds NO keys — the connected wallet
   signs everything. It only sends when the connected wallet IS
   the tax wallet below.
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
const TAX_WALLET = 'terra1d2yc2tt4v8h0j598622rfpv4pr8wpk5qyzqkcm';
const TJ_TOKENS = {
  tom: 'terra1t4cj2tquy8qykjl2yt930mjkjl8fr29qctlch3ucpwtx2y7nr7tqmvnrap',
  jerry: 'terra1dl82u2zrlqfdc9m3zz86zdt6uzu2f6rdz4pqu648m0srqunt50lq0wny6l',
  tj: 'terra1mkamwzk6n25kglrx95xcr798amsgg580zzvc90lljq368fn6d3ls509hzy',
  spike: 'terra1cdj2hvk7fxdryt4upw256t5wadradwxzvma37uzz0zz0mkusyn0ssgrh2l',
};
const TJ_TOKEN_ORDER = ['tom', 'jerry', 'tj', 'spike'];
/* fees from live LCD simulations of each leg's exact transaction
   (Hexxagon LCD, 2026-12-30): gas limit = simulated gas_used x 1.4,
   fee = limit x 28.325 uluna (the kit gas price). Simulated
   gas_used — TOM 2,043,585 · JERRY 2,043,680 · TomJerry 2,046,109
   · SPIKE 2,058,728 · LUNC 829,570.
   FEE BUFFER (2026-12-30, after a live rejection): the first TOM
   leg broadcast was rejected by the chain with code 13 — the
   simulated fee (81,038,363) was exactly 1 uluna under the node's
   required ceil(gas x price) (81,038,364). Every leg fee below is
   therefore the simulated fee x 1.05 rounded UP to the next whole
   LUNC: 86 / 86 / 86 / 86 / 35 LUNC. The five fees total
   379,000,000 uluna (379 LUNC); they come out of the 2,000 LUNC in
   the tax wallet, and the per-holder LUNC amounts below already
   have the total taken out (per-NFT LUNC = (2,000,000,000
   - 379,000,000) / 60 floored = 27,016,666 uluna).
   SEND 5 GAS FIX (2026-12-30, after a live out-of-gas failure):
   legs 1-4 landed and are confirmed. The first Send 5 broadcast
   FAILED on chain with code 11 (out of gas, ReadPerByte): its gas
   limit was 1,161,398 but the send burned 1,166,580, and its
   35 LUNC fee was consumed by the failed transaction. The exact
   21-output bank send was re-simulated (Hexxagon LCD): gas_used
   830,398. New LUNC-leg gas limit = simulation x 1.75 floored at
   2,000,000 -> 2,000,000 (sim x 1.75 = 1,453,197, so the floor
   governs; the limit is also 1.72x the gas the failed send
   actually burned). New Send 5 fee = limit x 28.325 x 1.05
   rounded UP to the next whole LUNC = 60 LUNC. The payout is
   UNCHANGED (1,620,999,960 uluna total; per-holder amounts
   below untouched) — the extra fee money comes from a top-up of
   the tax wallet, not from the holders. Fee total across all
   five sends is now 404 LUNC (86 x 4 + 60).
   SEND 5 REBUILD (2026-12-30, after THREE on-chain out-of-gas
   failures of the 21 x MsgSend shape — diagnosis from the chain,
   full write-up in lpwallet-sign-fix-2026-12-30.md): attempt 1
   (tx A8E89E2E…, limit 1,161,398) died at gasUsed 1,166,580
   (ReadPerByte); attempts 2 and 3 (txs 3E419A42… and ACE2751C…,
   limit 2,000,000, fee 60 LUNC) both died at gasUsed 2,000,754
   (ReadFlat). 155 LUNC of fees burned across the three tries.
   The shape was the problem, not the limit: this chain's LCD
   SIMULATION prices the 21-message bank send at ~833,000 gas
   (each extra MsgSend adds only ~28,000 in simulation), but in
   DELIVER mode a single uluna MsgSend really costs ~262,000–
   311,000 gas (100 consecutive live single-send transactions
   checked) — the per-message tax-machinery charge simulation
   applies only once per transaction lands on EVERY message for
   real, so 21 MsgSends need on the order of 5.6M gas and no
   plausible limit bump was ever going to save the shape. All 21
   recipients are plain accounts with small balance lists (2–37
   denoms) — no poison recipient; the messages, memo and amounts
   in the failed txs were exactly as designed.
   NEW SHAPE: Send 5 is now ONE MsgMultiSend — a single bank
   message with 1 input and 21 outputs. Per-output pricing is
   the cheap path on this chain (live proof: an 11-message
   MsgMultiSend tx carrying 55 outputs used 1,373,805 gas total,
   ~25,000 per extra output; 1-output multisends cost the same
   ~270,000 fixed as a single send). Simulation of this exact
   multisend: 443,009 gas. Expected real cost ~0.8M. The limit
   is set to 1,800,000 anyway (≈4x simulation, ≈2.3x the
   chain-observed real-cost model) because simulation has
   proven unreliable for bank shapes tonight; fee = the kit's
   buffered method on that limit (x 28.325 x 1.05, rounded UP
   to the next whole LUNC) = 54 LUNC. Payout UNCHANGED:
   1,620,999,960 uluna across the same 21 holders. The tax
   wallet holds 2,486 LUNC (live-checked) — payout + fee =
   1,674.99996 LUNC, covered with ~811 LUNC to spare, no
   top-up needed. Fee total across the five sends as now
   configured: 398 LUNC (86 x 4 + 54).
   SEND 5 TAX FIX (later the same night): the multisend's
   first live try (tx C977920C…, fee 54 LUNC consumed) failed
   code 4 'sum inputs != sum outputs' even though the message
   as broadcast was exactly balanced (input = outputs =
   1,620,999,960). Cause, from the chain's own source
   (classic-terra/core v4 x/tax): this chain charges a 1.5%
   burn tax on bank sends. When the declared fee does NOT
   cover tax + minimum gas fee, the ante handler flags the
   tx 'reverse charge' and the bank msg server NETS the tax
   out of the message before the bank keeper sees it —
   input loses trunc(1,620,999,960 x 1.5%) = 24,314,999,
   outputs lose trunc(each x 1.5%) summed = 24,314,979, and
   the 20-uluna truncation gap between the two sides trips
   the keeper's sum check. (Simulation never shows this:
   the reverse-charge decision is skipped in simulate mode.)
   With the old 54 LUNC fee: tax 24,314,999 leaves
   29,685,001, below the 50,985,000 minimum gas fee for the
   1,800,000 limit at 28.325 — reverse charge was forced.
   FIX: the LUNC leg's fee is now 85 LUNC, which covers the
   tax (24,314,999) AND the minimum gas fee (50,985,000)
   with ~9.7 LUNC of headroom (minimum sufficient fee =
   75,299,999). The ante handler then charges the tax out
   of the fee, the message executes exactly as written, and
   every holder receives the FULL listed amount — the same
   way a live plain MsgSend behaved minutes after the
   failure (10,000 LUNC sent, 10,000 LUNC received, tax paid
   inside its fee). Corrected tx re-simulated: success,
   gas 442,444, all 21 amounts exact. Wallet now holds
   2,432 LUNC (after the 54 LUNC loss) — payout + new fee =
   1,705.99996 LUNC, still covered, no top-up needed. Fee
   total across the five sends as now configured: 429 LUNC
   (86 x 4 + 85). */
const TJ_LEGS = [
  { id: 'tom',   label: 'TOM',      kind: 'cw20', gasLimit: '2861019', feeUluna: '86000000' },
  { id: 'jerry', label: 'JERRY',    kind: 'cw20', gasLimit: '2861152', feeUluna: '86000000' },
  { id: 'tj',    label: 'TomJerry', kind: 'cw20', gasLimit: '2864553', feeUluna: '86000000' },
  { id: 'spike', label: 'SPIKE',    kind: 'cw20', gasLimit: '2882220', feeUluna: '86000000' },
  { id: 'lunc',  label: 'LUNC',     kind: 'multisend', gasLimit: '1800000', feeUluna: '85000000' },
];
const TJ_TOTAL_FEE_ULUNA = '429000000';
const TJ_LUNC_START_ULUNA = '2000000000';
const TJ_SEND_LIST = [
  { addr: 'terra1s9pyxc9yjmtx8kfudm03hcwxslsd45adkgm4d9', nfts: 8, lunc: '216133328', tom: '879930270792', jerry: '1414890736464', tj: '14871759178592', spike: '167953520795568' },
  { addr: 'terra1gm0kmywqdy5zu3pdfwvktfp98wu282363yq7as', nfts: 6, lunc: '162099996', tom: '659947703094', jerry: '1061168052348', tj: '11153819383944', spike: '125965140596676' },
  { addr: 'terra1yzdn7a08wyvezwqr2l25dpgn5p9ea3r8vr4paq', nfts: 6, lunc: '162099996', tom: '659947703094', jerry: '1061168052348', tj: '11153819383944', spike: '125965140596676' },
  { addr: 'terra1zg70ylpt09c2mz7w5xeff9m49wayvc4tsfgh6u', nfts: 5, lunc: '135083330', tom: '549956419245', jerry: '884306710290', tj: '9294849486620', spike: '104970950497230' },
  { addr: 'terra184japx96stev0w6eqd7r80lak85m74tyhcfh0q', nfts: 5, lunc: '135083330', tom: '549956419245', jerry: '884306710290', tj: '9294849486620', spike: '104970950497230' },
  { addr: 'terra1czzg8vqlf7cdwxkmdn9m94dcgq5wg2yefr63ry', nfts: 4, lunc: '108066664', tom: '439965135396', jerry: '707445368232', tj: '7435879589296', spike: '83976760397784' },
  { addr: 'terra1exl6tuekq3xmz7muskxjpl35vhlv4pt7dyfqur', nfts: 3, lunc: '81049998', tom: '329973851547', jerry: '530584026174', tj: '5576909691972', spike: '62982570298338' },
  { addr: 'terra1kur3cr4vask4lgs3tr4gww7lr0zvc944gjfcqc', nfts: 3, lunc: '81049998', tom: '329973851547', jerry: '530584026174', tj: '5576909691972', spike: '62982570298338' },
  { addr: 'terra1r2w86sltj9vx8curzhlytsnfqa9wpfxn6xr8ud', nfts: 2, lunc: '54033332', tom: '219982567698', jerry: '353722684116', tj: '3717939794648', spike: '41988380198892' },
  { addr: 'terra1ujw30kn9l6np7qw9flws6u36ympl6mpdf2fce5', nfts: 2, lunc: '54033332', tom: '219982567698', jerry: '353722684116', tj: '3717939794648', spike: '41988380198892' },
  { addr: 'terra1zf23yzlxshw53gljj3g0hfrp80rsqehqv5zjhk', nfts: 2, lunc: '54033332', tom: '219982567698', jerry: '353722684116', tj: '3717939794648', spike: '41988380198892' },
  { addr: 'terra1glzgz2vc2m0vxz6sc3nrdtjr22vwj67fzwq09c', nfts: 2, lunc: '54033332', tom: '219982567698', jerry: '353722684116', tj: '3717939794648', spike: '41988380198892' },
  { addr: 'terra103n0qsl4mfvaea2kg7xqvx02wy4m7kcvvsw9va', nfts: 2, lunc: '54033332', tom: '219982567698', jerry: '353722684116', tj: '3717939794648', spike: '41988380198892' },
  { addr: 'terra16kwctv9ye5ztfa0wcpfh20q53gn5w7cjw4qy7y', nfts: 2, lunc: '54033332', tom: '219982567698', jerry: '353722684116', tj: '3717939794648', spike: '41988380198892' },
  { addr: 'terra1wz83ps8ky5tnt0jn5sf348kvxm42j8uwnn3h74', nfts: 2, lunc: '54033332', tom: '219982567698', jerry: '353722684116', tj: '3717939794648', spike: '41988380198892' },
  { addr: 'terra1esjldm40evm76vs8x2255k4cwhhxkesqsguenp', nfts: 1, lunc: '27016666', tom: '109991283849', jerry: '176861342058', tj: '1858969897324', spike: '20994190099446' },
  { addr: 'terra1c9xwzxtfs7s8yd4a2xypgv2mdvay62cql02f07', nfts: 1, lunc: '27016666', tom: '109991283849', jerry: '176861342058', tj: '1858969897324', spike: '20994190099446' },
  { addr: 'terra1cm9v57jr0pz2vf9fe0e8hhk7ws3wg354mkervf', nfts: 1, lunc: '27016666', tom: '109991283849', jerry: '176861342058', tj: '1858969897324', spike: '20994190099446' },
  { addr: 'terra17md5k9qp2j48aczqpk0zdpxekc53ma6c2nf9uz', nfts: 1, lunc: '27016666', tom: '109991283849', jerry: '176861342058', tj: '1858969897324', spike: '20994190099446' },
  { addr: 'terra14t35sq909x2khre3tgq00ay45sfg0n58v6vg8a', nfts: 1, lunc: '27016666', tom: '109991283849', jerry: '176861342058', tj: '1858969897324', spike: '20994190099446' },
  { addr: 'terra1ru0sxnm523egng8k90fa6lk6kavewwtfgv5l0c', nfts: 1, lunc: '27016666', tom: '109991283849', jerry: '176861342058', tj: '1858969897324', spike: '20994190099446' }
];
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
let lpState = { luncRaw: '0', tomRaw: '0', jerryRaw: '0', tjRaw: '0', spikeRaw: '0' };   /* tax-wallet balances (raw strings) for gdWallet */

function gdShortAddr(a){ return a && a.length > 20 ? a.slice(0, 10) + '…' + a.slice(-6) : (a || ''); }

async function gdSmartC(contract, queryObj){
  const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(queryObj))));
  const r = await fetch(GD_LCD + '/cosmwasm/wasm/v1/contract/' + contract + '/smart/' + encodeURIComponent(b64));
  if (!r.ok) throw new Error('chain ' + r.status);
  const j = await r.json();
  return j.data;
}

/* ================= airdrop reads =================
   The connected wallet's LUNC balance plus its balances of the
   four airdrop tokens — the glue checks them against what the
   send needs before the SEND button arms. */
async function lpReadState(addr){
  const out = { luncRaw: '0', tomRaw: '0', jerryRaw: '0', tjRaw: '0', spikeRaw: '0' };
  const bal = await fetch(GD_LCD + '/cosmos/bank/v1beta1/balances/' + addr).then(r => r.json()).catch(() => null);
  for (const b of (bal && bal.balances) || []) if (b.denom === 'uluna') out.luncRaw = String(b.amount || '0');
  for (const t of TJ_TOKEN_ORDER){
    const d = await gdSmartC(TJ_TOKENS[t], { balance: { address: addr } });
    out[t + 'Raw'] = String((d && d.balance) || '0');
  }
  return out;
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
  lpState = { luncRaw: '0', tomRaw: '0', jerryRaw: '0', tjRaw: '0', spikeRaw: '0' };
  gdRenderPanel('Reading the chain for ' + gdShortAddr(addr) + '…');
  try {
    lpState = await lpReadState(addr);
    gdRenderPanel('Connected: ' + gdShortAddr(addr));
  } catch (e) {
    gdRenderPanel('Chain read failed — check your connection and try again.');
  }
  if (window.__tjOnWallet) window.__tjOnWallet({ addr, connected: gdWalletConnected, via: gdWalletVia, balances: lpState });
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
const KIT_APP_URL = 'https://luncdevstudio.com/tomjerry-airdrop-5tkev6/';
const GX_APP_NAME = 'Tom & Jerry — Last Airdrop';   /* metadata name for the cosmes-pattern Galaxy module below */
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
          name: 'Tom & Jerry — Last Airdrop', description: 'The last Tom & Jerry NFT airdrop, sent in one transaction — your wallet signs.', url: KIT_APP_URL, icons: [],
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


/* ================= AIRDROP — the five-leg send =================
   FIVE transactions, one per asset, ONE signature each: TOM,
   JERRY, TomJerry and SPIKE legs carry 21 CW20 transfers apiece
   (plain `transfer`, which the tokens' tax map rates at 0% for
   wallet-to-wallet); the LUNC leg is ONE MsgMultiSend with 21
   outputs (rebuilt 2026-12-30 — the 21-bank-send shape ran out
   of gas three times; see the SEND 5 REBUILD note at TJ_LEGS). Each leg
   has its own simulated fee (TJ_LEGS). The memo rides on every
   leg. Keplr / Galaxy sign direct; LUNCDash signs amino over its
   WalletConnect connector (the kit pattern). */
let lpCwPromise = null;
function lpLoadCw(){
  if (!lpCwPromise){
    lpCwPromise = import('https://esm.sh/@cosmjs/cosmwasm-stargate@0.33.1?bundle')
      .catch(err => { lpCwPromise = null; throw err; });
  }
  return lpCwPromise;
}
function tjLegDef(legId){ for (const L of TJ_LEGS) if (L.id === legId) return L; return null; }
function tjBuildLegMsgs(legId){
  const enc = (o) => new TextEncoder().encode(JSON.stringify(o));
  const msgs = [];
  if (legId === 'lunc'){
    /* ONE MsgMultiSend for all 21 holders — the 21 x MsgSend
       shape burned 155 LUNC of fees across three out-of-gas
       failures (see the SEND 5 REBUILD note at TJ_LEGS): on
       this chain each MsgSend message carries a full
       tax-machinery charge in deliver mode that simulation
       only prices once, while a multisend's outputs are
       priced per output. Same holders, same amounts, one
       message, one signature. */
    let total = 0n;
    const outputs = [];
    for (const r of TJ_SEND_LIST){
      total += BigInt(r.lunc);
      outputs.push({ address: r.addr, coins: [{ denom: 'uluna', amount: r.lunc }] });
    }
    msgs.push({ typeUrl: '/cosmos.bank.v1beta1.MsgMultiSend',
      value: { inputs: [{ address: TAX_WALLET, coins: [{ denom: 'uluna', amount: total.toString() }] }],
               outputs } });
    return msgs;
  }
  const contract = TJ_TOKENS[legId];
  for (const r of TJ_SEND_LIST){
    msgs.push({ typeUrl: '/cosmwasm.wasm.v1.MsgExecuteContract',
      value: { sender: TAX_WALLET, contract, msg: enc({ transfer: { recipient: r.addr, amount: r[legId] } }), funds: [] } });
  }
  return msgs;
}
async function tjSendLeg(legId, memo) {
  if (!gdWalletConnected || !gdWallet) throw new Error('Connect your wallet first.');
  if (gdWallet !== TAX_WALLET) throw new Error('Wrong wallet — this page only sends from the Tom & Jerry tax wallet.');
  const leg = tjLegDef(legId);
  if (!leg) throw new Error('Unknown send leg.');
  const msgs = tjBuildLegMsgs(legId);
  const fee = { amount: [{ denom: 'uluna', amount: leg.feeUluna }], gas: leg.gasLimit };
  const cw = await lpLoadCw();
  const libs = await loadKitLibs();
  const gasPrice = libs.cosmjs.GasPrice.fromString(GD_GAS_PRICE + 'uluna');
  let delivered;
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
    const signing = await cw.SigningCosmWasmClient.connectWithSigner(GD_RPC, dashSigner, { gasPrice });
    delivered = await signing.signAndBroadcast(gdWallet, msgs, fee, memo);
  } else {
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
    const client = await cw.SigningCosmWasmClient.connectWithSigner(GD_RPC, signer, { gasPrice });
    delivered = await client.signAndBroadcast(gdWallet, msgs, fee, memo);
  }
  if (delivered.code) throw new Error('This send failed on-chain (code ' + delivered.code + (delivered.rawLog ? ': ' + String(delivered.rawLog).slice(0, 160) : '') + '). That token was not delivered.');
  return { transactionHash: delivered.transactionHash };
}
/* read a broadcast transaction back from the LCD so the glue can
   confirm a leg on chain before it marks the leg done. */
async function tjFetchTx(hash){
  try {
    const r = await fetch(GD_LCD + '/cosmos/tx/v1beta1/txs/' + hash);
    if (!r.ok) return { found: false };
    const j = await r.json();
    const resp = j && j.tx_response;
    if (!resp || !resp.txhash) return { found: false };
    return { found: true, code: resp.code || 0, height: String(resp.height || '') };
  } catch (e) { return { found: false }; }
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
window.__tjwallet = {
  taxWallet: TAX_WALLET,
  tokens: TJ_TOKENS,
  sendList: TJ_SEND_LIST,
  legs: TJ_LEGS,
  totalFeeUluna: TJ_TOTAL_FEE_ULUNA,
  luncStartUluna: TJ_LUNC_START_ULUNA,
  state: () => ({ addr: gdWallet, connected: gdWalletConnected, via: gdWalletVia, balances: lpState }),
  sendLeg: tjSendLeg,
  fetchTx: tjFetchTx,
  refresh: () => { if (gdWallet) return gdApplyWallet(gdWallet, gdWalletConnected, gdWalletVia); },
};
