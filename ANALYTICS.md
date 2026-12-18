# Analytics

Visits are counted with [GoatCounter](https://www.goatcounter.com) (site code `hasnainali`, dashboard at https://hasnainali.goatcounter.com). No cookies, nothing stored in visitors' browsers, no personal information kept. The public explanation is `privacy.qmd`, linked from the footer.

## How counting works

- `include/analytics.html` is added to the end of every page (`include-after-body` in `_quarto.yml`). It loads `assets/js/count.js` from this site and sends one request per page view to `https://hasnainali.goatcounter.com/count`. The redirect pages for old addresses don't load it, so the page they lead to is counted instead.
- `assets/js/count.js` is GoatCounter's script, unmodified (ISC licence), copied from https://gc.zgo.at/count.js on 18 December 2026. SHA-256 `792b7abd26c1fb6ae62906833e09a301251e2641816e69e4f95aba518f3fe3f0`. It is newer than the versioned `count.v5.js` and sends the screen width only. GoatCounter keeps the `/count` endpoint compatible, so it doesn't need updating. To update it, download the file again and record the new date and hash here.
- Page paths come from each page's canonical link, so `/work.html?ref=csiro-cv` is counted as `/work.html`. The `?ref=` value is shown separately (see below).
- Clicks on links that leave the site are counted as events. `_tools/post-render.ts` gives each outbound link a `data-goatcounter-click` name: host, path and query (for example `doi.org/10.1109/THMS.2026.3678568` or `youtube.com/watch?v=lwNlD7z4Ll8&t=28m57s`). It also records the link text as the title and the page it was on as the referrer. Nothing in the page sources needs changing.
- Visits from `localhost` (a `quarto preview`) are never counted.

## Adding a `ref` tag for a CV, letter or profile

1. Choose a short, lower-case tag, for example `acme-cv`. Use one tag for each document you send.
2. Add a row to `~/website/private/ref-links.csv` with the tag, employer, document and date sent. This table stays private and must never be added to this repository.
3. Use links like `https://hasnainiitd.github.io/?ref=acme-cv` or `https://hasnainiitd.github.io/work.html?ref=acme-cv`.

GoatCounter needs no setup for this. It reads `ref` as the visit's source, so the tag appears in the dashboard's **Referrers** list in place of the referring site. (GoatCounter's separate **Campaigns** widget only fills from `utm_campaign` or `campaign` parameters, which these links don't use.) `make weekly` joins the tags to the private table.

## Ignoring your own visits on a new device

On each browser you use (Safari, Chrome and so on, on each device):

1. Open https://hasnainiitd.github.io/#toggle-goatcounter. If the page was already open, reload it.
2. A pop-up should say "GoatCounter tracking is now DISABLED in this browser". If it says ENABLED, you have switched counting back on, so open the link again.
3. To check, open https://hasnainiitd.github.io/privacy.html. It shows "This browser is set not to be counted" only in a browser you have switched off.

This stores one item, `skipgc`, in that browser's localStorage, only for you. Private windows forget it, and Safari can clear it after seven days without a visit to the site, so check the privacy page now and then. For a fixed home connection, you can also add your IP address under Settings, then Tracking, then "Ignore IPs". (The only other thing the site ever stores is a reader's light or dark choice, and only if they use the switch.)

## Removing analytics completely

1. Delete `include/analytics.html` and `assets/js/count.js`. In `_quarto.yml`, remove them from `include-after-body` and `resources`.
2. In `_tools/post-render.ts`, delete the outbound-link block (the one that adds `data-goatcounter-click`) and the `clickName` and `attr` functions.
3. Delete `privacy.qmd` and its footer link in `_quarto.yml`, or rewrite it to say that nothing is counted.
4. Render, check that `grep -r goatcounter _site` finds nothing, and publish.
5. Optionally, delete the GoatCounter site (Settings, then Delete site) and `~/website/private`.
