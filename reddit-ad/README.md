# Reddit ad for /consciousness

The chosen ad is in `final/`:
- `conscious-*.png`: the "Select all squares that are conscious" captcha in each Reddit image size, plus a 400×300 thumbnail.
- `researchhub-logo-512.png`: the profile image.
- `SETUP.md`: the campaign settings, headline and link to paste into Reddit Ads Manager.

`round-1/` to `round-11/` hold the concepts explored before the pick. Each round has a `side-by-side.png` sheet and a `phone-feed.png` mock.

`src/` has the HTML sources and the Playwright scripts that render them:
- `export.cjs` renders `c1-final.html` at every size.
- `render.cjs` renders one concept at 1080×1350.
- `feed.cjs` draws the phone feed.

Both scripts expect Playwright at a local path, so update the `require` path before running them.
