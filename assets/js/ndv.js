/* Apex Bionet: the Newcastle disease virus challenge model page (ndv-challenge-model.html), 21 Dec 2026.
   Markup from the VACCINE CHALLENGE MODELS block of tools/build_pages.py; CSS "Vaccine challenge models" at
   the end of main.css. The measurement streams and the clinical course are driven by challenge-model.js,
   the two charts by charts.js; this file holds the "Design a trial" calculator and the page's own reveals.

   1. The calculator ([data-ndv-calc]). Four ranges (vaccinated arms, birds per arm, control birds, challenge
      day) and four add-on checkboxes give four counts and a summary to copy. The arithmetic is the one in
      the owner's standalone file, carried over unchanged (the dead "if (dose) arms = arms" statement aside):
        dose-ranging runs the control group at three dose levels, so controls are tripled and the vaccinated
        arms are unchanged; pens = vaccinated arms + dose groups; the study runs 14 days past challenge;
        serology is costed as one bleed a week to challenge plus two, HI and ELISA on each; shedding as six
        swabs a bird; histopathology as four tissues a bird; plus the six-agent screen and the enrolment
        ELISA before the trial and one necropsy a bird.
      It is a planning estimate, it never shows or implies a price, and the arithmetic is with Sir for
      approval. Without JS the whole section is hidden by CSS, so there is no half-working form.
   2. First-view reveals, once each: the "Model at a glance" rows, the calculator's two columns and the
      facility facts. Transform and opacity only; nothing scrubbed.
   Reduced motion: nothing moves, and every part of the calculator still works. */
(function () {
  const G = window.gsap || null;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const animated = !reduce && !!G;
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const onScreen = (el) => el.getBoundingClientRect().top < window.innerHeight * 0.88;
  const firstView = (el, fn) => {
    if (window.ScrollTrigger) {
      const go = (self) => { self.kill(); fn(); };
      ScrollTrigger.create({ trigger: el, start: "top 88%", onEnter: go, onLeave: go });
    } else fn();
  };
  const rise = (els, el, stagger) => {
    if (!animated || !els.length || onScreen(el)) return;
    G.set(els, { opacity: 0, y: 12 });
    firstView(el, () => G.to(els, { opacity: 1, y: 0, duration: 0.6, ease: "expo.out", stagger: stagger || 0.05, clearProps: "opacity,transform" }));
  };

  /* ---------- 1. Design a trial ---------- */
  const calc = document.querySelector("[data-ndv-calc]");
  if (calc) {
    const range = (k) => calc.querySelector(`[data-ndv="${k}"]`);
    const out = (k) => calc.querySelector(`[data-ndv-out="${k}"]`);
    const res = (k) => calc.querySelector(`[data-ndv-res="${k}"]`);
    const add = (k) => calc.querySelector(`[data-ndv-add="${k}"]`);
    const summary = calc.querySelector("[data-ndv-summary]");
    const status = calc.querySelector("[data-ndv-status]");
    const KEYS = ["arms", "per", "ctrl", "cday"];
    const num = (k) => parseInt(range(k).value, 10);
    const ADDON = {
      sero: "HI and nucleoprotein ELISA serology",
      shed: "oropharyngeal and cloacal shedding by RT-PCR",
      histo: "H&E histopathology on four tissues",
      dose: "challenge dose-ranging across three dose levels",
    };
    const pad = (s) => (s + "                      ").slice(0, 22);

    const run = () => {
      const arms = num("arms"), per = num("per"), ctrl = num("ctrl"), cday = num("cday");
      const on = {};
      Object.keys(ADDON).forEach((k) => { on[k] = add(k).checked; });

      const doseGroups = on.dose ? 3 : 1;
      const birds = arms * per + ctrl * doseGroups;
      const days = cday + 14;
      const pens = arms + doseGroups;
      const bleeds = on.sero ? Math.floor(cday / 7) + 2 : 1;
      const assays = birds * 6                        /* pre-trial PCR panel, six agents */
                   + birds                            /* enrolment ELISA */
                   + (on.sero ? birds * bleeds * 2 : 0)  /* HI and ELISA at each bleed */
                   + (on.shed ? birds * 6 : 0)        /* oropharyngeal and cloacal, three timepoints */
                   + birds                            /* necropsy */
                   + (on.histo ? birds * 4 : 0);      /* four tissues */

      KEYS.forEach((k) => { out(k).value = num(k); });
      res("birds").textContent = birds;
      res("days").textContent = days;
      res("pens").textContent = pens;
      res("assays").textContent = assays.toLocaleString();
      $$(".ndv-chk", calc).forEach((l) => l.classList.toggle("is-on", l.querySelector("input").checked));

      const chosen = Object.keys(ADDON).filter((k) => on[k]).map((k) => ADDON[k]);
      summary.value = [
        "NDV Genotype VII.2 challenge trial, indicative design",
        "-----------------------------------------------",
        pad("Challenge strain") + "Genotype VII.2 (GenBank MZ087884.1)",
        pad("Challenge route") + "intramuscular, 0.2 mL at 10^5.3 EID50",
        pad("Vaccinated arms") + arms + " x " + per + " birds",
        pad("Control birds") + (ctrl * doseGroups) + (on.dose ? " (" + ctrl + " per dose level)" : ""),
        pad("Birds in total") + birds,
        pad("Separated pens") + pens,
        pad("Vaccination") + "day 7",
        pad("Challenge") + "day " + cday,
        pad("Endpoint") + "day " + days,
        pad("Pre-trial screening") + "six-agent PCR panel, NDV seronegative at enrolment",
        pad("Primary endpoint") + "survival fraction per arm",
        pad("Add-on streams") + (chosen.length ? chosen.join("; ") : "none, survival and clinical monitoring only"),
        pad("Scheduled assays") + "approx " + assays.toLocaleString(),
        pad("Facility") + "BIOVAC Nepal, Banepa",
        "",
        "Counts are planning estimates only. Final bird numbers, statistical",
        "power and pricing are confirmed in the written protocol.",
      ].join("\n");
    };

    KEYS.forEach((k) => range(k).addEventListener("input", run));
    Object.keys(ADDON).forEach((k) => add(k).addEventListener("change", run));
    calc.addEventListener("submit", (e) => e.preventDefault());
    run();

    const copy = calc.querySelector("[data-ndv-copy]");
    const done = () => {
      const label = copy.textContent;
      copy.textContent = "Copied";
      if (status) status.textContent = "Summary copied to the clipboard.";
      setTimeout(() => { copy.textContent = label; }, 1700);
    };
    const fallback = () => {
      summary.removeAttribute("readonly");
      summary.select();
      try { document.execCommand("copy"); done(); } catch (err) { if (status) status.textContent = "Select the summary and copy it."; }
      summary.setAttribute("readonly", "");
      summary.blur();
    };
    copy.addEventListener("click", () => {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(summary.value).then(done, fallback);
      else fallback();
    });

    rise([calc.querySelector(".ndv-calc__in"), calc.querySelector(".ndv-calc__out")], calc, 0.08);
  }

  /* ---------- 2. The page's other first-view reveals ---------- */
  const glance = document.querySelector(".ndv-glance");
  if (glance) rise($$(".ndv-glance__list > div", glance), glance, 0.04);
  const fac = document.querySelector(".ndv-fac");
  if (fac) rise($$(".ndv-fac__text, .ndv-fac__facts > div", fac), fac, 0.05);
})();
