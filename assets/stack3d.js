// Zoomed exploded view: chip -> polymer composite film (TIM / EMI) -> heat sink.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const rnd = (a, b) => a + Math.random() * (b - a);
function tex(w, h, draw, srgb = true) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function init(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0xffffff, 0);
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.75;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 80);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xb6c3d6, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-5, 9, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xdbe7ff, 1.1); rim.position.set(6, 3, -4); scene.add(rim);

  const root = new THREE.Group(); scene.add(root);
  const rbox = (w, h, d, m, r = 0.04) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);

  /* ---------- PCB ---------- */
  const pcbTex = tex(1024, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#164a7a"); gr.addColorStop(1, "#0d2f57");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.lineCap = "round";
    for (let i = 0; i < 160; i++) {
      g.strokeStyle = `rgba(120,200,255,${rnd(.12, .35)})`; g.lineWidth = rnd(1.5, 4);
      let x = rnd(0, w), y = rnd(0, h); g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { if (Math.random() < .5) x += rnd(-220, 220); else y += rnd(-220, 220); g.lineTo(x, y); }
      g.stroke(); g.fillStyle = "rgba(210,190,120,.7)"; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill();
    }
  });
  const pcbM = new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.55, metalness: 0.1 });
  const pcb = rbox(6.4, 0.22, 6.4, [pcbM]); pcb.material = pcbM; pcb.position.y = 0; root.add(pcb);
  const compM = [new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: .5 }), new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: .9, roughness: .3 }), new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: .5 })];
  for (let i = 0; i < 26; i++) {
    const x = rnd(-2.9, 2.9), z = rnd(-2.9, 2.9); if (Math.abs(x) < 1.8 && Math.abs(z) < 1.8) continue;
    const w = rnd(.2, .6), d = rnd(.15, .5), hh = rnd(.08, .22);
    const m = rbox(w, hh, d, compM[i % 3], .02); m.position.set(x, .11 + hh / 2, z); root.add(m);
  }

  /* ---------- chip ---------- */
  const sub = rbox(2.6, 0.16, 2.6, new THREE.MeshStandardMaterial({ color: 0x1f5136, roughness: .5 }), .03); sub.position.y = 0.19; root.add(sub);
  const gold = new THREE.MeshStandardMaterial({ color: 0xd4a84a, metalness: 1, roughness: .3 });
  for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 14; i++) {
    const p = (i - 6.5) * 0.17;
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.22), gold); a.position.set(p, 0.13, s * 1.38); root.add(a);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.07), gold); b.position.set(s * 1.38, 0.13, p); root.add(b);
  }
  const lidM = new THREE.MeshPhysicalMaterial({ color: 0xc9ced6, metalness: .85, roughness: .28, emissive: new THREE.Color(0xff4a12), emissiveIntensity: .6, clearcoat: .3 });
  const lid = rbox(1.9, 0.16, 1.9, lidM, .04); lid.position.y = 0.35; root.add(lid);
  const glowT = tex(256, 256, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, "rgba(255,120,40,.95)"); r.addColorStop(.45, "rgba(255,80,20,.45)"); r.addColorStop(1, "rgba(255,60,10,0)"); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), new THREE.MeshBasicMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = 0.45; root.add(glow);

  /* ---------- polymer composite film (my research) ---------- */
  const FILM_Y0 = 2.0, FT = 0.34;
  const film = new THREE.Group(); root.add(film);
  const filmM = new THREE.MeshPhysicalMaterial({ color: 0xd8e9ff, roughness: .12, transmission: .82, thickness: .4, ior: 1.42, clearcoat: 1, clearcoatRoughness: .1, transparent: true, opacity: .96 });
  const slab = rbox(3.3, FT, 3.3, filmM, .06); film.add(slab);
  const edgeM = new THREE.MeshBasicMaterial({ color: 0x5fa0ff, transparent: true, opacity: .55 });
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(3.3, FT, 3.3)), new THREE.LineBasicMaterial({ color: 0x4d8ef5, transparent: true, opacity: .5 }));
  film.add(edge);
  // vertically aligned 2D platelets: through-plane heat paths
  const plateM = new THREE.MeshStandardMaterial({ color: 0x1e2533, metalness: .3, roughness: .35 });
  const N = 13, plates = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, FT * 0.86, 0.22), plateM, N * N);
  const o = new THREE.Object3D(); let k = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    o.position.set(-1.45 + i * (2.9 / (N - 1)) + rnd(-.04, .04), rnd(-.02, .02), -1.45 + j * (2.9 / (N - 1)) + rnd(-.04, .04));
    o.rotation.set(rnd(-.08, .08), rnd(0, Math.PI), rnd(-.08, .08)); o.updateMatrix(); plates.setMatrixAt(k++, o.matrix);
  }
  film.add(plates); void edgeM;

  /* ---------- heat sink ---------- */
  const SINK_Y0 = 3.9;
  const sink = new THREE.Group(); root.add(sink);
  const brushed = tex(512, 512, (g, w, h) => { g.fillStyle = "#8a8a8a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 2200; i++) { g.strokeStyle = `rgba(${Math.random() < .5 ? "255,255,255" : "0,0,0"},${rnd(.03, .09)})`; g.lineWidth = rnd(.5, 1.4); const y = rnd(0, h); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + rnd(-2, 2)); g.stroke(); } }, false);
  const alu = new THREE.MeshPhysicalMaterial({ color: 0xd9dee5, metalness: .9, roughness: .3, roughnessMap: brushed, clearcoat: .2 });
  const base = rbox(3.6, 0.3, 3.6, alu, .04); sink.add(base);
  const FN = 11;
  for (let i = 0; i < FN; i++) { const f = rbox(0.09, 1.9, 3.6, alu, .03); f.position.set(-1.75 + i * (3.5 / (FN - 1)), 1.1, 0); sink.add(f); }

  /* ---------- heat arrows ---------- */
  const arrowGeo = (() => { const g = new THREE.Group(); return g; })();
  void arrowGeo;
  const arrows = [];
  const mkArrow = () => {
    const m = new THREE.MeshStandardMaterial({ color: 0xff6a2a, emissive: 0xff4010, emissiveIntensity: .9, transparent: true, opacity: .9, roughness: .4, depthWrite: false });
    const g = new THREE.Group();
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.42, 16), m); s.position.y = 0.21; g.add(s);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.26, 20), m); c.position.y = 0.55; g.add(c);
    g.userData.m = m; return g;
  };
  [[-0.7, 0], [0, 0], [0.7, 0]].forEach(([x], i) => { const a = mkArrow(); a.position.x = x; a.userData.ph = i * 0.33; a.userData.lane = 0; root.add(a); arrows.push(a); });
  [[-0.8, 0], [0, 0], [0.8, 0]].forEach(([x], i) => { const a = mkArrow(); a.position.x = x; a.userData.ph = i * 0.33 + .15; a.userData.lane = 1; root.add(a); arrows.push(a); });
  // rising heat above sink
  const puffT = tex(128, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, "rgba(255,140,70,.55)"); r.addColorStop(1, "rgba(255,140,70,0)"); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const puffs = [];
  for (let i = 0; i < 14; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, transparent: true, depthWrite: false })); sp.userData.ph = Math.random(); sp.userData.x = rnd(-1.5, 1.5); sp.userData.z = rnd(-1.2, 1.2); root.add(sp); puffs.push(sp); }

  /* ---------- floor shadow ---------- */
  const shT = tex(256, 256, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, "rgba(10,25,60,.35)"); r.addColorStop(.6, "rgba(10,25,60,.12)"); r.addColorStop(1, "rgba(10,25,60,0)"); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ map: shT, transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = -0.14; root.add(sh);

  root.rotation.y = -0.62;

  /* ---------- labels ---------- */
  const wrap = canvas.parentElement;
  const labels = [...wrap.querySelectorAll(".zl")];
  const anchor = { sink: new THREE.Vector3(), film: new THREE.Vector3(), chip: new THREE.Vector3() };
  const v = new THREE.Vector3();

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const dist = w / h < 0.85 ? 23 : 19;
    camera.position.set(0, 10.5, dist); camera.lookAt(0, 2.35, 0); camera.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(canvas); size();

  let vis = true;
  new IntersectionObserver((e) => { vis = e[0].isIntersecting; }, { rootMargin: "120px" }).observe(canvas);
  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    if (!vis) return;
    const t = clock.getElapsedTime();
    const ex = 0.5 + 0.5 * Math.sin(t * 0.7);           // gentle explode / close
    film.position.y = FILM_Y0 + ex * 0.25;
    sink.position.y = SINK_Y0 + ex * 0.55;
    const heat = 0.55 + 0.45 * Math.sin(t * 2.1);
    lidM.emissiveIntensity = 0.35 + heat * 0.7; glow.material.opacity = 0.55 + heat * 0.45;
    arrows.forEach((a) => {
      const p = (t * 0.55 + a.userData.ph) % 1;
      const y0 = a.userData.lane ? film.position.y + FT / 2 + 0.02 : 0.46;
      const y1 = a.userData.lane ? sink.position.y - 0.15 - 0.8 : film.position.y - FT / 2 - 0.8;
      a.position.y = y0 + (y1 - y0 + 0.1) * p;
      const op = Math.sin(Math.PI * p);
      a.userData.m.opacity = op * 0.95; a.scale.setScalar(0.75 + 0.25 * op);
    });
    puffs.forEach((s) => {
      const p = (t * 0.22 + s.userData.ph) % 1;
      s.position.set(s.userData.x + Math.sin(t + s.userData.ph * 9) * .15, sink.position.y + 2.1 + p * 2.2, s.userData.z);
      s.scale.setScalar(0.6 + p * 1.6); s.material.opacity = Math.sin(Math.PI * p) * .8;
    });
    renderer.render(scene, camera);
    // labels
    anchor.sink.set(1.8, sink.position.y + 1.4, 0); anchor.film.set(1.7, film.position.y, 0.3); anchor.chip.set(1.1, 0.35, 0.4);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    labels.forEach((l) => {
      v.copy(anchor[l.dataset.a]); root.localToWorld(v); v.project(camera);
      let x = (v.x * .5 + .5) * W - (l.classList.contains('zl--l') ? l.offsetWidth + 8 : 0); x = Math.max(6, Math.min(W - l.offsetWidth - 10, x)); l.style.transform = `translate(${x}px,${(-v.y * .5 + .5) * H}px)`;
    });
  }
  frame();
}

document.querySelectorAll("canvas[data-scene='stack']").forEach(init);
