// Peep's feet share the curve's distance coordinate. The guide can visit a chart
// for a moment while its home position keeps tracking the pen.
const peepGuide = (() => {
  const $ = (q) => document.querySelector(q);
  const chick = $(".peep"),
    runner = $(".runner"),
    feet = [...chick.querySelectorAll(".feet path")];
  const bubble = $(".chirp"),
    walker = $(".walker");
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");
  const pages = ["intro", "work", "lab", "shots", "experience", "about", "contact"];
  const scenes = {
    intro: ["", "Let’s go!"],
    work: ["pencil", "Notes, please!"],
    lab: ["glasses", "My turn!"],
    shots: ["visor", "Game time!"],
    experience: ["scholar", "Office hours!"],
    about: ["flower", "For you!"],
    contact: ["parcel", "I’ll deliver it!"],
  };
  let size = 70,
    gutter = 80,
    chapter,
    previous,
    settle,
    silence,
    wait,
    hop;
  function measure(width) {
    gutter = width;
    size = Math.max(44, Math.min(84, width * 1.04));
    walker.style.setProperty("--bird", size + "px");
  }
  function jump(big = false) {
    if (quiet.matches) return;
    hop?.cancel();
    hop = runner.animate(
      [
        { translate: "0 0", rotate: "0deg" },
        { translate: big ? "0 -21%" : "0 -10%", rotate: "-10deg", offset: 0.4 },
        { translate: "0 0", rotate: "6deg", offset: 0.75 },
        { translate: "0 0", rotate: "0deg" },
      ],
      { duration: big ? 540 : 350, easing: "ease-out" },
    );
  }
  function say(text, big = false) {
    if ($("#flock").open) return;
    clearTimeout(wait);
    if (visit) {
      visit.chirp = text;
      if (big) jump(true);
      return;
    }
    clearTimeout(silence);
    // Keep small screens readable by using a tiny margin doodle.
    const small = gutter < 74 && chapter !== "contact";
    const doodle = text.endsWith("?")
      ? "?"
      : /You (did|got)|Perfect|For you/.test(text)
        ? "♡"
        : { intro: "♪", work: "!", lab: "?!", shots: "Go!", experience: "A+", about: "♡" }[chapter];
    bubble.classList.toggle("tiny", small);
    bubble.textContent = small ? doodle : text;
    walker.classList.add("talk");
    jump(big);
    silence = setTimeout(() => walker.classList.remove("talk"), 1450);
  }
  function step(phase = null) {
    const rest = phase === null;
    feet.forEach((foot, i) => {
      const t = phase + i * Math.PI,
        swing = rest ? 0 : Math.sin(t) * 50;
      const lift = rest ? 0 : Math.max(0, Math.cos(t)) * 30;
      const hip = i ? 169 : 125,
        x = hip + swing - 5,
        y = 243 - lift;
      foot.setAttribute(
        "d",
        "M" +
          hip +
          " 189 Q" +
          (hip + 15 + swing * 0.45) +
          " 212 " +
          x +
          " " +
          y +
          " l29 1 M" +
          x +
          " " +
          y +
          " l21 -12",
      );
    });
    chick.style.setProperty(
      "--hop",
      rest ? "0px" : -Math.abs(Math.sin(phase)) * size * 0.075 + "px",
    );
  }
  function move(pt, d, index, near) {
    const page = pages[index + 1];
    const inset = size * 0.35;
    const x =
      page === "contact" && pt.x > 0
        ? pt.x - Math.min(pt.x * 0.27, size * 0.34)
        : Math.max(-gutter + inset, Math.min(-inset * Math.min(1, near / 34), pt.x));
    home = { x, y: pt.y };
    walker.style.transform =
      "translate3d(" +
      (x - size / 2) +
      "px," +
      (pt.y - size * 0.78) +
      "px,0) scale(var(--shrink,1))";
    if (chapter !== page) {
      const first = !chapter;
      chapter = page;
      walker.classList.remove("talk");
      bubble.textContent = "";
      clearTimeout(silence);
      if (!visit) chick.dataset.scene = scenes[page][0];
      clearTimeout(wait);
      if (!first && !quiet.matches) {
        jump(true);
        // Pause at a chapter and the guide leaves a short note.
        wait = setTimeout(() => say(scenes[page][1]), 370);
      }
    }
    if (previous !== undefined && !quiet.matches && Math.abs(d - previous) > 0.25) {
      chick.classList.toggle("back", previous > d && page !== "contact");
      step(d * 0.071);
      clearTimeout(settle);
      settle = setTimeout(() => {
        step();
        chick.classList.remove("back");
      }, 140);
    }
    previous = d;
  }
  chick.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse") {
      clearTimeout(wait);
      say("Play with me?", true);
    }
  });
  chick.addEventListener("focus", () => {
    if (chick.matches(":focus-visible")) say("Play with me?");
  });
  $("#flock").addEventListener("close", () =>
    say($("#points").textContent === "5 correct" ? "Perfect flock!" : "Peep peep!", true),
  );
  const actions = {
    dots: () => ($("#dots").ariaPressed === "true" ? "So many dots!" : "Hello, hills!"),
    shuffle: () => "New mountains!",
    map: () => "A bird’s-eye view!",
    hills: () => "Up we go!",
    split: () => ($("#split").ariaPressed === "true" ? "Three hills!" : "Together again!"),
    score: () =>
      $("#result").textContent.includes("You beat")
        ? "You did it!"
        : $("#result").textContent
          ? "Check the blue dots!"
          : "Another try?",
    sample: () => "Fresh dots!",
    lap: () => ($("#lap").textContent === "Stop!" ? "Go, go, go!" : "Pit stop!"),
  };
  document.addEventListener("click", (e) => {
    const el = e.target.closest("button, summary");
    if (!el || el === chick || el.closest("dialog")) return;
    clearTimeout(wait);
    if (actions[el.id]) say(actions[el.id](), true);
    else if (el.matches("[data-filter]"))
      say(
        {
          ml: "Test me!",
          ai: "Five of me?",
          markets: "Watch the fees!",
          data: "Count me in!",
          apps: "Coffee break?",
          all: "All ten!",
        }[el.dataset.filter],
      );
    else if (el.closest(".quiz"))
      say(el.textContent === "0%" ? "You got it!" : "Count the misses.");
    else if (el.closest(".roles") || el.closest(".notes")) jump();
    else if (el.closest(".email")) say("Mail time!", true);
  });
  document.addEventListener("change", (e) => {
    const msg = {
      fees: +e.target.value > 9.8 ? "There goes the edge!" : "Mind the fees.",
      lead: +e.target.value === 0 ? "Tie game!" : "Swish!",
      order: +e.target.value > 5 ? "Wiggly!" : "Back to basics.",
      metric: "New scorecard!",
      "null-mode": $("#null-mode").selectedIndex ? "All gone!" : "Seven!",
      ask: "On it!",
      "slice-y": $("#peak-count").value + "!",
      hours: "Decaf for me!",
      spread: "Room to roam!",
      plan: "Found it!",
    };
    if (msg[e.target.id]) say(msg[e.target.id]);
  });
  $("#shots").addEventListener("outcome", (e) => say(e.detail ? "Nailed it!" : "One more?", true));
  // Project graph coordinates through the rendered element so the feet
  // stay on the ink even on the tilted pieces of paper.
  const center = (el) => {
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.height) return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  function onGraph(el, x, y) {
    const matrix = el.getScreenCTM();
    if (matrix) return new DOMPoint(x, y).matrixTransform(matrix);
  }
  const perches = {
    surface: () => {
      const canvas = $("#surface");
      if (!canvas.perch || canvas.hidden) return;
      const r = canvas.getBoundingClientRect();
      const [x, y] = canvas.perch;
      return { x: r.left + (r.width * x) / 640, y: r.top + (r.height * y) / 440 };
    },
    profile: () => {
      const plot = $("#profile-chart");
      if (plot.perch) return onGraph(plot, ...plot.perch);
    },
    lead: () => center($("#pin")),
    fees: () => {
      const bar = $(".bars i"),
        r = bar.getBoundingClientRect();
      if (r.height) return { x: bar.classList.contains("loss") ? r.left : r.right, y: r.top };
    },
    coffee: () => center($(".decay circle")),
    line: (t) => {
      const line = $("#scatter line");
      const pt = line.getPointAtLength(line.getTotalLength() * (0.22 + 0.56 * t));
      return onGraph(line, pt.x, pt.y);
    },
    fit: () => {
      const fit = $("#scatter path[clip-path]");
      if (!fit) return perches.line(0.5);
      const pt = fit.getPointAtLength(fit.getTotalLength() * 0.5);
      return onGraph(fit, pt.x, pt.y);
    },
    aim: () => center($(".bull")),
    ball: () =>
      center($(".sports-play[data-game=golf] .golf-ball, .sports-play[data-game=polo] .pool-ball")),
  };
  let home, visit, frame, arrival;
  const main = $("#main");
  function land() {
    cancelAnimationFrame(frame);
    const chirp = visit?.chirp;
    visit = null;
    walker.classList.remove("flying");
    walker.style.removeProperty("translate");
    walker.style.removeProperty("--shrink");
    delete walker.dataset.perch;
    if (chapter) chick.dataset.scene = scenes[chapter][0];
    if (chirp && !quiet.matches) say(chirp);
  }
  function fly(now) {
    const trip = visit;
    if (!trip) return;
    if (Math.abs(scrollY - trip.scroll) > 80) trip.chirp = null;
    if (quiet.matches || $("#flock").open || Math.abs(scrollY - trip.scroll) > innerHeight * 0.48)
      return land();
    const duration = 280;
    const balance = Math.min(1, Math.max(0, (now - trip.start - duration) / 860));
    const target = perches[trip.key](balance);
    const rect = main.getBoundingClientRect();
    if (
      !target ||
      target.y < 64 ||
      target.y > innerHeight + 36 ||
      target.x < 12 ||
      target.x > innerWidth - 12
    )
      return land();
    if (!trip.returning && (now > trip.until || Math.abs(scrollY - trip.scroll) > 80))
      trip.returning = now - 220 * Math.max(0, 1 - (now - trip.start) / duration);
    const t = Math.max(
      0,
      trip.returning ? 1 - (now - trip.returning) / 220 : (now - trip.start) / duration,
    );
    if (trip.returning && t <= 0) return land();
    const u = Math.min(1, t);
    const progress = u * u * (3 - 2 * u);
    const toScale = Math.min(1, (innerWidth < 600 ? 40 : 58) / size);
    const origin = trip.returning ? null : trip.origin;
    const shrink = toScale * progress + (origin?.scale ?? 1) * (1 - progress);
    const dx = target.x - rect.left - home.x;
    const dy = target.y - rect.top - home.y - 5;
    const arc = Math.min(96, Math.abs(dx - (origin?.x ?? 0)) * 0.18) * 4 * u * (1 - u);
    const x = dx * progress + (origin?.x ?? 0) * (1 - progress);
    const y = dy * progress + (origin?.y ?? 0) * (1 - progress) - arc;
    trip.position = { x, y, scale: shrink };
    walker.classList.toggle("flying", u < 1);
    walker.style.translate = x + "px " + y + "px";
    walker.style.setProperty("--shrink", shrink);
    frame = requestAnimationFrame(fly);
  }
  const seen = new Set();
  function perch(key) {
    if (!home || quiet.matches || $("#flock").open || chick.matches(":focus-visible")) return;
    clearTimeout(arrival);
    const now = performance.now();
    if (visit?.key === key && !visit.returning) {
      visit.until = now + 1160;
      visit.scroll = scrollY;
      return;
    }
    const point = perches[key](0);
    if (!point || point.y < 100 || point.y > innerHeight - 10) return;
    seen.add(key);
    const origin = visit?.position;
    const chirp =
      walker.classList.contains("talk") && !bubble.classList.contains("tiny")
        ? bubble.textContent
        : null;
    walker.classList.remove("talk");
    cancelAnimationFrame(frame);
    visit = { key, start: now, origin, chirp, scroll: scrollY, until: now + 1320 };
    walker.dataset.perch = key;
    chick.dataset.scene = {
      surface: "",
      profile: "",
      lead: "pencil",
      fees: "pencil",
      coffee: "pencil",
      line: "glasses",
      fit: "glasses",
      aim: "visor",
      ball: "visor",
    }[key];
    frame = requestAnimationFrame(fly);
  }
  // One unsolicited visit per graph. A fast pass never summons the bird.
  const stops = [
    ["surface", $("#surface")],
    ["profile", $("#profile-chart")],
    ["lead", $(".curve")],
    ["line", $("#scatter")],
    ["aim", $("#pitch")],
  ];
  function explore() {
    clearTimeout(arrival);
    if (quiet.matches || !$("#leaf").hidden) return;
    arrival = setTimeout(() => {
      if (visit || !$("#leaf").hidden) return;
      for (const [key, el] of stops) {
        if (seen.has(key) || el.closest(".bound .leaf-slot:not(.current)")) continue;
        const r = el.getBoundingClientRect();
        const y = r.top + r.height / 2;
        if (r.width && y > 130 && y < innerHeight * 0.81) {
          perch(key);
          if (visit) break;
        }
      }
    }, 180);
  }
  main.addEventListener("bookpagechange", land);
  addEventListener("scroll", explore, { passive: true });
  addEventListener("resize", land);
  quiet.addEventListener("change", land);
  chick.addEventListener("focus", () => {
    if (chick.matches(":focus-visible")) land();
  });
  const places = {
    spread: "surface",
    map: "surface",
    hills: "surface",
    dots: "surface",
    shuffle: "surface",
    restore: "surface",
    surface: "surface",
    "slice-y": "profile",
    split: "profile",
    lead: "lead",
    fees: "fees",
    hours: "coffee",
    left: "line",
    right: "line",
    scatter: "line",
    sample: "line",
    score: "fit",
    order: "fit",
    pitch: "aim",
    aim: "aim",
    error: "aim",
    swing: "ball",
  };
  function follow(e) {
    const el = e.target.closest("button, input, #pitch, #scatter, #surface");
    if (!el) return;
    const key = places[el.id] || (el.dataset.sport && "aim");
    if (key) perch(key);
  }
  document.addEventListener("input", follow);
  document.addEventListener("click", follow);
  document.addEventListener("pointerdown", (e) => {
    if (e.target.closest("#pitch, #scatter, #surface")) follow(e);
  });
  document.addEventListener("pointermove", (e) => {
    if (e.buttons && e.target.closest("#pitch, #scatter, #surface")) follow(e);
  });
  $("#surface").addEventListener("keydown", (e) => {
    if (e.key.startsWith("Arrow")) perch("surface");
  });
  step();
  return { move, measure };
})();
