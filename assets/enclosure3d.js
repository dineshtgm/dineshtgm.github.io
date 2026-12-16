// Realistic 3D electronics enclosure that overheats (About · 01 Problem).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";


function tex(w, h, draw, srgb = true) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const rnd = (a, b) => a + Math.random() * (b - a);
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

function init(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 6, 8); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); key.shadow.bias = -0.0005; scene.add(key);
  const fill = new THREE.DirectionalLight(0xcfe0ff, 0.6); fill.position.set(-5, 2, 4); scene.add(fill);

  /* ---------- materials ---------- */
  const steel = new THREE.MeshPhysicalMaterial({ color: 0x8c96a2, metalness: 0.9, roughness: 0.32, clearcoat: 0.4 });
  const steelIn = new THREE.MeshStandardMaterial({ color: 0x2a3038, metalness: 0.6, roughness: 0.55 });
  const plate = new THREE.MeshStandardMaterial({ color: 0xaeb6bf, metalness: 0.35, roughness: 0.6 });
  const black = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.55 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe3e7ec, metalness: 1, roughness: 0.18 });
  const solder = new THREE.MeshStandardMaterial({ color: 0xcfd3d8, metalness: 0.9, roughness: 0.3 });
  const W = 4.0, H = 4.4, D = 1.7, T = 0.09;

  /* ---------- enclosure shell (open front) ---------- */
  const shell = new THREE.Group(); scene.add(shell);
  const wall = (w, h, d, x, y, z, m = steel) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.03), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; shell.add(b); return b; };
  wall(W, H, T, 0, 0, -D / 2);                 // back
  wall(T, H, D, -W / 2, 0, 0); wall(T, H, D, W / 2, 0, 0);
  wall(W, T, D, 0, H / 2, 0); wall(W, T, D, 0, -H / 2, 0);
  // front lip frame
  const lipM = new THREE.MeshPhysicalMaterial({ color: 0xb7bec7, metalness: 0.9, roughness: 0.28 });
  [[W + 0.06, 0.14, 0, H / 2], [W + 0.06, 0.14, 0, -H / 2], [0.14, H, -W / 2, 0], [0.14, H, W / 2, 0]].forEach(([w, h, x, y]) => wall(w, h, 0.12, x, y, D / 2, lipM));
  // inner darker skin for depth
  const skin = new THREE.Mesh(new THREE.BoxGeometry(W - 2 * T, H - 2 * T, 0.01), steelIn); skin.position.z = -D / 2 + T / 2 + 0.01; shell.add(skin);
  [[-1, 0], [1, 0]].forEach(([sx]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.01, H - 2 * T, D - 0.1), steelIn); p.position.set(sx * (W / 2 - T / 2 - 0.01), 0, 0); shell.add(p); });
  [[1], [-1]].forEach(([sy]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(W - 2 * T, 0.01, D - 0.1), steelIn); p.position.set(0, sy * (H / 2 - T / 2 - 0.01), 0); shell.add(p); });
  // louvres on the right side wall (outside) and left wall
  const slotM = new THREE.MeshStandardMaterial({ color: 0x0b0d10, roughness: 0.9 });
  for (const yc of [1.2, -1.1]) for (let i = 0; i < 9; i++) {
    const s = new THREE.Mesh(new RoundedBoxGeometry(0.02, 0.06, 0.9, 2, 0.02), slotM); s.position.set(W / 2 + T / 2 + 0.005, yc + (i - 4) * 0.12, -0.05); shell.add(s);
  }
  // corner screws
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => {
    const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 20), chrome); sc.rotation.x = Math.PI / 2; sc.position.set(sx * (W / 2 - 0.02), sy * (H / 2 - 0.02), D / 2 + 0.07); shell.add(sc);
  });

  /* ---------- mounting plate ---------- */
  const mp = new THREE.Mesh(new THREE.BoxGeometry(W - 0.5, H - 0.6, 0.04), plate); mp.position.set(0, 0, -D / 2 + 0.1); mp.receiveShadow = true; scene.add(mp);
  const Z0 = -D / 2 + 0.12; // front face of plate

  /* ---------- fans at the top ---------- */
  const fans = [];
  [-0.85, 0.85].forEach((x) => {
    const g = new THREE.Group(); g.position.set(x, 1.55, Z0 + 0.14); scene.add(g);
    const frameShape = new THREE.Shape(); frameShape.moveTo(-0.45, -0.45); frameShape.lineTo(0.45, -0.45); frameShape.lineTo(0.45, 0.45); frameShape.lineTo(-0.45, 0.45); frameShape.lineTo(-0.45, -0.45);
    const hole = new THREE.Path(); hole.absarc(0, 0, 0.41, 0, Math.PI * 2, true); frameShape.holes.push(hole);
    const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(frameShape, { depth: 0.26, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), black);
    frame.position.z = -0.13; frame.castShadow = true; g.add(frame);
    const rotor = new THREE.Group(); g.add(rotor);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.16, 32), new THREE.MeshStandardMaterial({ color: 0x22252b, roughness: 0.4 })); hub.rotation.x = Math.PI / 2; rotor.add(hub);
    const bladeShape = new THREE.Shape(); bladeShape.moveTo(0.12, -0.04); bladeShape.quadraticCurveTo(0.3, -0.12, 0.39, 0.02); bladeShape.quadraticCurveTo(0.3, 0.12, 0.12, 0.06);
    for (let i = 0; i < 7; i++) {
      const b = new THREE.Mesh(new THREE.ExtrudeGeometry(bladeShape, { depth: 0.01, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.45, side: THREE.DoubleSide }));
      b.rotation.z = (i / 7) * Math.PI * 2; b.rotation.x = 0.35; rotor.add(b);
    }
    for (const [cx, cy] of [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]]) { const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 12), chrome); sc.rotation.x = Math.PI / 2; sc.position.set(cx, cy, 0.14); g.add(sc); }
    // guard spokes
    for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.015, 0.015), black); sp.rotation.z = i * Math.PI / 4; sp.position.z = 0.13; g.add(sp); }
    fans.push(rotor);
  });

  /* ---------- PCB with CPU ---------- */
  const pcbTex = tex(1024, 720, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#1f7a4d"); gr.addColorStop(1, "#125c38"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#d9b25a"; g.lineCap = "round";
    for (let i = 0; i < 140; i++) { g.lineWidth = rnd(1.5, 4); g.globalAlpha = rnd(0.35, 0.8); let x = rnd(0, w), y = rnd(0, h); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { const d = rnd(30, 160), q = Math.floor(rnd(0, 3)); if (q === 0) x += d; else if (q === 1) y += d * (Math.random() < .5 ? 1 : -1); else { x += d * .7; y += d * .7; } g.lineTo(x, y); } g.stroke(); }
    g.globalAlpha = 1; for (let i = 0; i < 400; i++) { g.fillStyle = "#e7c46d"; g.beginPath(); g.arc(rnd(0, w), rnd(0, h), rnd(1.5, 3.2), 0, 7); g.fill(); }
    g.fillStyle = "rgba(255,255,255,.85)"; g.font = "bold 20px monospace"; ["U1", "C14", "R22", "L3", "J1", "Q2", "D5", "U7"].forEach((s, i) => g.fillText(s, 40 + (i % 4) * 240, 60 + Math.floor(i / 4) * 600));
    g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 3; g.strokeRect(330, 230, 300, 300);
  });
  const pcbG = new THREE.Group(); pcbG.position.set(0.25, 0.25, Z0 + 0.12); scene.add(pcbG);
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.55, 0.05), [new THREE.MeshStandardMaterial({ color: 0x0f4d2f }), new THREE.MeshStandardMaterial({ color: 0x0f4d2f }), new THREE.MeshStandardMaterial({ color: 0x0f4d2f }), new THREE.MeshStandardMaterial({ color: 0x0f4d2f }), new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.55, metalness: 0.15 }), new THREE.MeshStandardMaterial({ color: 0x0f4d2f })]);
  pcb.castShadow = pcb.receiveShadow = true; pcbG.add(pcb);
  for (const [x, y] of [[-1.02, -0.69], [1.02, -0.69], [-1.02, 0.69], [1.02, 0.69]]) { const so = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 12), chrome); so.rotation.x = Math.PI / 2; so.position.set(x, y, -0.07); pcbG.add(so); }
  const on = (mesh, x, y, z) => { mesh.position.set(x, y, 0.025 + z); mesh.castShadow = true; pcbG.add(mesh); return mesh; };
  // CPU: substrate + IHS lid with laser marking
  const cpuSub = on(new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.62, 0.05, 2, 0.01), new THREE.MeshStandardMaterial({ color: 0x1d5a3a, roughness: 0.5 })), -0.05, 0.05, 0.025);
  const lidTex = tex(512, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#e9edf1"); gr.addColorStop(.5, "#b9c1ca"); gr.addColorStop(1, "#dfe4ea"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(40,48,60,.75)"; g.font = "bold 64px Manrope, sans-serif"; g.textAlign = "center"; g.fillText("CPU", w / 2, h / 2 - 10); g.font = "28px monospace"; g.fillText("X86-64 · 3.8 GHz", w / 2, h / 2 + 40); g.fillText("Q4A7  2026", w / 2, h / 2 + 80); });
  const lidMat = new THREE.MeshStandardMaterial({ map: lidTex, metalness: 0.85, roughness: 0.3, emissive: 0x000000 });
  const lid = on(new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.46, 0.06, 3, 0.02), [chrome, chrome, chrome, chrome, lidMat, chrome]), -0.05, 0.05, 0.08);
  for (let i = 0; i < 12; i++) { on(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.035, 0.006), new THREE.MeshStandardMaterial({ color: 0xc9a14a, metalness: 1, roughness: .3 })), -0.31 + i * 0.05, -0.29, 0.05); }
  // RAM / ICs
  const ic = (w, h, x, y) => on(new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.05, 2, 0.008), black), x, y, 0.025);
  ic(0.34, 0.2, 0.55, 0.42); ic(0.34, 0.2, 0.55, 0.15); ic(0.22, 0.22, -0.6, 0.45); ic(0.28, 0.16, 0.55, -0.35); ic(0.16, 0.16, -0.62, -0.1);
  // electrolytic capacitors
  const capBody = new THREE.MeshPhysicalMaterial({ color: 0x1f3f8a, roughness: 0.35, clearcoat: 0.8 });
  for (const [x, y, r, h] of [[-0.75, -0.48, .07, .26], [-0.58, -0.5, .07, .26], [-0.41, -0.5, .055, .2], [0.9, -0.6, .06, .22], [0.92, 0.6, .05, .18]]) {
    const c = on(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28), capBody), x, y, h / 2); c.rotation.x = Math.PI / 2;
    const tp = on(new THREE.Mesh(new THREE.CylinderGeometry(r * .98, r * .98, 0.01, 28), solder), x, y, h + 0.005); tp.rotation.x = Math.PI / 2;
  }
  // inductors, SMD passives, header
  for (const [x, y] of [[-0.25, -0.5], [-0.08, -0.5]]) on(new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.13, 0.08, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x3a3d44, roughness: .6 })), x, y, 0.04);
  for (let i = 0; i < 70; i++) { const x = rnd(-1.0, 1.0), y = rnd(-0.7, 0.7); if (Math.abs(x + 0.05) < 0.4 && Math.abs(y - 0.05) < 0.4) continue; on(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.015), Math.random() < .5 ? new THREE.MeshStandardMaterial({ color: 0xb79a6a }) : black), x, y, 0.008); }
  for (let i = 0; i < 12; i++) { on(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.1), chrome), -0.9 + i * 0.06, 0.7, 0.05); }
  const hdr = on(new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.05, 0.05), black), -0.57, 0.7, 0.025);
  // RF module with antenna
  const rf = on(new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.26, 0.05, 2, 0.01), new THREE.MeshStandardMaterial({ color: 0xd5dbe2, metalness: .9, roughness: .3 })), 0.85, -0.05, 0.03);
  const ant = on(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.55, 12), black), 0.97, 0.2, 0.08); ant.rotation.z = -0.2;
  // LEDs
  const ledG = new THREE.MeshStandardMaterial({ color: 0x22ff88, emissive: 0x22ff88, emissiveIntensity: 2 }), ledR = new THREE.MeshStandardMaterial({ color: 0xff3b3b, emissive: 0xff3b3b, emissiveIntensity: 2 });
  on(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.02), ledG), -0.9, -0.66, 0.01); const ledHot = on(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.02), ledR), -0.82, -0.66, 0.01);

  /* ---------- power supply with hex vents ---------- */
  const hexTex = tex(512, 512, (g, w, h) => { g.fillStyle = "#c9cfd6"; g.fillRect(0, 0, w, h); g.fillStyle = "#1a1d22"; const r = 15; for (let y = 0, row = 0; y < h + r; y += r * 1.6, row++) for (let x = (row % 2) * r * .95; x < w + r; x += r * 1.9) { g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k + Math.PI / 6; g.lineTo(x + Math.cos(a) * r * .78, y + Math.sin(a) * r * .78); } g.fill(); } });
  const psuM = new THREE.MeshStandardMaterial({ color: 0xc3c9d0, metalness: 0.8, roughness: 0.35 });
  const psu = new THREE.Mesh(new RoundedBoxGeometry(1.05, 1.0, 0.7, 3, 0.03), [psuM, psuM, new THREE.MeshStandardMaterial({ map: hexTex, metalness: .8, roughness: .4 }), psuM, new THREE.MeshStandardMaterial({ map: hexTex, metalness: .8, roughness: .4 }), psuM]);
  psu.position.set(-1.15, -0.75, Z0 + 0.35); psu.castShadow = true; scene.add(psu);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.18), new THREE.MeshStandardMaterial({ map: tex(256, 92, (g) => { g.fillStyle = "#f6f7f9"; g.fillRect(0, 0, 256, 92); g.fillStyle = "#e4572e"; g.fillRect(0, 0, 256, 18); g.fillStyle = "#222"; g.font = "bold 26px Manrope,sans-serif"; g.fillText("PSU 24V DC", 14, 52); g.font = "16px monospace"; g.fillText("240W  IN 100-240VAC", 14, 78); }) }));
  lab.position.set(-1.15, -0.05, Z0 + 0.53); lab.rotation.x = -Math.PI / 2 + 0.0; lab.position.y = -0.25 + 0.0; lab.rotation.set(-Math.PI / 2, 0, 0); lab.position.set(-1.15, -0.249, Z0 + 0.35); scene.add(lab);

  /* ---------- DIN rail, terminal blocks, relays, breakers ---------- */
  const rail = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.04), chrome); rail.position.set(0.55, -1.25, Z0 + 0.03); scene.add(rail);
  const tbCols = [0xb9bec6, 0xb9bec6, 0xb9bec6, 0x2f6fd6, 0x2f6fd6, 0xb9bec6, 0xb9bec6, 0xe8a33b, 0xb9bec6, 0xb9bec6, 0x2f6fd6, 0xb9bec6];
  tbCols.forEach((c, i) => {
    const tb = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.42, 0.3, 2, 0.015), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })); tb.position.set(-0.25 + i * 0.12, -1.25, Z0 + 0.2); tb.castShadow = true; scene.add(tb);
    for (const yy of [-0.13, 0.13]) { const scw = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 14), chrome); scw.rotation.x = Math.PI / 2; scw.position.set(-0.25 + i * 0.12, -1.25 + yy, Z0 + 0.36); scene.add(scw); }
  });
  const relayM = new THREE.MeshPhysicalMaterial({ color: 0x2b63c9, roughness: 0.25, clearcoat: 1 });
  [[1.62, 0.55], [1.62, 0.1]].forEach(([x, y]) => {
    const base = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.4, 0.06, 2, 0.01), new THREE.MeshStandardMaterial({ color: 0x1f2a44 })); base.position.set(x, y, Z0 + 0.05); scene.add(base);
    const r = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.3, 0.26, 3, 0.03), relayM); r.position.set(x, y, Z0 + 0.21); r.castShadow = true; scene.add(r);
  });
  const brkM = new THREE.MeshStandardMaterial({ color: 0xf2f3f5, roughness: 0.5 });
  [1.38, 1.62].forEach((x) => { const b = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.5, 0.32, 3, 0.02), brkM); b.position.set(x, -0.5, Z0 + 0.2); b.castShadow = true; scene.add(b); const t = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.08), new THREE.MeshStandardMaterial({ color: 0x1b1d22 })); t.position.set(x, -0.45, Z0 + 0.39); scene.add(t); });

  /* ---------- wiring ---------- */
  const wire = (pts, col, r = 0.022) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], Z0 + p[2]))), 64, r, 10), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.35, clearcoat: 0.6 })); m.castShadow = true; scene.add(m); return m; };
  wire([[-0.75, -0.5, .62], [-0.4, -0.9, .5], [-0.13, -1.05, .36]], 0xd62828); wire([[-0.8, -0.55, .62], [-0.5, -1.0, .5], [-0.01, -1.05, .36]], 0x1a1a1a);
  wire([[0.23, -1.05, .36], [0.5, -0.8, .4], [0.7, -0.55, .2]], 0x2f6fd6); wire([[0.47, -1.05, .36], [1.0, -0.9, .4], [1.38, -0.75, .36]], 0xe8a33b);
  wire([[1.62, -0.25, .36], [1.75, 0.0, .3], [1.62, 0.25, .3]], 0xd62828, 0.018); wire([[1.5, 0.55, .3], [1.2, 0.7, .3], [1.0, 0.8, .2]], 0xf2c14e, 0.016);
  // crowded bundle up the left wall
  [[0xd62828, 0], [0x1a1a1a, .05], [0x2f6fd6, .1], [0xf2c14e, .15], [0x2a9d4b, .2]].forEach(([c, o]) => wire([[-1.6 + o * .3, -1.7, .3], [-1.65 + o * .2, -0.2, .35 + o], [-1.6 + o * .2, 0.8, .3], [-1.2, 1.0 + o * .3, .25]], c, 0.02));
  // bottom intake grille
  const grille = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 1.0), new THREE.MeshStandardMaterial({ map: tex(512, 200, (g, w, h) => { g.fillStyle = "#1c2a44"; g.fillRect(0, 0, w, h); g.fillStyle = "#3d5a8c"; for (let x = 6; x < w; x += 14) for (let y = 6; y < h; y += 14) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } }), metalness: .6, roughness: .5 }));
  grille.position.set(0.2, -H / 2 + 0.08, 0.0); scene.add(grille);

  /* ---------- heat & airflow ---------- */
  const glowTex = tex(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, "rgba(255,80,30,1)"); r.addColorStop(.45, "rgba(255,60,20,.45)"); r.addColorStop(1, "rgba(255,60,20,0)"); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
  const heatGlow = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.2), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  heatGlow.position.set(0, 1.0, Z0 + 0.5); scene.add(heatGlow);
  const cpuGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  cpuGlow.position.set(0.2, 0.3, Z0 + 0.32); scene.add(cpuGlow);
  const hotLight = new THREE.PointLight(0xff4a1a, 0, 5, 1.6); hotLight.position.set(0.2, 0.9, Z0 + 0.9); scene.add(hotLight);
  // heat-haze particles rising from CPU and PSU to the fans
  const N = 240, pos = new Float32Array(N * 3), seeds = [];
  for (let i = 0; i < N; i++) seeds.push({ src: Math.random() < .65 ? [0.2, 0.3] : [-1.15, -0.25], o: Math.random(), s: rnd(.3, .7), dx: rnd(-.35, .35), z: rnd(.3, .7) });
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pmat = new THREE.PointsMaterial({ size: 0.07, map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xff8a40, opacity: 0 });
  scene.add(new THREE.Points(pg, pmat));
  // airflow arrows: hot out the top, cool in at the bottom
  const arrow = (col) => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.6, roughness: .4, transparent: true });
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.45, 16), m); sh.position.y = -0.1; g.add(sh); const hd = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 20), m); hd.position.y = 0.22; g.add(hd); g.userData.m = m; scene.add(g); return g; };
  const hot = [-1.2, -0.6, 0, 0.6, 1.2].map((x) => { const a = arrow(0xff3b1f); a.position.set(x, H / 2 + 0.4, 0); a.userData.x = x; return a; });
  const cool = [-0.9, -0.3, 0.3, 0.9].map((x) => { const a = arrow(0x2f7bff); a.position.set(x, -H / 2 - 0.9, 1.6); a.rotation.z = -0.3; a.scale.setScalar(1.3); a.userData.x = x; return a; });
  // EMI rings from the RF antenna
  const rings = []; for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.008, 8, 80), new THREE.MeshBasicMaterial({ color: 0xa259ff, transparent: true })); r.position.set(1.2, 0.5, Z0 + 0.45); scene.add(r); rings.push(r); }
  // soft floor shadow
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.ShadowMaterial({ opacity: 0.18 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -H / 2 - 0.05; floor.receiveShadow = true;

  /* ---------- leader-line anchors ---------- */
  const A = (x, y, z) => new THREE.Vector3(x, y, z);
  const anchors = { cpu: A(0.2, 0.3, Z0 + 0.32), power: A(-1.15, -0.75, Z0 + 0.7), dense: A(-1.62, 0.1, Z0 + 0.4), board: A(0.95, 0.75, Z0 + 0.18),
                    rf: A(1.22, 0.5, Z0 + 0.4), io: A(0.55, -1.25, Z0 + 0.36), xtalk: A(1.62, 0.32, Z0 + 0.34), hot: A(0, H / 2 + 0.3, 0) };

  /* ---------- infographic lines + loop ---------- */
  const ig = canvas.closest(".ig"), lines = ig && ig.querySelector(".ig__lines"), cards = ig ? [...ig.querySelectorAll("[data-anchor]")] : [];
  const hud = canvas.parentElement.querySelector(".hud"); const pv = new THREE.Vector3();
  let mx = 0, my = 0, t = 0, last = performance.now(), visible = true;
  canvas.addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; });
  canvas.addEventListener("pointerleave", () => { mx = my = 0; });
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; }).observe(canvas);
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (canvas.width !== Math.floor(w * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } }
  function lineSvg() {
    if (!ig || window.innerWidth < 900) { if (lines) lines.innerHTML = ""; return; }
    const R = ig.getBoundingClientRect(), C = canvas.getBoundingClientRect(); let out = "";
    cards.forEach((card) => { const a = anchors[card.dataset.anchor]; if (!a) return; pv.copy(a).project(camera);
      const ax = C.left - R.left + (pv.x + 1) / 2 * C.width, ay = C.top - R.top + (1 - pv.y) / 2 * C.height;
      const r = card.getBoundingClientRect(), left = !!card.closest(".ig__col--l"), cx = (left ? r.right : r.left) - R.left, cy = r.top + r.height / 2 - R.top, m = left ? cx + 26 : cx - 26;
      out += card.classList.contains("is-on") ? `<path d="M${cx} ${cy}H${m}L${ax} ${ay}" class="on"/><circle cx="${ax}" cy="${ay}" r="9" class="ring"/><circle cx="${ax}" cy="${ay}" r="5" class="on"/><circle cx="${cx}" cy="${cy}" r="3.5" class="on"/>` : `<path d="M${cx} ${cy}H${m}L${ax} ${ay}" class="dim"/><circle cx="${ax}" cy="${ay}" r="3" class="dim"/>`; });
    lines.innerHTML = out;
  }
  const CYC = 10;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!visible) return; t += dt; resize();
    const k = t % CYC, heat = smooth(k / 5) * (1 - smooth((k - 8.6) / 1.2));
    camera.position.set(3.0 + Math.sin(t * .2) * .35 + mx * 1.6, 0.9 - my * 1.2, 13.6); camera.lookAt(0.15, -0.2, 0);
    fans.forEach((f, i) => { f.rotation.z -= dt * (6 + 22 * heat) * (i ? 1.05 : 1); });
    lidMat.emissive.setRGB(0.9 * heat, 0.22 * heat, 0.05 * heat); lidMat.emissiveIntensity = 0.9;
    heatGlow.material.opacity = 0.1 + 0.7 * heat; cpuGlow.material.opacity = 0.25 + 0.75 * heat; cpuGlow.scale.setScalar(0.6 + 0.8 * heat);
    hotLight.intensity = 4 * heat; ledHot.material.emissiveIntensity = heat > .7 && Math.floor(t * 4) % 2 ? 4 : 0.3;
    pmat.opacity = 0.2 + 0.8 * heat;
    for (let i = 0; i < N; i++) { const s = seeds[i]; s.o += dt * s.s * (0.5 + heat); if (s.o > 1) s.o -= 1;
      pos[i * 3] = s.src[0] + s.dx * s.o * 2 + Math.sin(t * 3 + i) * 0.04; pos[i * 3 + 1] = s.src[1] + s.o * (1.9 - s.src[1] * .3); pos[i * 3 + 2] = Z0 + s.z; }
    pg.attributes.position.needsUpdate = true;
    hot.forEach((a, i) => { const f = ((t * 0.6 + i * .2) % 1); a.position.y = H / 2 + 0.3 + f * 0.6; a.userData.m.opacity = (0.3 + 0.7 * heat) * (1 - f); });
    cool.forEach((a, i) => { const f = ((t * 0.6 + i * .25) % 1); a.position.y = -H / 2 - 0.82 + f * 0.5; a.position.x = a.userData.x - 0.2 + f * 0.2; a.userData.m.opacity = 1 - f * .7; });
    rings.forEach((r, i) => { const f = (t * .6 + i / 3) % 1; r.scale.setScalar(0.1 + f * 1.4); r.material.opacity = (1 - f) * .8; });
    if (hud) hud.innerHTML = `<b style="color:${heat > .75 ? "#d92d20" : "#c2410c"}">${Math.round(38 + 85 * heat)} °C</b>` + (heat > .75 && Math.floor(t * 3) % 2 ? ` <span>⚠ overheating</span>` : "");
    renderer.render(scene, camera); lineSvg();
  }
  requestAnimationFrame(frame);
  // cycle highlighted card
  let ci = 0; const step = () => { cards.forEach((c) => c.classList.remove("is-on")); if (cards.length) cards[ci++ % cards.length].classList.add("is-on"); };
  cards.forEach((c, i) => c.addEventListener("mouseenter", () => { cards.forEach((x) => x.classList.remove("is-on")); c.classList.add("is-on"); ci = i + 1; }));
  step(); setInterval(step, 2000);
}

const encCanvas = document.querySelector("canvas[data-scene='enclosure']");
if (encCanvas) init(encCanvas);
