# AI Games

Static, English-language page that links to favourite AI-made browser games. Published with GitHub Pages.

- All content is in `games.json`. Never edit `dist/`, it is generated.
- Build: `node build.mjs`. Preview: `cd dist && python3 -m http.server 8000`.
- No dependencies, no client-side JavaScript, no external requests, no tracking. Keep it that way.
- Keep text minimal. The screenshots carry the page.

## Add a game

1. Add an entry to a category in `games.json`. Required: `id`, `name`, `genre`, `url`, `alt`. Optional: `author`, `authorUrl`. Leave the author out if it is unknown, never guess. Link to the creator's own page, not to a portal.
2. Save a real 16:9 in-game screenshot twice: `src/shots/<id>-1280.webp` (1280x720) and `src/shots/<id>-640.webp` (640x360).
3. Build. It fails if something is missing.

## On every update

Make sure all listed games are still online. `node build.mjs` requests each URL and stops on a 404 or 410. Not getting a 404 is enough, the games don't need to be run. If one is gone, look for its new address, otherwise ask before removing it. Warnings (blocked or slow sites) don't stop the build.

Don't put the number of games in the page title.

## Layout

The slanted pictures in the header (desktop only) are set in `slices` in `games.json`: game id, zoom in percent of the header height, and the visible part (x, y in percent). Pick parts without text. If a game is removed, replace its slice too.

`layout()` in `build.mjs` picks the card sizes so that every row is full. In most categories with five or more games the first one is shown larger, so put the strongest game first. New categories also need a colour variable in `src/style.css` (`--<category id>`, white text must stay readable on it).
