// Photoreal-style 3D electronics enclosure that overheats (About · 01 Problem).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { SMAAPass } from "three/addons/postprocessing/SMAAPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";

const rnd = (a, b) => a + Math.random() * (b - a);
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
function tex(w, h, draw, srgb = true, rep) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t;
}
const brushed = () => tex(512, 512, (g, w, h) => { g.fillStyle = "#808080"; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.strokeStyle = `rgba(${Math.random() < .5 ? "255,255,255" : "0,0,0"},${rnd(.03, .09)})`; g.lineWidth = rnd(.5, 1.5); const y = rnd(0, h); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + rnd(-2, 2)); g.stroke(); } }, false, [2, 2]);

function init(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color().setRGB(1, 1, 1);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.02).texture;
  scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.5, 60);

  /* ---------- lights: studio key + rim + red heat ---------- */
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa3b0, 0.35));
  const lowSun = canvas.dataset.light === "low";
  const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(lowSun ? -9 : -5, lowSun ? 4.2 : 7, lowSun ? 6 : 9); key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096); key.shadow.radius = 9; key.shadow.blurSamples = 12;
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 }); key.shadow.bias = -0.0004; scene.add(key);
  const rim = new THREE.DirectionalLight(0xdfe9ff, 1.2); rim.position.set(7, 3, 2); scene.add(rim);
  const inside = new THREE.PointLight(0xffffff, 3, 6, 2); inside.position.set(0, -0.6, 2.2); scene.add(inside);

  /* ---------- materials ---------- */
  const bmap = brushed();
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xc9d0d8, metalness: 0.4, roughness: 0.38, roughnessMap: bmap, clearcoat: 0.25, clearcoatRoughness: 0.4 });
  const steelDark = new THREE.MeshStandardMaterial({ color: 0x3a3f47, metalness: 0.75, roughness: 0.42, roughnessMap: bmap });
  const plateM = new THREE.MeshStandardMaterial({ color: 0x8e969f, metalness: 0.8, roughness: 0.42, roughnessMap: bmap });
  const blackPl = new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: 0.6 });
  const blackGl = new THREE.MeshPhysicalMaterial({ color: 0x141518, roughness: 0.45, clearcoat: 0.15 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe6e9ed, metalness: 1, roughness: 0.15 });
  const tin = new THREE.MeshStandardMaterial({ color: 0xcfd4da, metalness: 0.95, roughness: 0.25 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd4a84a, metalness: 1, roughness: 0.3 });
  const W = 4.2, H = 4.6, D = 1.9, T = 0.1;
  const add = (m, x, y, z, parent = scene) => { m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  const rbox = (w, h, d, mat, r = 0.02, seg = 2) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, r), mat);

  /* ---------- enclosure ---------- */
  add(rbox(W, H, T, steel, 0.03), 0, 0, -D / 2);
  add(rbox(T, H, D, steel, 0.03), -W / 2, 0, 0); add(rbox(T, H, D, steel, 0.03), W / 2, 0, 0);
  add(rbox(W, T, D, steel, 0.03), 0, H / 2, 0); add(rbox(W, T, D, steel, 0.03), 0, -H / 2, 0);
  add(new THREE.Mesh(new THREE.BoxGeometry(W - 2 * T, H - 2 * T, 0.01), steelDark), 0, 0, -D / 2 + T / 2 + 0.006);
  [-1, 1].forEach((s) => add(new THREE.Mesh(new THREE.BoxGeometry(0.01, H - 2 * T, D - 0.12), steelDark), s * (W / 2 - T / 2 - 0.006), 0, 0));
  [-1, 1].forEach((s) => add(new THREE.Mesh(new THREE.BoxGeometry(W - 2 * T, 0.01, D - 0.12), steelDark), 0, s * (H / 2 - T / 2 - 0.006), 0));
  const flange = new THREE.MeshPhysicalMaterial({ color: 0xdde2e8, metalness: 0.5, roughness: 0.3, roughnessMap: bmap, clearcoat: 0.5 });
  [[W + 0.1, 0.16, 0, H / 2], [W + 0.1, 0.16, 0, -H / 2], [0.16, H + 0.1, -W / 2, 0], [0.16, H + 0.1, W / 2, 0]].forEach(([w, h, x, y]) => add(rbox(w, h, 0.1, flange, 0.04, 3), x, y, D / 2));
  const gas = new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: 0.9 });
  [[W - 0.12, 0.04, 0, H / 2 - 0.1], [W - 0.12, 0.04, 0, -H / 2 + 0.1], [0.04, H - 0.2, -W / 2 + 0.1, 0], [0.04, H - 0.2, W / 2 - 0.1, 0]].forEach(([w, h, x, y]) => add(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), gas), x, y, D / 2 - 0.02));
  [-1.4, 1.4].forEach((y) => add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 20), chrome), -W / 2 - 0.08, y, D / 2 - 0.02));
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => { const s = add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 24), chrome), sx * W / 2, sy * H / 2, D / 2 + 0.06); s.rotation.x = Math.PI / 2; const x = add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 0.02), blackPl), sx * W / 2, sy * H / 2, D / 2 + 0.085); x.rotation.z = Math.PI / 4; });
  const slot = new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 1 });
  for (const yc of [1.35, -1.25]) for (let i = 0; i < 10; i++) {
    add(rbox(0.03, 0.055, 1.0, slot, 0.025, 3), W / 2 + T / 2 + 0.005, yc + (i - 4.5) * 0.11, 0.0);
    add(rbox(0.03, 0.055, 1.0, slot, 0.025, 3), -W / 2 + T / 2 + 0.008, yc + (i - 4.5) * 0.11, 0.0);
  }

  /* ---------- mounting plate ---------- */
  const Z0 = -D / 2 + 0.16;
  add(rbox(W - 0.55, H - 0.7, 0.04, plateM, 0.015), 0, -0.05, Z0 - 0.02);
  for (const [x, y] of [[-1.7, 1.95], [1.7, 1.95], [-1.7, -2.05], [1.7, -2.05]]) { const n = add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 6), chrome), x, y, Z0 + 0.02); n.rotation.x = Math.PI / 2; }

  /* ---------- fans with grilles ---------- */
  const fans = [];
  [-0.95, 0.95].forEach((x) => {
    const g = new THREE.Group(); g.position.set(x, 1.6, Z0 + 0.16); scene.add(g);
    const fs = new THREE.Shape(); fs.moveTo(-0.5, -0.5); fs.lineTo(0.5, -0.5); fs.lineTo(0.5, 0.5); fs.lineTo(-0.5, 0.5);
    const hole = new THREE.Path(); hole.absarc(0, 0, 0.46, 0, Math.PI * 2, true); fs.holes.push(hole);
    for (const [cx, cy] of [[-.42, -.42], [.42, -.42], [-.42, .42], [.42, .42]]) { const h2 = new THREE.Path(); h2.absarc(cx, cy, 0.03, 0, Math.PI * 2, true); fs.holes.push(h2); }
    add(new THREE.Mesh(new THREE.ExtrudeGeometry(fs, { depth: 0.28, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }), blackPl), 0, 0, -0.14, g);
    const rotor = new THREE.Group(); g.add(rotor);
    const hub = add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.2, 40), blackGl), 0, 0, 0, rotor); hub.rotation.x = Math.PI / 2;
    add(new THREE.Mesh(new THREE.CircleGeometry(0.12, 40), new THREE.MeshStandardMaterial({ map: tex(128, 128, (c) => { c.fillStyle = "#1d1f24"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#c9ced6"; c.font = "bold 22px sans-serif"; c.textAlign = "center"; c.fillText("DC 24V", 64, 58); c.font = "16px sans-serif"; c.fillText("0.25A", 64, 82); }) })), 0, 0, 0.101, rotor);
    const bs = new THREE.Shape(); bs.moveTo(0.14, -0.05); bs.bezierCurveTo(0.25, -0.16, 0.38, -0.1, 0.44, 0.02); bs.bezierCurveTo(0.36, 0.12, 0.24, 0.12, 0.14, 0.07);
    for (let i = 0; i < 7; i++) { const b = add(new THREE.Mesh(new THREE.ExtrudeGeometry(bs, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004 }), blackGl), 0, 0, 0, rotor); b.rotation.z = (i / 7) * Math.PI * 2; b.rotation.y = 0.32; }
    [0.12, 0.22, 0.32, 0.42].forEach((r) => add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 8, 64), chrome), 0, 0, 0.16, g));
    for (let i = 0; i < 4; i++) { const sp = add(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.9, 8), chrome), 0, 0, 0.16, g); sp.rotation.z = i * Math.PI / 4; }
    fans.push(rotor);
  });

  /* ---------- PCB ---------- */
  const pcbTex = tex(2048, 1440, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#1d7a49"); gr.addColorStop(1, "#11603a"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.lineCap = "round";
    for (let i = 0; i < 360; i++) { g.strokeStyle = "rgba(160,220,140,.35)"; g.lineWidth = rnd(2, 6); let x = rnd(0, w), y = rnd(0, h); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { const d = rnd(40, 260), q = Math.floor(rnd(0, 4)); if (q === 0) x += d; else if (q === 1) y += d; else if (q === 2) { x += d * .7; y += d * .7; } else { x -= d * .7; y += d * .7; } g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 900; i++) { g.fillStyle = "#e3c06a"; g.beginPath(); g.arc(rnd(0, w), rnd(0, h), rnd(2, 5), 0, 7); g.fill(); }
    for (let i = 0; i < 160; i++) { g.fillStyle = "#d9b356"; g.fillRect(rnd(0, w), rnd(0, h), rnd(8, 20), rnd(4, 10)); }
    g.fillStyle = "rgba(255,255,255,.9)"; g.font = "bold 30px monospace";
    ["U1", "U2", "C14", "R22", "L3", "J1", "Q2", "D5", "U7", "X1", "C3", "R9"].forEach((s, i) => g.fillText(s, 70 + (i % 6) * 320, 80 + Math.floor(i / 6) * 1260));
    g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 4; g.strokeRect(700, 470, 640, 640);
    for (const [x, y] of [[40, 40], [w - 40, 40], [40, h - 40], [w - 40, h - 40]]) { g.fillStyle = "#e3c06a"; g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill(); g.fillStyle = "#0b0b0b"; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); }
  });
  const pcbG = new THREE.Group(); pcbG.position.set(0.15, 0.2, Z0 + 0.14); scene.add(pcbG);
  const edge = new THREE.MeshStandardMaterial({ color: 0x0e4a2c, roughness: 0.6 });
  add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.7, 0.05), [edge, edge, edge, edge, new THREE.MeshPhysicalMaterial({ map: pcbTex, roughness: 0.45, clearcoat: 0.7, clearcoatRoughness: 0.25 }), edge]), 0, 0, 0, pcbG);
  for (const [x, y] of [[-1.12, -0.77], [1.12, -0.77], [-1.12, 0.77], [1.12, 0.77]]) { const so = add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 6), gold), x, y, -0.08, pcbG); so.rotation.x = Math.PI / 2; }
  const on = (m, x, y, z) => add(m, x, y, 0.025 + z, pcbG);
  on(rbox(0.7, 0.7, 0.05, new THREE.MeshStandardMaterial({ color: 0x1c5c3a, roughness: 0.5 }), 0.01), -0.05, 0.05, 0.025);
  const lidTex = tex(1024, 1024, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#f0f2f5"); gr.addColorStop(.5, "#b4bcc6"); gr.addColorStop(1, "#e3e7ec"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 600; i++) { g.strokeStyle = `rgba(255,255,255,${rnd(.02, .07)})`; g.beginPath(); g.arc(w / 2, h / 2, rnd(10, 700), 0, 7); g.stroke(); }
    g.fillStyle = "rgba(35,42,55,.8)"; g.textAlign = "center"; g.font = "bold 120px Manrope, sans-serif"; g.fillText("CPU", w / 2, h / 2 - 20); g.font = "48px monospace"; g.fillText("X86-64 · 3.8GHz", w / 2, h / 2 + 70); g.fillText("Q4A7 · 2026", w / 2, h / 2 + 140); });
  const lidMat = new THREE.MeshStandardMaterial({ map: lidTex, metalness: 0.9, roughness: 0.25, emissive: 0x000000 });
  on(rbox(0.52, 0.52, 0.07, lidMat, 0.025, 3), -0.05, 0.05, 0.085);
  const capM = new THREE.MeshStandardMaterial({ color: 0xa88a5a });
  for (let i = 0; i < 8; i++) { on(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.016, 0.014), capM), -0.3 + i * 0.07, -0.34, 0.06); on(new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.03, 0.014), capM), 0.33, -0.25 + i * 0.07, 0.06); }
  const qfp = (s, x, y) => { on(rbox(s, s, 0.04, blackPl, 0.006), x, y, 0.02); const n = Math.floor(s / 0.035);
    for (let i = 0; i < n; i++) { const o = -s / 2 + 0.02 + i * (s - 0.04) / (n - 1); on(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.05, 0.01), tin), x + o, y - s / 2 - 0.02, 0.005); on(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.05, 0.01), tin), x + o, y + s / 2 + 0.02, 0.005); on(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.01), tin), x - s / 2 - 0.02, y + o, 0.005); on(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.01), tin), x + s / 2 + 0.02, y + o, 0.005); } };
  qfp(0.3, -0.75, 0.45); qfp(0.22, 0.62, -0.42);
  [[0.62, 0.5], [0.62, 0.22]].forEach(([x, y]) => on(rbox(0.42, 0.2, 0.04, blackPl, 0.006), x, y, 0.02));
  const sleeve = new THREE.MeshPhysicalMaterial({ color: 0x1d3c88, roughness: 0.3, clearcoat: 0.9 }), sleeveB = new THREE.MeshPhysicalMaterial({ color: 0x141518, roughness: 0.3, clearcoat: 0.9 });
  for (const [x, y, r, h, m] of [[-0.95, -0.55, .085, .32, sleeve], [-0.76, -0.58, .085, .32, sleeve], [-0.57, -0.6, .065, .26, sleeveB], [-0.42, -0.62, .065, .26, sleeveB], [1.0, -0.66, .07, .28, sleeve], [1.02, 0.66, .06, .22, sleeveB], [0.2, 0.68, .05, .2, sleeve]]) {
    const c = on(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40), m), x, y, h / 2); c.rotation.x = Math.PI / 2;
    const tp = on(new THREE.Mesh(new THREE.CylinderGeometry(r * .97, r * .97, 0.012, 40), tin), x, y, h + 0.004); tp.rotation.x = Math.PI / 2;
    on(new THREE.Mesh(new THREE.BoxGeometry(r * 1.4, 0.008, 0.004), blackPl), x, y, h + 0.012); on(new THREE.Mesh(new THREE.BoxGeometry(0.008, r * 1.4, 0.004), blackPl), x, y, h + 0.012);
  }
  for (const [x, y] of [[-0.2, -0.6], [0.0, -0.6]]) { on(rbox(0.16, 0.16, 0.1, new THREE.MeshStandardMaterial({ color: 0x2e3036, roughness: 0.7 }), 0.02), x, y, 0.05); on(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 24), new THREE.MeshStandardMaterial({ color: 0xb8733a, metalness: 1, roughness: 0.35 })), x, y, 0.1); }
  const passA = new THREE.MeshStandardMaterial({ color: 0xb8976a, roughness: .5 });
  for (let i = 0; i < 140; i++) { const x = rnd(-1.12, 1.12), y = rnd(-0.78, 0.78); if (Math.abs(x + 0.05) < 0.45 && Math.abs(y - 0.05) < 0.45) continue; if (x > 0.38 && x < 0.86 && y > 0.08 && y < 0.62) continue;
    on(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.025, 0.018), Math.random() < .5 ? blackPl : passA), x, y, 0.009); }
  on(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.06), blackPl), -0.55, 0.78, 0.03); for (let i = 0; i < 15; i++) on(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.14), gold), -0.97 + i * 0.06, 0.78, 0.07);
  const jst = new THREE.MeshStandardMaterial({ color: 0xf1ede2, roughness: .6 });
  [[-1.0, 0.05], [-1.0, -0.2]].forEach(([x, y]) => on(rbox(0.12, 0.22, 0.1, jst, 0.01), x, y, 0.05));
  on(rbox(0.3, 0.28, 0.24, new THREE.MeshStandardMaterial({ color: 0xc8ced5, metalness: 0.95, roughness: 0.25 }), 0.01), 0.96, 0.2, 0.12);
  on(rbox(0.14, 0.06, 0.05, tin, 0.02), 0.3, -0.28, 0.025);
  on(rbox(0.32, 0.26, 0.05, new THREE.MeshStandardMaterial({ color: 0xd5dbe2, metalness: .95, roughness: .25 }), 0.01), 0.98, -0.25, 0.03);
  const ant = on(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.7, 16), blackGl), 1.1, 0.1, 0.12); ant.rotation.z = -0.25;
  const ledHot = on(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.025), new THREE.MeshStandardMaterial({ color: 0xff3b3b, emissive: 0xff2020, emissiveIntensity: 0.3 })), -0.92, -0.78, 0.012);
  on(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.025), new THREE.MeshStandardMaterial({ color: 0x22ff88, emissive: 0x22ff88, emissiveIntensity: 2 })), -0.82, -0.78, 0.012);

  /* ---------- power supply with real perforations ---------- */
  const hexAlpha = tex(512, 512, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#000"; const r = 13; for (let y = 8, row = 0; y < h; y += r * 1.62, row++) for (let x = 8 + (row % 2) * r * .95; x < w - 6; x += r * 1.9) { g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k + Math.PI / 6; g.lineTo(x + Math.cos(a) * r * .74, y + Math.sin(a) * r * .74); } g.fill(); } }, false);
  const hexMap = tex(512, 512, (g, w, h) => { g.fillStyle = "#c8ced5"; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "destination-out"; const r = 13; for (let y = 8, row = 0; y < h; y += r * 1.62, row++) for (let x = 8 + (row % 2) * r * .95; x < w - 6; x += r * 1.9) { g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k + Math.PI / 6; g.lineTo(x + Math.cos(a) * r * .74, y + Math.sin(a) * r * .74); } g.fill(); } });
  const perf = new THREE.MeshStandardMaterial({ map: hexMap, metalness: 0.9, roughness: 0.3, alphaTest: 0.5, side: THREE.DoubleSide });
  const psuSolid = new THREE.MeshStandardMaterial({ color: 0xc0c7cf, metalness: 0.9, roughness: 0.3, roughnessMap: bmap });
  const PX = -1.2, PY = -0.82, PZ = Z0 + 0.4, PW = 1.1, PH = 1.05, PD = 0.78;
  add(new THREE.Mesh(new THREE.BoxGeometry(PW - 0.06, PH - 0.06, PD - 0.06), new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 1 })), PX, PY, PZ);
  add(new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), perf), PX, PY, PZ + PD / 2);
  const top = add(new THREE.Mesh(new THREE.PlaneGeometry(PW, PD), perf), PX, PY + PH / 2, PZ); top.rotation.x = -Math.PI / 2;
  const side = add(new THREE.Mesh(new THREE.PlaneGeometry(PD, PH), psuSolid), PX + PW / 2, PY, PZ); side.rotation.y = Math.PI / 2;
  add(rbox(0.36, 0.32, 0.36, new THREE.MeshStandardMaterial({ color: 0xc8842e, metalness: .6, roughness: .5 }), 0.03), PX - 0.15, PY - 0.15, PZ);
  const hsM = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 1, roughness: .35 });
  for (let i = 0; i < 6; i++) add(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.6, 0.5), hsM), PX + 0.12 + i * 0.06, PY + 0.05, PZ);
  [[PW, 0.03, 0.03, 0, PH / 2, PD / 2], [PW, 0.03, 0.03, 0, -PH / 2, PD / 2], [0.03, PH, 0.03, -PW / 2, 0, PD / 2], [0.03, PH, 0.03, PW / 2, 0, PD / 2]].forEach(([w, h, d, x, y, z]) => add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), psuSolid), PX + x, PY + y, PZ + z));
  add(rbox(PW * 0.9, 0.16, 0.2, new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: .7 }), 0.01), PX, PY - PH / 2 - 0.1, PZ + 0.18);
  for (let i = 0; i < 7; i++) { const s = add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16), tin), PX - 0.42 + i * 0.14, PY - PH / 2 - 0.1, PZ + 0.29); s.rotation.x = Math.PI / 2; }
  const labTex = tex(512, 180, (g) => { g.fillStyle = "#f6f7f9"; g.fillRect(0, 0, 512, 180); g.fillStyle = "#d9481c"; g.fillRect(0, 0, 512, 34); g.fillStyle = "#fff"; g.font = "bold 24px sans-serif"; g.fillText("SWITCHING POWER SUPPLY", 16, 25); g.fillStyle = "#222"; g.font = "bold 52px sans-serif"; g.fillText("24V DC · 240W", 16, 100); g.font = "24px monospace"; g.fillText("INPUT 100–240V AC 50/60Hz", 16, 148); });
  const lab = add(new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.23), new THREE.MeshStandardMaterial({ map: labTex, roughness: .6 })), PX + PW / 2 + 0.003, PY + 0.1, PZ); lab.rotation.y = Math.PI / 2;

  /* ---------- DIN rail, terminal blocks, relays, breakers ---------- */
  const RY = -1.45;
  add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.035), chrome), 0.5, RY, Z0 + 0.02);
  const tbC = [0xb6bcc4, 0xb6bcc4, 0xb6bcc4, 0x2f6fd6, 0x2f6fd6, 0xb6bcc4, 0xb6bcc4, 0xe8902f, 0xe8902f, 0xb6bcc4, 0x2f6fd6, 0xb6bcc4, 0x3aa35a];
  const tbMats = {};
  tbC.forEach((c, i) => { const x = -0.2 + i * 0.105;
    add(rbox(0.095, 0.5, 0.34, tbMats[c] || (tbMats[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 })), 0.012), x, RY, Z0 + 0.2);
    for (const yy of [-0.16, 0.16]) { const s = add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16), tin), x, RY + yy, Z0 + 0.38); s.rotation.x = Math.PI / 2; add(new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.008, 0.01), blackPl), x, RY + yy, Z0 + 0.392); }
  });
  const endM = new THREE.MeshStandardMaterial({ color: 0x6b7280 });
  add(rbox(0.06, 0.5, 0.36, endM, 0.01), -0.29, RY, Z0 + 0.2); add(rbox(0.06, 0.5, 0.36, endM, 0.01), -0.2 + 13 * 0.105, RY, Z0 + 0.2);
  [[1.62, 0.62], [1.62, 0.05]].forEach(([x, y]) => {
    add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.04), new THREE.MeshStandardMaterial({ map: pcbTex, roughness: .5 })), x, y, Z0 + 0.1);
    add(rbox(0.3, 0.26, 0.26, new THREE.MeshPhysicalMaterial({ color: 0x2357c4, roughness: 0.22, clearcoat: 1 }), 0.02, 3), x - 0.04, y + 0.06, Z0 + 0.25);
    const lt = tex(256, 220, (g) => { g.fillStyle = "#2357c4"; g.fillRect(0, 0, 256, 220); g.fillStyle = "#e9f0ff"; g.font = "bold 30px sans-serif"; g.fillText("SRD-24VDC", 20, 70); g.font = "22px sans-serif"; g.fillText("10A 250VAC", 20, 120); g.fillText("10A 30VDC", 20, 160); });
    add(new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.22), new THREE.MeshStandardMaterial({ map: lt, roughness: .3 })), x - 0.04, y + 0.06, Z0 + 0.381);
    add(rbox(0.36, 0.1, 0.12, new THREE.MeshStandardMaterial({ color: 0x2f6fd6, roughness: .5 }), 0.01), x, y - 0.19, Z0 + 0.16);
    for (let i = 0; i < 3; i++) { const s = add(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 12), tin), x - 0.11 + i * 0.11, y - 0.19, Z0 + 0.23); s.rotation.x = Math.PI / 2; }
  });
  const brk = new THREE.MeshStandardMaterial({ color: 0xf3f4f6, roughness: 0.45 }), brkT = new THREE.MeshStandardMaterial({ color: 0x1b1d22 }), brkB = new THREE.MeshStandardMaterial({ color: 0x2f6fd6 });
  [1.38, 1.6].forEach((x) => { add(rbox(0.2, 0.58, 0.36, brk, 0.02, 3), x, -0.62, Z0 + 0.2); add(rbox(0.07, 0.13, 0.1, brkT, 0.01), x, -0.56, Z0 + 0.4); add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.01), brkB), x, -0.8, Z0 + 0.382); });

  /* ---------- wiring and cable duct ---------- */
  const wireM = {}; const wm = (c) => wireM[c] || (wireM[c] = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.32, clearcoat: 0.7 }));
  const wire = (pts, c, r = 0.024) => add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], Z0 + p[2]))), 80, r, 12), wm(c)), 0, 0, 0);
  wire([[-0.9, -1.5, .3], [-0.6, -1.25, .5], [-0.26, -1.25, .4]], 0xd62828); wire([[-0.75, -1.5, .3], [-0.4, -1.3, .52], [-0.15, -1.25, .4]], 0x1a1a1a);
  wire([[0.12, -1.22, .4], [0.35, -0.95, .5], [0.55, -0.62, .22]], 0x2f6fd6); wire([[0.53, -1.22, .4], [0.9, -1.0, .5], [1.38, -0.92, .38]], 0xe8902f);
  wire([[0.75, -1.22, .4], [1.1, -1.2, .45], [1.6, -0.92, .38]], 0xe8902f, 0.02);
  wire([[1.6, -0.32, .38], [1.8, 0.0, .35], [1.65, -0.15, .2]], 0xd62828, 0.02); wire([[1.45, 0.62, .3], [1.25, 0.82, .35], [1.0, 0.95, .24]], 0xf2c14e, 0.018);
  wire([[1.45, 0.05, .3], [1.3, 0.3, .4], [1.05, -0.05, .22]], 0x2a9d4b, 0.018); wire([[1.82, 0.62, .3], [1.85, 1.1, .3], [1.3, 1.6, .2]], 0x1a1a1a, 0.02);
  add(rbox(0.28, 3.2, 0.3, new THREE.MeshStandardMaterial({ color: 0x7a8088, roughness: .6 }), 0.01), -1.78, 0.0, Z0 + 0.15);
  const ductM = new THREE.MeshStandardMaterial({ color: 0x5e646c });
  for (let i = 0; i < 12; i++) add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.31), ductM), -1.78, -1.4 + i * 0.25, Z0 + 0.155);
  [0xd62828, 0x1a1a1a, 0x2f6fd6, 0xf2c14e, 0x2a9d4b, 0xe8902f].forEach((c, k) => wire([[-1.74 + k * .02, -1.7, .45], [-1.72 + k * .015, -0.5, .42 + k * .015], [-1.7, 0.9, .4], [-1.3, 1.05 + k * .04, .32], [-1.08, 0.5 + k * 0.05, .24]], c, 0.021));
  const honey = tex(1024, 400, (g, w, h) => { g.fillStyle = "#24365a"; g.fillRect(0, 0, w, h); g.fillStyle = "#0c1426"; const r = 9; for (let y = 6, row = 0; y < h; y += r * 1.62, row++) for (let x = 6 + (row % 2) * r * .95; x < w; x += r * 1.9) { g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k + Math.PI / 6; g.lineTo(x + Math.cos(a) * r * .72, y + Math.sin(a) * r * .72); } g.fill(); } });
  add(rbox(3.0, 0.08, 1.15, new THREE.MeshStandardMaterial({ map: honey, metalness: .5, roughness: .55 }), 0.02), 0.15, -H / 2 + 0.12, 0.05);

  /* ---------- heat: red tint of the upper chamber, glows, haze ---------- */
  const radial = (stops) => tex(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([o, c]) => r.addColorStop(o, c)); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
  const glowT = radial([[0, "rgba(255,90,30,1)"], [.45, "rgba(255,50,20,.45)"], [1, "rgba(255,40,20,0)"]]);
  const tintT = tex(16, 256, (g) => { const l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, "rgba(255,40,20,.95)"); l.addColorStop(.55, "rgba(255,70,30,.35)"); l.addColorStop(1, "rgba(255,70,30,0)"); g.fillStyle = l; g.fillRect(0, 0, 16, 256); });
  const fx = []; const noShadow = (m) => { m.castShadow = false; m.receiveShadow = false; fx.push(m); return m; };
  const tint = noShadow(add(new THREE.Mesh(new THREE.PlaneGeometry(W - 0.25, H * 0.62), new THREE.MeshBasicMaterial({ map: tintT, transparent: true, depthWrite: false, opacity: 0 })), 0, H * 0.19, Z0 + 0.03));
  const tintFront = noShadow(add(new THREE.Mesh(new THREE.PlaneGeometry(W - 0.25, H * 0.5), new THREE.MeshBasicMaterial({ map: tintT, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending })), 0, H * 0.25, Z0 + 0.7));
  const cpuGlow = noShadow(add(new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })), 0.1, 0.25, Z0 + 0.36));
  const hotL = new THREE.PointLight(0xff3a10, 0, 4.5, 1.5); hotL.position.set(0, 1.3, Z0 + 0.8); scene.add(hotL);
  const cpuL = new THREE.PointLight(0xff5a20, 0, 2.2, 2); cpuL.position.set(0.1, 0.25, Z0 + 0.6); scene.add(cpuL);
  const N = 320, pos = new Float32Array(N * 3), seeds = [];
  for (let i = 0; i < N; i++) seeds.push({ src: Math.random() < .6 ? [0.1, 0.3] : [-1.2, -0.3], o: Math.random(), s: rnd(.25, .6), dx: rnd(-.4, .4), z: rnd(.35, .9) });
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pmat = new THREE.PointsMaterial({ size: 0.06, map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xff7a3a, opacity: 0 });
  const pts = new THREE.Points(pg, pmat); scene.add(pts); fx.push(pts);
  const streaks = []; for (let i = 0; i < 7; i++) { const pts = []; for (let k = 0; k < 20; k++) pts.push(new THREE.Vector3(Math.sin(k * .6) * 0.06, k * 0.05, 0));
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.018, 6), new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0, depthWrite: false })); m.position.set(-0.9 + i * 0.32, 0.85, Z0 + 0.7); scene.add(m); streaks.push(m); fx.push(m); }

  /* ---------- airflow arrows, EMI rings, contact shadow ---------- */
  const arrowM = (c) => new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.25, clearcoat: 1, transparent: true });
  const arrow = (c, s = 1) => { const g = new THREE.Group(), m = arrowM(c); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 24), m); sh.position.y = -0.15; g.add(sh); const hd = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 32), m); hd.position.y = 0.22; g.add(hd); g.scale.setScalar(s); g.userData.m = m; scene.add(g); fx.push(g); return g; };
  const hot = [-1.3, -0.65, 0, 0.65, 1.3].map((x) => { const a = arrow(0xff2d1a); a.userData.x = x; a.position.set(x, H / 2 + 0.4, 0.1); a.visible = false; return a; });
  const cool = [-1.0, -0.35, 0.3, 0.95].map((x) => { const a = arrow(0x1f6bff, 1.25); a.userData.x = x; a.rotation.z = -0.32; a.position.set(x, -H / 2 - 0.9, 1.5); a.visible = false; return a; });
  const rings = []; for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.01, 8, 96), new THREE.MeshBasicMaterial({ color: 0xa259ff, transparent: true })); r.position.set(1.25, 0.55, Z0 + 0.5); scene.add(r); rings.push(r); fx.push(r); }
  const cs = noShadow(add(new THREE.Mesh(new THREE.PlaneGeometry(6.2, 3.4), new THREE.MeshBasicMaterial({ map: radial([[0, "rgba(10,20,40,.6)"], [.6, "rgba(10,20,40,.2)"], [1, "rgba(10,20,40,0)"]]), transparent: true, depthWrite: false })), 0.15, -H / 2 - 0.05, 0.55)); cs.rotation.x = -Math.PI / 2;

  // second, weak light from behind/above whose shadow falls forward onto the floor in front of the cabinet
  const back = new THREE.DirectionalLight(0xffffff, 0.35); back.position.set(lowSun ? -10 : 2, lowSun ? 3.5 : 9, lowSun ? -2 : -7); back.castShadow = true;
  back.shadow.mapSize.set(2048, 2048); back.shadow.radius = 14; back.shadow.blurSamples = 16; back.shadow.bias = -0.0005;
  Object.assign(back.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 }); scene.add(back);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: lowSun ? 0.34 : 0.26 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -H / 2 - 0.06; floor.receiveShadow = true; scene.add(floor);
  /* ---------- post-processing: ambient occlusion + SMAA ---------- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, 512, 512); ao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.5, thickness: 1, scale: 1.1 }); ao.blendIntensity = 0.9; composer.addPass(ao);
  composer.addPass(new OutputPass());
  // lift the tone-mapped background to pure white so it blends into the page, keeping shadows visible
  composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null }, k: { value: 0.93 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform sampler2D tDiffuse; uniform float k; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); gl_FragColor = vec4(min(c.rgb / k, vec3(1.0)), 1.0); }" }));
  composer.addPass(new SMAAPass(512, 512));

  /* ---------- anchors, lines, loop ---------- */
  const A = (x, y, z) => new THREE.Vector3(x, y, z);
  const anchors = { cpu: A(0.1, 0.25, Z0 + 0.3), power: A(-1.2, -0.82, PZ + PD / 2), dense: A(-1.78, 0.2, Z0 + 0.32), board: A(-0.75, 0.62, Z0 + 0.18),
                    rf: A(1.18, 0.62, Z0 + 0.45), io: A(0.5, RY, Z0 + 0.38), xtalk: A(1.58, 0.05, Z0 + 0.38), hot: A(0, H / 2 + 0.25, 0.1) };
  if (!window.__enc) window.__enc = { scene, camera, anchors, fx, THREE };
  const ig = canvas.closest(".ig"), lines = ig && ig.querySelector(".ig__lines"), cards = ig ? [...ig.querySelectorAll("[data-anchor]")] : [];
  const hud = canvas.parentElement.querySelector(".hud"), pv = new THREE.Vector3();
  let mx = 0, my = 0, t = 0, last = performance.now(), visible = true;
  canvas.addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; });
  canvas.addEventListener("pointerleave", () => { mx = my = 0; });
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; }).observe(canvas);
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight, pr = renderer.getPixelRatio(); if (canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(h * pr)) { renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); } }
  // numbered markers that follow the 3D anchor points (no leader lines)
  const markers = {}; canvas.parentElement.querySelectorAll(".mk[data-anchor]").forEach((m) => { markers[m.dataset.anchor] = m; });
  function lineSvg() {
    if (lines) lines.innerHTML = "";
    for (const [k, m] of Object.entries(markers)) { const a = anchors[k]; if (!a) continue; pv.copy(a).project(camera);
      m.style.left = ((pv.x + 1) / 2 * 100) + "%"; m.style.top = ((1 - pv.y) / 2 * 100) + "%"; }
  }
  const CYC = 10;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!visible) return; t += dt; resize();
    const k = t % CYC, heat = smooth(k / 5) * (1 - smooth((k - 8.6) / 1.2));
    const yaw = THREE.MathUtils.degToRad(+(canvas.dataset.yaw || 10.4) + Math.sin(t * .2) * 1.2 + mx * 6), pitch = THREE.MathUtils.degToRad(+(canvas.dataset.pitch || 4.4) - my * 5);
    const R = +(canvas.dataset.dist || 14.5);
    camera.position.set(0.12 + R * Math.sin(yaw) * Math.cos(pitch), -0.15 + R * Math.sin(pitch), R * Math.cos(yaw) * Math.cos(pitch)); camera.lookAt(0.12, -0.15, 0);
    fans.forEach((f, i) => { f.rotation.z -= dt * (8 + 26 * heat) * (i ? 1.07 : 1); });
    lidMat.emissive.setRGB(1.0 * heat, 0.25 * heat, 0.05 * heat); lidMat.emissiveIntensity = 1.2;
    tint.material.opacity = 0.05 + 0.28 * heat; tintFront.material.opacity = 0.03 + 0.2 * heat;
    cpuGlow.material.opacity = 0.2 + 0.8 * heat; cpuGlow.scale.setScalar(0.6 + 0.9 * heat);
    hotL.intensity = 9 * heat; cpuL.intensity = 4 * heat; ledHot.material.emissiveIntensity = heat > .7 && Math.floor(t * 4) % 2 ? 5 : 0.3;
    pmat.opacity = 0.15 + 0.85 * heat;
    for (let i = 0; i < N; i++) { const s = seeds[i]; s.o += dt * s.s * (0.5 + heat); if (s.o > 1) s.o -= 1;
      pos[i * 3] = s.src[0] + s.dx * s.o * 2 + Math.sin(t * 3 + i) * 0.04; pos[i * 3 + 1] = s.src[1] + s.o * (2.0 - s.src[1] * .3); pos[i * 3 + 2] = Z0 + s.z; }
    pg.attributes.position.needsUpdate = true;
    streaks.forEach((m, i) => { const f = (t * .5 + i * .15) % 1; m.position.y = 0.6 + f * 0.9; m.material.opacity = heat * 0.7 * Math.sin(f * Math.PI); });
    hot.forEach((a, i) => { const f = (t * 0.6 + i * .2) % 1; a.position.y = H / 2 + 0.35 + f * 0.55; a.userData.m.opacity = (0.35 + 0.65 * heat) * (1 - f * .8); });
    cool.forEach((a, i) => { const f = (t * 0.6 + i * .25) % 1; a.position.y = -H / 2 - 0.85 + f * 0.45; a.position.x = a.userData.x - 0.15 + f * 0.17; a.userData.m.opacity = 1 - f * .6; });
    rings.forEach((r, i) => { const f = (t * .6 + i / 3) % 1; r.scale.setScalar(0.1 + f * 1.4); r.material.opacity = (1 - f) * .8; });
    const stage = canvas.parentElement; stage.style.setProperty("--heat", heat.toFixed(3)); const tv = stage.querySelector(".tval"); if (tv) tv.textContent = Math.round(38 + 85 * heat) + " °C";
    if (hud) hud.innerHTML = `<b style="color:${heat > .75 ? "#d92d20" : "#c2410c"}">${Math.round(38 + 85 * heat)} °C</b>` + (heat > .75 && Math.floor(t * 3) % 2 ? ` <span>⚠ overheating</span>` : "");
    composer.render(); lineSvg();
  }
  requestAnimationFrame(frame);
}

document.querySelectorAll("canvas[data-scene='enclosure']").forEach((c) => init(c));
