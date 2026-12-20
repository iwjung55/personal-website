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

  // Only one leaf is ever in flight. It pivots at the real section seam,
  // so ordinary scrolling, anchor jumps and touch momentum stay native.
  const sheet = document.createElement("div");
  sheet.className = "page-turn";
  sheet.setAttribute("aria-hidden", "true");
  const paper = sheet.appendChild(document.createElement("div"));
  let flight;
  function stopTurn() {
    flight?.cancel();
    sheet.remove();
  }
  function turn({ el, name }, backwards) {
    stopTurn();
    if (quiet.matches || el.hidden) return;
    const top = el.getBoundingClientRect().top;
    if (top < 0 || top > innerHeight) return;
    el.append(sheet);
    paper.dataset.page = name;
    // The label is on the front. Switch its visibility as the paper passes edge-on.
    flight = paper.animate(
      [
        { transform: "rotateX(0deg) skewY(0deg) scaleX(1)", opacity: 0, "--front": "1" },
        { transform: "rotateX(20deg) skewY(-1deg) scaleX(.98)", opacity: 0.98, offset: 0.14 },
        { transform: "rotateX(74deg) skewY(-3deg) scaleX(.88)", opacity: 1, offset: 0.4 },
        { transform: "rotateX(135deg) skewY(-2deg) scaleX(.94)", opacity: 0.98, offset: 0.68 },
        { transform: "rotateX(179deg) skewY(0deg) scaleX(1)", opacity: 0, "--front": "0" },
      ],
      {
        duration: 330,
        easing: "cubic-bezier(.32,.04,.27,1)",
        direction: backwards ? "reverse" : "normal",
      },
    );
    flight.onfinish = (e) => {
      if (e.target === flight) sheet.remove();
    };
  }
  // Use a small dead zone so touchpad jitter cannot re-trigger a fold.
  let turned = 0,
    lastY = scrollY;
  function trackTurns(scrolling) {
    const y = scrollY,
      down = y > lastY;
    const finish = document.documentElement.scrollHeight - innerHeight;
    const threshold = innerHeight * 0.66;
    const count =
      chapters.findLastIndex(({ el }, i) => {
        const pad = i < turned ? 22 : -12;
        const seam = el.getBoundingClientRect().top;
        return !el.hidden && (seam <= threshold + pad || y >= finish - (i < turned ? 32 : 2));
      }) + 1;
    const crossed = down ? count > turned : count < turned;
    if (scrolling && y !== lastY && crossed) turn(chapters[down ? count - 1 : count], !down);
    turned = count;
    lastY = y;
  }
  quiet.addEventListener("change", stopTurn);
  let page = -1;
  function update(event) {
    trackTurns(event?.type === "scroll");
    const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const i = end
      ? pages.length
      : pages.findLastIndex(
          ({ el }) => !el.hidden && el.getBoundingClientRect().top <= innerHeight * 0.33,
        ) + 1;
    if (i === page) return;
    page = i;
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
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  new ResizeObserver(update).observe(document.querySelector("#main"));
  update();
})();
