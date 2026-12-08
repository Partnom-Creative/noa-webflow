# noa — Design System

The single source of truth for class names on the noa Webflow site.
**Before creating any class, check this file. If the style you need is here, use that class. If it isn't, add it here first, then create it in Webflow.**

Last updated: 2026-12-08

---

## 1. The rules

1. **One look = one class.** Body text is always `body-md` (or `body-lg` / `body-sm`). Never `p-body`, `hs_body`, `cg_col_desc`, etc.
2. **Typography classes only set type**: font family, size, line height, letter spacing, weight, text transform. Nothing else.
3. **Type class first, layout as a combo.** Webflow only lets a second class sit on an element as a combo of the first. So an element is `heading-1` + combo `hero_title`, where the combo holds **only** layout (max-width, margin, position, white-space) and never font-size, line-height, font-family, weight or letter-spacing. If the section has no layout needs, use the type class alone. Section names stay in the combo so the site's JS can still find them (e.g. `.cg_label_text`).
4. **Class ≠ tag.** The tag (`h1`–`h6`, `p`) is for SEO and structure; the class is for the look. One `h1` per page. A section title can be an `<h2>` with the class `heading-3` if that's the look you want.
5. **Bolder version = combo class `is-emphasized`** (e.g. `body-md is-emphasized`). Never a new class.
6. **Colour comes from variables**, never hex values. Default text colour is `font/primary`.
7. **Naming:** typography and utility classes are lowercase with hyphens (`heading-1`, `body-md`). Section / component classes keep the existing pattern: a short prefix + underscore (`cg_`, `hs_`, `gp_`). States use `is-` (`is-expanded`, `is-emphasized`).

---

## 2. Typography scale

Source: the Figma text styles (`noa-text-styles.js`), with one change decided on 2026-12-08: **only two font families**.
- **Neue Haas Grotesk** for every title and all body text (Display cut for headings, Text cut for titles/body). Roobert is not used.
- **Geist Mono** for eyebrows and labels. GT America Mono is not used.

Eyebrows (the small uppercase line above a title) are `label-sm` / `label-md`.
Sizes in px are desktop.

| Class | Figma style | Use for | Font | Weight (base / emph.) | Size / line height | Tracking |
|---|---|---|---|---|---|---|
| `heading-1` | Display/Large | Hero statement, one per page | NHG Display | 400 / 500 | 96 / 96 | -4% (-0.04em) |
| `heading-2` | Display/Medium | Big section statements | NHG Display | 400 / 500 | 64 / 68 | -4% |
| `heading-3` | Display/Small | Section titles | NHG Display | 400 / 500 | 45 / 52 | -3% |
| `heading-4` | Headline/Large | Sub-headlines, intro statements | NHG Display | 400 / 500 | 32 / 40 | -3% |
| `heading-5` | Headline/Medium | Sub-headlines | NHG Display | 400 / 500 | 28 / 36 | -3% |
| `heading-6` | Headline/Small | Small sub-headlines | NHG Display | 400 / 500 | 24 / 32 | -3% |
| `title-lg` | Title/Large | Card and block titles | NHG Display | 400 / 500 | 22 / 28 | -1% |
| `title-md` | Title/Medium | Card titles | NHG Text | 500 / 700 | 16 / 24 | 0 |
| `title-sm` | Title/Small | Small card titles | NHG Text | 500 / 700 | 14 / 20 | 0 |
| `body-lg` | Body/Large | Intro paragraphs, lead text | NHG Text | 400 / 500 | 16 / 24 | 0 |
| `body-md` | Body/Medium | **Default body text** | NHG Text | 400 / 500 | 14 / 20 | 0 |
| `body-sm` | Body/Small | Captions, fine print | NHG Text | 400 / 500 | 12 / 16 | 0 |
| `label-lg` | Label/Large | Eyebrows, buttons | Geist Mono, UPPERCASE | 400 / 500 | 16 / 20 | +2% (0.02em) |
| `label-md` | Label/Medium | Eyebrows, tags, data | Geist Mono, UPPERCASE | 400 / 500 | 14 / 20 | +2% |
| `label-sm` | Label/Small | Meta, counters, small UI | Geist Mono, UPPERCASE | 400 / 500 | 12 / 16 | +2% |

Letter spacing follows Figma exactly, including -4% on `heading-1`/`heading-2` (confirmed 2026-12-08 after seeing it live). Don't loosen it per section.

All type classes set `margin-top: 0; margin-bottom: 0` so spacing is controlled by the layout, using the spacing variables.

### Responsive sizes (proposed, not yet in Figma)

Only the display and headline sizes shrink. Body, title and label stay the same on every device.

| Class | Desktop | Tablet (≤991) | Mobile (≤767) |
|---|---|---|---|
| `heading-1` | 96 / 96 | 72 / 72 | 48 / 52 |
| `heading-2` | 64 / 68 | 52 / 56 | 40 / 44 |
| `heading-3` | 45 / 52 | 40 / 46 | 32 / 38 |
| `heading-4` | 32 / 40 | 28 / 36 | 26 / 32 |
| `heading-5` | 28 / 36 | 26 / 32 | 24 / 30 |
| `heading-6` | 24 / 32 | 22 / 30 | 20 / 28 |

### Fonts: CSS names

Webflow classes must use the name the browser loads, never the Figma name.

| Used for | CSS `font-family` | Loaded from | Weights loaded today |
|---|---|---|---|
| Headings (`heading-*`, `title-lg`) | `neue-haas-grotesk-display` | Adobe Fonts kit `rbu2tay` | 500 only. **Add Regular (400) to the kit**, otherwise 400 shows as 500 |
| Titles and body (`title-md/sm`, `body-*`) | `neue-haas-grotesk-text` | Adobe Fonts kit `rbu2tay` | 400, 500, 700 |
| Eyebrows and labels (`label-*`) | `Geist Mono` | Google Fonts (Webflow site settings) | 400. **Add 500** for `is-emphasized` labels |

Never use: "Neue Haas Grotesk Display Pro", "Neue Haas Grotesk Text Pro", "GT America Mono", Roobert, Arial, Helvetica Neue.

### Base (`body` tag)

The `body` tag should carry the `body-md` defaults (Neue Haas Grotesk Text Pro, 14/20, colour `font/primary`), so any unstyled text already looks right.
Right now it is Arial, 1vw, #333 (Webflow default) and needs updating.

---

## 3. Colour variables (Webflow collection "Colour")

Use the semantic ones (`font/…`, `surface/…`) in classes. The raw palette is only referenced by them.

**Text**

| Variable | Value |
|---|---|
| `font/primary` | obsidian `#181c16` |
| `font/secondary` | moss `#4c5746` |
| `font/tertiary` | lichen `#7f8a79` |
| `font/inverse` | neutral `#f9f9f3` |

**Surfaces**

| Variable | Value |
|---|---|
| `surface/page` | chalk `#f9faf7` |
| `surface/neutral` | neutral `#f9f9f3` |
| `surface/muted` | mist `#d5d9d3` |
| `surface/accent` | signal `#dbe6d5` |
| `surface/brand` | forest `#3f473a` |
| `surface/inverse` | obsidian `#181c16` |

**Palette:** neutral `#f9f9f3`, chalk `#f9faf7`, signal `#dbe6d5`, mist `#d5d9d3`, sage `#bdc6b8`, lichen `#7f8a79`, moss `#4c5746`, forest `#3f473a`, obsidian `#181c16`.

In bundle CSS: `var(--_colour---font--primary)`, `var(--_colour---surface--page)`, etc.

---

## 4. Spacing variables (Webflow collection "Spacing")

| Name | px | | Name | px |
|---|---|---|---|---|
| `spacing/none` | 0 | | `spacing/xl` | 32 |
| `spacing/3xs` | 2 | | `spacing/2xl` | 48 |
| `spacing/2xs` | 4 | | `spacing/3xl` | 64 |
| `spacing/xs` | 8 | | `spacing/4xl` | 96 |
| `spacing/sm` | 12 | | `spacing/5xl` | 128 |
| `spacing/md` | 16 | | `spacing/6xl` | 160 |
| `spacing/lg` | 24 | | `spacing/7xl` | 200 |

(Raw steps 20, 40, 80 also exist as `spacing/20`, `spacing/40`, `spacing/80`.)
In bundle CSS: `var(--_spacing---spacing--md)`.

---

## 5. Audit: what Webflow uses today (2026-12-08)

The site has **one page (Home)**. Checked in the Designer (all styles and every text element) and on the live staging site (fonts the browser actually loaded).

### 5a. Fonts: what visitors actually see

The Adobe Fonts kit loads `neue-haas-grotesk-display` 500 and `neue-haas-grotesk-text` 400/500/700. Google Fonts loads `Geist Mono` 400. Nothing else.
Classes that ask for the Figma names (`"Neue Haas Grotesk Display Pro"`, `"Neue Haas Grotesk Text Pro"`, `"GT America Mono"`) **don't match any loaded font**, so visitors get Arial / Courier New / the browser default. It probably looks right on your machine only because the fonts are installed locally.

| Class | Asks for | Visitors get |
|---|---|---|
| `hero_title` (h1) | inherits "Neue Haas Grotesk Display Pro" from `hero_content` | browser default serif/sans |
| `hero_meta_label`, `hero_meta_value` | same | same |
| `hs_body` | "Neue Haas Grotesk Display Pro" | Arial → **fixed** |
| `nav-link`, `nav-contact` | "Neue Haas Grotesk Text Pro" | Arial → **fixed: neue-haas-grotesk-text** |
| `nav-ticker-label`, `cg_label`, `gp_count` | "GT America Mono" | Courier New → **fixed: Geist Mono** |
| `cg_label_text` | Geist Mono (Webflow) / GT America Mono (bundle CSS wins) | Courier New |
| `cg_col_lead`, `cg_col_desc` | nothing set | Arial, 1vw (~10px) from the `body` tag |
| `h2_title`, `p-body` | `neue-haas-grotesk-display` | correct font, but asks for 400 and only 500 exists, so it shows 500 |

### 5b. Text classes in use, and what replaces them

| Element (tag) | Class now | Type set now | Use instead | Keep on the old class |
|---|---|---|---|---|
| Hero title (h1) | `hero_title` | 96 / 1.05, 400, -1%; 72 / 56 / 44 on smaller screens | `heading-1` | max-width |
| Hero meta label ×4 (p) | `hero_meta_label` | 18 / 1, white 60% | `body-lg` (decided) | colour |
| Hero meta value ×4 (p) | `hero_meta_value` | 22 / 1 | `title-lg` | — |
| Shrink-hero heading (h2) | `h2_title` | 48 / 1.05, 400; 34 on mobile | `heading-2` (decided) | max-width |
| Shrink-hero body (p) | `hs_body` | 18 / 1.25, -1%; 14 on mobile | `body-lg` | max-width, margin-top |
| Column labels ×8 (div) | `cg_label_text` | Geist Mono | `label-sm` | white-space |
| Column lead ×4 (p) | `cg_col_lead` | nothing (hidden data) | `title-md` | margin |
| Column desc ×4 (p) | `cg_col_desc` | nothing (hidden data) | `body-md` | margin |
| A text block (div) | `p-body` | font only | `body-md` | — (delete `p-body`) |
| Nav links ×5 (div) | `nav-link` | 14 / 1, NHG Text 400 | `body-md` | padding, flex, nowrap |
| Nav contact (link) | `nav-contact` | 14 / 16.5, NHG Text 400 | `body-md` | padding, colours |
| Nav ticker ×12 (div) | `nav-ticker-label` | 12 / 16, mono, uppercase, -0.28px | `label-sm` | nowrap |
| Loader counter | `gp_count` | 120px mono | one-off, keep as is | everything |
| Column gallery big headline (bundle CSS) | `cg_headline` | clamp(40–104px), 500, -3.5% | `heading-1 is-emphasized` | position, max-width |
| Panel title / kicker / tagline (bundle CSS) | `cg_title`, `cg_kicker`, `cg_tagline` | clamp sizes | `heading-2` / `heading-6` / `body-lg` | layout |

### 5c. Leftovers to delete (not on the page any more)

`sphere-*` (13 classes from the old Slater hero), `hero-text`, `Body` (`.body` class, only sets the background; the `body` tag should do that).

### 5d. Hard-coded colours to swap for variables

`#181c16` → `font/primary` (in `h2_title`, `hs_body`, `hs_text`), `#141313` → `font/primary` (nav), `#f9faf7` → `surface/page` / `font/inverse` (`hero_content`), `#3F4A3C` → `colour/forest` (`gp_count`, close to `#3f473a`).

---

### 5e. Moved so far (2026-12-08, in the Designer, not yet published)

| Element | Now |
|---|---|
| Hero title (h1) | `heading-1` + `hero_title` (max-width 6.2em) |
| Hero meta labels ×4 | `body-lg` + `hero_meta_label` (colour white 60%) |
| Hero meta values ×4 | `title-lg` |
| Shrink-hero heading (h2) | `heading-2` + `h2_title` (max-width 8.7em) |
| Shrink-hero body | `body-lg` + `hs_body` (max-width, margin-top) |
| Old `p-body` text block | `body-md` |
| Nav ticker labels ×12 | `label-sm` + `nav-ticker-label` (nowrap) |
| Column labels ×7 | `label-sm` + `cg_label_text` (display, nowrap) |
| `body` tag | NHG Text 14/20, colour `font/primary` |
| `hero_content` | broken font name removed |
| Portfolio Highlights (edge carousel, new) | `heading-2` + `ec_title`, `heading-6` + `ec_intro`, item name `heading-4` + `ec_name`, description `body-lg` + `ec_desc` (colour `font/secondary`), button `label-md` + `ec_btn` |

Not moved yet: `nav-link` / `nav-contact` (line-height 1 is what keeps the nav bar its height; moving to `body-md` 20px needs a visual check), `cg_col_lead` / `cg_col_desc` (hidden data the JS reads, no visible type).
Bundle CSS: `src/pages/home/column-gallery.css` `--cg-mono` changed to Geist Mono locally (2026-12-08), **not released yet**. It still sets its own type on `.cg_label_text`, `.cg_headline`, `.cg_title`, etc. Moving those to the scale needs a later code change.

## 6. Decisions needed

1. ~~Fonts~~ **Decided 2026-12-08:** Neue Haas Grotesk for titles and body, Geist Mono for eyebrows/labels. Still to do: add NHG Display Regular (400) to the Adobe kit and Geist Mono 500 in Webflow's Google Fonts settings.
2. ~~`h2_title`~~ **Decided 2026-12-08:** `heading-2` (64px; was 48px).
3. ~~`hero_meta_label`~~ **Decided 2026-12-08:** plain text, `body-lg` (16px; was 18px).
4. **Responsive heading sizes** from section 2 are now built into the classes. `hero_title` used to go 96 → 72 → 56 → 44; `heading-1` now goes 96 → 72 → 48. Adjust if needed.
