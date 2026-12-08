/* Apex Bionet: scroll motion (GSAP 3.15.1 + ScrollTrigger + SplitText), added 28 Nov 2026.

   Loaded after main.js on every page except contact.html. main.js drives Lenis from
   gsap.ticker and feeds ScrollTrigger, so these reveals follow the smoothed scroll.

   Rules (Emil Kowalski's skills, agreed with the owner on 28 Nov 2026):
   - A few first-view moments per page; each plays once and never replays or reverses.
   - Transform and opacity only, plus a maroon panel (transform) or clip-path for the clip wipe.
   - Ease out (expo.out, the same curve as --ease-out), 0.45 to 0.7 s, short uneven staggers.
   - Starting states are set here, never in CSS, so without JS everything shows.
   - Anything already on screen when the page loads stays still (the scripts are deferred,
     so hiding it would flash). This covers arriving at an anchor such as services.html#assay.
   - After a reveal the inline styles are cleared, so the CSS hover lift and 97% press work.
   - Under prefers-reduced-motion nothing here runs and everything shows in its final state.
   - Hands off: the hero, What we do's hover wipe, the Venn, the header ramp, the menus. */

(function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const canSplit = !!window.SplitText;
  if (canSplit) gsap.registerPlugin(SplitText);

  // Clip wipe on the Projects rows: "unmask" (plain clip-path) or "block" (a maroon panel sweeps across).
  // Services is an expandable list since 28 Nov 2026, so only Projects uses this.
  const WIPE = { project: "unmask" };

  const EASE = "expo.out";
  const START = "top 88%";
  const CLEAR = "transform,opacity,transition";
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  // true when the element is already on screen (or above it), so it should not animate
  const onScreen = (el) => el.getBoundingClientRect().top < window.innerHeight * 0.88;

  // run fn the first time the trigger reaches the start line; onLeave covers a jump straight past it (End key)
  const onFirstView = (trigger, fn) => {
    const go = (self) => { self.kill(); fn(); };
    ScrollTrigger.create({ trigger, start: START, onEnter: go, onLeave: go });
  };

  // a group that rises and fades in, with uneven delays (the last delay repeats for longer lists)
  const riseGroup = (trigger, items, { y, duration, delays }) => {
    items = items.filter(Boolean);
    if (!trigger || !items.length || onScreen(trigger)) return;
    gsap.set(items, { opacity: 0, y, transition: "none" }); // no CSS transition fighting the tween
    onFirstView(trigger, () => items.forEach((el, i) => gsap.to(el, {
      opacity: 1, y: 0, duration, ease: EASE,
      delay: delays[Math.min(i, delays.length - 1)],
      clearProps: CLEAR,
    })));
  };

  // section heading (v2, 2 Dec 2026): line by line, each line rises out of its own mask (SplitText
  // lines + mask), 0.7 s, 90 ms apart; the paragraph after it follows. Quiet on purpose: no words flying.
  const headingReveal = (h) => {
    if (!h || onScreen(h)) return;
    const next = h.nextElementSibling;
    const para = next && next.tagName === "P" ? next : null;
    if (para) gsap.set(para, { opacity: 0, y: 6 });

    let anim = null, started = false, split = null;
    const finish = () => { if (split) { split.revert(); split.kill(); } }; // back to the plain heading
    if (canSplit) {
      split = SplitText.create(h, {
        type: "lines",
        mask: "lines",
        aria: "auto",       // screen readers get the heading as one sentence
        autoSplit: true,    // re-split if the lines change (resize, late font)
        onSplit(self) {
          anim = gsap.from(self.lines, {
            yPercent: 105, duration: 0.7, ease: EASE, stagger: 0.09,
            paused: !started,
            onComplete: finish,
          });
          return anim; // SplitText keeps its progress across re-splits
        },
      });
    } else {
      gsap.set(h, { opacity: 0, y: 8 });
    }
    onFirstView(h, () => {
      started = true;
      if (anim) anim.play();
      else gsap.to(h, { opacity: 1, y: 0, duration: 0.5, ease: EASE, clearProps: CLEAR });
      if (para) gsap.to(para, { opacity: 1, y: 0, duration: 0.5, ease: EASE, delay: 0.08, clearProps: CLEAR });
    });
  };

  // clip reveal on the Projects rows; the row text rises as one block 120 ms in
  const clipReveal = (row, media, body, flipped, kind) => {
    if (!row || !media || onScreen(row)) return;
    const video = $("video", media);
    const stacked = window.matchMedia("(max-width: 800px)").matches;
    // the reveal runs from the text side towards the far side; on phones the clip sits on top, left to right
    const fromRight = !stacked && !flipped; // clip on the left, text on the right
    const tl = gsap.timeline({ paused: true });

    if (kind === "block") {
      const panel = document.createElement("span");
      panel.className = "clip__wipe";
      panel.setAttribute("aria-hidden", "true");
      media.appendChild(panel);
      gsap.set(media, { backgroundColor: "transparent" }); // empty frame until the panel covers it
      if (video) gsap.set(video, { opacity: 0 });
      tl.fromTo(panel, { scaleX: 0, transformOrigin: fromRight ? "right center" : "left center" },
                       { scaleX: 1, duration: 0.32, ease: "power2.inOut" })
        .set(media, { clearProps: "backgroundColor" })
        .set(panel, { transformOrigin: fromRight ? "left center" : "right center" });
      if (video) tl.set(video, { opacity: 1, scale: 1.04 });
      tl.to(panel, { scaleX: 0, duration: 0.38, ease: EASE, onComplete: () => panel.remove() });
      if (video) tl.to(video, { scale: 1, duration: 0.45, ease: EASE, clearProps: "transform,opacity" }, "<");
    } else {
      gsap.set(media, { clipPath: fromRight ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)" });
      if (video) gsap.set(video, { scale: 1.04 });
      tl.to(media, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.7, ease: EASE, clearProps: "clipPath" }, 0);
      if (video) tl.to(video, { scale: 1, duration: 0.7, ease: EASE, clearProps: "transform" }, 0);
    }
    if (body) {
      gsap.set(body, { opacity: 0, y: 12 });
      tl.to(body, { opacity: 1, y: 0, duration: 0.5, ease: EASE, clearProps: CLEAR }, 0.12);
    }
    onFirstView(row, () => tl.play());
  };

  // keep trigger points accurate once fonts, images and video sizes are known
  let refreshTimer = 0;
  const refresh = () => { clearTimeout(refreshTimer); refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 120); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  if (document.readyState === "complete") refresh(); else window.addEventListener("load", refresh);
  $$("video").forEach((v) => { if (v.readyState < 1) v.addEventListener("loadedmetadata", refresh, { once: true }); });

  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", (ctx) => {

    /* Home: What we do, the one-line service and product rows (round 2, 2 Dec 2026) */
    $$(".glance__list").forEach((l) => riseGroup(l, $$(":scope > li", l), { y: 8, duration: 0.45, delays: [0, 0.04, 0.07, 0.09, 0.11] }));

    /* Home: the partner logos */
    riseGroup($("#partners-preview .logo-row"), $$("#partners-preview .logo-row__item"), { y: 10, duration: 0.45, delays: [0, 0.05, 0.09, 0.12] });

    /* Home: Work with us band. Kept as it was, now set from JS. */
    riseGroup($(".cta-band"), [$(".cta-band")], { y: 20, duration: 0.65, delays: [0] });

    /* Partners roster, Advisors cards */
    riseGroup($(".roster"), $$(".roster > .roster__row"), { y: 12, duration: 0.5, delays: [0, 0.06, 0.1, 0.13] });
    // People grid (advisors.html, 1 Dec 2026): each group's cards rise in once
    $$("[data-people]").forEach((g) => riseGroup(g, $$(".person", g), { y: 14, duration: 0.5, delays: [0, 0.07, 0.12, 0.16] }));

    /* Expandable lists (Services, Products): the rows rise in once */
    $$(".xlist").forEach((xl) => riseGroup(xl, $$(".xitem", xl), { y: 12, duration: 0.5, delays: [0, 0.06, 0.1, 0.13] }));

    /* Projects rows: clip wipe plus the row text */
    $$(".feature--project").forEach((row) =>
      clipReveal(row, $(".feature__media .clip", row), $(".feature__body", row), row.classList.contains("feature--flip"), WIPE.project));

    /* Section headings, split into words once the fonts are in */
    // every section heading in a .section__head (v2), plus the Venn heading on Who we are
    // round 2: the Areas of focus lead stands in for its heading, so it reveals like one
    const headings = $$(".section__head h2, #one-health h2, #focus-title").filter((h, i, a) => a.indexOf(h) === i);
    const runHeadings = () => ctx.add(() => headings.forEach((h) => headingReveal(h)));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(runHeadings); else runHeadings();

    return () => $$(".clip__wipe").forEach((p) => p.remove()); // if reduced motion is switched on mid-visit
  });
  /* Reading progress (v2, 2 Dec 2026): a 2px hairline under the header on long pages (more than
     four screens), tracking how far down the page you are. It maps scroll position directly, so it
     also runs under reduced motion. Maroon on the frosted header, white once the header is maroon. */
  const nav = $(".nav");
  if (nav && document.documentElement.scrollHeight > window.innerHeight * 4) {
    const bar = document.createElement("span");
    bar.className = "read-progress";
    bar.setAttribute("aria-hidden", "true");
    nav.appendChild(bar);
    const setX = gsap.quickSetter(bar, "scaleX");
    ScrollTrigger.create({ start: 0, end: "max", onUpdate: (self) => setX(self.progress) });
  }
})();
