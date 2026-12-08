/* Apex Bionet: the "Services from our Partners" pages (3 Dec 2026): arrl.html and poultry-diagnostics.html.
   Markup: tools/build_pages.py. Styles: "3 Dec 2026: partner service pages" in main.css.

   - Tabs ([data-tabs]): the panels stack without JS; with JS a tab list is built from them (ARRL: Serology,
     Molecular, Culture; poultry: the four groups of tests). Arrow keys, Home and End move between tabs.
     A link to a panel (#molecular, the poultry key figures) selects it and scrolls to it. Switching fades the
     new panel in and its rows rise (0.3 s); reduced motion: it just changes.
   - Stepper ([data-stepper], ARRL "From collection to report"): when it comes into view the five steps light
     up in turn, the line to the next step filling as it goes (about 0.6 s apart); selecting a step's
     number lights the steps up to it.
     Reduced motion: every step is lit, nothing moves.
   - Filters ([data-filter], poultry): by method and by sample type. Rows that do not match are hidden; the
     sample cell that a group of tests shares (one cell spanning the group, as in the brochure) moves to the
     group's first visible row and spans only the visible rows. Each tab shows how many of its tests match;
     if the open tab has none, the first tab with a match opens. */
(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gs = !reduce && window.gsap ? window.gsap : null;
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));

  /* ── tabs ─────────────────────────────────────────────────────────── */
  const tabsets = [];
  $$("[data-tabs]").forEach((box, bi) => {
    const panels = $$(":scope > .tabs__panel", box);
    if (panels.length < 2) return;
    const list = document.createElement("div");
    list.className = "tabs__list";
    list.setAttribute("role", "tablist");
    const tabs = panels.map((p) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tabs__tab";
      b.id = "tab-" + p.id;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-controls", p.id);
      const num = p.querySelector(".tabs__n");
      b.innerHTML = (num ? '<span class="tabs__tab-n">' + num.textContent + "</span>" : "") +
        '<span class="tabs__tab-t">' + p.dataset.tab + "<small>" + p.dataset.tabSub + "</small></span>" +
        '<span class="tabs__tab-c" aria-hidden="true">' + p.dataset.tabN + "</span>";
      p.setAttribute("role", "tabpanel");
      p.setAttribute("tabindex", "0");
      return b;
    });
    tabs.forEach((t) => list.appendChild(t));
    box.insertBefore(list, box.firstChild);
    box.classList.add("is-tabbed");

    let cur = -1;
    const select = (i, opts) => {
      opts = opts || {};
      if (i === cur) return;
      const prev = cur;
      cur = i;
      tabs.forEach((t, n) => {
        t.setAttribute("aria-selected", n === i ? "true" : "false");
        t.tabIndex = n === i ? 0 : -1;
      });
      panels.forEach((p, n) => { p.hidden = n !== i; });
      if (opts.focus) tabs[i].focus();
      if (gs && prev >= 0) {
        const p = panels[i];
        gs.fromTo(p, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3, ease: "power3.out", clearProps: "opacity,transform" });
        const rows = $$(".testlist li, .ptable__row:not([hidden])", p).slice(0, 12);
        if (rows.length) gs.fromTo(rows, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.3, ease: "power3.out", stagger: 0.03, delay: 0.05, clearProps: "opacity,transform" });
      }
    };
    tabs.forEach((t, n) => t.addEventListener("click", () => select(n)));
    list.addEventListener("keydown", (e) => {
      const keys = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 };
      let n = null;
      if (e.key in keys) n = (cur + keys[e.key] + tabs.length) % tabs.length;
      else if (e.key === "Home") n = 0;
      else if (e.key === "End") n = tabs.length - 1;
      if (n === null) return;
      e.preventDefault();
      select(n, { focus: true });
    });
    const fromHash = panels.findIndex((p) => "#" + p.id === location.hash);
    select(fromHash >= 0 ? fromHash : 0);
    tabsets.push({ box, panels, tabs, select, cur: () => cur });
  });

  // a link to a panel (the poultry key figures, an address with #molecular): open that tab and go there
  const openPanel = (id) => {
    for (const ts of tabsets) {
      const i = ts.panels.findIndex((p) => p.id === id);
      if (i < 0) continue;
      ts.select(i);
      const y = ts.box.closest("section") || ts.box;
      if (window.lenis) window.lenis.scrollTo(y); else y.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
      return true;
    }
    return false;
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute("href").length < 2) return;
    if (openPanel(a.getAttribute("href").slice(1))) { e.preventDefault(); history.replaceState(null, "", a.getAttribute("href")); }
  });

  /* ── stepper (ARRL journey) ───────────────────────────────────────── */
  $$("[data-stepper]").forEach((box) => {
    const steps = $$(".journey__step", box);
    const nodes = steps.map((s) => s.querySelector(".journey__node"));
    const last = steps.length - 1;
    const show = (k) => {
      steps.forEach((s, n) => { s.classList.toggle("is-on", n <= k); s.classList.toggle("is-current", n === k); });
      nodes.forEach((b, n) => b.setAttribute("aria-pressed", n === k ? "true" : "false"));
    };
    let timer = 0;
    nodes.forEach((b, n) => b.addEventListener("click", () => { clearTimeout(timer); box.classList.add("is-ready"); show(n); }));
    if (reduce || !("IntersectionObserver" in window)) { box.classList.add("is-ready"); show(last); return; }
    box.classList.add("is-armed");   // JS only: the steps wait, unlit, until the stepper is seen
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      box.classList.add("is-ready");
      let k = 0;
      const tick = () => { show(k); if (k < last) { k += 1; timer = setTimeout(tick, 620); } };
      timer = setTimeout(tick, 200);
    }, { threshold: 0.45 });
    io.observe(box);
  });

  /* ── poultry filters ──────────────────────────────────────────────── */
  const bar = document.querySelector("[data-filter]");
  if (bar) {
    bar.hidden = false;
    const ts = tabsets.find((t) => t.panels.some((p) => p.querySelector(".ptable")));
    const groups = $$(".ptable__grp");
    groups.forEach((g) => { g._cell = g.querySelector(".ptable__s"); g._rows = $$(".ptable__row", g); });
    const total = $$(".ptable__row").length;
    const countEl = bar.querySelector(".pfilter__count");
    const state = { m: "", s: "" };

    const apply = () => {
      let shown = 0;
      groups.forEach((g) => {
        const okS = !state.s || g.dataset.s.split(" ").includes(state.s);
        const vis = g._rows.filter((r) => { const ok = okS && (!state.m || r.dataset.m === state.m); r.hidden = !ok; return ok; });
        g.hidden = !vis.length;
        if (vis.length && g._cell) { vis[0].appendChild(g._cell); g._cell.rowSpan = vis.length; }
        shown += vis.length;
      });
      if (ts) {
        ts.panels.forEach((p, i) => {
          const n = $$(".ptable__row", p).filter((r) => !r.hidden).length;
          const t = ts.tabs[i];
          t.querySelector(".tabs__tab-c").textContent = n;
          t.classList.toggle("is-empty", n === 0);
        });
        const open = ts.panels[ts.cur()];
        if (shown && !$$(".ptable__row", open).some((r) => !r.hidden)) {
          ts.select(ts.panels.findIndex((p) => $$(".ptable__row", p).some((r) => !r.hidden)));
        }
      }
      countEl.textContent = shown ? (shown === total ? `All ${total} tests` : `Showing ${shown} of ${total} tests`) : "No test matches this method and sample type.";
    };
    $$(".pfilter__btn", bar).forEach((b) => b.addEventListener("click", () => {
      const key = "m" in b.dataset ? "m" : "s";
      state[key] = b.dataset[key];
      $$(`.pfilter__btn[data-${key}]`, bar).forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
      apply();
      if (gs) {
        const open = ts && ts.panels[ts.cur()];
        const rows = open ? $$(".ptable__row:not([hidden])", open) : [];
        if (rows.length) gs.fromTo(rows, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "power1.out", stagger: 0.02, clearProps: "opacity" });
      }
    }));
    apply();
  }
})();
