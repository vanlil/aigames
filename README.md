# AI Games

**▶ [vanlil.github.io/aigames](https://vanlil.github.io/aigames/)**

[![The AI Games website: five-star AI browser games, hand-picked favourites](docs/ai-games-website.jpg)](https://vanlil.github.io/aigames/)

Hand-picked browser games and 3D worlds made with AI.

## Publish

1. Push this folder to the `main` branch of a GitHub repository named `aigames`.
2. In the repository, open Settings > Pages and set Source to "GitHub Actions".
3. If the first run failed because Pages was still off, start it again under Actions.

Every push to `main` publishes the site. The workflow fills in the site address, so nothing has to be configured, also with a custom domain.

## Build locally

    node build.mjs
    cd dist && python3 -m http.server 8000

Fonts: Anton and Fira Sans, SIL Open Font License (see `src/fonts`). Games and screenshots belong to their creators.
