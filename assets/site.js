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
  var pubs = Array.prototype.slice.call(document.querySelectorAll(".pub"));
  var groups = Array.prototype.slice.call(document.querySelectorAll(".ygroup"));
  var q = document.getElementById("pubSearch"), countEl = document.getElementById("pubCount"), mode = "all";
  var more = document.getElementById("pubMore"), CAP = 10, expanded = false;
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
    more.hidden = !capping || shown <= CAP;
    more.textContent = "Show all " + shown + " publications";
    groups.forEach(function(g){
      var n = g.querySelectorAll(".pub:not(.is-hidden)").length, vis = g.querySelectorAll(".pub:not(.is-hidden):not(.is-capped)").length;
      g.classList.toggle("is-hidden", vis === 0);
      g.querySelector(".ygroup__n").textContent = n;
    });
    countEl.textContent = "Showing " + (capping && shown > CAP ? CAP : shown) + " of " + pubs.length + " publications";
  }
  more.addEventListener("click", function(){ expanded = true; apply(); });
  q.addEventListener("input", apply);
  document.querySelectorAll(".filter").forEach(function(b){
    b.addEventListener("click", function(){
      document.querySelectorAll(".filter").forEach(function(x){ x.classList.remove("is-on"); });
      b.classList.add("is-on"); mode = b.dataset.f; apply();
    });
  });
  apply();

  /* ---- hero particle network (teal = waves, orange = heat) ---- */
  var cv = document.getElementById("net");
  if (!cv || reduce) return;
  var ctx = cv.getContext("2d"), W, H, dpr = Math.min(window.devicePixelRatio || 1, 2), pts = [], running = true;
  function size(){
    var r = cv.getBoundingClientRect(); W = r.width; H = r.height;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr,0,0,dpr,0,0);
    var n = Math.min(90, Math.round(W * H / 14000)); pts = [];
    for (var i = 0; i < n; i++) pts.push({x:Math.random()*W, y:Math.random()*H, vx:(Math.random()-.5)*.35, vy:(Math.random()-.5)*.35, c: Math.random() < .25 ? "255,138,61" : (Math.random() < .5 ? "20,200,212" : "139,124,246")});
  }
  function frame(){
    if (!running) return;
    ctx.clearRect(0,0,W,H);
    for (var i = 0; i < pts.length; i++){
      var p = pts[i]; p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1;
      for (var j = i+1; j < pts.length; j++){
        var q2 = pts[j], dx = p.x-q2.x, dy = p.y-q2.y, d = dx*dx+dy*dy;
        if (d < 15000){ ctx.strokeStyle = "rgba(120,170,210," + (0.16*(1-d/15000)) + ")"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(q2.x,q2.y); ctx.stroke(); }
      }
      ctx.fillStyle = "rgba(" + p.c + ",.85)"; ctx.beginPath(); ctx.arc(p.x,p.y,1.8,0,6.283); ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  size(); frame();
  window.addEventListener("resize", size);
  new IntersectionObserver(function(es){ var v = es[0].isIntersecting; if (v && !running){ running = true; frame(); } else if (!v) running = false; }).observe(cv);
})();
