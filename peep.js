// Peep's feet share the curve's distance coordinate. Only the feet, props
// and a little hop move relative to that point, so the game button stays put.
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
    walker.style.transform =
      "translate3d(" + (x - size / 2) + "px," + (pt.y - size * 0.78) + "px,0)";
    if (chapter !== page) {
      const first = !chapter;
      chapter = page;
      walker.classList.remove("talk");
      bubble.textContent = "";
      clearTimeout(silence);
      chick.dataset.scene = scenes[page][0];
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
  step();
  return { move, measure };
})();
