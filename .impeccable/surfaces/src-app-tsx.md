---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: []
---

# Surface: Prompt Studio builder (src/App.tsx)

Mode: Operate. Single-page tool with four views on hash routes: entry (choose a memory), gallery (recipes for that memory), editor (blocks + sketch + wall label + copy), import. Favorites and 我的配方 reuse the gallery.

Audience and job: the owner arrives wanting to keep a memory (trip, family, pet, everyday, milestone), picks the occasion, picks a recipe from a wall of sketched plates or starts from scratch with ＋ 新建, fills variables, copies an English prompt into ChatGPT / Gemini / Meta AI / Midjourney.

Constraints: English output, Traditional Chinese UI, localStorage only, no invented engagement numbers, sketches are labelled 示意 and never presented as AI output. All four appearance styles keep working.

## Direction contract

THESIS: The whole tool is one gallery wall. Recipes hang as sketched plates, each with a small wall label under it; opening one walks up to that plate, with its full label (the prompt) beside the block editor. It refuses the category default of a thumbnail card grid with rounded shadows and tag pills.

OWN-WORLD: The incumbent system unchanged: off-white wall, white label panel, ink, hairlines, square corners, pill chips, accent only for touched/focus/links, ink fill as the one selected state. New material: the plates. Each is an SVG drawn in the recipe's own palette and technique (wobbly charcoal line, carved woodblock outline, riso overprint with grain, clay highlights, film grain and vignette, tilt-shift blur bands), on its own paper ground, with a 1px hairline frame. The interface stays neutral; color lives only inside plates.

STORY: The visitor reads "這次想留下什麼回憶？", sees five occasions each represented by a plate drawn with that memory's stand-in subject, plus an ink ＋ 新建 tile. Choosing one shows that occasion's recipes hung at a shared center line, filterable by look and input. A plate redraws live as blocks change in the editor, so the visitor sees what the style means before copying.

FIRST VIEWPORT: Entry: top bar (wordmark, ＋ 新建 ink button, tabs 配方庫/收藏/我的配方/匯入, search, appearance). Left-aligned Display heading, then a 3×2 grid: five occasion plates with name, hint and recipe count, and the ink 新建 tile. Gallery: "← 所有回憶", occasion Display title, underline text filters for look and input, then plates of mixed ratios centered in equal-height frames with a label below. Editor: back link, two columns, blocks left; right column sketch plate (caption 示意) above the wall label; copy bottom-right.

FORM: Extension of the incumbent "museum wall label" world; structure specified by the user (two-step entry, sketch above the label, recipe palettes). seed: none (pinned) "兩步驟；右欄、展牌上方；照配方本身的配色"

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
