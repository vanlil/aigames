# AI Games

Static, English-language page that links to favourite AI-made browser games. Published with GitHub Pages.

- All content is in `games.json`. Never edit `dist/`, it is generated.
- Build: `node build.mjs`. Preview: `cd dist && python3 -m http.server 8000`.
- No dependencies, no client-side JavaScript, no external requests, no tracking. Keep it that way.
- Keep text minimal. The screenshots carry the page.

## Add a game

1. Add an entry to a category in `games.json`. Required: `id`, `name`, `genre`, `url`, `alt`. Optional: `author`, `authorUrl`. Leave the author out if it is unknown, never guess. Link to the creator's own page, not to a portal.
2. Save a real 16:9 in-game screenshot twice: `src/shots/<id>-1280.webp` (1280x720) and `src/shots/<id>-640.webp` (640x360).
3. Update the number of games in `site.title`, then build. The build fails if something is missing.

In a category with an odd number of games the first one is shown large. New categories also need a colour variable in `src/style.css` (`--<category id>`, white text must stay readable on it).
