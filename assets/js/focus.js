/* Apex Bionet: Areas of focus, know / detect / protect (1 Dec 2026; v2 2 Dec 2026; v1 fixes 2 Dec 2026;
   3 Dec 2026). Markup: #focus-areas, ol.kdp.kdp--cards[data-focus]: three cards, each a short clip
   (.kdp__fig) over its text. Styles: "v1 fixes" and "3 Dec 2026" at the end of main.css.

   3 Dec 2026: the line drawings are gone (the owner wanted real footage); each card shows a clip, which
   main.js plays while it is on screen. What is left here:
   - First view: the three cards rise in once, staggered (0.7 s, expo.out, 90 ms apart). Never reverses.
   - Hover (mouse only): the card lifts 3 px and its edge turns maroon (CSS only).
   - Already on screen at load: the cards stay still.
   - Reduced motion or no GSAP: nothing moves. Starts after the page has loaded. */
(function (start) {
  const go = () => requestAnimationFrame(() => setTimeout(start, 0)); // after the first frame is painted
  if (document.readyState === "complete") go(); else window.addEventListener("load", go, { once: true });
})(function () {
  const list = document.querySelector("[data-focus]");
  if (!list || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const steps = Array.from(list.querySelectorAll(".kdp__step"));

  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    if (list.getBoundingClientRect().top < window.innerHeight * 0.88) return;
    gsap.set(steps, { opacity: 0, y: 28, transition: "none" }); // no CSS transition fighting the tween
    ScrollTrigger.create({
      trigger: list, start: "top 85%", once: true,
      onEnter: () => gsap.to(steps, { opacity: 1, y: 0, duration: 0.7, ease: "expo.out", stagger: 0.09, clearProps: "opacity,transform,transition" }),
    });
    return () => gsap.set(steps, { clearProps: "opacity,transform,transition" });
  });
});
