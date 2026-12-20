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
  const active = bottom
    ? sections.at(-1)
    : sections.findLast(([, section]) => section.getBoundingClientRect().top <= 100);
  for (const pair of sections) {
    if (pair === active) pair[0].setAttribute("aria-current", "location");
    else pair[0].removeAttribute("aria-current");
  }
}
addEventListener("scroll", currentSection, { passive: true });
addEventListener("resize", currentSection);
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
