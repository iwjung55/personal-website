// Orthographic projection of a mixture of three Gaussian peaks.
(() => {
  const canvas = document.querySelector("#surface");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const original = [
    [-0.85, 0.34, 132, 0.44, 0.38],
    [0.05, -0.35, 240, 0.42, 0.46],
    [0.8, 0.36, 94, 0.38, 0.34],
  ];
  let peaks = original;
  let spread = 1;
  function height(x, y) {
    let z = 0;
    for (const [cx, cy, amplitude, sx, sy] of peaks) {
      z +=
        amplitude * Math.exp(-0.5 * (((x - cx) / (sx * spread)) ** 2 + ((y - cy) / (sy * spread)) ** 2));
    }
    return z;
  }

  const size = 100;
  let mesh;
  function recalculate() {
    mesh = Array.from({ length: size + 1 }, (_, j) =>
      Array.from({ length: size + 1 }, (_, i) => height((i - 50) / 30, (j - 50) / 30)),
    );
    // Normalize to the same peak height to keep the mixture in view.
    const scale = 243 / Math.max(...mesh.flat());
    mesh = mesh.map((row) => row.map((z) => z * scale));
    return scale;
  }
  let scale = recalculate();
  let angle = 0;
  function render() {
    const radians = ((angle + 32) * Math.PI) / 180;
    const c = Math.cos(radians);
    const s = Math.sin(radians);
    const point = (x, y, z) => [320 + 130 * (x * c - y * s), 295 + 45 * (x * s + y * c) - z];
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
      ctx.strokeStyle = "#1e554596";
      ctx.stroke();
      ctx.beginPath();
      for (const p of next) ctx.lineTo(...p);
      ctx.strokeStyle = "#164e39";
      ctx.stroke();
      prev = next;
    }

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
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    start = { x: e.clientX, angle };
  });
  canvas.addEventListener("pointermove", (e) => {
    if (start && canvas.hasPointerCapture(e.pointerId)) {
      rotate(start.angle + ((e.clientX - start.x) * 290) / canvas.clientWidth);
    }
  });
  canvas.addEventListener("pointerup", (e) => {
    if (start && canvas.hasPointerCapture(e.pointerId) && Math.abs(e.clientX - start.x) < 4) {
      rotate(start.angle + (e.offsetX < canvas.clientWidth / 2 ? -15 : 15));
    }
  });
  canvas.addEventListener("lostpointercapture", () => {
    start = null;
  });
  canvas.addEventListener("keydown", (e) => {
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
    render();
  };
  width.addEventListener("input", update);
  document.querySelector("#shuffle").addEventListener("click", () => {
    peaks = original.map(([x, y, ...rest]) => [
      x + (Math.random() - 0.5) * 0.65,
      y + (Math.random() - 0.5) * 0.78,
      ...rest,
    ]);
    update();
  });
  document.querySelector("#restore").addEventListener("click", () => {
    angle = 0;
    width.value = 100;
    peaks = original;
    update();
  });
  update();
  document.querySelector("#static-plot").hidden = true;
  document.querySelector("#hint").hidden = false;
  canvas.hidden = false;
})();
