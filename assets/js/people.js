/* Apex Bionet: people on advisors.html, profile dialog (1 Dec 2026, replaces the in-place expand).

   The grid never moves. Selecting a card (its name button covers the whole card: click, tap,
   Enter or Space) opens a profile dialog over the page: a soft dimmed backdrop, a centred panel
   on wide screens and a full-screen sheet on phones (CSS).
   - Opening: the card's photo flies out of the card and grows into the larger portrait in the
     panel (GSAP Flip.fit, 0.5 s, power3.out, no bounce). The name and title follow a beat
     later, then the biography, links and the prev / next row fade in.
   - Closing (the close button, Escape, or a click on the backdrop) runs it in reverse: the
     portrait flies back into its card. If that card is off screen it simply fades.
   - Previous / next step through the people in the same group (Left / Right arrows too).
   - While open: Lenis is stopped and the page cannot scroll (html.is-locked; the scrollbar gutter
     is kept, so nothing shifts), focus stays inside the panel (Tab wraps), and focus returns to
     the card's button on close.
   - advisors.html#name opens that profile on arrival; the address follows the open profile.
   - Reduced motion (or no GSAP / Flip): no flight, the dialog just fades in and out.
   - Without JS: no dialog; every biography shows in its card (main.css hides them only under html.js).
   The dialog is built here from each card's own markup, so the wording lives in one place. */

(function () {
  const cards = Array.from(document.querySelectorAll(".person"));
  if (!cards.length) return;
  const mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canFly = () => !mqReduce.matches && window.gsap && window.Flip;
  if (window.gsap && window.Flip) gsap.registerPlugin(Flip);

  const D = 0.5, EASE = "power3.out";
  const html = document.documentElement;
  const groupOf = (card) => Array.from(card.closest("[data-people]").querySelectorAll(".person"));
  const groupName = (card) => {
    const h = card.closest(".people-group").querySelector(".people-group__head h2");
    return h ? h.textContent.trim() : "";
  };
  const nameOf = (card) => card.querySelector(".person__name").textContent.trim();

  /* ── the dialog, built once ─────────────────────────────────────── */
  const dlg = document.createElement("dialog");
  dlg.className = "pd";
  dlg.setAttribute("aria-labelledby", "pd-name");
  dlg.setAttribute("data-lenis-prevent", "");
  dlg.innerHTML = `
    <div class="pd__scrim" aria-hidden="true"></div>
    <div class="pd__panel">
      <button class="pd__close" type="button" aria-label="Close profile"><span aria-hidden="true"></span></button>
      <div class="pd__grid">
        <figure class="pd__photo" aria-hidden="true"><img alt="" width="480" height="600" decoding="async"></figure>
        <div class="pd__body">
          <div class="pd__head">
            <p class="pd__group"></p>
            <h2 class="pd__name" id="pd-name"></h2>
            <p class="pd__title"></p>
          </div>
          <div class="pd__bio"></div>
          <nav class="pd__nav" aria-label="People in this group">
            <button class="pd__step pd__step--prev" type="button"><span class="pd__arrow" aria-hidden="true">←</span><span class="pd__step-name"></span></button>
            <span class="pd__count" aria-hidden="true"></span>
            <button class="pd__step pd__step--next" type="button"><span class="pd__step-name"></span><span class="pd__arrow" aria-hidden="true">→</span></button>
          </nav>
        </div>
      </div>
    </div>`;
  document.body.appendChild(dlg);
  const ghost = document.createElement("img"); // the photo that flies between card and panel
  ghost.className = "pd__ghost";
  ghost.alt = "";
  ghost.setAttribute("aria-hidden", "true");
  dlg.appendChild(ghost);

  const q = (sel) => dlg.querySelector(sel);
  const scrim = q(".pd__scrim"), panel = q(".pd__panel"), photo = q(".pd__photo"), img = photo.querySelector("img");
  const head = q(".pd__head"), bio = q(".pd__bio"), nav = q(".pd__nav");
  const prevBtn = q(".pd__step--prev"), nextBtn = q(".pd__step--next");
  let current = null, busy = null;

  const fill = (card) => {
    current = card;
    const src = card.querySelector(".person__photo img");
    img.src = src.currentSrc || src.src;
    ghost.src = img.src;
    q(".pd__group").textContent = groupName(card);
    q(".pd__name").textContent = nameOf(card);
    q(".pd__title").innerHTML = card.querySelector(".person__title").innerHTML;
    bio.innerHTML = card.querySelector(".person__bio").innerHTML;
    const g = groupOf(card), i = g.indexOf(card);
    nav.hidden = g.length < 2;
    if (g.length > 1) {
      const prev = g[(i - 1 + g.length) % g.length], next = g[(i + 1) % g.length];
      prevBtn.querySelector(".pd__step-name").textContent = nameOf(prev);
      nextBtn.querySelector(".pd__step-name").textContent = nameOf(next);
      prevBtn.setAttribute("aria-label", "Previous: " + nameOf(prev));
      nextBtn.setAttribute("aria-label", "Next: " + nameOf(next));
      q(".pd__count").textContent = `${i + 1} / ${g.length}`;
    }
    panel.scrollTop = 0;
    history.replaceState(null, "", "#" + card.id);
  };

  /* ── scroll lock ─────────────────────────────────────────────────── */
  const lock = () => { if (window.lenis) window.lenis.stop(); html.classList.add("is-locked"); };
  const unlock = () => { html.classList.remove("is-locked"); if (window.lenis) window.lenis.start(); };

  const inView = (el) => {
    const r = el.getBoundingClientRect();
    const navH = (document.querySelector(".nav") || {}).offsetHeight || 0;
    return r.bottom > navH + 40 && r.top < window.innerHeight - 40;
  };

  /* ── open / close ────────────────────────────────────────────────── */
  const open = (card, instant) => {
    if (dlg.open || busy) return;
    fill(card);
    lock();
    dlg.showModal();
    q(".pd__close").focus({ preventScroll: true });
    const cardPhoto = card.querySelector(".person__photo");
    if (instant || !window.gsap) return;

    if (!canFly() || !inView(cardPhoto)) {
      busy = gsap.timeline({ onComplete: () => { busy = null; } })
        .fromTo([scrim, panel], { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "power1.out", clearProps: "opacity" });
      return;
    }
    // the portrait's final place, measured before the panel is moved for its entrance
    const target = Flip.getState(photo);
    gsap.set(photo, { visibility: "hidden" });
    gsap.set(ghost, { display: "block" });
    Flip.fit(ghost, cardPhoto, { scale: false });
    gsap.set(cardPhoto, { visibility: "hidden" });
    busy = gsap.timeline({
      paused: true,
      onComplete: () => {
        gsap.set(photo, { clearProps: "visibility" });
        gsap.set(ghost, { clearProps: "all" });
        gsap.set(cardPhoto, { clearProps: "visibility" });
        busy = null;
      },
    });
    // the start states apply at once (fromTo renders immediately); the timeline plays once the
    // dialog has painted, so the first heavy frame does not eat the start of the flight
    busy
      .fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power1.out", clearProps: "opacity" }, 0)
      .fromTo(panel, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.35, ease: "power2.out", clearProps: "opacity,transform" }, 0)
      .add(Flip.fit(ghost, target, { scale: false, duration: D, ease: EASE }), 0)
      .fromTo(head.children, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, ease: EASE, stagger: 0.05, clearProps: "opacity,transform" }, 0.12)
      .fromTo([bio, nav], { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.35, ease: "power2.out", stagger: 0.06, clearProps: "opacity,transform" }, 0.3);
    afterPaint(busy);
  };

  // play a paused timeline once the new frame is on screen (and the portrait is decoded)
  function afterPaint(tl) {
    const go = () => requestAnimationFrame(() => requestAnimationFrame(() => { if (tl === busy) tl.play(); }));
    const ready = img.decode ? img.decode().catch(() => {}) : Promise.resolve();
    Promise.race([ready, new Promise((r) => setTimeout(r, 150))]).then(go);
  }

  const finishClose = (card) => {
    if (dlg.open) dlg.close();
    unlock();
    history.replaceState(null, "", location.pathname + location.search);
    const btn = card && (card.querySelector(".person__more") || card.querySelector(".person__btn"));
    if (btn) btn.focus({ preventScroll: inView(card) });
    current = null;
  };

  const close = () => {
    if (!dlg.open) return;
    if (busy) busy.progress(1);
    const card = current;
    const cardPhoto = card.querySelector(".person__photo");
    if (!window.gsap) { finishClose(card); return; }
    if (!canFly() || !inView(cardPhoto)) {
      busy = gsap.timeline({ onComplete: () => { gsap.set([scrim, panel], { clearProps: "opacity" }); busy = null; finishClose(card); } })
        .to([scrim, panel], { opacity: 0, duration: 0.2, ease: "power1.in" });
      return;
    }
    gsap.set(ghost, { display: "block" });
    Flip.fit(ghost, photo, { scale: false });
    gsap.set([photo, cardPhoto], { visibility: "hidden" });
    busy = gsap.timeline({
      paused: true,
      onComplete: () => {
        gsap.set([photo, cardPhoto], { clearProps: "visibility" });
        gsap.set(ghost, { clearProps: "all" });
        gsap.set([scrim, panel, head.children, bio, nav], { clearProps: "opacity,transform" });
        busy = null;
        finishClose(card);
      },
    });
    busy
      .to([head.children, bio, nav], { opacity: 0, duration: 0.15, ease: "power1.in" }, 0)
      .to(panel, { opacity: 0, y: 8, duration: 0.3, ease: "power2.in" }, 0.05)
      .add(Flip.fit(ghost, cardPhoto, { scale: false, duration: 0.45, ease: "power3.inOut" }), 0)
      .to(scrim, { opacity: 0, duration: 0.35, ease: "power1.in" }, 0.1);
    afterPaint(busy);
  };

  // previous / next in the same group: the content swaps with a short slide in the direction of travel
  const step = (dir) => {
    if (!current || (busy && busy.isActive())) return;
    const g = groupOf(current);
    if (g.length < 2) return;
    const next = g[(g.indexOf(current) + dir + g.length) % g.length];
    const parts = [photo, head, bio];
    if (!window.gsap || mqReduce.matches) { fill(next); return; }
    busy = gsap.timeline({ onComplete: () => { busy = null; } })
      .to(parts, { opacity: 0, x: -10 * dir, duration: 0.14, ease: "power1.in" })
      .add(() => fill(next))
      .fromTo(parts, { opacity: 0, x: 14 * dir }, { opacity: 1, x: 0, duration: 0.32, ease: EASE, stagger: 0.03, clearProps: "opacity,transform" });
  };

  /* ── events ──────────────────────────────────────────────────────── */
  cards.forEach((card) => card.querySelector(".person__btn").addEventListener("click", () => open(card)));
  // round 2 (2 Dec 2026): the featured founder profile has its own "Read full profile" button
  cards.forEach((card) => { const more = card.querySelector(".person__more"); if (more) more.addEventListener("click", () => open(card)); });
  q(".pd__close").addEventListener("click", close);
  scrim.addEventListener("click", close);
  dlg.addEventListener("click", (e) => { if (e.target === dlg) close(); }); // the sheet edge on phones
  prevBtn.addEventListener("click", () => step(-1));
  nextBtn.addEventListener("click", () => step(1));
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); close(); }); // Escape
  dlg.addEventListener("close", () => { if (current) finishClose(current); }); // closed some other way

  dlg.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      if (e.target.closest && e.target.closest("a")) return;
      e.preventDefault();
      step(e.key === "ArrowRight" ? 1 : -1);
      return;
    }
    if (e.key !== "Tab") return;
    // keep focus inside the panel: Tab from the last control goes to the first, and back
    const f = Array.from(panel.querySelectorAll("a[href], button:not([disabled])")).filter((el) => el.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // advisors.html#name opens that profile on arrival (no flight: there is nothing to fly from yet)
  const fromHash = () => {
    const t = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!t || !t.classList.contains("person")) return;
    if (dlg.open) { if (t !== current) fill(t); return; }
    open(t, true);
  };
  fromHash();
  window.addEventListener("hashchange", fromHash);
})();
