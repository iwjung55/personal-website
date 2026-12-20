// A fixed set of standard-normal draws keeps differences in the two
// predictions attributable to the controls. Each real attempt is a fresh draw.
(() => {
  const section = document.querySelector("#shots"),
    $ = (q) => section.querySelector(q);
  const pitch = $("#pitch"),
    sport = $(".sports-play"),
    aim = $("#aim"),
    error = $("#error"),
    shoot = $("#swing"),
    story = $("#play-by-play");
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");
  const choices = section.querySelectorAll("[data-sport]");
  let golf = true,
    frame,
    seed = 581;
  const scores = { golf: [0, 0], polo: [0, 0] };
  function pair(random) {
    const r = Math.sqrt(-2 * Math.log(1 - random())),
      theta = random() * 2 * Math.PI;
    return [r * Math.cos(theta), r * Math.sin(theta)];
  }
  const sample = Array.from({ length: 200 }, () =>
    pair(() => (seed = (seed * 16807) % 2147483647) / 2147483647),
  );
  const scatter = ([x, y]) => [+aim.value + x * error.value, 107 + y * error.value * 0.53];
  function classify([x, y]) {
    if (golf)
      return ((x - 331) / 145) ** 2 + ((y - 107) / 75) ** 2 <= 1
        ? "On the green!"
        : "Off the green.";
    if (x < 70 || x > 530 || y < 38 || y > 178) return "Missed the net.";
    return ((x - 300) / 117) ** 2 + ((y - 177) / 120) ** 2 <= 1 ? "Saved!" : "Goal!";
  }
  const success = (p) => ["Goal!", "On the green!"].includes(classify(p));
  const move = (el, x, y, scale = 1) =>
    el.setAttribute("transform", "translate(" + x + " " + y + ") scale(" + scale + ")");
  const ball = () => (golf ? $(".golf-ball") : $(".pool-ball"));
  function ready() {
    cancelAnimationFrame(frame);
    shoot.disabled = false;
    move(ball(), 300, 300);
    $(".landing").setAttribute("opacity", 0);
  }
  const dots = sample.map(() => {
    const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    dot.setAttribute("r", "3.5");
    $(".cloud").append(dot);
    return dot;
  });
  function preview() {
    ready();
    let count = 0;
    sample.forEach((pair, i) => {
      const p = scatter(pair),
        hit = success(p);
      if (hit) count++;
      move(dots[i], ...p);
      dots[i].setAttribute("fill", hit ? "#0c483a" : "#b83714");
    });
    $(".aim-line").setAttribute("d", "M300 300L" + aim.value + " 107");
    move($(".bull"), aim.value, 107);
    const label = count / 2 + "% " + (golf ? "on green" : "scored");
    $("#shot-estimate").textContent = label;
    $("#hit-count").textContent = count + " / 200 shots";
    pitch.setAttribute(
      "aria-label",
      (golf ? "Golf green" : "Water polo net") +
        " with simulated shots. " +
        label +
        ". Green dots are hits. Orange dots are misses.",
    );
    aim.setAttribute(
      "aria-valuetext",
      Math.round((100 * aim.value) / 600) + " percent from the left edge",
    );
    error.setAttribute(
      "aria-valuetext",
      error.value + " relative units of horizontal standard deviation",
    );
  }
  function choose(kind) {
    golf = kind === "golf";
    sport.dataset.game = kind;
    choices.forEach((b) => b.setAttribute("aria-pressed", b.dataset.sport === kind));
    aim.value = golf ? 418 : 440;
    error.value = golf ? 70 : 56;
    $("#challenge").textContent = golf
      ? "The pin is close to the edge. Aim for the flag or play it safe near the center of the green?"
      : "The hatched area is the keeper’s reach. Aim for an open corner without sending the ball wide.";
    story.textContent = "Tap the picture to aim.";
    preview();
  }
  choices.forEach((b) => (b.onclick = () => choose(b.dataset.sport)));
  aim.oninput = error.oninput = preview;
  function place(e) {
    const rect = pitch.getBoundingClientRect();
    aim.value = ((e.clientX - rect.left) * 600) / rect.width;
    preview();
  }
  pitch.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    pitch.setPointerCapture(e.pointerId);
    place(e);
  };
  pitch.onpointermove = (e) => {
    if (pitch.hasPointerCapture(e.pointerId)) place(e);
  };
  shoot.onclick = () => {
    ready();
    const p = scatter(pair(Math.random)),
      hit = success(p);
    const [x, y] = p;
    const node = ball(),
      start = performance.now(),
      score = scores[sport.dataset.game];
    shoot.disabled = true;
    function fly(now) {
      const t = quiet.matches ? 1 : Math.min(1, Math.max(0, (now - start) / (golf ? 790 : 480)));
      const rise = 4 * t * (1 - t);
      move(
        node,
        300 + (x - 300) * t,
        300 + (y - 300) * t - rise * (golf ? 62 : 26),
        1 - 0.45 * t + rise * (golf ? 0.48 : 0.18),
      );
      if (t < 1) {
        frame = requestAnimationFrame(fly);
        return;
      }
      shoot.disabled = false;
      score[0] += Number(hit);
      score[1]++;
      story.textContent = classify(p) + " " + score[0] + " of " + score[1];
      section.dispatchEvent(new CustomEvent("outcome", { detail: hit }));
      const ring = $(".landing");
      move(ring, x, y);
      if (!quiet.matches) ring.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 880 });
    }
    fly(start);
  };
  section.hidden = false;
  choose("golf");
})();
