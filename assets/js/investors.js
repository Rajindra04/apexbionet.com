/* Investor and Strategic Partnership (investors.html) and the home teaser (index.html #investors).
   4 Dec 2026, round 2 of the redesign (tools/build_pages.py writes the markup).
   - [data-net]   the ball-and-stick network in the opening band. Each flag drifts a few pixels on its own slow,
                  smooth loop (two sines, 6 to 10 s, out of phase) and the lines from Melbourne stretch with
                  them. Transforms only; runs only while the band is on screen; still under reduced motion.
                  A tap shows a country's name (hover and focus are CSS).
   - [data-ill]   the centre figure: the logo in its ring, the four platform cards and the Foundation. The
                  connectors (card to ring, posts down to the Foundation) are measured from the layout and drawn
                  in one SVG (wide screens only). Once on first view: the ring draws, the logo fades in, the
                  connectors draw out, the cards rise, the Foundation slides in.
   - [data-ill-mini] the home teaser: the ring draws, the logo fades in, the four names rise.
   - [data-paths], [data-welcome]: the ruled lists rise once.
   A piece already on screen at load stays still. Reduced motion, no GSAP or no IntersectionObserver: static. */
(function (start) {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true }); else start();
})(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const NS = "http://www.w3.org/2000/svg";
  const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hasIO = "IntersectionObserver" in window;
  const reduce = reduceMQ.matches || !window.gsap || !hasIO;

  // the opening band's lab clip runs slowly
  $$("video[data-slow]").forEach((v) => { v.defaultPlaybackRate = 0.6; v.playbackRate = 0.6; v.addEventListener("play", () => { v.playbackRate = 0.6; }); });

  /* ── 1. the network ── */
  $$("[data-net]").forEach((net) => {
    // a tap shows the name; one at a time, a tap elsewhere closes it
    $$(".inv-flag", net).forEach((f) => f.addEventListener("click", () => {
      const on = !f.classList.contains("is-open");
      $$(".inv-flag.is-open", net).forEach((x) => x.classList.remove("is-open"));
      f.classList.toggle("is-open", on);
    }));
    document.addEventListener("click", (e) => { if (!net.contains(e.target)) $$(".inv-flag.is-open", net).forEach((x) => x.classList.remove("is-open")); });

    if (reduceMQ.matches || !hasIO) return;
    const hq = $(".inv-flag--hq", net);
    const flags = $$(".inv-flag:not(.inv-flag--hq)", net);
    const lines = flags.map((f) => $(`.ivx-net__line[data-iso="${f.dataset.iso}"]`, net));
    const pct = (el, k) => parseFloat(el.style.getPropertyValue(k)) / 100;
    // drift per node: amplitude (px) and period (s) on each axis, and a phase; Melbourne moves least
    const SEED = [[2, 1.6, 9.2, 7.4, 0.3], [4, 3.2, 7.1, 8.6, 1.9], [3.4, 4, 9.6, 6.3, 4.1], [4.2, 3, 6.4, 9.1, 2.6], [3, 4.4, 8.3, 6.8, 5.3], [3.8, 3.4, 7.7, 9.8, 0.9]];
    const nodes = [hq, ...flags].map((el, i) => {
      const [ax, ay, px, py, ph] = SEED[i % SEED.length];
      return { el, bx: pct(el, "--x"), by: pct(el, "--y"), ax, ay, wx: (2 * Math.PI) / px, wy: (2 * Math.PI) / py, ph };
    });
    let W = 0, H = 0;
    const size = () => { const r = net.getBoundingClientRect(); W = r.width; H = r.height; };
    size();
    new ResizeObserver(size).observe(net);
    const pos = (n, t) => [n.bx * W + n.ax * Math.sin(t * n.wx + n.ph), n.by * H + n.ay * Math.sin(t * n.wy + n.ph * 1.7)];
    const frame = (now) => {
      const t = now / 1000;
      const [hx, hy] = pos(nodes[0], t);
      nodes.forEach((n, i) => {
        const [x, y] = pos(n, t);
        n.el.style.transform = `translate(${(x - n.bx * W).toFixed(2)}px, ${(y - n.by * H).toFixed(2)}px)`;
        const line = i && lines[i - 1];
        if (!line) return;
        const dx = x - hx, dy = y - hy, base = Math.hypot(n.bx * W - nodes[0].bx * W, n.by * H - nodes[0].by * H) || 1;
        line.style.transform = `translate(${(hx - nodes[0].bx * W).toFixed(2)}px, ${(hy - nodes[0].by * H).toFixed(2)}px) rotate(${Math.atan2(dy, dx).toFixed(4)}rad) scaleX(${(Math.hypot(dx, dy) / base).toFixed(4)})`;
      });
      raf = requestAnimationFrame(frame);
    };
    let raf = 0;
    const run = (on) => {
      if (on && !raf) raf = requestAnimationFrame(frame);
      if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    };
    new IntersectionObserver((es) => run(es[es.length - 1].isIntersecting)).observe(net);
    reduceMQ.addEventListener?.("change", (e) => {
      if (!e.matches) return;
      run(false);
      [...nodes.map((n) => n.el), ...lines].forEach((el) => el && (el.style.transform = ""));
    });
  });

  /* ── 2. the centre figure's connectors, measured from the layout ── */
  const svgEl = (tag, attrs) => {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    return e;
  };
  const layoutLinks = (ill) => {
    const svg = $(".ivx-ill__links", ill), ringSvg = $(".ivx-ring__svg", ill), found = $("[data-found]", ill);
    svg.replaceChildren();
    if (getComputedStyle(svg).display === "none") return;
    const R = ill.getBoundingClientRect();
    svg.setAttribute("viewBox", `0 0 ${R.width.toFixed(1)} ${R.height.toFixed(1)}`);
    const rr = ringSvg.getBoundingClientRect(), k = rr.width / 460;
    const cx = rr.left - R.left + 230 * k, cy = rr.top - R.top + 230 * k, r = 170 * k;
    const f = (v) => v.toFixed(1);
    // each side: a line from the ring's edge (at the horizontal) out to a spine, then along it to each card
    [["a", "c", -1], ["b", "d", 1]].forEach(([top, bot, side]) => {
      const ex = cx + side * r;
      const cards = [top, bot].map((a) => $(`.ivx-card--${a}`, ill));
      const edge = (b) => (side < 0 ? b.right : b.left) - R.left;
      const rects = cards.map((c) => c.getBoundingClientRect());
      const spine = (ex + edge(rects[0])) / 2;
      const sx = side < 0 ? Math.min(spine, ex - 18) : Math.max(spine, ex + 18);
      cards.forEach((card, i) => {
        const b = rects[i], y = b.top - R.top + b.height * 0.5;
        svg.appendChild(svgEl("path", { d: `M${f(ex)} ${f(cy)}H${f(sx)}V${f(y)}H${f(edge(b))}`, class: "ivx-link", pathLength: "1", "data-k": card.dataset.node }));
      });
      svg.appendChild(svgEl("circle", { cx: f(ex), cy: f(cy), r: "4", class: "ivx-joint" }));
    });
    // posts down onto the Foundation: from the ring's foot and from the two lower cards
    const fy = found.getBoundingClientRect().top - R.top;
    const feet = [[cx, cy + r], ...$$(".ivx-card--c, .ivx-card--d", ill).map((el) => { const b = el.getBoundingClientRect(); return [b.left - R.left + b.width / 2, b.bottom - R.top]; })];
    feet.forEach(([x, y]) => { if (fy - y > 2) svg.appendChild(svgEl("path", { d: `M${f(x)} ${f(y)}V${f(fy)}`, class: "ivx-post", pathLength: "1" })); });
  };
  $$("[data-ill]").forEach((ill) => {
    layoutLinks(ill);
    let t = 0;
    new ResizeObserver(() => {
      clearTimeout(t);
      t = setTimeout(() => {
        layoutLinks(ill);
        if (ill._hidden) { gsap.set($$(".ivx-link, .ivx-post", ill), { strokeDasharray: 1, strokeDashoffset: 1 }); gsap.set($$(".ivx-joint", ill), { opacity: 0 }); }
      }, 120);
    }).observe(ill);
    // hover or focus on a card: its connector turns maroon (drawn on top), the others step back
    $$(".ivx-card", ill).forEach((card) => {
      const hot = (on) => {
        ill.classList.toggle("has-hot", on);
        $$(".ivx-link", ill).forEach((p) => {
          const me = on && p.dataset.k === card.dataset.node;
          p.classList.toggle("is-hot", me);
          if (me) { const svg = p.parentNode; svg.appendChild(p); $$(".ivx-joint", svg).forEach((j) => svg.appendChild(j)); }
        });
      };
      card.addEventListener("mouseenter", () => hot(true));
      card.addEventListener("mouseleave", () => hot(false));
      card.addEventListener("focusin", () => hot(true));
      card.addEventListener("focusout", () => hot(false));
    });
  });

  if (reduce) return;

  const draw = (els) => gsap.set(els, { strokeDasharray: 1, strokeDashoffset: 1 });
  const clearDraw = (els) => gsap.set(els, { clearProps: "strokeDasharray,strokeDashoffset" });

  // the ring: arcs draw in turn, the logo fades in, the labels follow
  const ringHide = (root) => {
    draw($$(".ivx-ring__arc", root));
    gsap.set($("[data-core]", root), { opacity: 0, scale: 0.96 });
    gsap.set($$(".ivx-ring__l", root), { opacity: 0 });
  };
  const ringIn = (root, tl, at) => {
    tl.to($$(".ivx-ring__arc", root), { strokeDashoffset: 0, duration: 0.8, ease: "power2.inOut", stagger: 0.18 }, at)
      .to($("[data-core]", root), { opacity: 1, scale: 1, duration: 0.6, ease: "power3.out" }, at + 0.45)
      .to($$(".ivx-ring__l", root), { opacity: 1, duration: 0.4, ease: "power1.out", stagger: 0.12 }, at + 0.6);
  };
  const ringClear = (root) => {
    clearDraw($$(".ivx-ring__arc", root));
    gsap.set([$("[data-core]", root), ...$$(".ivx-ring__l", root)], { clearProps: "opacity,transform" });
  };

  const builders = {
    ill(ill) {
      const cards = $$(".ivx-card", ill), found = $("[data-found]", ill);
      ill._hidden = true;
      ringHide(ill);
      draw($$(".ivx-link, .ivx-post", ill));
      gsap.set($$(".ivx-joint", ill), { opacity: 0 });
      gsap.set(cards, { opacity: 0, y: 22 });
      gsap.set(found, { opacity: 0, x: -36 });
      return () => {
        ill._hidden = false;
        const links = $$(".ivx-link", ill), posts = $$(".ivx-post", ill);
        const tl = gsap.timeline({ onComplete: () => {
          ringClear(ill);
          clearDraw($$(".ivx-link, .ivx-post", ill));
          gsap.set([...cards, found, ...$$(".ivx-joint", ill)], { clearProps: "opacity,transform" });
        } });
        ringIn(ill, tl, 0);
        tl.to($$(".ivx-joint", ill), { opacity: 1, duration: 0.25, ease: "power1.out" }, 1.0)
          .to(links, { strokeDashoffset: 0, duration: 0.6, ease: "power2.out", stagger: 0.08 }, 1.05)
          .to(cards, { opacity: 1, y: 0, duration: 0.55, ease: "power3.out", stagger: 0.09 }, 1.3)
          .to(found, { opacity: 1, x: 0, duration: 0.6, ease: "power3.out" }, 1.75)
          .to(posts, { strokeDashoffset: 0, duration: 0.4, ease: "power2.out", stagger: 0.06 }, 2.0);
      };
    },
    mini(root) {
      const names = $$(".ivx-names li", root);
      ringHide(root);
      gsap.set(names, { opacity: 0, y: 8 });
      return () => {
        const tl = gsap.timeline({ onComplete: () => { ringClear(root); gsap.set(names, { clearProps: "opacity,transform" }); } });
        ringIn(root, tl, 0);
        tl.to(names, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", stagger: 0.07 }, 0.9);
      };
    },
    paths(root) {
      const items = $$(".ivx-list li", root), note = $(".ivx-diff", root);
      gsap.set(items, { opacity: 0, y: 14 });
      gsap.set(note, { opacity: 0, y: 12 });
      return () => gsap.timeline({ onComplete: () => gsap.set([...items, note], { clearProps: "opacity,transform" }) })
        .to(items, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out", stagger: 0.06 }, 0)
        .to(note, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }, 0.45);
    },
    welcome(root) {
      const items = $$(".ivx-list li, .ivx-welcome__btn", root);
      gsap.set(items, { opacity: 0, y: 12 });
      return () => gsap.to(items, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out", stagger: 0.05, clearProps: "opacity,transform" });
    },
  };

  const onScreen = (el) => { const r = el.getBoundingClientRect(); return r.top < window.innerHeight && r.bottom > 0; };
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    const play = e.target._play; e.target._play = null;
    if (play) play();
  }), { rootMargin: "0px 0px -15% 0px" });
  [["[data-ill]", "ill"], ["[data-ill-mini]", "mini"], ["[data-paths]", "paths"], ["[data-welcome]", "welcome"]].forEach(([sel, kind]) => {
    $$(sel).forEach((el) => {
      if (onScreen(el)) return; // on screen at load: leave it still
      el._play = builders[kind](el);
      io.observe(el);
    });
  });
});
