/* =====================================================================
   FROG FIGHT — TELEGRAM / TON PREVIEW: INERT WALLET STUB
   ---------------------------------------------------------------------
   This file REPLACES the real ffwallet.js ONLY inside /frog-fight-ton/.
   The production /frog-fight/ keeps the real wallet kit untouched.

   Why a stub: in this copy there is NO Terra wallet, NO Terra
   signing and NO Terra sending of any kind:
     - state() always reports "not connected";
     - sendLunc / fa2SendLunc / loadKitLibs always throw an inert
       "Phase 2" error, so every Terra buy / mint / deposit /
       transfer path in the page dies before it can broadcast
       anything;
     - the old Terra connect buttons (Keplr / Galaxy Station /
       LUNCDash) and the Terra frogs list are hidden outright —
       the wallet here is TON: the page's TON module (TON
       Connect in the top bar + the MIS RANAS TON grid) is the
       one wallet surface, read-only (GG-D1C6B2 sweep).
   The read-only chain constants stay identical to production so
   the page's read-only lookups (balances, NFT metadata) behave
   the same.
   ===================================================================== */
const FFB_NFT_CONTRACT = 'terra18jjj7jrcmmkfe5w3kcuz4w3z8sfzxwm5hf7585qvqepvm4usgmcqku72ve';
const FFBP_NFT_CONTRACT = 'terra147epfc4npavqmtdkcuuynsaajgfyn2v0llcryq9pjtxg6essfvdsznlfj3';
const FA2_NFT_CONTRACT = FFB_NFT_CONTRACT;
const FA2_GOLIATH = 'terra183yjyennklj77uc47txds9mmpu6vlaecaxk66g';
const GD_RPC = 'https://terra-classic-rpc.publicnode.com';
const GD_LCD = 'https://terra-classic-lcd.publicnode.com';
const GD_CHAIN_ID = 'columbus-5';
const GD_GAS_PRICE = 28.325;

let gdWallet = '';
let gdWalletConnected = false;
let gdWalletVia = '';
let gdChar = null;
let gdOwned = [];
let fa2DashWc = null;
let kitChainWallet = null;

function gdShortAddr(a){ return a && a.length > 20 ? a.slice(0, 10) + '…' + a.slice(-6) : (a || ''); }
function gdValidAddr(a){ return /^terra1[02-9ac-hj-np-z]{38}$/.test(String(a || '')); }

function tonPhase2Error(){
  return new Error('Esta ruta heredada no firma ni envía nada — la billetera TON ya se conecta con TON Connect (el botón de arriba). / This legacy path signs and sends nothing — the TON wallet already connects via TON Connect (the button at the top).');
}

/* Every money-moving entry point the page knows about ends here. */
async function fa2SendLunc(){ throw tonPhase2Error(); }
async function loadKitLibs(){ throw tonPhase2Error(); }
/* View-only address adoption, mirroring production's paste-to-look-up:
   sets the viewed address and loads its frogs through the page's own
   read-only chain reader. connected stays false — viewing is never
   signing, and every send path above still throws. */
async function gdApplyWallet(addr){
  gdWallet = addr || ''; gdWalletConnected = false; gdWalletVia = ''; gdOwned = [];
  if (addr && typeof fetchOwned === 'function') { try { await fetchOwned(addr); } catch (e) {} }
  tonStubRenderPanel();
  return null;
}
function gdLuncDashOpenApp(){}
function showPairBox(){}
function hidePairBox(){}

function tonStubRenderPanel(){
  try {
    /* GG-D1C6B2 + GG-066033 sweep: NO Terra wallet surface in the
       TON copy. The stale "wallet connects in Phase 2" status and
       the three relabelled Terra connect buttons are gone — the
       buttons and their row are hidden, the Terra frogs list is
       hidden (the TON module renders the collection NFT grid in
       its place), and the status line stays empty for the TON
       module's own messages. The view-only boosts grid stays
       hidden exactly as before (out of scope, untouched). */
    var st = document.getElementById('nftStatus');
    if (st) st.textContent = '';
    var ids = ['nftConnectBtn', 'nftGalaxyBtn', 'nftDashRowBtn', 'nftViewBtn'];
    for (var i = 0; i < ids.length; i++) {
      var b = document.getElementById(ids[i]);
      if (b) { b.style.display = 'none'; b.onclick = null; }
    }
    var row = document.querySelector('#walletCard .wBtns');
    if (row) row.style.display = 'none';
    var list = document.getElementById('nftList');
    if (list) list.style.display = 'none';
    var grid = document.getElementById('ffbOwnedGrid');
    if (grid) { grid.innerHTML = ''; grid.style.display = 'none'; }
  } catch (e) {}
}

window.__ffwallet = {
  contracts: { ffb: FFB_NFT_CONTRACT, ffbp: FFBP_NFT_CONTRACT },
  goliath: FA2_GOLIATH,
  state: () => ({ addr: '', address: '', connected: false, via: '', owned: [] }),
  sendLunc: fa2SendLunc,
  refresh: () => { tonStubRenderPanel(); },
  renderGrid: () => { tonStubRenderPanel(); },
};

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tonStubRenderPanel);
  else tonStubRenderPanel();
}
