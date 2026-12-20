// A round uses a training sample and a separate, unseen test sample.
(() => {
  const plot = document.querySelector("#scatter");
  const ends = [document.querySelector("#left"), document.querySelector("#right")];
  const score = document.querySelector("#score");
  const result = document.querySelector("#result");
  let training, test, model, revealed, drag;
  const predict = ([left, right], x) => left + ((right - left) * x) / 100;
  const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
  function fit(points) {
    const mx = mean(points.map(([x]) => x));
    const my = mean(points.map(([, y]) => y));
    const m =
      mean(points.map(([x, y]) => (x - mx) * (y - my))) / mean(points.map(([x]) => (x - mx) ** 2));
    return [my - m * mx, my + m * (100 - mx)];
  }
  const rmse = (line) => Math.sqrt(mean(test.map(([x, y]) => (y - predict(line, x)) ** 2)));
  const order = document.querySelector("#order");
  const handles = document.querySelector(".handles");
  // Discrete orthogonal polynomials on training x values. Apply the same
  // recurrence to held-out and plotting positions without fitting on them.
  function polynomial(degree) {
    const grid = Array.from({ length: 201 }, (_, i) => [i / 2, 0]);
    const all = training.concat(test, grid);
    const n = training.length;
    const xs = all.map(([x]) => x / 50 - 1);
    const dot = (a, b) => training.reduce((sum, _, i) => sum + a[i] * b[i], 0);
    const observed = training.map((p) => p[1]);
    const predictions = xs.map(() => 0);
    const basis = [];
    for (let i = 0; i <= degree; i++) {
      const q = i === 0 ? xs.map(() => 1) : xs.map((x, j) => x * basis[i - 1][j]);
      for (const b of basis) {
        const projection = dot(q, b);
        q.forEach((v, j) => (q[j] = v - projection * b[j]));
      }
      const norm = Math.sqrt(dot(q, q));
      q.forEach((v, j) => (q[j] = v / norm));
      const coeff = dot(q, observed);
      predictions.forEach((v, j) => (predictions[j] = v + coeff * q[j]));
      basis.push(q);
    }
    const loss = (rows, start) =>
      Math.sqrt(mean(rows.map(([, y], i) => (predictions[i + start] - y) ** 2))).toFixed(2);
    document.querySelector(".fit .legend span:last-child").textContent =
      degree === 1 ? "Linear model" : "Degree " + degree + " fit";
    document.querySelector("#degree").value = degree;
    document.querySelector("#loss").textContent =
      "RMSE · Train " + loss(training, 0) + " · Test " + loss(test, n);
    const d = grid
      .map(([x], j) => plotX(x) + " " + plotY(predictions[n + test.length + j]))
      .join(" L");
    return (
      '<defs><clipPath id="frame"><rect width="560" height="300" x="40" y="30"/></clipPath></defs><path d="M' +
      d +
      '" clip-path="url(#frame)" stroke="#2d2721" stroke-width="3.5" fill="none"/>'
    );
  }
  order.addEventListener("input", draw);
  const plotX = (x) => 40 + x * 5.6;
  const plotY = (y) => 330 - y * 3;
  const inputLine = () => ends.map((el) => Number(el.value));
  const segment = ([a, b], color) =>
    `<line x1="40" x2="600" y1="${plotY(a)}" y2="${plotY(b)}" stroke="${color}" stroke-width="3.5"/>`;
  const points = (data, color) =>
    data
      .map(([x, y]) => `<circle cx="${plotX(x)}" cy="${plotY(y)}" r="6" fill="${color}"/>`)
      .join("");
  function draw() {
    const line = inputLine();
    const [a, b] = line;
    const formula = "y = " + ((b - a) / 100).toFixed(2) + "x + " + a;
    document.querySelector("#formula").value = formula;
    let grid = "";
    for (let i = 0; i <= 100; i += 20) {
      grid += `<path stroke="#7a866e44" d="M40 ${plotY(i)}h560 M${plotX(i)} 30v300"/>
       <text x="31" y="${plotY(i) + 6}" text-anchor="end">${i}</text>
       <text x="${plotX(i)}" y="353" text-anchor="middle">${i}</text>`;
    }
    plot.innerHTML =
      grid +
      points(training, "#326552") +
      segment(line, "#bc451f") +
      (revealed
        ? polynomial(+order.value) + points(test, "#4269af")
        : line
            .map(
              (y, i) =>
                `<circle cx="${plotX(i * 100)}" cy="${plotY(y)}" r="11" fill="#fdfaf0" stroke="#bc451f" stroke-width="5"/>`,
            )
            .join(""));
    plot.setAttribute(
      "aria-label",
      "Scatterplot. Your line is " +
        formula +
        ". Training points, in x and y pairs. " +
        training.map((p) => p.map(Math.round).join(", ")).join(". "),
    );
  }
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");
  function showSample() {
    if (quiet.matches) return;
    const color = revealed ? "#4269af" : "#326552";
    plot.querySelectorAll('circle[fill="' + color + '"]').forEach((dot, i) => {
      dot.animate(
        [
          { opacity: 0, translate: "0 -10px" },
          { opacity: 1, translate: "0 2px", offset: 0.7 },
          { translate: "0 0" },
        ],
        { duration: 290, delay: i * 20, fill: "backwards", easing: "ease-out" },
      );
    });
    const line = plot.querySelector(revealed ? "path[clip-path]" : "line");
    line.animate(
      [
        { strokeDashoffset: 650, strokeDasharray: 650 },
        { strokeDashoffset: 0, strokeDasharray: 650 },
      ],
      { duration: 550, delay: 110, easing: "ease-in-out", fill: "backwards" },
    );
  }
  if ("IntersectionObserver" in window) {
    const arrival = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        arrival.disconnect();
        showSample();
      },
      { threshold: 0.18 },
    );
    arrival.observe(plot);
  }
  function start() {
    const rising = Math.random() > 0.5;
    const low = 13 + Math.random() * 23,
      high = 66 + Math.random() * 21;
    const trend = rising ? [low, high] : [high, low];
    const sample = (n) =>
      Array.from({ length: n }, (_, i) => {
        const x = ((i + Math.random()) * 100) / n;
        const y = predict(trend, x) + (Math.random() + Math.random() - 1) * 24;
        return [x, Math.min(99, Math.max(1, y))];
      });
    plot.style.cursor = "";
    document.querySelector("#game-title + p").hidden = false;
    handles.hidden = false;
    order.value = 1;
    training = sample(16);
    test = sample(12);
    model = fit(training);
    drag = null;
    revealed = false;
    result.textContent = "";
    ends.forEach((el, i) => {
      el.disabled = false;
      el.value = i ? 60 : 40;
    });
    score.textContent = "Test my line";
    document.querySelector("#sample").hidden = false;
    document.querySelectorAll(".reveal").forEach((el) => (el.hidden = true));
    draw();
    if (plot.getBoundingClientRect().top < innerHeight) showSample();
  }
  function move(e) {
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(plot.getScreenCTM().inverse());
    if (drag === null) drag = pt.x < 320 ? 0 : 1;
    ends[drag].value = (330 - pt.y) / 3;
    draw();
  }
  plot.addEventListener("pointerdown", (e) => {
    if (revealed || !e.isPrimary) return;
    plot.setPointerCapture(e.pointerId);
    move(e);
  });
  plot.addEventListener("pointermove", (e) => {
    if (plot.hasPointerCapture(e.pointerId) && !revealed) move(e);
  });
  plot.addEventListener("lostpointercapture", () => (drag = null));
  ends.forEach((el) => el.addEventListener("input", draw));
  score.addEventListener("click", () => {
    if (revealed) return start();
    plot.style.cursor = "default";
    document.querySelector("#game-title + p").hidden = true;
    handles.hidden = true;
    revealed = true;
    const yours = rmse(inputLine()).toFixed(2),
      computer = rmse(model).toFixed(2);
    const verdict =
      yours === computer
        ? "A tie!"
        : Number(yours) < Number(computer)
          ? "You beat the model!"
          : "The model was closer.";
    result.innerHTML = `<strong>${verdict}</strong> Your RMSE was ${yours}. The straight-line model scored ${computer} on the same 12 hidden points.`;
    score.textContent = "Play again";
    document.querySelector("#sample").hidden = true;
    ends.forEach((el) => (el.disabled = true));
    document.querySelectorAll(".reveal").forEach((el) => (el.hidden = false));
    draw();
    showSample();
  });
  document.querySelector("#sample").addEventListener("click", start);
  start();
})();
