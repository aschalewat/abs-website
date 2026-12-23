# ABS website (static)

Plain HTML/CSS/JS in `site/`. Serve locally: `python3 -m http.server -d site 8000`.

`scripts/update-feeds.py` (run every 3 hours by `.github/workflows/update-feeds.yml`) writes
`site/data/videos.json` (latest 6 videos from the YouTube channel RSS feed) and
`site/data/news.json` (top 10 Ethiopia stories from Google News RSS, with short summaries
taken from the feed snippets). No API keys are needed.

To publish: enable GitHub Pages with source "GitHub Actions". `.github/workflows/static.yml` deploys the `site/` folder on every push to `main`; the feed workflow triggers it after each data update.
