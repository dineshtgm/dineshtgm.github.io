// Realistic exploded thermal stack (heat sink / vapour chamber / composite film / chip / PCB), calm animation.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const rnd = (a, b) => a + Math.random() * (b - a);
function tex(w, h, draw, srgb = true) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const radial = (stops, n = 256) => tex(n, n, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); stops.forEach(([o, c]) => r.addColorStop(o, c)); g.fillStyle = r; g.fillRect(0, 0, w, h); });

function init(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.08;
  const scene = new THREE.Scene();
  // dark backdrop with soft thermal contour lines (static)
  scene.background = tex(768, 1024, (g, w, h) => {
    const r = g.createRadialGradient(w * .5, h * .45, 40, w * .5, h * .5, h * .75); r.addColorStop(0, "#1b2a40"); r.addColorStop(.6, "#0b1424"); r.addColorStop(1, "#04070d"); g.fillStyle = r; g.fillRect(0, 0, w, h);
    const cols = ["255,120,40", "255,190,70", "70,220,140", "60,190,255"];
    for (let side = 0; side < 2; side++) for (let i = 0; i < 9; i++) {
      g.strokeStyle = `rgba(${cols[(i + side) % 4]},${rnd(.18, .4)})`; g.lineWidth = rnd(1.2, 2.4); g.beginPath();
      const y0 = h * (.42 + i * .045), a = rnd(18, 40), ph = rnd(0, 6);
      for (let x = 0; x <= w * .42; x += 6) { const X = side ? w - x : x; const y = y0 + Math.sin(x * .012 + ph) * a * (x / (w * .42)) - x * .25 * (side ? 1 : 1); x ? g.lineTo(X, y) : g.moveTo(X, y); }
      g.stroke();
    }
    const v = g.createRadialGradient(w / 2, h / 2, h * .3, w / 2, h / 2, h * .8); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.55)"); g.fillStyle = v; g.fillRect(0, 0, w, h);
  });
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.02).texture;
  scene.environmentIntensity = 0.45;
  const camera = new THREE.PerspectiveCamera(28, 1, 0.5, 80);

  scene.add(new THREE.HemisphereLight(0x9fc4ff, 0x1a0e08, 0.45));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-6, 9, 8); scene.add(key);
  const blueRim = new THREE.DirectionalLight(0x58b8ff, 2.6); blueRim.position.set(5, 10, -6); scene.add(blueRim);
  const blueFill = new THREE.PointLight(0x4fb4ff, 14, 9, 2); blueFill.position.set(0, 6.4, 2.5); scene.add(blueFill);
  const fireL = new THREE.PointLight(0xff6a1a, 22, 7, 2); fireL.position.set(0, 1.0, 0.6); scene.add(fireL);

  const root = new THREE.Group(); scene.add(root);
  const rbox = (w, h, d, m, r = 0.04, s = 4) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, s, r), m);
  const glowBar = (len, col, thick = .045) => new THREE.Mesh(new THREE.BoxGeometry(len, thick, thick), new THREE.MeshBasicMaterial({ color: col, toneMapped: false }));
  const edgeGlow = (grp, w, d, y, col) => { // glowing rim around a rectangle
    [[0, -d / 2, w, 0], [0, d / 2, w, 0], [-w / 2, 0, d, Math.PI / 2], [w / 2, 0, d, Math.PI / 2]].forEach(([x, z, L, r]) => { const b = glowBar(L, col); b.position.set(x, y, z); b.rotation.y = r; grp.add(b); });
  };

  /* ---------- green PCB ---------- */
  const pcbTex = tex(2048, 2048, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#1e6b32"); gr.addColorStop(1, "#0d3d1b"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.lineCap = "round"; g.lineJoin = "round";
    for (let i = 0; i < 520; i++) {
      g.strokeStyle = `rgba(${Math.random() < .5 ? "210,175,90" : "90,200,120"},${rnd(.25, .6)})`; g.lineWidth = rnd(2, 5);
      let x = rnd(0, w), y = rnd(0, h); g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { const d = rnd(40, 300), a = Math.floor(rnd(0, 8)) * Math.PI / 4; x += Math.cos(a) * d; y += Math.sin(a) * d; g.lineTo(x, y); }
      g.stroke(); g.fillStyle = "rgba(230,200,120,.95)"; g.beginPath(); g.arc(x, y, rnd(4, 8), 0, 7); g.fill();
    }
    g.strokeStyle = "rgba(230,200,120,.9)"; g.lineWidth = 6; g.strokeRect(640, 640, 768, 768);
  });
  const pcb = rbox(7.4, 0.2, 7.4, new THREE.MeshPhysicalMaterial({ map: pcbTex, roughness: .4, clearcoat: .7, clearcoatRoughness: .25 }), .05); root.add(pcb);
  const icM = new THREE.MeshPhysicalMaterial({ color: 0x15171b, roughness: .45, clearcoat: .3 });
  const capM = new THREE.MeshStandardMaterial({ color: 0x2b2f36, metalness: .7, roughness: .35 });
  const smdM = new THREE.MeshStandardMaterial({ color: 0xb79a6a, roughness: .5 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8ab4c, metalness: 1, roughness: .28 });
  for (let i = 0; i < 70; i++) {
    const x = rnd(-3.5, 3.5), z = rnd(-3.5, 3.5); if (Math.abs(x) < 2.0 && Math.abs(z) < 2.0) continue;
    const t = i % 4; let m;
    if (t === 0) { m = rbox(rnd(.5, .9), .12, rnd(.5, .9), icM, .02, 2); m.position.y = .16; }
    else if (t === 1) { m = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .34, 20), capM); m.position.y = .27; }
    else { m = rbox(.2, .07, .11, t === 2 ? smdM : icM, .015, 2); m.position.y = .135; m.rotation.y = Math.random() < .5 ? 0 : Math.PI / 2; }
    m.position.x = x; m.position.z = z; root.add(m);
  }

  /* ---------- chip with fiery core ---------- */
  const sub = rbox(3.0, 0.16, 3.0, new THREE.MeshPhysicalMaterial({ color: 0x2c2f33, roughness: .4, clearcoat: .4 }), .03); sub.position.y = 0.18; root.add(sub);
  const ring = rbox(2.7, 0.06, 2.7, gold, .02); ring.position.y = .28; root.add(ring);
  for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 18; i++) {
    const p = (i - 8.5) * .15;
    const a = new THREE.Mesh(new THREE.BoxGeometry(.05, .04, .26), gold); a.position.set(p, .12, s * 1.6); root.add(a);
    const b = new THREE.Mesh(new THREE.BoxGeometry(.26, .04, .05), gold); b.position.set(s * 1.6, .12, p); root.add(b);
  }
  const coreT = radial([[0, "#fffbe8"], [.25, "#ffd27a"], [.55, "#ff7a1e"], [.85, "#c8320c"], [1, "#5a1406"]], 512);
  const coreM = new THREE.MeshStandardMaterial({ map: coreT, emissive: 0xffffff, emissiveMap: coreT, emissiveIntensity: 1.2, roughness: .35 });
  const core = rbox(2.2, .14, 2.2, coreM, .04); core.position.y = .36; root.add(core);
  const fireGlow = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: radial([[0, "rgba(255,160,60,.9)"], [.35, "rgba(255,90,20,.45)"], [1, "rgba(255,60,10,0)"]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  fireGlow.rotation.x = -Math.PI / 2; fireGlow.position.y = .22; root.add(fireGlow);
  // flames licking up around the chip edge
  const flameT = tex(128, 256, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, "rgba(255,240,190,.95)"); gr.addColorStop(.3, "rgba(255,170,50,.85)"); gr.addColorStop(.7, "rgba(255,70,15,.45)"); gr.addColorStop(1, "rgba(180,20,0,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, 0); g.bezierCurveTo(w * .9, h * .4, w * .95, h * .9, w / 2, h); g.bezierCurveTo(w * .05, h * .9, w * .1, h * .4, w / 2, 0); g.fill(); });
  const flames = [];
  for (let i = 0; i < 40; i++) {
    const side = i % 4, u = rnd(-1.5, 1.5);
    const x = side < 2 ? u : (side === 2 ? -1.62 : 1.62), z = side < 2 ? (side === 0 ? -1.62 : 1.62) : u;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    sp.userData = { x, z, s: rnd(.22, .48), ph: rnd(0, 6) }; root.add(sp); flames.push(sp);
  }

  flames.forEach((f) => { const u = f.userData; f.position.set(u.x, .3 + u.s * .45, u.z); f.scale.set(u.s * .5, u.s, 1); f.material.opacity = .6; });

  /* ---------- composite film (glowing copper-orange plate) ---------- */
  const filmY = 2.35;
  const filmT = tex(512, 512, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * .7); r.addColorStop(0, "#ffd08a"); r.addColorStop(.5, "#ff8a2a"); r.addColorStop(1, "#b9440f"); g.fillStyle = r; g.fillRect(0, 0, w, h); g.globalAlpha = .18; g.strokeStyle = "#5a1e05"; for (let i = 0; i < 70; i++) { g.lineWidth = rnd(1, 3); const x = rnd(0, w); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + rnd(-6, 6), h); g.stroke(); } });
  const filmM = new THREE.MeshPhysicalMaterial({ map: filmT, emissive: 0xffffff, emissiveMap: filmT, emissiveIntensity: .55, roughness: .3, metalness: .3, clearcoat: .8, clearcoatRoughness: .15, transparent: true, opacity: .94 });
  const film = rbox(3.5, .12, 3.5, filmM, .03); film.position.y = filmY; root.add(film);
  const filmEdges = new THREE.Group(); edgeGlow(filmEdges, 3.5, 3.5, 0, 0xffa040); filmEdges.position.y = filmY; root.add(filmEdges);

  /* ---------- vapour chamber / cold plate with glowing coolant channels ---------- */
  const vcY = 3.7;
  const vc = new THREE.Group(); vc.position.y = vcY; root.add(vc);
  const brushed = tex(512, 512, (g, w, h) => { g.fillStyle = "#808080"; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.strokeStyle = `rgba(${Math.random() < .5 ? "255,255,255" : "0,0,0"},${rnd(.03, .09)})`; g.lineWidth = rnd(.4, 1.3); const y = rnd(0, h); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + rnd(-1, 1)); g.stroke(); } }, false);
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xaab3bf, metalness: .95, roughness: .3, roughnessMap: brushed, envMapIntensity: .9, clearcoat: .2 });
  const FW = 4.0, FB = .42, FH = .5;
  { const bp = rbox(FW, .1, FW, steel, .03); bp.position.y = -FH / 2 + .05; vc.add(bp); }
  [[0, -FW / 2 + FB / 2, FW, FB], [0, FW / 2 - FB / 2, FW, FB], [-FW / 2 + FB / 2, 0, FB, FW - 2 * FB], [FW / 2 - FB / 2, 0, FB, FW - 2 * FB]].forEach(([x, z, w, d]) => { const b = rbox(w, FH, d, steel, .06); b.position.set(x, 0, z); vc.add(b); });
  // screw heads
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .04, 20), new THREE.MeshStandardMaterial({ color: 0x6d7682, metalness: 1, roughness: .3 })); s.position.set(a * (FW / 2 - FB / 2), FH / 2 + .02, b * (FW / 2 - FB / 2)); vc.add(s); });
  const inner = rbox(FW - 2 * FB + .02, .06, FW - 2 * FB + .02, new THREE.MeshStandardMaterial({ color: 0x0d1a2c, roughness: .5 }), .02); inner.position.y = -FH / 2 + .13; vc.add(inner);
  // serpentine coolant tubes
  const pts = []; const span = (FW - 2 * FB) / 2 - .22, rows = 5;
  for (let i = 0; i < rows; i++) { const z = -span + i * (2 * span / (rows - 1)); const a = i % 2 ? span : -span, b = i % 2 ? -span : span; pts.push(new THREE.Vector3(a, 0, z), new THREE.Vector3(b, 0, z)); }
  const path = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
  const smooth = new THREE.CatmullRomCurve3(path.getSpacedPoints(400), false, "catmullrom", .05);
  const tubeM = new THREE.MeshPhysicalMaterial({ color: 0x7fd8ff, emissive: 0x1ea4ff, emissiveIntensity: 1.1, roughness: .15, transmission: .3, clearcoat: 1, toneMapped: false });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(smooth, 600, .085, 14, false), tubeM); tube.position.y = -FH / 2 + .25; vc.add(tube);
  const vcGlow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: radial([[0, "rgba(80,190,255,.5)"], [1, "rgba(80,190,255,0)"]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  vcGlow.rotation.x = -Math.PI / 2; vcGlow.position.y = -FH / 2 + .3; vc.add(vcGlow);
  edgeGlow(vc, FW, FW, FH / 2 - .01, 0x6fd2ff);

  /* ---------- heat sink with cyan-lit edges ---------- */
  const hsY = 4.95;
  const hs = new THREE.Group(); hs.position.y = hsY; root.add(hs);
  const alu = new THREE.MeshPhysicalMaterial({ color: 0xc9d1db, metalness: .9, roughness: .32, roughnessMap: brushed, envMapIntensity: .9 });
  const finM = alu.clone(); finM.color.set(0xb4bdc9);
  const HW = 4.0, BH = .34, FINH = 1.7, FN = 14;
  const base = rbox(HW, BH, HW, alu, .04); hs.add(base);
  const finG = new THREE.BoxGeometry(.07, FINH, HW - .04);
  const fins = new THREE.InstancedMesh(finG, finM, FN); const o = new THREE.Object3D();
  for (let i = 0; i < FN; i++) { o.position.set(-HW / 2 + .06 + i * ((HW - .12) / (FN - 1)), BH / 2 + FINH / 2, 0); o.updateMatrix(); fins.setMatrixAt(i, o.matrix); }
  hs.add(fins);
  edgeGlow(hs, HW + .02, HW + .02, -BH / 2, 0x5fd0ff); edgeGlow(hs, HW + .02, HW + .02, BH / 2, 0x3fb0ff);
  const finTop = glowBar(HW - .1, 0x7fdcff, .035); finTop.position.set(0, BH / 2 + FINH, HW / 2 - .02); hs.add(finTop);
  const hsGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial([[0, "rgba(90,190,255,.35)"], [1, "rgba(90,190,255,0)"]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); hsGlow.scale.set(7, 4, 1); hsGlow.position.set(0, .2, 0); hs.add(hsGlow);

  /* ---------- floor shadow ---------- */
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), new THREE.MeshBasicMaterial({ map: radial([[0, "rgba(0,0,0,.6)"], [.6, "rgba(0,0,0,.2)"], [1, "rgba(0,0,0,0)"]]), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = -.14; root.add(sh);

  root.rotation.y = -0.62;

  const labels = [...canvas.parentElement.querySelectorAll(".zl")];
  const anchor = { sink: new THREE.Vector3(2.05, hsY + 1.2, 0), vc: new THREE.Vector3(2.05, vcY, 0), film: new THREE.Vector3(1.8, filmY, .3), chip: new THREE.Vector3(1.3, .36, .6) };
  const v = new THREE.Vector3();
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const dist = w / h < 0.85 ? 25 : 21;
    camera.position.set(0, 10.8, dist); camera.lookAt(0, 2.9, 0); camera.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(canvas); size();
  let vis = true;
  new IntersectionObserver((e) => { vis = e[0].isIntersecting; }, { rootMargin: "120px" }).observe(canvas);
  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    if (!vis) return;
    const t = clock.getElapsedTime();
    const pulse = .5 + .5 * Math.sin(t * 1.4);
    coreM.emissiveIntensity = 1.2; fireL.intensity = 22; fireGlow.material.opacity = .9;
    tubeM.emissiveIntensity = .95 + .25 * Math.sin(t * 1.1);
    flames.forEach((f) => { const u = f.userData, fl = .8 + .2 * Math.sin(t * 6 + u.ph); f.position.set(u.x, .3 + u.s * .45 * fl, u.z); f.scale.set(u.s * .5, u.s * fl, 1); f.material.opacity = .35 + .25 * fl; });
    
    renderer.render(scene, camera);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    labels.forEach((l) => {
      v.copy(anchor[l.dataset.a]); root.localToWorld(v); v.project(camera);
      let x = (v.x * .5 + .5) * W; x = Math.max(6, Math.min(W - l.offsetWidth - 10, x));
      l.style.transform = `translate(${x}px,${(-v.y * .5 + .5) * H}px)`;
    });
  }
  frame();
}
document.querySelectorAll("canvas[data-scene='stackr']").forEach(init);
