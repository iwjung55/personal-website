(() => {
  const $ = (q) => document.querySelector(q);
  const $$ = (q) => [...document.querySelectorAll(q)];

  // A single pen stroke from the photograph to the envelope. Work in page
  // coordinates, measuring again when filters, fonts or open notes move a knot.
  const main = $("main"),
    trail = $(".trail"),
    ink = $(".drawn"),
    nib = $(".nib");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const chapters = $$("main .chapter");
  let stop,
    length,
    spans,
    pending = false,
    knots = [];
  function trace() {
    pending = false;
    if (!length) return;
    const scrollEnd = document.documentElement.scrollHeight - innerHeight;
    const y = Math.min(
      stop,
      scrollY + innerHeight * 0.66 + Math.max(0, innerHeight * 0.34 - (scrollEnd - scrollY)),
    );
    const i = spans.findIndex((p) => p.y > y);
    const a = spans[Math.max(0, i - 1)],
      b = spans[i];
    const d = i < 0 ? length : i === 0 ? 0 : a.d + ((b.d - a.d) * (y - a.y)) / (b.y - a.y);
    ink.style.strokeDashoffset = reduced.matches ? 0 : length - d;
    const pt = ink.getPointAtLength(d);
    peepGuide.move(
      pt,
      d,
      main.dataset.page ? Number(main.dataset.page) - 1 : knots.findLastIndex((k) => k.at <= y),
      Math.min(...knots.map((k) => Math.abs(k.at - y))),
    );
    nib.setAttribute("transform", "translate(" + pt.x + " " + pt.y + ")");
    nib.style.visibility = reduced.matches || d >= length - 0.1 ? "hidden" : "visible";
    for (const { el, at } of knots) el.classList.toggle("passed", at <= y || reduced.matches);
  }
  function schedule() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(trace);
    }
  }
  function layout() {
    const box = main.getBoundingClientRect(),
      w = box.width,
      h = box.height;
    const gutter = Math.min(108, box.left);
    peepGuide.measure(gutter);
    const lane = gutter * 0.54,
      knotX = main.classList.contains("bound") ? -lane * 0.7 : 0,
      wiggle = Math.max(4, (gutter - 43) * 0.41);
    const picture = $(".snapshot").getBoundingClientRect(),
      end = $(".letter").getBoundingClientRect();
    const start = picture.bottom - box.top - 18;
    const ys = chapters.map(
      (section) => (section.closest(".leaf-slot") || section).getBoundingClientRect().top - box.top,
    );
    const endY = end.top - box.top + end.height * 0.53;
    trail.setAttribute("viewBox", [0, 0, w, h].join(" "));
    const startX = picture.left - box.left + 6;
    let path =
      "M" +
      startX +
      " " +
      start +
      " Q" +
      -lane +
      " " +
      (start - 10) +
      " " +
      -lane +
      " " +
      (start + 53);
    let prev = start + 53;
    // Use a variable-width wavy margin and small pen loops on the long runs.
    for (const [j, y] of ys.entries()) {
      const steps = Math.max(2, Math.round((y - prev) / 106));
      let x0 = -lane,
        y0 = prev,
        tangent = 0;
      for (let i = 1; i <= steps; i++) {
        let x1 = -lane + wiggle * Math.sin(2.45 * i + j * 2) * 0.78;
        const y1 = prev + ((y - prev) * i) / steps;
        if (i === steps) x1 = knotX;
        const mid = (y1 + y0) / 2;
        const swing = Math.cos(i * 2.15 + j) * wiggle * 0.4;
        if (i % 5 === 2 && i !== steps && gutter > 66) {
          path +=
            " C" +
            (x0 + tangent) +
            " " +
            (mid - 7) +
            " " +
            (-lane + wiggle * 1.45) +
            " " +
            (mid + 31) +
            " " +
            (-lane + wiggle) +
            " " +
            mid +
            " C" +
            (-lane + wiggle * 0.62) +
            " " +
            (mid - 25) +
            " " +
            (x1 - swing) +
            " " +
            (mid - 12) +
            " " +
            x1 +
            " " +
            y1;
        } else {
          path +=
            " C" +
            (x0 + tangent) +
            " " +
            (y0 + 26) +
            " " +
            (i === steps ? -lane * 0.68 : x1 - swing) +
            " " +
            (i === steps ? y1 - 2 : mid + 8) +
            " " +
            x1 +
            " " +
            y1;
        }
        x0 = x1;
        y0 = y1;
        tangent = swing;
      }
      if (j < ys.length - 1) {
        path +=
          " C" +
          -lane * 0.7 +
          " " +
          (y + 8) +
          " " +
          -lane * 1.24 +
          " " +
          (y + 17) +
          " " +
          -lane +
          " " +
          (y + 55);
      }
      prev = y + 55;
    }
    const x = end.left - box.left + 6;
    path +=
      " C26 " +
      (prev - 30) +
      " " +
      x * 0.22 +
      " " +
      (endY + 15) +
      " " +
      x * 0.61 +
      " " +
      (endY - 3) +
      " s" +
      x * 0.26 +
      " 8 " +
      x * 0.39 +
      " 3 l-10 -7 m10 7 l-11 6";
    ink.setAttribute("d", path);
    $(".guide").setAttribute("d", path);
    length = ink.getTotalLength();
    ink.style.strokeDasharray = length + " " + (length + 1);
    $(".knots").innerHTML = ys
      .map(() => '<g><path d="M0-8C13-7 10 10 -1 8S-10-9 2-8"/><circle r="3.8"/></g>')
      .join("");
    knots = $$(".knots g").map((el, i) => {
      el.setAttribute("transform", "translate(" + knotX + " " + ys[i] + ")");
      return { el, at: ys[i] + box.top + scrollY };
    });
    // A small lookup table keeps the moving pen near the same screen height
    // even on long sections. The last horizontal flourish draws at the end.
    const top = box.top + scrollY;
    spans = [];
    for (let d = 0; d < length; d += 22) {
      const pt = ink.getPointAtLength(d);
      spans.push({ d, y: Math.max(pt.y + top, (spans.at(-1)?.y || 0) + 0.05) });
      if (pt.y > prev - 55 && pt.x > 5) break;
    }
    stop = Math.max(endY + top + 54, spans.at(-1).y + 20);
    spans.push({ y: stop, d: length });
    trace();
  }
  const observer = new ResizeObserver(layout);
  [main, ...chapters, $(".hero"), $("#binding")].forEach((x) => observer.observe(x));
  main.addEventListener("bookpagechange", schedule);
  addEventListener("resize", layout);
  addEventListener("scroll", schedule, { passive: true });
  reduced.addEventListener("change", trace);
  document.fonts.ready.then(layout);
  layout();

  const cards = $$("[data-tags]");
  const filters = $$("[data-filter]");

  const projects = $("#project-pages");
  const prompts = {
    all: "Pick a tab or try a graph.",
    ai: "What would you double-check?",
    ml: "Does a higher score mean a better model?",
    markets: "How much of the gap survives fees?",
    data: "What changes when you group the data differently?",
    apps: "How fast does a cup of coffee wear off?",
  };
  // Projects may span topics. Use DOM order so keyboard users follow
  // the same sequence as the visual notebook, including after a switch.
  const originalNotes = new Map();
  function openPage(pick) {
    if (projects.dataset.page === pick) return;
    const fromAll = projects.dataset.page === "all";
    const all = pick === "all";
    const list = all ? cards : cards.filter((c) => c.dataset.tags.split(" ").includes(pick));
    if (pick === "markets" || pick === "ai") list.reverse();
    projects.dataset.page = pick;
    for (const button of filters)
      button.setAttribute("aria-pressed", button.dataset.filter === pick);
    for (const c of cards) {
      c.hidden = !list.includes(c);
      for (const note of c.querySelectorAll(".notes")) {
        if (fromAll) originalNotes.set(note, note.open);
        if (all) note.open = originalNotes.get(note);
        else if (!c.hidden && c.classList.contains("entry"))
          note.open = !note.dataset.topic || note.dataset.topic === pick;
      }
    }
    projects.prepend(...list);
    $("#matches").textContent = list.length + " projects";
    $(".jot").textContent = prompts[pick];
    if (!reduced.matches) {
      for (const [i, card] of list.entries()) {
        card.animate(
          [
            { opacity: 0.35, transform: "translateY(8px) rotate(-.5deg)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 340, delay: Math.min(i, 2) * 48, easing: "ease-out", fill: "backwards" },
        );
      }
      $(".jot").animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }], {
        duration: 460,
      });
    }
    schedule();
  }
  filters.forEach((btn, i) => {
    btn.setAttribute("aria-controls", projects.id);
    btn.onclick = () => openPage(btn.dataset.filter);
    btn.onkeydown = (e) => {
      const n = filters.length;
      const target = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[
        e.key
      ];
      if (target === undefined) return;
      e.preventDefault();
      filters[target].focus({ preventScroll: true });
      filters[target].click();
    };
  });
  $(".hundred").innerHTML = "<i></i>".repeat(100);
  $(".seeds").innerHTML = "<i></i>".repeat(7);
  $("#null-mode").onchange = (e) => {
    const pooled = e.target.selectedIndex === 1;
    $(".seeds").classList.toggle("pooled", pooled);
    $("#survived").value = pooled ? "0" : "7";
  };
  function bind(id, fn) {
    const slider = $(id),
      run = () => fn(+slider.value);
    slider.addEventListener("input", run);
    run();
  }
  const prob = (x) => 1 / (1 + Math.exp(-x / 4));
  const xy = (x) => [225 + 13.8 * x, 104 - 96 * prob(x)];
  $("#logit").setAttribute(
    "d",
    "M" + Array.from({ length: 121 }, (_, i) => xy(i / 4 - 15)).join(" L"),
  );
  bind("#lead", (x) => {
    const [cx, cy] = xy(x);
    $("#pin").setAttribute("cx", cx);
    $("#pin").setAttribute("cy", cy);
    $("#drop").setAttribute("d", "M" + cx + " 104 V" + cy + " H18");
    $("#lead-value").value = x > 0 ? "+" + x : x;
    $("#chance").value = Math.round(prob(x) * 100) + "% win";
  });
  bind("#fees", (v) => {
    $("#fee-value").value = v + " bp";
    $$(".bars div").forEach((el, i) => {
      const net = [9.8, 13.19][i] - v;
      el.querySelector("b").textContent = (net > 0 ? "+" : "") + net.toFixed(2);
      const bar = el.querySelector("i");
      bar.style.width = (Math.abs(net) * 100) / 21 + "%";
      bar.style.left = ((7 + Math.min(0, net)) * 100) / 21 + "%";
      bar.classList.toggle("loss", net < 0);
    });
  });
  const metric = $("#metric");
  metric.onchange = () => {
    $("#bench").innerHTML = [
      ["Logistic regression", "75.0%", "0.74"],
      ["Random forest", "64.3%", "0.63"],
      ["Gradient boosting", "67.9%", "0.67"],
    ]
      .map(
        (row) =>
          `<div>${row[0]} <b>${row[1 + metric.selectedIndex]}</b><i style="width:${metric.selectedIndex ? 100 * Number(row[2]) : parseFloat(row[1])}%"></i></div>`,
      )
      .join("");
  };
  metric.onchange();
  $$(".quiz button").forEach(
    (b) =>
      (b.onclick = () => {
        $(".hundred").classList.add("answered");
        $(".quiz + p").textContent =
          (b.textContent === "0%" ? "Exactly! " : "Try counting just the unsafe answers. ") +
          "It catches none of the five. A checker can get 95% accuracy with zero recall for the cases that matter.";
      }),
  );
  const roles = $$(".council button");
  const paths = $$(".council path");
  function selectRole(role) {
    roles.forEach((button, i) => {
      const active = role === button;
      button.setAttribute("aria-pressed", active);
      paths[i].classList.toggle("chosen", active);
    });
    $(".finding").textContent = role.dataset.question;
  }
  roles.forEach((button) => (button.onclick = () => selectRole(button)));
  selectRole(roles[0]);
  const ask = $("#ask");
  ask.onchange = () =>
    ($("#route").textContent = [
      "Topic check → Add live readings and forecasts to the prompt → Answer with current occupancy → Scan the reply.",
      "Topic check → Add live readings and forecasts to the prompt → Use the 5 pm estimate → Scan the reply.",
      "The topic check redirects this back to gym questions before retrieval.",
    ][ask.selectedIndex]);
  ask.onchange();
  const decay = (x) => 100 * 2 ** (-x / 5);
  const pos = (x) => [8 + x * 18.9, 77 - decay(x) * 0.69];
  $(".decay path").setAttribute(
    "d",
    "M" + Array.from({ length: 91 }, (_, i) => pos(i / 6)).join(" L"),
  );
  bind("#hours", (x) => {
    const [cx, cy] = pos(x);
    $(".decay circle").setAttribute("cx", cx);
    $(".decay circle").setAttribute("cy", cy);
    $("#elapsed").value = x + " h";
    $("#cup").textContent =
      "About " +
      Math.round(decay(x)) +
      " mg left from a 100 mg cup, assuming a five-hour half-life.";
  });

  const lap = $("#lap"),
    road = $(".track path"),
    racer = $(".track circle");
  let start = 0,
    frame;
  const finish = (msg) => {
    start = 0;
    cancelAnimationFrame(frame);
    $("#lap-time").textContent = msg;
    lap.textContent = "Race again";
  };
  function race() {
    const t = (performance.now() - start) / 3400;
    const pos = road.getPointAtLength((Math.min(t, 1.25) % 1) * road.getTotalLength());
    racer.setAttribute("cx", pos.x);
    racer.setAttribute("cy", pos.y);
    if (t >= 1.25) return finish("Past the line! Try again and stop at 3.4 seconds.");
    frame = requestAnimationFrame(race);
  }
  lap.onclick = () => {
    if (!start) {
      start = performance.now();
      lap.textContent = "Stop!";
      $("#lap-time").textContent = "Aim for one lap in 3.4 seconds.";
      race();
    } else {
      const err = Math.round(performance.now() - start - 3400);
      finish(
        Math.abs(err) < 75
          ? "Photo finish! Within 75 ms."
          : Math.abs(err) + " ms " + (err < 0 ? "early." : "late."),
      );
    }
  };
  lap.closest("details").addEventListener("toggle", (e) => {
    if (!e.target.open && start) finish("Ready for another lap?");
  });
})();
