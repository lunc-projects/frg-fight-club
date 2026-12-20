/* Imperial Rising — i18n runtime + tiny page glue used by wallet.js.
   Strings: GAME_STRINGS (menus/HUD) merged over WALLET_STRINGS (connect). */
const $ = id => document.getElementById(id);
const LANGS = [["en","English"],["es","Español"],["de","Deutsch"],["fr","Français"],["it","Italiano"],["pt","Português"],["nl","Nederlands"],["pl","Polski"],["ru","Русский"],["uk","Українська"],["tr","Türkçe"],["ar","العربية"],["hi","हिन्दी"],["id","Bahasa Indonesia"],["vi","Tiếng Việt"],["zh","中文"],["ja","日本語"],["ko","한국어"]];
let LANG = "en";
try { const s = localStorage.getItem("ir-lang"); if (s && GAME_STRINGS[s]) LANG = s; } catch (e) {}
function t(key){
  const g = GAME_STRINGS[LANG] && GAME_STRINGS[LANG][key];
  if (g != null) return g;
  const w = WALLET_STRINGS[LANG] && WALLET_STRINGS[LANG][key];
  if (w != null) return w;
  const ge = GAME_STRINGS.en[key]; if (ge != null) return ge;
  const we = WALLET_STRINGS.en[key]; if (we != null) return we;
  return key;
}
function setStatus(id, msg, isErr){
  const el = $(id); if (!el) return;
  el.textContent = msg || "";
  el.style.color = isErr ? "#ff7a6b" : "#9fd8a8";
}
function applyI18n(){
  document.documentElement.lang = LANG;
  document.documentElement.dir = LANG === "ar" ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.getAttribute("data-i18n")); });
  const sel = $("langSel"); if (sel) sel.value = LANG;
  if (typeof window.IR_onLang === "function") window.IR_onLang();
}
function setLang(l){
  if (!GAME_STRINGS[l]) return;
  LANG = l;
  try { localStorage.setItem("ir-lang", l); } catch (e) {}
  applyI18n();
}
document.addEventListener("DOMContentLoaded", () => {
  const sel = $("langSel");
  if (sel){
    sel.innerHTML = LANGS.map(([c, n]) => `<option value="${c}">${n}</option>`).join("");
    sel.value = LANG;
    sel.addEventListener("change", () => setLang(sel.value));
  }
  applyI18n();
});
