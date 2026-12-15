(function(){
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- scroll progress + solid nav + active link ---- */
  var bar = document.getElementById("progress"), nav = document.getElementById("nav");
  var links = Array.prototype.slice.call(document.querySelectorAll(".nav__links a[href^='#']"));
  var sections = links.map(function(a){ return document.querySelector(a.getAttribute("href")); });
  function onScroll(){
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
    nav.classList.toggle("is-solid", h.scrollTop > 40);
    var cur = -1;
    sections.forEach(function(s,i){ if (s && s.getBoundingClientRect().top < 140) cur = i; });
    links.forEach(function(a,i){ a.classList.toggle("is-active", i === cur); });
  }
  window.addEventListener("scroll", onScroll, {passive:true}); onScroll();

  /* ---- mobile menu ---- */
  var tog = document.getElementById("navToggle"), menu = document.getElementById("navLinks");
  tog.addEventListener("click", function(){ menu.classList.toggle("is-open"); });
  menu.addEventListener("click", function(e){ if (e.target.tagName === "A") menu.classList.remove("is-open"); });

  /* ---- reveal on scroll + stat count-up ---- */
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function(es){
    es.forEach(function(e){ if (e.isIntersecting){ e.target.classList.add("is-in"); io.unobserve(e.target); } });
  }, {threshold:.12}) : null;
  document.querySelectorAll(".reveal").forEach(function(el){ io ? io.observe(el) : el.classList.add("is-in"); });

  function countUp(el){
    var end = +el.dataset.count, suf = el.dataset.suffix || "", t0 = null, dur = 1400;
    if (reduce || !end){ return; }
    function step(t){ if(!t0) t0 = t; var p = Math.min((t - t0)/dur, 1), v = Math.round(end * (1 - Math.pow(1-p, 3)));
      el.textContent = v.toLocaleString("en-US") + suf; if (p < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  document.querySelectorAll(".stat__num").forEach(function(el){
    el.textContent = (+el.dataset.count).toLocaleString("en-US") + (el.dataset.suffix || "");
    countUp(el);
  });

  /* ---- publication search & filters ---- */
  var q = document.getElementById("pubSearch");
  if (q) (function(){
  var pubs = Array.prototype.slice.call(document.querySelectorAll(".pub"));
  var groups = Array.prototype.slice.call(document.querySelectorAll(".ygroup"));
  var countEl = document.getElementById("pubCount"), mode = "all";
  var more = document.getElementById("pubMore"), CAP = 10, expanded = !more;
  pubs.forEach(function(p){ p._txt = p.textContent.toLowerCase(); });
  function apply(){
    var s = (q.value || "").trim().toLowerCase(), shown = 0;
    pubs.forEach(function(p){
      var ok = (!s || p._txt.indexOf(s) > -1) &&
        (mode === "all" || (mode === "first" && p.dataset.first === "true") ||
         (mode === "co" && p.dataset.first !== "true") || (mode === "review" && p.dataset.type === "review"));
      p.classList.toggle("is-hidden", !ok); if (ok) shown++;
    });
    var capping = !expanded && !s && mode === "all", k = 0;
    pubs.forEach(function(p){ var cap = false; if (!p.classList.contains("is-hidden")) { k++; cap = capping && k > CAP; } p.classList.toggle("is-capped", cap); });
    if (more){ more.hidden = !capping || shown <= CAP; more.textContent = "Show all " + shown + " publications"; }
    groups.forEach(function(g){
      var n = g.querySelectorAll(".pub:not(.is-hidden)").length, vis = g.querySelectorAll(".pub:not(.is-hidden):not(.is-capped)").length;
      g.classList.toggle("is-hidden", vis === 0);
      g.querySelector(".ygroup__n").textContent = n;
    });
    countEl.textContent = "Showing " + (capping && shown > CAP ? CAP : shown) + " of " + pubs.length + " publications";
  }
  if (more) more.addEventListener("click", function(){ expanded = true; apply(); });
  q.addEventListener("input", apply);
  document.querySelectorAll(".filter").forEach(function(b){
    b.addEventListener("click", function(){
      document.querySelectorAll(".filter").forEach(function(x){ x.classList.remove("is-on"); });
      b.classList.add("is-on"); mode = b.dataset.f; apply();
    });
  });
  apply();
  })();

  /* ---- Selected work carousel: 3 visible, moves one card at a time ---- */
  var car = document.getElementById("featCarousel");
  if (car){
    var view = car.querySelector(".car__view"), ctrack = car.querySelector(".car__track");
    var cards = Array.prototype.slice.call(ctrack.children), total = cards.length;
    var dotsBox = car.querySelector(".car__dots"), idx = 0, timer = null, hover = false;
    function perView(){ return window.innerWidth <= 640 ? 1 : (window.innerWidth <= 1000 ? 2 : 3); }
    function maxIdx(){ return Math.max(0, total - perView()); }
    function buildDots(){
      dotsBox.innerHTML = "";
      for (var i = 0; i <= maxIdx(); i++){ var d = document.createElement("button"); d.type = "button"; d.setAttribute("aria-label", "Go to card " + (i + 1)); (function(k){ d.addEventListener("click", function(){ go(k); restart(); }); })(i); dotsBox.appendChild(d); }
    }
    function go(i){
      var m = maxIdx(); idx = i > m ? 0 : (i < 0 ? m : i);
      var step = cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : 0;
      ctrack.style.transform = "translateX(" + (-idx * step) + "px)";
      Array.prototype.forEach.call(dotsBox.children, function(d, k){ d.classList.toggle("is-on", k === idx); });
    }
    function restart(){ clearInterval(timer); if (!reduce) timer = setInterval(function(){ if (!hover && !document.hidden) go(idx + 1); }, 4500); }
    car.querySelector(".car__prev").addEventListener("click", function(){ go(idx - 1); restart(); });
    car.querySelector(".car__next").addEventListener("click", function(){ go(idx + 1); restart(); });
    car.addEventListener("mouseenter", function(){ hover = true; });
    car.addEventListener("mouseleave", function(){ hover = false; });
    var sx = null;
    view.addEventListener("touchstart", function(e){ sx = e.touches[0].clientX; }, {passive:true});
    view.addEventListener("touchend", function(e){ if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40){ go(idx + (dx < 0 ? 1 : -1)); restart(); } sx = null; });
    window.addEventListener("resize", function(){ buildDots(); go(Math.min(idx, maxIdx())); });
    buildDots(); go(0); restart();
  }

  /* ---- figure strip: auto-scroll + arrows; lightbox with prev/next ---- */
  var hl = document.querySelector(".hl");
  if (hl){
    var track = hl.querySelector(".hl__track");
    var items = Array.prototype.slice.call(hl.querySelectorAll(".hl__item"));
    var half = function(){ return track.scrollWidth / 2; };
    var paused = false, resumeAt = 0, last = 0, SPEED = 0.035; // px per ms
    function wrap(){ var h = half(); if (hl.scrollLeft >= h) hl.scrollLeft -= h; else if (hl.scrollLeft < 1) hl.scrollLeft += h; }
    function tick(t){
      var dt = last ? Math.min(t - last, 50) : 0; last = t;
      if (!reduce && !paused && t > resumeAt){ hl.scrollLeft += SPEED * dt; if (hl.scrollLeft >= half()) hl.scrollLeft -= half(); }
      requestAnimationFrame(tick);
    }
    hl.scrollLeft = 1; requestAnimationFrame(tick);
    hl.addEventListener("mouseenter", function(){ paused = true; });
    hl.addEventListener("mouseleave", function(){ paused = false; });
    hl.addEventListener("touchstart", function(){ resumeAt = performance.now() + 4000; }, {passive:true});
    function step(dir){
      wrap();
      if (dir < 0 && hl.scrollLeft < items[0].offsetWidth + 20) hl.scrollLeft += half();
      var x = hl.scrollLeft, target = null, mid = items[0].offsetLeft;
      var lefts = items.map(function(it){ return it.offsetLeft - mid; });
      if (dir > 0){ for (var i = 0; i < lefts.length; i++) if (lefts[i] > x + 5){ target = lefts[i]; break; } }
      else { for (var k = lefts.length - 1; k >= 0; k--) if (lefts[k] < x - 5){ target = lefts[k]; break; } }
      if (target === null) target = x + dir * items[0].offsetWidth;
      resumeAt = performance.now() + 5000;            // hold still a moment after a click
      hl.scrollTo({ left: target, behavior: reduce ? "auto" : "smooth" });
    }
    document.querySelector(".hl__nav--prev").addEventListener("click", function(){ step(-1); });
    document.querySelector(".hl__nav--next").addEventListener("click", function(){ step(1); });
  }

  var lb = document.getElementById("lightbox");
  if (lb){
    var lbImg = lb.querySelector("img"), lbCap = lb.querySelector(".lightbox__cap"), lbLinks = lb.querySelector(".lightbox__links");
    var btns = Array.prototype.slice.call(document.querySelectorAll(".hl__btn"));
    var n = btns.length / 2, cur = 0;                 // strip content is duplicated for looping
    function show(i){
      cur = (i + n) % n; var b = btns[cur];
      lbImg.src = b.dataset.full; lbImg.alt = b.dataset.cap; lbCap.textContent = b.dataset.cap + "  (" + (cur + 1) + " / " + n + ")";
      lbLinks.innerHTML = "";
      (b.dataset.papers || "").split(";;").filter(Boolean).forEach(function(x){
        var p = x.split("|"), a = document.createElement("a");
        a.href = p[1]; a.target = "_blank"; a.rel = "noopener"; a.className = "btn btn--grad"; a.textContent = "Read the paper: " + p[0] + " ↗";
        lbLinks.appendChild(a);
      });
      lb.hidden = false;
    }
    btns.forEach(function(b, i){ b.addEventListener("click", function(){ show(i % n); }); });
    function closeLb(){ lb.hidden = true; lbImg.src = ""; }
    lb.querySelector(".lb__nav--prev").addEventListener("click", function(e){ e.stopPropagation(); show(cur - 1); });
    lb.querySelector(".lb__nav--next").addEventListener("click", function(e){ e.stopPropagation(); show(cur + 1); });
    lb.addEventListener("click", function(e){ if (e.target !== lbImg && !e.target.closest(".lightbox__links a") && !e.target.closest(".lb__nav")) closeLb(); });
    document.addEventListener("keydown", function(e){
      if (lb.hidden) return;
      if (e.key === "Escape") closeLb();
      else if (e.key === "ArrowLeft") show(cur - 1);
      else if (e.key === "ArrowRight") show(cur + 1);
    });
  }

  /* ---- hero background: filler alignment + heat flow + EM wave absorption ----
     Flakes start randomly oriented and rotate into in-plane alignment (like
     stretching / casting), heat pulses travel along the aligned flakes
     (orange = hot, teal = cool), and EM waves enter from the left and fade
     out as they are absorbed. */
  var cv = document.querySelector(".net");
  if (!cv) return;
  var ctx = cv.getContext("2d"), W, H, dpr = Math.min(window.devicePixelRatio || 1, 2);
  var flakes = [], pulses = [], t0 = performance.now(), running = true, CYCLE = 20000;
  function rnd(a, b){ return a + Math.random() * (b - a); }
  function size(){
    var r = cv.getBoundingClientRect(); W = r.width; H = r.height;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr,0,0,dpr,0,0);
    var rows = Math.max(3, Math.round(H / 80)), n = Math.min(55, Math.round(W * H / 18000));
    flakes = [];
    for (var i = 0; i < n; i++){
      var row = i % rows;
      flakes.push({
        x: rnd(0, W), y: (row + .5) * H / rows + rnd(-14, 14),
        len: rnd(16, 34), th: rnd(3, 5), a0: rnd(-Math.PI/2, Math.PI/2),
        drift: rnd(.03, .1), wob: rnd(0, 6.28), hex: Math.random() < .35
      });
    }
    pulses = [];
    for (var k = 0; k < Math.round(rows * 1.2); k++) pulses.push({ row: k % rows, x: rnd(-W, W), v: rnd(.5, 1), rows: rows });
  }
  function ease(x){ return x < .5 ? 4*x*x*x : 1 - Math.pow(-2*x + 2, 3) / 2; }
  // alignment order: 0 = random, 1 = fully aligned. Rises, holds, relaxes.
  function order(ms){
    var p = (ms % CYCLE) / CYCLE;
    if (p < .35) return ease(p / .35);
    if (p < .8) return 1;
    return 1 - ease((p - .8) / .2) * .85;
  }
  function draw(now){
    var ms = now - t0, S = reduce ? 1 : order(ms);
    ctx.clearRect(0, 0, W, H);

    // 1) EM waves: enter left, attenuate to the right (absorption)
    var waves = [ {y:.22, c:"76,194,255", k:.018, sp:.0016}, {y:.55, c:"106,92,255", k:.014, sp:.0012}, {y:.84, c:"76,194,255", k:.022, sp:.0019} ];
    waves.forEach(function(w){
      ctx.beginPath();
      for (var x = 0; x <= W; x += 6){
        var att = Math.exp(-3.2 * x / W);                 // absorbed through the "material"
        var y = w.y * H + Math.sin(x * w.k - ms * w.sp) * 18 * att;
        x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      var g = ctx.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, "rgba(" + w.c + ",.28)"); g.addColorStop(.6, "rgba(" + w.c + ",.06)"); g.addColorStop(1, "rgba(" + w.c + ",0)");
      ctx.strokeStyle = g; ctx.lineWidth = 1.2; ctx.stroke();
    });

    // 2) filler flakes rotating into alignment
    for (var i = 0; i < flakes.length; i++){
      var f = flakes[i];
      if (!reduce){ f.x += f.drift; if (f.x - f.len > W) f.x = -f.len; }
      var ang = f.a0 * (1 - S) + Math.sin(ms * .0006 + f.wob) * .05 * (1 - S * .7);
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(ang);
      ctx.fillStyle = "rgba(170,195,225," + (.08 + .1 * S) + ")";
      if (f.hex){
        var r = f.th * 2.2; ctx.beginPath();
        for (var h = 0; h < 6; h++){ var q = h * Math.PI / 3; ctx[h ? "lineTo" : "moveTo"](Math.cos(q) * r * 1.6, Math.sin(q) * r * .55); }
        ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-f.len/2, -f.th/2, f.len, f.th, f.th/2) : ctx.rect(-f.len/2, -f.th/2, f.len, f.th); ctx.fill();
      }
      ctx.restore();
    }

    // 3) heat pulses: only run fast once flakes are aligned (percolating path)
    for (var j = 0; j < pulses.length; j++){
      var p = pulses[j], rowY = (p.row + .5) * H / p.rows;
      if (!reduce) p.x += p.v * (.2 + 1.1 * S);
      if (p.x > W + 20){ p.x = rnd(-160, -20); p.v = rnd(.5, 1); }
      var fx = Math.max(0, Math.min(1, p.x / W));
      var col = "rgba(" + Math.round(106 - 30 * fx) + "," + Math.round(92 + 102 * fx) + ",255,";   // indigo (hot) -> electric blue (cool)
      var y = rowY + Math.sin(p.x * .03 + j) * 6 * (1 - S);
      var grd = ctx.createRadialGradient(p.x, y, 0, p.x, y, 9);
      grd.addColorStop(0, col + (.12 + .22 * S) + ")"); grd.addColorStop(1, col + "0)");
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(p.x, y, 9, 0, 6.283); ctx.fill();
      ctx.fillStyle = col + ".55)"; ctx.beginPath(); ctx.arc(p.x, y, 1.4, 0, 6.283); ctx.fill();
    }
    if (running && !reduce) requestAnimationFrame(draw);
  }
  size(); requestAnimationFrame(draw);
  window.addEventListener("resize", function(){ size(); if (reduce) requestAnimationFrame(draw); });
  if ("IntersectionObserver" in window && !reduce){
    new IntersectionObserver(function(es){
      var v = es[0].isIntersecting;
      if (v && !running){ running = true; requestAnimationFrame(draw); } else if (!v) running = false;
    }).observe(cv);
  }
})();
