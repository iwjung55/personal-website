// Both project pages and the portfolio previews use the same charts.
function replay(chart) {
  const scan = document.querySelector("#scan");
  const x = (i) => i * 6;
  const y = (p) => 111 - 5.6 * (p - 42.5);
  // Deterministic synthetic quotes. Never fetch or submit orders.
  let seed = 603;
  const jitter = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  let base = 39;
  const series = Array.from({ length: 121 }, (_, i) => {
    base += jitter() * 4 + 0.09;
    const trend = base + 3 * Math.sin(i / 6);
    const diff = 4 * Math.cos(i / 9) + 6 * Math.exp(-(((i - 88) / 7) ** 2));
    return [Math.round(trend + jitter() * 3), Math.round(trend - diff + jitter() * 3)];
  });
  const path = (side) => series.map((p, i) => (i ? "L" : "M") + x(i) + " " + y(p[side])).join(" ");
  chart.innerHTML = `<defs><linearGradient id="tint" x2="0" y2="1"><stop stop-color="#5bd3ad" stop-opacity=".4"/><stop offset="1" stop-color="#5bd3ad" stop-opacity="0"/></linearGradient></defs>
    <path d="${path(0)}V222H0Z" fill="url(#tint)"/>
    <path d="${path(0)}" stroke="#7af6c6" stroke-width="3"/>
    <path d="${path(1)}" stroke="#ffdc8e" stroke-width="3"/>
    <g id="cursor"></g>`;
  const fee = (cents) => Math.ceil(((7 * cents) / 100) * (1 - cents / 100));
  function draw() {
    const i = Number(scan.value);
    const [poly, kalshi] = series[i];
    const clock = Math.floor(i / 12) + ":" + String((i * 5) % 60).padStart(2, "0");
    scan.setAttribute("aria-valuetext", clock + " elapsed");
    document.querySelector("#clock").value = clock;
    document.querySelector("#poly").textContent = poly + "¢";
    document.querySelector("#kalshi").textContent = kalshi + "¢";
    // Opposite NO ask = 100 minus YES bid. Include a half-cent slippage buffer.
    const pairs = [
      [poly, 101 - kalshi],
      [101 - poly, kalshi],
    ];
    const cost = ([a, b]) => a + b + fee(b) + 0.5;
    const best = cost(pairs[0]) <= cost(pairs[1]) ? 0 : 1;
    const [a, b] = pairs[best];
    const total = cost(pairs[best]);
    const gap = 100 - total;
    document.querySelector("#cost").textContent = total.toFixed(1) + "¢";
    document.querySelector("#edge").textContent = (gap > 0 ? "+" : "") + gap.toFixed(1) + "¢";
    document.querySelector("#cursor").innerHTML =
      `<path d="M${x(i)} 0v222" stroke="#fff" stroke-dasharray="5 5"/>
      <circle cx="${x(i)}" cy="${y(poly)}" r="6" fill="#7af6c6"/>
      <circle cx="${x(i)}" cy="${y(kalshi)}" r="6" fill="#ffdc8e"/>`;
    const text = document.querySelector("#arithmetic");
    if (text)
      text.textContent = `At ${clock}, the cheaper pair costs ${total.toFixed(1)}¢. That includes ${a}¢ for Polymarket ${best ? "NO" : "YES"}, ${b}¢ for Kalshi ${best ? "YES" : "NO"}, a ${fee(b)}¢ fee, and 0.5¢ for slippage.`;
  }
  scan.addEventListener("input", draw);
  const scrub = (e) => {
    const box = chart.getBoundingClientRect();
    scan.value = Math.round((120 * (e.clientX - box.left)) / box.width);
    draw();
  };
  chart.addEventListener("pointerdown", (e) => {
    chart.setPointerCapture(e.pointerId);
    scrub(e);
  });
  chart.addEventListener("pointermove", (e) => {
    if (chart.hasPointerCapture(e.pointerId)) scrub(e);
  });
  draw();
}

function mapPlans(chart) {
  const select = document.querySelector("#plan");
  const rows = document.querySelector("#rows");
  const money = (n) =>
    n >= 1e9 ? "$" + (n / 1e9).toFixed(2) + "B" : "$" + (n / 1e6).toFixed(1) + "M";
  const rate = (p) => p[3] / p[2];
  const gap = (p) => p[2] - p[3];
  const percent = (p) => (rate(p) * 100).toFixed(1) + "%";
  const shortName = (p) => ({ COD: "DR Congo", CAF: "Central African Rep." })[p[0]] || p[1];
  const color = (p) =>
    ["#112f67", "#18529c", "#2876ca", "#579adf", "#88b8ee"][
      Math.min(4, Math.floor(rate(p) * 10) - 1)
    ];
  const items = [...plans].sort((a, b) => a[1].localeCompare(b[1]));
  for (const p of items) select.add(new Option(p[1], p[0]));
  chart.innerHTML =
    items
      .map(
        (p) =>
          `<path data-id="${p[0]}" d="${p[5]}" fill="${color(p)}"><title>${p[1]} · ${percent(p)} funded</title></path>`,
      )
      .join("") + '<circle id="locator" r="11"/>';
  const ring = chart.querySelector("#locator");
  let current,
    sortByGap = true,
    all = false;
  function rank() {
    const sorted = [...plans].sort((a, b) => (sortByGap ? gap(b) - gap(a) : rate(a) - rate(b)));
    const shown = sorted.slice(0, all ? plans.length : 5);
    rows.innerHTML = shown
      .map(
        (p) =>
          `<tr data-code="${p[0]}"><th scope="row"><button data-id="${p[0]}">${shortName(p)}</button></th><td>${money(p[2])}</td><td>${percent(p)}</td><td>${money(gap(p))}</td></tr>`,
      )
      .join("");
    mark();
  }
  function mark() {
    for (const row of rows.children)
      row.classList.toggle("chosen", row.dataset.code === current[0]);
  }
  function choose(id) {
    if (current && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      ring.animate(
        [{ r: "35px", opacity: 0.15 }, { r: "9px", opacity: 1, offset: 0.75 }, { r: "11px" }],
        { duration: 510, easing: "ease-out" },
      );
    }
    current = plans.find((p) => p[0] === id);
    select.value = id;
    ring.setAttribute("cx", current[6][0]);
    ring.setAttribute("cy", current[6][1]);
    document.querySelector("#coverage").textContent = percent(current);
    document.querySelector("#gap").textContent = money(gap(current));
    if (rows) {
      document.querySelector("#comparison").textContent =
        `${current[1]} received ${money(current[3])} of the ${money(current[2])} requested. That leaves a ${money(gap(current))} gap.`;
      mark();
    }
  }
  select.addEventListener("change", () => choose(select.value));
  chart.addEventListener("click", (e) => {
    const id = e.target.dataset.id;
    if (id) choose(id);
  });
  choose("SDN");
  if (!rows) return;
  rows.addEventListener("click", (e) => {
    if (e.target.dataset.id) {
      choose(e.target.dataset.id);
      document.querySelector(".aid").scrollIntoView({ block: "center" });
      select.focus({ preventScroll: true });
    }
  });
  const show = document.querySelector("#show-all");
  show.addEventListener("click", () => {
    all = !all;
    show.textContent = all ? "Show top five" : "Show all 22 plans";
    show.setAttribute("aria-expanded", all);
    rank();
    if (!all) document.querySelector("#ranking").scrollIntoView();
  });
  const byGap = document.querySelector("#bygap"),
    byRate = document.querySelector("#byrate");
  for (const button of [byGap, byRate])
    button.addEventListener("click", () => {
      sortByGap = button === byGap;
      byGap.setAttribute("aria-pressed", sortByGap);
      byRate.setAttribute("aria-pressed", !sortByGap);
      rank();
    });
  rank();
}

if (document.querySelector("#quotes")) replay(document.querySelector("#quotes"));
if (document.querySelector("#world")) mapPlans(document.querySelector("#world"));
