/* Apex Bionet: the vaccine challenge models hub (challenge-models.html), 21 Dec 2026.
   Markup from the VACCINE CHALLENGE MODELS block of tools/build_pages.py; CSS "Vaccine challenge models" at
   the end of main.css.

   Second round, 21 Dec 2026: the cards carried two icons we drew, and this file drew them on as the cards
   arrived. The owner replaced the icons with real micrographs, so the draw-on reveal is gone with them.
   What is left is the one reveal the cards still need: they rise once on first view (0.7 s, expo.out,
   90 ms apart), as the Areas of focus cards do on the home page. Transform and opacity only, nothing
   scrubbed or pinned, nothing repeated.

   Third round, same day: both cards show a still, so the Newcastle disease card's tomogram loop and the
   code that paused it off screen are gone too. Nothing on this page moves except the cards' one rise.
   Starting states are set here, so without JS both cards show complete and still. */
(function () {
  const G = window.gsap || null;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cards = Array.from(document.querySelectorAll(".cm-card"));
  if (!cards.length || !G || reduce) return;

  /* ── the cards rise, once ── */
  const EASE = "expo.out";
  const first = cards[0];
  if (first.getBoundingClientRect().top < window.innerHeight * 0.88) return;  // in view at load: leave them
  G.set(cards, { opacity: 0, y: 16 });

  const play = () => {
    G.to(cards, { opacity: 1, y: 0, duration: 0.7, ease: EASE, stagger: 0.09, clearProps: "opacity,transform" });
  };

  if (window.ScrollTrigger) {
    const go = (self) => { self.kill(); play(); };
    ScrollTrigger.create({ trigger: first, start: "top 88%", onEnter: go, onLeave: go });
  } else play();
})();
