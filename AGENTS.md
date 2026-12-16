# AGENTS.md

This file provides guidance to AI coding agents (Claude Code, Codex, Cursor, etc.) when working with code in this repository.

Prompt Studio is a static Vite + React + TypeScript site that builds image-generation prompts: pick a recipe, adjust its blocks, preview the assembled prompt, copy it into ChatGPT / Gemini / Midjourney. There is no backend, and the app never calls an image model.

## Commands

```bash
npm run dev                                        # http://localhost:5173
npm run build                                      # tsc -b && vite build, output in dist/
npm run lint
npm test                                           # vitest run, all tests
npx vitest run src/core/__tests__/core.test.ts     # one file
npx vitest run -t "midjourney emits"               # one test by name
npm run crawl -- --dry-run                         # real Civitai request, prints the summary, leaves community.json alone
npm run crawl                                      # same, and writes src/data/community.json
```

- Test files are excluded from `tsc -b`, and vitest does not typecheck, so type errors in tests go unreported.
- The `parsePrompt` tests for samples a, b and c return early when the gitignored `sample/` folder is missing. They still show as passed, so a green run in CI does not cover them.

## Architecture

Everything revolves around `Recipe` (`src/core/types.ts`): an ordered list of `BlockValue`s plus variables and a source. A block holds selected option **ids** and/or free `text`, which may contain `{{key}}` variables.

```
built-in recipes (data/recipes.ts) ─┐
crawled recipes (community.json) ───┼─> Recipe ─> assemble(recipe, format) ─> { segments, text } ─> preview / copy
pasted text ─> parsePrompt() ───────┘
```

- `core/blocks.ts` is the option library. Each option maps a Chinese chip label to the English fragment it contributes. Array order is the canonical order used when the editor inserts a block.
- `core/assemble.ts` renders the `paragraph`, `sections` and `midjourney` formats. In Midjourney, aspect ratio and `avoid` become `--ar` / `--no` parameters.
- `core/parse.ts` is the rule-based importer (no LLM): ALL-CAPS headings and `標籤：` lines become blocks, and `【x】` / `[x]` / `{x}` become variables.
- `App.tsx` owns all state. `working` is a clone of the opened recipe. Edits to a recipe in `mine` save automatically; edits to built-in or community recipes stay in `working` until the user saves a copy.
- `store.ts` persists `mine`, `favorites`, `format` and `working` to localStorage under the `prompt-studio:` prefix. `theme.ts` adds `theme` (system / light / dark) and `style`.
- `themes.css` holds every color and radius token, one light and one dark block per style; `styles.css` holds layout and only reads the tokens. `skins/<style>.css` draws what tokens cannot express; `FONTS` in `theme.ts` loads a style's typeface on first use. `theme.ts` sets `data-theme` and `data-style` on `<html>`. To add a style, add both blocks and an entry in `STYLES`; `themes.test.ts` checks token completeness and AA contrast.

### Things that break quietly

- **Option ids are persisted data.** Saved recipes in users' browsers refer to them, and an unknown id is skipped without an error. Do not rename or remove ids, and keep `Recipe` changes compatible with stored JSON, since there is no migration step.
- **`Segment.blockIndex` links the preview to the editor** for hover and changed-sentence highlighting. It must be the index in `recipe.blocks`, not the index among rendered segments.
- **`WallLabel.tsx` rebuilds the separators between segments itself** (`sep`) and typesets the avoid segment separately. If the joining logic in `assemble` changes, update it too, or the preview will differ from the copied text.
- **Mode-specific blocks and options are hidden in the other mode, but a block with free text always shows** (`blockApplies`), so imported text never disappears.
- **The inline script in `index.html` repeats the theme logic of `theme.ts`** so the first paint has the right colors. Change the storage keys or attributes in both places. Style ids are persisted too.

### Crawler

`scripts/crawl/` fetches popular Civitai posts, filters them, and prepends the accepted ones to `community.json`. `.github/workflows/crawl.yml` runs it weekly and opens or updates a PR on `crawl/community` for manual review. To add a platform, write a fetcher that returns `RawPost[]`; filtering and conversion in `recipe.ts` are shared.

- Node runs the scripts directly by stripping types, with no bundler. Runtime imports need the `.ts` extension, including inside any `src/core` file the crawler loads (currently `parse.ts`). Vite and vitest accept extensionless imports, so only `npm run crawl` reveals the mistake. CI uses Node 24.
- `splitBlocks` must never reword or reorder: assembling a crawled recipe as `paragraph` has to return the original prompt with only whitespace normalized. A test covers this.

### Deployment

`.github/workflows/deploy.yml` checks every PR and deploys `main` to GitHub Pages under `/prompt-studio/`. `base: './'` in `vite.config.ts` keeps asset paths relative so the build also works at a domain root. This relies on the app being a single page: adding path-based routes needs an absolute `base` and a fallback page. Reference files in `public/` through `import.meta.env.BASE_URL`, not `/file`.

## Commits and pull requests

- Commit messages and PR titles use Conventional Commits with an English description: `<type>(<scope>): <description>`. Types and scopes are listed in `README.md`.
- PR descriptions are in Traditional Chinese and follow `.github/PULL_REQUEST_TEMPLATE.md`. `gh pr create --body` bypasses the template, so fill in its sections yourself. Tick only checks that were actually run.

## Product and design constraints

Read `PRODUCT.md` before changing scope or behavior, and `DESIGN.md` before any UI work. The rules most likely to be missed:

- Interface copy is Traditional Chinese. Prompt fragments in the block library are English.
- Crawled and imported prompts keep their source URL and author when known.
- Do not scrape Threads or Instagram. Use official APIs or paste import.
- Do not fabricate thumbnails, users or engagement numbers.
- The accent (`--accent`, gallery blue by default) marks only what the user touched, plus focus and links. Selected states use `--on` (ink black by default). No shadows for elevation.
- Chips keep Inter Tight for Latin and digits in every style (`--font-chip`), so rows wrap the same everywhere. The top bar reads `--bar*` tokens.
- Styles change color, typeface, corner radius and zero-layout decoration only, never size, spacing or position. In the handwritten style, the prompt body, typed input and numbers stay in the regular face. Do not hardcode colors or radii in `styles.css`.
- `sample/` holds private source prompts. Never commit it.
