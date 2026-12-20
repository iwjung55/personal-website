// A tiny k-nearest-neighbors classifier. The chick sits at the origin of
// the distances. Each bird contributes one vote, with an odd k to avoid ties.
(() => {
  const $ = (s) => document.querySelector(s);
  const dialog = $("#flock"),
    board = $(".meadow svg"),
    guess = $("#guess"),
    next = $("#next");
  const teams = ["Blue circles", "Red triangles"],
    colors = ["#26578a", "#ab361e"];
  let round = 0,
    score = 0,
    k,
    birds,
    flock;
  function start() {
    round++;
    k = [1, 3, 3, 5, 7][round - 1];
    $("#rules").textContent =
      k === 1
        ? "Peep wants to join the closest bird. Which flock is it in?"
        : "Look at the " + k + " birds closest to Peep. Which flock has the most votes?";
    $("#round").textContent = "Round " + round + " / 5";
    $("#points").textContent = score + " correct";
    $("#vote").textContent = "";
    guess.hidden = false;
    next.hidden = true;
    birds = [];
    // Keep the target clear and guarantee the board can always be populated.
    const radii = [36, 51, 66, 80, 93, 107, 119, 133, 147, 160];
    let theta = Math.random() * Math.PI * 2;
    for (const [i, r] of radii.entries()) {
      let x, y;
      for (let j = 0; j < 50; j++) {
        theta += 2.4;
        x = Math.cos(theta) * r;
        y = Math.sin(theta) * r;
        if (Math.abs(y) < 93 && birds.every((b) => Math.hypot(b.x - x, b.y - y) > 24)) break;
      }
      birds.push({ x, y, team: i % 2 });
    }
    const labels = birds.map((b) => b.team);
    for (let j = 9; j > 0; j--) {
      const i = Math.floor(Math.random() * (j + 1));
      [labels[i], labels[j]] = [labels[j], labels[i]];
    }
    birds.forEach((b, i) => (b.team = labels[i]));
    flock = birds.slice(0, k).reduce((n, b) => n + b.team, 0);
    board.innerHTML =
      '<g transform="translate(180 106)"><g class="threads"></g>' +
      birds
        .map(
          ({ x, y, team }) =>
            '<g transform="translate(' +
            x +
            " " +
            y +
            ')" fill="' +
            colors[team] +
            '">' +
            (team ? '<path d="M0-10 L10 8 H-10Z"/>' : '<circle r="8.2"/>') +
            "</g>",
        )
        .join("") +
      "</g>";
    board.setAttribute(
      "aria-label",
      "Birds around Peep, given by distance in pixels. " +
        [...birds]
          .sort((a, b) => a.x - b.x)
          .map((b) => teams[b.team] + ", " + Math.round(Math.hypot(b.x, b.y)))
          .join(". "),
    );
  }
  document.querySelectorAll(".peep").forEach(
    (b) =>
      (b.onclick = () => {
        round = score = 0;
        start();
        dialog.showModal();
      }),
  );
  $("#dismiss").onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        dialog.close();
    }
  };
  document.querySelectorAll("[data-team]").forEach(
    (b) =>
      (b.onclick = () => {
        const winner = flock > k / 2 ? 1 : 0;
        const right = +b.dataset.team === winner;
        if (right) score++;
        $(".threads").innerHTML = birds
          .slice(0, k)
          .map(
            (p, i) =>
              '<path style="animation-delay:' +
              i * 55 +
              'ms" stroke="' +
              colors[p.team] +
              '" d="M0 0 L' +
              p.x +
              " " +
              p.y +
              '"/>',
          )
          .join("");
        $("#points").textContent = score + " correct";
        $("#vote").textContent =
          (right ? "You got it! " : "So close! ") +
          teams[winner] +
          " win " +
          Math.max(flock, k - flock) +
          " to " +
          Math.min(flock, k - flock) +
          ". " +
          (round === 5
            ? "Final score " + score + "/5. That’s k-nearest neighbors."
            : "You’re using the k-nearest neighbors rule with k = " + k + ".");
        guess.hidden = true;
        next.hidden = false;
        next.textContent = round === 5 ? "Play again" : "Next round";
        next.focus({ preventScroll: true });
      }),
  );
  next.onclick = () => {
    if (round === 5) score = round = 0;
    start();
    guess.firstElementChild.focus({ preventScroll: true });
  };
})();
