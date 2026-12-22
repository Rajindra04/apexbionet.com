/* Apex Bionet: "Partners and field sites across five regions" map (home page, #field-sites).
   1 Dec 2026: moved from company.html and made zoomable. Markup: tools/build_map.py.
   Styles: "Partners and field sites map", "Network map: flags and scroll story", "v1 fixes", "Round 2"
   and "Round 3" in main.css (later blocks win).

   - Selecting a site (its marker or its list item; click, tap, Enter or Space) zooms the map into
     that region by animating the SVG viewBox with GSAP, and a detail card shows the site's number,
     flag, name and description (the HQ also gets its address line).
   - In the card: previous / next step through the six sites; "Back to world map" (or Escape) zooms
     out. Left / Right arrows step while focus is in the map.
   - The markers are HTML buttons laid over the SVG; their positions follow the viewBox every frame,
     so they keep their size while the land zooms. Markers outside the view are hidden.
   - Hovering a marker or list item (mouse only) previews the site in a small panel.
   - Calm on purpose: no glow, no blur, no pulsing, no orbiting dots. Without JS the list gives every site.

   Round 3 (2 Dec 2026): the owner did not like the scroll-driven story; it is gone (no pin, nothing
   scrubbed by the scroll). Instead a timed tour plays by itself:
   - The section is a normal section. Wide screens (861px and up): the map runs the full width, about one
     screen tall. Phones: the map sits in the content column and the card docks under it.
   - When the map is about 40% visible the tour starts, once per page load, and plays the same way however
     the reader scrolls: the lines shoot out from Australia (site 6, our base) to the other five sites
     (DrawSVG, a slight stagger), then the map flies to each site in order, 1 to 6 (an eased move of
     0.9 s that widens on long hops), holds 1 s with the card, and moves on; after Australia it flies
     back out to the world with every line shown and stays there.
   - The site in focus has its whole country filled with its flag (build_map.py: a solid fill in the
     flag's main colour under the flag, clipped to the outline; Nepal is crimson with a blue inner border).
     When the tour moves on, the country fades back to a soft tint, so the finished map shows all six.
   - The tour is a GSAP timeline that drives a clock; the view is a pure function of the clock's time
     (viewAt), so pausing, resuming, resizing and seeking never disagree with the picture.
   - Controls (accessibility, it moves for more than five seconds): a Pause / Play button with six ticks
     showing the progress, and "Replay" once it has finished. A marker, list item, the card's arrows,
     "Back to world map" or Escape take over: the tour pauses there and Play carries on from that point.
     If the map scrolls out of view mid-tour, the tour pauses, and resumes when it is back. It never
     restarts on its own. While it plays by itself the card is not announced (aria-live off).
   - Camera (round 3 performance fix): animating the viewBox redrew the whole map every frame (and --u
     restyled every stroke, and the markers were laid out again). Now the land, the six countries, the lines
     and the markers sit in one layer (.geo__layer) that is moved and scaled with a CSS transform; the
     viewBox never changes. While the map moves, the layer and its parts are GPU layers (will-change:
     transform, class is-gpu), so a frame is only a transform on the GPU. The markers ride in the layer and
     are counter-scaled (transform only, no layout). Strokes keep their width with vector-effect:
     non-scaling-stroke and a --k set once when the view comes to rest, not every frame; at rest the GPU
     layers are dropped and made again, so they are drawn sharp at the new zoom.
   - Reduced motion: no tour, no movement, no controls. The world map with every line and the list; a click
     cuts straight to that site (no zoom animation), its country filled with its flag, and shows the card;
     "Back to world map" cuts back. */
(function (start) {
  const go = () => requestAnimationFrame(() => setTimeout(start, 0)); // after the first frame is painted
  if (document.readyState === "complete") go(); else window.addEventListener("load", go, { once: true });
})(function () {
  const root = document.querySelector("[data-map]");
  if (!root) return;
  const mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mqWide = window.matchMedia("(min-width: 861px)");
  const reduce = () => mqReduce.matches || !window.gsap;
  const svg = root.querySelector(".geo__svg");
  const frame = root.querySelector(".geo__frame");
  const mapEl = root.querySelector(".geo__map");
  const layer = root.querySelector(".geo__layer");
  const pins = Array.from(root.querySelectorAll(".geo__pin"));
  const items = Array.from(root.querySelectorAll(".geo__item"));
  const links = Array.from(root.querySelectorAll(".geo__link"));
  const countries = Array.from(root.querySelectorAll(".geo__country"));
  const panel = root.querySelector(".geo__panel");
  const card = root.querySelector(".geo__card");
  const $ = (sel, el) => (el || root).querySelector(sel);
  const keys = pins.map((p) => p.dataset.site);
  const pinOf = (k) => pins.find((p) => p.dataset.site === k);
  const linkOf = (k) => links.find((l) => l.dataset.site === k);
  const hqPin = pins.find((p) => p.classList.contains("geo__pin--hq"));

  const FULL = svg.viewBox.baseVal;
  const LAND = { x: 0, y: 0, w: FULL.width, h: FULL.height }; // the drawn world, 1000 x 434.8 units
  // wide screens: the map runs the full width of the window, about one screen tall (CSS "Round 3")
  const setMode = () => root.classList.toggle("geo--full", mqWide.matches);
  setMode();
  const isFull = () => root.classList.contains("geo--full");
  const docked = () => getComputedStyle(card).position === "static"; // phones: the card sits under the map
  // the shape of the map on screen: the land's own shape, or the frame's when it runs the full width
  const ratio = () => (isFull() && mapEl.clientWidth ? mapEl.clientHeight / mapEl.clientWidth : LAND.h / LAND.w);

  // the whole world: the drawn land itself, or (full width) the land fitted into the frame, ocean around it
  const world = () => {
    if (!isFull()) return Object.assign({}, LAND);
    const W = mapEl.clientWidth, H = mapEl.clientHeight;
    const s = Math.min((W * 0.94) / LAND.w, (H * 0.9) / LAND.h); // px per map unit
    const w = W / s, h = H / s;
    return { x: LAND.w / 2 - w / 2, y: LAND.h / 2 - h / 2, w, h };
  };
  // the region shown for a site: its zoom width (data-zoom, map units across the view)
  const boxFor = (k) => {
    const p = pinOf(k), R = ratio();
    if (isFull()) {
      // the site in the middle of the frame; the card takes a corner away from it (placeCard)
      const W = mapEl.clientWidth;
      const w = (parseFloat(p.dataset.zoom) || 300) * Math.max(1, W / 1440) * 1.15;
      return { x: p._x - w / 2, y: p._y - (w * R) / 2, w, h: w * R };
    }
    // phones zoom a little closer (the frame is small); the view stays on the land
    const w = Math.min(LAND.w, (parseFloat(p.dataset.zoom) || 240) * (docked() ? 0.7 : 1)), h = w * R;
    const fx = docked() ? 0.5 : 0.62, fy = docked() ? 0.5 : 0.42;
    return clampBox({ x: p._x - w * fx, y: p._y - h * fy, w, h });
  };
  const clampBox = (b) => {
    if (isFull()) return b;
    return { x: Math.max(0, Math.min(LAND.w - b.w, b.x)), y: Math.max(0, Math.min(LAND.h - b.h, b.y)), w: b.w, h: b.h };
  };
  // one smooth eased move between two views: the centre glides, and on a long hop the view widens on the
  // way (a gentle arc out and back in) so the reader keeps their bearings; p is the eased progress 0 to 1
  const fly = (a, b, p) => {
    const R = ratio(), W0 = world();
    const ax = a.x + a.w / 2, ay = a.y + a.h / 2, bx = b.x + b.w / 2, by = b.y + b.h / 2;
    const span = Math.hypot(bx - ax, (by - ay) / R);
    const base = a.w + (b.w - a.w) * p;
    const mid = Math.min(W0.w, Math.max(a.w, b.w, span * 1.25));
    const bump = Math.max(0, mid - (a.w + b.w) / 2) * Math.sin(Math.PI * p);
    const w = Math.min(W0.w, base + bump), h = w * R;
    const cx = ax + (bx - ax) * p, cy = ay + (by - ay) * p;
    return clampBox({ x: cx - w / 2, y: cy - h / 2, w, h });
  };

  const vb = world(); // the current view
  let active = null, hovered = null, tween = null;

  /* ── view: the camera (round 3) ───────────────────────────────────── */
  // the layer's own size is the world view's (b0 px per map unit); a view is a translate and a scale k on it
  let b0 = 1, k = 1, lastInv = 0, gpuOn = false, moving = false;
  const sizeLayer = () => {
    b0 = mapEl.clientWidth / world().w || 1;
    layer.style.width = (LAND.w * b0).toFixed(2) + "px";
    layer.style.height = (LAND.h * b0).toFixed(2) + "px";
  };
  const apply = () => {
    const s = mapEl.clientWidth / vb.w; // px per map unit on screen
    k = s / b0;
    layer.style.transform = `translate3d(${(-vb.x * s).toFixed(2)}px, ${(-vb.y * s).toFixed(2)}px, 0) scale(${k.toFixed(5)})`;
    const inv = 1 / k; // the markers keep their size
    if (Math.abs(inv - lastInv) > 1e-5) {
      lastInv = inv; const tr = `scale(${inv.toFixed(5)})`; pins.forEach((p) => { p.style.transform = tr; });
      // 3 Dec 2026 (second fix): the stroke width (--k) is NOT set here. Setting it every frame restyled and
      // repainted every outline each frame (traced: 0.7 style recalcs and 1.9 paints a frame, p90 50 ms).
      // It is set once per rest (rest()); during a move the land and the six countries are GPU layers scaled
      // by the same factor, so all outlines keep one thickness relative to each other.
    }
    pins.forEach((p) => {
      const x = (p._x - vb.x) / vb.w, y = (p._y - vb.y) / vb.h;
      const out = x < -0.02 || x > 1.02 || y < -0.04 || y > 1.04;
      if (out !== p._out) { p._out = out; p.classList.toggle("is-out", out); p.tabIndex = out ? -1 : 0; }
    });
    if (hovered && !panel.hidden) place(pinOf(hovered));
  };
  const setGpu = (on) => { if (on !== gpuOn) { gpuOn = on; layer.classList.toggle("is-gpu", on); } };
  // a move begins: the layer and its parts become GPU layers (drawn once, then only transformed)
  const go = () => { moving = true; setGpu(true); };
  // the view has come to rest: the strokes are set once for this zoom, and the GPU layers are dropped (a
  // will-change layer keeps the scale it was drawn at, so it would look soft after zooming in) and, while the
  // tour runs, made again two frames later, drawn sharp, ready for the next move
  const rest = () => {
    moving = false;
    layer.style.setProperty("--k", k.toFixed(4));
    if (!gpuOn) return;
    setGpu(false);
    if (driving()) requestAnimationFrame(() => requestAnimationFrame(() => { if (driving() && tour && !tour.paused()) setGpu(true); }));
  };
  const setView = (b) => { vb.x = b.x; vb.y = b.y; vb.w = b.w; vb.h = b.h; apply(); };
  pins.forEach((p) => { p._x = parseFloat(p.dataset.x); p._y = parseFloat(p.dataset.y); });

  const ease = window.gsap ? gsap.parseEase("power2.inOut") : (t) => t;
  const MOVE = 0.9; // round 3 fix: was 1.2 s
  // a hand-driven move (a click, the card's arrows, Back): the same flight as the tour
  const zoomTo = (box, onDone) => {
    if (tween) tween.kill();
    hidePanel();
    // reduced motion: no movement; the view cuts straight to the site (or back to the world), so its country
    // and flag can be seen
    if (reduce()) { tween = null; setView(box); rest(); if (onDone) onDone(); return; }
    const from = Object.assign({}, vb), to = box, o = { p: 0 };
    root.classList.add("is-moving");
    go();
    tween = gsap.to(o, { p: 1, duration: MOVE, ease: "none",
      onUpdate: () => setView(fly(from, to, ease(o.p))),
      onComplete: () => { tween = null; root.classList.remove("is-moving"); rest(); if (onDone) onDone(); } });
  };

  /* ── card ─────────────────────────────────────────────────────────── */
  const fillCard = (k) => {
    const p = pinOf(k);
    $(".geo__card-n", card).textContent = p.dataset.n;
    $(".geo__card-name", card).textContent = p.dataset.name;
    $(".geo__card-desc", card).textContent = p.dataset.desc;
    const flag = $(".geo__flag--card", card);
    if (flag && p.dataset.flag) flag.src = p.dataset.flag;
    const hq = $(".geo__card-hq", card);
    hq.hidden = !p.dataset.hq;
    hq.textContent = p.dataset.hq || "";
  };
  // the card never covers the site in focus: it takes the first corner (lower left, lower right, upper
  // left) whose box keeps clear of where the site will be once the map has arrived. The upper right
  // holds the tour's controls.
  const placeCard = (k) => {
    if (docked()) { card.removeAttribute("data-corner"); return; }
    const b = boxFor(k), p = pinOf(k);
    const W = mapEl.clientWidth, H = mapEl.clientHeight;
    const sx = ((p._x - b.x) / b.w) * W, sy = ((p._y - b.y) / b.h) * H;
    const was = card.hidden; card.hidden = false;
    const cw = card.offsetWidth, ch = card.offsetHeight;
    card.hidden = was;
    const m = Math.min(40, Math.max(12, window.innerWidth * 0.03)), pad = 22; // the CSS inset: clamp(0.75rem, 3vw, 2.5rem)
    const boxes = {
      bl: [m, H - m - ch], br: [W - m - cw, H - m - ch], tl: [m, m],
    };
    const clear = (c) => { const [x, y] = boxes[c]; return sx < x - pad || sx > x + cw + pad || sy < y - pad || sy > y + ch + pad; };
    card.dataset.corner = ["bl", "br", "tl"].find(clear) || "bl";
  };
  const showCard = (k, dir) => {
    const wasHidden = card.hidden;
    if (reduce()) { fillCard(k); placeCard(k); card.hidden = false; return; }
    if (wasHidden) {
      fillCard(k); placeCard(k); card.hidden = false;
      gsap.fromTo(card, { opacity: 0, y: docked() ? 6 : 10 },
        { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", clearProps: "opacity,transform" });
    } else {
      // stepping: the text swaps with a short slide in the direction of travel
      const body = card.querySelectorAll(".geo__card-head, .geo__card-desc, .geo__card-hq");
      gsap.killTweensOf(body);
      gsap.to(body, { opacity: 0, x: -8 * dir, duration: 0.12, ease: "power1.in", onComplete: () => {
        fillCard(k); placeCard(k);
        gsap.fromTo(body, { opacity: 0, x: 10 * dir }, { opacity: 1, x: 0, duration: 0.3, ease: "power3.out", clearProps: "opacity,transform" });
      } });
    }
  };
  const hideCard = (now) => {
    if (card.hidden) return;
    if (reduce() || now) { gsap.killTweensOf(card); card.hidden = true; gsap.set(card, { clearProps: "opacity,transform" }); return; }
    gsap.to(card, { opacity: 0, y: 6, duration: 0.18, ease: "power1.in", onComplete: () => { card.hidden = true; gsap.set(card, { clearProps: "opacity,transform" }); } });
  };

  /* ── countries: the one in focus filled with its flag; the ones seen before keep a soft tint ── */
  const countryOf = (k) => countries.find((c) => c.dataset.site === k);
  const light = (k) => {
    countries.forEach((c) => {
      const on = c.dataset.site === k;
      // 3 Dec 2026 (third round, owner): a country the tour has reached keeps its flag at the dimmed underlay
      // strength (is-seen) for the rest of the tour and after it; the one in focus is a little stronger (is-lit)
      c.classList.toggle("is-lit", on);
      if (on) c.classList.add("is-seen");
    });
  };

  /* ── state ────────────────────────────────────────────────────────── */
  const mark = (k) => {
    light(k);
    pins.forEach((p) => { const on = p.dataset.site === k; p.classList.toggle("is-active", on); p.setAttribute("aria-expanded", on ? "true" : "false"); });
    items.forEach((i) => { const on = i.dataset.site === k; i.classList.toggle("is-active", on); i.setAttribute("aria-expanded", on ? "true" : "false"); });
    links.forEach((l) => l.classList.toggle("is-active", l.dataset.site === k));
    root.classList.toggle("is-zoomed", !!k);
  };
  // hand-driven: show a site (the tour, if any, pauses there)
  const open = (k, dir) => {
    if (!k) return;
    takeOver();
    const prev = active;
    active = k;
    mark(k);
    zoomTo(boxFor(k));
    showCard(k, dir || (prev ? Math.sign(keys.indexOf(k) - keys.indexOf(prev)) || 1 : 1));
  };
  const close = () => {
    takeOver();
    if (!active) return;
    active = null;
    mark(null);
    hideCard();
    zoomTo(world());
  };
  const step = (dir) => {
    if (!active) { open(keys[dir > 0 ? 0 : keys.length - 1], dir); return; }
    const i = keys.indexOf(active);
    open(keys[(i + dir + keys.length) % keys.length], dir);
  };

  /* ── hover preview (mouse only) ───────────────────────────────────── */
  const nameEl = $(".geo__panel-name", panel), descEl = $(".geo__panel-desc", panel);
  function place(pin) {
    const x = ((pin._x - vb.x) / vb.w) * 100, y = ((pin._y - vb.y) / vb.h) * 100; // on screen, from the camera
    panel.style.setProperty("--x", x + "%");
    panel.style.setProperty("--y", y + "%");
    panel.classList.toggle("is-below", y < 22);
    panel.classList.toggle("is-left", x < 18);
    panel.classList.toggle("is-right", x > 80);
  }
  function hidePanel() { panel.hidden = true; panel.classList.remove("is-on"); }
  const hot = (k) => {
    pins.forEach((p) => p.classList.toggle("is-hot", p.dataset.site === k));
    items.forEach((i) => i.classList.toggle("is-hot", i.dataset.site === k));
  };
  const preview = (k) => {
    hovered = k;
    hot(k);
    const pin = k && pinOf(k);
    if (!pin || k === active || pin._out || root.classList.contains("is-moving") || (tour && tour.isActive())) { hidePanel(); return; }
    nameEl.textContent = pin.dataset.name;
    descEl.textContent = pin.dataset.desc;
    place(pin);
    const wasHidden = panel.hidden;
    panel.hidden = false;
    if (wasHidden && !reduce()) { panel.classList.remove("is-on"); void panel.offsetWidth; }
    panel.classList.add("is-on");
  };
  const isMouse = (e) => !e.pointerType || e.pointerType === "mouse";

  [...pins, ...items].forEach((el) => {
    const k = el.dataset.site;
    el.addEventListener("pointerenter", (e) => { if (isMouse(e)) preview(k); });
    el.addEventListener("pointerleave", (e) => { if (isMouse(e)) preview(null); });
    el.addEventListener("click", () => { preview(null); if (active === k && !driving()) close(); else open(k); });
  });
  pins.forEach((p) => {
    p.addEventListener("focus", () => hot(p.dataset.site));
    p.addEventListener("blur", () => { if (!hovered) hot(null); });
  });
  card.querySelectorAll(".geo__step").forEach((b) => b.addEventListener("click", () => step(parseInt(b.dataset.step, 10))));
  $(".geo__back", card).addEventListener("click", () => {
    const k = active;
    close();
    const pin = pinOf(k);
    if (pin) pin.focus({ preventScroll: true });
  });

  document.addEventListener("keydown", (e) => {
    if (!active && !(root.contains(document.activeElement) && /^Arrow(Left|Right)$/.test(e.key))) return;
    if (e.key === "Escape") {
      if (document.querySelector(".nav__item.is-open")) return; // the menu takes Escape first
      const inside = root.contains(document.activeElement), k = active;
      close();
      if (inside && k) pinOf(k).focus({ preventScroll: true });
    } else if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && root.contains(document.activeElement)) {
      if (e.target.closest(".geo__ctrl")) return;
      e.preventDefault();
      step(e.key === "ArrowRight" ? 1 : -1);
    }
  });

  /* ── the tour (round 3) ───────────────────────────────────────────── */
  const INTRO = 1.6, HOLD = 1.0;   // lines and markers, then a short look at the world; each site's hold (round 3 fix: was 2.5 s)
  const starts = keys.map((_, i) => INTRO + i * (MOVE + HOLD)); // when the move to site i begins
  const OUTRO = INTRO + keys.length * (MOVE + HOLD);           // when the move back to the world begins
  const END = OUTRO + MOVE;
  const FOCUS_LEAD = 0.35;                // the card and the flag arrive a moment before the map settles
  // the view at tour time t: the world, a move, or a hold on a site
  const viewAt = (t) => {
    if (t < starts[0]) return world();
    if (t >= END) return world();
    if (t >= OUTRO) return fly(boxFor(keys[keys.length - 1]), world(), ease((t - OUTRO) / MOVE));
    let i = keys.length - 1;
    while (i > 0 && t < starts[i]) i--;
    const into = t - starts[i];
    if (into >= MOVE) return boxFor(keys[i]);
    return fly(i ? boxFor(keys[i - 1]) : world(), boxFor(keys[i]), ease(into / MOVE));
  };
  // the site in focus at tour time t (-1: none)
  const focusAt = (t) => {
    for (let i = keys.length - 1; i >= 0; i--) {
      const next = i + 1 < keys.length ? starts[i + 1] : OUTRO;
      if (t >= starts[i] + MOVE - FOCUS_LEAD && t < next) return i;
    }
    return -1;
  };

  let tour = null, clock = { t: 0 }, manual = false, userPaused = false, inView = false, started = false, done = false;
  let ctrl = null, playBtn = null, tickEls = [];
  const driving = () => !!tour && !manual && !done; // the tour, not the reader, holds the view

  // is the tour moving the map at time t (a move to a site, or back to the world)?
  const movingAt = (t) => (t >= OUTRO && t < END) || starts.some((s0) => t >= s0 && t < s0 + MOVE);
  const render = () => {
    if (manual) return;
    const t = clock.t;
    setView(viewAt(t));
    const mv = movingAt(t);
    if (mv && !moving) go(); else if (!mv && moving) rest();
    const i = focusAt(t), k = i < 0 ? null : keys[i];
    tickEls.forEach((el, n) => el.classList.toggle("is-on", t >= starts[n] + MOVE - FOCUS_LEAD));
    if (k !== active) {
      const prev = active;
      active = k;
      mark(k);
      if (k) showCard(k, prev ? Math.sign(keys.indexOf(k) - keys.indexOf(prev)) || 1 : 1); else hideCard();
    }
    if (t >= END - 1e-3 && !done) finishTour(); // END is a sum of floats; GSAP stops the clock at a rounded value
  };

  const ICONS = {
    pause: '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="3.5" y="3" width="3" height="10" rx="0.6"/><rect x="9.5" y="3" width="3" height="10" rx="0.6"/></svg>',
    play: '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4.5 2.8v10.4a.6.6 0 0 0 .9.5l8-5.2a.6.6 0 0 0 0-1l-8-5.2a.6.6 0 0 0-.9.5z"/></svg>',
    replay: '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 2.5a5.5 5.5 0 1 1-5.3 7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M1.6 3.2v3.9h3.9z"/></svg>',
  };
  const LABELS = { pause: ["Pause", "Pause the map tour"], play: ["Play", "Play the map tour"], replay: ["Replay", "Replay the map tour"] };
  const setButton = (state) => {
    if (!playBtn || playBtn.dataset.state === state) return;
    playBtn.dataset.state = state;
    playBtn.innerHTML = ICONS[state] + `<span class="geo__play-t">${LABELS[state][0]}</span>`;
    playBtn.setAttribute("aria-label", LABELS[state][1]);
  };
  // while the tour runs by itself the card's changes are not announced; by hand they are
  const announce = (on) => card.setAttribute("aria-live", on ? "polite" : "off");

  // play only when started, in view, not paused by the reader and not taken over by hand
  const sync = () => {
    if (!tour) return;
    const run = started && inView && !userPaused && !manual && !done;
    if (run && tour.paused()) { setGpu(true); tour.play(); }
    else if (!run && !tour.paused()) { tour.pause(); if (!tween) rest(); }
    setButton(done ? "replay" : (userPaused || manual) ? "play" : "pause");
  };
  // a click, the card's arrows, Back or Escape: the tour stops where it is and the reader drives
  function takeOver() {
    announce(true);
    if (!tour || done) return;
    if (!manual) {
      manual = true;
      userPaused = true;
      // taken over before the lines were drawn: finish the opening at once (the clock's view is ignored now)
      if (clock.t < starts[0]) tour.time(starts[0]);
    }
    sync();
  }
  // Play after taking over: carry on from the site on screen (or the next one after the last seen)
  const resume = () => {
    userPaused = false;
    setButton("pause");
    announce(false);
    if (!manual) { sync(); return; }
    let t;
    if (active) {
      const i = keys.indexOf(active);
      t = i + 1 < keys.length ? starts[i + 1] : OUTRO; // the move away from this site; the view already matches
      settleThen(boxFor(active), t);
    } else {
      // at the world: fly straight to the next site the tour had not reached
      const i = Math.max(0, Math.min(keys.length - 1, keys.findIndex((_, n) => clock.t < starts[n] + MOVE)));
      const k = keys[i];
      active = k; mark(k); showCard(k, 1);
      zoomTo(boxFor(k), () => { manual = false; clock.t = starts[i] + MOVE; tour.time(clock.t); render(); sync(); });
      return;
    }
  };
  // finish any hand-driven move, then hand the view back to the tour clock at time t
  function settleThen(box, t) {
    if (tween) { tween.progress(1); }
    setView(box);
    manual = false;
    clock.t = t;
    tour.time(t);
    render();
    sync();
  }
  const finishTour = () => {
    done = true;
    countries.forEach((c) => c.classList.add("is-seen")); // the finished world map shows all six flags
    links.forEach((l) => l.classList.remove("is-active"));
    sync();
  };
  const replay = () => {
    done = false; manual = false; userPaused = false;
    announce(false);
    countries.forEach((c) => c.classList.remove("is-lit", "is-seen"));
    active = null; mark(null); hideCard(true);
    const go = () => { manual = false; clock.t = starts[0]; tour.time(starts[0]); render(); sync(); };
    // if a site is open, fly back to the world first; the lines are already there
    if (vb.w < world().w * 0.98) { manual = true; zoomTo(world(), go); } else go();
  };

  const buildTour = () => {
    root.classList.add("geo--tour");
    announce(false);
    // phones: the docked card keeps its place while hidden; give it real content from the start, so it is
    // as tall before the first site as during the tour (nothing below the map moves)
    if (card.hidden) fillCard(keys[0]);
    if (window.DrawSVGPlugin) gsap.registerPlugin(DrawSVGPlugin);
    const others = pins.filter((p) => p !== hqPin);
    // starting state (JS only): no lines, only the HQ marker
    if (window.DrawSVGPlugin) gsap.set(links, { drawSVG: "0% 0%", opacity: 0 });
    else gsap.set(links, { opacity: 0 });
    gsap.set(others, { opacity: 0 }); // opacity only: the camera owns the markers' transform

    tour = gsap.timeline({ paused: true, onComplete: () => { if (!done && !manual) finishTour(); } });
    // the lines shoot out of Australia, quickly, with a slight stagger; each marker appears as its line lands
    keys.forEach((k, i) => {
      const l = linkOf(k), p = pinOf(k);
      if (!l) return;
      const at = 0.15 + i * 0.09;
      tour.set(l, { opacity: 1 }, at);
      if (window.DrawSVGPlugin) tour.fromTo(l, { drawSVG: "0% 0%" }, { drawSVG: "0% 100%", duration: 0.7, ease: "power3.out", immediateRender: false }, at);
      tour.to(p, { opacity: 1, duration: 0.3, ease: "power1.out" }, at + 0.45);
    });
    tour.to(clock, { t: END, duration: END, ease: "none", onUpdate: render }, 0);

    // the controls: six ticks and the Pause / Play / Replay button, in the map's upper right corner
    ctrl = document.createElement("div");
    ctrl.className = "geo__ctrl";
    ctrl.innerHTML = `<div class="geo__steps" aria-hidden="true">${keys.map(() => "<i></i>").join("")}</div>` +
      '<button class="geo__play" type="button"></button>';
    mapEl.appendChild(ctrl);
    tickEls = Array.from(ctrl.querySelectorAll(".geo__steps i"));
    playBtn = ctrl.querySelector(".geo__play");
    setButton("pause");
    playBtn.addEventListener("click", () => {
      const s = playBtn.dataset.state;
      if (s === "replay") replay();
      else if (s === "pause") { userPaused = true; announce(true); sync(); }
      else resume();
    });

    // start at about 40% visible; pause when it is mostly out of view, resume when it is back
    const io = new IntersectionObserver((es) => {
      const r = es[es.length - 1].intersectionRatio;
      if (!started && r >= 0.4) { started = true; inView = true; }
      else if (started) inView = inView ? r > 0.15 : r >= 0.4;
      sync();
    }, { threshold: [0, 0.15, 0.4, 0.6, 1] });
    io.observe(frame);
  };

  // a resize keeps the open site, the tour's view or the world framed
  let rz = 0;
  const reframe = () => {
    setMode();
    sizeLayer();
    if (tween) tween.progress(1);
    if (driving()) render();
    else setView(active ? boxFor(active) : world());
    rest();
    if (active) placeCard(active);
  };
  window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(reframe, 150); });
  mqWide.addEventListener && mqWide.addEventListener("change", reframe);
  mqReduce.addEventListener && mqReduce.addEventListener("change", () => {
    // motion turned off mid-tour: finish at once (the world, every line), no controls
    if (tour && reduce()) { tour.progress(1); clock.t = END; manual = false; render(); finishTour(); if (ctrl) ctrl.hidden = true; }
  });

  sizeLayer();
  setView(world());
  rest();
  // no tour (reduced motion, or no IntersectionObserver): the world map shows all six flags from the start
  if (reduce() || !("IntersectionObserver" in window)) countries.forEach((c) => c.classList.add("is-seen"));
  if (!reduce() && "IntersectionObserver" in window) buildTour();
});
