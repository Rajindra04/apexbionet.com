/* Apex Bionet: the Histoveya AI page (histoveya.html), 9 Dec 2026, third round.
   Markup from the HISTOVEYA block of tools/build_pages.py; CSS "Histoveya AI page (9 Dec 2026)" at the end of
   main.css. Loaded after the shared scripts and before motion.js (which reveals the section headings and the
   "Get in touch" band). One idea runs through the page: reading a slide.

   0/1. The opening band (21 Dec 2026, Sir: it was crowded, so the tissue plate beside the heading went and the
      microscope clip became whole slide images). Four public TCGA slides behind the navy overlay: each is held
      about 3.5 s with a very slow zoom (scale 1 to 1.04) and crossfades into the next over 1.5 s, so a new slide
      every 5 s. The zoom is scaled to that span, so it stays as slow as it was. Every slide runs
      one looping WAAPI animation of the same length, offset by its turn, so the show pauses and resumes as one
      while the band leaves and re-enters the screen, and nothing drifts out of step. Opacity and transform only;
      nothing follows the scroll. Only the first slide has a src in the markup: the rest are fetched when the show
      starts, so reduced motion and no JavaScript cost one image and show one still.
   2. The loop: drawn once on first view (01, the lines out, 02 and 03, the dashed return). Each box is a link to its
      component below: a mouse hover or keyboard focus turns the box and its lines maroon; a click or tap selects
      the component and brings it into view. (Information boxes opening from each box were tried on 9 Dec 2026 and
      dropped: they covered half the drawing and repeated the component lines shown just below.)
   3. The components: a tab strip over one plate (961px and up: aria-pressed, Left / Right / Up / Down, Home, End; a
      maroon bar slides under the chosen tab) or an accordion (960px and under: aria-expanded, the site's expander
      motion). Each component has one moment, played the first time its panel is shown:
      - 01 the deep-zoom slide viewer (OpenSeadragon, loaded only when the section comes near): drag, the zoom
        buttons with a zoom readout, double-click or double-tap (Shift to zoom out), pinch, arrow keys and + / - / 0
        once the slide is selected. The wheel and trackpad scrolling never zoom or pan it (10 Dec 2026): they always
        scroll the page; only a trackpad pinch (Ctrl + wheel in small steps) is caught, so it zooms the slide instead
        of the browser page. On touch, one finger scrolls the page and two move and zoom the slide (cooperative
        mode). The overview in the corner follows. Its moment: one slow zoom into the tumour.
      - 02 the three quiz markers are placed one by one; each opens its example question in the card beside the
        field; a quiet ring marks the next unanswered marker, a tick an answered one; the score runs.
      - 03 the illustrative example report writes itself out: a read line passes down the tissue, the case and the
        classification type in (a caret, uneven speed), the confidence bar fills as its number counts up, the three
        features fill one by one, then the IHC chips. "Replay" plays it again.
   4. Partner with us: the three groups rise once.
   Starting states are set here, so without JS everything shows (the components stacked, the quiz with its answers,
   the report complete). Anything on screen at load stays still. Reduced motion: nothing moves; every state still
   changes, the viewer works, the report shows its final values. Nothing is scrubbed or pinned. */
(function (start) {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true }); else start();
})(function () {
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const G = window.gsap || null;
  const animated = !reduce && !!G;
  const EASE = "expo.out";
  const EXPAND = { duration: 0.5, ease: "power2.inOut" }; // the site's expander motion (main.js)
  const uneven = (delays) => (i) => delays[Math.min(i, delays.length - 1)];
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const relayout = () => { if (window.lenis && window.lenis.resize) window.lenis.resize(); if (window.ScrollTrigger) ScrollTrigger.refresh(); };
  const onScreen = (el) => el.getBoundingClientRect().top < window.innerHeight * 0.88;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  // run fn once, the first time el reaches 88% of the window (or is jumped past)
  const firstView = (el, fn) => {
    if (window.ScrollTrigger) {
      // the next frame: a trigger can fire while another script (motion.js) builds its reveals inside a GSAP
      // context, and a timeline started there would belong to that context and stall
      const go = (self) => { self.kill(); requestAnimationFrame(() => fn()); };
      ScrollTrigger.create({ trigger: el, start: "top 88%", onEnter: go, onLeave: go });
    } else fn();
  };
  const scrollToEl = (el) => { if (window.lenis) window.lenis.scrollTo(el, { offset: -24 }); else el.scrollIntoView({ block: "start" }); };

  /* ---------- 0/1. the opening band's slideshow ---------- */
  (() => {
    const box = $("[data-hv-slides]");
    const imgs = box ? $$(".hv-slides__img", box) : [];
    if (imgs.length < 2 || reduce || !imgs[0].animate) return;   // reduced motion keeps the first slide alone
    const FADE = 1500, HOLD = 3500, ZOOM = 1.04;   // a new slide every FADE + HOLD = 5 s
    const STEP = FADE + HOLD, TOTAL = imgs.length * STEP;
    let anims = null;
    const start = () => {
      if (anims) return;
      anims = imgs.map((img, i) => {
        const at = (ms) => ms / TOTAL;
        return img.animate([
          { offset: 0,                      opacity: 0, transform: "scale(1)" },
          { offset: at(FADE),               opacity: 1 },
          { offset: at(FADE + HOLD),        opacity: 1 },
          { offset: at(2 * FADE + HOLD),    opacity: 0, transform: `scale(${ZOOM})` },
          { offset: 1,                      opacity: 0, transform: "scale(1)" },
        ], { duration: TOTAL, iterations: Infinity, easing: "linear",
             delay: -((TOTAL - i * STEP) % TOTAL) });
      });
    };
    // the slides after the first are only worth fetching once the show is going to run
    imgs.forEach((img) => { if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; } });
    if (!("IntersectionObserver" in window)) { start(); return; }
    new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { start(); anims.forEach((a) => a.play()); }
      else if (anims) anims.forEach((a) => a.pause());
    }), { threshold: 0 }).observe(box);
  })();

  /* ---------- 3 (set up first, so the loop's links can use it). the components ---------- */
  const cpx = $("[data-hv-cpx]");
  const desk = window.matchMedia("(min-width: 961px)");
  let selectComponent = null; // (id, focus): select or open a component and bring it into view

  /* 3a. the slide viewer (component 01) */
  const dz = $("[data-dz]");
  const viewer01 = (() => {
    if (!dz) return null;
    let osd = null, loading = null, wantDemo = false, touched = false;
    const src = JSON.parse(dz.dataset.dzi);
    const demo = () => {
      if (!osd || touched || !animated) return;
      // one slow zoom into the tumour (a point in the section's dense middle); it stays there
      setTimeout(() => { if (!touched) osd.viewport.zoomTo(osd.viewport.getHomeZoom() * 2.6, new OpenSeadragon.Point(0.47, 0.5 * src.h / src.w)); }, 500);
    };
    const mount = () => {
      const O = window.OpenSeadragon;
      if (!O || osd) return;
      // the wheel never reaches OpenSeadragon (10 Dec 2026): without its wheel listeners, a scroll or a trackpad's
      // momentum over the slide carries straight on to the page and Lenis, focused or not
      O.MouseTracker.subscribeEvents = O.MouseTracker.subscribeEvents.filter((n) => !/^(wheel|mousewheel|DOMMouseScroll|MozMousePixelScroll)$/.test(n));
      O.setString("GestureHints.Touch", "Use two fingers to move and zoom the slide");
      osd = O({
        element: $(".hv-dz__osd", dz),
        tileSources: { Image: { xmlns: "http://schemas.microsoft.com/deepzoom/2008", Url: src.url, Format: src.format,
          Overlap: String(src.overlap), TileSize: String(src.tile), Size: { Width: String(src.w), Height: String(src.h) } } },
        drawer: "canvas",
        showNavigationControl: false,
        showNavigator: true, navigatorPosition: "BOTTOM_RIGHT", navigatorSizeRatio: 0.24, navigatorMaintainSizeRatio: true,
        navigatorAutoFade: false, navigatorBackground: "#ffffff", navigatorBorderColor: "#c8cdd8",
        navigatorDisplayRegionColor: "#8a1530", navigatorOpacity: 1,
        cooperativeGestures: true,
        visibilityRatio: 0.5, constrainDuringPan: true, minZoomImageRatio: 0.9, maxZoomPixelRatio: 1.6,
        animationTime: reduce ? 0 : 1.0, blendTime: reduce ? 0 : 0.15, immediateRender: reduce,
        zoomPerClick: 2,
        gestureSettingsMouse: { clickToZoom: false, dblClickToZoom: true, scrollToZoom: false, flickEnabled: !reduce },
        gestureSettingsPen: { clickToZoom: false, dblClickToZoom: true, scrollToZoom: false },
        gestureSettingsUnknown: { clickToZoom: false, dblClickToZoom: true, scrollToZoom: false },
        gestureSettingsTouch: { pinchToZoom: true, dblClickToZoom: true, scrollToZoom: false, flickEnabled: !reduce },
        crossOriginPolicy: false,
        preserveImageSizeOnResize: true,
      });
      const canvas = () => osd.canvas;
      const stop = () => { touched = true; };
      osd.addHandler("open", () => {
        dz.classList.add("is-live");
        canvas().setAttribute("aria-label", $(".hv-dz__osd", dz).getAttribute("aria-label"));
        if (wantDemo) demo();
      });
      // a press selects the slide, so the keys reach it (+ and -, the arrows, 0 for the whole section)
      osd.addHandler("canvas-press", () => { stop(); canvas().focus({ preventScroll: true }); });
      osd.addHandler("canvas-key", (e) => {
        stop();
        const k = e.originalEvent && e.originalEvent.key;
        if (k === "r" || k === "R" || k === "f" || k === "F") e.preventDefaultAction = true; // no rotating or flipping
        // + and - step like the buttons (OpenSeadragon's own key zoom is a 1.1x nudge)
        const step = k === "+" || k === "=" ? 1.6 : k === "-" || k === "_" ? 1 / 1.6 : 0;
        if (step && e.originalEvent.type === "keydown") { e.preventDefaultAction = true; osd.viewport.zoomBy(step); osd.viewport.applyConstraints(); }
        else if (step) e.preventDefaultAction = true;
      });
      osd.addHandler("canvas-drag", stop);
      osd.addHandler("canvas-pinch", stop);
      // the zoom readout beside the buttons: 1.0x is the whole section; the words for screen readers once it settles
      const show = () => { if (osd.viewport) out.textContent = (osd.viewport.getZoom() / osd.viewport.getHomeZoom()).toFixed(1) + "x"; };
      osd.addHandler("zoom", show);
      osd.addHandler("open", show);
      osd.addHandler("animation-finish", () => { show(); said.textContent = "Zoom " + out.textContent; });
    };
    const out = $("[data-dz-zoom]", dz), said = $("[data-dz-said]", dz);
    // a trackpad pinch arrives as Ctrl + wheel in small steps; the browser would zoom the whole page, so only that
    // is caught and zooms the slide. A plain scroll, and a mouse wheel's whole notches with Ctrl, pass through.
    dz.addEventListener("wheel", (e) => {
      if (!e.ctrlKey || !osd || !osd.viewport) return;
      if (e.deltaMode !== 0 || Math.abs(e.deltaY) >= 50) return;
      e.preventDefault();
      touched = true;
      const r = osd.canvas.getBoundingClientRect();
      const at = osd.viewport.pointFromPixel(new OpenSeadragon.Point(e.clientX - r.left, e.clientY - r.top), true);
      osd.viewport.zoomBy(Math.exp(-e.deltaY * 0.01), at);
      osd.viewport.applyConstraints();
    }, { passive: false });
    const load = () => loading || (loading = new Promise((res, rej) => {
      if (window.OpenSeadragon) { res(); return; }
      const s = document.createElement("script");
      s.src = "assets/vendor/openseadragon/openseadragon.min.js";
      s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    }).then(mount, () => { loading = null; }));
    $$("[data-dz-act]", dz).forEach((b) => b.addEventListener("click", () => {
      if (!osd || !osd.viewport) return;
      touched = true;
      const vp = osd.viewport, a = b.dataset.dzAct;
      if (a === "home") vp.goHome(); else vp.zoomBy(a === "in" ? 1.6 : 1 / 1.6);
      vp.applyConstraints();
    }));
    // load when the components section is within about two thirds of a screen, so the viewer is ready when it shows
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: "600px 0px" });
      io.observe(cpx || dz);
    } else load();
    return { load, play() { wantDemo = true; load(); if (osd && osd.world && osd.world.getItemCount()) demo(); } };
  })();

  /* 3b. the training field and its quiz (component 02) */
  const field = $("[data-field]"), quiz = $("[data-quiz]");
  const quiz02 = (() => {
    if (!field || !quiz) return null;
    const spots = $$(".hv-spot", field), qs = $$(".hv-q", quiz);
    const score = $("[data-score]", quiz), hint = $("[data-hint]", quiz);
    const check = $("[data-check]", quiz), next = $("[data-next]", quiz);
    const result = qs.map(() => null); // true right, false wrong, null not answered
    let cur = -1, ringAt = -1;
    const done = () => result.filter((r) => r !== null).length;
    const right = () => result.filter((r) => r === true).length;
    const nextOpen = () => { for (let k = 1; k <= qs.length; k++) { const j = (cur + k) % qs.length; if (result[j] === null) return j; } return -1; };
    const ring = () => { // the quiet ring sits on the next marker to answer
      const to = result[cur] === null ? cur : nextOpen();
      spots.forEach((s, i) => s.classList.toggle("is-next", i === to));
      if (to !== ringAt && to >= 0 && animated && ringAt !== -1) G.fromTo($(".hv-spot__ring", spots[to]), { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.45, ease: EASE, clearProps: "opacity,transform" });
      ringAt = to;
    };
    const paint = () => {
      spots.forEach((s, i) => {
        s.setAttribute("aria-pressed", i === cur ? "true" : "false");
        s.classList.toggle("is-done", result[i] !== null);
        $(".hv-spot__state", s).textContent = result[i] === null ? "" : result[i] ? ", answered correctly" : ", answered";
      });
      qs.forEach((q, i) => { q.hidden = i !== cur; });
      score.textContent = done() ? `Score ${right()} of ${done()}` : "";
      const answered = result[cur] !== null;
      check.hidden = answered;
      next.hidden = !answered;
      next.textContent = done() === qs.length ? "Start again" : "Next question";
      ring();
    };
    const show = (i, focus) => {
      if (i === cur) return;
      const first = cur === -1;
      cur = i;
      hint.textContent = "";
      paint();
      if (animated && !first) G.fromTo(qs[cur], { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.3, ease: EASE, clearProps: "opacity,transform" });
      if (focus) { const inp = $("input:not(:disabled)", qs[cur]) || next; inp.focus({ preventScroll: true }); }
    };
    const mark = (q, i, chosen) => {
      const r = +q.dataset.right;
      $$(".hv-opt", q).forEach((o, j) => {
        o.classList.toggle("is-right", j === r);
        o.classList.toggle("is-wrong", j === chosen && j !== r);
        $(".hv-opt__sr", o).textContent = j === r ? " (correct answer)" : j === chosen ? " (your answer)" : "";
        $("input", o).disabled = true;
      });
      q.classList.add("is-checked");
      result[i] = chosen === r;
    };
    quiz.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = qs[cur], picked = $("input:checked", q);
      if (!picked) { hint.textContent = "Choose an answer first."; return; }
      hint.textContent = "";
      mark(q, cur, +picked.value);
      paint();
      if (animated) {
        G.fromTo($(".hv-q__why", q), { opacity: 0, y: 4 }, { opacity: 1, y: 0, duration: 0.35, ease: EASE, clearProps: "opacity,transform" });
        G.fromTo($(".hv-opt.is-right .hv-opt__mark", q), { scale: 0.7, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: EASE, clearProps: "opacity,transform" });
        G.fromTo($(".hv-spot__tick", spots[cur]), { scale: 0.7, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: EASE, clearProps: "opacity,transform" });
      }
      next.focus({ preventScroll: true });
    });
    next.addEventListener("click", () => {
      if (done() === qs.length) { // start again
        qs.forEach((q, i) => {
          result[i] = null;
          q.classList.remove("is-checked");
          $$(".hv-opt", q).forEach((o) => { o.classList.remove("is-right", "is-wrong"); $(".hv-opt__sr", o).textContent = ""; const inp = $("input", o); inp.disabled = false; inp.checked = false; });
        });
        cur = -1; ringAt = -1;
        show(0, true);
        return;
      }
      show(nextOpen(), true);
    });
    spots.forEach((s, i) => s.addEventListener("click", () => show(i, false)));
    root.classList.add("hv-quiz-on");
    show(0, false);
    return {
      place() { // the moment: the markers are placed one by one
        if (!animated) return;
        G.fromTo(spots, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.5, ease: EASE, delay: 0.3, stagger: uneven([0, 0.16, 0.3]), clearProps: "opacity,transform" });
      },
      hide() { if (animated) G.set(spots, { opacity: 0, scale: 0.6 }); },
    };
  })();

  /* 3c. the illustrative example report (component 03) */
  const rep = $("[data-report]");
  const report03 = (() => {
    if (!rep) return null;
    const types = $$("[data-type]", rep);
    const fill = $(".hv-bar__fill", rep), num = $("[data-hv-count]", rep);
    const feats = $$(".hv-rp--feats .hv-rp__row", rep), chips = $$(".hv-rp__chips li", rep);
    const groups = $$(".hv-rp__group", rep), replay = $("[data-replay]", rep), read = $(".hv-report__read", rep);
    const pipsOn = $$(".hv-pip.is-on", rep), scores = $$(".hv-rp__score", rep);
    const target = +num.dataset.hvCount; // not data-count: main.js counts those up on its own
    // each typed value keeps its words for screen readers; the visible copy is typed into an aria-hidden twin
    const vis = types.map((t) => {
      const full = t.textContent;
      t.textContent = "";
      const sr = document.createElement("span"); sr.className = "sr-only"; sr.textContent = full;
      const v = document.createElement("span"); v.className = "hv-type"; v.setAttribute("aria-hidden", "true"); v.textContent = full;
      t.append(sr, v);
      return { el: v, full };
    });
    let tl = null;
    const finish = () => {
      if (tl) { tl.kill(); tl = null; }
      vis.forEach((v) => { v.el.textContent = v.full; });
      if (G) G.set([fill, num, read, ...feats, ...pipsOn, ...scores, ...chips, ...groups, replay], { clearProps: "opacity,transform" });
      num.textContent = target + "%";
    };
    const blank = () => {
      vis.forEach((v) => { v.el.textContent = ""; });
      G.set(fill, { scaleX: 0 });
      num.textContent = "0%";
      G.set([num, ...feats, ...groups, ...chips, replay, ...scores], { opacity: 0 });
      G.set([...feats, ...chips], { y: 6 });
      G.set(pipsOn, { opacity: 0, scale: 0.5 });
    };
    const play = () => {
      if (!animated) return;
      finish();
      blank();
      // a fixed pseudo-random sequence, so the typing is uneven but the same each time
      let seed = 7;
      const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
      const caret = document.createElement("span"); caret.className = "hv-caret"; caret.setAttribute("aria-hidden", "true");
      tl = G.timeline({ onComplete: () => { tl = null; finish(); } });
      // the read line passes down the tissue
      const h = $(".hv-report__tissue", rep).clientHeight;
      tl.fromTo(read, { y: 0, opacity: 0 }, { opacity: 1, duration: 0.12, ease: "none" }, 0.1)
        .to(read, { y: h, duration: 0.9, ease: "power1.inOut" }, 0.1)
        .to(read, { opacity: 0, duration: 0.15, ease: "none" }, 0.9);
      // the values type in, one after the other, at an uneven speed
      let t = 0.8;
      vis.forEach((v) => {
        tl.call(() => v.el.appendChild(caret), null, t);
        for (let i = 1; i <= v.full.length; i++) {
          const ch = v.full[i - 1];
          t += 0.016 + rnd() * 0.034 + (ch === " " ? 0.03 : 0) + (ch === "," ? 0.14 : 0);
          tl.call(() => { v.el.textContent = v.full.slice(0, i); v.el.appendChild(caret); }, null, t);
        }
        t += 0.2;
      });
      tl.call(() => caret.remove(), null, t);
      // the confidence bar fills as its number counts up
      const c = { v: 0 };
      tl.to(fill, { scaleX: 1, duration: 0.9, ease: "power2.out" }, t)
        .to(num, { opacity: 1, duration: 0.2, ease: "none" }, t)
        .to(c, { v: target, duration: 0.9, ease: "power2.out", onUpdate: () => { num.textContent = Math.round(c.v) + "%"; } }, t);
      t += 0.75;
      // the three features fill one by one, then the chips
      tl.to(groups[0], { opacity: 1, duration: 0.3, ease: "power1.out" }, t);
      feats.forEach((row, i) => {
        const at = t + 0.12 + i * 0.42;
        tl.to(row, { opacity: 1, y: 0, duration: 0.4, ease: EASE }, at)
          .to($$(".hv-pip.is-on", row), { opacity: 1, scale: 1, duration: 0.3, ease: EASE, stagger: 0.09 }, at + 0.12)
          .to($(".hv-rp__score", row), { opacity: 1, duration: 0.25, ease: "power1.out" }, at + 0.3);
      });
      t += 0.12 + feats.length * 0.42 + 0.1;
      tl.to(groups[1], { opacity: 1, duration: 0.3, ease: "power1.out" }, t)
        .to(chips, { opacity: 1, y: 0, duration: 0.4, ease: EASE, stagger: uneven([0, 0.05, 0.11, 0.15]) }, t + 0.1)
        .to(replay, { opacity: 1, duration: 0.3, ease: "power1.out" }, t + 0.5);
    };
    if (animated) {
      replay.hidden = false;
      replay.addEventListener("click", play);
    }
    return { play, hide() { if (animated) blank(); } };
  })();

  /* 3d. the explorer: tabs on wide screens, an accordion on phones */
  if (cpx) {
    const items = $$(".hvx__item", cpx);
    const btn = (it) => $(".hvx__btn", it);
    const panel = (it) => $(".hvx__panel", it);
    let current = items.find((it) => panel(it).classList.contains("is-on")) || items[0];

    const played = new Set();
    const MOMENTS = {
      dataset: () => viewer01 && viewer01.play(),
      training: () => quiz02 && quiz02.place(),
      "diagnostic-ai": () => report03 && report03.play(),
    };
    const moment = (it) => {
      if (it.id === "dataset" && viewer01) viewer01.load(); // the viewer works with or without motion
      if (played.has(it.id)) return;
      played.add(it.id);
      if (MOMENTS[it.id]) MOMENTS[it.id]();
    };
    // starting states of the moments not yet played (with motion only; without, everything is complete)
    if (animated) { if (quiz02) quiz02.hide(); if (report03) report03.hide(); }

    const paint = () => {
      items.forEach((it) => {
        const on = it === current;
        btn(it).setAttribute("aria-pressed", on ? "true" : "false");
        panel(it).classList.toggle("is-on", on);
      });
      cpx.style.setProperty("--i", items.indexOf(current));
    };
    const select = (it) => { if (it !== current) { current = it; paint(); } moment(it); };

    const isOpen = (it) => it.classList.contains("is-open") && !it.classList.contains("is-closing");
    const toggle = (it, animate, force) => {
      const p = panel(it), kids = Array.from(p.children), want = force === undefined ? !isOpen(it) : force;
      if (want === isOpen(it)) { if (want) moment(it); return; }
      if (p._tl) { p._tl.kill(); p._tl = null; }
      btn(it).setAttribute("aria-expanded", want ? "true" : "false");
      const h0 = p.getBoundingClientRect().height;
      const o0 = it.classList.contains("is-open") ? parseFloat(getComputedStyle(kids[0]).opacity) : 0;
      if (G) G.set([p].concat(kids), { clearProps: "height,overflow,opacity,transform" });
      if (!animate || !animated) {
        it.classList.remove("is-closing"); it.classList.toggle("is-open", want); relayout();
        if (want) moment(it);
        return;
      }
      it.classList.add("is-open");
      it.classList.toggle("is-closing", !want);
      const hT = want ? p.getBoundingClientRect().height : 0;
      p._tl = G.timeline({ defaults: EXPAND, onComplete: () => {
        p._tl = null;
        if (!want) it.classList.remove("is-open", "is-closing");
        G.set([p].concat(kids), { clearProps: "height,overflow,opacity,transform" });
        relayout();
        if (want) moment(it);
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
      const keys = desk.matches ? ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"] : ["ArrowDown", "ArrowUp", "Home", "End"];
      if (!keys.includes(e.key)) return;
      const btns = items.map(btn), i = btns.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      const fwd = e.key === "ArrowRight" || e.key === "ArrowDown";
      const n = e.key === "Home" ? 0 : e.key === "End" ? btns.length - 1 : (i + (fwd ? 1 : -1) + btns.length) % btns.length;
      btns[n].focus();
      if (desk.matches) select(items[n]);
    });

    selectComponent = (id, focus) => {
      const it = items.find((x) => x.id === id);
      if (!it) return;
      if (desk.matches) select(it); else toggle(it, false, true);
      scrollToEl(desk.matches ? cpx : it);
      if (focus) btn(it).focus({ preventScroll: true });
    };
    // arriving with #training and the like: select or open that component
    const fromHash = () => selectComponent(decodeURIComponent(location.hash.slice(1)), true);
    if (location.hash) window.addEventListener("load", () => requestAnimationFrame(fromHash), { once: true });
    window.addEventListener("hashchange", fromHash);

    // first view: the tabs rise, then the plate; then the shown component's moment
    const heads = items.map((it) => $(".hvx__head", it));
    if (animated && !onScreen(cpx)) {
      const plate = desk.matches ? [panel(current)] : [];
      G.set(heads.concat(plate), { opacity: 0, y: 12 });
      firstView(cpx, () => {
        G.to(heads, { opacity: 1, y: 0, duration: 0.55, ease: EASE, stagger: uneven([0, 0.05, 0.09]), clearProps: "opacity,transform" });
        if (plate.length) G.to(plate, { opacity: 1, y: 0, duration: 0.7, ease: EASE, delay: 0.15, clearProps: "opacity,transform", onComplete: () => { if (desk.matches) moment(current); } });
      });
    } else if (desk.matches) firstView(cpx, () => moment(current));
  }

  /* ---------- 2. the loop ---------- */
  const loop = $("[data-loop]");
  if (loop) {
    const svg = $("svg", loop), nodes = $$(".hv-node", loop);
    // first view: drawn once
    if (animated && !onScreen(loop)) {
      const draws = $$(".hv-loop__fwd, .hv-loop__mask", svg);
      const fades = $$(".hv-loop__head, .hv-loop__back-head, .hv-loop__e", svg);
      G.set(draws, { strokeDasharray: 1, strokeDashoffset: 1 });
      G.set(nodes, { opacity: 0, y: 8 });
      G.set(fades, { opacity: 0 });
      firstView(loop, () => {
        const fwd = $$(".hv-loop__fwd", svg);
        G.timeline({ onComplete: () => { G.set(draws, { clearProps: "strokeDasharray,strokeDashoffset" }); G.set([...nodes, ...fades], { clearProps: "opacity,transform" }); } })
          .to(nodes[0], { opacity: 1, y: 0, duration: 0.55, ease: EASE }, 0)
          .to(fwd[0], { strokeDashoffset: 0, duration: 0.3, ease: "power2.out" }, 0.25)
          .to(fwd.slice(1), { strokeDashoffset: 0, duration: 0.45, ease: "power2.out" }, 0.5)
          .to($$(".hv-loop__head", svg), { opacity: 1, duration: 0.2, ease: "power1.out" }, 0.9)
          .to(nodes.slice(1), { opacity: 1, y: 0, duration: 0.55, ease: EASE, stagger: 0.07 }, 0.85)
          .to($$(".hv-loop__e:not(.hv-loop__e--back)", svg), { opacity: 1, duration: 0.4, ease: "power1.out", stagger: 0.05 }, 1.0)
          .to($$(".hv-loop__mask", svg), { strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut" }, 1.35)
          .to($$(".hv-loop__back-head, .hv-loop__e--back", svg), { opacity: 1, duration: 0.4, ease: "power1.out" }, 2.1);
      });
    }

    // each box: a hover or focus lights it and its lines; a click selects that component below
    const light = (id) => {
      nodes.forEach((n) => n.classList.toggle("is-hi", n.dataset.node === id));
      $$(".hv-loop__fwd, .hv-loop__head", svg).forEach((el) => el.classList.toggle("is-hi", !!id && (id === "dataset" || el.dataset.to.split(" ").includes(id))));
      $$(".hv-loop__back, .hv-loop__back-head", svg).forEach((el) => el.classList.toggle("is-hi", !!id));
    };
    nodes.forEach((n) => {
      const a = $("a", n);
      n.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && fine.matches) light(n.dataset.node); });
      n.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") light(null); });
      a.addEventListener("focus", () => light(n.dataset.node));
      a.addEventListener("blur", () => light(null));
      a.addEventListener("click", (e) => {
        if (!selectComponent) return;
        e.preventDefault();
        e.stopPropagation(); // Lenis's anchor handling would scroll to #id, which has no box on wide screens
        light(null);
        selectComponent(n.dataset.node, true);
        if (history.replaceState) history.replaceState(null, "", "#" + n.dataset.node);
      });
    });
  }

  /* ---------- 4. Partner with us: the groups rise once ---------- */
  const roles = $("[data-roles]");
  if (roles && animated && !onScreen(roles)) {
    const li = $$(":scope > li", roles);
    G.set(li, { opacity: 0, y: 14 });
    firstView(roles, () => G.to(li, { opacity: 1, y: 0, duration: 0.5, ease: EASE, stagger: uneven([0, 0.06, 0.1]), clearProps: "opacity,transform" }));
  }
});
