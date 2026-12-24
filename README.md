# Asrat Broadcast Services (ABS) website

Live site: https://aschalewat.github.io/abs-website/

This repository was split out of `aschalewat/software-dev-ai-agent` with its git history. The old Pages URL (`aschalewat.github.io/software-dev-ai-agent/`) is no longer used.

Plain HTML/CSS/JS at the repo root. Serve locally: `python3 -m http.server 8000`.

`scripts/update-feeds.py` (run every 3 hours by `.github/workflows/update-feeds.yml`) writes
`data/videos.json` (latest 6 videos from the YouTube channel RSS feed) and
`data/news.json` (top 10 Ethiopia stories from Google News RSS, with short summaries
taken from the feed snippets). No API keys are needed.

To publish: enable GitHub Pages with source "GitHub Actions". `.github/workflows/static.yml` deploys the repo root on every push to `main`; the feed workflow triggers it after each data update.

## Donations (Stripe Payment Links)

The Donations section uses Stripe Payment Links, so no server or secret key is needed. The repo only holds public link URLs in `js/donate-config.js`. Never commit `sk_`/`rk_` keys.

Setup (site owner):
1. Create or sign in to a Stripe account and complete activation.
2. In the Dashboard go to Payment Links, then create one link per preset amount (one-time, fixed price, for example a product named "Donation"). Optionally create one more link with "Customers choose what to pay" for custom amounts.
3. For each link, under After payment choose "Don't show confirmation page" and redirect to `https://<your-site>/?donation=thanks#donate` (your GitHub Pages URL, `https://aschalewat.github.io/abs-website/`). The site then shows the thank-you message.
4. Paste each `https://buy.stripe.com/...` URL into `js/donate-config.js` (`presets[].link` and `customAmountLink`). Edit amounts and labels as needed. Empty entries are hidden; if all are empty, a "not enabled yet" note is shown.
5. Commit to `main` to deploy. Test first with Stripe test mode links (card 4242 4242 4242 4242).

Only `buy.stripe.com` and `donate.stripe.com` HTTPS URLs are accepted by the page.
