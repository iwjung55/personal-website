// Orthographic projection of a mixture of three Gaussian peaks.
(() => {
  const canvas = document.querySelector("#surface");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const original = terrain.peaks;
  let peaks = original,
    spread = 1;
  const height = (x, y) => terrain.density(x, y, peaks, spread);
  const $ = (q) => document.querySelector(q);
  const slider = $("#slice-y"),
    profile = $("#profile-chart"),
    split = $("#split");
  let view = 0,
    projectionFrame,
    manual = null,
    contours;
  const cut = () => +slider.value / 100;
  function drawProfile() {
    const y = cut();
    const path = (components) =>
      Array.from({ length: 161 }, (_, i) => {
        const x = (i - 80) / 48;
        return (
          (i ? "L" : "M") +
          (12 + (376 * i) / 160) +
          " " +
          (109 - (terrain.density(x, y, components, spread) * scale * 100) / 243).toFixed(2)
        );
      }).join("");
    const sum = path(peaks);
    const levels = Array.from({ length: 161 }, (_, i) => height((i - 80) / 48, y));
    const high = Math.max(...levels);
    profile.perch = [12 + (376 * levels.indexOf(high)) / 160, 109 - (high * scale * 100) / 243];
    const count = levels.filter((v, i) => v > levels[i - 1] && v >= levels[i + 1]).length;
    $("#peak-count").value = count === 1 ? "1 peak" : count + " peaks";
    profile.querySelector(".sum").setAttribute("d", sum);
    profile.querySelector(".area").setAttribute("d", sum + "L388 109H12Z");
    if (split.ariaPressed === "true")
      profile
        .querySelectorAll(".pieces path")
        .forEach((line, i) => line.setAttribute("d", path([peaks[i]])));
    $("#cut-height").value = "y = " + y.toFixed(2);
    slider.setAttribute("aria-valuetext", "y equals " + y.toFixed(2));
  }
  function selectProjection(map) {
    $("#map").setAttribute("aria-pressed", map);
    $("#hills").setAttribute("aria-pressed", !map);
    $(".plot").classList.toggle("top-down", map);
    canvas.setAttribute(
      "aria-label",
      map ? "Slice position on contour map" : "Gaussian mixture rotation",
    );
    canvas.setAttribute("aria-valuemin", map ? -115 : -180);
    canvas.setAttribute("aria-valuemax", map ? 115 : 180);
    $("#hint p").textContent = map
      ? "Each loop joins points of equal density. Tap the map to move the slice."
      : show
        ? "These are samples from the three clusters, projected onto the grid. Try changing the spread."
        : "Each hill is a cluster of data. Turn up the spread to see where they overlap.";
  }
  function switchView(target) {
    manual = target;
    cancelAnimationFrame(projectionFrame);
    const from = view,
      start = performance.now();
    function tick(now) {
      const t = quiet.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 560));
      view = from + (target - from) * t * t * (3 - 2 * t);
      render();
      if (t < 1) projectionFrame = requestAnimationFrame(tick);
    }
    tick(start);
  }
  $("#map").onclick = () => switchView(1);
  $("#hills").onclick = () => switchView(0);
  slider.oninput = () => {
    if (manual !== 1) switchView(1);
    drawProfile();
    render();
  };
  split.onclick = () => {
    const on = split.ariaPressed !== "true";
    split.setAttribute("aria-pressed", on);
    split.textContent = on ? "Hide individual curves" : "Show individual curves";
    drawProfile();
  };
  // Let the graph tip toward the paper as the reader reaches the slice.
  // A deliberate button choice always takes precedence over scrolling.
  function camera() {
    if (quiet.matches || manual !== null) return;
    const rect = $(".slice").getBoundingClientRect();
    const mobile = innerWidth <= 800;
    const end = mobile ? Math.max(270, innerHeight * 0.56) : Math.max(180, innerHeight * 0.28);
    const t = Math.max(
      0,
      Math.min(
        1,
        1 -
          (rect.top - end) /
            (mobile ? Math.min(innerHeight * 0.32, 210) : Math.min(innerHeight * 0.43, 370)),
      ),
    );
    const v = Math.min(
      t * t * (3 - 2 * t),
      Math.max(0, (-$("#main").getBoundingClientRect().top + 78) / 240),
    );
    if ((Math.abs(view - v) < 0.002 && v !== 0 && v !== 1) || view === v) return;
    view = v;
    render();
  }
  let queued = false;
  function moveCamera() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      camera();
    });
  }
  addEventListener("resize", moveCamera);
  addEventListener("scroll", moveCamera, { passive: true });
  // Sample from the underlying mixture. Component mass is proportional
  // to amplitude times both standard deviations. Keep the draws fixed
  // while dragging so that points track their components.
  const dots = document.querySelector("#dots");
  const weights = original.map(([, , a, sx, sy]) => a * sx * sy);
  const samples = Array.from({ length: 360 }, () => {
    const u = Math.random() * weights.reduce((a, b) => a + b, 0);
    const i = u < weights[0] ? 0 : u < weights[0] + weights[1] ? 1 : 2;
    const r = Math.sqrt(-2 * Math.log(1 - Math.random())),
      t = 2 * Math.PI * Math.random();
    return [i, r * Math.cos(t), r * Math.sin(t)];
  });
  let show = false;
  function toggle(value) {
    show = value;
    dots.setAttribute("aria-pressed", show);
    dots.textContent = show ? "Hide points" : "Show points";
    document.querySelector("#hint p").textContent = show
      ? "These are samples from the three clusters, projected onto the grid. Try changing the spread."
      : "Each hill is a cluster of data. Turn up the spread to see where they overlap.";
  }
  dots.addEventListener("click", () => {
    toggle(!show);
    selectProjection(view >= 0.6);
    render();
  });
  const size = 100;
  let mesh;
  function recalculate() {
    contours = null;
    mesh = Array.from({ length: size + 1 }, (_, j) =>
      Array.from({ length: size + 1 }, (_, i) => height((i - 50) / 30, (j - 50) / 30)),
    );
    // Normalize to the same peak height to keep the mixture in view.
    const scale = 243 / Math.max(...mesh.flat());
    mesh = mesh.map((row) => row.map((z) => z * scale));
    return scale;
  }
  let scale = recalculate();
  let angle = 0,
    lift = 1,
    spin = 0,
    tween;
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");
  function transition(target, opening = false) {
    cancelAnimationFrame(tween);
    const from = peaks,
      begin = performance.now();
    const tick = (now) => {
      const t = quiet.matches ? 1 : Math.min(1, Math.max(0, now - begin) / (opening ? 800 : 490));
      const mix = 1 - (1 - t) ** 3;
      lift = opening ? 0.25 + 0.75 * mix : 1;
      spin = opening ? -12 * (1 - mix) : 0;
      if (!opening) {
        peaks =
          t === 1
            ? target
            : target.map(([x, y, ...rest], i) => [
                from[i][0] + (x - from[i][0]) * mix,
                from[i][1] + (y - from[i][1]) * mix,
                ...rest,
              ]);
        scale = recalculate();
        drawProfile();
      }
      render();
      if (t < 1) tween = requestAnimationFrame(tick);
    };
    tick(begin);
  }
  function render() {
    const map = view >= 0.6;
    if ($(".plot").classList.contains("top-down") !== map) selectProjection(map);
    const radians = ((angle + spin + 32) * (1 - view) * Math.PI) / 180;
    const c = Math.cos(radians);
    const s = Math.sin(radians);
    const point = (x, y, z) => [
      320 + (130 - 14 * view) * (x * c - y * s),
      295 - 75 * view + (45 + 71 * view) * (x * s + y * c) - z * lift * (1 - view),
    ];
    // Use the mesh projection for Peep too, including during rotation and reshuffling.
    const [px, py] = peaks[1];
    canvas.perch = map ? point(-5 / 3, cut(), 0) : point(px, py, height(px, py) * scale);
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 640, 440);

    // A stippled grid and registration marks on the paper behind the model.
    ctx.fillStyle = "#2d5a4140";
    for (let y = 26; y < 410; y += 16) {
      for (let x = 16; x <= 624; x += 16) {
        ctx.fillRect(x - 0.65, y - 0.65, 1.3, 1.3);
      }
    }
    ctx.fillStyle = "#52735f";
    for (const x of [16, 624]) {
      for (const y of [26, 394]) {
        ctx.fillRect(x - 4, y - 0.5, 8, 1);
        ctx.fillRect(x - 0.5, y - 4, 1, 8);
      }
    }

    // Paint strips back to front. Flip both axes as the view passes each quadrant.
    const row = (j) => {
      const v = c < 0 ? size - j : j;
      return mesh[v].map((_, i) => {
        const u = s < 0 ? size - i : i;
        return point((u - 50) / 30, (v - 50) / 30, mesh[v][u]);
      });
    };
    if (view < 1) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1 - view) * 2.4);
      let prev = row(0);
      ctx.lineWidth = 0.85;
      ctx.lineJoin = "round";
      for (let j = 1; j <= size; ++j) {
        const next = row(j);
        ctx.beginPath();
        for (const p of prev) ctx.lineTo(...p);
        for (let i = size; i >= 0; --i) ctx.lineTo(...next[i]);
        ctx.closePath();
        ctx.fillStyle = "#eef1e7";
        ctx.fill();
        ctx.beginPath();
        for (let i = 0; i <= size; i += 2) {
          ctx.moveTo(...prev[i]);
          ctx.lineTo(...next[i]);
        }
        ctx.strokeStyle = show ? "#1e554531" : "#1e554596";
        ctx.stroke();
        ctx.beginPath();
        for (const p of next) ctx.lineTo(...p);
        ctx.strokeStyle = show ? "#164e3949" : "#164e39";
        ctx.stroke();
        prev = next;
      }

      ctx.restore();
    }
    if (view > 0.15) {
      if (!contours)
        contours = terrain.contours(
          mesh,
          Array.from({ length: 22 }, (_, i) => 4 + i * 10.8),
        );
      ctx.save();
      ctx.globalAlpha = Math.min(1, (view - 0.15) * 1.5);
      const [x, y] = point(-5 / 3, -5 / 3, 0),
        [x1, y1] = point(5 / 3, -5 / 3, 0),
        [x2, y2] = point(-5 / 3, 5 / 3, 0);
      ctx.transform((x1 - x) / 100, (y1 - y) / 100, (x2 - x) / 100, (y2 - y) / 100, x, y);
      ctx.lineCap = "round";
      contours.forEach((path, i) => {
        ctx.lineWidth = i % 4 ? 0.27 : 0.45;
        ctx.strokeStyle = i % 4 ? "#38735de0" : "#104b35";
        ctx.stroke(path);
      });
      ctx.restore();
    }
    if (show)
      for (const [i, dx, dy] of samples) {
        const [cx, cy, , sx, sy] = peaks[i];
        const x = cx + dx * spread * sx,
          y = cy + dy * spread * sy;
        if (Math.max(Math.abs(x), Math.abs(y)) > 5 / 3) continue;
        const [px, py] = point(x, y, 0);
        ctx.fillStyle = ["#ad431fed", "#114c39e0", "#315ca1e6"][i];
        ctx.beginPath();
        ctx.arc(px, py, 3.3, 0, 2 * Math.PI);
        ctx.fill();
      }
    if (view < 0.85) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (0.85 - view) * 3);
      for (const [x, y] of peaks) {
        const [px, py] = point(x, y, height(x, y) * scale);
        ctx.strokeStyle = "#164e39";
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, Math.max(8, py - 57));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, 2 * Math.PI);
        ctx.fillStyle = "#174733";
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.stroke();
      }
      ctx.restore();
    }
    if (view > 0.15) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (view - 0.15) * 2);
      const p = point(-5 / 3, cut(), 0),
        q = point(5 / 3, cut(), 0);
      ctx.strokeStyle = "#ba4724";
      ctx.fillStyle = "#ba4724";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(...p);
      ctx.lineTo(...q);
      ctx.stroke();
      for (const at of [p, q]) {
        ctx.beginPath();
        ctx.arc(...at, 6, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.restore();
    }
    if (map) {
      canvas.setAttribute("aria-valuenow", slider.value);
      canvas.setAttribute("aria-valuetext", slider.getAttribute("aria-valuetext"));
      return;
    }
    canvas.setAttribute("aria-valuenow", Math.round(angle));
    canvas.setAttribute("aria-valuetext", Math.round(angle) + " degrees");
  }

  let frame;
  function rotate(value) {
    angle = value;
    if (angle > 180 || angle < -180) angle -= Math.round(angle / 360) * 360;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(render);
  }
  let start;
  function pickSlice(e) {
    const rect = canvas.getBoundingClientRect();
    slider.value = Math.round(((((e.clientY - rect.top) * 440) / rect.height - 220) * 100) / 116);
    slider.oninput();
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    start = { x: e.clientX, angle, map: view >= 0.6 };
    if (start.map) pickSlice(e);
    else if (view > 0) switchView(0);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (start && canvas.hasPointerCapture(e.pointerId)) {
      if (start.map) return pickSlice(e);
      rotate(start.angle + ((e.clientX - start.x) * 290) / canvas.clientWidth);
    }
  });
  canvas.addEventListener("pointerup", (e) => {
    if (
      start &&
      !start.map &&
      canvas.hasPointerCapture(e.pointerId) &&
      Math.abs(e.clientX - start.x) < 4
    ) {
      rotate(start.angle + (e.offsetX < canvas.clientWidth / 2 ? -15 : 15));
    }
  });
  canvas.addEventListener("lostpointercapture", () => {
    start = null;
  });
  canvas.addEventListener("keydown", (e) => {
    if (view >= 0.6) {
      const y = +slider.value,
        cuts = {
          ArrowDown: y + 3,
          ArrowUp: y - 3,
          ArrowRight: y + 3,
          ArrowLeft: y - 3,
          Home: -115,
          End: 115,
          0: 0,
        };
      if (Object.hasOwn(cuts, e.key)) {
        e.preventDefault();
        slider.value = cuts[e.key];
        slider.oninput();
      }
      return;
    }
    const keys = {
      ArrowLeft: angle - 5,
      ArrowRight: angle + 5,
      ArrowUp: angle + 5,
      ArrowDown: angle - 5,
      Home: -180,
      End: 180,
      0: 0,
    };
    if (Object.hasOwn(keys, e.key)) {
      e.preventDefault();
      rotate(keys[e.key]);
    }
  });
  const width = document.querySelector("#spread");
  const update = () => {
    spread = width.value / 100;
    document.querySelector("#width").textContent = spread.toFixed(2) + "×";
    width.setAttribute("aria-valuetext", spread.toFixed(2) + " times the initial spread");
    scale = recalculate();
    drawProfile();
    render();
  };
  width.addEventListener("input", update);
  document.querySelector("#shuffle").addEventListener("click", () => {
    if (!quiet.matches)
      document
        .querySelector("#shuffle svg")
        .animate([{ rotate: "0deg" }, { rotate: "-18deg", offset: 0.17 }, { rotate: "180deg" }], {
          duration: 440,
          easing: "ease-in-out",
        });
    const next = original.map(([x, y, ...rest]) => [
      x + (Math.random() - 0.5) * 0.65,
      y + (Math.random() - 0.5) * 0.78,
      ...rest,
    ]);
    transition(next);
  });
  document.querySelector("#restore").addEventListener("click", () => {
    angle = 0;
    slider.value = 34;
    if (split.ariaPressed === "true") split.click();
    cancelAnimationFrame(projectionFrame);
    manual = null;
    view = 0;
    width.value = 100;
    toggle(false);
    update();
    transition(original);
  });
  update();
  document.querySelector("#static-plot").hidden = true;
  document.querySelector("#hint").hidden = false;
  canvas.hidden = false;
  $(".slice").hidden = false;
  quiet.addEventListener("change", moveCamera);
  document.fonts.ready.then(moveCamera);
  transition(original, true);
})();
