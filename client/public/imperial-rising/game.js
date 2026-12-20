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
  /* large armour-plate panels with tonal variation + seams */
  for (let px = 0; px < 2; px++) for (let py = 0; py < 2; py++){
    const v = (Math.random() * 14 - 7) | 0;
    g.fillStyle = `rgba(${49 + v},${57 + v},${71 + v},0.55)`;
    g.fillRect(px * 256 + 3, py * 256 + 3, 250, 250);
  }
  g.fillStyle = "rgba(200,220,255,0.45)";
  for (let px = 0; px < 2; px++) for (let py = 0; py < 2; py++)
    for (const [ox, oy] of [[14, 14], [242, 14], [14, 242], [242, 242]]){
      g.beginPath(); g.arc(px * 256 + ox, py * 256 + oy, 3, 0, 7); g.fill();
    }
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
  /* nebula washes + a small ringed planet for depth */
  for (const [nx, ny, nr, col] of [[0.22, 0.2, 300, "130,70,200"], [0.55, 0.12, 240, "40,140,170"], [0.9, 0.55, 200, "70,90,190"]]){
    const ng = g.createRadialGradient(w * nx, h * ny, 4, w * nx, h * ny, nr);
    ng.addColorStop(0, `rgba(${col},0.20)`); ng.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = ng; g.fillRect(w * nx - nr, h * ny - nr, nr * 2, nr * 2);
  }
  const qx = w * 0.14, qy = h * 0.34;
  const qg = g.createRadialGradient(qx - 8, qy - 8, 2, qx, qy, 30);
  qg.addColorStop(0, "#cfe3d8"); qg.addColorStop(0.7, "#7fae94"); qg.addColorStop(1, "#4d7a63");
  g.fillStyle = qg; g.beginPath(); g.arc(qx, qy, 24, 0, 7); g.fill();
  g.strokeStyle = "rgba(220,235,255,0.5)"; g.lineWidth = 3;
  g.beginPath(); g.ellipse(qx, qy, 44, 11, -0.35, 0, 7); g.stroke();
});

/* ---------------- renderer / scene ---------------- */
const container = $("game");
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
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
const hemi = new THREE.HemisphereLight(0xa8c6f0, 0x2a2018, 1.4); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xdfe9ff, 2.15);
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
/* distant city silhouettes outside the wall — shared geo/mat, no shadows */
{
  const towerTex = cnv(128, 256, (g, w, h) => {
    g.fillStyle = "#131c2e"; g.fillRect(0, 0, w, h);
    for (let y = 10; y < h - 8; y += 13) for (let x = 8; x < w - 8; x += 12){
      if (Math.random() < 0.42){
        g.fillStyle = Math.random() < 0.7 ? "rgba(120,220,255,0.85)" : "rgba(255,205,110,0.85)";
        g.fillRect(x, y, 6, 8);
      }
    }
  });
  const towerMat = new THREE.MeshBasicMaterial({ map: towerTex, fog: true });
  const towerGeo = new THREE.BoxGeometry(1, 1, 1);
  const heights = [17, 26, 13, 31, 20, 24, 15, 28, 19, 34, 16, 22];
  for (let i = 0; i < heights.length; i++){
    const a = (i / heights.length) * Math.PI * 2 + 0.26;
    const r = 66 + (i % 3) * 9, hgt = heights[i];
    const t = new THREE.Mesh(towerGeo, towerMat);
    t.scale.set(7 + (i % 4) * 1.6, hgt, 7 + ((i + 2) % 4) * 1.6);
    t.position.set(Math.cos(a) * r, hgt / 2 - 0.5, Math.sin(a) * r);
    t.rotation.y = a + 0.4;
    scene.add(t);
    if (i % 3 === 0){
      const tipMat = new THREE.MeshStandardMaterial({ color: 0x22304a, emissive: 0xff5a4b, emissiveIntensity: 1.2, roughness: 0.4 });
      const tip = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.5, 6), tipMat);
      tip.position.set(t.position.x, hgt + 1.6, t.position.z);
      scene.add(tip);
    }
  }
}
/* landing pads + centre decal — flat dressing, no collision */
{
  const padRingMat = new THREE.MeshBasicMaterial({ color: 0xe8b64c });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x232e42, roughness: 0.9 });
  const padGeo = new THREE.CircleGeometry(3.1, 28);
  const ringGeo = new THREE.TorusGeometry(3.1, 0.07, 8, 36);
  for (const [x, z] of [[-31, -33], [31, -33]]){
    const pad = new THREE.Mesh(padGeo, padMat); pad.rotation.x = -Math.PI / 2; pad.position.set(x, 0.012, z); pad.receiveShadow = true; scene.add(pad);
    const rg = new THREE.Mesh(ringGeo, padRingMat); rg.rotation.x = Math.PI / 2; rg.position.set(x, 0.05, z); scene.add(rg);
  }
  const decalTex = cnv(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = "rgba(232,182,76,0.8)"; g.lineWidth = 10;
    g.beginPath(); g.arc(w / 2, h / 2, 218, 0, 7); g.stroke();
    g.strokeStyle = "rgba(83,233,255,0.55)"; g.lineWidth = 4;
    g.beginPath(); g.arc(w / 2, h / 2, 188, 0, 7); g.stroke();
    g.fillStyle = "rgba(232,182,76,0.85)"; g.font = "bold 92px 'Segoe UI',Arial"; g.textAlign = "center";
    g.fillText("☾", w / 2, h / 2 - 6);
    g.font = "bold 40px 'Segoe UI',Arial"; g.fillStyle = "rgba(200,225,255,0.8)";
    g.fillText("IMPERIAL RISING", w / 2, h / 2 + 66);
  });
  const decal = new THREE.Mesh(new THREE.CircleGeometry(5.4, 36),
    new THREE.MeshBasicMaterial({ map: decalTex, transparent: true, opacity: 0.9, depthWrite: false }));
  decal.rotation.x = -Math.PI / 2; decal.position.set(0, 0.015, 16); scene.add(decal);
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
  const pLight = new THREE.PointLight(0x53e9ff, 30, 30, 1.6);
  pLight.position.set(POINT_POS.x, 3.4, POINT_POS.z); scene.add(pLight);
}
const SPAWN_GATES = [new THREE.Vector3(-ARENA_R + 4, 0, -30), new THREE.Vector3(ARENA_R - 4, 0, -30), new THREE.Vector3(0, 0, ARENA_R - 5), new THREE.Vector3(-ARENA_R + 5, 0, 22), new THREE.Vector3(ARENA_R - 5, 0, 22)];

/* ---------------- collision helpers ---------------- */
function collideCircle(pos, radius){
  /* keep inside arena */
  const d = Math.hypot(pos.x, pos.z), max = ARENA_R - 0.6;
  if (d > max){ pos.x *= max / d; pos.z *= max / d; }
  /* Multi-pass push-out (round-3): a single pass can shove the circle out
     of one box and into a neighbour in a corner and leave it there until
     the next frame. Iterate until clean so a frame NEVER ends with the
     actor inside a cover box. */
  for (let pass = 0; pass < 4; pass++){
    let moved = false;
    for (const c of covers){
      const dx = pos.x - c.x, dz = pos.z - c.z;
      const px = c.hw + radius - Math.abs(dx), pz = c.hd + radius - Math.abs(dz);
      if (px > 0 && pz > 0){
        if (px < pz) pos.x = c.x + (dx > 0 ? 1 : -1) * (c.hw + radius + 0.002);
        else pos.z = c.z + (dz > 0 ? 1 : -1) * (c.hd + radius + 0.002);
        moved = true;
      }
    }
    if (!moved) break;
  }
}
/* deepest cover penetration of a circle at pos (0 = free). QA + safety. */
function maxPenetration(pos, radius){
  let worst = 0;
  for (const c of covers){
    const px = c.hw + radius - Math.abs(pos.x - c.x), pz = c.hd + radius - Math.abs(pos.z - c.z);
    if (px > 0 && pz > 0) worst = Math.max(worst, Math.min(px, pz));
  }
  return worst;
}
const _ray = new THREE.Ray();
const _box = new THREE.Box3(), _dirV = new THREE.Vector3(), _hitV = new THREE.Vector3();
function segBlocked(a, b){
  /* true if any cover box blocks the segment a->b (allocation-free) */
  const dir = _dirV.subVectors(b, a);
  const len = dir.length(); if (len < 0.01) return false;
  dir.normalize();
  _ray.origin.copy(a); _ray.direction.copy(dir);
  for (const c of covers){
    _box.min.set(c.x - c.hw, 0, c.z - c.hd);
    _box.max.set(c.x + c.hw, c.h, c.z + c.hd);
    const hit = _ray.intersectBox(_box, _hitV);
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

/* ---------------- character factory ----------------
   The hero is Tom's alien: green skin, yellow knit beanie, big round
   silver goggles, light-blue hooded jumpsuit, brown leather cross
   harness with a chest ring, pink gem belt buckle, knee pads, boots.
   Enemies are hostile variants of the same species (dark suits, red
   lenses). Front of the model is local -Z (matches the yaw math).
   All geometries are shared from geoCache; materials are per-soldier
   and disposed on death (see disposeEnemy). */
/* Round-3: NO box geometry anywhere in the cast — rounded forms only
   (spheres, capsules, cylinders, torus). A capsule/sphere reads as a
   body; a box reads as a crate no matter what texture it wears. */
const geoCache = {
  headS: new THREE.SphereGeometry(0.335, 24, 18),
  earS: new THREE.SphereGeometry(0.115, 12, 10),
  torsoC: new THREE.CapsuleGeometry(0.26, 0.22, 6, 18),
  hoodS: new THREE.SphereGeometry(0.30, 16, 12),
  legC: new THREE.CapsuleGeometry(0.095, 0.31, 4, 12),
  bootS: new THREE.SphereGeometry(0.16, 14, 10),
  soleS: new THREE.SphereGeometry(0.16, 14, 10),
  kneeS: new THREE.SphereGeometry(0.115, 12, 10),
  strapC: new THREE.CylinderGeometry(0.125, 0.125, 0.055, 12),
  armC: new THREE.CapsuleGeometry(0.072, 0.32, 4, 12),
  cuffC: new THREE.CylinderGeometry(0.088, 0.092, 0.11, 12),
  handS: new THREE.SphereGeometry(0.088, 12, 10),
  gemC: new THREE.CylinderGeometry(0.034, 0.034, 0.022, 10),
  beanieS: new THREE.SphereGeometry(0.355, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
  brimT: new THREE.TorusGeometry(0.332, 0.052, 10, 24),
  rimT: new THREE.TorusGeometry(0.122, 0.03, 10, 24),
  cupC: new THREE.CylinderGeometry(0.126, 0.116, 0.085, 20, 1, true),
  lensC: new THREE.CylinderGeometry(0.112, 0.112, 0.012, 20),
  eyeS: new THREE.SphereGeometry(0.09, 16, 12),
  irisS: new THREE.SphereGeometry(0.047, 12, 10),
  pupilS: new THREE.SphereGeometry(0.023, 10, 8),
  gstrapT: new THREE.TorusGeometry(0.34, 0.02, 8, 24),
  strapP: new THREE.CapsuleGeometry(0.055, 0.54, 4, 10),
  ringT: new THREE.TorusGeometry(0.072, 0.02, 10, 20),
  beltC: new THREE.CylinderGeometry(0.30, 0.315, 0.1, 16),
  buckleO: new THREE.OctahedronGeometry(0.082),
  pouchS: new THREE.SphereGeometry(0.085, 12, 10),
  zipC: new THREE.CylinderGeometry(0.014, 0.014, 0.5, 8),
  mouthC: new THREE.CylinderGeometry(0.009, 0.009, 0.1, 8),
  padS: new THREE.SphereGeometry(0.17, 14, 10),
  gunBody: (() => { const g = new THREE.CapsuleGeometry(0.075, 0.48, 4, 12); g.rotateX(Math.PI / 2); return g; })(),
  gunBarrel: (() => { const g = new THREE.CylinderGeometry(0.026, 0.026, 0.42, 10); g.rotateX(Math.PI / 2); return g; })(),
  gunGrip: (() => { const g = new THREE.CylinderGeometry(0.024, 0.028, 0.12, 8); g.rotateX(0.35); return g; })(),
  gunBodyShort: (() => { const g = new THREE.CapsuleGeometry(0.068, 0.26, 4, 12); g.rotateX(Math.PI / 2); return g; })(),
  gunBodyFat: (() => { const g = new THREE.CapsuleGeometry(0.098, 0.38, 4, 12); g.rotateX(Math.PI / 2); return g; })(),
  barrelShort: (() => { const g = new THREE.CylinderGeometry(0.028, 0.028, 0.22, 10); g.rotateX(Math.PI / 2); return g; })(),
  barrelFat: (() => { const g = new THREE.CylinderGeometry(0.046, 0.046, 0.36, 12); g.rotateX(Math.PI / 2); return g; })(),
  barrelLong: (() => { const g = new THREE.CylinderGeometry(0.023, 0.023, 0.68, 10); g.rotateX(Math.PI / 2); return g; })(),
  railCore: (() => { const g = new THREE.CylinderGeometry(0.034, 0.034, 0.88, 10); g.rotateX(Math.PI / 2); return g; })(),
  railSide: (() => { const g = new THREE.CylinderGeometry(0.017, 0.017, 0.8, 8); g.rotateX(Math.PI / 2); return g; })(),
  ringC: (() => { const g = new THREE.CylinderGeometry(0.055, 0.055, 0.07, 12); g.rotateX(Math.PI / 2); return g; })(),
  magC: (() => { const g = new THREE.CapsuleGeometry(0.034, 0.16, 4, 8); return g; })(),
  tipCone: (() => { const g = new THREE.ConeGeometry(0.05, 0.2, 12); g.rotateX(-Math.PI / 2); return g; })(),
};
function stdMat(color, roughness, metalness, emissive, ei){
  const m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
  if (emissive !== undefined){ m.emissive = new THREE.Color(emissive); m.emissiveIntensity = ei == null ? 1 : ei; }
  return m;
}
const HERO_PALETTE = { skin: 0x8fce4e, suit: 0x6fa8c8, suitDark: 0x5988a8, leather: 0x7a4a26, beanie: 0xe9b81f, iris: 0x6b4a2f, irisGlow: 0, gem: 0xff5fa8, pads: false };
const ENEMY_PALETTES = [
  { skin: 0x6d7f4e, suit: 0x3c414d, suitDark: 0x2b2f37, leather: 0x4a2c1a, beanie: 0x33302c, iris: 0xff4030, irisGlow: 1, gem: 0xff5040, pads: false },
  { skin: 0x7a8455, suit: 0x4a3542, suitDark: 0x372631, leather: 0x3a2418, beanie: 0x2c2622, iris: 0xff4030, irisGlow: 1, gem: 0xffa02e, pads: false },
  { skin: 0x5f7355, suit: 0x37452f, suitDark: 0x28331f, leather: 0x453014, beanie: 0x35382c, iris: 0xff5030, irisGlow: 1, gem: 0xff5040, pads: false },
];
const BOSS_PALETTE = { skin: 0x66713f, suit: 0x4a1f24, suitDark: 0x331419, leather: 0x2e1a10, beanie: 0x1f1b18, iris: 0xff2a1a, irisGlow: 1, gem: 0xff2a1a, pads: true };

/* ---------------- weapon models ----------------
   One distinct in-hand model per weapon card. Every model carries a
   MUZZLE Object3D at its own barrel tip: shots, tracers and the muzzle
   flash originate there, so swapping the card in the loadout swaps
   the gun in his hands, the muzzle point, the tracer look and the
   fire behaviour together. Geometries come from the shared cache. */
const weaponAccentMats = {};
function weaponAccentMat(w){
  if (!weaponAccentMats[w.id]){
    weaponAccentMats[w.id] = new THREE.MeshStandardMaterial({ color: w.color, emissive: w.color, emissiveIntensity: 1.8, roughness: 0.3 });
  }
  return weaponAccentMats[w.id];
}
function buildGunModel(w, darkMetal, accent){
  const grp = new THREE.Group();
  function part(geo, mat, x, y, z, shadow){
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (shadow) m.castShadow = true;
    grp.add(m); return m;
  }
  let mz; /* muzzle local position (barrel tip) */
  if (w.id === "scatter"){            /* NANO SHREDDER — twin fat barrels */
    part(geoCache.gunBodyFat, darkMetal, 0, 0, 0.05, true);
    part(geoCache.barrelFat, darkMetal, -0.05, 0.03, -0.42);
    part(geoCache.barrelFat, darkMetal, 0.05, 0.03, -0.42);
    part(geoCache.ringC, accent, 0, 0.03, -0.52).scale.set(1.9, 1.05, 1);
    const pump = part(geoCache.magC, darkMetal, 0, -0.1, -0.3); pump.rotation.x = Math.PI / 2;
    part(geoCache.gunGrip, darkMetal, 0, -0.1, 0.16);
    mz = [0, 0.03, -0.63];
  } else if (w.id === "sidearm"){     /* VIPER SIDEARM — compact pistol */
    part(geoCache.gunBodyShort, darkMetal, 0, 0, -0.02, true);
    part(geoCache.barrelShort, darkMetal, 0, 0.025, -0.24);
    part(geoCache.ringC, accent, 0, 0.075, -0.08).scale.set(0.55, 0.55, 1.6);
    part(geoCache.gunGrip, darkMetal, 0, -0.1, 0.08);
    mz = [0, 0.025, -0.38];
  } else if (w.id === "smg"){         /* TEMPEST SMG — mag + top rail */
    part(geoCache.gunBodyShort, darkMetal, 0, 0, 0, true).scale.set(1.15, 1.15, 1.5);
    part(geoCache.gunBarrel, darkMetal, 0, 0.025, -0.48);
    part(geoCache.ringC, accent, 0, 0.09, -0.12).scale.set(0.6, 0.6, 2.2);
    const mag = part(geoCache.magC, darkMetal, 0, -0.17, -0.04); mag.rotation.x = 0.25;
    part(geoCache.gunGrip, darkMetal, 0, -0.1, 0.12);
    mz = [0, 0.025, -0.72];
  } else if (w.id === "rail"){        /* VOID RAILGUN — long twin rails */
    part(geoCache.gunBodyShort, darkMetal, 0, 0, 0.08, true);
    part(geoCache.railCore, accent, 0, 0.03, -0.55);
    part(geoCache.railSide, darkMetal, -0.068, 0.03, -0.55);
    part(geoCache.railSide, darkMetal, 0.068, 0.03, -0.55);
    part(geoCache.ringC, accent, 0, 0.03, -0.28).scale.set(1.7, 1.7, 1);
    part(geoCache.ringC, accent, 0, 0.03, -0.82).scale.set(1.7, 1.7, 1);
    part(geoCache.gunGrip, darkMetal, 0, -0.1, 0.14);
    mz = [0, 0.03, -1.02];
  } else if (w.id === "lance"){       /* SOLAR LANCE — long barrel, spear tip */
    part(geoCache.gunBody, darkMetal, 0, 0, 0, true);
    part(geoCache.barrelLong, darkMetal, 0, 0.03, -0.62);
    part(geoCache.ringC, accent, 0, 0.03, -0.4);
    part(geoCache.tipCone, accent, 0, 0.03, -1.04);
    part(geoCache.gunGrip, darkMetal, 0, -0.1, 0.1);
    mz = [0, 0.03, -1.16];
  } else {                            /* pulse — PULSE CARBINE */
    part(geoCache.gunBody, darkMetal, 0, 0, 0, true);
    part(geoCache.gunBarrel, accent, 0, 0.03, -0.55);
    const mag = part(geoCache.magC, darkMetal, 0, -0.16, -0.02); mag.rotation.x = 0.2;
    part(geoCache.gunGrip, darkMetal, 0, -0.1, 0.1);
    mz = [0, 0.03, -0.79];
  }
  const muzzle = new THREE.Object3D();
  muzzle.position.set(mz[0], mz[1], mz[2]);
  muzzle.name = "MUZZLE";
  grp.add(muzzle);
  return { group: grp, muzzle };
}
/* Swap a soldier's in-hand model to a weapon card's gun. Models are
   built once per weapon and cached on the soldier — no per-equip churn. */
function setSoldierWeapon(s, w){
  if (!s.weaponModels) s.weaponModels = {};
  let rec = s.weaponModels[w.id];
  if (!rec){
    rec = buildGunModel(w, s.darkMetal, weaponAccentMat(w));
    s.weaponModels[w.id] = rec;
  }
  if (s.gunModel !== rec.group){
    if (s.gunModel) s.gun.remove(s.gunModel);
    s.gun.add(rec.group);
    s.gunModel = rec.group;
  }
  s.muzzle = rec.muzzle;
}

function makeSoldier(p, scale){
  const M = {
    skin: stdMat(p.skin, 0.5, 0.05),
    suit: stdMat(p.suit, 0.85, 0.05),
    suitDark: stdMat(p.suitDark, 0.9, 0.05),
    leather: stdMat(p.leather, 0.65, 0.15),
    metal: stdMat(0xb9c2cc, 0.35, 0.9),
    darkMetal: stdMat(0x3a4048, 0.45, 0.8),
    beanie: stdMat(p.beanie, 0.95, 0),
    eyeW: stdMat(0xf4f7fa, 0.25, 0),
    iris: p.irisGlow ? stdMat(p.iris, 0.3, 0, p.iris, 1.4) : stdMat(p.iris, 0.3, 0),
    pupil: stdMat(0x14100e, 0.4, 0),
    gem: stdMat(p.gem, 0.2, 0.1, p.gem, 1.1),
    glass: new THREE.MeshStandardMaterial({ color: 0xcfeaff, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.18 }),
  };
  const g = new THREE.Group();
  function mesh(geo, mat, parent, x, y, z, shadow){
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (shadow !== false) m.castShadow = true;
    parent.add(m); return m;
  }
  /* ---- legs (pivot at hip, y=0.64) ---- */
  function makeLeg(side){
    const pivot = new THREE.Group(); pivot.position.set(0.13 * side, 0.64, 0); g.add(pivot);
    mesh(geoCache.legC, M.suit, pivot, 0, -0.27, 0);
    const boot = mesh(geoCache.bootS, M.suit, pivot, 0, -0.565, -0.045); boot.scale.set(0.62, 0.42, 1.05);
    const sole = mesh(geoCache.soleS, M.leather, pivot, 0, -0.63, -0.045); sole.scale.set(0.65, 0.14, 1.08);
    const knee = mesh(geoCache.kneeS, M.leather, pivot, 0, -0.3, -0.105); knee.scale.set(1, 0.85, 0.55);
    mesh(geoCache.strapC, M.leather, pivot, 0, -0.13, 0);
    mesh(geoCache.strapC, M.leather, pivot, 0, -0.47, 0);
    return pivot;
  }
  const legLP = makeLeg(-1), legRP = makeLeg(1);
  /* ---- torso group (y=0.64) ---- */
  const torsoG = new THREE.Group(); torsoG.position.y = 0.64; g.add(torsoG);
  const torso = mesh(geoCache.torsoC, M.suit, torsoG, 0, 0.27, 0); torso.scale.set(1, 1, 0.68);
  const hood = mesh(geoCache.hoodS, M.suitDark, torsoG, 0, 0.52, 0.13); hood.scale.set(1.08, 0.78, 0.68);
  mesh(geoCache.zipC, M.darkMetal, torsoG, 0, 0.27, -0.175, false);
  /* cross harness front AND back (Tom plays from behind — the back has
     to carry the same detail) + chest ring + belt with gem buckle */
  for (const zs of [-0.185, 0.185]){
    const s1 = mesh(geoCache.strapP, M.leather, torsoG, 0, 0.28, zs); s1.rotation.z = 0.62; s1.scale.set(1, 1, 0.35);
    const s2 = mesh(geoCache.strapP, M.leather, torsoG, 0, 0.28, zs); s2.rotation.z = -0.62; s2.scale.set(1, 1, 0.35);
  }
  const ring = mesh(geoCache.ringT, M.metal, torsoG, 0, 0.28, -0.2); ring.rotation.x = 0.15;
  mesh(geoCache.beltC, M.leather, torsoG, 0, 0.0, 0);
  const buckle = mesh(geoCache.buckleO, M.gem, torsoG, 0, 0.0, -0.3, false); buckle.rotation.x = 0.5;
  const po1 = mesh(geoCache.pouchS, M.leather, torsoG, -0.28, 0.0, -0.04); po1.scale.set(0.85, 1.05, 0.62); po1.rotation.y = 0.4;
  const po2 = mesh(geoCache.pouchS, M.leather, torsoG, 0.28, 0.0, -0.04); po2.scale.set(0.85, 1.05, 0.62); po2.rotation.y = -0.4;
  if (p.pads){
    const pd1 = mesh(geoCache.padS, M.darkMetal, torsoG, -0.35, 0.53, 0); pd1.scale.set(1.05, 0.5, 0.95);
    const pd2 = mesh(geoCache.padS, M.darkMetal, torsoG, 0.35, 0.53, 0); pd2.scale.set(1.05, 0.5, 0.95);
  }
  /* ---- arms (pivot at shoulder) ---- */
  function makeArm(side){
    const pivot = new THREE.Group(); pivot.position.set(0.335 * side, 0.47, 0); torsoG.add(pivot);
    mesh(geoCache.armC, M.suit, pivot, 0, -0.2, 0);
    mesh(geoCache.cuffC, M.leather, pivot, 0, -0.42, 0);
    const gem = mesh(geoCache.gemC, M.gem, pivot, 0, -0.42, -0.088, false); gem.rotation.x = Math.PI / 2;
    const hand = mesh(geoCache.handS, M.skin, pivot, 0, -0.54, 0); hand.scale.set(1, 1.2, 1);
    return pivot;
  }
  const armLP = makeArm(-1), armRP = makeArm(1);
  /* ---- head group (local y=0.60 in torso) ---- */
  const headG = new THREE.Group(); headG.position.y = 0.6; torsoG.add(headG);
  mesh(geoCache.headS, M.skin, headG, 0, 0.24, 0);
  const earL = mesh(geoCache.earS, M.skin, headG, -0.325, 0.22, 0); earL.scale.set(0.45, 0.75, 0.3);
  const earR = mesh(geoCache.earS, M.skin, headG, 0.325, 0.22, 0); earR.scale.set(0.45, 0.75, 0.3);
  const beanie = mesh(geoCache.beanieS, M.beanie, headG, 0, 0.285, 0); beanie.scale.set(1.02, 0.85, 1.02);
  const brim = mesh(geoCache.brimT, M.beanie, headG, 0, 0.365, 0); brim.rotation.x = Math.PI / 2;
  const gstrap = mesh(geoCache.gstrapT, M.leather, headG, 0, 0.3, 0, false); gstrap.rotation.x = Math.PI / 2;
  for (const side of [-1, 1]){
    const gx = 0.118 * side, gy = 0.295;
    /* goggle: open metal cup + glass lens in front of the eye, big
       silver rim — the eyes sit slightly bulged inside the cups */
    const cup = mesh(geoCache.cupC, M.metal, headG, gx, gy, -0.325, false); cup.rotation.x = Math.PI / 2;
    const eye = mesh(geoCache.eyeS, M.eyeW, headG, gx, gy, -0.285, false); eye.scale.set(1, 1, 0.55);
    const iris = mesh(geoCache.irisS, M.iris, headG, gx, gy, -0.318, false); iris.scale.set(1.1, 1.1, 0.5);
    const pupil = mesh(geoCache.pupilS, M.pupil, headG, gx, gy, -0.338, false); pupil.scale.set(1, 1, 0.5);
    const lens = mesh(geoCache.lensC, M.glass, headG, gx, gy, -0.362, false); lens.rotation.x = Math.PI / 2;
    mesh(geoCache.rimT, M.metal, headG, gx, gy, -0.366, false);
  }
  const mouth = mesh(geoCache.mouthC, M.pupil, headG, 0, 0.03, -0.262, false); mouth.rotation.z = Math.PI / 2;
  /* ---- gun: anchor group (posed by animateSoldier) holding the
     equipped weapon's model; the model carries the MUZZLE marker ---- */
  const gun = new THREE.Group();
  const gunModel = buildGunModel(WEAPONS[0], M.darkMetal, M.gem);
  gun.add(gunModel.group);
  gun.position.set(0.3, 0.05, -0.15); gun.rotation.x = 0.9;
  torsoG.add(gun);
  g.scale.setScalar(scale || 1);
  scene.add(g);
  return { group: g, torsoG, legLP, legRP, armLP, armRP, gun,
    gunModel: gunModel.group, muzzle: gunModel.muzzle, darkMetal: M.darkMetal, weaponModels: null,
    mat: M.suit, glow: M.gem, mats: Object.values(M), baseScale: scale || 1, walkPhase: Math.random() * 6 };
}
function animateSoldier(s, speed, dt, aiming, crouch){
  s.walkPhase += dt * (speed > 0.2 ? speed * 2.4 : 0);
  const sw = speed > 0.2 ? Math.sin(s.walkPhase) * 0.55 : 0;
  s.legLP.rotation.x = sw; s.legRP.rotation.x = -sw;
  const targetTorsoY = crouch ? 0.44 : 0.64;
  s.torsoG.position.y += (targetTorsoY - s.torsoG.position.y) * Math.min(1, dt * 10);
  if (crouch){ s.legLP.rotation.x = 1.1; s.legRP.rotation.x = -0.55; }
  if (aiming){
    s.armRP.rotation.x = 1.3; s.armLP.rotation.x = 1.05;
    s.gun.position.set(0.14, 0.34, -0.4); s.gun.rotation.x = 0;
  } else {
    s.armRP.rotation.x = -sw * 0.6 + 0.12; s.armLP.rotation.x = sw * 0.6 + 0.12;
    s.gun.position.set(0.3, 0.05, -0.15); s.gun.rotation.x = 0.9;
  }
}
function disposeSoldier(s){
  for (const m of s.mats) m.dispose();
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
  soldier: makeSoldier(HERO_PALETTE, 1),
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
  setSoldierWeapon(player.soldier, w);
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
    collideCircle(player.pos, 0.45);   /* a snap must never land him inside a neighbouring box */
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
const _tip = new THREE.Vector3(), _pdir = new THREE.Vector3(), _hitP = new THREE.Vector3(), _endP = new THREE.Vector3();
const _aimP = new THREE.Vector3(), _mdir = new THREE.Vector3();
let _hitEnemy = null;
/* nearest enemy sphere hit along (origin, d) up to maxT; -1 = none.
   Sets _hitEnemy. Allocation-free (shared scratch only). */
function raycastEnemies(origin, d, maxT){
  let bestT = maxT; _hitEnemy = null;
  for (const e of enemies){
    if (!e.alive || e.ducked) continue;
    for (const [hy, hr] of [[e.chestY(), 0.62], [e.headY(), 0.5]]){
      const c = _v1.set(e.pos.x, hy, e.pos.z);
      const to = _v2.copy(c).sub(origin);
      const tca = to.dot(d);
      if (tca < 0 || tca > bestT) continue;
      const d2 = to.lengthSq() - tca * tca;
      const r = hr * e.soldier.baseScale;
      if (d2 < r * r){ bestT = tca; _hitEnemy = e; }
    }
  }
  return _hitEnemy ? bestT : -1;
}
function playerShoot(){
  const w = currentWeapon;
  if (player.ammo <= 0){ startReload(); return; }
  player.ammo--;
  SFX.shot(w);
  /* the shot leaves from the equipped weapon's barrel tip — the
     MUZZLE marker on the in-hand model — never from the body */
  const tip = player.soldier.muzzle.getWorldPosition(_tip);
  muzzle(tip, w.tracer);
  flashLight.intensity = 12;
  /* pass 1: what is the crosshair actually on? (camera ray) */
  const camPos = camera.position;
  camera.getWorldDirection(_pdir);
  let aimT = raycastEnemies(camPos, _pdir, w.range);
  const camBlock = coverBlockDistance(camPos, _pdir, aimT > 0 ? aimT : w.range);
  if (camBlock != null) aimT = camBlock;
  if (aimT < 0) aimT = w.range;
  _aimP.copy(camPos).addScaledVector(_pdir, aimT);
  /* pass 2: the real shot runs muzzle -> crosshair point, so the
     tracer the player sees is the shot that lands (no wide offset) */
  _mdir.copy(_aimP).sub(tip);
  if (_mdir.lengthSq() < 0.04) _mdir.copy(_pdir); else _mdir.normalize();
  const baseDir = _v3.copy(_mdir);
  const pellets = w.pellets || 1;
  const spreadScale = player.aiming ? 0.55 : 1;
  for (let p = 0; p < pellets; p++){
    const d = _pdir.copy(baseDir);
    d.x += (Math.random() - 0.5) * 2 * w.spread * spreadScale;
    d.y += (Math.random() - 0.5) * 2 * w.spread * spreadScale;
    d.z += (Math.random() - 0.5) * 2 * w.spread;
    d.normalize();
    const hitT = raycastEnemies(tip, d, w.range);
    const blockT = coverBlockDistance(tip, d, hitT > 0 ? hitT : w.range);
    if (hitT > 0 && blockT == null){
      _hitP.copy(tip).addScaledVector(d, hitT);
      damageEnemy(_hitEnemy, w.dmg, _hitP);
      fireTracer(tip, _hitP, w.tracer);
    } else {
      _endP.copy(tip).addScaledVector(d, blockT != null ? blockT : w.range);
      fireTracer(tip, _endP, w.tracer);
      if (blockT != null) burst(_endP, 4, 0xffc37d, 2.2);
    }
  }
  if (player.ammo <= 0) startReload();
  updateAmmoHud();
}
function coverBlockDistance(origin, dir, maxT){
  _ray.origin.copy(origin); _ray.direction.copy(dir);
  let best = null;
  for (const c of covers){
    _box.min.set(c.x - c.hw, 0, c.z - c.hd);
    _box.max.set(c.x + c.hw, c.h, c.z + c.hd);
    const hit = _ray.intersectBox(_box, _hitV);
    if (hit){
      const t = origin.distanceTo(hit);
      if (t > 1.2 && t < maxT - 0.1 && (best == null || t < best)) best = t;
    }
  }
  return best;
}

/* ---------------- enemies ---------------- */
const enemies = [];
function makeEnemy(isBoss, wave){
  const s = makeSoldier(isBoss ? BOSS_PALETTE : ENEMY_PALETTES[Math.floor(Math.random() * ENEMY_PALETTES.length)], isBoss ? 1.55 : 1);
  const gate = SPAWN_GATES[Math.floor(Math.random() * SPAWN_GATES.length)];
  const e = {
    soldier: s, isBoss: !!isBoss,
    pos: gate.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, 0, (Math.random() - 0.5) * 4)),
    hp: isBoss ? 900 + wave * 120 : 42 + wave * 7, maxHp: 0,
    yaw: 0, state: "advance", coverSpot: null, ducked: false,
    peekT: 1 + Math.random() * 2, duckT: 0, fireCd: 1 + Math.random() * 1.5,
    alive: true, speedNow: 0, hitFlash: 0, disposed: false,
    chestY(){ return (this.ducked ? 0.74 : 0.94) * this.soldier.baseScale; },
    headY(){ return (this.ducked ? 1.26 : 1.48) * this.soldier.baseScale; },
  };
  e.maxHp = e.hp;
  /* health bar sprite */
  const barC = document.createElement("canvas"); barC.width = 64; barC.height = 10;
  e.barCtx = barC.getContext("2d");
  e.barTex = new THREE.CanvasTexture(barC);
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: e.barTex, depthTest: false, transparent: true }));
  spr.scale.set(1.5 * e.soldier.baseScale, 0.23 * e.soldier.baseScale, 1);
  spr.position.y = 2.02 * e.soldier.baseScale;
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
  e.soldier.mat.emissive.setHex(0xff4030); e.soldier.mat.emissiveIntensity = 0.9;
  burst(at || _v1.set(e.pos.x, e.chestY(), e.pos.z), 5, 0xff9a6b, 2.6);
  SFX.hit(); flashHitmark();
  drawEnemyBar(e);
  if (e.isBoss) updateBossBar();
  if (e.hp <= 0) killEnemy(e);
}
function disposeEnemy(e){
  if (e.disposed) return; e.disposed = true;
  scene.remove(e.soldier.group);
  disposeSoldier(e.soldier);
  if (e.barTex) e.barTex.dispose();
  if (e.bar) e.bar.material.dispose();
}
function killEnemy(e){
  e.alive = false;
  G.score += e.isBoss ? 1000 : 100; G.kills++;
  SFX.kill();
  burst(_v1.set(e.pos.x, 1, e.pos.z), 22, e.isBoss ? 0xff5a4b : 0xffc37d, 4);
  disposeEnemy(e);
  if (e.isBoss){ G.bossAlive = false; centerMsg(""); $("bossWrap").style.display = "none"; }
  updateHud();
}
const _efrom = new THREE.Vector3(), _etgt = new THREE.Vector3(), _emid = new THREE.Vector3();
function enemyShoot(e){
  /* enemy rounds leave their barrel tip too, not their chest */
  const from = e.soldier.muzzle.getWorldPosition(_efrom);
  const target = _etgt.set(player.pos.x, playerCrouch() ? 0.8 : 1.05, player.pos.z);
  SFX.enemyShot();
  muzzle(from, 0xff8a5a);
  /* cover between enemy and player blocks the shot */
  if (segBlocked(from, target)){
    const mid = _emid.copy(from).lerp(target, 0.45);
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
  for (const e of enemies) disposeEnemy(e);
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
  for (const e of enemies) disposeEnemy(e);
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
    /* --- cover exits (round-3 fix): cover used to be a trap. Movement
       was projected onto the face and clamped to it, the "walked off the
       end" check read the pre-move offset the clamp made unreachable, and
       pushing AWAY from the crate was projected to zero — so once snapped,
       the hero could never walk free. Now: pushing away from the face, or
       strafing past the end of the face, drops cover and moves freely. --- */
    if (player.inCover){
      const n = player.inCover, c = n.cover;
      const away = wx * n.nx + wz * n.nz;   /* +normal points away from the cover */
      const along = n.nx !== 0 ? wz : wx;
      const off = n.nx !== 0 ? player.pos.z - c.z : player.pos.x - c.x;
      const lim = (n.nx !== 0 ? c.hd : c.hw) - 0.2;
      if (away > 0.35 || (Math.abs(off) >= lim - 0.02 && Math.abs(along) > 0.3 && Math.sign(along) === Math.sign(off)))
        player.inCover = null;
    }
    if (player.inCover){
      /* strafe along the cover face only, glued to it */
      const n = player.inCover, c = n.cover;
      const along = n.nx !== 0 ? wz : wx;
      speed = 2.0;
      if (n.nx !== 0){
        player.pos.z += along * speed * dt;
        player.pos.x = c.x + n.nx * (c.hw + 0.55);
        player.pos.z = THREE.MathUtils.clamp(player.pos.z, c.z - (c.hd - 0.2), c.z + (c.hd - 0.2));
      } else {
        player.pos.x += along * speed * dt;
        player.pos.z = c.z + n.nz * (c.hd + 0.55);
        player.pos.x = THREE.MathUtils.clamp(player.pos.x, c.x - (c.hw - 0.2), c.x + (c.hw - 0.2));
      }
      player.speedNow = Math.abs(along) > 0.05 ? speed : 0;
    } else {
      speed = aiming ? 2.2 : sprint ? 6.4 : 4.3;
      player.pos.x += wx * speed * dt; player.pos.z += wz * speed * dt;
      player.speedNow = speed;
      if (!aiming) player.yaw = Math.atan2(-wx, -wz);
      /* walking into cover auto-snaps when pushing toward it */
      if (keys.KeyW || (joy.active && joy.y < -0.4)){
        const f = nearestCoverFace(player.pos);
        if (f){
          const toward = (f.cover.x - player.pos.x) * wx + (f.cover.z - player.pos.z) * wz;
          if (toward > 0.25) toggleCover();
        }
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
  animateSoldier(player.soldier, player.speedNow, dt, aiming || firing, playerCrouch());
  /* shooting */
  player.fireCd -= dt;
  if (player.reloading > 0){
    player.reloading -= dt;
    if (player.reloading <= 0){ player.ammo = currentWeapon.mag; updateAmmoHud(); }
  } else if (firing && player.fireCd <= 0){
    playerShoot();
    player.fireCd = 1 / currentWeapon.rate;
  }
  /* regen after 5 calm seconds (HUD refresh throttled — it writes DOM) */
  if (G.time - player.lastHurt > 5 && player.hp < player.maxHp){
    player.hp = Math.min(player.maxHp, player.hp + 6 * dt);
    if (G.time - (G.hudT || 0) > 0.25){ G.hudT = G.time; updateHud(); }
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
    /* sweep disposed corpses so the array (and everything it retained) stays flat */
    for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].disposed) enemies.splice(i, 1);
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
window.IR = { G, player, enemies, WEAPONS, camera, startMission, equipWeapon, damageEnemy, scene, renderer,
  covers, toggleCover,
  penAt(x, z, r){ return maxPenetration(_v1.set(x, 0, z), r == null ? 0.45 : r); },
  fxStats(){ let pa = 0; for (let k = 0; k < P_COUNT; k++) if (pLife[k] > 0) pa++;
    return { particlesAlive: pa, tracersActive: tracers.reduce((n, t) => n + (t.life > 0 ? 1 : 0), 0) }; },
  muzzlePos(s){ const v = s.muzzle.getWorldPosition(new THREE.Vector3()); return [v.x, v.y, v.z]; },
  get camYaw(){ return camYaw; }, set camYaw(v){ camYaw = v; },
  get state(){ return G.state; } };
