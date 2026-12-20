# Isaac Jung

A static portfolio built from the Paper & Grid design in the original ZIP. The archive is preserved as a reference. No build, API key, or third-party runtime is required.

Open `index.html` directly or run `python3 -m http.server 8000 --bind 127.0.0.1` in this directory. The clipboard button requires localhost or HTTPS. All asset paths are relative so the site also works under a GitHub Pages project path.

## Editing

- Edit the profile, project articles, roles, dates, and contact links in `index.html`. Dates indicate when roles began.
- Replace `resume.pdf` or `assets/isaac.jpg` in place. The portrait, résumé, and biographical details come from [Isaac’s public portfolio](https://github.com/iwjung55/isaac-jung-portfolio/tree/bdfadd2233e05f5af0fe490bfac8e18476e3b8b6).
- Adjust typography and colors in `styles.css`. The local Latin subsets of EB Garamond and Plus Jakarta Sans are distributed by Fontsource. Their OFL licenses are in `assets/fonts/`.
- `portfolio.js` enhances the native disclosures with project dialogs, layout controls, mobile navigation, and email copying. Project artwork illustrates concepts and does not represent measured results.
- `surface.js` draws a Gaussian mixture. Drag horizontally, tap a side, or use the arrow keys to rotate. Press 0 to reset. The static WebP is the fallback without JavaScript.

To host the portfolio, serve the HTML, CSS, JavaScript, favicon, PDF, and assets folder together. The original ZIP is not needed by the site.
