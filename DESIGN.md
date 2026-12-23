---
name: Prompt Studio
description: "A prompt builder hung like a gallery wall, with recipes as rule-drawn sketch plates and the prompt typeset as a museum wall label."
colors:
  gallery-wall: "#fafaf9"
  label-white: "#ffffff"
  ink: "#111111"
  ink-pressed: "#2a2826"
  ink-soft: "#44403c"
  stone-mute: "#6f6964"
  hairline: "#e7e5e4"
  hairline-strong: "#d6d3d1"
  wall-rail: "#f4f3f1"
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
    letterSpacing: "0.02em"
  body:
    fontFamily: "Inter Tight, Noto Sans TC Variable, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.55
    fontFeature: "\"cv11\", \"ss01\""
  plate-title:
    fontFamily: "Inter Tight, Noto Sans TC Variable, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.4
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
  note:
    fontFamily: "Inter Tight, Noto Sans TC Variable, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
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
  button-new:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.label-white}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "6px 12px"
  button-new-compact:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.label-white}"
    rounded: "{rounded.none}"
    padding: "6px 8px"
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
  chip-need:
    backgroundColor: "{colors.label-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "3px 11px"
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
  frame:
    backgroundColor: "transparent"
    rounded: "{rounded.none}"
    padding: "0"
    height: "260px"
  frame-compact:
    padding: "0"
    height: "168px"
  frame-editor:
    padding: "0"
    height: "clamp(140px, 21vh, 220px)"
  frame-editor-folded:
    padding: "0"
    height: "fills the right column"
  toast:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.label-white}"
    rounded: "{rounded.none}"
    padding: "10px 16px"
---

# Design System: Prompt Studio

## Overview

**Creative North Star: "The Wall Label"**

The tool is a gallery wall. Recipes hang on it as sketch plates, small SVG illustrations drawn by rule in each recipe's own palette and technique, each with a short wall label beneath. Opening a recipe walks up to its plate: the plate fills the right column, and a one-line toggle under it unfolds the assembled prompt, typeset as the exhibit's label (a bold title, a mode and ratio line, a medium line, the body text, an "Avoid —" note, and a character count pinned to the foot; the source is credited under the recipe's name in the editor). Everything else (the home page, the gallery filters, the block editor) sits on the same off-white wall with hairlines instead of boxes, so the plates and the white label panel are the only objects that read as placed things.

Density is a working-tool density in the editor (two columns: blocks fluid, plate and label 420 to 560px; rows separated by single hairlines, labels in a fixed left column, controls that are mostly text) and an exhibition density on the entry and gallery pages (plates in equal-height frames with generous gaps). The interface is ink on stone; color lives only inside the plates. A single gallery blue marks what the user has touched: filled variables, the sentence that just changed, focus, links. Black is the "on" state for every choice and the fill of the one creative action, 新建.

Surfaces are flat. Corners are square on everything rectangular and fully round only on chips. There are no elevation shadows; depth comes from the white label and the plates hanging on the off-white wall behind a one-pixel rule.

**Key Characteristics:**
- Off-white wall, white label panel, ink type, warm-gray secondary text.
- Rule-drawn sketch plates as the only place color appears, always marked as illustrations, not AI output; the scene follows the recipe's content and the hand follows its one main style.
- One accent (gallery blue) reserved for user-touched content, focus and links.
- Black fill as the universal selected state (chips, segmented control, primary action).
- Hairline rules, not cards; plates hang bare in fixed-height frames; square corners except pill chips.
- Wall-label typesetting of the output with "Avoid —" and "Source —" lines.

## Colors

A stone-and-ink neutral palette with one restrained museum blue and two functional state colors. The sketch plates carry their own recipe palettes; those colors belong to the recipe, not to the interface, and are not tokens.

### Primary
- **Gallery Blue** (`gallery-blue`): filled-variable marks inside the label body, the inset underline on the most recently changed sentence, `:focus-visible` outlines, input focus borders, text caret, selection, and links (the Source credit). Never a fill for buttons.
- **Gallery Blue Tint** (`gallery-blue-tint`): the hover-link highlight that ties an editor row to its sentence in the label; it bleeds 12px past the row edges and 2px around the sentence.

### Neutral
- **Ink** (`ink`): all primary text, selected chips, the selected segment, the copy button, the primary button, the 新建 button, the active-tab underline, the toast.
- **Ink Pressed** (`ink-pressed`): hover state of ink-filled buttons only.
- **Ink Soft** (`ink-soft`): unselected chip text, the medium line, the Avoid note, ghost button text, import prose.
- **Stone Mute** (`stone-mute`): secondary text: row labels, meta lines, occasion hints, plate meta, filter group labels, the 示意 notes, counts, inactive tabs and filters, placeholders, the credit line, the back link.
- **Gallery Wall** (`gallery-wall`): the page ground behind every view.
- **Wall Rail** (`wall-rail`): the ground behind a recipe's original reference image.
- **Label White** (`label-white`): the top bar, the wall-label panel, chips, buttons, boxed inputs.
- **Hairline** (`hairline`): row dividers, panel border, chip border, credit rule.
- **Hairline Strong** (`hairline-strong`): the sketch-plate border, button and input borders, the mobile sheet's top edge, scrollbars, hover underline on plate titles.

### State
- **Conservator Red** (`conservator-red`) with **Conservator Red Tint** (`conservator-red-tint`): unfilled variables (red text in the label, red underline plus tint in the editor), the blocked copy state, the status line, row removal hover.
- **Copied Green** (`copied-green`): the copy button fill for the confirmation moment only.

### Named Rules
**The Touched-Only Blue Rule.** Gallery blue marks only what the user filled, changed or focused, plus links. It is never a decorative fill, a button color or a brand flourish.

**The Black-Is-On Rule.** Every binary or multi-choice control shows its selected state as an ink fill with white text, or as ink text with an underline for text-only filters. No blue selected states.

**The Color-In-Plates Rule.** Color lives only inside sketch plates. The interface around them stays neutral in every style, and a plate keeps its own palette and paper ground in dark mode and under every appearance style; the interface never borrows a plate's colors.

## Appearance: Styles and Modes

The values above and in the frontmatter describe the default look, 展牆 (gallery) in light mode. Two independent settings change it: mode (system, light, dark) and style. `src/themes.css` is the source of truth for all eight palettes; `src/skins/` holds each style's typeface and drawing.

| Style | Ground | Selected fill (`--on`) | Accent | Line character |
|---|---|---|---|---|
| 展牆 `gallery` | off-white wall; near-black in dark | ink black; off-white in dark | gallery blue | straight hairlines, square corners, pill chips |
| 手寫筆記 `handwritten` | blue-white paper (#f8f8ff); slate in dark | soft blue highlighter (#bfd6f6); yellow chalk in dark | ballpoint blue; chalk blue in dark | wobbly pen rules, uneven outlines, chips and title tilted under 1.5°, plates in an ink-soft border tilted about half a degree |
| 貼紙圖鑑 `sticker` | pastel blue with a pink bar; night blue with a plum bar | one of five hues, fixed per kind of block; raspberry elsewhere | raspberry; pink in dark | 16px corners, pill chips with a white sticker edge |
| 機票夾 `ticket` | pale blue-gray with a navy bar; deep navy in dark | carrier navy; light blue in dark | carbon-copy purple | 3 to 4px corners, a red carrier line, a perforated coupon edge on the desktop label |

**The Same-Wall Rule.** A style may change color, typeface, corner radius and drawing that takes no space. It never changes size, spacing, position or border width.

**The Short-Text Rule.** In 手寫筆記 the Iansui handwriting face sets headings, tabs, block names, chips and buttons. The prompt body, the Avoid note, typed input and numbers stay in the regular face because they are read closely.

**The Pen-Outline Rule.** The soft blue highlighter is pale on white, so every selected control in 手寫筆記 also takes an ink outline.

**The Hue-Is-Kind Rule.** In 貼紙圖鑑 a hue always means the same kind of block, whatever its position. Hues are never assigned by order or for variety.

**Typefaces.** 手寫筆記 uses Iansui for short text and Pangolin (one weight, set at 400, Latin subset only) for the Prompt Studio wordmark, 貼紙圖鑑 uses Huninn, which has every character the interface uses, so its stack leaves out Noto Sans TC (it would download while Huninn loads), and 機票夾 uses Barlow Semi Condensed. Chips keep Inter Tight for Latin and digits in every style so that rows wrap identically.

**The Role Rule.** Rules below that name gallery blue, ink fills, square corners or a single typeface describe the gallery look. The roles hold in every style: the accent marks only what the user touched, plus focus and links; `--on` is the one selected fill; danger stays red and distinct from the accent. Text keeps at least 4.5:1 on every ground it is drawn on.

## Typography

**Display Font:** Inter Tight (self-hosted variable, 100 to 900)
**Body Font:** the same stack, with Noto Sans TC Variable carrying Traditional Chinese, then PingFang TC, Microsoft JhengHei, system-ui
**Label/Mono Font:** none; tabular numerals (`font-variant-numeric: tabular-nums`) for counts.

**Character:** One grotesque family set tight for Latin, paired with a neutral CJK sans, so the English prompt and the interface, in Chinese or English, share one voice. English copy is set in sentence case with curly quotes; where it runs longer than the Chinese, only `:lang(en)` rules make room (wider line labels, a tighter mobile copy bar). Hierarchy comes from weight and size, never from a second display face.

### Hierarchy
- **Display** (700, 1.625rem, 1.2, -0.015em, balanced wrap): the page heading on the home and gallery views ("這次想留下什麼回憶？", 配方庫).
- **Title** (700, 1.125rem, 1.3): the editable recipe name in the editor head and the home page's section heading.
- **Wordmark** (700, 1rem, 0.02em): the top-bar product name.
- **Body** (400, 0.9375rem, 1.55): interface default, tab labels, inputs.
- **Plate Title** (500, 0.9375rem, 1.4): the recipe name under a gallery plate.
- **Label Body** (400, 0.9375rem, 1.75, max 62ch, pre-wrap): the prompt text on the wall label. Generous leading because it is read as a paragraph, not scanned.
- **Label** (500 or 400, 0.8125rem): buttons, chips, row labels, meta and medium lines, the Avoid note, the credit line, form labels, occasion hints, plate summaries, text filters, the back link.
- **Caption** (500, 0.75rem, 0.08em tracking): filter group labels (風格, 輸入), section headings inside the label in "sections" format.
- **Note** (400, 0.75rem): plate meta (mode · ratio · look), the 示意 notes and figcaption, tab counts.

### Named Rules
**The Weight-Not-Face Rule.** Emphasis is a weight change (400 to 500 to 700) inside the one family. The active tab, the selected text filter and plate titles are 500; page and occasion headings are 700; nothing switches typeface.

## Layout

A full-height app shell: a 60px top bar (52px under 900px) over one of four hash-routed views. There is no persistent sidebar.

- **Home** (`/`, reached from the wordmark; no tab is current): a scrolling introduction, centered at up to 1180px with 32px top and 40px side padding. An intro block (the Display question 這次想留下什麼回憶？, a Body-size lede in ink soft, then a primary 逛配方庫 button and a secondary 從空白新建 button), then a section opened by a hairline and a Title heading, 怎麼用 (three steps in three columns, each an ink 22px number square like the editor's current step, a 500-weight title and a Label line, then a Note on what stays in the browser).
- **Gallery** (`/all` for 配方庫, `/<occasion>` for it filtered; the same view serves 收藏 and 我的配方): Display title (配方庫, or the search), a Label count line, text filters over a hairline (配方庫 always shows 回憶 first, then 風格 and 輸入 when they have more than one value; a pick the recipes shown no longer have, its row perhaps gone, does not filter), then a plate grid that auto-fills 230px-minimum columns (40px row gap, 24px column gap), and the 示意 note at the foot.
- **Editor** (`/edit`): two columns, `fluid | 420 to 560px`. In the edit column the back link, the recipe head, the view switch and, in 一步一步, the stepper and the step nav stay in place, and only the blocks between them scroll (the step's hint scrolls with its blocks; a new step starts at the top); the right column stacks the sketch plate, the prompt toggle, and the copy bar pinned to the foot. With the prompt folded (the default) the plate fills every pixel the toggle and copy bar leave; unfolded, the plate is hidden and the wall label fills the whole height under the toggle (its body scrolls inside with a 40px fade mask while the credit line stays pinned). The choice is remembered between visits.
- **Import**: a single column capped at 760px.

Spacing runs on a 4px base (`s1` through `s7`: 4, 8, 12, 16, 24, 32, 40). Column gutters are 24 to 40px; row padding is 12px top; chip gaps are 6px. Editor rows are a grid of a 96px label column, a fluid content column and a 28px remove column (72px label column on mobile).

Breakpoints: at 1180px the editor's right column narrows to 360 to 460px, the plate grid's minimum drops to 200px, and paddings drop one step. At 900px the home steps stack in one column, the plate grid goes to two columns, frames shorten to 168px and plate summaries hide; the 新建 button collapses to its icon, the tabs scroll horizontally behind a 28px end-edge fade, and search moves behind an icon. The editor becomes one scrolling column: the plate moves to the top of the edit column in a 200px frame with a short caption, and the wall label becomes a fixed bottom sheet showing title, meta and a two-line clamp, expandable to 70vh, with the copy bar fixed beneath it and padded for the safe area.

**The Hanging Frame Rule.** A gallery frame is a fixed-height stretch of wall (260px; 168px at 900px and below). Its picture fills it edge to edge, cropped around the center, so every label below starts on the same line; the card's meta line names the real canvas. In the editor the plate is centered instead, in a frame that fills the right column while the prompt is folded and shrinks to `clamp(140px, 21vh, 220px)` while it is open.

## Elevation & Depth

Flat. No surface casts a shadow, including the sketch plates. Depth is conveyed by ground contrast (white label and paper-grounded plates on the off-white wall) and one-pixel rules. `box-shadow` appears only as a drawing tool for tint and rule effects that must not shift layout: the 12px tint bleed on a linked editor row, the 2px tint halo on a linked sentence, the 2px inset blue underline on a changed sentence, and the 1px inset red border on the blocked copy button.

### Named Rules
**The Hung-Not-Lifted Rule.** Panels and plates hang on the wall; they never float. Use ground color and hairlines for separation, and reserve `box-shadow` for zero-blur tint bleeds and inset rules.

## Shapes

Square by default: buttons, the segmented control, inputs, textareas, the label panel, the sketch plates, frames, the toast and the mobile sheet all have 0 radius. The only round forms are chips (fully pill, 999px) and the 2px corner on highlighted sentence spans. Borders are always 1px. Underlines do a lot of work: the active tab (2px ink bar), the search field (1px ink bottom rule), underline inputs for variables, underlined text filters, and the 看全部 link. The empty-draft plate is the one place a dashed outline draws a form: its subject is traced in dashed ink on white.

## Components

### Buttons
- **Shape:** square (0 radius), 1px border.
- **Copy (signature primary):** ink fill, white 500-weight text, 12px 26px padding, minimum 156px wide, icon plus label, bottom-right of the label column. Hover goes to ink pressed; success flips to copied green with a check; a blocked copy turns white with a red inset rule and red text, and the status line explains what is missing.
- **Primary:** ink fill, white text, 6px 12px, 0.8125rem.
- **新建 (top bar):** a primary button with a plus icon and 新建 label, placed directly after the wordmark (pulled 12px toward it) on every view. It is filled with the top bar's own on color (`--bar-on`, `--bar-on-ink`): ink, unless a style colors its bar, where it takes the bar's on color (white on 機票夾's navy bar). Under 900px it collapses to the icon (6px 8px) and keeps the accessible name 新建配方.
- **Outline (default):** white with a hairline-strong border; hover darkens the border to ink.
- **Ghost:** no border or fill, ink-soft text; hover reveals the hairline-strong border.
- **Disabled:** 45% opacity, not-allowed cursor.
- **Motion:** 150ms color transitions on the house ease.

### Chips
- **Style:** pill, white fill, 1px hairline border, ink-soft text, 3px 11px.
- **State:** hover darkens the border to ink soft; selected is an ink fill with white text. The "add" variant uses a dashed border, stone-mute text and a small plus icon. The "need" variant, used only in the 還缺的必要積木 row for required blocks a recipe lacks, turns the add chip's border solid ink soft and its text ink.

### Segmented Control
- **Style:** square, hairline-strong outer border, hairline dividers, 6px 14px segments; the selected segment is ink with white text.

### Cards / Containers
- **Wall Label:** the only boxed panel. White, 1px hairline border, 0 radius, 32px 40px padding (24px under 1180px, 16px on mobile), no shadow.
- **Plates and frames:** see Sketch Plate below. A gallery item is not a card: no fill, border or shadow around the plate-plus-label unit.
- Everything else is unboxed and divided by hairline rules.

### Inputs / Fields
- **Underline input (variables, title, search):** no box, a 1px bottom rule (hairline-strong; ink for search), transparent ground. Focus turns the rule gallery blue.
- **Boxed field (textarea, import fields):** white, 1px border, 0 radius, 8px 10px. Focus turns the border gallery blue.
- **Missing:** red rule plus red tint ground with a 6px left inset.

### Navigation
- **Top bar:** the wordmark is a borderless button that returns to the home page; then the 新建 button; then the tabs 配方庫, 收藏, 我的配方, 匯入; then search and the appearance icon at the right.
- **Top bar tabs:** text-only, stone-mute; hover and current go to ink, current gets weight 500 and a 2px ink bar flush to the bar's bottom hairline. Counts sit beside the label in caption size.
- **Text filters (gallery 風格 and 輸入, output format):** stone-mute text, selected becomes ink, 500 weight, underlined at a 5px offset. In the gallery each group is led by a Caption-style group label, and the filter row sits over a hairline.
- **Back link:** stone-mute Label text with a left arrow above the page head or editor head; hover goes to ink.
- **Mobile:** tabs shrink to 0.8125rem and scroll horizontally behind a 28px end-edge fade mask; counts hide; search collapses behind an icon into a full-width drop-down row.
- **Search in the page head:** while the search narrows a page, its head says so (配方庫's title is the search; 收藏 and 我的配方 add 只列出符合「…」的配方。 under their lede) and ends with 清除搜尋, an accent underlined text button, since on mobile the field itself is folded away. The 收藏 count counts only favorites whose recipe still exists.

### Prompt Toggle
A full-width text row between the editor plate and the wall label, ruled by hairlines above and below, with no fill or border of its own. Left: "Prompt" in ink and a stone-mute "· N 字元" count, followed by "· 記得一起上傳照片" in stone mute when the mode works from a photo, and "· 還有 N 個變數沒填" in conservator red when variables are empty, so a folded prompt still warns before copying. Right: 查看, or 收起・看示意圖 while open (the plate is hidden then), in ink soft with a chevron, going to ink with a 4px-offset underline on hover. It carries `aria-expanded` and controls the label. It is hidden under 900px, where the bottom sheet does the same job.

### Wall Label (signature)
The output preview typeset as a museum label, hanging in the editor's right column under the prompt toggle when it is unfolded. It opens straight on the Label Body text, with no title, meta or medium line (the editor already names the recipe); an imported recipe's original example image sits at its top right when one exists. Below the body come an "Avoid —" line in ink soft, and a footer rule with a tabular character count. The source credit is not in the label: it sits under the recipe's name in the editor head (Label size, stone mute, the platform and author linked in gallery blue when a URL exists), where it is seen before the prompt is unfolded, and gallery cards repeat it as a plain meta line. Hovering a sentence tints it and its editor row; the most recent change carries a blue inset underline until hovered. Filled variables are underlined in blue; unfilled ones show in red.

### Sketch Plate (signature)
A small SVG illustration of the recipe, drawn by rules from its blocks: one stand-in subject per occasion, framed and laid out by the format block, drawn in the recipe's palette by the hand of its main style (see the rule below), on its own paper ground. An empty draft traces the same scene in dashed ink on white. Every plate has a 1px hairline-strong border, 0 radius and no shadow. Gallery cards fill their frames edge to edge, cropped around the center, since their meta line already names the canvas; hovering eases the picture in by 3%; only the editor shows the plate at the recipe's own canvas, where the shape is what is being edited.

- **In a frame:** hangs per the Hanging Frame Rule. Hovering a gallery card eases its picture in by 3% (the frame no longer shows wall around it to tint); the gallery plate title also takes a hairline-strong underline. A card's picture is drawn once the card comes within half a screen of view; until then its frame stands empty at full size, so nothing shifts.
- **Below the frame:** occasion name (Title) and hint with count, or plate title (Plate Title), meta in Note, and summary in Label ink soft. A favorite star sits at the right of the title line, stone-mute, ink when on.
- **In the editor:** centered, filling the right column while the prompt is folded and hidden while it is open, so the wall label gets the column; when blocks change, the plate is redrawn and replays a 220ms opacity fade from 0.55 on the house ease. A run of quick changes, like typing a name the plate letters, fades once at its start rather than on every key, so the plate never stays dimmed. Only a change to what the plate draws fades it.

**The One-Scene, Many-Hands Rule.** A plate has two layers. What it shows (the scene) is decided by the recipe's content blocks and stays the same whatever the style; how it is drawn (the hand) is decided by the one main style (主要風格) and changes a lot, so plates of different styles read as different media at a glance.
- **Scene:** each occasion has a scene: a street (a famous landmark of the place the recipe names, or, when the recipe names no place with a known landmark, a row of four town buildings with windows, doors and one striped shop awning; fitted to fill the plate, with only a lamp post and a plant beside it and people kept to its scale; Eiffel Tower, Big Ben, Tokyo Tower, Taipei 101, a five-storey pagoda, Mount Fuji, the Colosseum, the Sydney Opera House, the pyramids, N Seoul Tower, Marina Bay Sands or the Statue of Liberty, picked by the recipe id when no place matches) or Mount Fuji (in woodcut: clouds across its flank, a near hill of pines) for 風景, a portrait for 肖像, a desk (a window plant, a laptop, a mug, a sleeping cat) or a party (bunting, balloons, a cake, hats) for 物品 (the party for a poster). Every scene uses the same people and follows the 人物 (單人, 雙人, 多人, 不畫人) and 關係 (家人, 朋友, 情侶) options: people stand together holding hands, a family's every second figure is a child, friends wave. 風景 scenes show nobody unless a 人物 option is picked (one traveller gets a suitcase), and 在地路人 adds small passers-by to the street. The portrait also follows 寵物 (人和寵物, 寵物主角) and 取景 (半身, 全身). Half-length portraits are cropped at the bottom edge; full-length figures stand on soft shadows. With no 關係 picked, the recipe id picks one, so a gallery of portraits is not all families.
- **People:** rounded, outline-free shapes with simple, warm faces: closed smiling eyes, blush, a small or open mouth, and a nose line on grown-ups drawn large enough. Faces never describe a particular person. Families get hearts, friends sparkles, couples one heart between them.
- **Color:** clothes and objects take the recipe's palette; skin, hair, trousers and furniture use fixed neutrals so the palette reads in what matters.
- **Hands, one per main style:**

  The main-style line shows six common styles per mode: 從零生圖 手繪筆觸, 童書插畫, 日系插畫, 裝飾插畫, 剪紙拼貼, 底片攝影; 轉換照片 the same with 黏土動畫 for 底片攝影. The rest (孔版印刷, 浮世繪, 幾何扁平, 方格拼貼, 黏土動畫 or 微縮模型) fold behind a dashed 展開 N 個 chip at the end of the line, which turns into 收合; a folded style that is picked stays shown. 照片調色 offers only 底片攝影, 閃光燈, 雜誌攝影, unfolded. 復古繪本, 紙本封面, 圖鑑水彩 and 像素 are no longer offered; like every style no longer offered, they still draw in recipes saved with them.

| Main style | Hand |
|---|---|
| 童書插畫 | full, cheerful color inside a thick, rounded, wobbly ink line; cute figures |
| 剪紙拼貼 | solid pieces of colored paper with no line, each casting a soft shadow on the one below, a pale cut edge, rough paper |
| 日系插畫 | quiet, low-saturation flat color under a fine, even warm-gray line |
| 裝飾插畫 | flat fills, no line |
| 復古繪本 (no longer offered) | wobbly ink outline over fills set slightly off it |
| 紙本封面 | broken, doubled pencil line over faint color, rough paper |
| 孔版印刷 | two or three spot inks at tints, the second ink off register, heavy grain |
| 浮世繪 | bold carved outline, flat fills, a sky graded from a deep band at the top, wood grain |
| 黏土動畫 | lit, shaded forms with a highlight and a soft drop shadow |
| 圖鑑水彩 | washes that bleed and pool at the edge under a fine, exact line |
| 像素 | the scene sampled on a 40-cell grid, one flat color per cell, eyes as single pixels |
| 方格拼貼 | the scene sampled on a 34-cell grid, each cell a separate soft-cornered square of clear tint, shifted a little, with a paper gap and a darker wash along one side; no lines, so no faces. With 邊緣消散 the squares thin out toward the edges and a few scatter beyond |
| 幾何扁平 | exact flat fills with no line, wobble or grain; the right half of each colored shape in a hard shade of its own color |
| 底片攝影 | a soft photograph, warm and faded, with grain, vignette and a light leak |
| 閃光燈 | a sharper subject, a hard shadow behind it and a background that falls into dark |
| 雜誌攝影 | a soft photograph on a clean seamless backdrop with a cool grade |
| 微縮模型 | a saturated photograph blurred in bands above and below |
| 手繪筆觸 | flat color laid a little off a sketchy pencil line gone over twice |

  A photo with no main style (a grading recipe, the photo half of a split) is a plain soft snapshot; an empty draft is traced in dashed ink on white. The 效果 touches stack on any hand: 炭筆線條 draws a rough charcoal line, 壓克力色塊 makes fills opaque with irregular edges, 手作感 adds wobble, 小塗鴉 scatters little stars, squiggles, hearts, sparkles and dots in the margins (never counted when a plate is fitted to its scene). 邊緣消散 is drawn only by 方格拼貼.

  **畫材 (one medium, over any drawn hand):** a medium replaces how fills and lines are laid, and leaves the scene and palette alone; photos, 像素, 方格拼貼, 黏土動畫 and the empty draft keep their own process. 水彩: two washes laid apart, a darker pooled edge, a faint pencil underdrawing, wandering soft edges. 色鉛筆: a light layer of color hatched over in the same pencil, a harder edge. 蠟筆: waxy color and a heavy crayon edge, both broken by the paper's tooth. 油畫: opaque paint with a darker turned edge, dragged edges and raking light on the brushwork. 鉛筆: color turned into gray value, hatched where dark, a graphite line. 麥克筆: flat color with darker overlap streaks and a bold fineliner edge. A medium with no main style is drawn by hand.

  **字母窗景 (letter windows):** the word the 文字 text quotes (or the first variable) is set in giant capitals (or square characters, for a name typed in Chinese, Japanese or Korean) stretched to most of the plate's height, one per equal cell, and the scene is drawn once across all of them as a panorama (the street gains a row of town buildings on each side of its landmark), clipped to the letters and tinted letter by letter in the palette on paper; with no word, tall rounded windows stand in. 頂部天際線 adds a thin strip above the letters: skyline blocks, a tram, the sun, a cloud and two birds on a ground line. The strip is drawn only with 字母窗景.

  **Background:** a background color picked in 色彩 becomes the paper the plate is drawn on; on a dark one, lettering turns light.

**The Illustration-Not-Output Rule.** Any page that shows sketch plates carries one Note-size line saying they are rule-drawn illustrations for comparing layout, color and stroke, not AI-generated results. The editor plate carries it as a figcaption (shortened on mobile). Under the caption, a centered text filter (示意場景: 風景 / 肖像 / 物品, the gallery filters' underlined style) switches the scene the sketch draws; it is hidden while a result hangs in place of the sketch (the 顯示 switch brings the sketch back). For the user's own recipes and drafts the pick is saved as the recipe's occasion; for a library recipe it only changes the view. A library recipe with a real result (`result`, made by the owner with its prompt) hangs that image in place of its sketch, same frame and border, with an AI 成果 tag in its lower-left corner (an `--on` pill, Note size, chip face); the page note then says which images are results and which are sketches, and the editor caption reads AI 成果・用這份配方實際生成的圖, or, once the recipe is changed, that the result came from the original. The result hangs at the recipe's canvas, not its own: a different ratio crops it (centered), and with 原照並排 the photo part is the drawn stand-in photo, tagged 原照・示意 in a paper pill with a hairline border, while the result fills the artwork part; the caption then adds 依版面裁切. A result made with 原照並排 already holds the real photo, so it fills the whole plate with one AI 成果 tag. Under the caption a 顯示 text filter (AI 成果 / 示意圖) swaps the result for the recipe's sketch, so an edit can be seen; with the sketch shown, the caption and 示意場景 switch are the sketch's. It is a view choice, reset on opening another recipe. A copy saved to 我的配方 drops the result and draws its sketch.

### Guided Steps
The editor opens in 一步一步 by default; 全部展開 shows every block at once, as before, for people who know the blocks. The choice sits under the recipe name as a text-filter pair and is remembered between visits.

- **Steps** group blocks by the decision they belong to, not by stacking order: 類型與版面 (task, format, original photo: what to make and the canvas it sits on, settled first like a paper size; named 類型 in 照片調色, which keeps the photo's canvas), 主題 (variables, subject; in 轉換照片 it is named 保留原貌 and holds preserve, since the photo already says what is drawn), 風格 (style, characters, color, mood: how people are drawn is a style decision), 構圖與文字 (composition, typography), 注意事項 (avoid, priority, custom paragraphs). Step names are nouns that name what is decided, using the block names where a step holds them, never questions. The assembled prompt keeps the recipe's own block order whatever the step.
- **Library recipes:** a recipe opened from the library keeps its mode, and the editor shows only what can be changed: no mode control and no locked 固定規則 row (the rules still go into the prompt). In 從零生圖 and 轉換照片 its look is settled, so the stepper runs 版面 (only the 版面 block and, in 轉換照片, the optional 原照並排: the task stays as the recipe set it), 構圖與文字 and, last, 自訂內容 (its variables, already filled with defaults; left out when it has none), and 全部展開 shows only those blocks, with no 自訂段落. In its steps, optional blocks add 選填 where required ones add 必選. A 照片調色 recipe keeps its steps. Saved as 我的配方, a recipe opens every step again.
- **Stepper:** a row between two hairlines. Each step is a 22px square numeral box and a Label-size name, joined by hairline-strong connectors that take up the slack. The current step fills the box with `--on` and sets the name in ink 500; a finished step (something chosen and no required block missing) shows a check in an ink-soft outlined box; the rest are stone-mute. Every step is a button, so steps can be visited in any order. Under 900px only the current step keeps its name.
- **Step head:** only the step's one Label ink-soft sentence saying what to decide, opening the scrolling blocks with 12px above and below. The step's number and name are not repeated: the stepper already shows them, so the space goes to the blocks; a visually hidden heading (第 N 步，共 M 步：<name>) keeps the page outline for screen readers. The 從零生圖 / 轉換照片 / 照片調色 control lives in the first step.
- **Rows:** every block of the step is listed, including ones the recipe does not have yet; picking an option or 自訂文字 in such a row adds the block at its canonical place. Required blocks say 必選 in the row hint.
- **Step nav:** a hairline, then 上一步 as a ghost button on the left and 下一步：<next step> as a default button on the right. The last step offers 看完整 Prompt, which unfolds the prompt (hidden on mobile, where the sheet is always there), and above it a need-chip for each required block still empty, which jumps to its step.

### Editor Guidance
- **Start hint (全部展開):** a draft emptied by hand (for example an imported recipe with no blocks) shows a Label ink-soft paragraph over a hairline, telling the user to add blocks in order, task first.
- **Required choices are radio buttons:** every required block holds a pick from the start: ＋ 新建 and a mode switch fill each choose-one group of a required block (主任務, 主要風格, 方向, 比例, 主色調, 文字) and give each required block without a group (保留原貌, 氛圍, 避免, 優先順序) one pick. The canvas starts as an Instagram story, 直式 9:16. Clicking the only pick of a required choice does nothing: it is swapped by picking another. A pick that takes a required choice back elsewhere brings that choice's default back, and the swap note names it (「…已取消…，改選「手繪筆觸」」). Required blocks have no remove ×. Optional groups (畫材) and stacking options come and go freely. A swap's default is the first that fits: 寫實照片 as the task turns 手繪筆觸 into 底片攝影, 底片攝影 as the style turns 插畫 into 寫實照片, 鉛筆 leaves 單色 as the palette.
- **還缺的必要積木:** a row over a hairline with a stone-mute lead-in and need chips for each missing required block, above the optional add row. A required block present but empty is named in a start-hint line.
- **Block heading hint:** a block whose options all exclude each other shows 單選 under the block name; in 一步一步, required blocks add 必選.
- **Option lines:** choose-one options never sit in a line with options that stack. A block that has both splits its chips into lines: one per exclusive group, led by the group's name in Note-size ink soft and a stone-mute 擇一 (主任務 擇一, 原照位置 擇一, 主體大小 擇一), then a line of the options that stack, named for what they are, never for how they are picked (加做, 呈現方式, 畫面元素, 效果, 調整, 構圖手法; a line without 擇一 already says it stacks, so 可多選 is never a line name). A long block of stacking options can also be lined up by what they touch, each line named without 擇一 (保留原貌: 人物, 畫面, 光影色調; 氛圍: 溫柔, 輕快, 質感; 色彩: 上色, 對比, 膚色髮色), in a set order, with any leftover options under 其他. The lines share an 88px label column inside the row (stacked above the chips under 900px), and 自訂文字 closes the last line. A block of only stacking options with no named lines, or only exclusive ones, stays a single plain line. A group offered with only one option in a mode is a plain chip without 擇一.
- **重設:** a block offering at least eight options that stack in the mode (保留原貌, 色彩, 氛圍, 避免) shows 重設 under its name and hint once that would change something: Note-size stone-mute text with a hairline-strong 3px-offset underline, going to ink on hover. It takes back the block's stacking picks only; choose-one picks, free text and the background stay. A required block gets its default back (保留原貌 keeps 五官長相, 氛圍 溫暖), like any pick that empties it.
- **Topic and place (主題內容, 從零生圖):** two lines over the subject chips, on the same 88px label column: 主題 with a stone-mute 必填, and 地點 with 選填. Each is an underlined text field in Label size (line-strong, accent when focused), with an example as placeholder (我和家人在海邊散步、巷口的早餐店; 京都、首爾、紐約). The prompt's subject opens with them in the user's words (Subject: …. Place: ….); a new 從零生圖 recipe has the row from the start, and 主題內容 counts as missing until the topic is written. The place picks the plate's landmark before anything else; a place with no known landmark, or no place at all, draws a plain street of town buildings, never someone else's landmark.
- **Background color (色彩 only, not in 照片調色):** one more line, 背景色, under the color chips. It holds a chip with a 12px round swatch of the picked color and its code in tabular figures; the whole chip opens the system color picker (a native `input type=color` laid invisibly over it, its focus ring on the chip). Before a pick the chip is dashed and mute and says 選顏色; after one, a dashed 不指定 chip clears it.
- **Lettering color (文字 only):** the same picker line, 文字顏色, under the 文字 chips once a text style is picked (hidden with 不放字, and in a library recipe whose 文字 text already names a color variable). While it shows, the chip line above takes its group name, 文字樣式 擇一, so the two lines share the label column, and the hint drops 單選. Unset leaves the color to the model; a pick is said as Lettering color: <name> (#hex). and colors the sketch's lettering. Background color stays in 色彩, next to the palette it has to agree with.
- **Free text in Chinese:** 自訂文字 boxes say 中文或英文都可以. When the Midjourney format holds Chinese, the wall label adds one Label line under the body: in stone mute, that the copy turns the Chinese into English inside the browser; where the browser cannot translate, in conservator red, that Midjourney reads Chinese poorly and the Chinese should be rewritten or copied from Chrome. The toast after copying says whether the Chinese was translated, kept while the browser prepares its translator (copy again later), or kept because the browser cannot translate.
- **Contradictions:** the editor does not let two contradicting picks stand. An option that contradicts a current pick (in any block) sits quietly: stone-mute text, no border or fill, a border on hover, and a title naming what it would take back. Picking it takes the other one back and leaves one ink-soft Label line under the row: 選了「A」，已取消和它矛盾的「B」。 The line goes at the next pick. The red clash note remains only for recipes imported or saved with both already picked.
- **Chips that wait for another:** 地名寫法 (一律英文, 照我輸入, 當地寫法), 字框 (細框, 粗框), 副標 (不放, 自動, 自訂), the 窗景 line (細節豐富: rich, deep scenes in the letters, on in 旅遊地名明信片; off, the style's simplification leads) and the 排字 line (拼字正確) are about lettering a place name in giant letters, so 文字 offers them only once 字母窗景 is picked; another text style or 不放字 takes them back with it. A new recipe's 文字 row is the one line of text styles. In a library recipe whose 文字 writes out a variable (旅遊地名明信片's 地點), they sit under that variable's field in 自訂內容 instead, the last step, so the name and how to write it are settled together; 全部展開 keeps them in 文字. 字框顏色 is a color picker right under the 字框 line, shown once 細框 or 粗框 is picked; the prompt names the color only while an outline is on, and the sketch draws the outline in it (the palette's ink when none is picked). 副標 is the small caption under the word that travel posters carry: 不放 says the place name is the only text (models add one unasked otherwise), 自動 lets the model make one up (drawn as two bars), and 自訂 opens a 副標文字 field right under the line, whose words the prompt quotes and the sketch letters. The 明信片 ratio chip is no longer offered (saved recipes keep it): image models size by ratio, not millimeters, so a postcard is 橫式 with 2:3, plus 邊緣留白 (構圖手法) for a clear margin on every edge. A library recipe's block text that writes out a variable (The place name: “{{city}}”.) is the recipe's own wording, not 自訂文字: it is not shown, and that block offers no 自訂文字, since the value is changed in 自訂內容; 另存為我的配方 brings it back.
- **A line that follows another:** 畫材 is picked after 主要風格. While the main style takes no medium (photos, 黏土動畫, 孔版印刷, 浮世繪, 剪紙拼貼, 幾何扁平, 像素), the whole 畫材 line is hidden rather than shown as six muted chips that would swap the style away; it comes back with a style that takes one. Picking such a style while a medium is on takes the medium back with the usual swap note. A medium already picked always stays in view.
- **Modes:** a step or block with nothing to decide in the current mode is not shown; 照片調色 runs in three steps (類型, 風格, 注意事項).
- **Switching mode starts over:** picking another of 從零生圖 / 轉換照片 / 照片調色 resets every setting after it to a new draft's defaults (name and scene stay); each unpicked mode button says so in its title. A toast says 已換成「<mode>」，後面的設定都重設了。 and ends with 復原, which brings the recipe back; it closes by itself after six seconds, or with the next change. Until something else changes, the recipe from before the first switch is the one kept: switching on to a third mode and pressing 復原 still brings it back, and so does switching back to the mode it was in, with the toast 已換回「<mode>」，原本的設定都回來了。 A switch made from the keyboard moves the focus to 復原 (see Toast). Undo, not a confirmation, since the user's own recipes save on every change.
- **Closing unsaved work:** a draft lives only in the editor until it is saved, and a library recipe's edits until a copy is saved. When ＋ 新建, opening another recipe or an import takes the place of a draft that holds anything (a name, a variable, any change to its defaults) or of a library recipe with edits, a toast says 已關閉沒存的「<name>」。 (after an import, after the import's own line) and ends with 復原, which brings it back; it closes by itself after six seconds, or with the next change. Opening the recipe that is already open keeps its edits. Undo, not a confirmation, as with the mode switch.
- **Locked rules:** a mode's fixed rules sit in a row of their own right under 任務 (at the top where the mode has no task), named 固定規則 with the hint 一定會加，不能改. Each rule is a Label ink-soft line led by a 12px stone-mute lock, with no chips, no 自訂文字 and no remove button. The row links to its sentences in the wall label on hover like any block. 轉換照片 has no task to choose and two rules (把整張照片轉成新的風格; 每張照片各做一張，不合併、不拼貼); 照片調色 has the second first, then its four keep-the-photo rules, under a task of 調色 or 修正曝光 plus an optional 修正畫質.

### Appearance Menu
A palette icon at the right end of the top bar opens a flat popover under the bar: a segmented control for the mode and a two-column grid of style buttons. Each button carries a swatch of that style's real wall, selected fill and accent in the current mode; the chosen one is filled with `--on`.

### Toast
Ink-2 rectangle (a step off `--on`, so it never reads as a selected chip or the primary button), panel-colored 0.8125rem text, centered 12px under the top bar, dropping 12px and fading in over 200ms; it closes by itself after 2.2 seconds. It stays at the top on every screen, since the bottom holds the editor's 下一步 (an iPad held sideways puts the two side by side) and, on mobile, the prompt sheet. A toast may carry one action (復原), set after the text in semibold, underlined in the text color: it then stays six seconds, waits while pointed at or focused, and closes once the action is taken. When it answers something done from the keyboard (a mode switch), the focus moves to the action and the toast waits there; the action or Escape closes it and puts the focus back where it was. In reading order the toast follows the top bar, where it shows, so its action is a few stops from the top. A toast closed by the editor (the next change after a mode switch) is only its own: a newer one, like 已存到「我的配方」, stays.

## Do's and Don'ts

### Do:
- **Do** keep gallery blue for filled variables, the changed sentence, focus, caret, selection and links only.
- **Do** show every selected state as an ink fill (chips, segments, copy) or ink text with an underline (text filters).
- **Do** separate regions with 1px hairlines on the off-white wall; box only the wall label, and border only the sketch plates.
- **Do** hang plates in fixed-height frames at their own ratio, vertically centered and left-aligned, with the label below.
- **Do** keep color inside the plates and mark every page of plates as rule-drawn illustrations, not AI output.
- **Do** keep rectangles square and reserve the pill for chips.
- **Do** set the output as a wall label: body and "Avoid —", with no title above it; credit the source ("Source") under the recipe's name. A library recipe rewritten from someone's prompt (`source.adapted`) is credited "改編自" instead: the words are partly the tool's, so "Source" would claim too much.
- **Do** keep the copy action ink-filled at the bottom-right of the right column, one step away at every width and whether the prompt is folded or open.
- **Do** keep a plate's scene the same across styles and let the main style change the hand completely, so two styles never look like the same drawing with a filter.
- **Do** keep 新建 one ink button right after the wordmark on every view.
- **Do** use the house ease `cubic-bezier(0.16, 1, 0.3, 1)` at 150 to 250ms, and honor reduced motion.

### Don't:
- **Don't** add elevation shadows or blurred drop shadows; `box-shadow` is only for zero-blur tint bleeds and inset rules.
- **Don't** use gallery blue as a button fill or a selected-state color.
- **Don't** round buttons, inputs or panels.
- **Don't** introduce a second typeface or a mono face for the prompt text.
- **Don't** wrap a plate and its label in a card, crop plates to a shared ratio, or give plates a shadow or radius.
- **Don't** tint interface chrome with a plate's palette, or recolor plates for dark mode or an appearance style.
- **Don't** give a face features that describe a particular person, add a scene element that the recipe's blocks do not ask for, or let a 效果 touch override the main style's hand.
