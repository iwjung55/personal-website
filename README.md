# Isaac Jung

An interactive portfolio for statistics and machine learning work. Open [index.html](index.html) directly or run `python3 -m http.server 8000 --bind 127.0.0.1` from this directory. The clipboard button requires a secure context. All paths are relative, including in the two case studies.

## Site files

- `index.html` contains the project summaries, experience, skills, and contact details. The public copy of the résumé in `resume.pdf` omits the graduation year. The portrait comes from [Isaac’s earlier portfolio](https://github.com/iwjung55/isaac-jung-portfolio).
- `surface.js` projects three Gaussian components onto a rotating mesh. Spread scales both standard deviations, with height normalized to the tallest point. Drag, tap, or press the arrow keys to rotate, use the die to reposition the components, or choose Reset to restore the initial view. Show points samples a weighted mixture using the area under each component, then plots the observations at ground level.
- `lab.js` generates 16 training points and 12 held-out points per round. It fits a line with ordinary least squares on the training sample and compares test RMSE with the visitor’s line. After scoring, the degree slider refits a polynomial up to degree nine. Only the training observations determine the coefficients.
- `charts.js` powers the embedded previews and full project pages. [ArbBot](arbbot.html) uses deterministic five-second synthetic quotes and the [project’s modeled costs](https://github.com/iwjung55/arb-bot/blob/1a0a60b72cbca13bc817b20998419f29151042a2/arb_bot/server.py#L260-L290).
- [Humanitarian funding gaps](funding.html) is a separate visualization created for this portfolio. The original Databricks notebook is not included. The selected plan totals and map paths are local in `assets/plans.js` and `assets/base-map.svg`.
- The OFL licenses for EB Garamond, Plus Jakarta Sans, and Caveat are in `assets/fonts/`.

## Notebook interactions

- `book.css` and `book.js` turn the cover on scroll or drag. The header counter skips to the next page. At each chapter boundary, the actual section pivots around its left edge for 300 ms to reveal the next one. Scrolling back reverses the turn. New turns cancel earlier ones and never intercept the native scroll. Reduced motion keeps all seven sections and the cover in normal flow. The cover and model share Gaussian components and contour tracing in `terrain.js`. Scroll through the introduction to flatten the mesh into a contour map, then choose a slice to plot the mixture and its components.
- `shots.js` uses the same 200 seeded pairs of standard normal errors at each aim point for comparison. Each attempt draws a fresh pair. The green, net and keeper use simplified geometry. These are illustrative simulations.
- The orange stroke in `notebook.js` follows scrolling and resizes to the six section boundaries. Reduced motion displays the completed path. The artwork is a single generated watercolor atlas in `assets/field-notes.webp`.
- Peep follows the same SVG path in `peep.js`, picks up a different prop in each section, and reacts to the demos. Pause at a chart and Peep briefly leaves the trail to balance on a peak, probability marker, regression line or shot target. Moving controls updates the perch using the same coordinates as the chart. Reduced motion keeps Peep on the trail and skips the page turns. Click or tap the chick to open Find the flock. In `flock.js`, each round uses ten points ordered by distance from the center. The first k points decide the winning class. Escape closes the game.
- Use the project tabs or arrow keys to move between all ten projects and five topic pages. Each topic opens its own mini experiments. Returning to All restores the earlier notebook state. Meridian uses an illustrative sigmoid, separate from the project's pregame model. Crosswind uses the December 17 research brief's training and validation means for a three-stock paper replay, subtracting a selectable flat cost per trade. The chart omits the older test period discussed in the text.
- AI systems brings together pesti.ai, openGym and LLM safety research. The five roles summarize a documented Claude subagent research exercise for pesti.ai. The diagram replays the design questions locally. Runtime label checks are deterministic.
- World Cup penalty metrics come from the project notebook and include post-kick information. The openGym routing, LLM puzzle, coffee curve and kart lap run locally as demonstrations. No credentials, trading clients, private source code or user datasets are needed.
- The mesh interpolates between Gaussian centers. Charts draw as they enter view, and the model game reveals test points after scoring. Reduced motion skips those animations, the walking cycle and the decorative flourishes.

## Data attribution

The funding preview adapts [OCHA FTS global requirements and funding data](https://data.humdata.org/dataset/global-requirements-and-funding-data), December 18, 2026 snapshot, under [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/). The selection uses 2025 country records with start date January 1, 2025, and type IDs 4 or 2070. Coverage is funding / requirements. Shortfall is requirements less funding in USD. The background and country paths are projected from [Natural Earth](https://www.naturalearthdata.com/) via world-atlas 110m.

The live portfolio is [iwjung55.github.io/isaac-jung-portfolio](https://iwjung55.github.io/isaac-jung-portfolio/). Legacy About, Projects, and Experience links redirect to their respective notebook sections.

Serve all HTML pages, styles, scripts, favicon, PDF, and assets directory together. No build step or private API keys are required. The original design archive is preserved in the repository and is not needed for hosting.
