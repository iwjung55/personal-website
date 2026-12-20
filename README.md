# Isaac Jung

An interactive portfolio for statistics and machine learning work. Open [index.html](index.html) directly or run `python3 -m http.server 8000 --bind 127.0.0.1` from this directory. The clipboard button requires a secure context. All paths are relative, including in the two case studies.

## Site files

- `index.html` contains the project summaries, experience, skills, and contact details. The supplied résumé is served unchanged as `resume.pdf`. The portrait comes from [Isaac’s earlier portfolio](https://github.com/iwjung55/isaac-jung-portfolio).
- `surface.js` projects three Gaussian components onto a rotating mesh. Spread scales both standard deviations, with height normalized to the tallest point. Drag, tap, or press the arrow keys to rotate, use the die to reposition the components, or choose Reset to restore the initial view.
- `lab.js` generates 16 training points and 12 held-out points per round. It fits a line with ordinary least squares on the training sample and compares test RMSE with the visitor’s line.
- `charts.js` powers the embedded previews and full project pages. [ArbBot](arbbot.html) uses deterministic five-second synthetic quotes and the [project’s modeled costs](https://github.com/iwjung55/arb-bot/blob/1a0a60b72cbca13bc817b20998419f29151042a2/arb_bot/server.py#L260-L290).
- [Humanitarian funding gaps](funding.html) is a separate visualization created for this portfolio. The original Databricks notebook is not included. The selected plan totals and map paths are local in `assets/plans.js` and `assets/base-map.svg`.
- The OFL licenses for EB Garamond, Plus Jakarta Sans, and Caveat are in `assets/fonts/`.

## Data attribution

The funding preview adapts [OCHA FTS global requirements and funding data](https://data.humdata.org/dataset/global-requirements-and-funding-data), December 18, 2026 snapshot, under [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/). The selection uses 2025 country records with start date January 1, 2025, and type IDs 4 or 2070. Coverage is funding / requirements. Shortfall is requirements less funding in USD. The background and country paths are projected from [Natural Earth](https://www.naturalearthdata.com/) via world-atlas 110m.

Serve all three HTML pages, styles, scripts, favicon, PDF, and assets directory together. No build step or private API keys are required. The original design archive is preserved in the repository and is not needed for hosting.
