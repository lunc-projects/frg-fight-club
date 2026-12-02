"use strict";

(function () {
  const CHAIN_ID = "columbus-5";
  // UI precheck only; server-side ADR-36 verification remains authoritative.
  const OWNER_ADDRESS_SUFFIX = "66g";
  const CHALLENGE_LOCK_KEY = "frog-fight-owner-auth-test-v1:challenge-claimed";
  const CHALLENGE_ID_PATTERN = /^[A-Za-z0-9_-]{22}$/;
  const PURPOSE_LINE = "Purpose: Open the Frog Fight owner panel only. No transaction or asset transfer.";
  const byId = (id) => document.getElementById(id);
  const connectButton = byId("connect-wallet");
  const challengeButton = byId("request-challenge");
  const signButton = byId("sign-challenge");
  const status = byId("status");
  const walletLine = byId("wallet");
  const messageSection = byId("message-section");
  const messageBox = byId("challenge-message");
  if (!connectButton || !challengeButton || !signButton || !status || !walletLine || !messageSection || !messageBox) return;

  let connectedAddress = "";
  let challenge = null;
  let challengeRequested = false;
  let signatureAttempted = false;
  let verificationAttempted = false;

  function setStatus(text) {
    status.textContent = text;
  }

  function hasPriorChallengeAttempt() {
    try { return window.localStorage.getItem(CHALLENGE_LOCK_KEY) === "1"; }
    catch (_error) { return true; }
  }

  function claimChallengeAttempt() {
    try {
      if (window.localStorage.getItem(CHALLENGE_LOCK_KEY) === "1") return false;
      window.localStorage.setItem(CHALLENGE_LOCK_KEY, "1");
      return window.localStorage.getItem(CHALLENGE_LOCK_KEY) === "1";
    } catch (_error) {
      return false;
    }
  }

  async function parseAuthResponse(response) {
    const payload = await response.json().catch(() => null);
    if (!payload || !response.ok || payload.ok !== true) {
      const code = payload && payload.error ? payload.error : `http_${response.status}`;
      throw new Error(code);
    }
    return payload;
  }

  async function postAuth(body) {
    const response = await fetch("/api/admin-auth", {
      method: "POST",
      mode: "same-origin",
      redirect: "error",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return parseAuthResponse(response);
  }

  async function getSession() {
    const response = await fetch("/api/admin-auth?action=me", {
      method: "GET",
      mode: "same-origin",
      redirect: "error",
      credentials: "same-origin",
      cache: "no-store",
    });
    return parseAuthResponse(response);
  }

  function isValidChallenge(payload) {
    if (!payload || payload.ok !== true || payload.noTransaction !== true || payload.chainId !== CHAIN_ID) return false;
    if (!CHALLENGE_ID_PATTERN.test(String(payload.challengeId || ""))) return false;
    if (typeof payload.message !== "string" || !Number.isSafeInteger(payload.expiresAt) || payload.expiresAt <= Date.now()) return false;
    if (!Number.isSafeInteger(payload.expiresInSeconds) || payload.expiresInSeconds < 1 || payload.expiresInSeconds > 300) return false;
    const lines = new Set(payload.message.split("\n"));
    return lines.has("Frog Fight owner authentication")
      && lines.has(PURPOSE_LINE)
      && lines.has(`Chain ID: ${CHAIN_ID}`)
      && lines.has(`Origin: ${window.location.origin}`)
      && lines.has(`Owner wallet: ${connectedAddress}`);
  }

  connectButton.addEventListener("click", async function connectKeplr() {
    connectButton.disabled = true;
    challengeButton.disabled = true;
    setStatus("Conectando Keplr en columbus-5…");
    try {
      const keplr = window.keplr;
      if (!keplr || typeof keplr.enable !== "function" || typeof keplr.getKey !== "function" || typeof keplr.signArbitrary !== "function") {
        throw new Error("Keplr no está disponible en este navegador.");
      }
      await keplr.enable(CHAIN_ID);
      const key = await keplr.getKey(CHAIN_ID);
      const address = key && key.bech32Address;
      if (typeof address !== "string" || !address.startsWith("terra1") || !address.endsWith(OWNER_ADDRESS_SUFFIX)) {
        connectedAddress = "";
        walletLine.hidden = true;
        throw new Error("La cuenta Keplr seleccionada no coincide con la cuenta propietaria esperada; no se solicitó challenge.");
      }
      connectedAddress = address;
      walletLine.textContent = `Cuenta conectada: terra1…${OWNER_ADDRESS_SUFFIX}`;
      walletLine.hidden = false;
      if (hasPriorChallengeAttempt()) {
        setStatus("Ya existe un intento registrado en este origen; no se solicitará otro challenge.");
        challengeButton.disabled = true;
      } else {
        challengeButton.disabled = false;
        setStatus("Keplr conectado. Aún no se ha enviado ninguna solicitud; puedes pedir el único challenge.");
      }
    } catch (error) {
      setStatus(error && error.message ? error.message : "No se pudo conectar Keplr.");
    } finally {
      connectButton.disabled = false;
    }
  });

  challengeButton.addEventListener("click", async function requestChallenge() {
    if (!connectedAddress || challengeRequested || challengeButton.disabled) return;
    challengeRequested = true;
    challengeButton.disabled = true;
    connectButton.disabled = true;
    if (!claimChallengeAttempt()) {
      setStatus("No se pudo reservar el intento único en el almacenamiento local; no se envió ninguna solicitud.");
      return;
    }

    setStatus("Solicitando el único challenge de autenticación… No se reintentará si la respuesta es incierta.");
    try {
      const payload = await postAuth({ action: "challenge" });
      if (!isValidChallenge(payload)) throw new Error("El challenge recibido no coincide con propósito, cuenta, origen, cadena o vencimiento esperados.");
      challenge = payload;
      messageBox.textContent = payload.message;
      messageSection.hidden = false;
      signButton.disabled = false;
      setStatus("Challenge listo. Revisa el mensaje completo; al continuar, Keplr solicitará una firma de mensaje, no una transacción.");
    } catch (error) {
      setStatus(`No se pudo confirmar el challenge (${error && error.message ? error.message : "error de conexión"}). El intento queda bloqueado y no se reintentará.`);
    }
  });

  signButton.addEventListener("click", async function signAndVerify() {
    if (!challenge || signatureAttempted || signButton.disabled) return;
    signatureAttempted = true;
    signButton.disabled = true;
    if (challenge.expiresAt <= Date.now()) {
      setStatus("El challenge expiró antes de la firma. No se firmará ni se solicitará otro.");
      return;
    }

    setStatus("Comprueba en Keplr el mensaje exacto. Aprobar firma un mensaje ADR-36 y no autoriza ninguna transacción.");
    try {
      const keplr = window.keplr;
      const key = await keplr.getKey(CHAIN_ID);
      if (!key || key.bech32Address !== connectedAddress) throw new Error("La cuenta activa de Keplr cambió; no se firmó el challenge.");

      const signed = await keplr.signArbitrary(CHAIN_ID, connectedAddress, challenge.message);
      const publicKey = signed && signed.pub_key && signed.pub_key.value;
      const signature = signed && signed.signature;
      if (typeof publicKey !== "string" || typeof signature !== "string") throw new Error("Keplr no devolvió una firma ADR-36 válida.");
      if (verificationAttempted) return;
      verificationAttempted = true;

      setStatus("Enviando la firma una sola vez para verificación…");
      const verified = await postAuth({
        action: "verify",
        challengeId: challenge.challengeId,
        format: "adr36",
        publicKey,
        signature,
      });
      if (verified.authenticated !== true || !Number.isSafeInteger(verified.expiresAt) || !Number.isSafeInteger(verified.sessionSeconds)) {
        throw new Error("El servidor no confirmó la sesión temporal.");
      }

      setStatus("Verificación aceptada; comprobando la sesión una sola vez…");
      const session = await getSession();
      if (session.authenticated !== true || !Number.isSafeInteger(session.expiresAt)) {
        throw new Error("La sesión no quedó confirmada por la comprobación me.");
      }
      const expiry = new Date(session.expiresAt).toLocaleTimeString();
      setStatus(`Prueba completada: ADR-36 aceptada y sesión temporal confirmada hasta aproximadamente ${expiry}. No se abrió el panel ni se consultaron settings, ledger o recompensas.`);
    } catch (error) {
      setStatus(`Prueba detenida: ${error && error.message ? error.message : "firma cancelada o error de conexión"}. No se repetirán challenge, firma ni verify desde esta página.`);
    }
  });

  if (hasPriorChallengeAttempt()) {
    setStatus("Este origen ya registra un intento de challenge; la página no permitirá generar otro.");
  }
})();
