(function(){
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* header + scroll progress + hero parallax */
  var header = document.getElementById("header");
  var bar = document.getElementById("progressbar");
  var heroBg = document.getElementById("heroBg");
  function onScroll(){
    var y = window.scrollY || 0;
    header.classList.toggle("scrolled", y > 24);
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
    if(heroBg && !reduced && y < window.innerHeight * 1.2){
      heroBg.style.translate = "0 " + (y * 0.22) + "px";
    }
  }
  window.addEventListener("scroll", onScroll, {passive:true});
  window.addEventListener("resize", onScroll);
  onScroll();

  /* live Pakistan timecode */
  var tc = document.getElementById("timecode");
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function tickTc(){
    try{
      var parts = new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Karachi",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).format(new Date());
      var frames = pad(Math.floor((Date.now() % 1000) / 40));
      tc.textContent = parts + ":" + frames;
    }catch(e){ tc.textContent = "—"; }
  }
  tickTc();
  setInterval(tickTc, reduced ? 1000 : 120);

  /* Fit the hero name to the full frame width at any font state:
     measures the longest line and sizes both lines so "MUHAMMAD."
     always sits on one line, huge with Bebas, safe with fallbacks. */
  var heroLines = document.querySelectorAll("h1 .line > span");
  function fitHero(){
    if(heroLines.length < 2) return;
    var wrapEl = heroLines[1].parentElement;
    var avail = wrapEl.clientWidth;
    if(!avail) return;
    heroLines.forEach(function(s){ s.style.fontSize = "100px"; });
    var w = heroLines[1].getBoundingClientRect().width;
    if(!w) return;
    var size = Math.max(34, Math.min(272, (avail / w) * 100 * 0.995));
    heroLines.forEach(function(s){ s.style.fontSize = size + "px"; });
  }
  fitHero();
  window.addEventListener("resize", fitHero);
  window.addEventListener("load", fitHero);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(fitHero);

  /* mobile menu */
  var burger = document.getElementById("burger");
  var menu = document.getElementById("mobileMenu");
  var menuOpen = false;
  function setMenu(open, returnFocus){
    menuOpen = open;
    menu.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.style.overflow = open ? "hidden" : "";
    menu.querySelectorAll("a").forEach(function(a,i){ a.style.animationDelay = open ? (0.06*i+0.05)+"s" : "0s"; });
    if(open){
      var first = menu.querySelector("a");
      if(first) first.focus();
    } else if(returnFocus){
      burger.focus();
    }
  }
  burger.addEventListener("click", function(){ setMenu(!menuOpen, menuOpen); });
  menu.querySelectorAll("a").forEach(function(a){ a.addEventListener("click", function(){ setMenu(false, false); }); });
  document.addEventListener("keydown", function(e){
    if(!menuOpen) return;
    if(e.key === "Escape"){ setMenu(false, true); return; }
    if(e.key === "Tab"){
      var items = [burger].concat(Array.prototype.slice.call(menu.querySelectorAll("a")));
      var idx = items.indexOf(document.activeElement);
      if(e.shiftKey && idx <= 0){ e.preventDefault(); items[items.length-1].focus(); }
      else if(!e.shiftKey && idx === items.length-1){ e.preventDefault(); items[0].focus(); }
    }
  });
  window.addEventListener("resize", function(){ if(menuOpen && window.innerWidth > 1100) setMenu(false, false); });

  /* marquee duplicate for seamless loop */
  var track = document.getElementById("marqueeTrack");
  track.innerHTML += track.innerHTML;

  /* Scroll reveals — fail-safe by design: content must never stay blank.
     Elements are only offset (.pre) when JS runs, they start revealing
     before they enter the viewport, and several independent triggers
     (IntersectionObserver + scroll/resize/hash checks) can reveal them,
     so a fast jump, an anchor leap, an expanded iframe, or print can
     never leave a section invisible. */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  if(reduced){
    revealEls.forEach(function(el){ el.classList.add("in","instant"); });
  } else {
    var pending = [];
    var io = null;
    function show(el, instant){
      if(instant) el.classList.add("instant");
      el.classList.add("in");
      var i = pending.indexOf(el);
      if(i > -1) pending.splice(i, 1);
      if(io) io.unobserve(el);
    }
    function showAll(){ pending.slice().forEach(function(el){ show(el, true); }); }
    var lastY = window.scrollY || 0;
    var ticking = false;
    function checkReveals(){
      ticking = false;
      var vh = window.innerHeight || document.documentElement.clientHeight;
      var y = window.scrollY || 0;
      var jumped = Math.abs(y - lastY) > vh * 0.9;
      lastY = y;
      pending.slice().forEach(function(el){
        var r = el.getBoundingClientRect();
        if(r.bottom < 0){ show(el, true); }
        else if(r.top < vh * 1.15){ show(el, jumped); }
      });
    }
    function queueCheck(){
      if(!ticking){ ticking = true; requestAnimationFrame(checkReveals); }
    }
    if("IntersectionObserver" in window){
      io = new IntersectionObserver(function(entries){
        entries.forEach(function(en){ if(en.isIntersecting) show(en.target, false); });
      }, {threshold:0, rootMargin:"0px 0px 15% 0px"});
    }
    var vh0 = window.innerHeight || document.documentElement.clientHeight;
    revealEls.forEach(function(el){
      if(el.getBoundingClientRect().top < vh0 * 1.15){
        el.classList.add("in");
      } else {
        el.classList.add("pre");
        pending.push(el);
        if(io) io.observe(el);
      }
    });
    window.addEventListener("scroll", queueCheck, {passive:true});
    window.addEventListener("resize", queueCheck);
    window.addEventListener("orientationchange", queueCheck);
    window.addEventListener("hashchange", function(){ setTimeout(checkReveals, 60); });
    window.addEventListener("load", checkReveals);
    window.addEventListener("beforeprint", showAll);
    if(window.matchMedia){
      var printMq = window.matchMedia("print");
      if(printMq.addEventListener) printMq.addEventListener("change", function(e){ if(e.matches) showAll(); });
    }
    checkReveals();
  }

  /* active nav */
  var navMap = {};
  document.querySelectorAll("[data-nav]").forEach(function(a){ navMap[a.getAttribute("data-nav")] = a; });
  if("IntersectionObserver" in window){
    var navIO = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(en.isIntersecting && navMap[en.target.id]){
          Object.keys(navMap).forEach(function(k){ navMap[k].classList.remove("active"); });
          navMap[en.target.id].classList.add("active");
        }
      });
    }, {rootMargin:"-38% 0px -55% 0px"});
    ["about","projects","skills","contact"].forEach(function(id){
      var el = document.getElementById(id);
      if(el) navIO.observe(el);
    });
  }

  /* timeline progress */
  var timeline = document.getElementById("timeline");
  var progress = document.getElementById("timelineProgress");
  function onTimeline(){
    if(!timeline || !progress) return;
    var r = timeline.getBoundingClientRect();
    var done = Math.min(Math.max(window.innerHeight * 0.72 - r.top, 0), r.height);
    progress.style.height = done + "px";
  }
  window.addEventListener("scroll", onTimeline, {passive:true});
  window.addEventListener("resize", onTimeline);
  onTimeline();
})();
