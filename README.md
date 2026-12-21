# Prompt Studio

把回憶做成圖的風格配方工具：選要留下的回憶 → 選配方或從零堆積木 → 即時預覽 → 複製到 ChatGPT / Gemini / Meta AI / Midjourney。產品方向見 [PRODUCT.md](PRODUCT.md)。

## 開發

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 組裝器、匯入解析、配方格式、爬蟲篩選的測試
npm run crawl      # 抓熱門 prompt，印出靈感週報（不會改動任何檔案）
npm run build      # 輸出到 dist/
```

## 結構

| 路徑 | 說明 |
|---|---|
| `src/core/blocks.ts` | 積木選項庫：每個中文選項對應一段英文 prompt；陣列順序就是堆疊順序 |
| `src/core/taxonomy.ts` | 用途（風景、肖像、物品）與風格類別 |
| `src/i18n/` | 介面語言：`zh-Hant.ts`、`en.ts` 是介面文字，`catalog.en.ts` 是積木選項和內建配方的英文名稱 |
| `src/core/structure.ts` | 配方格式的必要積木，編輯器提示和測試共用 |
| `src/core/sketch.ts` | 把配方換算成示意圖的規則：比例、版面、配色、筆觸、主體、文字 |
| `src/components/Sketch.tsx` | 把示意圖規則畫成 SVG |
| `src/components/Entry.tsx`、`Gallery.tsx` | 介紹首頁、配方庫（依回憶、風格、輸入篩選） |
| `src/core/assemble.ts` | 把配方組成 prompt，支援 段落 / 分段 / Midjourney 三種格式 |
| `src/core/parse.ts` | 規則式匯入：大寫標題、`標籤：`、`【變數】` |
| `src/themes.css` | 各風格的淺色、深色配色；新增風格時同步更新 `src/theme.ts` 的 `STYLES` |
| `src/skins/` | 各風格的字體與線條細節，例如「手寫筆記」的歪斜線條 |
| `src/data/recipes.ts` | 內建配方（依新規則逐一重建中，舊配方留在 `src/core/__tests__/fixtures.ts` 當測試資料），格式由 `src/data/__tests__/recipes.test.ts` 檢查 |
| `scripts/crawl/` | 靈感爬蟲：`civitai.ts` 抓資料，`filter.ts` 篩選，`digest.ts` 寫成週報 |

每個畫面有自己的網址路徑，瀏覽器的上一頁可以用：`/` 首頁、`/all`、`/travel` 等配方庫、`/edit` 編輯、`/import` 匯入（GitHub Pages 上前面多一段 `/prompt-studio`）。舊的 `#/travel` 連結仍可開啟，會自動換成新網址。

頂列的「＋ 新建」會開一個空白配方，存檔前只放在瀏覽器暫存，按「存成我的配方」才會進到「我的配方」。

示意圖是依積木用程式畫的 SVG，用來比較版面、配色和筆觸，不是 AI 生成的結果。新增風格或色彩選項時，到 `src/core/sketch.ts` 的 `TECHNIQUE`、`COLOR_OVERRIDE` 補上對應，否則會退回預設畫法。

收藏、「我的配方」和外觀設定存在瀏覽器 localStorage，換瀏覽器不會同步。

## 語言

介面有繁體中文和英文兩種，不管哪種語言，複製出來的 prompt 都是英文。第一次開啟時跟著瀏覽器語言（任何中文都顯示繁體中文，其他語言顯示英文），之後可以按頂列右側調色盤旁的地球圖示，從下拉選單切換，選擇會存在瀏覽器裡。

- 介面文字都放在 `src/i18n/zh-Hant.ts` 和 `src/i18n/en.ts`，元件裡不直接寫中文或英文。新增文字時兩個檔案都要加，結構不一致 TypeScript 和測試會擋下來。
- 積木選項、內建配方的中文名稱留在 `src/core/blocks.ts`、`src/data/recipes.ts`（方便用 `git log -S` 查名稱的調整歷史），英文名稱依 id 寫在 `src/i18n/catalog.en.ts`。新增選項或配方時沒補英文，`npm test` 會失敗。
- 文字要在地化，不要逐字翻譯：中文用台灣用語和「」引號；英文用 sentence case、彎引號（“ ”）、正確的單複數。
- 使用者自己取的配方名稱和輸入的文字不會被翻譯。

## 外觀

頂列右側的調色盤按鈕可以切換明暗（跟隨系統、淺色、深色）和風格（展牆、手寫筆記、貼紙圖鑑、機票夾）。風格只改配色、字體、線條與圓角，不改版面。

## 配方格式

內建配方都照同一套結構：有用途、風格類別，必要積木齊全，順序跟 `src/core/blocks.ts` 的積木庫一致。新增或修改內建配方後跑 `npm test`，不符合就會失敗。規則細節見 PRODUCT.md 的「Recipe structure」。

堆疊順序是照生圖模型的習慣排的：任務、要保留的部分、主體、風格放最前面，細節居中，「避免」放後面，「優先順序」收尾。

## 每週靈感週報

`.github/workflows/crawl.yml` 每週一 09:17（台北時間）從 Civitai 抓當週回應最多的圖片 prompt，篩選後開一個「靈感週報」issue。週報只是參考，不會出現在網站上；值得留下的，自己照配方格式改寫成內建配方，並註明出處。也可以在 GitHub 的 Actions 頁面手動執行。

公開 repo 如果 60 天沒有任何活動，GitHub 會自動停用排程，到 Actions 頁面重新啟用即可。

篩選規則：只收分級為安全的圖、300 個回應以上、120–1800 字元的英文句子；排除 Stable Diffusion 語法、模型觸發詞、標籤堆疊、近似重複的內容。每次最多 12 則，同作者最多 2 則。

要加新來源，寫一個回傳 `RawPost[]` 的函式，再到 `scripts/crawl/index.ts` 併進 `posts` 即可。

## Commit 與 PR 規範

Commit 訊息和 PR 標題都使用 [Conventional Commits](https://www.conventionalcommits.org/zh-hant/v1.0.0/)：

```
<type>(<scope>): <description>
```

| type | 用在 |
|---|---|
| `feat` | 新功能、新增配方或積木選項 |
| `fix` | 修正錯誤 |
| `docs` | 只改文件 |
| `style` | 只改程式碼排版，不影響行為（改 UI 外觀請用 `feat` 或 `fix`） |
| `refactor` | 重構，不改變行為 |
| `perf` | 改善效能 |
| `test` | 新增或修改測試 |
| `build` / `ci` | 建置與套件 / GitHub Actions |
| `chore` | 其他雜項 |

- `scope` 可省略，常用的有 `core`、`editor`、`import`、`crawl`、`data`
- `description` 用英文、祈使句、小寫開頭，結尾不加句號
- 破壞性變更在 type 或 scope 後面加 `!`，並在 commit 內文最後加上 `BREAKING CHANGE: 說明`

```
feat(import): support reddit links
fix(core): keep avoid terms in midjourney output
feat(core)!: rename block option ids
```

PR 內文用中文，依照 [PR 模板](.github/PULL_REQUEST_TEMPLATE.md) 填寫，開 PR 時 GitHub 會自動帶入：

- **為什麼**：要解決的問題或動機
- **改了什麼**：主要改動
- **怎麼驗證**：只勾實際做過的項目，手動測試寫出步驟
- **畫面**：有改 UI 才需要，附桌機與手機截圖
- **風險與相容性**：會影響既有資料或行為的地方，沒有就寫「無」


## 部署

網站是純靜態檔案，`npm run build` 產生的 `dist/` 放到靜態主機就能用。因為每個畫面有自己的路徑，有兩件事要注意：

- **子路徑**：資源用絕對路徑，預設放在網域根目錄。放在子路徑時，build 前設定 `BASE_PATH`，例如 `BASE_PATH=/prompt-studio/ npm run build`（`deploy.yml` 已自動帶入 repo 名稱）。
- **找不到的路徑**：直接開 `/travel` 這類網址時，主機要回傳網站本身。build 會把 `index.html` 複製成 `404.html`，GitHub Pages 和 Cloudflare Pages 都會用它（HTTP 狀態是 404，但畫面正常）。其他主機要設定把所有路徑導回 `index.html`。

| 做法 | 適合 | 需要設定 |
|---|---|---|
| **A. GitHub Pages**（目前使用） | 設定最少 | 啟用 Pages |
| B. Cloudflare Pages，連結 GitHub | 想要每個 PR 都有預覽網址 | Cloudflare 帳號 |
| C. Cloudflare Pages，由 GitHub Actions 部署 | 想用 Cloudflare，又要測試通過才部署 | Cloudflare 帳號與 API token |

> **換網址前先注意**：收藏和「我的配方」存在瀏覽器裡，而且跟著網址走。換到新網址後，原本的資料不會跟過去，目前也沒有匯出功能。

### A. GitHub Pages（目前使用）

網址：<https://jcchennn.github.io/prompt-studio/>

`.github/workflows/deploy.yml` 會自動執行：

- **開 PR 或更新 PR**：跑 lint、測試和 build，不部署
- **合併到 `main`**：檢查通過後部署，也可以在 Actions 頁面手動執行

如果是 fork 出去的 repo，要先到 Settings → Pages，把 Source 設為 **GitHub Actions**。

### B. Cloudflare Pages，連結 GitHub

1. Cloudflare Dashboard → Workers & Pages → Create → Pages → 連結這個 repo
2. Framework preset 選 **Vite**（Build command `npm run build`、Output directory `dist`）
3. 刪掉 `deploy.yml` 的 `deploy` job 和 `upload-pages-artifact` 步驟，保留 `check`

之後每次 push 到 `main` 會自動部署，PR 會有預覽網址。Cloudflare 不會等 `check` 通過；要一併跑測試，把 Build command 改成 `npm test && npm run build`。

### C. Cloudflare Pages，由 GitHub Actions 部署

1. 在 Cloudflare 建立 Pages 專案（Direct Upload），名稱用 `prompt-studio`
2. 建立有 **Cloudflare Pages：Edit** 權限的 API token
3. 到 repo 的 Settings → Secrets and variables → Actions，新增 `CLOUDFLARE_API_TOKEN` 和 `CLOUDFLARE_ACCOUNT_ID`
4. 刪掉 `deploy.yml` 的 `upload-pages-artifact` 步驟，並把 `deploy` job 換成：

```yaml
  deploy:
    if: github.ref == 'refs/heads/main'
    needs: check
    runs-on: ubuntu-latest
    timeout-minutes: 10
    concurrency: pages
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci && npm run build
      - run: npx wrangler pages deploy dist --project-name=prompt-studio --branch=main
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
```

B 和 C 的步驟還沒有實際部署過，改用時請先確認。確定搬走後，到 Settings → Pages 停用 GitHub Pages，避免留下舊版網站。

## 本機私人資料

`sample/` 放自己收藏的原始 prompt，已在 `.gitignore` 排除，不會上 git。要用的話，在網站的「匯入」分頁貼上即可。
