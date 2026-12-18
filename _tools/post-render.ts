// Runs after `quarto render` (see post-render in _quarto.yml). Tidies the built HTML in _site:
// 1. Defers Quarto's classic <script src> tags so they stop blocking the first paint.
//    Everything they set up runs on DOMContentLoaded, which deferred scripts still precede.
// 2. Drops the 180 KB Bootstrap Icons font; styles/_fonts.scss draws the two icons the site uses.
// 3. Gives the old-address redirect pages a no-JavaScript fallback, a canonical link and noindex.
// 4. Removes unused Bootstrap rules (below).
// 5. Marks links that leave the site so GoatCounter counts clicks on them (see ANALYTICS.md).

import { PurgeCSS } from "npm:purgecss@7.0.2";

const outDir = Deno.env.get("QUARTO_PROJECT_OUTPUT_DIR") ?? "_site";
const siteUrl = "https://hasnainiitd.github.io";

function* htmlFiles(dir: string): Generator<string> {
  for (const entry of Deno.readDirSync(dir)) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory && entry.name !== "site_libs") yield* htmlFiles(path);
    else if (entry.isFile && entry.name.endsWith(".html")) yield path;
  }
}

// Event name for an outbound link: host, path and query, without "www." or tracking parameters
// (e.g. "openreview.net/pdf?id=..."). Links to this site get no name.
function clickName(href: string): string | null {
  let u: URL;
  try { u = new URL(href.replaceAll("&amp;", "&")); } catch { return null; }
  if (u.origin === siteUrl) return null;
  for (const k of [...u.searchParams.keys()]) if (/^(utm_|si$|feature$)/.test(k)) u.searchParams.delete(k);
  return u.hostname.replace(/^www\./, "") + u.pathname.replace(/\/$/, "") + u.search;
}
const attr = (s: string) => s.replace(/&(?![a-z]+;|#\d+;)/g, "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

for (const file of htmlFiles(outDir)) {
  let html = Deno.readTextFileSync(file);
  const before = html;

  if (html.includes("<title>Redirect</title>")) {
    if (html.includes('http-equiv="refresh"')) continue;
    const target = html.match(/var redirects = \{"":"([^"]+)"\}/)?.[1];
    if (target) {
      const absolute = new URL(target, siteUrl + "/" + file.slice(outDir.length + 1)).href;
      html = html
        .replace('<html xmlns="http://www.w3.org/1999/xhtml">', '<!DOCTYPE html>\n<html lang="en-AU" xmlns="http://www.w3.org/1999/xhtml">')
        .replace("<head>", `<head>\n  <meta charset="utf-8">\n  <meta name="robots" content="noindex">\n  <meta http-equiv="refresh" content="0; url=${target}">\n  <link rel="canonical" href="${absolute}">`)
        .replace("<body>\n</body>", `<body>\n  <p>This page has moved to <a href="${target}">${absolute}</a>.</p>\n</body>`);
    }
  } else {
    html = html.replace(/<script src="([^"]+)"><\/script>/g, '<script src="$1" defer></script>');
    html = html.replace(/<link href="[^"]*site_libs\/bootstrap\/bootstrap-icons\.css" rel="stylesheet">\n?/, "");
    // Titles: "Work | Hasnain Ali" rather than Quarto's en dash suffix, and no second name on the home page.
    html = html.replace(/(<title>|<meta (?:property|name)="(?:og|twitter):title" content=")([^<"]*) – Hasnain Ali(<\/title>|")/g,
      (_m, open, title, close) => open + (title.includes("Hasnain Ali") ? title : `${title} | Hasnain Ali`) + close);
    // Canonical address and Open Graph URL; the 404 page is kept out of search results.
    const rel = file.slice(outDir.length + 1);
    const url = `${siteUrl}/${rel === "index.html" ? "" : rel}`;
    if (!html.includes('rel="canonical"')) {
      const extra = rel === "404.html" ? '<meta name="robots" content="noindex">'
        : `<link rel="canonical" href="${url}">\n<meta property="og:url" content="${url}">\n<meta property="og:type" content="website">`;
      html = html.replace("</head>", `${extra}\n</head>`);
    }
    // Quarto gives three <link> tags each of these ids, and ids must be unique; its script now finds them by data-sheet.
    for (const id of ["quarto-bootstrap", "quarto-text-highlighting-styles"]) {
      html = html.replaceAll(`id="${id}"`, `data-sheet="${id}"`)
        .replaceAll(`link#${id}`, `link[data-sheet=${id}]`)
        .replaceAll(`sheetNode.id === "${id}"`, `sheetNode.dataset.sheet === "${id}"`);
    }
    // Footer icon links: the name goes on the link itself, and the icon is decorative.
    html = html.replace(/(<a class="nav-link" href="[^"]*")>\s*<i class="(bi bi-[a-z]+)" role="img" aria-label="([^"]+)">\s*<\/i>\s*/g,
      '$1 aria-label="$3"><i class="$2" aria-hidden="true"></i>');
    // Links that leave the site are counted as GoatCounter click events, named by destination
    // (e.g. "doi.org/10.1109/..."), with the page they were clicked on as the event's referrer.
    const page = "/" + (rel === "index.html" ? "" : rel);
    html = html.replace(/<a ([^>]*?)href="(https?:\/\/[^"]+)"([^>]*)>([\s\S]*?)<\/a>/g, (m, pre, href, post, inner) => {
      const name = clickName(href);
      if (!name || m.includes("data-goatcounter-click")) return m;
      const label = (inner.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() || (pre + post).match(/aria-label="([^"]+)"/)?.[1] || name).slice(0, 100);
      return `<a ${pre}href="${href}"${post} data-goatcounter-click="${attr(name)}" data-goatcounter-title="${attr(label)}" data-goatcounter-referrer="${page}">${inner}</a>`;
    });
    // Listing entries sit directly under the page title, so they are level-two headings.
    html = html.replace(/<h3 class="no-anchor listing-title">([\s\S]*?)<\/h3>/g, '<h2 class="no-anchor listing-title">$1</h2>');
    // Headings (the largest text on each page) wait for the serif font, so ask for it straight away.
    html = html.replace(/<link href="([^"]*)site_libs\/bootstrap\/bootstrap-[0-9a-f]+\.min\.css"/,
      (m, prefix) => `<link rel="preload" href="${prefix}site_libs/bootstrap/assets/fonts/source-serif-4-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>\n${m}`);
    // Footnote pop-up styles are not needed for the first paint.
    html = html.replace(/(<link href="[^"]*tippy\.css" rel="stylesheet">)\n?([\s\S]*)<\/body>/, "$2$1\n</body>");
    // The dark theme only blocks the first paint for readers whose system is in dark mode.
    // Quarto's toggle enables a sheet by setting rel, so it must also clear the media query.
    const enable = "const stylesheet = stylesheets[i];\n        if(stylesheet.rel !== 'stylesheet')";
    if (html.includes(enable)) {
      html = html
        .replace(enable, "const stylesheet = stylesheets[i];\n        stylesheet.media = 'all';\n        if(stylesheet.rel !== 'stylesheet')")
        .replace(/(<link [^>]*class="quarto-color-scheme quarto-color-alternate"[^>]*)>/g, '$1 media="(prefers-color-scheme: dark)">');
    }
  }

  if (html !== before) Deno.writeTextFileSync(file, html);
}

// The sitemap names the home page by its canonical address.
try {
  const sitemap = `${outDir}/sitemap.xml`;
  Deno.writeTextFileSync(sitemap, Deno.readTextFileSync(sitemap).replace(`<loc>${siteUrl}/index.html</loc>`, `<loc>${siteUrl}/</loc>`));
} catch { /* no sitemap on partial renders */ }

// Quarto's tabset script writes an empty entry to localStorage on every page view. The site has no
// tabsets, and the privacy page says nothing is stored for ordinary visitors, so it only reads now.
try {
  const tabsets = `${outDir}/site_libs/quarto-html/tabsets/tabsets.js`;
  const js = Deno.readTextFileSync(tabsets);
  const patched = js.replace(/if \(!data\) \{\s*localStorage\.setItem\("quarto-persistent-tabsets-data", "\{\}"\);\s*return \{\};/, "if (!data) {\n        return {};");
  if (patched === js && js.includes('"quarto-persistent-tabsets-data", "{}"')) throw new Error("tabsets.js patch no longer matches");
  Deno.writeTextFileSync(tabsets, patched);
} catch (e) { if (!(e instanceof Deno.errors.NotFound)) throw e; }

for (const name of ["bootstrap-icons.css", "bootstrap-icons.woff"]) {
  try { Deno.removeSync(`${outDir}/site_libs/bootstrap/${name}`); } catch { /* already gone */ }
}

// 4. Drops the Bootstrap rules no page uses (about 85% of the file), so the stylesheet that blocks
//    the first paint is small. Classes added at runtime are kept by also scanning Quarto's scripts.
const jsFiles = (dir: string): string[] => [...Deno.readDirSync(dir)].flatMap((e) =>
  e.isDirectory ? jsFiles(`${dir}/${e.name}`) : e.name.endsWith(".js") ? [`${dir}/${e.name}`] : []);
const bootstrapDir = `${outDir}/site_libs/bootstrap`;
const sheets = [...Deno.readDirSync(bootstrapDir)].filter((e) => e.name.endsWith(".min.css")).map((e) => `${bootstrapDir}/${e.name}`);
const result = await new PurgeCSS().purge({
  content: [...htmlFiles(outDir), ...jsFiles(`${outDir}/site_libs`), "include/head.html", "include/after.html"],
  css: sheets,
  safelist: {
    standard: [/^quarto-(?!dashboard|notebook)/, /^tippy/, /^headroom/, /show/, /collaps/, /active/, /^js$/, /^in$/, /^no-reveal$/, /notransition/, /alternate/, /^top-right$/],
    greedy: [/quarto-dark/, /quarto-light/, /quarto-color-scheme/, /tippy/],
  },
  keyframes: true,
  fontFace: true,
  variables: true,
});
for (const { file, css } of result) if (file) Deno.writeTextFileSync(file, css);
