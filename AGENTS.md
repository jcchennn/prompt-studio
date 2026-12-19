# AGENTS.md

This file provides guidance to AI coding agents (Claude Code, Codex, Cursor, etc.) when working with code in this repository.

Prompt Studio is a static Vite + React + TypeScript site for turning personal memories into styled images: pick an occasion and a recipe (or start from scratch), adjust its blocks, preview the assembled prompt, copy it into ChatGPT / Gemini / Midjourney. There is no backend, and the app never calls an image model.

## Commands

```bash
npm run dev                                        # http://localhost:5173
npm run build                                      # tsc -b && vite build, output in dist/
npm run lint
npm test                                           # vitest run, all tests
npx vitest run src/core/__tests__/core.test.ts     # one file
npx vitest run -t "midjourney emits"               # one test by name
npm run crawl                                      # real Civitai request, prints the weekly inspiration digest, writes nothing
```

- Test files are excluded from `tsc -b`, and vitest does not typecheck, so type errors in tests go unreported.
- The `parsePrompt` tests for samples a, b and c return early when the gitignored `sample/` folder is missing. They still show as passed, so a green run in CI does not cover them.

## Architecture

Everything revolves around `Recipe` (`src/core/types.ts`): an ordered list of `BlockValue`s plus variables and a source. A block holds selected option **ids** and/or free `text`, which may contain `{{key}}` variables.

```
built-in recipes (data/recipes.ts) ─┐
pasted text ─> parsePrompt() ───────┼─> Recipe ─> assemble(recipe, format) ─> { segments, text } ─> preview / copy
saved recipes (localStorage) ───────┘
```

- `core/blocks.ts` is the option library. Each option maps a Chinese chip label to the English fragment it contributes. Array order is the canonical stacking order, front-loaded for image models (task, preserve, subject, style first; avoid and priority last). The editor inserts new blocks in that order; `assemble` keeps each recipe's own order and never sorts.
- Option fields control selection: options sharing a `group` exclude each other (`toggleOption`), an `alone` option clears the rest of its block, and `hideIn` stops offering a chip in a mode where another block does its job while still rendering it if already selected. Contradictions across blocks go in `CONFLICTS`. Picking one side takes the other back (`dropConflicts`), options that would do so are shown muted (`contradicted`), the clash note only shows for imported or old recipes, and the recipe test forbids them in built-ins. The editor lays chips out with `optionLines`: one line per group, named in `GROUP_LABEL`, then a 可多選 line, so a new group needs a label (`lines.test.ts` checks).
- `core/taxonomy.ts` labels the `Occasion` and `Look` ids that built-in recipes use for filtering. Only 風景 (`travel`), 肖像 (`people`) and 通用 (`general`) are offered; the retired `pet`, `milestone` and `everyday` fold into them through `OCCASION_OF`, so filter with `inOccasion`, never `occasions.includes`. Links to a retired id are rewritten to the one it folded into. It also labels the three modes (`MODES`: generate 從零生圖, transform 轉換照片, grade 照片調色). All are persisted ids. A mode narrows blocks and options through `modes`; most options are tagged `['generate', 'transform']` so 照片調色 offers only what grading can do, and `requiredBlocks('grade')` drops format, style and typography. 轉換照片 has one job, restyling the whole photo: its fixed rules (`MODE_RULES`: `RESTYLE`, `EACH_PHOTO`) say it, so the task block does not apply there (`modes: ['generate', 'grade']`) and is not required. Its old tasks (`tf-restyle`, `tf-bg`) stay in the library so saved recipes parse; a saved 轉換照片 recipe's task block is kept, unseen, and `switchMode` keeps task picks across modes for the way back. Both photo modes always ask for one result per uploaded photo (`EACH_PHOTO`); the old 每張各一 chip (`tf-each`) has `modes: []` so saved recipes that picked it do not say it twice. 照片調色's main task is 調色 (`tf-grade`) or 修光 (`tf-relight`), with 修正畫質 (`tf-enhance`) stacking on either; all stay within its fixed rules (nothing added, removed or redrawn).
- Built-in recipes must follow the recipe structure in PRODUCT.md: occasions, look, required blocks once each, canonical order, and at least one variable when generating. `src/data/__tests__/recipes.test.ts` enforces it. The library is being rebuilt one recipe at a time (the old recipes predated the current rules); the old ones live on as test fixtures in `src/core/__tests__/fixtures.ts`, so the sketch, mode and assembly tests keep real recipes. A recipe adapted from someone's prompt sets `source` to its platform, URL and author (`x` for X posts) with `adapted: true`, which the wall label credits as 改編自 rather than Source, and maps each sentence of the prompt to existing options; what the prompt leaves out but the structure requires takes a neutral pick. With no recipe for an occasion, its entry tile draws a stand-in new recipe (`Entry.tsx`, `standIn`).
- `core/assemble.ts` renders the `paragraph`, `sections` and `midjourney` formats. In Midjourney, aspect ratio and `avoid` become `--ar` / `--no` parameters.
- The format block keeps orientation (直式 / 橫式, `orient`) apart from ratio (`ratio`, with a `turned` sentence for the other orientation). `canvasOf` folds them into one shape for `assemble`, the sketch and `--ar`; `canvasLabel` names it in the interface. With no orientation picked a ratio keeps its own, so recipes saved before the split read the same. `r-16-9` predates the split: it is no longer offered but still renders.
- `core/parse.ts` is the rule-based importer (no LLM): ALL-CAPS headings and `標籤：` lines become blocks, and `【x】` / `[x]` / `{x}` become variables.
- `App.tsx` owns all state and the view, which lives in the hash (`#/`, `#/<occasion>` or `#/all`, `#/favorites`, `#/mine`, `#/import`, `#/edit`) so the back button works without path routes. `working` is a clone of the opened recipe. Edits to a recipe in `mine` save automatically; edits to built-in recipes stay in `working` until the user saves a copy. ＋ 新建 makes a `draft-` recipe that lives only in `working` until saved, with every required choice already picked (`core/defaults.ts`: `SLOTS`, `withDefaults`; the canvas starts as an Instagram story, 9:16). Required choices act as radio buttons: `isLockedPick` stops the only pick being clicked away, and a pick whose conflicts empty a required choice refills it (`refill`). The click logic lives in `settle` (`core/defaults.ts`): take back what contradicts the pick, then refill emptied required choices; the editor and `conflicts.test.ts` share it. That test clicks every offered chip in every mode on a new recipe and expects no contradiction and no empty required choice, and checks the table itself: real ids, no duplicates, no pair already excluded by a group, no pair that never meets in one mode. A contradiction with many partners uses `against(id, [...])` in `CONFLICTS`. Built-in and saved recipes are not filled on open, so their prompts never change behind the user.
- `core/sketch.ts` turns a recipe into a `SketchSpec` (ratio, split layout, technique, palette, motif, framing, text) by rules; `components/Sketch.tsx` draws it as SVG in two layers (DESIGN.md, The One-Scene, Many-Hands Rule): the scene comes from the content blocks (the portrait's `cast`: count, crop, pet, bond), the hand from the one main style (`look`, the style block's 主要風格 group). The 風景 street's landmark comes from the place the recipe names (`landmarkOf`: its 地點 decides when written, and a 地點 with no known landmark gives none, so the street draws a row of town buildings (`townRow`); without a 地點, its topic, then variables and free text; a recipe that names no known place also gets the plain street), and 風景 shows no people unless a 人物 option is picked. Keep the main styles offered in each mode a short list (about eight; `lines.test.ts` lists them); retire one with `hideIn` rather than removing it. A new main style needs a `LOOK_OF` entry in `sketch.ts` and a case in `Region`; a 畫材 option (the style block's `medium` group) maps through `MEDIUM_OF` to a painter in `paintMedium` and a texture in `mediumFilter`, drawn over any drawn look. 主題內容 holds the user's own `topic` (required in 從零生圖: `requiredBlocks('generate')` includes subject, done only with a topic or free text) and optional `place`, rendered ahead of its options (`topicOf`); `withDefaults` adds an empty 主題內容 to a new 從零生圖 recipe so its fields show. The 色彩 block's `background` (#rrggbb, from the color picker) is said as an English color name plus the code (`colorName`) and becomes the plate's paper; a new scene element must not depend on the style. The motif follows the occasion the gallery is showing. The seed comes from the recipe id, so a plate keeps its wobble while the user edits. Sketches are labelled as illustrations and must never be presented as AI output. A library recipe may carry a real result the owner made with its prompt (`Recipe.result`, an image in `src/data/results/`, drawn by `components/Result.tsx` with an AI 成果 tag in place of the sketch); a saved copy drops it. Never add a result that was not made with the recipe's own prompt, and keep the recipe's assembled prompt pinned in `recipes.test.ts` so later wording changes cannot drift from what made the image.
- `translate.ts` turns the Chinese in a Midjourney copy into English with Chrome's on-device Translator API (`core/cjk.ts` finds the Chinese runs, so the English around them stays word for word); nothing is sent to a server. Creating a translator that must download its model uses up the click, after which the clipboard refuses the copy, and the clipboard only accepts a copy within a few seconds of the click: so phrases are translated ahead while the user edits (`warmUp`), and a copy never waits on a download (it copies as written, then `prepareTranslator`). The automated test browser cannot download the model, so check real translation in desktop Chrome.
- `core/structure.ts` lists the required blocks; the editor uses it to show what a recipe still lacks, and the recipe test uses it to enforce built-in recipes.
- `core/steps.ts` groups block kinds into the editor's five guided steps (一步一步). Every kind, including `custom`, belongs to exactly one step; a new block kind needs a step, or `steps.test.ts` fails. Steps only group the editor and never reorder the prompt; a step can take another name and hint in a mode (`in`: 畫什麼 is 留住什麼 in 轉換照片), applied by `stepsFor`. A library recipe (not in `mine`, not a draft) keeps its mode: the mode control locks the other two and says to save a copy to change it. In 從零生圖 and 轉換照片 its look is settled, so `stepsFor(recipe, true)` offers 填寫必要參數 (`PARAMS_STEP`, its variables, when it has any), 做什麼 (the canvas and, in 轉換照片, the optional 原照並排; never the task, which would change the settled style) and 怎麼排 only, and 全部展開 shows only those blocks (`libraryKinds`); 照片調色 keeps its steps. Saving a copy opens every step again. 全部展開 shows the recipe's blocks in their own order.
- `store.ts` persists `mine`, `favorites`, `format`, `working`, `promptOpen` and `editorView` to localStorage under the `prompt-studio:` prefix. `theme.ts` adds `theme` (system / light / dark) and `style`.
- `themes.css` holds every color and radius token, one light and one dark block per style; `styles.css` holds layout and only reads the tokens. `skins/<style>.css` draws what tokens cannot express; `FONTS` in `theme.ts` loads a style's typeface on first use. `theme.ts` sets `data-theme` and `data-style` on `<html>`. To add a style, add both blocks and an entry in `STYLES`; `themes.test.ts` checks token completeness and AA contrast.

### Things that break quietly

- **Option ids are persisted data.** Saved recipes in users' browsers refer to them, and an unknown id is skipped without an error. Do not rename or remove ids, and keep `Recipe` changes compatible with stored JSON, since there is no migration step.
- **`Segment.blockIndex` links the preview to the editor** for hover and changed-sentence highlighting. It must be the index in `recipe.blocks`, not the index among rendered segments. The one exception is a mode's fixed rules (`MODE_RULES`, inserted by `assemble` right after the task): they use `-1`, and the editor's locked 固定規則 row hovers as `-1` too.
- **`WallLabel.tsx` rebuilds the separators between segments itself** (`sep`) and typesets the avoid segment separately. If the joining logic in `assemble` changes, update it too, or the preview will differ from the copied text.
- **Mode-specific blocks and options are hidden in the other mode, but a block with free text always shows** (`blockApplies`), so imported text never disappears.
- **The inline script in `index.html` repeats the theme logic of `theme.ts`** so the first paint has the right colors. Change the storage keys or attributes in both places. Style ids are persisted too.

### Crawler

`scripts/crawl/` fetches popular Civitai posts, filters them (`filter.ts`) and writes a Markdown digest (`digest.ts`). `.github/workflows/crawl.yml` runs it weekly and opens a GitHub issue. The crawler is inspiration for the owner only: it never writes recipes or anything the site ships. To add a platform, write a fetcher that returns `RawPost[]`.

- Node runs the scripts directly by stripping types, with no bundler. Runtime imports need the `.ts` extension, including inside any `src/` file the crawler loads. Vite and vitest accept extensionless imports, so only `npm run crawl` reveals the mistake. CI uses Node 24.
- Prompts, titles and author names in the digest are other people's text. Prompts go in fenced code blocks with backticks replaced, and names go through `plain`, so they cannot format the issue or mention anyone.

### Deployment

`.github/workflows/deploy.yml` checks every PR and deploys `main` to GitHub Pages under `/prompt-studio/`. `base: './'` in `vite.config.ts` keeps asset paths relative so the build also works at a domain root. This relies on the app being a single page: adding path-based routes needs an absolute `base` and a fallback page. Reference files in `public/` through `import.meta.env.BASE_URL`, not `/file`.

## Commits and pull requests

- Commit messages and PR titles use Conventional Commits with an English description: `<type>(<scope>): <description>`. Types and scopes are listed in `README.md`.
- PR descriptions are in Traditional Chinese and follow `.github/PULL_REQUEST_TEMPLATE.md`. `gh pr create --body` bypasses the template, so fill in its sections yourself. Tick only checks that were actually run.

## Product and design constraints

Read `PRODUCT.md` before changing scope or behavior, and `DESIGN.md` before any UI work. The rules most likely to be missed:

- Interface copy is Traditional Chinese. Prompt fragments in the block library are English; free text the user types may be Chinese and is kept as written. Keep chip labels short (two to four characters where possible): the group name in front of the line already gives the context.
- Crawled and imported prompts keep their source URL and author when known.
- Do not scrape Threads or Instagram. Use official APIs or paste import.
- Do not add an online translation service: what users type stays in the browser. Browsers without Chrome's on-device translator copy Chinese as written, with a warning (the owner's decision).
- Do not fabricate thumbnails, users or engagement numbers.
- The accent (`--accent`, gallery blue by default) marks only what the user touched, plus focus and links. Selected states use `--on` (ink black by default). No shadows for elevation.
- Chips keep Inter Tight for Latin and digits in every style (`--font-chip`), so rows wrap the same everywhere. The top bar reads `--bar*` tokens.
- Styles change color, typeface, corner radius and zero-layout decoration only, never size, spacing or position. In the handwritten style, the prompt body, typed input and numbers stay in the regular face. Do not hardcode colors or radii in `styles.css`.
- `sample/` holds private source prompts. Never commit it.
