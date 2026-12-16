---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: []
---

# Surface: Prompt Studio builder (src/App.tsx)

Mode: Operate. Single-page tool: recipe library, block editor, live preview, copy.

Audience and job: the owner, returning with an intent ("turn this photo into…"), picks a recipe, adjusts chips, fills variables, copies an English prompt into ChatGPT / Gemini / Meta AI / Midjourney. Also imports a pasted prompt and saves it as a recipe.

Constraints: English output, Traditional Chinese UI, localStorage only, no invented engagement numbers on recipes (source platform only).

## Direction contract

THESIS: The prompt is typeset like a museum wall label: title, a mode/ratio line, an italic medium line, the body text, an "Avoid —" note and a credit line. It refuses the category default of a gray form beside a code box with a purple button.

OWN-WORLD: Gallery-wall off-white ground (#FAFAF9), white label panels, ink #111, warm gray #78716C for secondary text, hairlines #E7E5E4, one gallery-blue accent #1F5FBF used only for variables, the recently changed segment, focus and links. Inter Tight + Noto Sans TC; pill chips, black when on; no shadows, no rounded cards.

STORY: The visitor sees a finished prompt immediately, understands which chip produced which sentence (hover links them), edits, and copies. The credit line shows where the recipe came from.

FIRST VIEWPORT: White top bar (wordmark, tabs 熱門/收藏/我的配方/匯入, underline search). Three columns: recipe list 280px, block editor (hairline rows: label column + pill chips), the wall label panel on the right at ~560px with the copy bar under it. Copy is the primary action, bottom-right of the label. Mobile: editor first, label in a bottom sheet with a fixed copy bar.

FORM: Grounded candidate "museum wall label", chosen from the safer re-roll hand (1 of 3 shown). seed:9ffb4a12afbfcf6e. Signature move: the wall-label preview with the "Source —" credit line, and the changed sentence underlined in gallery blue until noticed.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
