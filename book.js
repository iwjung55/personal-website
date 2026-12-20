// Fold the far corner across a moving crease. The turned sheet is the
// reflection of the clipped polygon, so scrolling back reverses the turn.
(() => {
  const binding = document.querySelector("#binding"),
    leaf = document.querySelector("#leaf");
  const front = leaf.querySelector(".cover"),
    back = leaf.querySelector(".verso");
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.querySelector("#relief"),
    ctx = canvas.getContext("2d");
  if (!ctx) return;
  const n = 210;
  const grid = Array.from({ length: n + 1 }, (_, j) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const x = 4 * (i / n - 0.5),
        y = 4 * (j / n - 0.5);
      return terrain.density(
        x + 0.043 * Math.sin(4 * y + 1.7 * x),
        y + 0.047 * Math.sin(6 * x - 1.8 * y),
      );
    }),
  );
  const levels = Array.from({ length: 42 }, (_, i) => 0.08 * Math.exp(i * 0.194));
  const paths = terrain.contours(grid, levels);
  ctx.scale(canvas.width / n, canvas.height / n);
  ctx.lineCap = "round";
  for (let i = 0; i < paths.length; i++) {
    ctx.strokeStyle = i % 5 === 0 ? "#ebd5958c" : "#a4d2b581";
    ctx.lineWidth = i % 5 === 0 ? 0.28 : 0.173;
    ctx.stroke(paths[i]);
  }
  // Sample dots are fixed, like flecks of gold ink on the cover.
  let seed = 367;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 165; i++) {
    const [x, y, , sx, sy] = terrain.peaks[i % 3],
      a = rand() * Math.PI * 2,
      r = Math.sqrt(-2 * Math.log(rand()));
    ctx.fillStyle = i % 7 ? "#ffe5a995" : "#f8d281";
    ctx.beginPath();
    ctx.arc(
      (0.5 + (x + r * sx * Math.cos(a)) / 4) * n,
      (0.5 + (y + r * sy * Math.sin(a)) / 4) * n,
      0.15 + 0.35 * rand(),
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  binding.hidden = false;
  const main = document.querySelector("main");
  const poly = (points) =>
    "polygon(" + points.map(([x, y]) => x.toFixed(2) + "px " + y.toFixed(2) + "px").join(",") + ")";
  let w,
    h,
    travel,
    scheduled = false,
    previous = -1;
  function paint() {
    scheduled = false;
    const t = quiet.matches ? 0 : scrollY >= travel - 12 ? 1 : Math.max(0, scrollY / travel);
    if (t === previous) return;
    previous = t;
    main.style.setProperty("--inside", quiet.matches ? 1 : Math.min(1, t * 6));
    leaf.hidden = t >= 1;
    if (t >= 1) return;
    const angle = Math.PI * (0.25 - 0.19 * Math.sin(t * Math.PI) ** 0.7);
    const a = Math.cos(angle),
      b = Math.sin(angle);
    const corner = Math.min(74, w * 0.113, h * 0.135);
    const offset = (w * a + h * b - corner) * (1 - t);
    const distance = ([x, y]) => x * a + y * b - offset;
    const rect = [
        [0, 0],
        [w, 0],
        [w, h],
        [0, h],
      ],
      face = [],
      reverse = [];
    for (const [i, p] of rect.entries()) {
      const q = rect[(i + 1) % 4],
        u = distance(p),
        v = distance(q);
      if (u <= 0) face.push(p);
      else reverse.push([p[0] - 2 * a * u, p[1] - 2 * b * u]);
      if (u > 0 !== v > 0) {
        const edge = [p[0] + ((q[0] - p[0]) * u) / (u - v), p[1] + ((q[1] - p[1]) * u) / (u - v)];
        face.push(edge);
        reverse.push(edge);
      }
    }
    front.style.clipPath = poly(face);
    back.style.clipPath = poly(reverse);
    const width = Math.min(corner * 0.85 + t * w * 0.14, 160);
    back.firstElementChild.style.background =
      "linear-gradient(" +
      (90 + (angle * 180) / Math.PI) +
      "deg,transparent " +
      (offset - width) +
      "px,#cbbf9c60 " +
      (offset - width * 0.38) +
      "px,#fffcf1bb " +
      (offset - width * 0.15) +
      "px,#9f946ff2 " +
      offset +
      "px)";
  }
  function size() {
    const off = leaf.hidden;
    leaf.hidden = false;
    w = leaf.clientWidth;
    h = leaf.clientHeight;
    leaf.hidden = off;
    travel = binding.offsetHeight;
    previous = -1;
    paint();
  }
  function request() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(paint);
    }
  }
  size();
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", size);
  quiet.addEventListener("change", size);
  leaf.querySelectorAll('a[href="#main"]').forEach((a) =>
    a.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      document.querySelector("#main").focus({ preventScroll: true });
      scrollTo({ top: binding.offsetHeight, behavior: quiet.matches ? "instant" : "smooth" });
    }),
  );
  // The corner also works as a drag handle. Wheel and touch scrolling
  // anywhere else keep the browser's native behavior.
  let drag;
  back.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    back.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, start: scrollY };
  });
  back.addEventListener("pointermove", (e) => {
    if (!drag || !back.hasPointerCapture(e.pointerId) || quiet.matches) return;
    const dx = drag.x - e.clientX,
      dy = drag.y - e.clientY;
    drag.distance = (dx + 0.52 * dy) / w;
    scrollTo({
      top: Math.min(travel - 14, drag.start + drag.distance * travel),
      behavior: "instant",
    });
  });
  back.addEventListener("pointerup", (e) => {
    if (!drag || !back.hasPointerCapture(e.pointerId)) return;
    if (!drag.distance || Math.abs(drag.distance) < 0.015 || scrollY > travel * 0.28)
      leaf.querySelector(".open-book").click();
    else scrollTo({ top: 0, behavior: "smooth" });
    drag = null;
  });
  back.addEventListener("lostpointercapture", () => (drag = null));
  leaf.querySelector(".hiker").onclick = () => document.querySelector(".peep").click();
  // If tabbing past the cover, reveal the focused control immediately.
  document.querySelector("main").addEventListener("focusin", (e) => {
    if (e.target.id !== "main" && scrollY < travel) scrollTo({ top: travel, behavior: "instant" });
  });
})();

// Keep the next stop a click away, even during a long scroll.
(() => {
  const next = document.querySelector("#next-page");
  const pages = [
    ["main", "Intro"],
    ["work", "Projects"],
    ["lab", "Playground"],
    ["shots", "Sports"],
    ["experience", "Experience"],
    ["about", "About"],
    ["contact", "Contact"],
  ].map(([id, name]) => ({ el: document.getElementById(id), name }));
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");
  const chapters = pages.slice(1);
  for (const [i, { el, name }] of chapters.entries()) {
    const tab = document.createElement("span");
    tab.className = "folio";
    tab.setAttribute("aria-hidden", "true");
    const number = document.createElement("b");
    number.textContent = String(i + 2).padStart(2, "0");
    tab.append(number, name);
    el.append(tab);
  }

  // Each slot is a stable scroll marker. Its live section stays pinned for
  // the last few lines of scrolling, overlapping the start of the next one.
  const main = document.querySelector("#main");
  const slots = pages.map(({ el }, i) => {
    const section = i ? el : main.querySelector(".hero");
    const slot = document.createElement("div");
    slot.className = "leaf-slot";
    slot.style.zIndex = pages.length - i;
    section.before(slot);
    slot.append(section);
    return { slot, section };
  });
  let active = -1,
    lastTop,
    counter = -1,
    inset,
    flight;
  function finish() {
    if (!flight) return;
    flight.anim.cancel();
    flight.other.classList.remove("leaving");
    flight.departing.style.removeProperty("translate");
    flight.hinge.style.removeProperty("--axis");
    flight.hinge.classList.remove("pivot");
    flight = null;
  }
  function turn(from, to) {
    const back = to < from;
    const hinge = slots[Math.min(from, to)].section;
    const { slot: other, section: departing } = slots[from];
    other.classList.add("leaving");
    hinge.classList.add("pivot");
    // Keep the page we just left in the same place even on a jump across
    // several chapters. Only the live section moves, never its scroll marker.
    const shift = lastTop - departing.getBoundingClientRect().top;
    const top = back ? hinge.getBoundingClientRect().top : lastTop;
    departing.style.translate = "0 " + shift + "px";
    hinge.style.setProperty("--axis", (innerHeight + inset) / 2 - top + "px");
    const depth = Math.max(1300, main.clientWidth * 2.3);
    const anim = hinge.animate(
      [
        { transform: "perspective(" + depth + "px) rotateY(0deg)" },
        { transform: "perspective(" + depth + "px) rotateY(-90deg)" },
      ],
      {
        duration: 300,
        direction: back ? "reverse" : "normal",
        easing: "cubic-bezier(.2,.42,.38,1)",
        fill: "both",
      },
    );
    flight = { anim, other, hinge, departing };
    anim.onfinish = () => {
      if (flight?.anim === anim) finish();
    };
  }
  function update(event) {
    const bound = main.classList.contains("bound");
    const index = bound
      ? Math.max(
          0,
          slots.findLastIndex(
            ({ slot }, i) => slot.getBoundingClientRect().top <= inset + (i === active ? 14 : 1),
          ),
        )
      : -1;
    if (index !== active) {
      finish();
      const from = active;
      active = index;
      if (from >= 0) slots[from].slot.classList.remove("current");
      if (active >= 0) {
        slots[active].slot.classList.add("current");
        main.dataset.page = active;
        if (from >= 0 && lastTop < innerHeight * 0.5 && event?.type === "scroll")
          turn(from, active);
      } else delete main.dataset.page;
      main.dispatchEvent(new Event("bookpagechange"));
    }
    if (active >= 0) {
      const { slot, section } = slots[active];
      lastTop = slot.getBoundingClientRect().top + section.offsetTop;
    }
    const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const i = bound
      ? main.getBoundingClientRect().top > innerHeight * 0.33
        ? 0
        : active + 1
      : end
        ? pages.length
        : pages.findLastIndex(
            ({ el }) => !el.hidden && el.getBoundingClientRect().top <= innerHeight * 0.33,
          ) + 1;
    if (i === counter) return;
    counter = i;
    const dest = pages[i];
    next.hidden = false;
    next.href = dest ? "#" + dest.el.id : "#top";
    const label = i === 0 ? "Scroll" : i === pages.length ? "Top" : i + " / " + pages.length;
    next.querySelector("span").textContent = label;
    next.setAttribute(
      "aria-label",
      label + (dest ? " · Next page, " + dest.name : " · Back to cover"),
    );
    next.title = dest ? "Next page · " + dest.name : "Back to cover";
    next.querySelector("svg").style.rotate = dest ? "0deg" : "180deg";
  }
  function measure() {
    finish();
    inset =
      parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) +
      parseFloat(getComputedStyle(chapters[0].el).scrollMarginTop);
    main.classList.toggle("bound", !quiet.matches && innerHeight > inset + 160);
    const view = innerHeight - inset;
    main.style.setProperty("--view", view + "px");
    const heights = slots.map(({ section }) => section.offsetHeight);
    slots.forEach(({ slot }, i) => {
      slot.style.setProperty("--pin", innerHeight - heights[i] + "px");
      // Give short entries enough reading room for a normal scroll gesture.
      slot.style.setProperty("--pause", Math.max(140, view * 1.65 - heights[i]) + "px");
    });
    update();
  }
  // Clicking the current tab again should return to its beginning, even
  // when the bottom of the section is pinned.
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (
      !link ||
      active < 1 ||
      link.hash !== "#" + pages[active].el.id ||
      e.defaultPrevented ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    )
      return;
    e.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    slots[active].slot.scrollIntoView();
  });
  // Keyboard traversal can enter a section before its scroll marker crosses.
  main.addEventListener("focusin", (e) => {
    const slot = e.target.closest(".bound .leaf-slot:not(.current)");
    if (!slot) return;
    const rect = e.target.getBoundingClientRect();
    const top = slot.getBoundingClientRect().top;
    scrollBy({ top: Math.max(top - inset, rect.bottom - innerHeight + 24), behavior: "instant" });
    update();
  });
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", measure);
  quiet.addEventListener("change", measure);
  const observer = new ResizeObserver(measure);
  slots.forEach(({ section }) => observer.observe(section));
  measure();
})();
