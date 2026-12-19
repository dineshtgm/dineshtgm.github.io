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
        (mode === "all" || (mode === "review" && p.dataset.type === "review") ||
         (mode === "article" && p.dataset.type !== "review"));
      p.classList.toggle("is-hidden", !ok); if (ok) shown++;
    });
    var capping = !expanded && !s && mode === "all", k = 0;
    pubs.forEach(function(p){ var cap = false; if (!p.classList.contains("is-hidden")) { k++; cap = capping && k > CAP; } p.classList.toggle("is-capped", cap); });
    if (more){ more.hidden = !capping || shown <= CAP; more.textContent = "Show all " + shown + " publications"; }
    groups.forEach(function(g){
      var n = g.querySelectorAll(".pub:not(.is-hidden)").length, vis = g.querySelectorAll(".pub:not(.is-hidden):not(.is-capped)").length;
      g.classList.toggle("is-hidden", vis === 0);
      
    });
    countEl.textContent = "Showing " + (capping && shown > CAP ? CAP : shown) + " of " + pubs.length + " publications";
  }
  if (more) more.addEventListener("click", function(){ expanded = true; apply(); });
  q.addEventListener("input", apply);
  try { var qq = new URLSearchParams(location.search).get("q"); if (qq){ q.value = qq; expanded = true; setTimeout(function(){ var t=document.getElementById("all"); if(t) t.scrollIntoView({block:"start"}); }, 60); } } catch(e){}
  document.querySelectorAll(".filter").forEach(function(b){
    b.addEventListener("click", function(){
      document.querySelectorAll(".filter").forEach(function(x){ x.classList.remove("is-on"); });
      b.classList.add("is-on"); mode = b.dataset.f; apply();
    });
  });
  apply();

  /* jump to a year: clear filters if they hide it, scroll, briefly highlight */
  document.querySelectorAll(".years__btn").forEach(function(a){
    a.addEventListener("click", function(e){
      e.preventDefault();
      var g = document.getElementById("year-" + a.dataset.year); if (!g) return;
      if (g.classList.contains("is-hidden") || g.querySelector(".pub.is-capped")){
        q.value = ""; mode = "all"; if (more) expanded = true;
        document.querySelectorAll(".filter").forEach(function(x){ x.classList.toggle("is-on", x.dataset.f === "all"); });
        apply();
      }
      document.querySelectorAll(".years__btn").forEach(function(x){ x.classList.toggle("is-on", x === a); });
      g.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      history.replaceState(null, "", "#year-" + a.dataset.year);
      g.classList.add("is-flash"); setTimeout(function(){ g.classList.remove("is-flash"); }, 1600);
    });
  });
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
    var paused = false, resumeAt = 0, last = 0, pos = 1, SPEED = 0.035; // px per ms
    function wrap(){ var h = half(); if (hl.scrollLeft >= h) hl.scrollLeft -= h; else if (hl.scrollLeft < 1) hl.scrollLeft += h; }
    function tick(t){
      var dt = last ? Math.min(t - last, 50) : 0; last = t;
      if (!reduce && !paused && t > resumeAt){
        // keep our own fractional position: scrollLeft rounds to whole pixels on many screens,
        // so adding <1 px per frame directly would never move the strip
        if (Math.abs(hl.scrollLeft - pos) > 2) pos = hl.scrollLeft;   // user scrolled or clicked an arrow
        pos += SPEED * dt; if (pos >= half()) pos -= half();
        hl.scrollLeft = pos;
      }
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

  /* ---- hero background: rotating 3D thermally conductive network ----
     Nodes = filler particles, bonds = conductive pathways. The network turns
     slowly in 3D; nodes pulse from indigo to electric blue like heat passing. */
  var cv = document.querySelector(".net");
  if (!cv) return;
  var ctx = cv.getContext("2d"), W, H, dpr = Math.min(window.devicePixelRatio || 1, 2);
  var nodes = [], bonds = [], running = true, SPIN = 0.00015;       // radians per ms
  function rnd(a, b){ return a + Math.random() * (b - a); }
  function build(){
    var r = cv.getBoundingClientRect(); W = r.width; H = r.height;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr,0,0,dpr,0,0);
    var n = Math.round(Math.min(90, Math.max(40, W * H / 9000)));
    nodes = []; bonds = [];
    for (var i = 0; i < n; i++) nodes.push([rnd(-1,1), rnd(-1,1), rnd(-1,1), rnd(0,6.28)]);
    for (var a = 0; a < n; a++) for (var b = a + 1; b < n; b++){
      var d = Math.hypot(nodes[a][0]-nodes[b][0], nodes[a][1]-nodes[b][1], nodes[a][2]-nodes[b][2]);
      if (d < 0.5) bonds.push([a, b]);
    }
  }
  function col(t, a){ return "rgba(" + Math.round(106 - 30*t) + "," + Math.round(92 + 102*t) + ",255," + a + ")"; }
  function draw(t){
    ctx.clearRect(0, 0, W, H);
    var ang = t * SPIN, ca = Math.cos(ang), sa = Math.sin(ang);
    // same scale on both axes so the network never looks squeezed; short headers just show a window of it
    var cx = W > 900 ? W * 0.68 : W * 0.5, sx = Math.min(W * 0.32, 460), sy = sx;
    var P = nodes.map(function(n){
      var x = n[0]*ca - n[2]*sa, z = n[0]*sa + n[2]*ca, f = 1.6 / (2.6 + z);
      return [cx + x * sx * f, H * 0.5 + n[1] * sy * f, z, n[3]];
    });
    ctx.lineWidth = 1;
    for (var k = 0; k < bonds.length; k++){
      var p = P[bonds[k][0]], q = P[bonds[k][1]], depth = 1 - (p[2] + q[2] + 2) / 4;
      ctx.strokeStyle = "rgba(76,194,255," + (0.05 + 0.09 * depth) + ")";
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
    }
    for (var i = 0; i < P.length; i++){
      var pt = P[i], pulse = 0.5 + 0.5 * Math.sin(t * 0.0015 + pt[3]), near = 1 - (pt[2] + 1) / 2;
      ctx.fillStyle = col(pulse, 0.25 + 0.3 * near);
      ctx.beginPath(); ctx.arc(pt[0], pt[1], 1.6 + 1.2 * near, 0, 6.283); ctx.fill();
    }
    if (running && !reduce) requestAnimationFrame(draw);
  }
  build(); requestAnimationFrame(draw);
  window.addEventListener("resize", function(){ build(); if (reduce) requestAnimationFrame(draw); });
  if ("IntersectionObserver" in window && !reduce){
    new IntersectionObserver(function(es){
      var v = es[0].isIntersecting;
      if (v && !running){ running = true; requestAnimationFrame(draw); } else if (!v) running = false;
    }).observe(cv);
  }
})();

/* contact form (Web3Forms) */
(function(){
  var f=document.getElementById("cform"); if(!f) return;
  var st=document.getElementById("cformStatus"), b=f.querySelector("button[type=submit]");
  f.addEventListener("submit",function(e){
    e.preventDefault();
    var cap=f.querySelector("[name=h-captcha-response]");
    if(!cap||!cap.value){st.className="cform__status err"; st.textContent="Please complete the \"I am human\" check first."; return;}
    var d=new FormData(f), t=d.get("topic");
    if(t) d.set("subject","Website: "+t);
    b.disabled=true; st.className="cform__status"; st.textContent="Sending…";
    fetch(f.action,{method:"POST",body:d,headers:{Accept:"application/json"}})
      .then(function(r){return r.json();})
      .then(function(r){
        if(r.success){f.reset(); if(window.hcaptcha)try{hcaptcha.reset();}catch(x){} st.className="cform__status ok"; st.textContent="Thank you! Your message has been sent. I'll reply soon.";}
        else throw new Error(r.message||"Error");
      })
      .catch(function(){st.className="cform__status err"; st.innerHTML="Sorry, the message could not be sent. Please email me directly at <a href=\"mailto:"+(f.dataset.mail||"dineshtgm@gmail.com")+"\">dineshtgm@gmail.com</a>.";})
      .finally(function(){b.disabled=false;});
  });
})();

/* ---------- quick-help assistant ---------- */
(function(){
  var qa = document.getElementById("qa"); if (!qa) return;
  var base = qa.dataset.base.replace(/\/$/, "");
  var fab = document.getElementById("qaFab"), panel = document.getElementById("qaPanel"), body = document.getElementById("qaBody");
  var OPTIONS = [
    { i:"📄", t:"Latest papers",                 a:"Here are Dinesh's newest papers, freshest first. 📚",                                   u:"/publications/#year-2026" },
    { i:"📥", t:"Get a paper PDF",               a:"Easy! Find the paper and press <b>Request PDF</b> under it. Dinesh usually replies within 12 hours. ✉️", u:"/publications/#all" },
    { i:"🔬", t:"Research areas",                a:"Here's what he works on: heat-conducting and EMI-absorbing polymer composites.",       u:"/research/" },
    { i:"💰", t:"Funded projects",               a:"Here are his NRF grant as PI and the projects he works on.",                          u:"/#funding" },
    { i:"💼", t:"Experience & education",        a:"Here's his research path, education and awards.",                                      u:"/experience/" },
    { i:"📝", t:"Editorial & reviewing",         a:"Here are his editorial roles, peer reviewing and talks.",                              u:"/service/" },
    { i:"🤝", t:"Collaborate or contact",        a:"He'd love to hear from you! You can send him a message here. 💌",                      u:"/contact/" }
  ];

  var started = false;
  function scrollDown(){ body.scrollTop = body.scrollHeight; }
  var mini = (document.querySelector(".qa__face") || {}).outerHTML || "";
  function say(html, me){ var d = document.createElement("div"); d.className = "qa__msg" + (me ? " qa__msg--me" : ""); d.innerHTML = html;
    if (me){ body.appendChild(d); } else { var r = document.createElement("div"); r.className = "qa__row"; r.innerHTML = '<span class="qa__mini">' + mini + '</span>'; r.appendChild(d); body.appendChild(r); }
    scrollDown(); return d; }
  function typing(ms, then){ var t = document.createElement("div"); t.className = "qa__typing"; t.innerHTML = '<span class="qa__mini">' + mini + '</span><em>Maxi is typing</em><span></span><span></span><span></span>'; body.appendChild(t); scrollDown(); setTimeout(function(){ t.remove(); then(); }, ms); }
  function menu(){
    var w = document.createElement("div"); w.className = "qa__opts";
    OPTIONS.forEach(function(o){
      var b = document.createElement("button"); b.className = "qa__opt"; b.type = "button";
      b.innerHTML = "<i>" + o.i + "</i>" + o.t;
      b.addEventListener("click", function(){ choose(o, w); });
      w.appendChild(b);
    });
    body.appendChild(w); scrollDown();
  }
  function choose(o, w){
    w.remove(); say(o.t, true);
    typing(600, function(){
      say(o.a);
      var a = document.createElement("a"); a.className = "qa__opt qa__go"; a.href = base + o.u; a.innerHTML = "<i>🐾</i>Take me there";
      var back = document.createElement("button"); back.className = "qa__opt"; back.type = "button"; back.innerHTML = "<i>↺</i>Something else";
      back.addEventListener("click", function(){ box.remove(); say("Something else", true); typing(400, function(){ say("Sure! Where shall I take you next?"); menu(); }); });
      var box = document.createElement("div"); box.className = "qa__opts"; box.appendChild(a); box.appendChild(back);
      body.appendChild(box); scrollDown();
    });
  }
  function start(){
    if (started) return; started = true;
    typing(500, function(){
      say("Meow! 👋 I'm <b>Maxi</b>, Dr. Dinesh's personal assistant. He makes polymer composites that <b>conduct heat</b> and <b>absorb electromagnetic noise</b>.");
      typing(700, function(){ say("Tap a button below, or <b>type any question</b>, like “What is his research?” or “How can I get a PDF?” 🐾"); menu(); });
    });
  }
  function open(){ panel.hidden = false; qa.classList.add("is-open"); fab.setAttribute("aria-expanded","true"); start(); }
  function close(){ panel.hidden = true; qa.classList.remove("is-open"); fab.setAttribute("aria-expanded","false"); }
  fab.addEventListener("click", function(){ panel.hidden ? open() : close(); });
  var sf = document.getElementById("qaSearch");
  var KB = {}; try { KB = JSON.parse(document.getElementById("qaKB").textContent); } catch(e){}
  function strip(h){ return String(h||"").replace(/<[^>]+>/g,""); }
  function esc(s){ return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];}); }
  function stat(lbl){ var s=(KB.p&&KB.p.stats||[]).filter(function(x){return x.label===lbl;})[0]; return s? (s.value+(s.suffix||"")) : "?"; }
  function link(u,t){ return '<a class="qa__lnk" href="'+base+u+'">'+t+' →</a>'; }
  function pubLine(x){ return '<li><a href="'+esc(x.link||(base+"/publications/#all"))+'" target="_blank" rel="noopener">'+esc(x.title)+'</a> <span>'+esc(x.journal)+' ('+x.year+')</span></li>'; }
  var STOP = "the a an of and or for to in on with his her he is are was were what which who how about me tell show give any some does do can you your i my it this that there please paper papers publication publications article articles work works on".split(" ");
  function findPubs(q){
    var words = q.toLowerCase().replace(/[^a-z0-9가-힣\s\-]/g," ").split(/\s+/).filter(function(w){ return w.length>1 && STOP.indexOf(w)<0; });
    if (!words.length) return [];
    return (KB.pubs||[]).map(function(x){ var t=(x.title+" "+x.journal+" "+(x.authors||"")).toLowerCase(), s=0; words.forEach(function(w){ if (t.indexOf(w)>-1) s++; }); return {x:x,s:s,n:words.length}; })
      .filter(function(r){ return r.s>0 && r.s>=Math.ceil(r.n/2); }).sort(function(a,b){ return b.s-a.s || b.x.year-a.x.year; }).map(function(r){ return r.x; });
  }
  var INTENTS = [
    { k:/^(hi|hello|hey|hii+|yo|good (morning|afternoon|evening)|안녕|namaste|vanakkam)\b/i, r:function(){ return "Meow, hello! 😺 Ask me about Dinesh's research, papers, funding, or how to reach him."; } },
    { k:/thank|thx|고마|감사/i, r:function(){ return "You're welcome! 🐾 Anything else I can sniff out for you?"; } },
    { k:/\b(bye|goodbye|see you)\b/i, r:function(){ return "Bye-bye! 👋 Come back anytime. Purr."; } },
    { k:/who are you|your name|are you (a )?(bot|ai|real)|maxi/i, r:function(){ return "I'm <b>Maxi</b>, Dr. Dinesh's personal assistant cat, named after <b>MXene</b>, one of his favourite materials. 😸 I'm not a human or a full AI. I answer from what's on this site, and I pass anything else to Dinesh. 🐱"; } },
    { k:/(request|need|want|get|send|download|share|copy|access).{0,25}(pdf|paper|article|copy|full.?text)|\bpdf\b|full.?text|paywall/i, r:function(){ return "Easy! Open the paper in the list and press <b>Request PDF</b> under it. Dinesh gets your email and usually replies within 12 hours. ✉️<br>"+link("/publications/#all","Go to the paper list"); } },
    { k:/citation|cited|h.?index|i10|impact factor|scholar metric|how (well|much).*cited/i, r:function(){ return "From Google Scholar: <b>"+stat("Citations")+"</b> citations, <b>h-index "+stat("h-index")+"</b>, <b>i10-index "+stat("i10-index")+"</b>. Cumulative impact factor of his papers: <b>"+stat("Cumulative IF")+"</b>. 📈"; } },
    { k:/how many (paper|publication|article)|number of (paper|publication)|publication count|total (paper|publication)/i, r:function(){ var n=(KB.pubs||[]).length, f=(KB.pubs||[]).filter(function(x){return x.first_author;}).length; return "Dinesh has <b>"+n+"</b> journal publications on this site, <b>"+f+"</b> as first author. 📚<br>"+link("/publications/#all","See them all"); } },
    { k:/latest|recent|newest|new (paper|publication)|last paper/i, r:function(){ var l=(KB.pubs||[]).slice(0,3); return "His newest papers: <ul class=\"qa__list\">"+l.map(pubLine).join("")+"</ul>"+link("/publications/#all","Full list"); } },
    { k:/first.?author/i, r:function(){ var l=(KB.pubs||[]).filter(function(x){return x.first_author;}); return "He is first author on <b>"+l.length+"</b> papers. Recent ones:<ul class=\"qa__list\">"+l.slice(0,3).map(pubLine).join("")+"</ul>"; } },
    { k:/grant|fund|funding|nrf|keit|tipa|project|pi\b|principal investigator|연구비|과제/i, r:function(){ var g=(KB.grants||[]), pi=g[0]; return "Dinesh is <b>Principal Investigator</b> of an NRF grant ("+esc(pi.period)+"): <i>"+esc(pi.title)+"</i>. He also takes part in <b>"+(g.length-1)+"</b> more funded projects (KEIT, TIPA, NRF). 💰<br>"+link("/#funding","See funding"); } },
    { k:/collaborat|work together|joint|co.?author|partner|partnership/i, r:function(){ return "Dinesh is open to collaboration on thermal management, EMI shielding and polymer composites, including review papers and book chapters. 🤝 Send him a note:<br>"+link("/contact/","Contact Dinesh")+" or email <b>"+esc(KB.p.email)+"</b>"; } },
    { k:/student|intern|join (your|his) (lab|group)|phd position|supervis|hiring students|take students/i, r:function(){ return "Interested in working with Dinesh? 🎓 Send a short note with your background and interests:<br>"+link("/contact/","Contact Dinesh"); } },
    { k:/job|hire|hiring|position|vacanc|opening|recruit|industry|cv|resume|résumé/i, r:function(){ return "Dinesh is open to research roles in academia and industry. 💼 The best way is a short message with details:<br>"+link("/contact/","Contact Dinesh")+" · "+link("/experience/","His experience"); } },
    { k:/contact|email|e-mail|mail|reach|message|talk to|meet|call|phone/i, r:function(){ return "You can email Dinesh at <b>"+esc(KB.p.email)+"</b> or use the contact form. 💌<br>"+link("/contact/","Open contact page"); } },
    { k:/where|location|based|live|city|country|university|institut|affiliation|lab\b|hanyang/i, r:function(){ return "Dinesh is a <b>"+esc(KB.p.position)+"</b>. 📍"; } },
    { k:/education|degree|ph\.?d|doctor|study|studied|master|m\.?tech|b\.?tech|graduat|thesis|alma/i, r:function(){ var e=(KB.exp||[]).filter(function(x){return /Ph\.D|M\.Tech|B\.Tech/.test(x.role);}); return "His education 🎓<ul class=\"qa__list\">"+e.map(function(x){return "<li><b>"+esc(x.role)+"</b> <span>"+esc(x.place)+", "+esc(x.period)+"</span></li>";}).join("")+"</ul>"; } },
    { k:/experience|career|background|postdoc|teaching|worked/i, r:function(){ var e=(KB.exp||[]).slice(0,3); return "His path so far 💼<ul class=\"qa__list\">"+e.map(function(x){return "<li><b>"+esc(x.role)+"</b> <span>"+esc(x.place)+" ("+esc(x.period)+")</span></li>";}).join("")+"</ul>"+link("/experience/","Full experience"); } },
    { k:/award|prize|honou?r|recogni/i, r:function(){ var h=(KB.svc&&KB.svc.honours||[]); return "Awards 🏆<ul class=\"qa__list\">"+h.slice(0,4).map(function(x){return "<li>"+strip(x.text)+" <span>("+x.year+")</span></li>";}).join("")+"</ul>"+link("/service/","More"); } },
    { k:/editor|review(er|ing)?\b|peer.?review|journal service|guest editor|special issue/i, r:function(){ var e=(KB.svc&&KB.svc.editorial||[]); return "Editorial & reviewing 📝<ul class=\"qa__list\">"+e.map(function(x){return "<li>"+strip(x.text)+"</li>";}).join("")+"</ul>"+link("/service/","See service"); } },
    { k:/who is|about (him|dinesh)|dinesh|introduc|tell me about|bio\b|profile/i, r:function(){ return "<b>"+esc(KB.p.name)+", Ph.D.</b> is a materials scientist: "+esc(KB.p.position)+". He makes polymer composites that <b>conduct heat</b> and <b>absorb electromagnetic noise</b>, by arranging 2D fillers like MXene, graphene fluoride and boron nitride. 🧪<br>"+link("/research/","His research"); } },
    { k:/research|work on|working on|field|area|topic|focus|interest|specializ|expert/i, r:function(){ var a=(KB.areas||[]); return "Dinesh works on 🔬<ul class=\"qa__list\">"+a.map(function(x){return "<li><b>"+esc(x.title)+"</b> <span>"+esc(x.short)+"</span></li>";}).join("")+"</ul>"+link("/research/","Explore his research"); } },
    { k:/thermal|heat|conductiv|tim\b|heat sink|cooling/i, r:function(){ var a=(KB.areas||[]).filter(function(x){return /thermal/i.test(x.title);})[0]; var n=findPubs("thermal").length; return (a? esc(a.text)+" " : "")+"He has <b>"+n+"</b> papers on thermal conductivity. 🔥<br>"+link("/publications/?q=thermal#all","See them"); } },
    { k:/emi|electromagnetic|shield|interference|5g|microwave|absorb/i, r:function(){ var a=(KB.areas||[]).filter(function(x){return /emi/i.test(x.title);})[0]; var n=findPubs("electromagnetic").length; return (a? esc(a.text)+" " : "")+"He has <b>"+n+"</b> papers on EMI shielding. 📡<br>"+link("/publications/?q=electromagnetic#all","See them"); } }
  ];
  function reply(q){
    for (var i=0;i<INTENTS.length;i++){ if (INTENTS[i].k.test(q)) return INTENTS[i].r(q); }
    var hits = findPubs(q);
    if (hits.length){ return "I found <b>"+hits.length+"</b> paper"+(hits.length>1?"s":"")+" about that 🔎<ul class=\"qa__list\">"+hits.slice(0,3).map(pubLine).join("")+"</ul>"+(hits.length>3? link("/publications/?q="+encodeURIComponent(q)+"#all","See all "+hits.length) : ""); }
    return "Hmm, my whiskers can't find that one. 🙀 I know about his <b>research</b>, <b>papers</b>, <b>funding</b>, <b>experience</b> and <b>contact</b>. Try asking about one of those, or ask Dinesh directly:<br>"+link("/contact/","Message Dinesh");
  }
  if (sf) sf.addEventListener("submit", function(e){ e.preventDefault(); var inp=document.getElementById("qaQ"), v=inp.value.trim(); if (!v) return; inp.value="";
    if (!started){ started = true; }
    body.querySelectorAll(".qa__opts").forEach(function(o){ o.remove(); });
    say(esc(v), true); typing(500 + Math.min(900, v.length*15), function(){ say(reply(v)); var box=document.createElement("div"); box.className="qa__opts qa__opts--mini"; var bk=document.createElement("button"); bk.className="qa__opt"; bk.type="button"; bk.innerHTML="<i>☰</i>Show the menu"; bk.addEventListener("click",function(){ box.remove(); say("Show the menu", true); typing(350,function(){ say("Here you go! 🐾"); menu(); }); }); box.appendChild(bk); body.appendChild(box); scrollDown(); }); });
  document.getElementById("qaClose").addEventListener("click", function(){ close(); try{ sessionStorage.setItem("qaDismissed","1"); }catch(e){} });
  document.addEventListener("keydown", function(e){ if (e.key === "Escape" && !panel.hidden) close(); });
  // on arrival the cat peeks up from the bottom edge, jumps up, then offers help
  var bubble = document.getElementById("qaBubble");
  var bubbleTimer;
  function hideBubble(){ bubble.classList.add("is-leaving"); setTimeout(function(){ bubble.hidden = true; bubble.classList.remove("is-leaving", "from-letter"); }, 500); }
  function showBubble(){ if (!panel.hidden) return; bubble.hidden = false; clearTimeout(bubbleTimer); bubbleTimer = setTimeout(hideBubble, 10000); }
  bubble.addEventListener("click", function(e){ if (e.target.id === "qaBubbleX") return; bubble.hidden = true; open(); });
  document.getElementById("qaBubbleX").addEventListener("click", function(e){ e.stopPropagation(); bubble.hidden = true; });
  fab.addEventListener("click", function(){ bubble.hidden = true; });
  // drop in when the visitor arrives from outside the site or reloads the page,
  // but not when they move between pages of this site
  var internal = false;
  try{ internal = !!document.referrer && new URL(document.referrer).host === location.host; }catch(e){}
  var nav = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0]) || {};
  if (!internal || nav.type === "reload"){
    qa.classList.add("is-peeking");
    setTimeout(function(){ qa.classList.remove("is-peeking"); qa.classList.add("is-throwing"); }, 3100);   // cat throws its letter
    setTimeout(function(){ bubble.classList.add("from-letter"); showBubble(); }, 3950);               // letter opens into the bubble
    setTimeout(function(){ qa.classList.remove("is-throwing"); }, 4600);
  }
})();

/* certificate lightbox */
(function(){
  var lb=document.getElementById("lb"); if(!lb) return;
  var img=document.getElementById("lbImg"), cap=document.getElementById("lbCap");
  function close(){ lb.hidden=true; img.src=""; document.body.style.overflow=""; }
  document.addEventListener("click",function(e){
    var t=e.target.closest(".aw__th");
    if(t){ img.src=t.dataset.full; img.alt=t.dataset.cap||""; cap.textContent=t.dataset.cap||""; lb.hidden=false; document.body.style.overflow="hidden"; return; }
    if(e.target.closest("[data-lbclose]")) close();
  });
  document.addEventListener("keydown",function(e){ if(e.key==="Escape"&&!lb.hidden) close(); });
})();
