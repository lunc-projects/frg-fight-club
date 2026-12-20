/* Wallet connect layer — Galaxy / LUNCDash / Keplr only (Terra Classic).
   Lifted from the proven FRG unstake page wallet layer (itself from the
   phone-verified Garuda Dash / Frog Arena 2 implementation), with only the
   page glue adapted. Used READ-ONLY in this game: connect + address only,
   never signing. Page glue expected from the host page: $(id), t(key),
   setStatus(id, msg, isErr). Globals declared here: walletAddr. */
let walletAddr = "";
const LCD = "https://terra-classic-lcd.publicnode.com";
const CHAIN = "columbus-5";
/* =====================================================================
   WALLET LAYER — lifted from the proven Garuda Dash / Frog Arena 2
   implementation (fa2wallet.js, Tom phone-verified): Keplr direct,
   Galaxy via CosmosKit WalletConnect v2, LUNC Dash via its legacy
   WalletConnect v1 bridge. Connect machinery kept byte-close; only
   the page glue (status line, pair box ids, FRG execute) is adapted.
   NO Terra Station anywhere: the CosmosKit 'station' entry exists
   solely because the LUNC Dash app browser injects window.station
   (LUNC Dash is its own wallet — Tom's ruling).
   ===================================================================== */
let connVia = "";            /* 'keplr' | 'galaxy' | 'station' | 'luncdash' | '' */
let kitChainWallet = null;
let kitWalletName = "";      /* 'keplr-extension' | 'keplr-mobile' | 'station-extension' | 'station-mobile' | 'galaxy-station' */
let kitPrettyName = "";
let dashWc = null;           /* retained LUNCDash WC connector (amino sign path) */

const shortAddr = a => a && a.length > 20 ? a.slice(0, 10) + "…" + a.slice(-6) : (a || "");
const validAddr = a => /^terra1[02-9ac-hj-np-z]{38}$/.test(String(a || ""));
const isMobileUA = /Android|webOS|iPhone|iPad|iPod/i.test(navigator.userAgent);
function wstat(msg, isErr){ setStatus("status1", msg || "", !!isErr); }

/* ---------- pair box (shared by the Galaxy + LUNC Dash pairing flows) ---------- */
function showPairBox(uri){
  const inp = $("pairUri"); if (inp) inp.value = uri;
  const b = $("pairBox"); if (b) b.style.display = "";
  pairExtras(false);
}
function hidePairBox(){
  const b = $("pairBox"); if (b) b.style.display = "none";
  const inp = $("pairUri"); if (inp) inp.value = "";
  pairExtras(false);
}
function showPairFail(msg){ hidePairBox(); wstat(msg, true); }

/* ---------- a finished connect lands here ---------- */
function applyConnected(addr, via){
  walletAddr = addr; connVia = via || "";
  $("addr").value = addr;
  const bar = $("connBar");
  if (bar) bar.style.display = "";
  const ct = $("connText");
  const dispName = via === "galaxy" ? "Galaxy" : via === "keplr" ? "Keplr" : (via === "station" || via === "luncdash") ? "LUNC Dash" : "";
  if (ct) ct.textContent = "✅ " + t("connectedAs") + ": " + shortAddr(addr) + (dispName ? " · " + dispName : "");
  hidePairBox();
  if (typeof window.IR_onWallet === "function") window.IR_onWallet(addr, via);
}
function kitApplyAddress(addr, via){
  hidePairBox();
  if (!validAddr(addr)){
    showPairFail(t("noAddrBack"));
    return Promise.resolve(false);
  }
  applyConnected(addr, via);
  return Promise.resolve(true);
}

/* ================= Keplr (direct — the Garuda gdConnectKeplr) ================= */
function deepLinkKeplrMobile(){
  window.location.href = "keplrwallet://web-browser?url=" + encodeURIComponent(window.location.href);
}
async function waitForKeplr(timeoutMs){
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs){
    if (window.keplr) return window.keplr;
    await new Promise(r => setTimeout(r, 120));
  }
  return null;
}
async function connectKeplr(){
  wstat(t("openingWallet").replace("{name}", "Keplr"));
  let provider = await waitForKeplr(isMobileUA ? 2500 : 1200);
  if (!provider || !window.keplr){
    if (isMobileUA){ wstat(t("openingWallet").replace("{name}", "Keplr")); deepLinkKeplrMobile(); return; }
    provider = await waitForKeplr(4000);
    if (!window.keplr){ wstat(t("keplrMissing"), true); return; }
  }
  try {
    await window.keplr.enable(CHAIN);
    const key = await window.keplr.getKey(CHAIN);
    if (!key || !key.bech32Address) throw new Error("no key");
    kitChainWallet = null; kitWalletName = ""; kitPrettyName = "";
    applyConnected(key.bech32Address, "keplr");
  } catch (e) {
    console.log("[unstake] Keplr connect failed: " + (e && e.message));
    wstat(t("errWallet") + " — " + String((e && e.message) || e).slice(0, 200), true);
  }
}

/* ================= LUNC Dash (legacy WC v1 bridge — verbatim pattern) ================= */
const DASH_WC_KEY = "cosmes.wallet.luncdash.wcSession";
let dashWcPromise = null;
function dashLoadLegacyClient(){
  if (!dashWcPromise){
    dashWcPromise = import("https://esm.sh/@walletconnect/client@1.8.0?bundle")
      .then(m => m.default || m.WalletConnect || m)
      .catch(err => { dashWcPromise = null; throw err; });
  }
  return dashWcPromise;
}
let dashQrPromise = null;
function dashRenderQr(uri){
  const cv = $("pairQr");
  if (!cv) return;
  if (!dashQrPromise){
    dashQrPromise = import("https://esm.sh/qrcode@1.5.4?bundle")
      .then(m => m.default || m)
      .catch(err => { dashQrPromise = null; throw err; });
  }
  dashQrPromise.then(QR => {
    if (!QR || typeof QR.toCanvas !== "function") return;
    QR.toCanvas(cv, uri, { width: 180, margin: 1 }, err => { if (!err) cv.style.display = "block"; });
  }).catch(() => { /* QR is a bonus — the raw link + COPY LINK still work */ });
}
function luncDashDeepLink(uri){
  return "luncdash://wallet_connect?" + encodeURIComponent("payload=" + encodeURIComponent(uri));
}
function luncDashOpenHref(uri){
  if (isMobileUA && /Android/i.test(navigator.userAgent || ""))
    return "intent://wallet_connect?" + encodeURIComponent("payload=" + encodeURIComponent(uri)) + "#Intent;scheme=luncdash;package=com.luncdash.wallet;end;";
  return luncDashDeepLink(uri);
}
function pairExtras(on, uri){
  const acts = $("pairActs");
  if (acts) acts.style.display = on ? "flex" : "none";
  const cv = $("pairQr");
  if (cv && !on) cv.style.display = "none";
  if (on && uri){
    const a = $("pairOpen");
    if (a) a.href = luncDashOpenHref(uri);
    dashRenderQr(uri);
  }
}
function showDashPairBox(uri){
  showPairBox(uri);
  pairExtras(true, uri);
}
let dashBusy = false;
function luncDashConnect(){
  if (dashBusy) return Promise.resolve(false);
  dashBusy = true;
  wstat(t("openingWallet").replace("{name}", "LUNC Dash"));
  return dashLoadLegacyClient().then(WC => {
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem(DASH_WC_KEY) || "null"); } catch (e) {}
    const wc = new WC({ bridge: "https://walletconnect.luncdash.com", qrcode: false, session: cached || undefined });
    dashWc = wc;
    return new Promise((resolve) => {
      let settled = false;
      const done = (ok, val) => { if (!settled){ settled = true; dashBusy = false; resolve(ok ? val : false); } };
      wc.on("session_update", (_err, payload) => {
        const acc = payload && payload.params && payload.params[0] && payload.params[0].accounts;
        if (acc && acc[0]){
          try { localStorage.setItem(DASH_WC_KEY, JSON.stringify(wc.session)); } catch (e) {}
          done(true, acc[0]);
        }
      });
      wc.on("disconnect", () => {
        try { localStorage.removeItem(DASH_WC_KEY); } catch (e) {}
        showPairFail(t("errWallet"));
        done(false);
      });
      if (wc.connected && cached && cached.accounts && cached.accounts[0]){
        try { localStorage.setItem(DASH_WC_KEY, JSON.stringify(wc.session)); } catch (e) {}
        done(true, cached.accounts[0]);
        return;
      }
      if (wc.connected){ try { wc.killSession(); } catch (e) {} }
      wc.createSession().then(() => {
        const uri = wc.uri;
        if (!uri) throw new Error("no pairing URI");
        showDashPairBox(uri);
        wstat(t("approveWallet").replace("{name}", "LUNC Dash"));
        wc.on("connect", (err, payload) => {
          if (err){ showPairFail(t("errWallet")); done(false); return; }
          const acc = (payload && payload.params && payload.params[0] && payload.params[0].accounts) || wc.accounts || [];
          if (!acc[0]){ showPairFail(t("noAddrBack")); done(false); return; }
          try { localStorage.setItem(DASH_WC_KEY, JSON.stringify(wc.session)); } catch (e) {}
          done(true, acc[0]);
        });
      }).catch(err => {
        showPairFail(t("errWallet"));
        done(false);
      });
    }).then(addr => addr ? kitApplyAddress(addr, "luncdash") : false);
  }).catch(err => {
    dashBusy = false;
    showPairFail(t("errWallet"));
    return false;
  });
}
function luncDashRestore(){
  if (connVia) return;
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(DASH_WC_KEY) || "null"); } catch (e) {}
  if (!cached || !cached.accounts || !cached.accounts[0]) return;
  dashLoadLegacyClient().then(WC => {
    if (connVia) return;
    const wc = new WC({ bridge: "https://walletconnect.luncdash.com", qrcode: false, session: cached });
    dashWc = wc;
    if (wc.connected && wc.accounts && wc.accounts[0]) kitApplyAddress(wc.accounts[0], "luncdash");
  }).catch(() => { /* a stale session restores nothing; the button still works */ });
}

/* ================= Galaxy via CosmosKit (the Garuda kit stack) ================= */
const TERRA_CLASSIC_CHAIN = {
  $schema: "../chain.schema.json",
  chain_name: "terraclassic",
  status: "live",
  network_type: "mainnet",
  pretty_name: "Terra Classic",
  chain_id: "columbus-5",
  bech32_prefix: "terra",
  daemon_name: "terrad",
  node_home: "$HOME/.terra",
  slip44: 330,
  fees: {
    fee_tokens: [
      { denom: "uluna", fixed_min_gas_price: 0.15, low_gas_price: 0.15, average_gas_price: 0.15, high_gas_price: 0.15 },
    ],
  },
  staking: { staking_tokens: [{ denom: "uluna" }] },
  codebase: { git_repo: "https://github.com/classic-terra/core", recommended_version: "v4.1.1", compatible_versions: ["v4.1.1"] },
  apis: {
    rpc: [{ address: "https://terra-classic-rpc.publicnode.com", provider: "PublicNode" }],
    rest: [{ address: "https://terra-classic-lcd.publicnode.com", provider: "PublicNode" }],
    grpc: [],
  },
  explorers: [{ kind: "Terra Finder", url: "https://finder.terraclassic.community/mainnet", tx_page: "https://finder.terraclassic.community/mainnet/tx/${txHash}" }],
};
const TERRA_CLASSIC_ASSETS = {
  $schema: "../assetlist.schema.json",
  chain_name: "terraclassic",
  assets: [
    {
      description: "The native staking and gas token of Terra Classic.",
      denom_units: [
        { denom: "uluna", exponent: 0 },
        { denom: "luna", exponent: 6 },
      ],
      base: "uluna",
      name: "Terra Luna Classic",
      display: "luna",
      symbol: "LUNC",
      logo_URIs: { png: "https://raw.githubusercontent.com/cosmos/chain-registry/master/terraclassic/images/lunc.png" },
      coingecko_id: "terra-luna",
    },
  ],
};
const GALAXY_STATION_LOGO = "https://station.terraclassic.community/favicon.svg";
function galaxyKitFrom(wc){
  class GalaxyClient extends wc.WCClient {
    async initWCCloudInfo() {
      this.wcCloudInfo = { mobile: {} };
    }
  }
  const galaxyStationInfo = {
    name: "galaxy-station",
    prettyName: "Galaxy Station",
    logo: GALAXY_STATION_LOGO,
    mode: "wallet-connect",
    mobileDisabled: false,
    rejectMessage: {
      source: "Request rejected",
    },
    downloads: [
      {
        link: "https://station.terraclassic.community",
      },
    ],
    supportedChains: ["terraclassic"],
    walletconnect: {
      name: "Galaxy Station",
      encoding: "base64",
      mobile: {
        native: {
          ios: "galaxystation:",
          android: "https://station.hexxagon.io/wcV2",
        },
      },
      formatNativeUrl: (appUrl, wcUri, os, _name) => {
        const encodedWcUrl = encodeURIComponent(wcUri);
        switch (os) {
          case "ios":
            return `galaxystation://wcV2?${encodedWcUrl}`;
          case "android":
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
const KIT_PROJECT_ID = "7e363f1ed5d676ecc4ae2d40c5b83fbf";   /* the Reown project id the owner's other apps use */
const KIT_CHAIN_NAME = "terraclassic";
const KIT_GAS_PRICE = 28.325;
const KIT_APP_URL = window.location.origin + window.location.pathname;
const KIT_URLS = {
  buffer: "https://esm.sh/buffer@6.0.3?bundle",
  core: "https://esm.sh/@cosmos-kit/core@2.18.1",
  keplr: "https://esm.sh/@cosmos-kit/keplr@2.17.1",
  station: "https://esm.sh/@cosmos-kit/station@2.15.1",
  walletconnect: "https://esm.sh/@cosmos-kit/walletconnect@2.15.1",
  stargate: "https://esm.sh/@cosmjs/stargate@0.33.1?bundle",
};
let kitLibsCache = null;
let kitLibsPromise = null;
function normalizeKitLibs(libs){
  if (!libs || !libs.core || !libs.core.WalletManager || !libs.keplr || !libs.station || !libs.walletconnect)
    throw new Error("the CosmosKit libraries loaded incomplete");
  if (!libs.cosmjs || !libs.cosmjs.SigningStargateClient || !libs.cosmjs.GasPrice)
    throw new Error("the signing library loaded incomplete");
  const out = {
    core: libs.core, keplr: libs.keplr, station: libs.station, walletconnect: libs.walletconnect,
    cosmjs: libs.cosmjs, galaxy: galaxyKitFrom(libs.walletconnect),
    chain: TERRA_CLASSIC_CHAIN, assets: TERRA_CLASSIC_ASSETS,
  };
  kitLibsCache = out;
  return out;
}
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
function loadKitLibs(){
  if (kitLibsCache) return Promise.resolve(kitLibsCache);
  if (!kitLibsPromise){
    kitLibsPromise = Promise.resolve()
      .then(() => import(KIT_URLS.buffer))
      .then(bm => {
        if (typeof globalThis !== "undefined" && !globalThis.Buffer && bm && bm.Buffer) globalThis.Buffer = bm.Buffer;
        if (typeof window !== "undefined" && !window.global) window.global = window;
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
let kitManager = null;
let kitMountedPromise = null;
function kitNoopActions(){
  return { viewOpen(){}, viewWalletRepo(){}, data(){}, state(){}, message(){}, clientState(){}, clientMessage(){}, render(){} };
}
function kitAdopt(){ return kitScanAdopt(); }
function ensureKitManager(){
  if (kitManager) return Promise.resolve(kitManager);
  return loadKitLibs().then(kit => {
    const wallets = [...kit.keplr.wallets, ...kit.station.wallets,
      new kit.galaxy.GalaxyStationWallet(kit.galaxy.galaxyStationInfo)];
    const wm = new kit.core.WalletManager(
      [kit.chain], wallets, new kit.core.Logger("WARN"), false, true, undefined,
      [kit.assets], "icns",
      { signClient: { projectId: KIT_PROJECT_ID, metadata: {
          name: "Imperial Rising", description: "Imperial Rising — a LUNC Dev Studio game. Read-only wallet link for NFT weapon loadout.", url: KIT_APP_URL, icons: [],
          redirect: { native: KIT_APP_URL, universal: KIT_APP_URL } } } },
      { signingCosmwasm: () => ({ gasPrice: kit.cosmjs.GasPrice.fromString(KIT_GAS_PRICE + "uluna") }),
        signingStargate: () => ({ gasPrice: kit.cosmjs.GasPrice.fromString(KIT_GAS_PRICE + "uluna") }) },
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
    kitMountedPromise.then(() => { kitAdopt(); });
    return wm;
  });
}
function watchPairing(cw, pretty){
  let stopped = false, timer = null;
  const tick = () => {
    if (stopped) return;
    try {
      const client = cw.client;
      const uri = client && client.qrUrl && client.qrUrl.data;
      if (uri && !(client && client.redirect)){
        showPairBox(uri);
        wstat(t("approveWallet").replace("{name}", pretty));
      }
    } catch (e) {}
    if (!stopped) timer = setTimeout(tick, 500);
  };
  timer = setTimeout(tick, 600);
  return { stop(){ stopped = true; if (timer) clearTimeout(timer); } };
}
function injectedKeplr(){ try { return (typeof window !== "undefined" && window.keplr) || null; } catch (e) { return null; } }
function injectedStation(){ try { return (typeof window !== "undefined" && window.station) || null; } catch (e) { return null; } }
const KIT_ENTRIES = [
  { id: "keplr", label: "Keplr", resolve(){ return injectedKeplr() ? "keplr-extension" : "keplr-mobile"; } },
  { id: "galaxy", label: "Galaxy", resolve(){ return "galaxy-station"; } },
  { id: "station", label: "LUNC Dash", resolve(){ return injectedStation() ? "station-extension" : null; } },
];
function kitEntry(id){ for (const e of KIT_ENTRIES) if (e.id === id) return e; return null; }
function kitFailLine(cw, pretty){
  if (cw && cw.isWalletNotExist)
    return pretty + " — " + t("errNoWallet");
  if (cw && cw.isWalletRejected)
    return t("errWallet");
  const msg = cw && cw.message ? String(cw.message) : "";
  return pretty + " — " + (msg ? msg.slice(0, 90) : t("errWallet"));
}
let kitConnecting = "";
function kitConnect(entryId, opts){
  const quiet = !!(opts && opts.quiet);
  const entry = kitEntry(entryId);
  if (!entry || kitConnecting) return Promise.resolve(false);
  const walletName = entry.resolve();
  if (!walletName){
    if (entryId === "station" && !quiet && typeof luncDashConnect === "function")
      return luncDashConnect();
    if (!quiet)
      showPairFail(t("errNoWallet"));
    return Promise.resolve(false);
  }
  kitConnecting = entryId;
  if (!quiet) wstat(t("openingWallet").replace("{name}", entry.label));
  return ensureKitManager()
    .then(wm => {
      const cw = wm.getChainWallet(KIT_CHAIN_NAME, walletName);
      if (!cw) throw new Error("the " + entry.label + " wallet is not registered");
      const pretty = entry.id === "galaxy" ? "Galaxy" : entry.id === "station" ? "LUNC Dash" : (cw.walletPrettyName || entry.label);
      if (!quiet) wstat(t("approveWallet").replace("{name}", pretty));
      const watch = watchPairing(cw, pretty);
      return Promise.resolve().then(() => cw.connect())
        .then(() => { watch.stop(); return { cw, pretty }; })
        .catch(err => { watch.stop(); throw err; });
    })
    .then(({ cw, pretty }) => {
      kitConnecting = "";
      hidePairBox();
      if (cw.isWalletConnected && cw.address){
        kitChainWallet = cw; kitWalletName = walletName; kitPrettyName = pretty;
        return kitApplyAddress(cw.address, entryId);
      }
      if (!quiet) showPairFail(kitFailLine(cw, pretty));
      return false;
    })
    .catch(err => {
      kitConnecting = "";
      hidePairBox();
      console.log("[unstake] " + entry.label + " connect failed: " + (err && err.message));
      if (!quiet)
        showPairFail(t("errWallet"));
      return false;
    });
}
function kitDisconnect(){
  const cw = kitChainWallet;
  kitChainWallet = null; kitWalletName = ""; kitPrettyName = "";
  if (cw && typeof cw.disconnect === "function")
    return Promise.resolve().then(() => cw.disconnect()).catch(() => {});
  return Promise.resolve();
}
const KIT_WALLET_NAMES = ["keplr-extension", "keplr-mobile", "station-extension", "galaxy-station"];
function kitHasStoredState(){
  try {
    if (localStorage.getItem("cosmos-kit@2:core//current-wallet")) return true;
  } catch (e) {}
  try {
    if (typeof localStorage.key === "function" && typeof localStorage.length === "number"){
      for (let i = 0; i < localStorage.length; i++){
        const k = localStorage.key(i);
        if (k && (k.indexOf("wc@2:") === 0 || k.indexOf("cosmos-kit@2:") === 0)) return true;
      }
    }
  } catch (e) {}
  return false;
}
function kitScanAdopt(){
  if (!kitManager || connVia) return false;
  for (const name of KIT_WALLET_NAMES){
    let cw = null;
    try { cw = kitManager.getChainWallet(KIT_CHAIN_NAME, name); } catch (e) {}
    if (cw && cw.isWalletConnected && cw.address && validAddr(cw.address)){
      kitChainWallet = cw; kitWalletName = name; kitPrettyName = cw.walletPrettyName || name;
      kitApplyAddress(cw.address, name === "galaxy-station" ? "galaxy" : "station");
      return true;
    }
  }
  return false;
}
let kitAdopting = false;
function kitRestoreSession(){
  if (kitAdopting) return Promise.resolve(false);
  if (connVia) return Promise.resolve(true);
  if (!kitHasStoredState()) return Promise.resolve(false);
  kitAdopting = true;
  return ensureKitManager()
    .then(() => Promise.race([kitMountedPromise || Promise.resolve(), new Promise(r => setTimeout(r, 6000))]))
    .then(() => kitScanAdopt())
    .catch(err => { console.log("[unstake] CosmosKit restore skipped: " + (err && err.message)); return false; })
    .then(ok => { kitAdopting = false; return ok; });
}
function kitBootFlow(){
  return kitRestoreSession().then(() => {
    if (connVia || walletAddr) return;
    if (injectedStation()) kitConnect("station", { quiet: true });
  });
}
if (typeof window !== "undefined" && typeof window.addEventListener === "function")
  window.addEventListener("pageshow", () => { kitRestoreSession(); });
if (typeof document !== "undefined" && typeof document.addEventListener === "function")
  document.addEventListener("visibilitychange", () => {
    const vis = document.visibilityState ? document.visibilityState === "visible" : !document.hidden;
    if (vis) kitRestoreSession();
  });

