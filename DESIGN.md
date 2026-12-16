---
name: Prompt Studio
description: A prompt builder whose live preview is typeset like a museum wall label.
colors:
  gallery-wall: "#fafaf9"
  label-white: "#ffffff"
  ink: "#111111"
  ink-pressed: "#2a2826"
  ink-soft: "#44403c"
  stone-mute: "#6f6964"
  hairline: "#e7e5e4"
  hairline-strong: "#d6d3d1"
  gallery-blue: "#1f5fbf"
  gallery-blue-tint: "#e8effa"
  conservator-red: "#b42318"
  conservator-red-tint: "#fdf0ee"
  copied-green: "#1d7a46"
typography:
  display:
    fontFamily: "Inter Tight, Noto Sans TC Variable, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "1.625rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Inter Tight, Noto Sans TC Variable, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.3
  wordmark:
    fontFamily: "Inter Tight, Noto Sans TC Variable, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Inter Tight, Noto Sans TC Variable, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.55
    fontFeature: "\"cv11\", \"ss01\""
  label-body:
    fontFamily: "Inter Tight, Noto Sans TC Variable, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.75
  label:
    fontFamily: "Inter Tight, Noto Sans TC Variable, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.4
  caption:
    fontFamily: "Inter Tight, Noto Sans TC Variable, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    letterSpacing: "0.08em"
rounded:
  none: "0px"
  mark: "2px"
  pill: "999px"
spacing:
  s1: "4px"
  s2: "8px"
  s3: "12px"
  s4: "16px"
  s5: "24px"
  s6: "32px"
  s7: "40px"
components:
  button-copy:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.label-white}"
    rounded: "{rounded.none}"
    padding: "12px 26px"
    width: "156px"
  button-copy-hover:
    backgroundColor: "{colors.ink-pressed}"
  button-copy-done:
    backgroundColor: "{colors.copied-green}"
  button-copy-blocked:
    backgroundColor: "{colors.label-white}"
    textColor: "{colors.conservator-red}"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.label-white}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "6px 12px"
  button-primary-hover:
    backgroundColor: "{colors.ink-pressed}"
  button-outline:
    backgroundColor: "{colors.label-white}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "6px 12px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.none}"
    padding: "6px 12px"
  chip:
    backgroundColor: "{colors.label-white}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.pill}"
    padding: "3px 11px"
  chip-on:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.label-white}"
    rounded: "{rounded.pill}"
  chip-add:
    backgroundColor: "{colors.label-white}"
    textColor: "{colors.stone-mute}"
    rounded: "{rounded.pill}"
  segmented-on:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.label-white}"
    rounded: "{rounded.none}"
    padding: "6px 14px"
  input-underline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "5px 0"
  input-boxed:
    backgroundColor: "{colors.label-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "8px 10px"
  wall-label:
    backgroundColor: "{colors.label-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "32px 40px"
  toast:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.label-white}"
    rounded: "{rounded.none}"
    padding: "10px 16px"
---

# Design System: Prompt Studio

## Overview

**Creative North Star: "The Wall Label"**

The tool is a gallery wall. The assembled prompt is the exhibit's label: a bold title, a mode and ratio line, a medium line, the body text, an "Avoid —" note, and a "Source —" credit pinned to the foot. Everything around it (the recipe list, the block editor) is hung on the same off-white wall with hairlines instead of boxes, so the white label panel is the one object that reads as a placed thing.

Density is a working-tool density: three columns at desktop (list 280px, editor fluid, label 420 to 560px), rows separated by single hairlines, labels in a fixed left column, and controls that are mostly text. Color is almost entirely ink on stone. A single gallery blue marks what the user has touched: filled variables, the sentence that just changed, focus, links. Black is the "on" state for every choice.

Surfaces are flat. Corners are square on everything rectangular and fully round only on chips. There are no elevation shadows; depth comes from the white label sitting on the off-white wall behind a one-pixel hairline.

**Key Characteristics:**
- Off-white wall, white label panel, ink type, warm-gray secondary text.
- One accent (gallery blue) reserved for user-touched content, focus and links.
- Black fill as the universal selected state (chips, segmented control, primary action).
- Hairline rules, not cards; square corners except pill chips.
- Wall-label typesetting of the output with "Avoid —" and "Source —" lines.

## Colors

A stone-and-ink neutral palette with one restrained museum blue and two functional state colors.

### Primary
- **Gallery Blue** (`gallery-blue`): filled-variable marks inside the label body, the inset underline on the most recently changed sentence, `:focus-visible` outlines, input focus borders, text caret, selection, and links (the Source credit). Never a fill for buttons.
- **Gallery Blue Tint** (`gallery-blue-tint`): the hover-link highlight that ties an editor row to its sentence in the label; it bleeds 12px past the row edges and 2px around the sentence.

### Neutral
- **Ink** (`ink`): all primary text, selected chips, the selected segment, the copy button, the primary button, the active-tab underline, the toast.
- **Ink Pressed** (`ink-pressed`): hover state of ink-filled buttons only.
- **Ink Soft** (`ink-soft`): unselected chip text, the medium line, the Avoid note, ghost button text, import prose.
- **Stone Mute** (`stone-mute`): secondary text: row labels, meta lines, counts, inactive tabs and filters, placeholders, the credit line.
- **Gallery Wall** (`gallery-wall`): the page ground behind all three columns.
- **Label White** (`label-white`): the top bar, the wall-label panel, chips, buttons, boxed inputs.
- **Hairline** (`hairline`): row dividers, panel border, chip border, credit rule.
- **Hairline Strong** (`hairline-strong`): button and input borders, the mobile sheet's top edge, scrollbars, hover underline on list titles.

### State
- **Conservator Red** (`conservator-red`) with **Conservator Red Tint** (`conservator-red-tint`): unfilled variables (red text in the label, red underline plus tint in the editor), the blocked copy state, the status line, row removal hover.
- **Copied Green** (`copied-green`): the copy button fill for the confirmation moment only.

### Named Rules
**The Touched-Only Blue Rule.** Gallery blue marks only what the user filled, changed or focused, plus links. It is never a decorative fill, a button color or a brand flourish.

**The Black-Is-On Rule.** Every binary or multi-choice control shows its selected state as an ink fill with white text, or as ink text with an underline for text-only filters. No blue selected states.

## Appearance: Styles and Modes

The values above and in the frontmatter describe the default look, 展牆 (gallery) in light mode. Two independent settings change it: mode (system, light, dark) and style. `src/themes.css` is the source of truth for all eight palettes; `src/skins/` holds each style's typeface and drawing.

| Style | Ground | Selected fill (`--on`) | Accent | Line character |
|---|---|---|---|---|
| 展牆 `gallery` | off-white wall; near-black in dark | ink black; off-white in dark | gallery blue | straight hairlines, square corners, pill chips |
| 手寫筆記 `handwritten` | white paper; slate in dark | lime highlighter; yellow chalk in dark | ballpoint blue; chalk blue in dark | wobbly pen rules, uneven outlines, chips and title tilted under 1.5° |
| 貼紙圖鑑 `sticker` | pastel blue with a pink bar; night blue with a plum bar | one of five hues, fixed per kind of block; raspberry elsewhere | raspberry; pink in dark | 16px corners, pill chips with a white sticker edge |
| 機票夾 `ticket` | pale blue-gray with a navy bar; deep navy in dark | carrier navy; light blue in dark | carbon-copy purple | 3 to 4px corners, a red carrier line, a perforated coupon edge on the desktop label |

**The Same-Wall Rule.** A style may change color, typeface, corner radius and drawing that takes no space. It never changes size, spacing, position or border width.

**The Short-Text Rule.** In 手寫筆記 the Iansui handwriting face sets headings, tabs, block names, chips and buttons. The prompt body, the Avoid note, typed input and numbers stay in the regular face because they are read closely.

**The Pen-Outline Rule.** Highlighter lime is pale on white, so every selected control in 手寫筆記 also takes an ink outline.

**The Hue-Is-Kind Rule.** In 貼紙圖鑑 a hue always means the same kind of block, whatever its position. Hues are never assigned by order or for variety.

**Typefaces.** 手寫筆記 uses Iansui for short text, 貼紙圖鑑 uses Huninn and 機票夾 uses Barlow Semi Condensed. Chips keep Inter Tight for Latin and digits in every style so that rows wrap identically.

**The Role Rule.** Rules below that name gallery blue, ink fills, square corners or a single typeface describe the gallery look. The roles hold in every style: the accent marks only what the user touched, plus focus and links; `--on` is the one selected fill; danger stays red and distinct from the accent. Text keeps at least 4.5:1 on every ground it is drawn on.

## Typography

**Display Font:** Inter Tight (self-hosted variable, 100 to 900)
**Body Font:** the same stack, with Noto Sans TC Variable carrying Traditional Chinese, then PingFang TC, Microsoft JhengHei, system-ui
**Label/Mono Font:** none; tabular numerals (`font-variant-numeric: tabular-nums`) for counts.

**Character:** One grotesque family set tight for Latin, paired with a neutral CJK sans, so the English prompt and the Chinese interface share one voice. Hierarchy comes from weight and size, never from a second display face.

### Hierarchy
- **Display** (700, 1.625rem, 1.2, -0.015em, balanced wrap): the wall-label title only. Drops to 1.125rem on mobile.
- **Title** (700, 1.125rem): the editable recipe name in the editor head.
- **Wordmark** (700, 1rem, -0.01em): the top-bar product name.
- **Body** (400, 0.9375rem, 1.55): interface default, tab labels, list titles, inputs.
- **Label Body** (400, 0.9375rem, 1.75, max 62ch, pre-wrap): the prompt text on the wall label. Generous leading because it is read as a paragraph, not scanned.
- **Label** (500 or 400, 0.8125rem): buttons, chips, row labels, meta and medium lines, the Avoid note, the credit line, form labels.
- **Caption** (500, 0.75rem, 0.08em tracking): column headings in the list, section headings inside the label in "sections" format, tab counts.

### Named Rules
**The Weight-Not-Face Rule.** Emphasis is a weight change (400 to 500 to 700) inside the one family. The current item in the list is bold, the active tab is 500; nothing switches typeface.

## Layout

A full-height app shell: a 60px white top bar (52px under 900px) over a three-column work area (`280px | fluid | 420 to 560px`). The list and editor scroll independently; the label panel fills its column height, its body scrolls inside it with a 40px fade mask at the bottom while the credit line stays pinned.

Spacing runs on a 4px base (`s1` through `s7`: 4, 8, 12, 16, 24, 32, 40). Column gutters are 24 to 40px; row padding is 12px top; chip gaps are 6px. Editor rows are a grid of a 96px label column, a fluid content column and a 28px remove column (72px label column on mobile).

Breakpoints: at 1180px the columns narrow to `240px | fluid | 360 to 440px` and paddings drop one step. At 900px the shell becomes a single column: editor first, the recipe list behind a "換配方" toggle, search behind an icon, and the wall label becomes a fixed bottom sheet showing title, meta and a two-line clamp, expandable to 70vh, with the copy bar fixed beneath it and padded for the safe area.

## Elevation & Depth

Flat. No surface casts a shadow. Depth is conveyed by ground contrast (white label on off-white wall) and one-pixel hairlines. `box-shadow` appears only as a drawing tool for tint and rule effects that must not shift layout: the 12px tint bleed on a linked editor row, the 2px tint halo on a linked sentence, the 2px inset blue underline on a changed sentence, and the 1px inset red border on the blocked copy button.

### Named Rules
**The Hung-Not-Lifted Rule.** Panels hang on the wall; they never float. Use ground color and hairlines for separation, and reserve `box-shadow` for zero-blur tint bleeds and inset rules.

## Shapes

Square by default: buttons, the segmented control, inputs, textareas, the label panel, the toast and the mobile sheet all have 0 radius. The only round forms are chips (fully pill, 999px) and the 2px corner on highlighted sentence spans. Borders are always 1px. Underlines do a lot of work: the active tab (2px ink bar), the search field (1px ink bottom rule), underline inputs for variables, and underlined text filters.

## Components

### Buttons
- **Shape:** square (0 radius), 1px border.
- **Copy (signature primary):** ink fill, white 500-weight text, 12px 26px padding, minimum 156px wide, icon plus label, bottom-right of the label column. Hover goes to ink pressed; success flips to copied green with a check; a blocked copy turns white with a red inset rule and red text, and the status line explains what is missing.
- **Primary:** ink fill, white text, 6px 12px, 0.8125rem.
- **Outline (default):** white with a hairline-strong border; hover darkens the border to ink.
- **Ghost:** no border or fill, ink-soft text; hover reveals the hairline-strong border.
- **Disabled:** 45% opacity, not-allowed cursor.
- **Motion:** 150ms color transitions on the house ease.

### Chips
- **Style:** pill, white fill, 1px hairline border, ink-soft text, 3px 11px.
- **State:** hover darkens the border to ink soft; selected is an ink fill with white text. The "add" variant uses a dashed border, stone-mute text and a small plus icon.

### Segmented Control
- **Style:** square, hairline-strong outer border, hairline dividers, 6px 14px segments; the selected segment is ink with white text.

### Cards / Containers
- **Wall Label:** the only boxed container. White, 1px hairline border, 0 radius, 32px 40px padding (24px under 1180px, 16px on mobile), no shadow.
- Everything else is unboxed and divided by hairline rules.

### Inputs / Fields
- **Underline input (variables, title, search):** no box, a 1px bottom rule (hairline-strong; ink for search), transparent ground. Focus turns the rule gallery blue.
- **Boxed field (textarea, import fields):** white, 1px border, 0 radius, 8px 10px. Focus turns the border gallery blue.
- **Missing:** red rule plus red tint ground with a 6px left inset.

### Navigation
- **Top bar tabs:** text-only, stone-mute; hover and current go to ink, current gets weight 500 and a 2px ink bar flush to the bar's bottom hairline. Counts sit beside the label in caption size.
- **Text filters (mode filter, output format):** stone-mute text, selected becomes ink, 500 weight, underlined at a 5px offset.
- **Mobile:** tabs shrink to 0.8125rem and scroll horizontally; counts hide; search collapses behind an icon into a full-width drop-down row.

### Wall Label (signature)
The output preview typeset as a museum label: Display title, a stone-mute meta line (mode · ratio), an ink-soft single-line medium line (styles and colors), the Label Body text, an "Avoid —" line in ink soft, and a footer rule with "Source —" credit (linked in gallery blue when a URL exists) and a tabular character count. Hovering a sentence tints it and its editor row; the most recent change carries a blue inset underline until hovered. Filled variables are underlined in blue; unfilled ones show in red.

### Appearance Menu
A palette icon at the right end of the top bar opens a flat popover under the bar: a segmented control for the mode and a two-column grid of style buttons. Each button carries a swatch of that style's real wall, selected fill and accent in the current mode; the chosen one is filled with `--on`.

### Toast
Ink rectangle, white 0.8125rem text, centered 32px above the bottom, rising 12px and fading in over 200ms.

## Do's and Don'ts

### Do:
- **Do** keep gallery blue for filled variables, the changed sentence, focus, caret, selection and links only.
- **Do** show every selected state as an ink fill (chips, segments, copy) or ink text with an underline (text filters).
- **Do** separate regions with 1px hairlines on the off-white wall; box only the wall label.
- **Do** keep rectangles square and reserve the pill for chips.
- **Do** set the output as a wall label: title, meta, medium, body, "Avoid —", "Source —" credit.
- **Do** keep the copy action ink-filled at the bottom-right of the label, one step away at every width.
- **Do** use the house ease `cubic-bezier(0.16, 1, 0.3, 1)` at 150 to 250ms, and honor reduced motion.

### Don't:
- **Don't** add elevation shadows or blurred drop shadows; `box-shadow` is only for zero-blur tint bleeds and inset rules.
- **Don't** use gallery blue as a button fill or a selected-state color.
- **Don't** round buttons, inputs or panels.
- **Don't** introduce a second typeface or a mono face for the prompt text.
