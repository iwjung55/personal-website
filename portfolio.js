const menu = document.querySelector("#menu");
const nav = document.querySelector("#nav");
const mobile = matchMedia("(max-width:800px)");
function toggleMenu(open) {
  menu.hidden = !mobile.matches;
  menu.setAttribute("aria-expanded", open);
  nav.hidden = mobile.matches && !open;
}
document.querySelector("header").classList.add("enhanced");
toggleMenu(false);
mobile.addEventListener("change", () => toggleMenu(false));
menu.addEventListener("click", () => {
  toggleMenu(nav.hidden);
  if (!nav.hidden) nav.querySelector("a").focus();
});
document.addEventListener("click", (e) => {
  if (!menu.hidden && !menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener("focusin", (e) => {
  if (!e.target.closest("header")) toggleMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !menu.hidden && !nav.hidden) {
    toggleMenu(false);
    menu.focus();
  }
});

const sections = [...nav.querySelectorAll('a[href^="#"]')].map((link) => [
  link,
  document.querySelector(link.hash),
]);
function currentSection() {
  const extent = document.documentElement.scrollHeight - innerHeight;
  document.documentElement.style.setProperty("--progress", String(scrollY / Math.max(1, extent)));

  const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const page = document.querySelector(".bound .leaf-slot.current > section");
  const active = page
    ? sections.find(([, section]) => section === page)
    : bottom
      ? sections.at(-1)
      : sections.findLast(
          ([, section]) => !section.hidden && section.getBoundingClientRect().top <= 100,
        );
  for (const pair of sections) {
    if (pair === active) pair[0].setAttribute("aria-current", "location");
    else pair[0].removeAttribute("aria-current");
  }
}
document.querySelector("main").addEventListener("bookpagechange", currentSection);
addEventListener("scroll", currentSection, { passive: true });
addEventListener("resize", currentSection);
new ResizeObserver(currentSection).observe(document.querySelector("main"));
currentSection();

const copy = document.querySelector(".email button");
const feedback = document.querySelector(".email [role=status]");
if (copy && navigator.clipboard) {
  copy.hidden = false;
  let reset;
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(document.querySelector(".email a").textContent);
      feedback.textContent = "Email copied";
    } catch {
      feedback.textContent = "Select the address to copy it manually.";
    }
    clearTimeout(reset);
    reset = setTimeout(() => {
      feedback.textContent = "";
    }, 3000);
  });
}

function flourish(sketch) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const accent = sketch.querySelector("svg");
  accent.getAnimations().forEach((a) => a.cancel());
  accent.animate(
    [
      { translate: "0 8%", opacity: 0 },
      { translate: "0 -7%", opacity: 1, offset: 0.35 },
      { translate: "0 -15%", opacity: 1, offset: 0.65 },
      { translate: "0 -24%", opacity: 0 },
    ],
    { duration: 960, easing: "ease-out" },
  );
}
document.querySelectorAll(".hobbies .sketch").forEach((el) => {
  el.addEventListener("pointerenter", () => flourish(el));
});

// Draw the illustrations once, when the reader turns to that part of the page.
if ("IntersectionObserver" in window) {
  const arrive = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.classList.add("in-view");
        if (target.classList.contains("hobbies"))
          target
            .querySelectorAll(".sketch")
            .forEach((el, i) => setTimeout(() => flourish(el), 230 + i * 185));
        arrive.unobserve(target);
      }
    },
    { threshold: 0.12 },
  );
  document
    .querySelectorAll(
      ".poster,.dashboard,.stamp,.print,.experience .s10,.hobbies,.letter,.case-top .sketch,.spot .sketch,.margin-note",
    )
    .forEach((el) => arrive.observe(el));
}
