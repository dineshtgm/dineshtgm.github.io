// Realistic zoom: chip -> polymer composite film -> heat sink. Three looks via data-variant (1 studio, 2 dark, 3 thermal).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { SMAAPass } from "three/addons/postprocessing/SMAAPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const rnd = (a, b) => a + Math.random() * (b - a);
function tex(w, h, draw, srgb = true) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const radial = (stops, n = 256) => tex(n, n, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); stops.forEach(([o, c]) => r.addColorStop(o, c)); g.fillStyle = r; g.fillRect(0, 0, w, h); });

const LOOK = {
  1: { bg: ["#f4f9ff", "#d6e7ff"], env: 1.0, bloom: [0.7, 0.4, 2.2], exp: 1.0, pcb: ["#1a5fae", "#0b3a78"], arrow: ["#ff3d1f", "#ff8a1c", "#ffd04a"], sinkTint: 0xdfe5ec, filmTint: 0xcfe6ff, shadow: "rgba(20,50,110,.38)" },
  2: { bg: ["#0c2a5c", "#04112b"], env: 0.55, bloom: [1.0, 0.5, 2.0], exp: 1.05, pcb: ["#145aa8", "#082a5c"], arrow: ["#ff3a10", "#ff7a14", "#ffc23a"], sinkTint: 0xc8d2de, filmTint: 0x9fd2ff, shadow: "rgba(0,0,0,.55)", rim: true },
  4: { bg: ["#13223a", "#04070e"], env: 0.6, bloom: [0, 0, 0], exp: 1.05, pcb: ["#1f7a3a", "#0b3f1d"], arrow: ["#ff3a10", "#ff7a14", "#ffc23a"], sinkTint: 0xb4bcc8, filmTint: 0xffc89a, shadow: "rgba(0,0,0,.6)", rim: true, fire: true },
  7: { bg: ["#0c2a5c", "#04112b"], env: 0.55, bloom: [0, 0, 0], exp: 1.05, pcb: ["#145aa8", "#082a5c"], arrow: ["#ff3a10", "#ff7a14", "#ffc23a"], sinkTint: 0xffffff, filmTint: 0x9fd2ff, shadow: "rgba(0,0,0,.55)", rim: true, thermal: true },
  3: { bg: ["#f7f9fd", "#e3ebf7"], env: 0.95, bloom: [0.7, 0.4, 2.2], exp: 1.0, pcb: ["#1d5fa8", "#0c3870"], arrow: ["#e8141a", "#ff6a00", "#ffd200"], sinkTint: 0xffffff, filmTint: 0xd6ecff, shadow: "rgba(20,40,90,.32)", thermal: true },
};

function init(canvas) {
  const L = LOOK[canvas.dataset.variant || 1];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = L.exp;
  const scene = new THREE.Scene();
  scene.background = tex(16, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, L.bg[0]); gr.addColorStop(1, L.bg[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.02).texture;
  scene.environmentIntensity = L.env;
  const camera = new THREE.PerspectiveCamera(28, 1, 0.5, 80);

  scene.add(new THREE.HemisphereLight(0xffffff, L.rim ? 0x0a1a40 : 0xb8c8e0, L.rim ? 0.35 : 0.7));
  const key = new THREE.DirectionalLight(0xffffff, L.rim ? 1.6 : 2.4); key.position.set(-6, 10, 7); scene.add(key);
  const fill = new THREE.DirectionalLight(0xcfe0ff, 0.8); fill.position.set(7, 4, 6); scene.add(fill);
  if (L.rim) { const r1 = new THREE.DirectionalLight(0x4cc2ff, 2.4); r1.position.set(6, 5, -7); scene.add(r1); const r2 = new THREE.DirectionalLight(0x6f8cff, 1.4); r2.position.set(-7, 3, -5); scene.add(r2); }
  const heatLight = new THREE.PointLight(0xff6a20, 8, 6, 2); heatLight.position.set(0, 0.9, 0); scene.add(heatLight);

  const root = new THREE.Group(); scene.add(root);
  const rbox = (w, h, d, m, r = 0.04, s = 4) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, s, r), m);

  /* ---------- PCB with glossy solder mask ---------- */
  const pcbTex = tex(2048, 2048, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, L.pcb[0]); gr.addColorStop(1, L.pcb[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.lineCap = "round"; g.lineJoin = "round";
    for (let i = 0; i < 420; i++) {
      g.strokeStyle = `rgba(${Math.random() < .25 ? "220,180,90" : "110,190,255"},${rnd(.12, .32)})`; g.lineWidth = rnd(2, 6);
      let x = rnd(0, w), y = rnd(0, h); g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { const d = rnd(60, 380); const a = Math.floor(rnd(0, 8)) * Math.PI / 4; x += Math.cos(a) * d; y += Math.sin(a) * d; g.lineTo(x, y); }
      g.stroke();
      g.fillStyle = "rgba(225,195,110,.95)"; g.beginPath(); g.arc(x, y, rnd(5, 9), 0, 7); g.fill();
      g.fillStyle = "rgba(10,30,60,.9)"; g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill();
    }
    g.fillStyle = "rgba(255,255,255,.75)"; g.font = "bold 34px monospace";
    [["C12", 300, 260], ["R47", 1650, 380], ["U3", 260, 1720], ["L2", 1700, 1650], ["CPU1", 900, 520]].forEach(([t, x, y]) => g.fillText(t, x, y));
  });
  const pcbM = new THREE.MeshPhysicalMaterial({ map: pcbTex, roughness: 0.35, metalness: 0.05, clearcoat: 0.8, clearcoatRoughness: 0.18 });
  const pcb = rbox(6.6, 0.22, 6.6, pcbM, .05); root.add(pcb);
  const icTex = (label) => tex(256, 256, (g, w, h) => { g.fillStyle = "#16181c"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,.55)"; g.font = "bold 40px Arial"; g.fillText(label, 24, 140); g.beginPath(); g.arc(30, 30, 10, 0, 7); g.fillStyle = "rgba(255,255,255,.25)"; g.fill(); });
  const icM = new THREE.MeshPhysicalMaterial({ map: icTex("MX25"), roughness: .45, clearcoat: .3 });
  const capM = new THREE.MeshStandardMaterial({ color: 0xc9a77a, roughness: .5 });
  const indM = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: .9, roughness: .35 });
  const resM = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: .5 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8ab4c, metalness: 1, roughness: .28 });
  const parts = [[icM, .7, .14, .7], [capM, .28, .16, .16], [indM, .4, .26, .4], [resM, .22, .07, .12], [icM, .55, .12, .9]];
  for (let i = 0; i < 46; i++) {
    const x = rnd(-3.0, 3.0), z = rnd(-3.0, 3.0); if (Math.abs(x) < 1.9 && Math.abs(z) < 1.9) continue;
    const [m, w, hh, d] = parts[i % parts.length];
    const p = rbox(w, hh, d, m, .02, 2); p.position.set(x, .11 + hh / 2, z); p.rotation.y = Math.random() < .5 ? 0 : Math.PI / 2; root.add(p);
  }

  /* ---------- chip: substrate + pins + glowing lid ---------- */
  const sub = rbox(2.7, 0.16, 2.7, new THREE.MeshPhysicalMaterial({ color: 0x1d4a2e, roughness: .45, clearcoat: .4 }), .03); sub.position.y = 0.19; root.add(sub);
  for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 16; i++) {
    const p = (i - 7.5) * 0.155;
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.24), gold); a.position.set(p, 0.13, s * 1.44); root.add(a);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.06), gold); b.position.set(s * 1.44, 0.13, p); root.add(b);
  }
  const lidTex = radial([[0, "#fff3d6"], [.35, "#ffb35a"], [.75, "#ff5a1e"], [1, "#c23a10"]], 512);
  const lidM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: lidTex, emissive: 0xffffff, emissiveMap: lidTex, emissiveIntensity: 1.6, roughness: .3, metalness: .2, clearcoat: .6 });
  const lid = rbox(2.0, 0.16, 2.0, lidM, .05); lid.position.y = 0.35; root.add(lid);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map: radial([[0, "rgba(255,150,60,.9)"], [.4, "rgba(255,90,30,.4)"], [1, "rgba(255,70,20,0)"]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  halo.rotation.x = -Math.PI / 2; halo.position.y = 0.46; root.add(halo);
  const glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial([[0, 'rgba(255,170,90,.85)'], [.35, 'rgba(255,110,40,.35)'], [1, 'rgba(255,90,30,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glowS.scale.set(4.2, 4.2, 1); glowS.position.y = 0.7; root.add(glowS);

  /* ---------- composite film ---------- */
  const FILM_Y0 = 2.35, FT = 0.32;
  const film = new THREE.Group(); root.add(film);
  const filmM = new THREE.MeshPhysicalMaterial({ color: L.filmTint, roughness: .08, transmission: .9, thickness: .6, ior: 1.45, clearcoat: 1, clearcoatRoughness: .05, iridescence: .35, iridescenceIOR: 1.3, attenuationColor: new THREE.Color(0x7fb6ff), attenuationDistance: 2.5, emissive: L.rim ? 0x1d6bff : 0x000000, emissiveIntensity: L.rim ? .25 : 0 });
  film.add(rbox(3.4, FT, 3.4, filmM, .07));
  const edgeM = new THREE.LineBasicMaterial({ color: L.rim ? 0x7fd0ff : 0x5b9cff, transparent: true, opacity: L.rim ? .9 : .55, toneMapped: false });
  film.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(3.38, FT * .98, 3.38)), edgeM));
  const plateM = new THREE.MeshStandardMaterial({ color: 0x2a3140, metalness: .4, roughness: .3 });
  const N = 14, plates = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, FT * .82, 0.2), plateM, N * N);
  const o = new THREE.Object3D(); let k = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { o.position.set(-1.5 + i * 3 / (N - 1) + rnd(-.04, .04), 0, -1.5 + j * 3 / (N - 1) + rnd(-.04, .04)); o.rotation.set(rnd(-.06, .06), rnd(0, Math.PI), rnd(-.06, .06)); o.updateMatrix(); plates.setMatrixAt(k++, o.matrix); }
  film.add(plates);

  /* ---------- heat sink (brushed aluminium, optional thermal colouring) ---------- */
  const SINK_Y0 = 4.75;
  const sink = new THREE.Group(); root.add(sink);
  const brushed = tex(512, 512, (g, w, h) => { g.fillStyle = "#7a7a7a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { g.strokeStyle = `rgba(${Math.random() < .5 ? "255,255,255" : "0,0,0"},${rnd(.03, .1)})`; g.lineWidth = rnd(.4, 1.3); const y = rnd(0, h); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + rnd(-1, 1)); g.stroke(); } }, false);
  let alu;
  if (L.thermal) {
    const tmap = tex(8, 512, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); [[0, "#ff2a1a"], [.25, "#ff8a00"], [.5, "#ffe100"], [.72, "#33d17a"], [1, "#2f7bff"]].forEach(([a, c]) => gr.addColorStop(a, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    alu = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: tmap, emissive: 0xffffff, emissiveMap: tmap, emissiveIntensity: .35, metalness: .35, roughness: .35, clearcoat: .5 });
  } else alu = new THREE.MeshPhysicalMaterial({ color: L.sinkTint, metalness: 1, roughness: .42, roughnessMap: brushed, anisotropy: .6, envMapIntensity: .28 });
  const sinkParts = [];
  const base = rbox(3.7, 0.34, 3.7, alu, .05); sink.add(base); sinkParts.push([base, 0]);
  const FN = 15, FH = 2.1;
  for (let i = 0; i < FN; i++) { const f = rbox(0.075, FH, 3.7, alu, .03, 2); f.position.set(-1.8 + i * (3.6 / (FN - 1)), FH / 2 + .15, 0); sink.add(f); }
  if (L.thermal) sink.traverse((m) => { if (m.isMesh) { const pos = m.geometry.attributes.position, uv = m.geometry.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, .5, Math.min(1, Math.max(0, (pos.getY(i) + m.position.y + .17) / (FH + .4)))); uv.needsUpdate = true; } });

  /* ---------- big gradient heat arrows (camera-facing) ---------- */
  const arrowTex = tex(256, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, L.arrow[0]); gr.addColorStop(.45, L.arrow[1]); gr.addColorStop(.8, L.arrow[2]); gr.addColorStop(1, "rgba(255,210,80,0)");
    g.shadowColor = "rgba(255,120,40,.8)"; g.shadowBlur = 24; g.fillStyle = gr;
    g.beginPath(); g.moveTo(w / 2, 24); g.lineTo(w - 26, 200); g.lineTo(w * .68, 200); g.lineTo(w * .66, h - 10); g.lineTo(w * .34, h - 10); g.lineTo(w * .32, 200); g.lineTo(26, 200); g.closePath(); g.fill();
    g.shadowBlur = 0; const hl = g.createLinearGradient(0, 0, w, 0); hl.addColorStop(0, "rgba(255,255,255,0)"); hl.addColorStop(.42, "rgba(255,255,255,.45)"); hl.addColorStop(.6, "rgba(255,255,255,0)");
    g.globalCompositeOperation = "source-atop"; g.fillStyle = hl; g.fillRect(0, 0, w, h);
  });
  const arrows = [];
  const mkArrow = (x, z, lane, ph, s) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.8 * s, 1.5 * s), new THREE.MeshBasicMaterial({ map: arrowTex, transparent: true, depthWrite: false, toneMapped: false }));
    m.userData = { x, z, lane, ph, s }; root.add(m); arrows.push(m);
  };
  [[-0.75, .3, 0, 0, 1], [0, .3, 0, .33, 1.15], [0.75, .3, 0, .66, 1]].forEach((a) => mkArrow(...a));
  [[-0.8, .3, 1, .15, 1.05], [0, .3, 1, .48, 1.2], [0.8, .3, 1, .81, 1.05]].forEach((a) => mkArrow(...a));
  const puffT = radial([[0, "rgba(255,150,80,.55)"], [1, "rgba(255,150,80,0)"]], 128);
  const puffs = [];
  for (let i = 0; i < 16; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, transparent: true, depthWrite: false })); sp.userData = { ph: Math.random(), x: rnd(-1.6, 1.6), z: rnd(-1.3, 1.3) }; root.add(sp); puffs.push(sp); }

  /* ---------- variant 4: contour backdrop, flames, vapour chamber, glowing edges ---------- */
  const flames = []; let contour = null, vapour = null;
  if (L.fire) {
    const ct = tex(1024, 512, (g, w, h) => {
      const cols = ["rgba(255,120,40,", "rgba(255,190,60,", "rgba(60,220,140,", "rgba(40,200,255,"];
      for (let i = 0; i < 16; i++) {
        g.strokeStyle = cols[i % 4] + rnd(.2, .45) + ")"; g.lineWidth = rnd(1, 2.4); g.beginPath();
        const y0 = h * (.15 + .7 * i / 16), a = rnd(10, 40), f = rnd(.004, .009), ph = rnd(0, 6);
        for (let x = 0; x <= w; x += 8) { const y = y0 + Math.sin(x * f + ph) * a + Math.sin(x * f * 2.3 + ph) * a * .35; x ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke();
      }
    });
    ct.wrapS = THREE.RepeatWrapping;
    contour = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshBasicMaterial({ map: ct, transparent: true, opacity: .38, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    scene.add(contour);
    const flameT = tex(128, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * .75, 2, w / 2, h * .6, h * .55); gr.addColorStop(0, "rgba(255,250,210,1)"); gr.addColorStop(.25, "rgba(255,190,60,.95)"); gr.addColorStop(.55, "rgba(255,90,20,.6)"); gr.addColorStop(1, "rgba(200,30,0,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, 4); g.bezierCurveTo(w * .95, h * .45, w * .9, h * .95, w / 2, h - 4); g.bezierCurveTo(w * .1, h * .95, w * .05, h * .45, w / 2, 4); g.fill(); });
    for (let i = 0; i < 34; i++) {
      const a = i / 34 * Math.PI * 2, r = 1.25 + rnd(0, .45);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      sp.userData = { x: Math.cos(a) * r * 1.05, z: Math.sin(a) * r * 1.05, ph: Math.random() * 6, s: rnd(.45, .85) };
      root.add(sp); flames.push(sp);
    }
    // vapour chamber between film and sink
    vapour = new THREE.Group(); root.add(vapour);
    const chT = tex(512, 512, (g, w, h) => { g.fillStyle = "#1b2230"; g.fillRect(0, 0, w, h); g.strokeStyle = "#39c6ff"; g.lineWidth = 22; g.lineCap = "round"; g.shadowColor = "#39c6ff"; g.shadowBlur = 25; g.beginPath(); for (let i = 0; i < 5; i++) { const y = 70 + i * 92; g.moveTo(60, y); g.lineTo(w - 60, y); if (i < 4) { const x = i % 2 ? 60 : w - 60; g.moveTo(x, y); g.lineTo(x, y + 92); } } g.stroke(); });
    const vM = new THREE.MeshPhysicalMaterial({ color: 0x9aa4b2, metalness: .85, roughness: .35, envMapIntensity: .5 });
    const vTop = new THREE.MeshStandardMaterial({ map: chT, emissive: 0xffffff, emissiveMap: chT, emissiveIntensity: .9, metalness: .4, roughness: .4 });
    const vBox = rbox(3.7, .26, 3.7, vM, .05); vapour.add(vBox);
    const vLid = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), vTop); vLid.rotation.x = -Math.PI / 2; vLid.position.y = .135; vapour.add(vLid);
    vapour.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(3.72, .27, 3.72)), new THREE.LineBasicMaterial({ color: 0x5fd8ff, toneMapped: false })));
    sink.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(3.72, .36, 3.72)), new THREE.LineBasicMaterial({ color: 0x5fd8ff, toneMapped: false })));
    sink.children.forEach((m) => { if (m.isMesh && m.geometry.parameters && m.geometry.parameters.height > 1) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.08, FH, 3.7)), new THREE.LineBasicMaterial({ color: 0x4fc8ff, transparent: true, opacity: .55, toneMapped: false })); e.position.copy(m.position); sink.add(e); } });
    edgeM.color.set(0xffa24a); edgeM.opacity = 1; filmM.emissive.set(0xff6a1a); filmM.emissiveIntensity = .35; filmM.attenuationColor.set(0xffa060);
  }

  /* ---------- contact shadow ---------- */
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshBasicMaterial({ map: radial([[0, L.shadow], [.55, L.shadow.replace(/[\d.]+\)$/, "0.12)")], [1, "rgba(0,0,0,0)"]]), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = -0.16; root.add(sh);
  root.rotation.y = -0.62;

  /* ---------- post ---------- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new OutputPass());
  const smaa = new SMAAPass(1, 1); composer.addPass(smaa);

  const labels = [...canvas.parentElement.querySelectorAll(".zl")];
  const anchor = { sink: new THREE.Vector3(), film: new THREE.Vector3(), chip: new THREE.Vector3() };
  const v = new THREE.Vector3();
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h;
    const dist = w / h < 0.85 ? 25 : 21;
    camera.position.set(0, 10.8, dist); camera.lookAt(0, 2.9, 0); camera.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(canvas); size();
  let vis = true;
  new IntersectionObserver((e) => { vis = e[0].isIntersecting; }, { rootMargin: "120px" }).observe(canvas);
  const clock = new THREE.Clock();
  const camY = new THREE.Vector3();
  function frame() {
    requestAnimationFrame(frame);
    if (!vis) return;
    const t = clock.getElapsedTime();
    const ex = 0.5 + 0.5 * Math.sin(t * 0.7);
    film.position.y = FILM_Y0 + ex * 0.25; sink.position.y = SINK_Y0 + ex * 0.55;
    if (vapour) { vapour.position.y = (film.position.y + sink.position.y) / 2 + .1; sink.position.y += .25; }
    if (contour) { contour.position.set(0, 3, -9); contour.lookAt(camera.position); contour.material.map.offset.x = (t * .015) % 1; }
    flames.forEach((f) => { const u = f.userData, fl = .7 + .3 * Math.sin(t * 9 + u.ph) + .15 * Math.sin(t * 23 + u.ph * 2); f.position.set(u.x, .45 + u.s * .5 * fl, u.z); f.scale.set(u.s * .55 * fl, u.s * 1.1 * fl, 1); f.material.opacity = .55 + .35 * fl; });
    const heat = 0.5 + 0.5 * Math.sin(t * 2.0);
    lidM.emissiveIntensity = 1.1 + heat * 0.6; halo.material.opacity = .6 + heat * .4; glowS.material.opacity = .45 + heat * .4; heatLight.intensity = 5 + heat * 6;
    camera.getWorldPosition(camY);
    arrows.forEach((a) => {
      const u = a.userData, p = (t * 0.5 + u.ph) % 1;
      const y0 = u.lane ? film.position.y + FT / 2 + .1 : .55;
      const y1 = u.lane ? (vapour ? vapour.position.y - .2 : sink.position.y - .2) : film.position.y - FT / 2 - .1;
      const span = Math.max(.3, y1 - y0);
      a.position.set(u.x, y0 + span * .5 + (p - .5) * span * .5, u.z);
      const lp = a.position.clone(); root.localToWorld(lp);
      a.quaternion.copy(root.quaternion).invert().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(camY.x - lp.x, camY.z - lp.z)));
      const sc = Math.min(1, span / (1.5 * u.s) * 1.05); a.scale.set(sc, sc, 1);
      a.material.opacity = .55 + .45 * Math.sin(Math.PI * p);
    });
    puffs.forEach((s) => {
      const p = (t * 0.22 + s.userData.ph) % 1;
      s.position.set(s.userData.x + Math.sin(t + s.userData.ph * 9) * .15, sink.position.y + 2.3 + p * 2.2, s.userData.z);
      s.scale.setScalar(0.6 + p * 1.6); s.material.opacity = Math.sin(Math.PI * p) * (L.rim ? .6 : .75);
    });
    composer.render();
    anchor.sink.set(1.85, sink.position.y + 1.5, 0); anchor.film.set(1.7, film.position.y, .3); anchor.chip.set(1.1, .35, .4);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    labels.forEach((l) => {
      v.copy(anchor[l.dataset.a]); root.localToWorld(v); v.project(camera);
      let x = (v.x * .5 + .5) * W; x = Math.max(6, Math.min(W - l.offsetWidth - 10, x));
      l.style.transform = `translate(${x}px,${(-v.y * .5 + .5) * H}px)`;
    });
  }
  frame();
}
document.querySelectorAll("canvas[data-scene='stackv']").forEach(init);
