/* Apex Bionet: data charts (1 Dec 2026; round 2, 2 Dec 2026; 4 Dec 2026).
   Markup: svg.chart[data-chart] written by lesion_chart() and growth_chart() in tools/build_pages.py.
   Since 4 Dec 2026 (second round) the charts are only on the challenge model pages (the Clostridium page's
   Day-28 endpoint, and since 21 Dec 2026 the Newcastle disease page's survival and temperature charts); the
   Services vaccine row no longer has them, so the code that redrew them each time a Services row opened is
   gone.
   - bars: each bar grows from the baseline (scaleY, transform only), its value follows, then the p-value bracket.
   - lines: the control line draws, then the challenged line, then the points, the shaded gap and the labels.
   Each chart draws once, on first view. Starting states are set here, so without JS the charts show
   complete; a chart already on screen at load stays complete; under prefers-reduced-motion nothing moves. */
(function () {
  const charts = Array.from(document.querySelectorAll("svg.chart[data-chart]"));
  if (!charts.length || !window.gsap) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;
  const EASE = "expo.out";
  const $$ = (sel, root) => Array.from(root.querySelectorAll(sel));

  // each builder returns a paused timeline from blank to complete
  const build = {
    bars(svg) {
      const rects = $$(".ch-bar rect", svg), vals = $$(".ch-val", svg), sig = $$(".ch-sig", svg);
      const tl = gsap.timeline({ paused: true });
      tl.fromTo(rects, { scaleY: 0, transformOrigin: "50% 100%", transformBox: "fill-box" }, { scaleY: 1, duration: 0.7, ease: EASE, stagger: 0.08, immediateRender: true }, 0)
        .fromTo(vals, { opacity: 0 }, { opacity: 1, duration: 0.3, stagger: 0.08, immediateRender: true }, 0.35)
        .fromTo(sig, { opacity: 0 }, { opacity: 1, duration: 0.35, immediateRender: true }, 0.8);
      return tl;
    },
    lines(svg) {
      const lines = $$(".ch-line", svg), dots = $$(".ch-dot", svg);
      // 21 Dec 2026: the NDV charts add a dashed estimated segment (.ch-est) and the shaded mortality
      // window (.ch-win, .ch-win-t); they fade in with the band, labels and the gap bracket
      const rest = $$(".ch-band, .ch-lab, .ch-gap, .ch-est, .ch-win, .ch-win-t", svg);
      const tl = gsap.timeline({ paused: true });
      lines.forEach((l, i) => tl.fromTo(l, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut", immediateRender: true }, i * 0.18));
      tl.fromTo(dots, { opacity: 0 }, { opacity: 1, duration: 0.25, stagger: 0.03, immediateRender: true }, 0.6)
        .fromTo(rest, { opacity: 0 }, { opacity: 1, duration: 0.4, stagger: 0.08, immediateRender: true }, 1.05);
      return tl;
    },
  };

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      if (e.target._chartTl) e.target._chartTl.play(0);
    });
  }, { rootMargin: "0px 0px -10% 0px" });

  charts.forEach((svg) => {
    const make = build[svg.dataset.chart];
    if (!make) return;
    if (svg.getBoundingClientRect().top < window.innerHeight * 0.85) return; // already on screen: leave it complete
    svg._chartTl = make(svg);
    svg._chartTl.pause(0);
    io.observe(svg);
  });
})();
