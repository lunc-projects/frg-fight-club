/* =====================================================================
   IMPERIAL RISING — a LUNC Dev Studio original.
   Third-person sci-fi cover shooter (Three.js). Original code and art.
   Modes: Survival · Capture Point · Campaign (Mission 1). Online
   Deathmatch is shown as coming soon — it needs a multiplayer service.
   NFT weapons: read-only CW721 check (see NFT_COLLECTION below).
   ===================================================================== */
import * as THREE from "three";

/* Set this to a CW721 collection contract to enable real NFT weapon
   reads. Empty = no collection configured: the loadout shows the demo
   arsenal and says so honestly. Read-only either way — never signing. */
const NFT_COLLECTION = "";
const LCD = "https://terra-classic-lcd.publicnode.com";

/* ---------------- weapons ---------------- */
const WEAPONS = [
  { id:"pulse",   name:"PULSE CARBINE",   cls:"rifle",   rarity:"common",    dmg:12, rate:7,  range:70, spread:0.012, mag:30, reload:1.1, color:0x53e9ff, tracer:0x7df3ff },
  { id:"scatter", name:"NANO SHREDDER",   cls:"shotgun", rarity:"rare",      dmg:7,  rate:1.6,range:26, spread:0.075, mag:6,  reload:1.8, color:0x53b6ff, tracer:0x9fd0ff, pellets:6 },
  { id:"sidearm", name:"VIPER SIDEARM",   cls:"pistol",  rarity:"common",    dmg:16, rate:4,  range:45, spread:0.010, mag:12, reload:0.9, color:0xb8c7da, tracer:0xffffff },
  { id:"smg",     name:"TEMPEST SMG",     cls:"smg",     rarity:"rare",      dmg:8,  rate:11, range:42, spread:0.030, mag:40, reload:1.3, color:0x57e88f, tracer:0xa4ffc4 },
  { id:"rail",    name:"VOID RAILGUN",    cls:"rail",    rarity:"epic",      dmg:55, rate:1.1,range:110,spread:0.001, mag:5,  reload:2.0, color:0xc07dff, tracer:0xe3b8ff },
  { id:"lance",   name:"SOLAR LANCE",     cls:"rifle",   rarity:"legendary", dmg:19, rate:6,  range:80, spread:0.008, mag:24, reload:1.2, color:0xe8b64c, tracer:0xffdf8e },
];
let currentWeapon = WEAPONS[0];
let nftWeapons = [];   /* weapons derived from wallet NFTs, when configured */

/* ---------------- tiny synth sfx ---------------- */
const SFX = (() => {
  let ac = null, master = null;
  function ensure(){
    if (ac) { if (ac.state === "suspended") ac.resume(); return ac; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 0.22; master.connect(ac.destination);
    } catch (e) {}
    return ac;
  }
  function blip(freq, dur, type, vol, slide){
    if (!ensure()) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || "square"; o.frequency.setValueAtTime(freq, ac.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ac.currentTime + dur);
    g.gain.setValueAtTime(vol, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g); g.connect(master); o.start(); o.stop(ac.currentTime + dur);
  }
  function noise(dur, vol, freq){
    if (!ensure()) return;
    const n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ac.createBufferSource(); src.buffer = buf;
    const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = freq || 1800;
    const g = ac.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master); src.start();
  }
  return {
    unlock(){ ensure(); },
    shot(w){ noise(0.09, 0.5, 2400); blip(660 + (w ? w.dmg * 6 : 0), 0.08, "sawtooth", 0.12, -420); },
    enemyShot(){ noise(0.07, 0.22, 1300); blip(300, 0.07, "sawtooth", 0.06, -160); },
    hit(){ blip(1150, 0.05, "square", 0.10); },
    kill(){ blip(520, 0.16, "triangle", 0.16, -300); noise(0.14, 0.2, 900); },
    hurt(){ blip(140, 0.14, "sawtooth", 0.2, -60); noise(0.1, 0.25, 500); },
    reload(){ blip(420, 0.06, "square", 0.08); setTimeout(() => blip(640, 0.06, "square", 0.08), 130); },
    wave(){ blip(196, 0.5, "sawtooth", 0.14, 60); setTimeout(() => blip(262, 0.5, "sawtooth", 0.12, 40), 160); },
    boss(){ blip(82, 0.9, "sawtooth", 0.22, -30); noise(0.7, 0.18, 300); },
    ui(){ blip(880, 0.05, "square", 0.06); },
    point(){ blip(740, 0.12, "sine", 0.12, 220); },
  };
})();

/* ---------------- canvas texture helpers ---------------- */
function cnv(w, h, draw){
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const tx = new THREE.CanvasTexture(c);
  tx.anisotropy = 4; tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}
const groundTex = cnv(512, 512, (g, w, h) => {
  g.fillStyle = "#313947"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5200; i++){
    const v = 40 + Math.random() * 38;
    g.fillStyle = `rgba(${v + 14},${v + 18},${v + 30},${0.25 + Math.random() * 0.4})`;
    g.fillRect(Math.random() * w, Math.random() * h, 2.4, 2.4);
  }
  g.strokeStyle = "rgba(83,233,255,0.10)"; g.lineWidth = 2;
  for (let i = 0; i <= 4; i++){ g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); }
  for (let i = 0; i < 7; i++){
    const x = Math.random() * w, y = Math.random() * h, r = 14 + Math.random() * 34;
    const rg = g.createRadialGradient(x, y, 2, x, y, r);
    rg.addColorStop(0, "rgba(8,10,16,0.55)"); rg.addColorStop(1, "rgba(8,10,16,0)");
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
});
groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping; groundTex.repeat.set(10, 10);
const crateTex = cnv(256, 256, (g, w, h) => {
  g.fillStyle = "#2c3648"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(140,180,230,0.5)"; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
  g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(10, 10); g.lineTo(w - 10, h - 10); g.moveTo(w - 10, 10); g.lineTo(10, h - 10); g.stroke();
  g.fillStyle = "rgba(83,233,255,0.85)"; g.fillRect(28, h / 2 - 5, w - 56, 10);
  g.fillStyle = "rgba(232,182,76,0.9)"; g.font = "bold 26px monospace"; g.fillText("LDS-7", 26, 52);
});
const barrierTex = cnv(256, 128, (g, w, h) => {
  g.fillStyle = "#333d52"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5; i++){ g.fillStyle = i % 2 ? "#e8b64c" : "#151a26"; g.save(); g.translate(i * 56 - 8, 0); g.rotate(0.5); g.fillRect(0, -20, 26, h + 40); g.restore(); }
  g.fillStyle = "rgba(83,233,255,0.9)"; g.fillRect(0, 8, w, 5);
});
function billboardTex(lines, accent){
  return cnv(512, 256, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#0d1830"); grad.addColorStop(1, "#060a14");
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    g.strokeStyle = accent; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = accent; g.font = "bold 44px 'Segoe UI',Arial"; g.textAlign = "center";
    lines.forEach((ln, i) => g.fillText(ln, w / 2, 96 + i * 56));
    g.fillStyle = "rgba(160,200,255,0.75)"; g.font = "20px 'Segoe UI',Arial";
    g.fillText("☾ LUNC DEV STUDIO", w / 2, h - 30);
  });
}
const skyTex = cnv(2048, 1024, (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#02040a"); grad.addColorStop(0.55, "#0a1428"); grad.addColorStop(0.8, "#27354f"); grad.addColorStop(1, "#3d4a63");
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1100; i++){
    g.fillStyle = `rgba(255,255,255,${0.2 + Math.random() * 0.7})`;
    const y = Math.random() * h * 0.75, s = Math.random() < 0.94 ? 1.1 : 1.9;
    g.fillRect(Math.random() * w, y, s, s);
  }
  const px = w * 0.78, py = h * 0.3;
  const pg = g.createRadialGradient(px, py, 8, px, py, 90);
  pg.addColorStop(0, "rgba(214,228,255,0.95)"); pg.addColorStop(0.25, "rgba(160,185,235,0.5)"); pg.addColorStop(1, "rgba(160,185,235,0)");
  g.fillStyle = pg; g.beginPath(); g.arc(px, py, 90, 0, 7); g.fill();
  g.fillStyle = "#dfe9fb"; g.beginPath(); g.arc(px, py, 26, 0, 7); g.fill();
  g.fillStyle = "rgba(170,195,235,0.5)"; g.beginPath(); g.arc(px - 9, py - 6, 6, 0, 7); g.fill(); g.beginPath(); g.arc(px + 8, py + 10, 4.4, 0, 7); g.fill();
});

/* ---------------- renderer / scene ---------------- */
const container = $("game");
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05080f);
scene.fog = new THREE.Fog(0x0d1626, 62, 175);
const sky = new THREE.Mesh(new THREE.SphereGeometry(220, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }));
scene.add(sky);

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 500);
const hemi = new THREE.HemisphereLight(0xa8c6f0, 0x2a2018, 1.25); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xdfe9ff, 2.0);
sun.position.set(38, 55, 22); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -50; sun.shadow.camera.right = 50; sun.shadow.camera.top = 50; sun.shadow.camera.bottom = -50; sun.shadow.camera.far = 140;
scene.add(sun);
const rim = new THREE.DirectionalLight(0x53e9ff, 0.35); rim.position.set(-30, 20, -40); scene.add(rim);

/* ---------------- arena ---------------- */
const ARENA_R = 46;
const covers = [];   /* {x,z,hw,hd,h} axis-aligned cover boxes */
const ground = new THREE.Mesh(new THREE.CircleGeometry(ARENA_R + 16, 48), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.95, metalness: 0.05 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

const crateMat = new THREE.MeshStandardMaterial({ map: crateTex, roughness: 0.7, metalness: 0.25 });
const barrierMat = new THREE.MeshStandardMaterial({ map: barrierTex, roughness: 0.6, metalness: 0.3 });
const blockMat = new THREE.MeshStandardMaterial({ color: 0x39445c, roughness: 0.8, metalness: 0.2 });
const crateGeo = new THREE.BoxGeometry(2.2, 1.1, 2.2);
const barrierGeo = new THREE.BoxGeometry(3.4, 1.1, 0.7);
const blockGeo = new THREE.BoxGeometry(3, 2.6, 3);

function addCover(geo, mat, x, z, rotY, hw, hd, h){
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, h / 2, z); m.rotation.y = rotY || 0;
  m.castShadow = true; m.receiveShadow = true; scene.add(m);
  covers.push({ x, z, hw, hd, h, rot: rotY || 0 });
  return m;
}
/* cover layout — mirrored pairs + center pieces */
[[10, -8, 0], [-10, -8, 0], [18, 6, 0], [-18, 6, 0], [6, 14, 0], [-6, 14, 0], [24, -16, 0], [-24, -16, 0]].forEach(([x, z]) => addCover(crateGeo, crateMat, x, z, 0, 1.1, 1.1, 1.1));
[[0, -2, 0], [14, -20, 0], [-14, -20, 0], [26, 12, Math.PI / 2], [-26, 12, Math.PI / 2], [0, 26, 0], [8, -30, 0], [-8, -30, 0]].forEach(([x, z, r]) => {
  const swap = Math.abs(r) > 0.1;
  addCover(barrierGeo, barrierMat, x, z, r, swap ? 0.35 : 1.7, swap ? 1.7 : 0.35, 1.1);
});
addCover(blockGeo, blockMat, 20, 24, 0.4, 1.9, 1.9, 2.6);
addCover(blockGeo, blockMat, -20, 24, -0.4, 1.9, 1.9, 2.6);
addCover(blockGeo, blockMat, 0, -38, 0, 1.9, 1.9, 2.6);

/* perimeter wall + emissive pylons */
{
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1c2639, roughness: 0.85, metalness: 0.3, emissive: 0x0a2a3a, emissiveIntensity: 0.4 });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(ARENA_R + 2, ARENA_R + 2, 5, 48, 1, true), wallMat);
  wall.position.y = 2.5; scene.add(wall);
  const pyGeo = new THREE.BoxGeometry(0.5, 6.5, 0.5);
  const pyMat = new THREE.MeshStandardMaterial({ color: 0x22304a, emissive: 0x53e9ff, emissiveIntensity: 0.9, roughness: 0.4 });
  for (let i = 0; i < 12; i++){
    const a = (i / 12) * Math.PI * 2;
    const p = new THREE.Mesh(pyGeo, pyMat);
    p.position.set(Math.cos(a) * (ARENA_R + 1.4), 3.25, Math.sin(a) * (ARENA_R + 1.4));
    scene.add(p);
  }
}
/* billboards — studio branding in the arena */
function addBillboard(tex, x, z, ry){
  const m = new THREE.Mesh(new THREE.PlaneGeometry(13, 6.5), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, fog: false }));
  m.position.set(x, 6.4, z); m.rotation.y = ry; scene.add(m);
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6.4, 0.4), blockMat);
  post.position.set(x, 3.2, z); scene.add(post);
}
addBillboard(billboardTex(["IMPERIAL", "RISING"], "#53e9ff"), 0, -ARENA_R + 3, 0);
addBillboard(billboardTex(["LUNC DEV", "STUDIO"], "#e8b64c"), -ARENA_R + 6, 14, Math.PI / 2.6);
addBillboard(billboardTex(["LUNA", "CLASSIC"], "#e8b64c"), ARENA_R - 6, 14, -Math.PI / 2.6);
addBillboard(billboardTex(["HOLD THE", "LINE"], "#53e9ff"), 0, ARENA_R - 3, Math.PI);

/* capture point pad */
const POINT_POS = new THREE.Vector3(0, 0, -18);
const POINT_R = 4.2;
{
  const pad = new THREE.Mesh(new THREE.CircleGeometry(POINT_R, 32), new THREE.MeshStandardMaterial({ color: 0x10333d, emissive: 0x53e9ff, emissiveIntensity: 0.35, roughness: 0.5 }));
  pad.rotation.x = -Math.PI / 2; pad.position.set(POINT_POS.x, 0.02, POINT_POS.z); scene.add(pad);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(POINT_R, 0.09, 8, 40), new THREE.MeshBasicMaterial({ color: 0x53e9ff }));
  ring.rotation.x = Math.PI / 2; ring.position.set(POINT_POS.x, 0.1, POINT_POS.z); scene.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 26, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x53e9ff, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false }));
  beam.position.set(POINT_POS.x, 13, POINT_POS.z); scene.add(beam);
}
const SPAWN_GATES = [new THREE.Vector3(-ARENA_R + 4, 0, -30), new THREE.Vector3(ARENA_R - 4, 0, -30), new THREE.Vector3(0, 0, ARENA_R - 5), new THREE.Vector3(-ARENA_R + 5, 0, 22), new THREE.Vector3(ARENA_R - 5, 0, 22)];

/* ---------------- collision helpers ---------------- */
function collideCircle(pos, radius){
  /* keep inside arena */
  const d = Math.hypot(pos.x, pos.z), max = ARENA_R - 0.6;
  if (d > max){ pos.x *= max / d; pos.z *= max / d; }
  for (const c of covers){
    const dx = pos.x - c.x, dz = pos.z - c.z;
    const px = c.hw + radius - Math.abs(dx), pz = c.hd + radius - Math.abs(dz);
    if (px > 0 && pz > 0){
      if (px < pz) pos.x = c.x + (dx > 0 ? c.hw + radius : -c.hw - radius);
      else pos.z = c.z + (dz > 0 ? c.hd + radius : -c.hd - radius);
    }
  }
}
const _ray = new THREE.Ray();
function segBlocked(a, b){
  /* true if any cover box blocks the segment a->b */
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length(); if (len < 0.01) return false;
  dir.normalize();
  _ray.origin.copy(a); _ray.direction.copy(dir);
  for (const c of covers){
    const box = new THREE.Box3(
      new THREE.Vector3(c.x - c.hw, 0, c.z - c.hd),
      new THREE.Vector3(c.x + c.hw, c.h, c.z + c.hd));
    const hit = _ray.intersectBox(box, new THREE.Vector3());
    if (hit && a.distanceTo(hit) < len - 0.05) return true;
  }
  return false;
}
function nearestCoverFace(pos){
  /* nearest cover + the outward face normal the actor should hug */
  let best = null, bd = 1.6;
  for (const c of covers){
    if (c.h > 1.6) continue; /* only low cover is hug-able */
    const dx = pos.x - c.x, dz = pos.z - c.z;
    const ex = Math.abs(dx) - c.hw, ez = Math.abs(dz) - c.hd;
    const dist = Math.hypot(Math.max(ex, 0), Math.max(ez, 0));
    if (dist < bd){
      bd = dist;
      const n = Math.abs(dx) / (c.hw + 0.001) > Math.abs(dz) / (c.hd + 0.001)
        ? { x: Math.sign(dx) || 1, z: 0 } : { x: 0, z: Math.sign(dz) || 1 };
      best = { cover: c, nx: n.x, nz: n.z };
    }
  }
  return best;
}

/* ---------------- character factory ---------------- */
const geoCache = {
  torso: new THREE.BoxGeometry(0.62, 0.78, 0.34),
  head: new THREE.BoxGeometry(0.34, 0.36, 0.34),
  legL: new THREE.BoxGeometry(0.2, 0.82, 0.24),
  arm: new THREE.BoxGeometry(0.16, 0.72, 0.2),
  gun: new THREE.BoxGeometry(0.09, 0.16, 0.78),
  gunBarrel: new THREE.BoxGeometry(0.05, 0.05, 0.4),
};
function makeSoldier(palette, scale){
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: palette.body, roughness: 0.5, metalness: 0.35, emissive: palette.body, emissiveIntensity: 0.22 });
  const dark = new THREE.MeshStandardMaterial({ color: palette.dark, roughness: 0.7, metalness: 0.3 });
  const glow = new THREE.MeshStandardMaterial({ color: palette.glow, emissive: palette.glow, emissiveIntensity: 1.6, roughness: 0.3 });
  const hips = new THREE.Group(); hips.position.y = 0.86; g.add(hips);
  const legL = new THREE.Mesh(geoCache.legL, dark); legL.position.set(-0.16, -0.42, 0); legL.geometry.translate(0, 0, 0); hips.add(legL);
  const legR = new THREE.Mesh(geoCache.legL, dark); legR.position.set(0.16, -0.42, 0); hips.add(legR);
  /* pivot legs at hip: wrap in groups */
  const legLP = new THREE.Group(); legLP.position.set(-0.16, 0.86, 0); legL.position.set(0, -0.41, 0); g.add(legLP); legLP.add(legL); hips.remove(legL);
  const legRP = new THREE.Group(); legRP.position.set(0.16, 0.86, 0); legR.position.set(0, -0.41, 0); g.add(legRP); legRP.add(legR); hips.remove(legR);
  g.remove(hips);
  const torsoG = new THREE.Group(); torsoG.position.y = 0.86; g.add(torsoG);
  const torso = new THREE.Mesh(geoCache.torso, mat); torso.position.y = 0.39; torso.castShadow = true; torsoG.add(torso);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.09, 0.36), glow); stripe.position.y = 0.52; torsoG.add(stripe);
  const head = new THREE.Mesh(geoCache.head, dark); head.position.y = 0.98; head.castShadow = true; torsoG.add(head);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.02), glow); visor.position.set(0, 1.0, 0.18); torsoG.add(visor);
  const armLP = new THREE.Group(); armLP.position.set(-0.4, 0.72, 0); const armL = new THREE.Mesh(geoCache.arm, mat); armL.position.y = -0.3; armLP.add(armL); torsoG.add(armLP);
  const armRP = new THREE.Group(); armRP.position.set(0.4, 0.72, 0); const armR = new THREE.Mesh(geoCache.arm, mat); armR.position.y = -0.3; armRP.add(armR); torsoG.add(armRP);
  const gun = new THREE.Group();
  const gunBody = new THREE.Mesh(geoCache.gun, dark); gun.add(gunBody);
  const barrel = new THREE.Mesh(geoCache.gunBarrel, glow); barrel.position.set(0, 0.03, -0.55); gun.add(barrel);
  gun.position.set(0.3, 0.56, -0.42); torsoG.add(gun);
  g.scale.setScalar(scale || 1);
  scene.add(g);
  return { group: g, torsoG, legLP, legRP, armLP, armRP, gun, mat, glow, baseScale: scale || 1, walkPhase: Math.random() * 6 };
}
function animateSoldier(s, speed, dt, aiming, crouch){
  s.walkPhase += dt * (speed > 0.2 ? speed * 2.4 : 0);
  const sw = speed > 0.2 ? Math.sin(s.walkPhase) * 0.55 : 0;
  s.legLP.rotation.x = sw; s.legRP.rotation.x = -sw;
  const targetTorsoY = crouch ? 0.55 : 0.86;
  s.torsoG.position.y += (targetTorsoY - s.torsoG.position.y) * Math.min(1, dt * 10);
  if (crouch){ s.legLP.rotation.x = -1.15; s.legRP.rotation.x = 0.55; }
  if (aiming){
    s.armRP.rotation.x = -1.35; s.armLP.rotation.x = -1.15;
    s.gun.position.set(0.3, 0.62, -0.42);
  } else {
    s.armRP.rotation.x = sw * 0.6 - 0.25; s.armLP.rotation.x = -sw * 0.6 - 0.25;
    s.gun.position.set(0.34, 0.26, -0.18);
  }
}

/* ---------------- effects: tracers + particles + flashes ---------------- */
const tracers = [];
{
  const geo = new THREE.BoxGeometry(0.045, 0.045, 1);
  for (let i = 0; i < 40; i++){
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.visible = false; scene.add(m); tracers.push({ mesh: m, life: 0 });
  }
}
function fireTracer(a, b, color){
  const tr = tracers.find(x => x.life <= 0); if (!tr) return;
  const len = a.distanceTo(b);
  tr.mesh.position.copy(a).lerp(b, 0.5);
  tr.mesh.scale.set(1, 1, len);
  tr.mesh.lookAt(b);
  tr.mesh.material.color.setHex(color);
  tr.mesh.material.opacity = 0.9; tr.mesh.visible = true; tr.life = 0.06;
}
const P_COUNT = 240;
const pGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(P_COUNT * 3);
const pVel = new Float32Array(P_COUNT * 3);
const pLife = new Float32Array(P_COUNT);
pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
const points = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xffc37d, size: 0.14, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
points.frustumCulled = false; scene.add(points);
let pCursor = 0;
function burst(pos, n, color, speed){
  points.material.color.setHex(color);
  for (let i = 0; i < n; i++){
    const k = pCursor; pCursor = (pCursor + 1) % P_COUNT;
    pPos[k * 3] = pos.x; pPos[k * 3 + 1] = pos.y; pPos[k * 3 + 2] = pos.z;
    pVel[k * 3] = (Math.random() - 0.5) * speed; pVel[k * 3 + 1] = Math.random() * speed * 0.9; pVel[k * 3 + 2] = (Math.random() - 0.5) * speed;
    pLife[k] = 0.35 + Math.random() * 0.3;
  }
}
function updateParticles(dt){
  for (let k = 0; k < P_COUNT; k++){
    if (pLife[k] <= 0){ pPos[k * 3 + 1] = -50; continue; }
    pLife[k] -= dt;
    pVel[k * 3 + 1] -= 5.5 * dt;
    pPos[k * 3] += pVel[k * 3] * dt; pPos[k * 3 + 1] += pVel[k * 3 + 1] * dt; pPos[k * 3 + 2] += pVel[k * 3 + 2] * dt;
    if (pPos[k * 3 + 1] < 0.03) pPos[k * 3 + 1] = 0.03;
  }
  pGeo.attributes.position.needsUpdate = true;
  for (const tr of tracers){
    if (tr.life > 0){ tr.life -= dt; tr.mesh.material.opacity = Math.max(0, tr.life / 0.06) * 0.9; if (tr.life <= 0) tr.mesh.visible = false; }
  }
}
const flashLight = new THREE.PointLight(0xffd9a0, 0, 12); scene.add(flashLight);
function muzzle(pos, color){
  flashLight.position.copy(pos); flashLight.color.setHex(color); flashLight.intensity = 14;
  burst(pos, 3, color, 1.6);
}

/* ---------------- player ---------------- */
const player = {
  soldier: makeSoldier({ body: 0x2e4a73, dark: 0x141c2c, glow: 0x53e9ff }, 1),
  pos: new THREE.Vector3(0, 0, 33),
  hp: 100, maxHp: 100, alive: true,
  yaw: 0,           /* facing -z spawn side */
  inCover: null,          /* {cover, nx, nz} */
  aiming: false, firing: false,
  lastHurt: -99, fireCd: 0, ammo: 30, reloading: 0,
  speedNow: 0,
};
player.soldier.group.position.copy(player.pos);
function equipWeapon(w){
  currentWeapon = w;
  player.ammo = w.mag;
  const accent = player.soldier.gun.children[1];
  if (accent) accent.material = new THREE.MeshStandardMaterial({ color: w.color, emissive: w.color, emissiveIntensity: 1.8, roughness: 0.3 });
  player.soldier.gun.scale.set(1, 1, w.cls === "rail" ? 1.5 : w.cls === "shotgun" ? 1.15 : w.cls === "pistol" ? 0.7 : 1);
  $("wepName").textContent = w.name;
  updateAmmoHud();
  renderWeaponGrid();
  const mw = $("menuWeaponName"); if (mw) mw.textContent = w.name;
  const ml = $("menuWeaponLine"); if (ml) ml.textContent = `${t("statDmg")} ${w.dmg} · ${t("statRate")} ${w.rate}/s · ${t("statRange")} ${w.range}m`;
}
function updateAmmoHud(){ $("ammo").innerHTML = player.reloading > 0 ? "···" : `${player.ammo} <small>/ ∞</small>`; }

/* ---------------- input ---------------- */
const keys = {};
let camYaw = 0, camPitch = 0.16;
const joy = { active: false, x: 0, y: 0, mag: 0 };
const look = { active: false, lastX: 0, lastY: 0 };
let touchAim = false, touchFire = false;
const isTouch = ("ontouchstart" in window) || navigator.maxTouchPoints > 0;
if (isTouch) document.body.classList.add("touch");

addEventListener("keydown", e => {
  keys[e.code] = true;
  if (e.code === "KeyR") startReload();
  if (e.code === "KeyC" || e.code === "KeyQ") toggleCover();
  if (e.code === "Escape" && G.state === "playing") pauseGame();
});
addEventListener("keyup", e => { keys[e.code] = false; });
let mouseAim = false;
renderer.domElement.addEventListener("mousedown", e => {
  if (G.state !== "playing") return;
  if (e.button === 0) player.firing = true;
  if (e.button === 2) mouseAim = true;
});
addEventListener("mouseup", e => {
  if (e.button === 0) player.firing = false;
  if (e.button === 2) mouseAim = false;
});
renderer.domElement.addEventListener("contextmenu", e => e.preventDefault());
renderer.domElement.addEventListener("click", () => {
  if (G.state === "playing" && !isTouch && document.pointerLockElement !== renderer.domElement)
    renderer.domElement.requestPointerLock();
});
document.addEventListener("pointerlockchange", () => {
  if (document.pointerLockElement !== renderer.domElement && G.state === "playing" && !isTouch) pauseGame();
});
addEventListener("mousemove", e => {
  if (document.pointerLockElement !== renderer.domElement || G.state !== "playing") return;
  camYaw -= e.movementX * 0.0023;
  camPitch = THREE.MathUtils.clamp(camPitch + e.movementY * 0.0021, -0.25, 0.75);
});
/* touch: joystick */
const joyBase = $("joyBase"), joyKnob = $("joyKnob");
function joyCenter(){ const r = joyBase.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, rad: r.width / 2 }; }
joyBase.addEventListener("touchstart", e => { joy.active = true; joyMove(e); e.preventDefault(); }, { passive: false });
joyBase.addEventListener("touchmove", e => { joyMove(e); e.preventDefault(); }, { passive: false });
joyBase.addEventListener("touchend", e => { joy.active = false; joy.x = joy.y = joy.mag = 0; joyKnob.style.transform = "translate(-50%,-50%)"; e.preventDefault(); }, { passive: false });
function joyMove(e){
  const t = e.changedTouches[0], c = joyCenter();
  let dx = t.clientX - c.x, dy = t.clientY - c.y;
  const d = Math.hypot(dx, dy), max = c.rad - 6;
  if (d > max){ dx *= max / d; dy *= max / d; }
  joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  joy.x = dx / max; joy.y = dy / max; joy.mag = Math.min(1, d / max);
}
/* touch: look drag anywhere else on the canvas + buttons */
renderer.domElement.addEventListener("touchstart", e => {
  if (G.state !== "playing") return;
  const t = e.changedTouches[0];
  look.active = true; look.lastX = t.clientX; look.lastY = t.clientY;
}, { passive: true });
renderer.domElement.addEventListener("touchmove", e => {
  if (!look.active || G.state !== "playing") return;
  const t = e.changedTouches[0];
  camYaw -= (t.clientX - look.lastX) * 0.0052;
  camPitch = THREE.MathUtils.clamp(camPitch + (t.clientY - look.lastY) * 0.0046, -0.25, 0.75);
  look.lastX = t.clientX; look.lastY = t.clientY;
}, { passive: true });
renderer.domElement.addEventListener("touchend", () => { look.active = false; }, { passive: true });
function bindBtn(id, down, up){
  const el = $(id);
  el.addEventListener("touchstart", e => { el.classList.add("held"); down(); e.preventDefault(); }, { passive: false });
  el.addEventListener("touchend", e => { el.classList.remove("held"); if (up) up(); e.preventDefault(); }, { passive: false });
}
bindBtn("btnFire", () => { touchFire = true; }, () => { touchFire = false; });
bindBtn("btnAim", () => { touchAim = true; }, () => { touchAim = false; });
bindBtn("btnCover", () => { toggleCover(); }, null);

/* ---------------- cover ---------------- */
function toggleCover(){
  if (G.state !== "playing" || !player.alive) return;
  if (player.inCover){ player.inCover = null; return; }
  const f = nearestCoverFace(player.pos);
  if (f){
    player.inCover = f;
    player.pos.x = f.cover.x + f.nx * (f.cover.hw + 0.55) * (f.nx !== 0 ? 1 : 0) + (f.nx === 0 ? THREE.MathUtils.clamp(player.pos.x - f.cover.x, -f.cover.hw + 0.3, f.cover.hw - 0.3) : 0);
    player.pos.z = f.cover.z + f.nz * (f.cover.hd + 0.55) * (f.nz !== 0 ? 1 : 0) + (f.nz === 0 ? THREE.MathUtils.clamp(player.pos.z - f.cover.z, -f.cover.hd + 0.3, f.cover.hd - 0.3) : 0);
    player.yaw = Math.atan2(-f.nx, -f.nz) + Math.PI;
    SFX.ui();
  }
}
function playerCrouch(){ return !!player.inCover && !player.aiming && !(player.firing || touchFire); }

/* ---------------- combat: player shooting ---------------- */
function startReload(){
  const w = currentWeapon;
  if (player.reloading > 0 || player.ammo >= w.mag) return;
  player.reloading = w.reload; SFX.reload(); updateAmmoHud();
}
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
function gunTipWorld(){
  return player.soldier.gun.getWorldPosition(new THREE.Vector3());
}
function playerShoot(){
  const w = currentWeapon;
  if (player.ammo <= 0){ startReload(); return; }
  player.ammo--;
  SFX.shot(w);
  const tip = gunTipWorld();
  muzzle(tip, w.tracer);
  flashLight.intensity = 12;
  /* aim direction from camera through crosshair */
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  const origin = camera.position.clone();
  const pellets = w.pellets || 1;
  for (let p = 0; p < pellets; p++){
    const d = dir.clone();
    d.x += (Math.random() - 0.5) * 2 * w.spread * (player.aiming ? 0.55 : 1);
    d.y += (Math.random() - 0.5) * 2 * w.spread * (player.aiming ? 0.55 : 1);
    d.z += (Math.random() - 0.5) * 2 * w.spread;
    d.normalize();
    /* find nearest enemy hit along ray vs cover block */
    let bestT = w.range, bestEnemy = null;
    for (const e of enemies){
      if (!e.alive || e.ducked) continue;
      for (const [hy, hr] of [[e.chestY(), 0.66], [0.72 * e.soldier.baseScale, 0.55]]){
        const c = _v1.set(e.pos.x, hy, e.pos.z);
        const to = _v2.copy(c).sub(origin);
        const tca = to.dot(d);
        if (tca < 0 || tca > bestT) continue;
        const d2 = to.lengthSq() - tca * tca;
        const r = hr * e.soldier.baseScale;
        if (d2 < r * r){ bestT = tca; bestEnemy = e; }
      }
    }
    const hitPoint = origin.clone().addScaledVector(d, bestT);
    /* does a cover block the shot before the target? */
    const blockT = coverBlockDistance(origin, d, bestT);
    if (bestEnemy && blockT == null){
      damageEnemy(bestEnemy, w.dmg, hitPoint);
      fireTracer(tip, hitPoint, w.tracer);
    } else {
      const end = blockT != null ? origin.clone().addScaledVector(d, blockT) : origin.clone().addScaledVector(d, Math.min(bestT, w.range));
      fireTracer(tip, end, w.tracer);
      if (blockT != null) burst(end, 4, 0xffc37d, 2.2);
    }
  }
  if (player.ammo <= 0) startReload();
  updateAmmoHud();
}
function coverBlockDistance(origin, dir, maxT){
  _ray.origin.copy(origin); _ray.direction.copy(dir);
  let best = null;
  for (const c of covers){
    const box = new THREE.Box3(
      new THREE.Vector3(c.x - c.hw, 0, c.z - c.hd),
      new THREE.Vector3(c.x + c.hw, c.h, c.z + c.hd));
    const hit = _ray.intersectBox(box, _v3);
    if (hit){
      const t = origin.distanceTo(hit);
      if (t > 1.2 && t < maxT - 0.1 && (best == null || t < best)) best = t;
    }
  }
  return best;
}

/* ---------------- enemies ---------------- */
const enemies = [];
const ENEMY_PALETTES = [
  { body: 0x5c2320, dark: 0x241012, glow: 0xff5a4b },
  { body: 0x4a2d52, dark: 0x1c1024, glow: 0xc07dff },
  { body: 0x63501e, dark: 0x241b08, glow: 0xe8b64c },
];
function makeEnemy(isBoss, wave){
  const s = makeSoldier(isBoss ? { body: 0x701d16, dark: 0x200a08, glow: 0xff2a1a } : ENEMY_PALETTES[Math.floor(Math.random() * ENEMY_PALETTES.length)], isBoss ? 1.85 : 1);
  const gate = SPAWN_GATES[Math.floor(Math.random() * SPAWN_GATES.length)];
  const e = {
    soldier: s, isBoss: !!isBoss,
    pos: gate.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, 0, (Math.random() - 0.5) * 4)),
    hp: isBoss ? 900 + wave * 120 : 42 + wave * 7, maxHp: 0,
    yaw: 0, state: "advance", coverSpot: null, ducked: false,
    peekT: 1 + Math.random() * 2, duckT: 0, fireCd: 1 + Math.random() * 1.5,
    alive: true, speedNow: 0, hitFlash: 0,
    chestY(){ return (this.ducked ? 0.98 : 1.32) * this.soldier.baseScale; },
  };
  e.maxHp = e.hp;
  /* health bar sprite */
  const barC = document.createElement("canvas"); barC.width = 64; barC.height = 10;
  e.barCtx = barC.getContext("2d");
  e.barTex = new THREE.CanvasTexture(barC);
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: e.barTex, depthTest: false, transparent: true }));
  spr.scale.set(1.5 * e.soldier.baseScale, 0.23 * e.soldier.baseScale, 1);
  spr.position.y = 2.35 * e.soldier.baseScale;
  s.group.add(spr); e.bar = spr;
  drawEnemyBar(e);
  s.group.position.copy(e.pos);
  enemies.push(e);
  return e;
}
function drawEnemyBar(e){
  const g = e.barCtx, f = Math.max(0, e.hp / e.maxHp);
  g.clearRect(0, 0, 64, 10);
  g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(0, 0, 64, 10);
  g.fillStyle = e.isBoss ? "#ff2a1a" : (f > 0.45 ? "#ff7a3c" : "#ff3b30");
  g.fillRect(1, 1, 62 * f, 8);
  e.barTex.needsUpdate = true;
}
function damageEnemy(e, dmg, at){
  if (!e.alive) return;
  e.hp -= dmg; e.hitFlash = 0.09;
  e.soldier.mat.emissive = new THREE.Color(0xff4030); e.soldier.mat.emissiveIntensity = 0.9;
  burst(at || _v1.set(e.pos.x, e.chestY(), e.pos.z), 5, 0xff9a6b, 2.6);
  SFX.hit(); flashHitmark();
  drawEnemyBar(e);
  if (e.isBoss) updateBossBar();
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e){
  e.alive = false;
  G.score += e.isBoss ? 1000 : 100; G.kills++;
  SFX.kill();
  burst(_v1.set(e.pos.x, 1, e.pos.z), 22, e.isBoss ? 0xff5a4b : 0xffc37d, 4);
  scene.remove(e.soldier.group);
  if (e.isBoss){ G.bossAlive = false; centerMsg(""); $("bossWrap").style.display = "none"; }
  updateHud();
}
function enemyShoot(e){
  const w = currentWeapon; /* tracers only; damage model below */
  const from = _v1.set(e.pos.x, e.chestY() + 0.12, e.pos.z).clone();
  const target = _v2.set(player.pos.x, playerCrouch() ? 0.95 : 1.3, player.pos.z).clone();
  SFX.enemyShot();
  muzzle(from, 0xff8a5a);
  /* cover between enemy and player blocks the shot */
  if (segBlocked(from, target)){
    const mid = from.clone().lerp(target, 0.45);
    fireTracer(from, mid, 0xff8a5a); burst(mid, 3, 0xffc37d, 1.8);
    return;
  }
  fireTracer(from, target, 0xff8a5a);
  /* hit chance: lower when player is in cover / moving fast / far */
  let chance = e.isBoss ? 0.34 : 0.30;
  if (player.inCover && !player.aiming) chance = 0.05;
  else if (player.inCover) chance = 0.16;
  if (player.speedNow > 5.2) chance *= 0.55;
  const dist = from.distanceTo(target);
  if (dist > 34) chance *= 0.7;
  if (Math.random() < chance) hurtPlayer(e.isBoss ? 11 : 7);
}
function hurtPlayer(dmg){
  if (!player.alive || G.state !== "playing") return;
  player.hp -= dmg; player.lastHurt = G.time;
  SFX.hurt();
  const v = $("vig"); v.style.opacity = 0.95; setTimeout(() => { v.style.opacity = 0; }, 130);
  updateHud();
  if (player.hp <= 0){ player.hp = 0; player.alive = false; endMission(false); }
}
function pickCoverSpot(e){
  /* a free hug-spot on a low cover, biased toward the player / point */
  const anchor = G.mode === "capture" && Math.random() < 0.55 ? POINT_POS : player.pos;
  let best = null, bs = 1e9;
  for (const c of covers){
    if (c.h > 1.6) continue;
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){
      const sx = c.x + nx * (c.hw + 0.55), sz = c.z + nz * (c.hd + 0.55);
      if (Math.abs(sx) > ARENA_R - 2 || Math.abs(sz) > ARENA_R - 2) continue;
      /* face must look toward anchor: spot on the far side of cover from anchor is wrong; we want spot between cover and enemy spawn side — take spot whose outward normal points AWAY from anchor (enemy hides on far side) */
      const toAnchor = Math.sign((anchor.x - c.x) * nx + (anchor.z - c.z) * nz);
      if (toAnchor > 0) continue;
      const taken = enemies.some(o => o !== e && o.alive && o.coverSpot && Math.abs(o.coverSpot.x - sx) < 1.4 && Math.abs(o.coverSpot.z - sz) < 1.4);
      if (taken) continue;
      const dAnchor = Math.hypot(sx - anchor.x, sz - anchor.z);
      const dSelf = Math.hypot(sx - e.pos.x, sz - e.pos.z);
      const score = dSelf + Math.abs(dAnchor - 17) * 0.6;
      if (score < bs){ bs = score; best = { x: sx, z: sz, nx, nz, cover: c }; }
    }
  }
  return best;
}
function updateEnemy(e, dt){
  if (!e.alive) return;
  if (e.hitFlash > 0){ e.hitFlash -= dt; if (e.hitFlash <= 0){ e.soldier.mat.emissiveIntensity = 0; } }
  const toPlayer = _v1.copy(player.pos).sub(e.pos); toPlayer.y = 0;
  const distP = toPlayer.length();
  let moveTarget = null, wantSpeed = 0;
  if (e.isBoss){
    /* boss: slow advance on the player, volleys while exposed */
    if (distP > 13){ moveTarget = player.pos; wantSpeed = 1.7; }
    e.ducked = false;
    e.fireCd -= dt;
    if (e.fireCd <= 0 && distP < 55 && !segBlocked(_v2.set(e.pos.x, e.chestY(), e.pos.z), _v3.set(player.pos.x, 1.2, player.pos.z))){
      enemyShoot(e); e.fireCd = 0.55 + Math.random() * 0.5;
    }
  } else if (e.state === "advance"){
    if (!e.coverSpot) e.coverSpot = pickCoverSpot(e);
    if (e.coverSpot){
      moveTarget = _v2.set(e.coverSpot.x, 0, e.coverSpot.z); wantSpeed = 3.4;
      if (Math.hypot(e.pos.x - e.coverSpot.x, e.pos.z - e.coverSpot.z) < 0.5){ e.state = "cover"; e.duckT = 0.4 + Math.random() * 1.2; e.ducked = true; }
    } else { moveTarget = player.pos; wantSpeed = 3.0; if (distP < 15) { e.state = "cover"; e.ducked = false; } }
  } else { /* in cover: peek / duck cycle */
    if (e.coverSpot){
      /* spot normal points from cover to the enemy; the enemy faces back
         across the cover toward the arena: direction (-nx,-nz) */
      e.yaw = Math.atan2(e.coverSpot.nx, e.coverSpot.nz);
    } else {
      e.yaw = Math.atan2(toPlayer.x, toPlayer.z) + Math.PI;
    }
    if (e.ducked){
      e.duckT -= dt;
      if (e.duckT <= 0){ e.ducked = false; e.peekT = 0.9 + Math.random() * 1.6; e.fireCd = 0.25; }
    } else {
      e.peekT -= dt; e.fireCd -= dt;
      if (e.fireCd <= 0 && distP < 50){ enemyShoot(e); e.fireCd = 0.5 + Math.random() * 0.8; }
      if (e.peekT <= 0){ e.ducked = true; e.duckT = 0.7 + Math.random() * 1.6;
        if (Math.random() < 0.3){ e.state = "advance"; e.coverSpot = null; } /* reposition sometimes */
      }
    }
  }
  if (moveTarget){
    const dir = _v2.copy(moveTarget).sub(e.pos); dir.y = 0;
    const d = dir.length();
    if (d > 0.25){
      dir.normalize();
      e.pos.addScaledVector(dir, Math.min(wantSpeed * dt, d));
      e.yaw = Math.atan2(dir.x, dir.z) + Math.PI;
      e.speedNow = wantSpeed;
    } else e.speedNow = 0;
  } else e.speedNow = 0;
  collideCircle(e.pos, 0.45 * e.soldier.baseScale);
  e.soldier.group.position.copy(e.pos);
  e.soldier.group.rotation.y = e.yaw;
  animateSoldier(e.soldier, e.speedNow, dt, !e.ducked && e.state === "cover" || e.isBoss, e.ducked);
}

/* ---------------- game state / modes ---------------- */
const G = {
  state: "menu", mode: "survival", time: 0,
  wave: 0, score: 0, kills: 0,
  spawnQueue: 0, spawnT: 0, betweenT: 0, bossAlive: false,
  capture: 0, captureTickT: 0, startedAt: 0,
};
function aliveCount(){ return enemies.filter(e => e.alive).length; }
function waveSize(wave){ return Math.min(3 + wave * 2, 16); }
function startWave(n){
  G.wave = n; G.spawnQueue = waveSize(n); G.spawnT = 0.5;
  const bossWave = (G.mode === "campaign" && n === 5) || (G.mode === "survival" && n % 5 === 0);
  if (bossWave) G.spawnQueue += 0; /* boss added separately at spawn end */
  G.bossPending = bossWave;
  centerMsg(t("wave") + " " + n);
  SFX.wave();
  updateHud();
}
function startMission(mode){
  G.mode = mode; G.score = 0; G.kills = 0; G.wave = 0; G.capture = 0; G.bossAlive = false; G.bossPending = false;
  for (const e of enemies) if (e.alive){ scene.remove(e.soldier.group); }
  enemies.length = 0;
  player.hp = player.maxHp; player.alive = true; player.inCover = null;
  player.pos.set(0, 0, 33); player.ammo = currentWeapon.mag; player.reloading = 0;
  camYaw = 0; camPitch = 0.16;
  G.state = "playing"; G.startedAt = performance.now();
  showScreen(null); $("hud").classList.add("on");
  if (isTouch) $("touchUI").classList.add("on");
  $("capWrap").style.display = mode === "capture" ? "block" : "none";
  $("bossWrap").style.display = "none";
  if (mode === "capture"){ G.spawnQueue = 4; G.spawnT = 1; G.wave = 1; centerMsg(t("holdPoint")); }
  else startWave(1);
  updateHud(); updateAmmoHud();
  SFX.unlock();
}
function endMission(won){
  G.state = "ended";
  $("hud").classList.remove("on"); $("touchUI").classList.remove("on");
  if (document.pointerLockElement) document.exitPointerLock();
  $("endTitle").textContent = won ? "🏆 " + t("victory") : "💥 " + t("defeat");
  $("endTitle").style.color = won ? "#57e88f" : "#ff5a4b";
  $("endScore").textContent = G.score.toLocaleString();
  $("endStats").textContent = `${t("wave")} ${G.wave} · ${t("enemiesLeft")} ✕ ${G.kills}`;
  $("screen-end").classList.add("on");
  if (won) SFX.point(); else SFX.boss();
}
function pauseGame(){
  if (G.state !== "playing") return;
  G.state = "paused";
  $("screen-pause").classList.add("on");
  if (document.pointerLockElement) document.exitPointerLock();
}
function resumeGame(){
  if (G.state !== "paused") return;
  G.state = "playing";
  $("screen-pause").classList.remove("on");
}
function quitToMenu(){
  G.state = "menu";
  $("screen-pause").classList.remove("on"); $("screen-end").classList.remove("on");
  $("hud").classList.remove("on"); $("touchUI").classList.remove("on");
  for (const e of enemies) if (e.alive){ scene.remove(e.soldier.group); }
  enemies.length = 0;
  showScreen("screen-menu");
}
function updateSpawner(dt){
  if (G.spawnQueue > 0){
    G.spawnT -= dt;
    if (G.spawnT <= 0 && aliveCount() < 7){
      makeEnemy(false, G.wave); G.spawnQueue--; G.spawnT = 1.1;
      updateHud();
    }
  } else if (G.bossPending && aliveCount() <= 2){
    G.bossPending = false; G.bossAlive = true;
    const b = makeEnemy(true, G.wave);
    centerMsg(t("bossWarn")); SFX.boss(); updateBossBar(); $("bossWrap").style.display = "block";
    updateHud();
  } else if (G.mode !== "capture" && aliveCount() === 0 && G.state === "playing"){
    G.betweenT += dt;
    if (G.betweenT > 2.2){
      G.betweenT = 0; G.score += 250;
      if (G.mode === "campaign" && G.wave >= 5){ endMission(true); return; }
      startWave(G.wave + 1);
    }
  }
  if (G.mode === "capture" && G.state === "playing"){
    /* steady trickle */
    if (G.spawnQueue <= 0 && aliveCount() < 4){ G.spawnQueue = 2; G.spawnT = 2; }
    const pIn = Math.hypot(player.pos.x - POINT_POS.x, player.pos.z - POINT_POS.z) < POINT_R;
    const eIn = enemies.some(e => e.alive && Math.hypot(e.pos.x - POINT_POS.x, e.pos.z - POINT_POS.z) < POINT_R);
    if (pIn && !eIn){
      G.capture = Math.min(100, G.capture + dt * 4.2);
      G.captureTickT -= dt; if (G.captureTickT <= 0){ G.captureTickT = 1; G.score += 25; SFX.point(); }
      if (G.capture >= 100){ endMission(true); return; }
    }
    $("capBar").style.width = G.capture + "%";
    $("capLbl").textContent = eIn && pIn ? t("pointContested") : `${t("capture")} ${Math.floor(G.capture)}%`;
  }
}
function updateBossBar(){
  const b = enemies.find(e => e.alive && e.isBoss);
  if (b) $("bossBar").style.width = Math.max(0, b.hp / b.maxHp * 100) + "%";
  $("bossLbl").textContent = "☠ " + t("boss");
}

/* ---------------- HUD / menus ---------------- */
let msgTimer = null;
function centerMsg(txt, ms){
  const el = $("centerMsg");
  el.textContent = txt; el.style.opacity = txt ? 1 : 0;
  if (msgTimer) clearTimeout(msgTimer);
  if (txt && ms !== 0) msgTimer = setTimeout(() => { el.style.opacity = 0; }, ms || 2100);
}
let hmTimer = null;
function flashHitmark(){
  const h = $("hitmark"); h.style.opacity = 1;
  if (hmTimer) clearTimeout(hmTimer);
  hmTimer = setTimeout(() => { h.style.opacity = 0; }, 70);
}
function updateHud(){
  $("hudWave").textContent = G.wave;
  $("hudLeft").textContent = aliveCount() + (G.spawnQueue > 0 ? "+" + G.spawnQueue : "");
  $("hudScore").textContent = G.score.toLocaleString();
  $("hpInner").style.width = Math.max(0, player.hp / player.maxHp * 100) + "%";
  $("hpInner").style.background = player.hp > 35 ? "linear-gradient(90deg,#1fae5c,#57e88f)" : "linear-gradient(90deg,#a11818,#ff5a4b)";
}
function showScreen(id){
  for (const s of ["screen-menu", "screen-modes", "screen-loadout", "screen-how"])
    $(s).classList.toggle("on", s === id);
  const lw = $("langWrap"); if (lw) lw.style.display = id ? "" : "none";
}
let selectedMode = "survival";
document.querySelectorAll(".modeCard").forEach(c => c.addEventListener("click", () => {
  document.querySelectorAll(".modeCard").forEach(x => x.classList.remove("sel"));
  c.classList.add("sel"); selectedMode = c.getAttribute("data-mode"); SFX.ui();
}));
document.querySelectorAll("[data-nav]").forEach(b => b.addEventListener("click", () => { SFX.ui(); showScreen("screen-" + b.getAttribute("data-nav")); }));
$("btnPlay").addEventListener("click", () => { SFX.ui(); showScreen("screen-modes"); });
$("btnLoadout").addEventListener("click", () => { SFX.ui(); showScreen("screen-loadout"); renderWeaponGrid(); refreshNftPanel(); });
$("btnHow").addEventListener("click", () => { SFX.ui(); showScreen("screen-how"); });
$("btnStart").addEventListener("click", () => startMission(selectedMode));
$("btnPause").addEventListener("click", () => pauseGame());
$("btnResume").addEventListener("click", () => resumeGame());
$("btnRestart").addEventListener("click", () => { $("screen-pause").classList.remove("on"); startMission(G.mode); });
$("btnQuit").addEventListener("click", () => quitToMenu());
$("btnAgain").addEventListener("click", () => { $("screen-end").classList.remove("on"); startMission(G.mode); });
$("btnEndMenu").addEventListener("click", () => quitToMenu());

/* ---------------- weapon cards ---------------- */
function drawWeaponArt(cv, w){
  const g = cv.getContext("2d"), W = cv.width, H = cv.height;
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#1b2c4d"); grad.addColorStop(1, "#0a111f");
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(83,233,255,0.14)";
  for (let x = 0; x < W; x += 18){ g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  const col = "#" + w.color.toString(16).padStart(6, "0");
  g.fillStyle = "#0d1524"; g.strokeStyle = col; g.lineWidth = 3;
  g.shadowColor = col; g.shadowBlur = 12;
  const y = H * 0.52;
  g.beginPath();
  if (w.cls === "pistol"){ g.rect(W * 0.3, y - 8, W * 0.34, 13); g.rect(W * 0.58, y + 2, 10, 26); g.rect(W * 0.3, y - 15, W * 0.2, 8); }
  else if (w.cls === "shotgun"){ g.rect(W * 0.12, y - 9, W * 0.62, 15); g.rect(W * 0.66, y - 5, W * 0.2, 8); g.rect(W * 0.2, y + 4, 12, 22); }
  else if (w.cls === "smg"){ g.rect(W * 0.18, y - 8, W * 0.52, 13); g.rect(W * 0.42, y + 4, 9, 26); g.rect(W * 0.64, y - 4, W * 0.16, 7); }
  else if (w.cls === "rail"){ g.rect(W * 0.1, y - 6, W * 0.74, 10); g.rect(W * 0.3, y - 16, W * 0.3, 8); g.rect(W * 0.22, y + 4, 10, 20); }
  else { g.rect(W * 0.14, y - 8, W * 0.58, 13); g.rect(W * 0.68, y - 5, W * 0.18, 7); g.rect(W * 0.34, y + 4, 10, 22); g.rect(W * 0.14, y - 16, W * 0.22, 7); }
  g.fill(); g.stroke();
  g.shadowBlur = 0;
  g.fillStyle = col; g.beginPath(); g.arc(W * 0.86, H * 0.24, 5, 0, 7); g.fill();
}
function weaponCard(w, isNft){
  const div = document.createElement("div");
  div.className = "wcard" + (currentWeapon.id === w.id && (!isNft) === (!currentWeapon.nft) ? " sel" : "");
  const cv = document.createElement("canvas"); cv.width = 300; cv.height = 150;
  drawWeaponArt(cv, w);
  div.appendChild(cv);
  const nm = document.createElement("div"); nm.className = "wn"; nm.textContent = w.name; div.appendChild(nm);
  const rr = document.createElement("div"); rr.className = "wr rarity-" + w.rarity; rr.textContent = (isNft ? "NFT · " : "") + w.rarity.toUpperCase(); div.appendChild(rr);
  const st = document.createElement("div"); st.className = "ws";
  st.textContent = `${t("statDmg")} ${w.dmg} · ${t("statRate")} ${w.rate}/s · ${t("statRange")} ${w.range}m`;
  div.appendChild(st);
  div.addEventListener("click", () => { equipWeapon(w); SFX.ui(); });
  return div;
}
function renderWeaponGrid(){
  const grid = $("weaponGrid"); if (!grid) return;
  grid.innerHTML = "";
  for (const w of WEAPONS) grid.appendChild(weaponCard(w, false));
  const ml = $("menuWeaponLine");
  if (ml) ml.textContent = `${t("statDmg")} ${currentWeapon.dmg} · ${t("statRate")} ${currentWeapon.rate}/s · ${t("statRange")} ${currentWeapon.range}m`;
  const mw = $("menuWeaponName"); if (mw) mw.textContent = currentWeapon.name;
}

/* ---------------- wallet glue + NFT weapons (READ-ONLY) ---------------- */
$("galaxyBtn").addEventListener("click", () => { hidePairBox(); kitConnect("galaxy"); });
$("dashBtn").addEventListener("click", () => { hidePairBox(); kitConnect("station"); }); /* 'station' entry = LUNC Dash injected provider, as on the proven pages */
$("keplrBtn").addEventListener("click", () => { hidePairBox(); connectKeplr(); });
$("disconnectBtn").addEventListener("click", async () => {
  try { await kitDisconnect(); } catch (e) {}
  try { if (dashWc && dashWc.connected) await dashWc.killSession(); } catch (e) {}
  walletAddr = ""; connVia = ""; kitChainWallet = null;
  $("connBar").style.display = "none"; $("addr").value = "";
  setStatus("status1", t("notConnected"));
  refreshNftPanel();
});
$("copyPairBtn").addEventListener("click", async () => {
  const v = $("pairUri").value;
  try { await navigator.clipboard.writeText(v); setStatus("status1", t("copiedLink")); } catch (e) {}
});
window.IR_onWallet = function(addr){
  refreshNftPanel();
  if (NFT_COLLECTION) checkNftWeapons();
};
window.IR_onLang = function(){ renderWeaponGrid(); refreshNftPanel(); };
function refreshNftPanel(){
  const st = $("nftState"); if (!st) return;
  if (!NFT_COLLECTION){ st.textContent = t("noCollection"); return; }
  if (!walletAddr){ st.textContent = t("connectWallet"); return; }
  st.textContent = t("connectedAs") + ": " + shortAddr(walletAddr);
}
async function lcdSmart(contract, msg){
  const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(msg))));
  const r = await fetch(`${LCD}/cosmwasm/wasm/v1/contract/${contract}/smart/${encodeURIComponent(b64)}`);
  if (!r.ok) throw new Error("LCD " + r.status);
  const j = await r.json();
  return j.data;
}
function nftToWeapon(tokenId, info){
  /* deterministic stats from the token id, flavored by its metadata name */
  let h = 0; for (const ch of String(tokenId)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const base = WEAPONS[h % WEAPONS.length];
  const name = (info && info.name) || (base.name + " #" + tokenId);
  const rarities = ["common", "rare", "epic", "legendary"];
  const rarity = rarities[h % 4];
  const bonus = 1 + (h % 4) * 0.08;
  return { id: "nft-" + tokenId, nft: true, tokenId, name: String(name).slice(0, 26), cls: base.cls,
    rarity, dmg: Math.round(base.dmg * bonus), rate: base.rate, range: base.range,
    spread: base.spread, mag: base.mag, reload: base.reload, color: base.color, tracer: base.tracer, pellets: base.pellets };
}
async function checkNftWeapons(){
  const list = $("nftList"), st = $("nftState");
  if (!NFT_COLLECTION){ refreshNftPanel(); return; }
  if (!walletAddr){ st.textContent = t("connectWallet"); return; }
  st.textContent = "…";
  try {
    const res = await lcdSmart(NFT_COLLECTION, { tokens: { owner: walletAddr, limit: 30 } });
    const ids = (res && res.tokens) || [];
    nftWeapons = [];
    list.innerHTML = "";
    if (!ids.length){ st.textContent = t("noNfts"); return; }
    st.textContent = t("foundNfts") + " " + ids.length;
    for (const id of ids.slice(0, 30)){
      let info = null;
      try { const ni = await lcdSmart(NFT_COLLECTION, { nft_info: { token_id: id } }); info = ni && ni.extension ? ni.extension : ni; } catch (e) {}
      const w = nftToWeapon(id, info);
      nftWeapons.push(w);
      const row = document.createElement("div"); row.className = "nftitem";
      const lbl = document.createElement("span"); lbl.textContent = `${w.name} · ${t("statDmg")} ${w.dmg}`;
      const btn = document.createElement("button"); btn.className = "btn small"; btn.textContent = t("equip");
      btn.addEventListener("click", () => { equipWeapon(w); btn.textContent = t("equipped"); });
      row.appendChild(lbl); row.appendChild(btn);
      list.appendChild(row);
    }
  } catch (e) {
    st.textContent = t("errWallet");
  }
}
$("checkNftBtn").addEventListener("click", () => { SFX.ui(); checkNftWeapons(); });

/* ---------------- player + camera update ---------------- */
const camTarget = new THREE.Vector3();
function updatePlayer(dt){
  if (!player.alive) return;
  const firing = player.firing || touchFire;
  player.aiming = mouseAim || touchAim;
  /* movement input */
  let mx = 0, mz = 0;
  if (keys.KeyW) mz += 1; if (keys.KeyS) mz -= 1; if (keys.KeyA) mx -= 1; if (keys.KeyD) mx += 1;
  if (joy.active && joy.mag > 0.12){ mx += joy.x; mz += -joy.y; }
  const mLen = Math.hypot(mx, mz);
  const sprint = keys.ShiftLeft || keys.ShiftRight || (joy.active && joy.mag > 0.92);
  const aiming = player.aiming || (player.inCover && firing);
  let speed = 0;
  if (mLen > 0.05){
    const inv = 1 / Math.max(1, mLen);
    const sin = Math.sin(camYaw), cos = Math.cos(camYaw);
    /* camera forward on ground = (-sin, -cos); right = (cos·? ) */
    const fx = -sin, fz = -cos, rx = -fz, rz = fx;
    let wx = fx * mz * inv + rx * mx * inv;
    let wz = fz * mz * inv + rz * mx * inv;
    if (player.inCover){
      /* strafe along the cover face only */
      const n = player.inCover;
      const along = n.nx !== 0 ? wz : wx;
      wx = n.nx !== 0 ? 0 : along; wz = n.nx !== 0 ? along : 0;
      speed = 2.0;
      const c = n.cover;
      const off = n.nx !== 0 ? player.pos.z - c.z : player.pos.x - c.x;
      const lim = (n.nx !== 0 ? c.hd : c.hw) - 0.25;
      if (Math.abs(off) > lim + 0.4){ /* walked off the end */ player.inCover = null; }
    } else {
      speed = aiming ? 2.2 : sprint ? 6.4 : 4.3;
    }
    if (player.inCover){
      const n = player.inCover, c = n.cover;
      player.pos.x += wx * speed * dt; player.pos.z += wz * speed * dt;
      /* stay glued to the face */
      if (n.nx !== 0) player.pos.x = c.x + n.nx * (c.hw + 0.55);
      else player.pos.z = c.z + n.nz * (c.hd + 0.55);
      const lim = (n.nx !== 0 ? c.hd : c.hw) - 0.2;
      if (n.nx !== 0) player.pos.z = THREE.MathUtils.clamp(player.pos.z, c.z - lim, c.z + lim);
      else player.pos.x = THREE.MathUtils.clamp(player.pos.x, c.x - lim, c.x + lim);
    } else {
      player.pos.x += wx * speed * dt; player.pos.z += wz * speed * dt;
    }
    player.speedNow = speed;
    if (!aiming && !player.inCover) player.yaw = Math.atan2(-wx, -wz);
    /* walking into cover auto-snaps when pushing toward it */
    if (!player.inCover && (keys.KeyW || (joy.active && joy.y < -0.4))){
      const f = nearestCoverFace(player.pos);
      if (f){
        const toward = (f.cover.x - player.pos.x) * wx + (f.cover.z - player.pos.z) * wz;
        if (toward > 0.25) toggleCover();
      }
    }
  } else player.speedNow = 0;
  if (aiming || firing) player.yaw = camYaw;
  collideCircle(player.pos, 0.45);
  if (player.inCover){
    /* dropped cover if pushed out */
    const n = player.inCover, c = n.cover;
    const d = n.nx !== 0 ? Math.abs(player.pos.x - c.x) - c.hw : Math.abs(player.pos.z - c.z) - c.hd;
    if (d > 1.0) player.inCover = null;
  }
  player.soldier.group.position.copy(player.pos);
  player.soldier.group.rotation.y = player.yaw;
  animateSoldier(player.soldier, player.speedNow, dt, aiming, playerCrouch());
  /* shooting */
  player.fireCd -= dt;
  if (player.reloading > 0){
    player.reloading -= dt;
    if (player.reloading <= 0){ player.ammo = currentWeapon.mag; updateAmmoHud(); }
  } else if (firing && player.fireCd <= 0){
    playerShoot();
    player.fireCd = 1 / currentWeapon.rate;
  }
  /* regen after 5 calm seconds */
  if (G.time - player.lastHurt > 5 && player.hp < player.maxHp){
    player.hp = Math.min(player.maxHp, player.hp + 6 * dt);
    updateHud();
  }
  /* camera */
  const back = aiming ? 3.1 : 5.4, up = aiming ? 1.95 : 2.35, side = aiming ? 1.05 : 0.85;
  const bx = Math.sin(camYaw), bz = Math.cos(camYaw);
  const rx = bz, rz = -bx;
  camTarget.set(
    player.pos.x + bx * back + rx * side,
    up + Math.sin(camPitch) * 2.2,
    player.pos.z + bz * back + rz * side);
  camera.position.lerp(camTarget, Math.min(1, dt * 14));
  if (camera.position.y < 0.5) camera.position.y = 0.5;
  const lookAt = _v1.set(
    player.pos.x - bx * 8 + rx * side * 0.7,
    1.45 - Math.sin(camPitch) * 3.4,
    player.pos.z - bz * 8 + rz * side * 0.7);
  camera.lookAt(lookAt);
  const targetFov = aiming ? 46 : 62;
  if (Math.abs(camera.fov - targetFov) > 0.2){ camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 10); camera.updateProjectionMatrix(); }
  flashLight.intensity = Math.max(0, flashLight.intensity - dt * 160);
}

/* ---------------- main loop ---------------- */
const clock = new THREE.Clock();
let menuOrbit = 0;
function loop(){
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, clock.getDelta()) * (window.IR_TIME_SCALE || 1);
  if (G.state === "playing"){
    G.time += dt;
    updatePlayer(dt);
    for (const e of enemies) updateEnemy(e, dt);
    updateSpawner(dt);
    if (player.reloading > 0) {} /* handled in updatePlayer */
  } else if (G.state === "menu" || G.state === "ended"){
    menuOrbit += dt * 0.05;
    const r = 30;
    camera.position.set(Math.cos(menuOrbit) * r, 11 + Math.sin(menuOrbit * 0.7) * 2, Math.sin(menuOrbit) * r);
    camera.lookAt(0, 1.5, 0);
    if (camera.fov !== 58){ camera.fov = 58; camera.updateProjectionMatrix(); }
    player.soldier.group.position.copy(player.pos);
    animateSoldier(player.soldier, 0, dt, false, false);
    for (const e of enemies) if (e.alive) updateEnemy(e, dt * 0.3);
  }
  updateParticles(dt);
  renderer.render(scene, camera);
}
addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

/* ---------------- boot ---------------- */
equipWeapon(WEAPONS[0]);
renderWeaponGrid();
refreshNftPanel();
showScreen("screen-menu");
try { luncDashRestore(); } catch (e) {}
try { kitBootFlow(); } catch (e) {}
loop();

/* test/debug hook (read-mostly; used by our own QA harness) */
window.IR = { G, player, enemies, WEAPONS, camera, startMission, equipWeapon, damageEnemy,
  get camYaw(){ return camYaw; }, set camYaw(v){ camYaw = v; },
  get state(){ return G.state; } };
