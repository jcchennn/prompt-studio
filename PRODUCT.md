# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Delegated: Vite + React + TypeScript static site, deployed to GitHub Pages. No server. A weekly crawler in GitHub Actions opens a GitHub issue with inspiration for the owner; it does not publish anything to the site.

## Users

Primary user is the owner: someone who wants to turn a personal memory (a trip, time with family and friends, a pet, an ordinary day) into a styled image with ChatGPT, Gemini or Meta AI. They arrive knowing what they want to keep ("our Kyoto trip", "grandma's birthday dinner"), usually with photos, and want a ready-to-paste prompt fast. May open to the public later; nothing should block that.

## Product Purpose

A personal style-recipe tool for keepsake images. Two ways in:

- **From a recipe**: pick what memory you are keeping, browse a gallery of recipes suited to it, fill in the variables (place, people, date, a line of text), preview and copy.
- **From scratch**: a prominent New button opens an empty recipe, and the user stacks blocks one by one.

Success: from "I want to keep this memory" to a copied, high-quality prompt in under a minute.

## Positioning

A small, curated set of recipes that all share one prompt structure, instead of a large library of other people's prompts. Every recipe is a reusable template: change the subject, keep the style. Quality and consistency over quantity.

## Entry: what memory are you keeping

The site opens on a short home page that asks 這次想留下什麼回憶？ and says what the tool does and how, with a way into the library and the New button. The recipe library itself is one page of every recipe, filtered first by occasion, then by look and input, so an occasion with few recipes never leads to an empty page. Occasions sort by what the photo shows, not by event or time, so each photo has one obvious place:

| Occasion | Typical input | Typical variables |
|---|---|---|
| 風景 Places | Trip photos, city and nature shots, or just a place name | place, date, companions |
| 肖像 Portraits | People and pets: portraits, group photos, birthdays and weddings | names, pet name, a short line |
| 物品 Objects | Food, desks, objects and small things carried along | event, a short line |

A recipe that works whatever the photo shows (a layout, a poster, a whole-photo restyle) carries all three occasions, so it is found under each filter; there is no separate "any photo" occasion. Earlier versions offered 旅行, 親友, 寵物, 日常, 紀念日 and 通用; their ids live on in saved recipes and links, folded into the three above (寵物 and 紀念日 into 肖像, 日常 into 物品, and 通用 listed under all three).

A recipe belongs to one or more occasions. Choosing an occasion filters recipes; it never hides the copy action or the editor.

## Recipe structure (the consistency rule)

Every built-in recipe carries this metadata (the library is being rebuilt to the current rules, one recipe at a time):

- **Occasions**: one or more of the occasions above
- **Look**: one style family, used for filtering (illustration, print, photo, craft)
- **Input**: `generate` 從零生圖 (from text only), `transform` 轉換照片 (turns uploaded photos into something new) or `grade` 照片調色 (keeps the photo and changes only its color and light). Each mode offers only the blocks and options that make sense for it, so 照片調色 has no canvas, composition, lettering, preserve list or illustration styles. 照片調色 also adds fixed ground rules right after the task that no option can change: the photo stays untouched (nothing added, moved or redrawn; faces, makeup, hair and background as they are; no crop) and must still look like a real camera photo, with no fake AI look. Both photo modes make one result per uploaded photo and never combine photos; 轉換照片 always restyles the whole photo (no background swaps or clean-ups: those are photo edits, not styled memories)
- **Variables**: at least one for `generate`. Labels in Chinese, with an English label for the English interface, sensible defaults

Its blocks follow the block library's order. Required blocks are marked ●, optional ones ○:

| # | Block | |
|---|---|---|
| 1 | Task: what to make (`transform` has none to choose: it always restyles the whole photo, one result per photo, as fixed rules) | ● for `generate` and `grade` |
| 2 | Original photo: keep the photo itself beside the artwork, with its position (top, bottom, left, right) and share (½, ⅓, ⅔) | ○ `transform` only |
| 3 | Preserve: what must stay true to the photo | ● for `transform` and `grade` |
| 4 | Subject: what to draw, in the user's own words (主題, plus an optional 地點), then what must appear | ● for `generate` (the topic) |
| 5 | Style: medium and technique | ● except `grade`, where it is an optional film or editorial look |
| 6 | Format: orientation, aspect ratio (including an A6 postcard) and layout | ● except `grade` |
| 7 | Composition | ○ |
| 8 | Characters: how people and animals are drawn | ○ |
| 9 | Color | ● |
| 10 | Text in image: none, or where and what | ● except `grade` |
| 11 | Mood | ● |
| 12 | Avoid | ● |
| 13 | Priority: what wins when rules conflict | ● |

The order is front-loaded for image models. The opening carries the most weight, strongly in Midjourney and CLIP-based models and less so in chat-based tools, so it says what to make, what to keep, the subject and the style. Details follow. Negatives come late, because in plain text they are weak and can even pull the unwanted thing in; Midjourney gets them as `--no`. The priority line closes the prompt as a recap. Free-text custom blocks sit right after the block they explain.

Free-text custom blocks may sit anywhere. A recipe that cannot be expressed in this structure does not go in the built-in set; a test enforces this. User-made and imported recipes are not forced into it, but the editor shows which required blocks are missing.

## Style range

All current built-in styles stay, grouped into a few looks so the gallery can be filtered by occasion, look and input. New styles join only if they fit the recipe structure and an occasion. The preferred direction is warm, handmade, printed or paper-based looks that suit personal memories.

| Look | Recipes |
|---|---|
| 插畫 Illustration | travel picture book, folk flat doodle, photo-and-drawing editorial poster, photo above a watercolor tile mosaic, city-name postcard with a scene in each letter |
| 版畫印刷 Print | ukiyo-e woodblock, risograph poster |
| 攝影 Photo | 35mm film grading, tilt-shift miniature |
| 立體手作 Craft | claymation character |

## Gallery and preview

- Recipes are shown as a gallery of cards, not a sidebar list.
- Each card and the editor show a **rule-based sketch preview**: an SVG drawn in code from the recipe's blocks (aspect ratio, layout, palette, line quality, texture, text placement), with a stand-in subject that changes with the style and occasion.
- The sketch is clearly labelled as an illustration of the recipe, never presented as an AI result. It is not a thumbnail of real output, so it does not break the no-fabrication rule.
- A library recipe may show, in place of its sketch, a real result the owner made with that recipe's own prompt (`result`). It is tagged AI 成果 wherever it appears, and the editor says when the recipe has been changed since. Never show a result that was not made with the recipe's prompt.

## Inspiration (crawler)

- The crawler gathers popular prompts (Civitai today) each week and opens a GitHub issue for the owner to read, not for users to copy.
- Crawled prompts are not recipes and do not appear in the recipe library. When one is worth keeping, the owner rewrites it by hand into the recipe structure, and the recipe credits the source.
- Threads and Instagram content enters only through paste import; Meta platforms are never scraped.

## Capabilities and Constraints

- Option fragments in prompts are English. Free text the user writes may be Chinese and goes into the prompt as written (a Chinese sentence without an ending gets 。); copying in the Midjourney format translates the Chinese parts to English with the browser's on-device translator (Chrome's Translator API), so the text never leaves the browser; other browsers copy it as written, with a warning. Interface copy is Traditional Chinese (Taiwan usage) and English, picked by the user or taken from the browser's language; the prompt is English in either.
- The product never calls an image model; the photo is given to the AI tool separately, and the prompt only describes the transform.
- Favorites and user recipes live in the browser (localStorage); no accounts.
- Paste import decomposes text by rules, without an LLM, and the result is mapped onto the recipe structure.
- Recipes derived from someone else's prompt keep its source URL and author.

## Evidence on Hand

- Three real saved prompts in `sample/` (local only, not committed): a one-paragraph photo restyle, a sectioned editorial poster, and a Chinese travel picture book template with placeholders. All three are reusable templates, which is the model for every recipe.
- The first Civitai crawl (11 prompts, formerly `src/data/community.json`) showed that popular prompts there describe one specific artwork rather than a reusable style. That is why the crawler was demoted to inspiration.
- No users or usage data exist yet, and the only real results are the owner's own (`result` on a library recipe); do not fabricate any.

## Product Principles

1. Memory first: start from what the user wants to keep, not from a style catalogue. Starting from scratch is always one click away.
2. One structure: every recipe has the same parts in the same order, so recipes are comparable and easy to adapt.
3. Templates, not artworks: a recipe must work for the user's own subject, not only reproduce someone else's image.
4. Few and good: a small, curated style range beats a large, inconsistent library.
5. Copy is the finish line: the copy action is always one step away and always yields a complete prompt.
6. Credit the source.
