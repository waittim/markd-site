# Mark'd Website

Marketing site for Mark'd — a private life library for iOS. Static HTML/CSS/JS, served via GitHub Pages at [mark-d.com](https://mark-d.com).

## Features

- Light / dark theme: follows the system by default, footer button cycles System / Light / Dark
- English, Simplified Chinese, Traditional Chinese, Japanese, and Korean (`en` / `zh` / `zh-TW` / `ja` / `ko`), each with its own static pages (`/`, `/zh/`, `/zh-tw/`, `/ja/`, `/ko/`) and hreflang
- Responsive layout for mobile and desktop
- Shared navbar / footer components
- Blocking head script for theme and language, then one deferred JS bundle
- No framework; vanilla HTML, CSS, and JavaScript

## Project Structure

```
markd-site/
├── index.html                 # Landing page
├── about.html                 # About page
├── privacy.html               # Privacy policy
├── zh/                        # Simplified Chinese pages (generated; do not edit)
├── zh-tw/                     # Traditional Chinese pages (generated; do not edit)
├── ja/                        # Japanese pages (generated; do not edit)
├── ko/                        # Korean pages (generated; do not edit)
├── sitemap.xml                # All 15 URLs with hreflang alternates
├── CNAME                      # Custom domain (mark-d.com)
├── PRODUCT.md                 # Product brief
├── DESIGN.md                  # Design notes
├── start-server.sh            # Local Python HTTP server helper
├── start-server.command       # macOS double-click launcher
├── scripts/
│   ├── build-js.sh            # Concatenate JS modules into markd.bundle.js
│   ├── build-locales.mjs      # Generate zh/ and zh-tw/ pages from the English pages + translations.js
│   └── optimize-images.py     # Generate WebP variants (requires Pillow)
└── assets/
    ├── css/
    │   └── style.css          # All site styles and design tokens
    ├── js/
    │   ├── boot.js            # Sync head script: theme, language, CJK font
    │   ├── markd.bundle.js    # Built bundle (loaded by pages; do not edit by hand)
    │   ├── theme.js
    │   ├── i18n.js
    │   ├── translations.js
    │   ├── main.js
    │   └── components/
    │       ├── inapp-browser.js
    │       ├── navbar.js
    │       ├── footer.js
    │       └── index.js
    └── images/                # App icons, 720px screenshots (PNG + WebP), og-image.jpg (1200×630 share card)
```

## Design Tokens

Defined in `assets/css/style.css`.

**Light**

| Token | Value |
| --- | --- |
| Primary BG | `#F2F2F7` |
| Secondary BG | `#FFFFFF` |
| Text Primary | `#1D1D1F` |
| Accent | `#2B62D9` |

**Dark**

| Token | Value |
| --- | --- |
| Primary BG | `#0B0B0D` |
| Secondary BG | `#161618` |
| Text Primary | `#F5F5F7` |
| Accent | `#7AA4FF` |

**Typography**

- UI: `-apple-system`, BlinkMacSystemFont, SF Pro Text, Noto Sans SC (loaded when language is Chinese), Segoe UI
- Display headings use system display weight via `.sf-display` (font-weight 700)
- Sizes use responsive `clamp()` where needed

## Pages

### `index.html`

Landing page: hero with phone mockup, features, philosophy, App Store CTA, footer.

### `about.html`

Mission, values, how it works, team, contact (`support@mark-d.com`).

### `privacy.html`

Privacy policy: data collection, usage, security, user rights, contact.

## JavaScript

Pages load one blocking head script and one deferred bundle:

```html
<script src="assets/js/boot.js"></script>
<script defer src="assets/js/markd.bundle.js"></script>
```

`boot.js` sets theme and language before first paint (bump the `?v=` on both script tags when you change them). Edit source modules under `assets/js/`, then rebuild the bundle:

```bash
./scripts/build-js.sh
```

Bundle order (from `scripts/build-js.sh`):

1. `components/inapp-browser.js`
2. `theme.js`
3. `components/navbar.js`
4. `components/footer.js`
5. `components/index.js`
6. `translations.js`
7. `i18n.js`
8. `main.js`

## Languages

The English pages at the root are the source. `scripts/build-locales.mjs` writes the localized pages from them:

- Text: every `data-i18n`, `data-i18n-aria-label`, and `data-i18n-alt` key is filled from `translations.js`, so search engines get localized HTML without running JS.
- Head: title, description, share card, `og:locale`, and JSON-LD come from `translations[lang].meta`; canonical points to the page itself, and the hreflang block is copied from the English page (the script stops if a language is missing from it).
- Paths: `<html data-locale="zh" data-root="../">` tells `boot.js` and the navbar where the site root is.

The URL decides the language. On an English page, `boot.js` sends a Chinese, Japanese, or Korean browser (or a saved manual choice) to `/zh/`, `/zh-tw/`, `/ja/`, or `/ko/`; the language switcher saves the choice and goes to the same page in the other language. Localized pages never redirect.

After editing an English page or `translations.js`:

```bash
./scripts/build-js.sh
node scripts/build-locales.mjs
```

`node scripts/build-locales.mjs --check` exits non-zero if a generated page is out of date. Share images for each language are `assets/images/og-image.jpg`, `og-image-zh.jpg`, `og-image-zh-tw.jpg`, `og-image-ja.jpg`, and `og-image-ko.jpg`.

To add a language: add its strings to `translations.js`, its entry to `LOCALES` in `build-locales.mjs` and to the language tables in `boot.js`, its hreflang line to the three English pages and `sitemap.xml`, then run both build commands.

## Local Development

Prefer a local HTTP server so relative asset paths resolve correctly.

### Python (recommended)

```bash
cd /path/to/markd-site
python3 -m http.server 8000
```

Or:

```bash
./start-server.sh
```

On macOS you can also double-click `start-server.command`.

Open http://localhost:8000

Stop with `Ctrl + C`.

### Node.js (optional)

```bash
npx --yes http-server -p 8000
```

There is no `package.json` in this repo; `npm run dev` will not work.

### Opening `index.html` directly

Possible, but some browsers may block or mis-resolve paths. Use a local server if assets fail to load.

## Image Optimization

Resize the product screenshots to 720px wide (2x the largest 360 CSS px display) and write WebP plus a PNG fallback. Drop new full-resolution exports in as `*-720.png`, run the script, then bump the `?v=` query on the `<img>` tags:

```bash
pip3 install pillow
python3 scripts/optimize-images.py
```

## Deployment

### GitHub Pages

1. Push to `main`
2. Enable GitHub Pages with `main` as the source
3. Custom domain is set in `CNAME` to `mark-d.com`
4. Point DNS to GitHub Pages as documented by GitHub

Site: https://mark-d.com

## Browser Support

- Current Chrome, Firefox, Safari, Edge
- iOS Safari 12+
- Android Chrome 80+

## Notes

- All styles live in `assets/css/style.css` (no Tailwind in production pages)
- Icons used by the page are inline SVG
- Chinese pages load Noto Sans SC; Traditional Chinese loads Noto Sans TC
- See `PRODUCT.md` and `DESIGN.md` for product and design context
