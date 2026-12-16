# Prompt Studio

圖片生成與照片調整的 prompt 產生器：選配方 → 點選積木調整細節 → 即時預覽 → 複製到 ChatGPT / Gemini / Meta AI / Midjourney。

## 開發

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 組裝器、匯入解析、爬蟲篩選的測試
npm run crawl      # 抓熱門 prompt 寫入 community.json（加 -- --dry-run 只預覽）
npm run build      # 輸出到 dist/
```

## 結構

| 路徑 | 說明 |
|---|---|
| `src/core/blocks.ts` | 積木選項庫：每個中文選項對應一段英文 prompt |
| `src/core/assemble.ts` | 把配方組成 prompt，支援 段落 / 分段 / Midjourney 三種格式 |
| `src/core/parse.ts` | 規則式匯入：大寫標題、`標籤：`、`【變數】` |
| `src/data/recipes.ts` | 內建配方 |
| `src/data/community.json` | 爬蟲寫入的社群配方，顯示在「熱門」分頁 |
| `scripts/crawl/` | 爬蟲：`civitai.ts` 抓資料，`recipe.ts` 篩選並拆成積木 |

收藏和「我的配方」存在瀏覽器 localStorage，換瀏覽器不會同步。

## 每週自動抓熱門 prompt

`.github/workflows/crawl.yml` 每週一 09:17（台北時間）從 Civitai 抓當週回應最多的圖片 prompt，篩選後開一個 PR。合併 PR 就等於審核通過並上線；不想收錄的，先在 PR 裡從 `community.json` 刪掉那一筆。也可以在 GitHub 的 Actions 頁面手動執行。

第一次使用前，要到 repo 的 Settings → Actions → General，勾選 **Allow GitHub Actions to create and approve pull requests**。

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

每週爬蟲自動開的 PR 標題也照這個格式，內文則是收錄清單，不套用模板。

## 部署到 Cloudflare Pages

1. 把 repo 推到 GitHub
2. Cloudflare Dashboard → Workers & Pages → Create → Pages → 連結這個 repo
3. Framework preset 選 **Vite**（Build command `npm run build`、Output directory `dist`）
4. 之後每次 push 到 main 會自動重新部署

免費方案即可：靜態網站流量不限，每月 500 次建置。

## 本機私人資料

`sample/` 放自己收藏的原始 prompt，已在 `.gitignore` 排除，不會上 git。要用的話，在網站的「匯入」分頁貼上即可。
