/* Apex Bionet: the challenge model pages, clostridium-challenge-model.html (4 Dec 2026) and
   ndv-challenge-model.html (21 Dec 2026). It was assets/js/clostridium.js until 21 Dec 2026, when the
   Newcastle disease model joined and the two pages started sharing these components.
   Markup from the CLOSTRIDIUM and VACCINE CHALLENGE MODELS blocks of tools/build_pages.py; CSS "Clostridium
   perfringens challenge model" and "Vaccine challenge models" at the end of main.css. The charts are drawn by
   charts.js, and the NDV page's calculator by ndv.js.

   1. Components explorer ([data-cpx]). Wide screens (961px and up): the challenge core and the six components
      01 to 06 on the left, one detail plate on the right. Each component is a button with aria-pressed; the
      selected one's panel shows in the plate. The photos cross-fade (the new one fades in over the old, which
      leaves once it is covered) and the text fades out fast, then the new text fades and rises 8px (all CSS
      transitions, so a quick second click just retargets). Up and Down arrows, Home and End move along the list.
      960px and under: an accordion (aria-expanded), each component opening in place, any number open at once,
      with the site's expander motion (0.5 s, power2.inOut, height and opacity together; a click mid-way
      reverses). The mode follows the window width.
   2. Clinical course ([data-course]): seven study days on a track (aria-pressed), DPI 4 first. A day with data
      grows the three sign-incidence bars from the values shown before to its own (transform only); a day
      without data shows its note. Each day's panel also marks which components are sampled that day; those
      links select the component in the explorer and scroll to it. Left and Right arrows, Home and End move
      along the track. A polite live region reads the day's title and caption.
   3. First view, once each and only if not already on screen: the explorer rows rise, then the plate; the
      track draws left to right with the days, then the DPI 4 bars grow; the two endpoint figures rise.
   Starting states are set here, so without JS everything shows (every component and every day, stacked).
   Reduced motion: nothing moves; every state still changes. */
(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const G = window.gsap || null;
  const animated = !reduce && !!G;
  const EASE = "expo.out";
  const EXPAND = { duration: 0.5, ease: "power2.inOut" }; // the site's expander motion (main.js)
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const relayout = () => { if (window.lenis && window.lenis.resize) window.lenis.resize(); if (window.ScrollTrigger) ScrollTrigger.refresh(); };
  const onScreen = (el) => el.getBoundingClientRect().top < window.innerHeight * 0.88;
  // run fn once, the first time el reaches 88% of the window (or is jumped past)
  const firstView = (el, fn) => {
    if (window.ScrollTrigger) {
      const go = (self) => { self.kill(); fn(); };
      ScrollTrigger.create({ trigger: el, start: "top 88%", onEnter: go, onLeave: go });
    } else fn();
  };
  const scrollToEl = (el) => {
    if (window.lenis) window.lenis.scrollTo(el); // Lenis keeps the element's scroll-margin-top (clear of the header)
    else el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  };

  /* ---------- 1. Components explorer ---------- */
  const cpx = document.querySelector("[data-cpx]");
  let goTo = null; // goTo(id): select or open a component and bring it into view (used by the course panel)
  if (cpx) {
    const desk = window.matchMedia("(min-width: 961px)");
    const items = $$(".cpx__item", cpx);
    const btn = (it) => it.querySelector(".cpx__btn");
    const panel = (it) => it.querySelector(".cpx__panel");
    let current = items.find((it) => panel(it).classList.contains("is-on")) || items[0];

    const paint = () => items.forEach((it) => {
      const on = it === current;
      btn(it).setAttribute("aria-pressed", on ? "true" : "false");
      panel(it).classList.toggle("is-on", on);
    });
    const select = (it) => { if (it !== current) { current = it; paint(); } };

    // accordion (960px and under)
    const isOpen = (it) => it.classList.contains("is-open") && !it.classList.contains("is-closing");
    const toggle = (it, animate) => {
      const p = panel(it), kids = Array.from(p.children), want = !isOpen(it);
      if (p._tl) { p._tl.kill(); p._tl = null; }
      btn(it).setAttribute("aria-expanded", want ? "true" : "false");
      const h0 = p.getBoundingClientRect().height;
      const o0 = it.classList.contains("is-open") ? parseFloat(getComputedStyle(kids[0]).opacity) : 0;
      if (G) G.set([p].concat(kids), { clearProps: "height,overflow,opacity,transform" });
      if (!animate || !animated) {
        it.classList.remove("is-closing"); it.classList.toggle("is-open", want); relayout(); return;
      }
      it.classList.add("is-open");
      it.classList.toggle("is-closing", !want);
      const hT = want ? p.getBoundingClientRect().height : 0;
      p._tl = G.timeline({ defaults: EXPAND, onComplete: () => {
        p._tl = null;
        if (!want) it.classList.remove("is-open", "is-closing");
        G.set([p].concat(kids), { clearProps: "height,overflow,opacity,transform" });
        relayout();
      } })
        .fromTo(p, { height: h0, overflow: "hidden" }, { height: hT }, 0)
        .fromTo(kids, { opacity: o0, y: want ? 8 : 0 }, { opacity: want ? 1 : 0, y: want ? 0 : 4 }, 0);
    };

    const setMode = () => {
      items.forEach((it) => {
        const p = panel(it);
        if (p._tl) { p._tl.kill(); p._tl = null; }
        if (G) G.set([p].concat(Array.from(p.children)), { clearProps: "height,overflow,opacity,transform" });
        it.classList.remove("is-closing");
        if (desk.matches) btn(it).removeAttribute("aria-expanded");
        else { btn(it).removeAttribute("aria-pressed"); btn(it).setAttribute("aria-expanded", it.classList.contains("is-open") ? "true" : "false"); }
      });
      if (desk.matches) paint();
      relayout();
    };
    setMode();
    if (desk.addEventListener) desk.addEventListener("change", setMode); else desk.addListener(setMode);

    items.forEach((it) => btn(it).addEventListener("click", () => (desk.matches ? select(it) : toggle(it, true))));
    cpx.addEventListener("keydown", (e) => {
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
      const btns = items.map(btn), i = btns.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      const n = e.key === "Home" ? 0 : e.key === "End" ? btns.length - 1 : (i + (e.key === "ArrowDown" ? 1 : -1) + btns.length) % btns.length;
      btns[n].focus();
      if (desk.matches) select(items[n]);
    });

    goTo = (id, scroll) => {
      const it = items.find((x) => x.id === id);
      if (!it) return;
      if (desk.matches) select(it); else if (!isOpen(it)) toggle(it, false);
      if (scroll) scrollToEl(desk.matches ? cpx : it); // on wide screens the item has no box of its own (display: contents)
      btn(it).focus({ preventScroll: true });
    };
    // arriving with #histology and the like
    const fromHash = () => { const id = decodeURIComponent(location.hash.slice(1)); if (items.some((x) => x.id === id)) goTo(id, true); };
    if (location.hash) window.addEventListener("load", () => requestAnimationFrame(fromHash), { once: true });
    window.addEventListener("hashchange", fromHash);

    // first view: the core and the rows rise, then the plate
    if (animated && !onScreen(cpx)) {
      const rows = [cpx.querySelector(".cpx__core")].concat(items.map((it) => it.querySelector(".cpx__head")));
      const plate = desk.matches ? [cpx.querySelector(".cpx__frame"), panel(current)] : [];
      G.set(rows.concat(plate), { opacity: 0, y: 12 });
      firstView(cpx, () => {
        G.to(rows, { opacity: 1, y: 0, duration: 0.55, ease: EASE, stagger: 0.05, clearProps: "opacity,transform" });
        if (plate.length) G.to(plate, { opacity: 1, y: 0, duration: 0.7, ease: EASE, delay: 0.15, clearProps: "opacity,transform" });
      });
    }
  }

  /* ---------- 2. Clinical course ---------- */
  const cc = document.querySelector("[data-course]");
  if (cc) {
    const picks = $$(".cc-pick", cc), days = $$(".cc-day", cc);
    const status = cc.querySelector("[data-course-status]");
    let cur = days.find((d) => d.classList.contains("is-on")) || days[0];
    const fills = (day) => $$(".cc-bar__fill", day);
    const values = (day) => { const b = day.querySelector(".cc-bars"); return b ? b.dataset.values.split(",").map((v) => Number(v) / 100) : null; };
    // what the bars show right now (mid-tween included), or zeros when the day has no bars
    const shown = (day) => {
      const f = fills(day);
      if (!f.length) return [0, 0, 0];
      return f.map((el, i) => (G && G.isTweening(el) ? G.getProperty(el, "scaleX") : values(day)[i]));
    };
    const grow = (day, from, delay) => {
      const to = values(day);
      if (!to || !animated) return;
      fills(day).forEach((el, i) => {
        G.killTweensOf(el);
        G.fromTo(el, { scaleX: from[i] }, { scaleX: to[i], duration: 0.7, ease: "power3.out", delay: (delay || 0) + i * 0.05, clearProps: "transform" });
      });
    };

    const show = (id, focusPick) => {
      const next = days.find((d) => d.dataset.day === id);
      if (!next) return;
      picks.forEach((p) => {
        const on = p.dataset.day === id;
        p.setAttribute("aria-pressed", on ? "true" : "false");
        if (on && focusPick) p.focus();
      });
      if (next === cur) return;
      const from = shown(cur), prev = cur;
      prev.classList.remove("is-on");
      fills(prev).forEach((el) => G && G.killTweensOf(el));
      next.classList.add("is-on");
      cur = next;
      if (status) status.textContent = next.querySelector(".cc-day__title").textContent + ". " + next.querySelector(".cc-day__cap").textContent;
      if (!animated) return;
      grow(next, from);
      G.fromTo(next.querySelectorAll(".cc-day__title, .cc-day__cap, .cc-note, .cc-points li"), { opacity: 0, y: 6 },
        { opacity: 1, y: 0, duration: 0.4, ease: EASE, stagger: 0.04, clearProps: "opacity,transform" });
      // the components whose mark changed fade their mark in
      const was = $$(".cc-sampled__list li", prev).map((li) => li.classList.contains("is-sampled"));
      $$(".cc-sampled__list li", next).forEach((li, i) => {
        if (li.classList.contains("is-sampled") !== was[i]) G.fromTo(li, { opacity: 0.35 }, { opacity: 1, duration: 0.35, ease: EASE, clearProps: "opacity" });
      });
    };

    picks.forEach((p) => p.addEventListener("click", () => show(p.dataset.day)));
    cc.querySelector(".cc-track").addEventListener("keydown", (e) => {
      if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
      const i = picks.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      const n = e.key === "Home" ? 0 : e.key === "End" ? picks.length - 1 : Math.max(0, Math.min(picks.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)));
      show(picks[n].dataset.day, true);
    });
    // "Components sampled": select the component in the explorer and scroll to it
    $$("[data-cpx-go]", cc).forEach((a) => a.addEventListener("click", (e) => {
      if (!goTo) return;
      e.preventDefault(); e.stopPropagation(); // we scroll ourselves (Lenis would aim at a box-less item)
      goTo(a.dataset.cpxGo, true);
    }));

    // first view: the track draws left to right, each day appearing as the line reaches it, then the bars grow
    if (animated && !onScreen(cc)) {
      const segs = $$(".cc-track__seg", cc), pickParts = picks.map((p) => Array.from(p.children));
      const bars = fills(cur);
      G.set(segs, { scaleX: 0, transformOrigin: "0 50%" });
      G.set(pickParts.flat(), { opacity: 0, y: 6 });
      G.set(bars, { scaleX: 0 });
      firstView(cc, () => {
        const tl = G.timeline();
        picks.forEach((p, i) => {
          tl.to(pickParts[i], { opacity: 1, y: 0, duration: 0.45, ease: EASE, stagger: 0.04, clearProps: "opacity,transform" }, i * 0.11);
          if (segs[i]) tl.to(segs[i], { scaleX: 1, duration: 0.2, ease: "none", clearProps: "transform" }, i * 0.11 + 0.05);
        });
        tl.add(() => grow(cur, [0, 0, 0]), 0.35);
      });
    }
  }

  /* ---------- 3. Day-28 endpoint: the two figures rise once ---------- */
  const stats = $$(".ccm-stat");
  if (animated && stats.length && !onScreen(stats[0])) {
    G.set(stats, { opacity: 0, y: 14 });
    firstView(stats[0], () => G.to(stats, { opacity: 1, y: 0, duration: 0.7, ease: EASE, stagger: 0.09, clearProps: "opacity,transform" }));
  }
})();
