// Realistic 3D scenes for the About section (Problem / Method / Trajectory).
// Each <canvas data-scene="problem|method|trajectory"> gets its own renderer.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const CYCLE = 9; // seconds per loop
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

/* ---------- procedural textures ---------- */
function pcbTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 1024;
  const g = c.getContext("2d");
  g.fillStyle = "#0c3b2a"; g.fillRect(0, 0, 1024, 1024);
  // fine solder-mask noise
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.025})`; g.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2); }
  g.strokeStyle = "#c8913f"; g.lineCap = "round";
  const rnd = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < 70; i++) {               // copper traces with 45° bends
    g.lineWidth = rnd(2, 6); g.globalAlpha = rnd(0.45, 0.9);
    let x = rnd(0, 1024), y = rnd(0, 1024); g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      const d = rnd(40, 220), dir = Math.floor(rnd(0, 4));
      if (dir === 0) x += d; else if (dir === 1) y += d; else if (dir === 2) { x += d * 0.7; y += d * 0.7; } else { x -= d * 0.7; y += d * 0.7; }
      g.lineTo(x, y);
    }
    g.stroke();
    g.globalAlpha = 1; g.fillStyle = "#d9a557"; g.beginPath(); g.arc(x, y, rnd(4, 8), 0, 7); g.fill();
  }
  for (let i = 0; i < 160; i++) { g.fillStyle = "#d9a557"; g.beginPath(); g.arc(rnd(0, 1024), rnd(0, 1024), rnd(2, 4), 0, 7); g.fill(); g.fillStyle = "#0c3b2a"; }
  g.fillStyle = "rgba(255,255,255,.6)"; g.font = "bold 22px monospace";
  ["U1", "C12", "R7", "L3", "J2", "Q4"].forEach((s, i) => g.fillText(s, 80 + i * 150, 960));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function glowTexture(inner = "rgba(255,90,40,1)", outer = "rgba(255,90,40,0)") {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d"), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, inner); r.addColorStop(0.35, inner.replace(/[\d.]+\)$/, "0.45)")); r.addColorStop(1, outer);
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
function labelSprite(text, sub, color = "#ffffff") {
  const c = document.createElement("canvas"); c.width = 512; c.height = 160;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(6,26,58,.82)"; g.beginPath(); g.roundRect(6, 6, 500, 148, 28); g.fill();
  g.strokeStyle = "rgba(76,194,255,.7)"; g.lineWidth = 3; g.stroke();
  g.fillStyle = color; g.font = "800 50px Manrope, sans-serif"; g.textAlign = "center"; g.fillText(text, 256, 72);
  g.fillStyle = "#9fc3e8"; g.font = "600 32px Manrope, sans-serif"; g.fillText(sub, 256, 122);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(2.4, 0.75, 1); s.renderOrder = 10; return s;
}

/* ---------- shared builders ---------- */
function makeChip(scene) {
  const grp = new THREE.Group();
  const pkg = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 1.7), new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.55 }));
  pkg.position.y = 0.08; grp.add(pkg);
  const lidMat = new THREE.MeshStandardMaterial({ color: 0xb9c2cc, metalness: 0.95, roughness: 0.28, emissive: 0x000000 });
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.07, 1.15), lidMat); lid.position.y = 0.195; grp.add(lid);
  const pinMat = new THREE.MeshStandardMaterial({ color: 0xd9dde3, metalness: 1, roughness: 0.25 });
  for (let i = 0; i < 10; i++) for (let s = 0; s < 4; s++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.22), pinMat);
    const o = -0.72 + i * 0.16, ang = s * Math.PI / 2;
    p.position.set(Math.cos(ang) * 0.95 - Math.sin(ang) * o, 0.03, Math.sin(ang) * 0.95 + Math.cos(ang) * o);
    p.rotation.y = -ang; grp.add(p);
  }
  scene.add(grp); return { grp, lidMat };
}
function addComponents(scene) {
  const capMat = new THREE.MeshStandardMaterial({ color: 0x2a4a8a, metalness: 0.3, roughness: 0.4 });
  const topMat = new THREE.MeshStandardMaterial({ color: 0xcfd6de, metalness: 0.9, roughness: 0.3 });
  [[-2.2, -1.2], [-2.2, -0.6], [2.3, 1.2], [1.8, 1.3]].forEach(([x, z]) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 28), capMat); c.position.set(x, 0.25, z); scene.add(c);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 28), topMat); t.position.set(x, 0.51, z); scene.add(t);
  });
  const resMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.6 });
  for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.14), resMat); r.position.set(-1.4 + i * 0.25, 0.04, 1.55); scene.add(r); }
  const ic2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.6), new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.5 }));
  ic2.position.set(1.9, 0.06, -1.1); scene.add(ic2);
}
function baseRenderer(canvas, bg) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(bg);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.42, 0.5, 0.9); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  return { renderer, scene, camera, composer, bloom };
}

/* ---------- 01 PROBLEM: a processor overheating, EMI radiating ---------- */
function problem(ctx, hud) {
  const { scene, camera } = ctx;
  scene.add(new THREE.HemisphereLight(0xbfd8ff, 0x0b1a33, 0.5));
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(4, 7, 3); scene.add(key);
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.14, 4.2), new THREE.MeshStandardMaterial({ map: pcbTexture(), roughness: 0.6, metalness: 0.1 }));
  pcb.position.y = -0.07; scene.add(pcb);
  addComponents(scene);
  const { lidMat } = makeChip(scene);
  const hotLight = new THREE.PointLight(0xff5a28, 0, 6, 2); hotLight.position.set(0, 0.8, 0); scene.add(hotLight);
  // thermal-camera style heat bloom spreading over the board
  const heatPlane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTexture("rgba(255,70,30,1)"), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  heatPlane.rotation.x = -Math.PI / 2; heatPlane.position.y = 0.012; scene.add(heatPlane);
  // rising heat shimmer
  const N = 260, pos = new Float32Array(N * 3), seed = [];
  for (let i = 0; i < N; i++) seed.push({ x: (Math.random() - 0.5) * 1.1, z: (Math.random() - 0.5) * 1.1, s: 0.4 + Math.random() * 0.8, o: Math.random() });
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pmat = new THREE.PointsMaterial({ size: 0.09, map: glowTexture("rgba(255,140,60,1)"), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
  scene.add(new THREE.Points(pg, pmat));
  // EMI rings from an RF module
  const rf = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.7), new THREE.MeshStandardMaterial({ color: 0xc0c7cf, metalness: 0.9, roughness: 0.35 }));
  rf.position.set(-2.1, 0.11, 1.0); scene.add(rf);
  const rings = [];
  for (let i = 0; i < 4; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 96), new THREE.MeshBasicMaterial({ color: 0xb36bff, transparent: true, blending: THREE.AdditiveBlending }));
    r.rotation.x = Math.PI / 2; r.position.set(-2.1, 0.3, 1.0); scene.add(r); rings.push(r);
  }
  camera.position.set(4.6, 4.2, 5.2);
  ctx.anchors = { cpu: new THREE.Vector3(0, 0.25, 0), power: new THREE.Vector3(-2.2, 0.5, -0.9), dense: new THREE.Vector3(-0.8, 0.06, 1.55), board: new THREE.Vector3(1.2, 0, 1.6),
    rf: new THREE.Vector3(-2.1, 0.25, 1.0), io: new THREE.Vector3(1.9, 0.12, -1.1), xtalk: new THREE.Vector3(-0.85, 0.2, 0.6), hot: new THREE.Vector3(0, 1.4, 0) };
  return (t, dt) => {
    const k = t % CYCLE, heat = smooth(k / 5.5) * (1 - smooth((k - 7.6) / 1.2));
    lidMat.emissive.setRGB(1.0 * heat, 0.28 * heat, 0.08 * heat); lidMat.emissiveIntensity = 1.6;
    hotLight.intensity = 9 * heat;
    const s = 0.6 + 4.2 * heat; heatPlane.scale.set(s, s, 1); heatPlane.material.opacity = 0.25 + 0.75 * heat;
    pmat.opacity = 0.15 + 0.85 * heat;
    for (let i = 0; i < N; i++) {
      const p = seed[i]; p.o += dt * p.s * (0.4 + heat * 1.4); if (p.o > 1) p.o -= 1;
      pos[i * 3] = p.x + Math.sin((t + i) * 3) * 0.05 * p.o; pos[i * 3 + 1] = 0.25 + p.o * (0.6 + heat * 1.8); pos[i * 3 + 2] = p.z;
    }
    pg.attributes.position.needsUpdate = true;
    rings.forEach((r, i) => { const f = ((t * 0.55 + i / rings.length) % 1); r.scale.setScalar(0.3 + f * 4.2); r.material.opacity = (1 - f) * 0.9; });
    hud.innerHTML = `<b style="color:${heat > 0.75 ? "#ff6b6b" : "#ffd34d"}">${Math.round(35 + 88 * heat)} °C</b>` + (heat > 0.75 && Math.floor(t * 3) % 2 ? " <span>⚠ thermal throttling</span>" : "") + `<i>EMI radiating ◉</i>`;
    return 1;
  };
}

/* ---------- 02 METHOD: aligned-filler composite carries heat out, absorbs waves ---------- */
function method(ctx, hud) {
  const { scene, camera } = ctx;
  scene.add(new THREE.HemisphereLight(0xdbe8ff, 0x2a3550, 0.65));
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(5, 8, 4); scene.add(key);
  // heat sink
  const al = new THREE.MeshStandardMaterial({ color: 0xc5ccd6, metalness: 0.95, roughness: 0.32 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.25, 3.0), al); base.position.y = -1.55; scene.add(base);
  for (let i = 0; i < 12; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 3.0), al); f.position.set(-2.1 + i * 0.38, -2.1, 0); scene.add(f); }
  // composite film (translucent polymer) with vertically aligned 2D fillers
  const film = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.2, 3.0), new THREE.MeshPhysicalMaterial({ color: 0x9fd4ff, roughness: 0.2, transparent: true, opacity: 0.18, metalness: 0, depthWrite: false }));
  film.position.y = -0.82; scene.add(film);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(film.geometry), new THREE.LineBasicMaterial({ color: 0x4cc2ff, transparent: true, opacity: 0.8 }));
  edges.position.copy(film.position); scene.add(edges);
  // vertically aligned 2D fillers: thin plates standing in columns, forming through-plane heat paths
  const flakeGeo = new THREE.BoxGeometry(0.018, 0.5, 0.34);
  const bn = new THREE.InstancedMesh(flakeGeo, new THREE.MeshStandardMaterial({ color: 0xd9e1ea, roughness: 0.55, metalness: 0.05 }), 400);
  const mx = new THREE.InstancedMesh(flakeGeo, new THREE.MeshStandardMaterial({ color: 0x30343d, roughness: 0.35, metalness: 0.75 }), 200);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  let ib = 0, im = 0;
  for (let ix = 0; ix < 17; ix++) for (let iz = 0; iz < 8; iz++) for (let iy = 0; iy < 2; iy++) {
    v.set(-2.08 + ix * 0.26 + (Math.random() - 0.5) * 0.03, -1.1 + iy * 0.55 + (Math.random() - 0.5) * 0.04, -1.25 + iz * 0.36 + (Math.random() - 0.5) * 0.04);
    e.set((Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.1); q.setFromEuler(e);
    const s = 0.85 + Math.random() * 0.25; sc.set(1, s, s); m4.compose(v, q, sc);
    if (ix % 3 === 1 && im < 200) mx.setMatrixAt(im++, m4); else if (ib < 400) bn.setMatrixAt(ib++, m4);
  }
  bn.count = ib; mx.count = im; scene.add(bn, mx);
  // chip on top, staying cool
  const chip = makeChip(scene); chip.grp.position.y = -0.22;
  const coolLight = new THREE.PointLight(0x4cc2ff, 2, 4, 2); coolLight.position.set(0, 0.7, 0); scene.add(coolLight);
  // heat carriers flowing down the aligned pathways, cooling as they go
  const N = 320, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), seed = [];
  for (let i = 0; i < N; i++) seed.push({ x: -2.1 + Math.floor(Math.random() * 17) * 0.26, z: -1.3 + Math.random() * 2.6, o: Math.random(), s: 0.5 + Math.random() * 0.5 });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const heatPts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.2, vertexColors: true, map: glowTexture("rgba(255,255,255,1)"), transparent: true, depthWrite: false, depthTest: false })); heatPts.renderOrder = 5; scene.add(heatPts);
  const hot = new THREE.Color(0xff5a28), cold = new THREE.Color(0x4cc2ff), c = new THREE.Color();
  // incoming EM wave that decays inside the film
  const WN = 180, wpos = new Float32Array(WN * 3); const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.BufferAttribute(wpos, 3));
  const wave = new THREE.Line(wg, new THREE.LineBasicMaterial({ color: 0xc07bff })); scene.add(wave);
  const RN = 60, rpos = new Float32Array(RN * 3); const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.BufferAttribute(rpos, 3));
  const refl = new THREE.Line(rg, new THREE.LineBasicMaterial({ color: 0xc07bff, transparent: true, opacity: 0.35 })); scene.add(refl);
  camera.position.set(5.2, 2.6, 6.0);
  ctx.anchors = { aligned: new THREE.Vector3(-1.3, -0.6, 1.4), network: new THREE.Vector3(-0.5, -1.1, 1.4), insul: new THREE.Vector3(0.6, -0.5, 1.4), sink: new THREE.Vector3(-0.6, -2.2, 1.5),
    mxene: new THREE.Vector3(1.2, -0.9, 1.4), absorb: new THREE.Vector3(-2.2, -0.82, 1.0), gradient: new THREE.Vector3(2.3, -0.7, 0.6), chip: new THREE.Vector3(0.5, -0.02, 0.4) };
  return (t, dt) => {
    for (let i = 0; i < N; i++) {
      const p = seed[i]; p.o += dt * p.s * 0.55; if (p.o > 1) { p.o -= 1; p.x = -0.55 + Math.random() * 1.1; p.tx = -2.1 + Math.floor(Math.random() * 17) * 0.26; }
      const tx = p.tx ?? p.x, o = p.o;
      const x = (o < 0.15 ? lerp(p.x, tx, o / 0.15) : tx) + 0.13;   // run in the gap beside each filler column              // spread from chip into nearest pathway
      pos[i * 3] = x; pos[i * 3 + 1] = lerp(-0.15, -2.4, o); pos[i * 3 + 2] = p.z * (o < 0.15 ? o / 0.15 * 0.6 + 0.4 : 1);
      c.copy(hot).lerp(cold, smooth(o * 1.2)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
    // wave travels in +x toward the film's left face (x=-2.3), amplitude decays exponentially inside
    for (let i = 0; i < WN; i++) {
      const x = -5.2 + i * (4.6 / WN) * 1.5; const inside = x > -2.3;
      const amp = inside ? 0.32 * Math.exp(-(x + 2.3) * 2.2) : 0.32;
      wpos[i * 3] = x; wpos[i * 3 + 1] = -0.82 + Math.sin(x * 7 - t * 9) * amp; wpos[i * 3 + 2] = 1.0;
    }
    wg.attributes.position.needsUpdate = true;
    for (let i = 0; i < RN; i++) { const d = i / RN * 1.6; rpos[i * 3] = -2.3 - d; rpos[i * 3 + 1] = -0.82 + d * 0.9 + Math.sin(d * 7 + t * 9) * 0.07; rpos[i * 3 + 2] = 1.0; }
    rg.attributes.position.needsUpdate = true;
    hud.innerHTML = `<b style="color:#7fd3ff">${Math.round(46 + Math.sin(t) * 2)} °C</b> <span style="color:#7dffb0">✓ stable</span><i>EM wave absorbed ◉</i>`;
    return 1;
  };
}

/* ---------- 03 TRAJECTORY: Ph.D. → Postdoc → next ---------- */
function trajectory(ctx, hud) {
  const { scene, camera } = ctx;
  scene.add(new THREE.HemisphereLight(0xdbe8ff, 0x0b1a33, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 1.3); key.position.set(4, 8, 5); scene.add(key);
  const steps = [
    { p: new THREE.Vector3(-2.6, -0.9, 0.6), label: ["Ph.D. 2025", "KNUT · Academic Excellence"], col: 0x4cc2ff },
    { p: new THREE.Vector3(0, 0.1, -0.4), label: ["Postdoc", "Hanyang University ERICA"], col: 0x2f7bff },
    { p: new THREE.Vector3(2.6, 1.1, 0.4), label: ["Next", "Biodegradable & multifunctional"], col: 0x6a5cff },
  ];
  steps.forEach((s, i) => {
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.22, 6), new THREE.MeshStandardMaterial({ color: 0x1c3560, metalness: 0.6, roughness: 0.3 }));
    plat.position.copy(s.p); scene.add(plat);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.025, 8, 6), new THREE.MeshBasicMaterial({ color: s.col })); rim.rotation.x = Math.PI / 2; rim.rotation.z = Math.PI / 6; rim.position.copy(s.p).add(new THREE.Vector3(0, 0.11, 0)); scene.add(rim);
    s.obj = new THREE.Group(); s.obj.position.copy(s.p).add(new THREE.Vector3(0, 0.55, 0)); scene.add(s.obj);
    const lab = labelSprite(s.label[0], s.label[1]); lab.position.copy(s.p).add(new THREE.Vector3(0, 1.55, 0)); scene.add(lab); s.lab = lab;
  });
  // graduation cap
  const navy = new THREE.MeshStandardMaterial({ color: 0x14213d, roughness: 0.5 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.9), navy); board.rotation.y = Math.PI / 4; steps[0].obj.add(board);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.26, 24), navy); crown.position.y = -0.15; steps[0].obj.add(crown);
  const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.35), new THREE.MeshStandardMaterial({ color: 0xffd34d, metalness: 0.6 })); tassel.position.set(0.4, -0.15, 0); steps[0].obj.add(tassel);
  // flask
  const pts = [[0, 0], [0.32, 0], [0.34, 0.05], [0.12, 0.42], [0.1, 0.62], [0.13, 0.64]].map(([x, y]) => new THREE.Vector2(x, y));
  const flask = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), new THREE.MeshPhysicalMaterial({ color: 0xdff1ff, transmission: 0.9, roughness: 0.05, thickness: 0.2, transparent: true, opacity: 0.6 }));
  flask.position.y = -0.3; steps[1].obj.add(flask);
  const liquid = new THREE.Mesh(new THREE.LatheGeometry(pts.slice(0, 3).concat([new THREE.Vector2(0.22, 0.2), new THREE.Vector2(0, 0.2)]), 40), new THREE.MeshStandardMaterial({ color: 0x4cc2ff, emissive: 0x1d5fd6, emissiveIntensity: 0.8 }));
  liquid.position.y = -0.3; steps[1].obj.add(liquid);
  // leaf on a flexible film
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.45, 0.25, 0, 0.8); sh.quadraticCurveTo(-0.45, 0.25, 0, 0);
  const leaf = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 }), new THREE.MeshStandardMaterial({ color: 0x3ccf7a, roughness: 0.4, emissive: 0x0f5a2c, emissiveIntensity: 0.5 }));
  leaf.position.y = -0.35; steps[2].obj.add(leaf);
  // glowing path + traveller
  const curve = new THREE.CatmullRomCurve3([steps[0].p.clone().add(new THREE.Vector3(0, 0.15, 0)), new THREE.Vector3(-1.3, -0.1, 0.9), steps[1].p.clone().add(new THREE.Vector3(0, 0.15, 0)), new THREE.Vector3(1.3, 0.9, -0.6), steps[2].p.clone().add(new THREE.Vector3(0, 0.15, 0))]);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 200, 0.03, 8), new THREE.MeshBasicMaterial({ color: 0x4cc2ff, transparent: true, opacity: 0.55 })));
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 24), new THREE.MeshBasicMaterial({ color: 0xffffff })); scene.add(orb);
  const orbLight = new THREE.PointLight(0x7fd3ff, 3, 3); scene.add(orbLight);
  // star dust
  const D = 400, dp = new Float32Array(D * 3); for (let i = 0; i < D * 3; i++) dp[i] = (Math.random() - 0.5) * 14;
  const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  scene.add(new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.04, color: 0x7fb8ff, transparent: true, opacity: 0.6 })));
  camera.position.set(0, 1.4, 9.6);
  ctx.anchors = { phd: steps[0].p.clone().add(new THREE.Vector3(0, 0.3, 0)), award: steps[0].p.clone().add(new THREE.Vector3(0.6, 0.05, 0.6)), pubs: steps[0].p.clone().add(new THREE.Vector3(-0.5, 0, 0.6)),
    postdoc: steps[1].p.clone().add(new THREE.Vector3(0, 0.3, 0)), bio: steps[2].p.clone().add(new THREE.Vector3(0, 0.4, 0)), multi: steps[2].p.clone().add(new THREE.Vector3(0.6, 0.05, 0.6)) };
  return (t) => {
    const k = (t % CYCLE) / CYCLE, f = smooth(k / 0.85);
    const p = curve.getPointAt(f); orb.position.copy(p); orbLight.position.copy(p);
    steps.forEach((s, i) => { const on = f >= i / 2 - 0.02; s.obj.rotation.y = t * 0.8 + i; const sc = on ? 1 : 0.6; s.obj.scale.lerp(new THREE.Vector3(sc, sc, sc), 0.1); s.lab.material.opacity = on ? 1 : 0.3; });
    hud.innerHTML = "";
    return 1;
  };
}

/* ---------- runner ---------- */
const SCENES = { problem: [problem, 0x061a3a], method: [method, 0x0b2246], trajectory: [trajectory, 0x061a3a] };
document.querySelectorAll("canvas[data-scene]").forEach((canvas) => {
  const [build, bg] = SCENES[canvas.dataset.scene];
  const ctx = baseRenderer(canvas, bg);
  const hud = canvas.parentElement.querySelector(".hud") || document.createElement("div");
  const tick = build(ctx, hud);
  // infographic leader lines: card → projected 3D anchor
  const ig = canvas.closest(".ig"), lines = ig && ig.querySelector(".ig__lines"), cards = ig ? [...ig.querySelectorAll("[data-anchor]")] : [];
  const pv = new THREE.Vector3();
  function drawLines() {
    const R = ig.getBoundingClientRect(), C = canvas.getBoundingClientRect();
    if (window.innerWidth < 900) { lines.innerHTML = ""; return; }
    let out = "";
    cards.forEach((card) => {
      const a = ctx.anchors[card.dataset.anchor]; if (!a) return;
      pv.copy(a).project(ctx.camera);
      const ax = C.left - R.left + (pv.x + 1) / 2 * C.width, ay = C.top - R.top + (1 - pv.y) / 2 * C.height;
      const r = card.getBoundingClientRect(), left = card.closest(".ig__col--l") !== null;
      const cx = left ? r.right - R.left : r.left - R.left, cy = r.top - R.top + r.height / 2;
      const mx = left ? cx + 28 : cx - 28, on = card.classList.contains("is-on");
      out += on ? `<path d="M${cx} ${cy}H${mx}L${ax} ${ay}" class="on"/><circle cx="${ax}" cy="${ay}" r="9" class="ring"/><circle cx="${ax}" cy="${ay}" r="5" class="on"/><circle cx="${cx}" cy="${cy}" r="3.5" class="on"/>` : `<circle cx="${ax}" cy="${ay}" r="3" class="dim"/>`;
    });
    lines.innerHTML = out;
  }
  const base = ctx.camera.position.clone(); const look = new THREE.Vector3(0, canvas.dataset.scene === "method" ? -0.9 : canvas.dataset.scene === "trajectory" ? 0.5 : 0, 0);
  let mx = 0, my = 0, visible = true, last = performance.now(), t = 0;
  canvas.addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - 0.5; my = (e.clientY - r.top) / r.height - 0.5; });
  canvas.addEventListener("pointerleave", () => { mx = my = 0; });
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; }).observe(canvas);
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.floor(w * ctx.renderer.getPixelRatio())) { ctx.renderer.setSize(w, h, false); ctx.composer.setSize(w, h); ctx.camera.aspect = w / h; ctx.camera.updateProjectionMatrix(); }
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!visible) return;
    t += dt; resize();
    const sway = Math.sin(t * 0.25) * 0.35;
    const r = base.length(), a0 = Math.atan2(base.x, base.z) + sway + mx * 0.6;
    ctx.camera.position.set(Math.sin(a0) * Math.hypot(base.x, base.z), base.y - my * 1.2, Math.cos(a0) * Math.hypot(base.x, base.z));
    ctx.camera.lookAt(look);
    tick(t, dt);
    ctx.composer.render();
    if (ig && ctx.anchors) drawLines();
  }
  requestAnimationFrame(frame);
});
