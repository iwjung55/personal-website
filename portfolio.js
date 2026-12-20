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

const sections = [...nav.querySelectorAll("a")].map((link) => [link, document.querySelector(link.hash)]);
function currentSection() {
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

const projects = document.querySelector(".projects");
const switcher = document.querySelector(".switcher");
const views = switcher.querySelectorAll("button");
switcher.hidden = false;
views.forEach((button, index) =>
  button.addEventListener("click", () => {
    projects.classList.toggle("list", index === 1);
    views.forEach((view) => view.setAttribute("aria-pressed", view === button));
  }),
);

// Native disclosures remain usable if JavaScript or dialog support is unavailable.
const dialog = document.querySelector("dialog");
const content = dialog.querySelector(".case");
if (dialog.showModal) {
  for (const article of projects.querySelectorAll("article")) {
    const heading = article.querySelector("h3");
    const details = article.querySelector("details");
    const title = heading.cloneNode(true);
    title.id = "project-title";
    const button = document.createElement("button");
    button.className = "project-link";
    button.setAttribute("aria-haspopup", "dialog");
    button.textContent = title.textContent;
    button.insertAdjacentHTML("beforeend", '<svg aria-hidden="true"><use href="#plus"/></svg>');
    button.addEventListener("click", () => {
      content.replaceChildren(
        article.querySelector("img").cloneNode(),
        article.querySelector(".label").cloneNode(true),
        title,
        ...Array.from(details.querySelectorAll("p,a"), (node) => node.cloneNode(true)),
      );
      dialog.showModal();
      dialog.scrollTop = 0;
    });
    heading.replaceChildren(button);
    details.hidden = true;
  }
  dialog.querySelector(".close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
}

const copy = document.querySelector(".email button");
const feedback = document.querySelector(".email [role=status]");
if (navigator.clipboard) {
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
