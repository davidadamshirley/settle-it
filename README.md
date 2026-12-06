# Settle It

Turn an argument into a verdict, a chart and a short post backed by the available evidence.

[Live demo](https://davidadamshirley.github.io/settle-it/)

![screenshot](docs/screenshot.png)

## Features

Three clearly marked bundled examples open without an API key. Evidence verdicts, Chart.js bar or line charts, a numbers table, caveats and a copyable post. Responses API citations are merged with Grok's source list. Live users can also enable X search.

Inspired by the YouTube channel [Data Settles It](https://www.youtube.com/@DataSettlesIt).

## Run locally

From the repository root, run:

```sh
python3 -m http.server
```

Open <http://localhost:8000/>. GitHub Pages can serve the repository root without a build step.

## Live mode and privacy

Enter your own xAI API key and choose a model. The default is `grok-4.7`. Live search uses `POST https://api.x.ai/v1/responses` with `web_search`. The no-search option uses `POST https://api.x.ai/v1/chat/completions` and labels answers “model knowledge (cutoff May 2026), not live.”

The app sends your key and prompt directly from your browser to api.x.ai. The key is held in memory by default. **Remember on this device** stores the key in this site's browser storage. Unchecking it clears the stored copy.

## Limitations

A Grok verdict is a summary of the available evidence and can miss context. Check the linked sources and the dates and units before sharing. Sample numbers are historical and rounded where indicated. Chart.js loads from a CDN.

## Licence

MIT © 2026 David Adam Shirley. See [LICENSE](LICENSE).
