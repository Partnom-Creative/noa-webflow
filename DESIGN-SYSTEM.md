# noa: Design System (Lumos, adapted)

The single source of truth for class and variable names on the noa Webflow site.
**Before creating any class, check this file. If the style you need is here, use that class. If it isn't, add it here first, then create it in Webflow.**

We follow [Lumos](https://github.com/lumosframework/skill) by Timothy Ricks for **naming and structure**, adapted to the way noa is already designed. Nothing was changed visually when we switched: every rename was checked element by element against the live page before and after.

Last updated: 2026-12-27 (Stories page: list of all stories, Story type field)

---

## 1. The rules

1. **Component classes are `component_element`** with underscores: `nav_link`, `hero_title`, `cg_col_desc`. Hyphens only inside a multi-word part (`nav_ticker_label`, `hero_statement_text`). Max three underscores.
2. **`_wrap` starts a component** (`nav_wrap`, `hero_wrap`, `cg_wrap`, `ec_wrap`, `fv_wrap`). The page's sections sit inside `page_main`.
3. **Global styles are utilities with the `u-` prefix** (`u-text-style-h2`, `u-site-padding`). Section-specific styles are never utilities.
4. **Combo classes are `is-*`** and always scoped to a component (`nav_ticker_fade is-right`, `hero_stage is-full-height`). State is `is-active` (plus the existing JS states, see section 7).
5. **One look = one text style class.** Body text is always `u-text-style-main` (or `-large` / `-small`). The component class adds only layout (max-width, margin, position, white-space, colour), never font size, line height, family, weight or tracking.
6. **Class ≠ tag.** The tag (`h1`–`h6`, `p`) is for SEO; the class is the look. One `h1` per page.
7. **Values come from variables**, never hex or loose px, unless it's an edge case (section 6).
8. **Edge cases are not Lumos.** If something doesn't fit the system, don't bend a Lumos class or variable to make it fit. Give it its own component class and note it in section 6.

### Class order in Webflow

Lumos writes the component class first (`hero_title u-text-style-h1`). Our existing elements have the text style first (`u-text-style-h1` + combo `hero_title`) because that's how they were built. Both produce the same CSS. **New elements use the Lumos order**: component class first, utility second.

---

## 2. Section structure

The edge-of-screen padding is **16px** (`--site--margin`). That is the noa rule, and it's kept. Rare exceptions (full-bleed media, the nav ticker) are edge cases.

For new sections:

```
section   [name]_wrap
  div     [name]_contain  u-site-padding
    div   [name]_layout
```

`u-site-padding` = `padding-left/right: var(--site--margin)` (16px). Vertical section spacing uses the `section-space/*` variables, on the `_wrap`.

Lumos' own `u-section` / `u-container` (fluid widths, container queries, rem sizes) are **not used yet**: they would change how existing sections size. We'll add them only when a new section needs them, set to our values.

---

## 3. Typography (`u-text-style-*`)

Two families only: **Neue Haas Grotesk** (Display cut for headings, Text cut for body) and **Geist Mono** (labels, eyebrows).
Lumos names for the core scale; `title-*` and `label-*` are noa additions to the same utility family.
Sizes are desktop; the headings shrink on tablet and mobile as built in Webflow.

| Class | Was | Use for | Font | Weight | Size / line height | Tracking |
|---|---|---|---|---|---|---|
| `u-text-style-display-xlarge` | — | Company name over the company hero | NHG Display | 400 | 160 / 1 (120 tablet, 80 mobile landscape, 60 mobile) | -0.02em |
| `u-text-style-display-large` | — | Big link rows (company page "Why we invested" etc.) | NHG Display | 400 | 112 / 1 (84, 56, 40) | -0.02em |
| `u-text-style-display-medium` | — | Names on image cards (Other Investments), pitch headline over the footer scene | NHG Display | 400 | 48 / 1.1 (40, 32) | -0.01em |
| `u-text-style-h1` | `heading-1` | Hero statement, one per page | NHG Display | 400 | 96 / 96 | -0.04em |
| `u-text-style-h2` | `heading-2` | Big section statements | NHG Display | 400 | 64 / 68 | -0.04em |
| `u-text-style-h3` | `heading-3` | Section titles | NHG Display | 400 | 45 / 52 | -0.03em |
| `u-text-style-display` | — | Hero heading halves ("Backing tech" / "that matters") | NHG Display | 400 | 36 / 1.15 (28 on mobile) | 0 |
| `u-text-style-h4` | `heading-4` | Sub-headlines, intros | NHG Display | 400 | 32 / 40 | -0.03em |
| `u-text-style-h5` | `heading-5` | Sub-headlines, quotes | NHG Display | 400 | 28 / 36 | -0.03em |
| `u-text-style-h6` | `heading-6` | Small sub-headlines | NHG Display | 400 | 24 / 32 | -0.03em |
| `u-text-style-title-large` | `title-lg` | Card and block titles | NHG Display | 400 | 22 / 1 | -0.01em |
| `u-text-style-title-medium` | — | Small block titles ("Portfolio Info") | NHG Display | 400 | 20 / 1.2 | 0 |
| `u-text-style-title-main` | `title-md` | Card titles | NHG Text | 500 | 16 / 24 | 0 |
| `u-text-style-title-small` | `title-sm` | Small card titles | NHG Text | 500 | 14 / 20 | 0 |
| `u-text-style-large` | `body-lg` | Lead text | NHG Text | 400 | 16 / 24 | 0 |
| `u-text-style-main` | `body-md` | **Default body text** | NHG Text | 400 | 14 / 20 | 0 |
| `u-text-style-small` | `body-sm` | Small mono captions (see note) | Geist Mono, UPPERCASE | 400 | 14 / 16 | 1px |
| `u-text-style-label-large` | `label-lg` | Eyebrows, buttons | Geist Mono, UPPERCASE | 400 | 16 / 20 | 0.02em |
| `u-text-style-label-main` | `label-md` | Eyebrows, tags | Geist Mono, UPPERCASE | 400 | 14 / 20 | 0.02em |
| `u-text-style-label-small` | `label-sm` | Meta, counters | Geist Mono, UPPERCASE | 400 | 12 / 16 | 0.02em |

Bolder version: combo `is-emphasized` (e.g. `u-text-style-main is-emphasized`), never a new class.

Note: `u-text-style-small` is currently styled as a mono caption (it was changed in Webflow and is used five times in the founders video section). It doesn't match the old plan of NHG Text 12/16. Kept as is so nothing moves; decide later whether it should become a label style.

### Fonts: CSS names

| Used for | CSS `font-family` | Loaded from |
|---|---|---|
| Headings, `title-large` | `neue-haas-grotesk-display` | Adobe Fonts kit `rbu2tay` (500 only; **add 400**) |
| Body, `title-main/small` | `neue-haas-grotesk-text` | Adobe Fonts kit `rbu2tay` (400, 500, 700) |
| Labels, `small` | `Geist Mono` | Google Fonts in Webflow site settings (400; **add 500**) |

Never use the Figma names ("Neue Haas Grotesk Display Pro", "GT America Mono", etc.): browsers don't have them.

---

## 4. Variables

### Site (Webflow "Base collection", so the CSS names have no prefix)

| Variable | Value | CSS |
|---|---|---|
| `site/margin` | 16px | `var(--site--margin)` |

### Spacing (collection "Spacing")

Lumos steps, set to the values noa already used:

| Variable | px | CSS | Was |
|---|---|---|---|
| `space/1` | 4 | `var(--_spacing---space--1)` | `spacing/2xs` |
| `space/2` | 8 | `--_spacing---space--2` | `spacing/xs` |
| `space/3` | 12 | `--_spacing---space--3` | `spacing/sm` |
| `space/4` | 16 | `--_spacing---space--4` | `spacing/md` |
| `space/5` | 24 | `--_spacing---space--5` | `spacing/lg` |
| `space/6` | 32 | `--_spacing---space--6` | `spacing/xl` |
| `space/7` | 48 | `--_spacing---space--7` | `spacing/2xl` |
| `space/8` | 64 | `--_spacing---space--8` | `spacing/3xl` |
| `section-space/none` | 0 | `--_spacing---section-space--none` | `spacing/none` |
| `section-space/small` | 96 | `--_spacing---section-space--small` | `spacing/4xl` |
| `section-space/main` | 128 | `--_spacing---section-space--main` | `spacing/5xl` |
| `section-space/large` | 160 | `--_spacing---section-space--large` | `spacing/6xl` |

**Edge-case steps (not Lumos):** the raw px variables `spacing/0, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128, 160, 200` stay as the palette the steps above point to. Use one directly only for an edge case (e.g. 2px hairlines, 20/40/80, 200). `spacing/3xs` (2) and `spacing/7xl` (200) are unused aliases.

### Colour (collection "Colour"), noa's own, kept

Lumos uses a "Theme" collection with modes (light/dark). noa has one theme, so we keep our semantic names:

| Text | Value | | Surface | Value |
|---|---|---|---|---|
| `font/primary` | obsidian `#181c16` | | `surface/page` | chalk `#f9faf7` |
| `font/secondary` | moss `#4c5746` | | `surface/neutral` | neutral `#f9f9f3` |
| `font/tertiary` | lichen `#7f8a79` | | `surface/muted` | mist `#d5d9d3` |
| `font/inverse` | neutral `#f9f9f3` | | `surface/accent` | signal `#dbe6d5` |
| `font/inverse-muted` | mist `#d5d9d3` (softer text on dark) | | `surface/brand` | forest `#3f473a` |
| | | | `surface/inverse` | obsidian `#181c16` |
| | | | `surface/card` | stone `#f2f2e8` (stat cards) |
| | | | `surface/glass` | `rgba(255,255,255,0.46)` (blurred buttons over media) |
| `border/subtle` | `rgba(0,0,0,0.14)` (info row rules) | | `border/strong` | `#8e8e8e` (big link row rules) |

Palette: neutral, chalk, signal, mist, sage, lichen, moss, forest, obsidian, stone (added 2026-12-16 for the team stat cards), mint `#d6f0d2` (added 2026-12-27 for the phone menu; the ticker's green, which is still hard-coded there). In CSS: `var(--_colour---font--primary)`.
If a dark section ever needs to flip colours, that's when to add a Lumos-style Theme collection.

---

## 5. Components on the home page

| Component | Root | Notes |
|---|---|---|
| Page | `page_main` | wraps every section (was `all_sections`) |
| Nav | `nav_wrap` | `nav_bar`, `nav_logo`, `nav_logo_img`, `nav_links`, `nav_link`, `nav_contact`; ticker: `nav_ticker_wrap` > `nav_ticker_track` > `nav_ticker_group` > `nav_ticker_item` (`nav_ticker_dot`, `nav_ticker_arrow`, `nav_ticker_label`); edge fades `nav_ticker_fade` (+ `is-right`). Phone menu (767px and below only): the bar's `nav_link` and `nav_contact` are hidden, `nav_contact is-toggle` (two `nav_toggle_text`, Menu and Close, the one showing has `is-active`) opens `nav_menu` (`is-active` when open) > `nav_menu_group` > `nav_menu_label u-text-style-label-small` + `nav_menu_list` > `nav_menu_link` (`u-text-style-h3` for pages, `u-text-style-large` for socials; `nav_menu_count u-text-style-label-small` is the small [number] inside Portfolio and Team) or `nav_menu_address u-text-style-large`; `nav_contact is-menu` is the button at the bottom. To see it in the Designer: phone breakpoint, add `is-active` to `nav_menu`, take it off again after. |
| Footer | `footer_wrap` (`<footer>`, min 100vh) | Webflow component **Footer**, last element in the body of every page and CMS template; add it to new pages too. Its own background is a still green gradient, seen only where the moving one can't run. `footer_gradient` (`data-mesh-gradient`, the flowing colours; the attribute is the list of colours, editable in Webflow; keep it to about four, more turn muddy at this softness); `footer_dots` over it (`data-dot-reveal`, the dotted hover; its text colour is the dots' colour, mint like the logo, kept very dim even when lit; its background is a light dark fade, even from tablet down, that keeps text and logo readable when light green drifts under them); `footer_top` (4 columns, 2 on tablet, 1 on phones; no gap between columns, so the lines under the labels read as one) > `footer_group` > `footer_label u-text-style-label-small` + `footer_list` > `footer_link` (`u-text-style-h3` pages, `u-text-style-large` Legal links and socials; `footer_count u-text-style-label-small`), `footer_address u-text-style-large`, or the Subscribe form (`footer_form_wrap` > `footer_form` > `footer_input u-text-style-large` + `footer_submit u-text-style-label-small`; `footer_message u-text-style-main`; a native Webflow form named Subscribe) with the socials in a `footer_list` under it; `footer_logo` (noa-logo-mint.svg; the exact centre of the footer on desktop, between the columns and the bottom row from tablet down); `footer_bottom u-text-style-label-small` > two `footer_bottom_link` (Privacy Policy, Terms & conditions; first row on tablet and phones, © under them), on the same columns as `footer_top` (keep their `grid-template-columns` equal), so each text starts under a label |
| Hero | `hero_wrap` | `hero_stage` (+ `is-full-height`), `hero_overlay`, `hero_content`, `hero_heading` (h1, flex row; stacks on mobile), `hero_heading_part` (+ `is-end`), `hero_mark` (noa symbol centred between the halves), `hero_meta`, `hero_meta_item`, `hero_meta_label`, `hero_divider` (+ `is-spaced`), `hero_logo`, `hero_statement`, `hero_statement_title`, `hero_statement_text` |
| Preloader | `gp_loader` | `gp_page`, `gp_page_img`, `gp_mark`, `gp_count`; JS adds `gp_digit`, `gp_strip`, `gp_cell` |
| Column gallery | `cg_wrap` | all `cg_*` |
| Portfolio carousel | `ec_wrap` | all `ec_*`; `ec_desc` shows the Portfolio CMS field **Home Page Bio** (two lines, 45 to 60 characters, no company name). Every new company needs one: left blank, only the button shows. Shows on hover, or on tap on touch screens |
| Founders video | `fv_wrap` | all `fv_*` |
| Team | `tm_wrap` | `tm_contain`, `tm_top`, `tm_title`, `tm_side`, `tm_intro`, `tm_btn` (+ `tm_btn_text`), `tm_band` > Team CMS list `tm_list` > `tm_item` > `tm_img`, `tm_meta` (`tm_name`, `tm_role`), `tm_nav` > `tm_arrow`, `tm_stats` > `tm_stat` (`tm_stat_num`, `tm_stat_label`, `tm_stat_desc`). Drag row, arrow/chevron icons in `team.js` / `team.css`; stat numbers roll like an odometer on view and reset on scroll up (`counter.js`, `data-anm-*` options listed there). Scroll intro (tablet and up): section pins, portraits ring (no text) and spin, then land in the row in one smooth go, rightmost first; then title, intro, button, names stagger in with SplitText (`team-intro.js`). |
| Stories | `st_wrap` | Dark section (`surface/inverse`, as the Figma 122:4218 design asks). `st_contain u-site-padding` > `st_top` (`st_title u-text-style-h2`: the Figma's 80px isn't on the scale, h2 is the nearest heading; `st_btn` outline button > `u-text-style-label-main`), `st_band` > Stories CMS list (newest by Date, 8, Card Image set) `st_list` > `st_item` (3 per view, 2 on tablet, 1 on mobile; JS sets the widths) > `st_card` link (Slug and External Link as `data-st-*`) > `st_img` (Card Image), `st_overlay` (10% black), `st_glass` (centred blurred panel, 40px radius) > `st_name u-text-style-h4` (Name; the Figma 40px is not on the scale and overflowed the cards) + `st_more` white pill > `u-text-style-label-main`. `st_nav` > `st_dots` (one dash per story built by JS, `st_dot` + `is-active`) + `st_arrows` > `st_arrow` buttons. Infinite parallax slider (vanilla port of Annnimate's, GSAP Draggable + Inertia): settings are `data-anm-slider-*` attributes on `st_band` (per-view 1|2|3, gap 16, parallax 1, speed 0.8, no autoplay, parallax 2; image blur 40px in a random direction per image on each load plus 6px in every direction, clears while a card is hovered or focused, via `data-anm-slider-blur` / `-blur-angle` / `-blur-soft`, code in `src/lib/image-blur.js`, tunable with a test panel that shows only when `localStorage.noaDev` is set). Code in `src/lib/stories-slider.js` / `.css`, shared with team profiles; lists shorter than 6 are repeated so the loop has no gaps. Light version: add `is-light` to `st_wrap` (no background, dark text, buttons and dashes; cards unchanged). |
| Pitch (footer scene) | `unocrn-srtudio` | Dotted Unicorn Studio scene (`Footer-bg-screne` embed) with two `gradient` fades (`footer-scene.css`). On top: `pitch_content u-site-padding` (centred, 32px gap, 554px max) > `pitch_title u-text-style-display-medium` (`font/inverse-muted`) + `pitch_btn` (glass button: `surface/glass`, 6px blur, 8px radius) > `u-text-style-label-main`. Figma 94:4031. The three old class names don't follow the naming rules; `footer-scene.css` uses `unocrn-srtudio` and `gradient`, so rename them only with a release. |

### Portfolio page

| Component | Root | Notes |
|---|---|---|
| Portfolio hero | `pf_hero_wrap` | all `pf_hero_*`; title sized like the About hero title (set in `portfolio-hero.css`, change it together with `about.css`); image sphere, see `src/pages/portfolio/portfolio-hero.js` |
| Portfolio list | `pf_list_wrap` | `pf_list_contain`, `pf_list_head`, `pf_list_eyebrow` (divider under it), `pf_list_top`, `pf_list_title`, `pf_list_intro`, `pf_list_bar` (filters + view toggle, built by JS), `pf_list_cols` (+ `pf_list_col`, `is-info`, `is-stats`), CMS list `pf_list_grid` > `pf_list_list` > `pf_list_item` > `pf_list_link` (opens the company page: `data-anm-ffg-slug` is bound to Slug, the script sets the link) > `pf_list_name`, `pf_list_media` > `pf_list_img`, `pf_list_desc` (bound to the short **Info** field), `pf_list_stats` > `pf_list_stat` (+ `is-dim`), `pf_list_logo` (Logo field, hidden in the list, the only thing shown in the grid). Grid view (a wall of logo cells), tabs and list/grid icons (`pf_list_filter`, `pf_list_pill`, `pf_list_view_btn`, `pf_list_icon`), filter bar and hidden items live in `portfolio-list.css` (state classes `is-grid`, `is-ffg-hidden`, `is-morphing`, `is-active`). Filters come from the Portfolio **Vertical** field. |

### Company page (Portfolio CMS template, `/case-studies/<slug>`)

| Component | Root | Notes |
|---|---|---|
| Company hero | `co_hero_wrap` | `co_hero_img` pair (Hero Image, then Cover Image as fallback; `company.css` hides the unused one), `co_hero_overlay` (23% black), `co_hero_contain u-site-padding` > `co_hero_vertical u-text-style-label-main` ("The" + Vertical field, two inline `co_vertical_part`; sits on the line, which is the name's top border) + `co_hero_title u-text-style-display-xlarge` (Name, 80% opacity, at mid height; `font/inverse`, set on the class in Webflow). 100svh. `company-hero.js`: the name and vertical wipe in on load, the vertical scrambling as it does; on scroll the image drifts down and the name moves up (parallax). |
| Portfolio info + intro | `co_info_wrap` | `co_info_contain u-site-padding` > `co_info_layout` (1fr / 2fr grid, one column from tablet) > `co_info_main` (right column) > `co_info_card` (`co_info_title u-text-style-title-medium`, `co_info_list` > `co_info_row` > `co_info_label` + `co_info_value` / `co_info_link` (`co_info_link_text`, `co_info_icon`); sector row `co_info_sector` holds Sector + `co_info_vertical`), then `co_intro` > `co_intro_text u-text-style-h2` (`co_intro_img` inline image + `co_intro_copy` Intro), `co_intro_thesis u-text-style-display` (40%), hidden `co_intro_fallback` (Description, used when Intro is empty). Labels, values and link text are Geist Mono caps, set on the classes in Webflow; the link text is the CMS field **Website Text** (safehub.io). On entry (`info-intro.js`) those scramble row by row (the website link again on hover), and the intro and thesis come in with a top-to-bottom gradient wipe while their lines rise (`src/lib/big-text.js`, shared with the team bios). |
| Story rows | `co_stories_wrap` | `co_stories_layout` > `co_stories_media` > `co_stories_frame` (photo, desktop only) + `co_stories_list`. Rows `co_row` (`co_row_title u-text-style-display-large`, `co_row_arrow`) and photos `co_stories_photo` are built by `company.js` / styled in `company.css` from the hidden Stories list `co_stories_src` (`co_story_src`). |
| Other Investments | `co_more_wrap` | `co_more_head` (`co_more_title u-text-style-large`, `co_more_line` sage rule), Portfolio CMS list `co_more_list` (2-col grid, 1 col on mobile) > `co_more_item` (hidden; the script shows the next two by Order) > `co_more_card` > `co_more_img` pair (Hero Image, then Cover Image), `co_more_name u-text-style-display-medium` (white, screen blend), `co_more_vertical u-text-style-label-main` ("The" + Vertical field, bottom left corner), `co_more_slug` (hidden). |

### Team page (`/team`)

| Component | Root | Notes |
|---|---|---|
| Team hero | `sp_hero_wrap` | The Stories hero, same classes: `sp_hero_title` (h1) + `sp_hero_count` (`data-tl-count`), the number of people, counted from the list by `team-list.js`. |
| Team list | `pf_list_wrap` + `tl_wrap` | Reuses the Portfolio list shell and script (`pf_list_contain`, `pf_list_bar`), so the tabs, pill and list/grid toggle are identical. Rows: Team CMS list (sorted by Order) `tl_list` > `tl_item` > `tl_link` > `tl_media` > `tl_img` (Photo), `tl_name u-text-style-display` (36px), `tl_role u-text-style-h6` (20px), `tl_arrow`, two hidden `tl_slug` (Slug; Team group, which drives the tabs). Grid view = the home page's team cards (name left, role right, 3:4 photo below; sized like `tm_name`, `tm_role`, `tm_img`, change both together), in `team-list.css`. Links to `/team/<slug>` set by `team-list.js`. Figma 94:3259. |

### Team profile (Team CMS template, `/team/<slug>`)

| Component | Root | Notes |
|---|---|---|
| Profile hero | `tp_hero_wrap` | Split hero (layout and load animation follow brandonyasin.com's case page). `tp_hero_contain u-site-padding` > `tp_hero_layout` (14 cols, 8px gap) > `tp_hero_info` (cols 1-8, pinned while the right side scrolls: `tp_back` pill, then at the bottom `tp_hero_text` > `tp_name u-text-style-display-large` (h1) + `tp_hero_meta` > two `tp_hero_cell`: Team group / Role + `tp_linkedin` > `tp_linkedin_text` (dotted arrow added by `team-profile.js`), all `u-text-style-label-small`) + `tp_hero_right` (cols 9-14) > `tp_hero_media` > `tp_hero_img` (Photo, one screen tall) + `tp_hero_desc` > `tp_about_text u-text-style-h3` (About), `tp_quote u-text-style-h4` (Quote, 50%). Tablet: one column in the right half, photo first; mobile: full width. The name (`data-tp-title`) comes in with the gradient reveal, the small lines under it scramble in (`src/lib/scramble.js`, the same effect as the home page column pill), About and Quote use the company pages' big text effect, a gradient wipe down the block while its lines rise (`src/lib/big-text.js`) (`profile-intro.js`, `data-tp-meta` / `-tags` / `-copy`); text with `data-anm-reveal` set gets the gradient instead. Empty fields are taken out by `team-profile.js`. |
| Articles and press | `st_wrap is-light` (`data-tp-press`) | The home page's Stories slider, same `st_*` classes, attributes and script (`src/lib/stories-slider.js`), without the "View all stories" button. The list reads the person's **Stories** field (Team CMS), in the order picked there. Light version, with `st_line` (1px sage divider) above the heading. Section taken out when the field is empty. |

### Stories page (`/stories`)

| Component | Root | Notes |
|---|---|---|
| Stories hero | `sp_hero_wrap` | `sp_hero_contain u-site-padding` > `sp_hero_row` (flex, `surface/muted` rule under it) > `sp_hero_title u-text-style-display-xlarge` (h1) + `sp_hero_count u-text-style-display` (`data-sl-count`), the number of stories at the title's top right. `list.js` counts the rows of the list below, so it follows the CMS (a Webflow list holds 100 items at most). |
| Featured stories | `fv_wrap` (`data-anm-featured-stories`) | The home page's founders section without its heading: `fv_body` > `fv_side` (`fv_side_label`, `fv_tabs` > `fv_tab`, one link per article type) + `fv_stage` > Stories CMS list (**Featured** on, newest first) > `fs_item` > `fs_link` > `fv_media` > `fs_img` pair (Header Image, then Card Image as fallback), `fv_shade`, `fs_caption` > `fs_title u-text-style-h5` (Name) + `fs_date u-text-style-small` (Date); hidden `fs_category` (**Story type**). `featured.js` keeps the newest featured story of each Story type, takes out links without one and adds a link for a type the Designer has none for. The motion blur (`src/lib/image-blur.js`) clears on hover. A `fv_*` change in Webflow changes the home page too. |
| All stories | `pf_list_wrap` (`data-sl-list`) | The Portfolio page's filter bar and list / grid toggle (`pf_list_contain u-site-padding` > `pf_list_bar`) over a CMS list of all Stories, newest first: `sl_list` > `sl_link` (Slug and External Link as `data-st-*`) > `sl_media` > `sl_window` > `sl_img` (Card Image), `sl_title u-text-style-display` (Name), `sl_meta` > `sl_dot` + `sl_type u-text-style-title-medium` (Story type), `sl_arrow` (noa's arrow, added by the script), `sl_more u-text-style-label-main` ("Read more", grid only). List view: one image window stands still in the middle of the screen and each row shows its own image where it passes over it; the row in the middle is dark (`is-current`), the others sage. Grid view: 3 / 2 / 1 cards with motion blur that clears on hover. Switching view works as on the Portfolio (out one after another, in one by one); in the list only the text moves and the rows fade. Filters move as on the Portfolio too: rows and cards slide to their new places, the farthest last, those that drop out fade fast, new ones fade in from slightly larger (list rows travel with `top`, never a transform). **Never put a transform, filter or will-change on anything around the rows: it unfixes the image window** (this includes the planned page transition; clear its transform when it ends). Code: `src/pages/stories/list.js` / `.css` and `src/pages/portfolio/portfolio-list.js` (options at the end of the file). |

The types come from the **Story type** field of the Stories collection: From the Firm, Why We Invested, Physical World Dive & Perspectives, Research. The older **Category** field is still used by the story pages. A new story needs both.

### Story page (Stories CMS template, `/stories/<slug>`)

| Component | Root | Notes |
|---|---|---|
| Story header | `sy_hero_wrap` | All in Webflow, centred, so it shows in the Designer. `sy_hero_contain u-site-padding` > `tp_back` pill, `sy_meta` > `sy_meta_item u-text-style-label-main` (Date, 50%) + `sy_meta_category u-text-style-label-main` (Category), both scramble in on load (`story-intro.js`), `sy_title u-text-style-h2` (h1, Name, gradient wipe via `data-anm-reveal`), `sy_author` row > `sy_avatar` (64px circle, Photo of the Team member picked in the story's Author Profile field) + `sy_byline u-text-style-large` (Author; "By " is its `::before`), `sy_media` > `sy_img` pair (Header Image, then Card Image as fallback). Empty fields are taken out by `story.js`. |
| Story text | `sy_body_wrap` | `sy_body_contain u-site-padding` > `sy_body_layout` (720px, centred) > `sy_body u-text-style-large` (Body rich text) + a second `tp_back` pill "Read the article" (External Link, new tab, dotted arrow; taken out when the story has none). The text look (h1 to h6, body, links, lists, quotes, captions) is in `story.css` and follows anthropic.com's article pages, in noa's fonts; see section 6. Stray line breaks from imported stories are taken out by `story.js`. |
| Legal pages (Terms of use, Privacy Policy, Sustainability, ESG policy) | `lg_wrap` | `lg_contain u-site-padding` > `lg_layout` (two equal columns, one on phones) > `lg_title u-text-style-h1` (h1, the page name; sticky under the nav, not on phones) + `lg_body u-text-style-large` (rich text, or a div with real headings and paragraphs). Use h2 for the sections. The look of what is inside the text is in `pages/legal/legal.css`. Layout after kultiveret.com/privacy-policy, with the page name in place of their logo. No CTA. Addresses are the same as on the old noavc.com. |
| Story section links | `sy_toc` | Built by `story-toc.js` from the headings in the Body, nothing to add in Webflow: `sy_toc_list` > `sy_toc_item` > `sy_toc_link` (`is-active`) > `sy_toc_num` + `sy_toc_text`. From 992px: left column, stays in view, current section dark, the rest very dim (`--sy-dim`). Below: above the text. Uses the story's highest heading levels until there are two headings; fewer than two = no list. |
| Link preview | `sy_preview` | Frosted glass card shown when hovering or tabbing to an outside link in a story's Body. A real element on the Stories template (`data-sy-preview`, last in `sy_body_layout`), with sample content. Its look is set in Webflow (background, backdrop filter, border, shadow, text); `link-previews.js` fills, places and shows it. In the Designer it sits bottom right; that position is ignored on the site: `sy_preview_img` + `sy_preview_text` > `sy_preview_site`, `sy_preview_title`, `sy_preview_desc`. Not on touch screens. Its content is collected ahead of time by `npm run previews` (also run by every release) into `link-previews.json`; links without a preview show the site name and address. |
| Related articles | `st_wrap is-light` (`data-sy-related`) | Last section of a story: same `st_*` classes, attributes and script as "Articles and press" on team profiles. The list holds all Stories, newest first (Webflow can't filter by the current story's Category); `related.js` keeps up to 6 of the same category, read from the hidden `st_category` in each item, never the story being read, and tops up to 3 with the newest others. |

Home page Team cards carry a hidden `tm_slug` (Slug); `team.js` opens `/team/<slug>` on click (not drag) or Enter. The row moves by drag, swipe, sideways trackpad scroll, arrow buttons or arrow keys.

`cg_`, `ec_`, `fv_` and `gp_` are short component names. They already follow `component_element`, and the bundle JS depends on them, so they stay.

Renames done on 2026-12-09 are listed in `scripts/lumos/rename-map.json`.

### About page (`/about`)

The hero is built from Webflow layers; `src/pages/about` only animates them. Words and figures are edited in Webflow.
In the Designer the three scenes sit under each other; `about.css` stacks them into one pinned stage on the site.

- `ab_wrap` [data-anm-about-hero] (its height is the scroll length, set by the script) > `ab_stage` > three scenes:
  - `ab_intro`: `ab_heading u-text-style-display-medium` (h1, two `ab_line_part`) and `ab_orb`.
  - `ab_story u-text-style-display-medium`: one `ab_line` per line, each with two `ab_line_part` (left half `is-left`, right half).
  - `ab_panel`: `ab_top` (`ab_title u-text-style-h2`, `ab_tabs u-text-style-title-main` > `ab_tab`), `ab_detail` (`ab_name u-text-style-h6`, `ab_figure u-text-style-display-large`), `ab_ring` > `ab_ring_line` and nine `ab_step is-1` to `is-9` (`ab_step_dot`, `ab_step_label u-text-style-title-medium` > `ab_step_num`, `ab_step_name`, `ab_step_figure`).
- A sector's figure is its `ab_step_figure` text ("$6.3tn", "$X.Xtn" while unknown). It is hidden on the ring and shows large bottom left when that sector is chosen.
- `ab_verticals` (in `ab_panel`, before `ab_ring`) holds the four verticals, `ab_step is-vertical`, built like a sector but without a figure. It is a plain list in the Designer; on the site the script moves the names onto the ring. The Verticals tab swaps the sectors for them and fades the orb out for the seven gooey dots of `goo.js`. Shapes go by order: Input, Infrastructure, Intelligence, Impossible.
- `ab_orb` is a gradient stand-in in the Designer; on the site the script draws the WebGL orb in it. `ab_orb is-marker` only shows in the Designer, to mark where the orb passes.
- Edge case: heading and story are sized with the screen on the site (48px from 1656 up) so the lines always fit either side of the orb.
- Scroll takes the orb to the ring, and the faster the scroll the more the paint churns. The ring itself changes on click only.
- `is-small` on the root (below 992px): the orb sits at the left edge of the story, the ring is stacked under the title and shows numbers only.

---

## 5b. Arrows

noa's official arrow is the dotted, up-right one in `src/lib/dotted-arrow.js`. Wherever a design needs an arrow, use it: `dottedArrow('<block>_icon')`. Never draw another arrow or chevron, or paste a new SVG.

- Next to text: as tall as the capitals (`height: 0.71em; width: auto; aspect-ratio: 25 / 24`). On its own in a row: 25 x 24px.
- It takes the text colour (`currentColor`).
- Used in: home page column pill (`cg_pill_icon`), Team list rows (`tl_arrow_icon`), profile LinkedIn link (`tp_linkedin_icon`). Company story rows (`co_row_arrow`) draw the same shape at a large size.
- Still the old chevron, from before this rule: Team and Stories prev/next buttons (`tm_arrow`, `st_arrow`) and the "View team" button (`tm_btn`).

## 6. Edge cases (outside Lumos on purpose)

| What | Why |
|---|---|
| `u-site-padding` + `is-space-top` / `is-space-bottom` / `is-space-y` | The hero's 10em vertical padding (was `padding.top/bottom/global`). 10em isn't on the spacing scale. |
| `footer_wrap` | Fixed dark green gradient, not variables, matching the colours in `footer_gradient`; change both together; form fields and the line are neutral at 18% / 24% |
| `nav_ticker_fade` | Fixed gradient colours, not variables |
| `gp_count` | 120px mono counter, one-off size |
| `hero_divider` | 0.5px white line at 45% opacity, `is-spaced` = 20px top margin |
| `hs_wordmark` | Class inside an HTML embed in `hero_logo`; left as is |
| Story pages: `sy_title`, `sy_body`, `sy_toc` | Sizes, weights and colours copied from anthropic.com's articles at the user's request (2026-12-26), so they are off the noa scale: h1 25-36px, h2 22-28, h3 20-22, h4 15-17, body 17 / 1.53 (16 from tablet; set on `sy_body` in Webflow), captions and links list 13px; headings NHG Text 700. Colours are the `--sy-*` variables at the top of `story.css` (`#141413`, `#5e5d59`, `#87867f`, `#dedcd1`, `#bdbcb5`). `sy_title` is on the scale (`u-text-style-h2`) but at weight 500 / -0.015em, centred, after an openai.com article header the user sent. |
| Hard-coded hex | `#181c16` in `hero_statement`, `#3F4A3C` in `gp_blobs` (bundle CSS), `#141313` in nav: should become variables in a later pass |

---

## 7. Code that depends on class names

The bundle (`src/pages/home/*`) finds sections by **data attributes** (`data-anm-*`, `data-fv-*`, `data-hero-*`), so most renames don't touch code. Exceptions:
- `global.css` animates `nav_ticker_track`, and `global/index.js` copies its `data-ticker-half="a"` group into the `"b"` one, so only the first half is edited in Webflow.
- `global/footer.js` adds the flowing colours (`lib/mesh-gradient.js`, Paper Shaders' Mesh Gradient, Apache 2.0, licence in `licenses/`; speed and softness at the top of that file) to `[data-mesh-gradient]` and the dotted hover (`lib/dot-reveal.js`; spacing, size, reach and brightness at the top of that file) to `[data-dot-reveal]` while the footer is near the screen, and corrects its `data-nav-count` numbers.
- `global/nav-menu.js` opens and closes the phone menu through `data-nav-toggle`, `data-nav-toggle-text` (Menu first, Close second) and `data-nav-menu`; `global.css` stops the page scrolling while it is open (`nav-menu-open` on `<html>`). It opens with GSAP: the panel comes down from the top, each line rises from below its own edge while the gradient wipe crosses it, one after the other (labels only get the wipe), and the Contact button comes up from below, solid, with no wipe. Closing plays the same timeline backwards. Timings are at the top of the file. The numbers beside Portfolio and Team (`data-nav-count`) are typed in Webflow and corrected once per visit from the lists on those pages (`data-anm-ffg-item`), on phones only.
- **Rule: titles and text only ever come in with the gradient wipe.** No rising lines or words, no plain fades, no scramble for anything new. In Webflow: `data-anm-reveal`. From code: `createWipe()` in `src/lib/wipe.js` (`show()`, `hide()`; `mask: true` for buttons and moving digits). Digits may still roll, inside the wipe.
- Hero titles on About, Portfolio, Team, Stories and company pages (`src/lib/hero-wipe.js`, no Webflow markup): the gradient wipe plays once on load, the first part, then the second 0.5s later (the count beside the title on Team and Stories). It starts as the page transition's hill clears the title (`onUncovered()` in `src/lib/page-enter.js`). Do not also set `data-anm-reveal` on them. On phones (767px and below) `pf_hero_title` is a column, 70% of the hero high, so its halves sit above and below the sphere; the script sizes the ring and sphere to fit between them.
- Page transition (`src/global/page-transition.js`, every page, no Webflow markup): links to other pages of the site are covered by a green hill, then the logo on obsidian, then uncovered. Timing and colours are at the top of that file, the solid colour and logo in `src/lib/transition-cover.js`. Add the attribute `data-no-transition` to a link (or its parent) to skip it. The browser's back and forward buttons play it too: the browser stays on one page and `src/global/page-swap.js` writes the next page into it while the screen is covered, running all its scripts again from the start. Swiping back on a phone starts at the logo, as the browser slides the old page away itself. Because pages now share one window, bundles are plain scripts (not modules), code that opens a page without a link must use `noaTransition.go(url)`, and "Back" links use `cameFromSite()` from `src/lib/came-from-site.js`. Load animations must start through `onPageEnter()`.
- `home.css` styles `nav_wrap`, `hero_wrap`, `hero_stage`, `hero_statement`, `hero_logo`, `gp_*`.
- `hero-shrink.js` falls back to `.hero_stage`. `hero_statement_title` and `hero_statement_text` come in with the gradient wipe (`createWipe()`) once the video has closed into the card, and wipe out on scroll back up; do not also set `data-anm-reveal` on them.
- `column-gallery`, `edge-carousel`, `founder-video` use their `cg_` / `ec_` / `fv_` names and state classes (`is-expanded`, `is-preview`, `is-ready`, `ec_ready`, `fv_is-playing`, `fv_ready`). Changing those means changing the JS in the same release.

**Rename a class in Webflow only together with a bundle release that uses the new name.**

Webflow gotcha: a base class and a combo class can share a name (e.g. `nav_ticker_label` and `u-text-style-label-small.nav_ticker_label`). They are separate styles: renaming one does not rename the other, and both rules apply to the element. Rename both, combo first.

---

## 8. Still to do

1. Add NHG Display 400 to the Adobe kit and Geist Mono 500 in Webflow.
2. Swap the hard-coded hex values in section 6 for colour variables.
3. Leftovers: deleted 2026-12-09 (`p-body`, `cg_chapter(s)`, `cg_headline*`, `hero_meta_value`, `h2_title`, `hs_body`). Still there: the 19 `sphere-*` classes, which Webflow refuses to delete because something still uses them (not the home page: probably a component or another page), and `Body`, which is on the `<body>` tag.
5. Remove the old class names kept in `home.css` (`nav-wrapper`, `hs_*`, `.hero`) and the `.hero` fallback in `hero-shrink.js` in the next release.
4. Decide what `u-text-style-small` should be (see section 3).
