// Realistic 3D desktop PC tower that overheats (About · 01 Problem).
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

function init(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(1, 1, 1);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.02).texture; scene.environmentIntensity = 0.6;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.5, 80);

  /* ---------- lights ---------- */
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa3b0, 0.35));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-4, 8, 9); key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096); key.shadow.radius = 9; key.shadow.blurSamples = 12; key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 }); scene.add(key);
  const back = new THREE.DirectionalLight(0xffffff, 0.35); back.position.set(2, 9, -7); back.castShadow = true;
  back.shadow.mapSize.set(2048, 2048); back.shadow.radius = 14; back.shadow.blurSamples = 16; back.shadow.bias = -0.0005;
  Object.assign(back.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 }); scene.add(back);
  const rim = new THREE.DirectionalLight(0xdfe9ff, 1.1); rim.position.set(8, 3, -2); scene.add(rim);
  const inner = new THREE.PointLight(0xffffff, 9, 7, 2); inner.position.set(-0.4, 0.9, 1.5); scene.add(inner);
  const strip = new THREE.PointLight(0xcfe8ff, 5, 5, 2); strip.position.set(-0.2, 2.2, 0.2); scene.add(strip);

  /* ---------- materials ---------- */
  const caseM = new THREE.MeshPhysicalMaterial({ color: 0x22252b, metalness: 0.6, roughness: 0.42, clearcoat: 0.3 });
  const trayM = new THREE.MeshStandardMaterial({ color: 0x15171b, metalness: 0.5, roughness: 0.55 });
  const blackPl = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.55 });
  const gunM = new THREE.MeshPhysicalMaterial({ color: 0x3a3e46, metalness: 0.8, roughness: 0.32, clearcoat: 0.4 });
  const alu = new THREE.MeshStandardMaterial({ color: 0xc9ced5, metalness: 1, roughness: 0.28 });
  const copper = new THREE.MeshStandardMaterial({ color: 0xc47a3e, metalness: 1, roughness: 0.25, emissive: 0x000000 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd4a84a, metalness: 1, roughness: 0.3 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xdfe8f2, metalness: 0, roughness: 0.02, transparent: true, opacity: 0.045, envMapIntensity: 0.9, clearcoat: 0.6, depthWrite: false });
  const X = 4.6, Y = 4.9, Z = 2.2, T = 0.07;
  const add = (m, x, y, z, parent = scene) => { m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  const rbox = (w, h, d, mat, r = 0.02, seg = 2) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, r), mat);
  const fx = []; const noSh = (m) => { m.castShadow = false; m.receiveShadow = false; fx.push(m); return m; };

  /* ---------- case shell: tray side, top, bottom, rear; mesh front; glass side ---------- */
  add(rbox(X, Y, T, caseM, 0.03), 0, 0, -Z / 2);
  add(new THREE.Mesh(new THREE.BoxGeometry(X - 0.2, Y - 0.2, 0.01), trayM), 0, 0, -Z / 2 + 0.045);
  const topTex = tex(1024, 512, (g, w, h) => { g.fillStyle = "#24272d"; g.fillRect(0, 0, w, h); g.fillStyle = "#0b0c0e"; for (let y = 60; y < h - 60; y += 16) for (let x = 120 + ((y / 16) % 2) * 8; x < w - 260; x += 16) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } });
  add(new THREE.Mesh(new THREE.BoxGeometry(X, T, Z), [caseM, caseM, new THREE.MeshPhysicalMaterial({ map: topTex, metalness: .6, roughness: .45 }), caseM, caseM, caseM]), 0, Y / 2, 0);
  add(rbox(X, T, Z, caseM, 0.02), 0, -Y / 2, 0);
  add(rbox(T, Y, Z, caseM, 0.02), -X / 2, 0, 0);
  // front panel: perforated mesh (real holes) with a solid frame
  const meshTex = tex(512, 1024, (g, w, h) => { g.fillStyle = "#2a2d33"; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "destination-out"; for (let y = 10, r = 0; y < h; y += 13, r++) for (let x = 10 + (r % 2) * 6.5; x < w; x += 13) { g.beginPath(); g.arc(x, y, 4.6, 0, 7); g.fill(); } });
  const front = add(new THREE.Mesh(new THREE.PlaneGeometry(Z - 0.2, Y - 0.25), new THREE.MeshStandardMaterial({ map: meshTex, metalness: .6, roughness: .45, alphaTest: .5, side: THREE.DoubleSide })), X / 2 + 0.02, 0, 0); front.rotation.y = Math.PI / 2;
  [[0.12, Y, Z / 2 - 0.05], [0.12, Y, -Z / 2 + 0.05]].forEach(([w, h, z]) => add(rbox(w, h, 0.1, caseM, 0.03), X / 2, 0, z));
  [[Y / 2 - 0.05], [-Y / 2 + 0.05]].forEach(([y]) => add(rbox(0.12, 0.12, Z, caseM, 0.03), X / 2, y, 0));
  // glass side panel with dark border print and fixing screws
  const gl = noSh(add(new THREE.Mesh(new THREE.BoxGeometry(X - 0.04, Y - 0.04, 0.03), glass), 0, 0, Z / 2)); gl.castShadow = false;
  const border = new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: .3, transparent: true, opacity: .92 });
  [[X - 0.04, 0.16, 0, Y / 2 - 0.1], [X - 0.04, 0.16, 0, -Y / 2 + 0.1], [0.16, Y - 0.04, -X / 2 + 0.1, 0], [0.16, Y - 0.04, X / 2 - 0.1, 0]].forEach(([w, h, x, y]) => add(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.032), border), x, y, Z / 2 + 0.001));
  const streak = noSh(add(new THREE.Mesh(new THREE.PlaneGeometry(0.5, Y * 1.1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.035, depthWrite: false })), 1.0, 0, Z / 2 + 0.03)); streak.rotation.z = 0.5;
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => { const s = add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 24), alu), sx * (X / 2 - 0.1), sy * (Y / 2 - 0.1), Z / 2 + 0.03); s.rotation.x = Math.PI / 2; });
  // feet
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.1, 24), blackPl), sx * (X / 2 - 0.4), -Y / 2 - 0.08, sz * (Z / 2 - 0.3)));
  // top front I/O: power button with LED ring, USB-A, USB-C, audio
  const pb = add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 40), gunM), X / 2 - 0.35, Y / 2 + 0.05, 0.55);
  const ring = add(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 8, 48), new THREE.MeshStandardMaterial({ color: 0x4cc2ff, emissive: 0x4cc2ff, emissiveIntensity: 2.5 })), X / 2 - 0.35, Y / 2 + 0.07, 0.55); ring.rotation.x = Math.PI / 2;
  [[0.2], [-0.05], [-0.28]].forEach(([z], i) => add(rbox(0.1, 0.02, i === 2 ? 0.1 : 0.16, new THREE.MeshStandardMaterial({ color: 0x050506 }), 0.01), X / 2 - 0.35, Y / 2 + 0.04, z));
  const jack = add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 20), new THREE.MeshStandardMaterial({ color: 0x050506 })), X / 2 - 0.35, Y / 2 + 0.04, -0.48);

  /* ---------- motherboard ---------- */
  const mbTex = tex(1600, 2000, (g, w, h) => { g.fillStyle = "#17191d"; g.fillRect(0, 0, w, h);
    g.lineCap = "round"; for (let i = 0; i < 320; i++) { g.strokeStyle = "rgba(120,140,160,.22)"; g.lineWidth = rnd(1.5, 4); let x = rnd(0, w), y = rnd(0, h); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { const d = rnd(40, 220), q = Math.floor(rnd(0, 3)); if (q === 0) x += d; else if (q === 1) y += d; else { x += d * .7; y += d * .7; } g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 500; i++) { g.fillStyle = "#8a8f98"; g.fillRect(rnd(0, w), rnd(0, h), rnd(6, 16), rnd(3, 8)); }
    g.fillStyle = "rgba(220,225,232,.75)"; g.font = "bold 34px sans-serif"; g.fillText("PCIE_1", 120, 1210); g.fillText("PCIE_2", 120, 1490); g.fillText("DDR5", 1180, 160); g.fillText("CPU_FAN", 120, 120); g.font = "bold 48px sans-serif"; g.fillText("Z890", 1150, 1650);
    g.strokeStyle = "rgba(220,225,232,.6)"; g.lineWidth = 3; g.strokeRect(470, 300, 520, 520); });
  const MB = new THREE.Group(); MB.position.set(-0.9, 0.75, -Z / 2 + 0.11); scene.add(MB);
  add(new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.1, 0.04), [blackPl, blackPl, blackPl, blackPl, new THREE.MeshPhysicalMaterial({ map: mbTex, roughness: .5, clearcoat: .5 }), blackPl]), 0, 0, 0, MB);
  const onMB = (m, x, y, z) => add(m, x, y, 0.02 + z, MB);
  // VRM heatsinks (finned), rear I/O shroud, chipset & M.2 heatsinks
  const finBlock = (w, h, d, x, y) => { onMB(rbox(w, h, d * 0.4, gunM, 0.02), x, y, d * 0.2); for (let i = 0; i < Math.floor(w / 0.06); i++) onMB(new THREE.Mesh(new THREE.BoxGeometry(0.025, h, d * 0.6), gunM), x - w / 2 + 0.03 + i * 0.06, y, d * 0.4 + d * 0.3); };
  finBlock(1.2, 0.28, 0.3, -0.1, 1.33); finBlock(0.3, 1.0, 0.3, -1.0, 0.55);
  onMB(rbox(0.38, 1.2, 0.45, new THREE.MeshPhysicalMaterial({ color: 0x2b2f36, metalness: .7, roughness: .3, clearcoat: .6 }), 0.03), -1.05, 0.6, 0.22);
  const chip = onMB(rbox(0.5, 0.5, 0.08, new THREE.MeshPhysicalMaterial({ color: 0x3a3e46, metalness: .9, roughness: .25, clearcoat: .6 }), 0.03), 0.6, -1.2, 0.04);
  onMB(rbox(1.0, 0.2, 0.06, gunM, 0.02), -0.2, -0.55, 0.03);
  // DIMM slots + RAM with RGB light bars
  const ramM = new THREE.MeshPhysicalMaterial({ color: 0x2a2d33, metalness: .85, roughness: .3, clearcoat: .7 });
  const rgbM = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, emissive: 0x4cc2ff, emissiveIntensity: 2.2 });
  for (let i = 0; i < 4; i++) { const x = 0.62 + i * 0.11; onMB(new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.45, 0.06), blackPl), x, 0.45, 0.03);
    onMB(rbox(0.04, 1.3, 0.36, ramM, 0.01), x, 0.45, 0.24); onMB(new THREE.Mesh(new THREE.BoxGeometry(0.042, 1.3, 0.05), rgbM), x, 0.45, 0.44); }
  // PCIe slots
  [-0.25, -0.75].forEach((y) => { onMB(new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.07), blackPl), -0.2, y, 0.035); onMB(new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.02, 0.071), alu), -0.2, y + 0.035, 0.036); });
  // 24-pin and EPS connectors
  onMB(rbox(0.12, 0.55, 0.12, new THREE.MeshStandardMaterial({ color: 0xece9e0, roughness: .6 }), 0.01), 1.16, 0.4, 0.06);
  onMB(rbox(0.3, 0.12, 0.12, blackPl, 0.01), -0.9, 1.45, 0.06);
  // CPU socket + CPU (visible ring of the lid under the cooler base)
  onMB(rbox(0.62, 0.62, 0.05, new THREE.MeshStandardMaterial({ color: 0x9aa1aa, metalness: .9, roughness: .35 }), 0.01), -0.05, 0.55, 0.025);
  const lidM = new THREE.MeshStandardMaterial({ color: 0xd9dde3, metalness: .95, roughness: .25, emissive: 0x000000 });
  onMB(rbox(0.46, 0.46, 0.05, lidM, 0.015), -0.05, 0.55, 0.07);

  /* ---------- tower CPU cooler: copper base + heat pipes, aluminium fin stack, 120 mm fan ---------- */
  const CX = -0.95, CY = 1.3, CZb = -Z / 2 + 0.24;
  const base = add(rbox(0.5, 0.5, 0.12, copper, 0.02), CX, CY, CZb);
  const pipes = [];
  for (let i = 0; i < 4; i++) {
    const y = CY - 0.18 + i * 0.12;
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(CX - 0.35, y, CZb + 0.05), new THREE.Vector3(CX, y, CZb + 0.02), new THREE.Vector3(CX + 0.35, y, CZb + 0.05), new THREE.Vector3(CX + 0.32, y, CZb + 1.3)]);
    const c2 = new THREE.CatmullRomCurve3([new THREE.Vector3(CX - 0.35, y, CZb + 0.05), new THREE.Vector3(CX - 0.32, y, CZb + 1.3)]);
    pipes.push(add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.035, 12), copper), 0, 0, 0), add(new THREE.Mesh(new THREE.TubeGeometry(c2, 10, 0.035, 12), copper), 0, 0, 0));
  }
  const finM = new THREE.MeshStandardMaterial({ color: 0xd3d8de, metalness: 1, roughness: 0.3 });
  const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 1.25, 1.05), finM, 44); fins.castShadow = fins.receiveShadow = true;
  const m4 = new THREE.Matrix4(); for (let i = 0; i < 44; i++) { m4.makeTranslation(CX - 0.48 + i * 0.022, CY, CZb + 0.82); fins.setMatrixAt(i, m4); } scene.add(fins);
  add(rbox(1.02, 0.04, 1.08, new THREE.MeshPhysicalMaterial({ color: 0x1b1d22, metalness: .8, roughness: .3, clearcoat: .8 }), 0.015), CX, CY + 0.64, CZb + 0.82);
  // cooler fan on the front face of the stack
  const fan = (size, glow) => {
    const g = new THREE.Group(); const s = size / 2;
    const fs = new THREE.Shape(); fs.moveTo(-s, -s); fs.lineTo(s, -s); fs.lineTo(s, s); fs.lineTo(-s, s);
    const hole = new THREE.Path(); hole.absarc(0, 0, s * 0.93, 0, Math.PI * 2, true); fs.holes.push(hole);
    add(new THREE.Mesh(new THREE.ExtrudeGeometry(fs, { depth: 0.25, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), blackPl), 0, 0, -0.125, g);
    const rotor = new THREE.Group(); g.add(rotor);
    const hub = add(new THREE.Mesh(new THREE.CylinderGeometry(s * 0.32, s * 0.32, 0.18, 32), blackPl), 0, 0, 0, rotor); hub.rotation.x = Math.PI / 2;
    const bs = new THREE.Shape(); bs.moveTo(s * .3, -s * .1); bs.bezierCurveTo(s * .55, -s * .32, s * .85, -s * .2, s * .9, s * .05); bs.bezierCurveTo(s * .75, s * .25, s * .5, s * .25, s * .3, s * .14);
    const bM = new THREE.MeshPhysicalMaterial({ color: glow ? 0xf2f6ff : 0x1c1e22, roughness: 0.4, transmission: glow ? 0.4 : 0, transparent: !!glow, opacity: glow ? 0.85 : 1 });
    for (let i = 0; i < 9; i++) { const b = add(new THREE.Mesh(new THREE.ExtrudeGeometry(bs, { depth: 0.01, bevelEnabled: false }), bM), 0, 0, 0, rotor); b.rotation.z = (i / 9) * Math.PI * 2; b.rotation.y = 0.3; }
    if (glow) { const rr = add(new THREE.Mesh(new THREE.TorusGeometry(s * 0.95, 0.02, 10, 64), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, emissive: glow, emissiveIntensity: 2.4 })), 0, 0, 0.12, g); noSh(rr); }
    return { g, rotor };
  };
  const cfan = fan(1.2, 0); cfan.g.position.set(CX + 0.12 + 0.48, CY, CZb + 0.82); cfan.g.rotation.y = Math.PI / 2; scene.add(cfan.g);
  const fans = [cfan.rotor];
  // front intake fans (RGB) behind the mesh, rear exhaust fan
  [1.35, 0.05, -1.25].forEach((y) => { const f = fan(1.15, 0x4cc2ff); f.g.position.set(X / 2 - 0.2, y, 0); f.g.rotation.y = Math.PI / 2; scene.add(f.g); fans.push(f.rotor); });
  const rf = fan(1.05, 0x4cc2ff); rf.g.position.set(-X / 2 + 0.18, 1.6, -0.1); rf.g.rotation.y = Math.PI / 2; scene.add(rf.g); fans.push(rf.rotor);

  /* ---------- graphics card ---------- */
  const GY = 0.2, GZ0 = -Z / 2 + 0.15;
  const gpu = new THREE.Group(); gpu.position.set(-0.6, GY, GZ0 + 0.66); scene.add(gpu);
  const shroudTex = tex(2048, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#3c4049"); gr.addColorStop(1, "#1d2025"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,255,255,.08)"; g.lineWidth = 6; for (let x = -h; x < w; x += 60) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h * .6, 0); g.stroke(); }
    g.fillStyle = "#0e0f12"; g.fillRect(0, h - 70, w, 70); g.fillStyle = "rgba(235,240,248,.9)"; g.font = "800 120px Manrope, sans-serif"; g.fillText("GPU", w * 0.62, h * 0.58); g.font = "600 54px Manrope, sans-serif"; g.fillText("24 GB  ·  450 W", w * 0.62, h * 0.82); });
  add(rbox(3.2, 0.62, 1.3, [gunM, gunM, gunM, new THREE.MeshPhysicalMaterial({ color: 0x15171b, metalness: .6, roughness: .5 }), new THREE.MeshPhysicalMaterial({ map: shroudTex, metalness: .7, roughness: .35, clearcoat: .5 }), gunM].length ? gunM : gunM, 0.05, 3), 0, 0, 0, gpu);
  add(new THREE.Mesh(new THREE.PlaneGeometry(3.15, 0.6), new THREE.MeshPhysicalMaterial({ map: shroudTex, metalness: .7, roughness: .35, clearcoat: .5 })), 0, 0, 0.652, gpu);
  add(rbox(3.2, 0.04, 1.3, new THREE.MeshPhysicalMaterial({ color: 0x8e959f, metalness: 1, roughness: .3 }), 0.02), 0, 0.33, 0, gpu);
  const gpuRgb = noSh(add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.03, 0.02), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, emissive: 0x4cc2ff, emissiveIntensity: 2.4 })), 0.3, 0.22, 0.66, gpu));
  add(rbox(0.06, 0.9, 1.3, alu, 0.01), -1.6, 0.05, 0, gpu);                                              // bracket
  for (let i = 0; i < 2; i++) add(rbox(0.16, 0.12, 0.3, blackPl, 0.01), 1.1 + i * 0.2, 0.34, 0.3, gpu);    // power connectors
  const gcable = new THREE.CatmullRomCurve3([new THREE.Vector3(0.5, GY + 0.45, GZ0 + 0.96), new THREE.Vector3(0.8, GY + 0.1, GZ0 + 1.25), new THREE.Vector3(1.0, -1.4, GZ0 + 1.1), new THREE.Vector3(1.1, -1.6, GZ0 + 0.6)]);
  for (let i = 0; i < 6; i++) add(new THREE.Mesh(new THREE.TubeGeometry(gcable, 50, 0.022, 8), new THREE.MeshStandardMaterial({ color: 0x111215, roughness: .7 })), (i - 2.5) * 0.045, 0, 0);
  // 24-pin sleeved cable to the grommet
  const c24 = new THREE.CatmullRomCurve3([new THREE.Vector3(0.38, 1.15, -Z / 2 + 0.32), new THREE.Vector3(0.75, 1.1, -Z / 2 + 0.5), new THREE.Vector3(0.95, 0.9, -Z / 2 + 0.2)]);
  for (let i = 0; i < 8; i++) add(new THREE.Mesh(new THREE.TubeGeometry(c24, 30, 0.02, 8), new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: .7 })), 0, (i - 3.5) * 0.04, 0);
  // rubber grommets
  [1.4, 0.4, -0.6].forEach((y) => add(rbox(0.12, 0.6, 0.04, new THREE.MeshStandardMaterial({ color: 0x050506, roughness: .9 }), 0.05), 0.98, y, -Z / 2 + 0.06));

  /* ---------- PSU shroud ---------- */
  const shTex = tex(1024, 256, (g, w, h) => { g.fillStyle = "#24272d"; g.fillRect(0, 0, w, h); g.fillStyle = "#0b0c0e"; for (let x = 520; x < 900; x += 24) g.fillRect(x, 40, 12, 140); g.fillStyle = "rgba(235,240,248,.75)"; g.font = "800 54px Manrope, sans-serif"; g.fillText("1000 W PSU", 60, 140); });
  add(new THREE.Mesh(new THREE.BoxGeometry(X - 0.9, 0.9, Z - 0.1), [caseM, caseM, caseM, caseM, new THREE.MeshPhysicalMaterial({ map: shTex, metalness: .6, roughness: .45 }), caseM]), -0.42, -Y / 2 + 0.5, 0);
  // wifi antennas on the rear
  const ant = (z) => { const a = add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 16), blackPl), -X / 2 - 0.08, 2.0, z); a.rotation.z = 0.15; };
  ant(0.15); ant(-0.25);

  /* ---------- heat effects ---------- */
  const radial = (stops) => tex(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([o, c]) => r.addColorStop(o, c)); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
  const glowT = radial([[0, "rgba(255,90,30,1)"], [.45, "rgba(255,50,20,.45)"], [1, "rgba(255,40,20,0)"]]);
  const tintT = tex(16, 256, (g) => { const l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, "rgba(255,40,20,.95)"); l.addColorStop(.6, "rgba(255,70,30,.3)"); l.addColorStop(1, "rgba(255,70,30,0)"); g.fillStyle = l; g.fillRect(0, 0, 16, 256); });
  const tint = noSh(add(new THREE.Mesh(new THREE.PlaneGeometry(X - 0.3, Y * 0.6), new THREE.MeshBasicMaterial({ map: tintT, transparent: true, depthWrite: false, opacity: 0 })), 0, Y * 0.2, -Z / 2 + 0.06));
  const tintF = noSh(add(new THREE.Mesh(new THREE.PlaneGeometry(X - 0.3, Y * 0.55), new THREE.MeshBasicMaterial({ map: tintT, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending })), 0, Y * 0.22, Z / 2 - 0.15));
  const cpuGlow = noSh(add(new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })), CX, CY, CZb + 0.5));
  const gpuGlow = noSh(add(new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.4), new THREE.MeshBasicMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })), -0.6, GY - 0.45, GZ0 + 1.0));
  const hotA = new THREE.PointLight(0xff3a10, 0, 5, 1.5); hotA.position.set(-0.6, 1.9, 0.4); scene.add(hotA);
  const hotB = new THREE.PointLight(0xff4a14, 0, 3, 1.8); hotB.position.set(-0.6, GY - 0.6, 0.5); scene.add(hotB);
  const N = 340, pos = new Float32Array(N * 3), seeds = [];
  for (let i = 0; i < N; i++) seeds.push({ src: Math.random() < .5 ? [CX, CY + 0.6] : [rnd(-1.8, 0.8), GY + 0.4], o: Math.random(), s: rnd(.25, .6), dx: rnd(-.5, .2), z: rnd(-0.2, 0.8) });
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pmat = new THREE.PointsMaterial({ size: 0.07, map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xff7a3a, opacity: 0 });
  const pts = new THREE.Points(pg, pmat); scene.add(pts); fx.push(pts);
  const rings = []; for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 96), new THREE.MeshBasicMaterial({ color: 0xa259ff, transparent: true })); r.position.set(-X / 2 - 0.1, 2.3, -0.05); r.rotation.y = Math.PI / 2; scene.add(r); rings.push(r); fx.push(r); }
  // floor shadows
  const cs = noSh(add(new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.2), new THREE.MeshBasicMaterial({ map: radial([[0, "rgba(8,14,28,.9)"], [.5, "rgba(8,14,28,.45)"], [1, "rgba(8,14,28,0)"]]), transparent: true, depthWrite: false })), 0, -Y / 2 - 0.12, 0.2)); cs.rotation.x = -Math.PI / 2;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.5 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -Y / 2 - 0.13; floor.receiveShadow = true; scene.add(floor);

  /* ---------- post-processing ---------- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, 512, 512); ao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.5, thickness: 1, scale: 1.1 }); ao.blendIntensity = 0.9; composer.addPass(ao);
  composer.addPass(new OutputPass());
  composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null }, k: { value: 0.93 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform sampler2D tDiffuse; uniform float k; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); gl_FragColor = vec4(min(c.rgb / k, vec3(1.0)), 1.0); }" }));
  composer.addPass(new SMAAPass(512, 512));

  /* ---------- anchors → numbered markers ---------- */
  const A = (x, y, z) => new THREE.Vector3(x, y, z);
  const anchors = { cpu: A(CX, CY + 0.2, CZb + 1.35), power: A(-0.6, -Y / 2 + 0.55, Z / 2 - 0.05), dense: A(0.85, 1.0, -Z / 2 + 0.5), board: A(-1.65, -0.3, -Z / 2 + 0.2),
                    rf: A(-X / 2 - 0.08, 2.35, 0.15), io: A(0.4, GY, GZ0 + 1.3), xtalk: A(-0.16, 1.2, -Z / 2 + 0.6), hot: A(-0.4, Y / 2 + 0.25, 0.1) };
  const markers = {}; canvas.parentElement.querySelectorAll(".mk[data-anchor]").forEach((m) => { markers[m.dataset.anchor] = m; });
  const pv = new THREE.Vector3();
  function place() { for (const [k, m] of Object.entries(markers)) { const a = anchors[k]; if (!a) continue; pv.copy(a).project(camera); m.style.left = ((pv.x + 1) / 2 * 100) + "%"; m.style.top = ((1 - pv.y) / 2 * 100) + "%"; } }

  /* ---------- loop ---------- */
  let mx = 0, my = 0, t = 0, last = performance.now(), visible = true;
  canvas.addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; });
  canvas.addEventListener("pointerleave", () => { mx = my = 0; });
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; }).observe(canvas);
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight, pr = renderer.getPixelRatio(); if (canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(h * pr)) { renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); } }
  const CYC = 10, stage = canvas.parentElement, tval = stage.querySelector(".tval");
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!visible) return; t += dt; resize();
    const k = t % CYC, heat = smooth(k / 5) * (1 - smooth((k - 8.6) / 1.2));
    const yaw = THREE.MathUtils.degToRad(+(canvas.dataset.yaw || 30) + Math.sin(t * .2) * 1.2 + mx * 6), pitch = THREE.MathUtils.degToRad(+(canvas.dataset.pitch || 9) - my * 5), R = +(canvas.dataset.dist || 15.5);
    camera.position.set(R * Math.sin(yaw) * Math.cos(pitch), -0.1 + R * Math.sin(pitch), R * Math.cos(yaw) * Math.cos(pitch)); camera.lookAt(0, -0.1, 0);
    fans.forEach((f, i) => { f.rotation.z -= dt * (9 + 28 * heat) * (1 + i * 0.04); });
    copper.emissive.setRGB(0.9 * heat, 0.22 * heat, 0.04 * heat); lidM.emissive.setRGB(heat, 0.25 * heat, 0.05 * heat);
    tint.material.opacity = 0.05 + 0.3 * heat; tintF.material.opacity = 0.03 + 0.2 * heat;
    cpuGlow.material.opacity = 0.15 + 0.7 * heat; gpuGlow.material.opacity = 0.1 + 0.6 * heat;
    hotA.intensity = 10 * heat; hotB.intensity = 5 * heat;
    pmat.opacity = 0.15 + 0.85 * heat;
    for (let i = 0; i < N; i++) { const s = seeds[i]; s.o += dt * s.s * (0.5 + heat); if (s.o > 1) s.o -= 1;
      pos[i * 3] = s.src[0] + s.dx * s.o * 1.6 + Math.sin(t * 3 + i) * 0.04; pos[i * 3 + 1] = s.src[1] + s.o * (Y / 2 - s.src[1] - 0.1); pos[i * 3 + 2] = s.z; }
    pg.attributes.position.needsUpdate = true;
    rings.forEach((r, i) => { const f = (t * .6 + i / 3) % 1; r.scale.setScalar(0.1 + f * 1.5); r.material.opacity = (1 - f) * .8; });
    stage.style.setProperty("--heat", heat.toFixed(3)); if (tval) tval.textContent = Math.round(38 + 85 * heat) + " °C";
    composer.render(); place();
  }
  requestAnimationFrame(frame);
}

document.querySelectorAll("canvas[data-scene='pc']").forEach((c) => init(c));
