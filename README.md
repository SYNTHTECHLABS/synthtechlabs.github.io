<p align="left"><a href="https://synthtechlabs.github.io/"><img src="assets/img/logo-192.png" width="84" alt="SYNTH Tech Labs"></a></p>

# synthtechlabs.github.io

Source of the SYNTH.UNIVERSE project site (https://synthtechlabs.github.io/), English and German.

- Static pages built by `scripts/build.cjs` from `data/site.json` (no dependencies, Node.js 18+).
- `node scripts/build.cjs` writes the pages, `sitemap.xml`, `robots.txt` and `404.html` into the repository root, which GitHub Pages serves.
- `node scripts/serve.cjs [port]` previews the site on `127.0.0.1`.
- `node tests/check.cjs` verifies that the build is current, that internal links resolve and that every page has title, description, one `h1`, canonical, hreflang and valid JSON-LD.
- No cookies, no tracking, no external requests. Fonts are bundled (SIL OFL, see `assets/fonts/`).

To add a project, add an entry to `data/site.json` (English and German text), run the build and the check, and commit the result.

License: Apache-2.0 for the code. The portrait in `assets/img/` and the logo are not covered by that license.
