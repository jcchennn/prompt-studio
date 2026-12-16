# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Delegated: Vite + React + TypeScript static site. Scheduled crawling runs in GitHub Actions (cron), writes recipe JSON into the repo, and redeploys the static site. Chosen because the product needs no server for the MVP and a static site + cron keeps hosting at zero cost.

## Users

Primary user is the owner: someone who sees image-generation prompts shared on social media (mainly Threads / Instagram), saves them, and later cannot find or adapt them. They come back with a concrete intent ("turn this photo into a folk-doodle illustration", "make a retro travel-picturebook of Kyoto") and want a ready-to-paste prompt fast. May open to the public later; nothing in the MVP should block that.

## Product Purpose

A prompt builder for image generation and photo restyling. The user picks a style, adjusts details, previews the assembled prompt live, and copies it into their own AI tool (ChatGPT, Gemini, Meta AI, Midjourney, etc.). Success: going from intent to a copied, high-quality prompt in under a minute, without hunting through saved posts.

## Positioning

Shared prompts are decomposed into reusable, editable parts (task, subject variables, format, preserve rules, style, color, typography, mood, avoid, priority) instead of being stored as opaque text. A community prompt becomes a recipe whose parts can be swapped and recombined.

## Operating Context

- Source material is long-form prompts copied from social posts; they mix free paragraphs, labelled sections, and fill-in placeholders such as 【倫敦】.
- Two job types: text-to-image generation, and transforming an uploaded photo (the AI tool receives the photo separately; the prompt only describes the transform).
- The output is pasted into a third-party tool; the product never calls an image model itself in the MVP.

## Capabilities and Constraints

- Output prompts are English only. Interface copy is Traditional Chinese.
- Favorites and user-created recipes live in the browser (localStorage) for the MVP; no accounts.
- Scheduled ingestion sources: Threads / Instagram and prompt-sharing sites (Civitai etc.). Meta platforms restrict scraping; ingestion there must use official APIs or a paste-link/paste-text import, not unauthorised scraping.
- Ingested prompts keep source URL and author for attribution.
- Prompts are decomposed by rules, without an LLM. Deploy host is GitHub Pages; Cloudflare Pages stays an option.
- Crawled recipes are reviewed by the owner in a weekly pull request before they go live. Civitai is the only automated source so far; Threads and Instagram content comes in through paste import.

## Evidence on Hand

- Three real saved prompts in `sample/` (local only, not committed): a one-paragraph photo-restyle prompt, a sectioned editorial-poster prompt, and a Chinese travel-picturebook template with placeholders. No real thumbnails, users, or usage data exist yet; do not fabricate any.

## Product Principles

1. Copy is the finish line: the copy action is always one step away and always yields a complete prompt.
2. Recipes, not snippets: every saved or ingested prompt is decomposed into editable parts.
3. Credit the source: ingested prompts always link back to where they came from.
4. Findable later: everything is searchable by style, task type, and tag, because finding again is the original pain.
