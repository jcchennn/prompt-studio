import { ArrowRight, Plus } from 'lucide-react'

/** What the tool does, in the order the user does it. */
const HOW: { title: string; text: string }[] = [
  { title: '挑一份配方，或從空白新建', text: '配方是一組排好的積木：做什麼、畫什麼、什麼風格、怎麼排。' },
  { title: '換上你的內容', text: '一步一步填地點、人名或一句話；示意圖會跟著畫出版面、配色和筆觸。' },
  { title: '複製 prompt', text: '貼到 ChatGPT、Gemini 或 Midjourney。轉換照片和調色時，記得一起上傳照片。' },
]

/** The home page: what the tool is for and how it works. The recipes themselves live in 配方庫. */
export function Entry({ onBrowse, onNew }: { onBrowse: () => void; onNew: () => void }) {
  return (
    <main className="page entry" id="main">
      <header className="intro">
        <h1>這次想留下什麼回憶？</h1>
        <p className="intro-lede">把一趟旅行、一張合照或平常的一天，變成有風格的圖。挑一份配方、換上你的內容，複製 prompt 到 AI 生圖工具就好。</p>
        <div className="intro-actions">
          <button className="btn primary" onClick={onBrowse}>
            逛配方庫 <ArrowRight size={14} />
          </button>
          <button className="btn" onClick={onNew}>
            <Plus size={14} /> 從空白新建
          </button>
        </div>
      </header>

      <section className="intro-section" aria-labelledby="how-h">
        <h2 id="how-h">怎麼用</h2>
        <ol className="how">
          {HOW.map((h, i) => (
            <li key={h.title}>
              <span className="how-n">{i + 1}</span>
              <span className="how-title">{h.title}</span>
              <span className="how-text">{h.text}</span>
            </li>
          ))}
        </ol>
        <p className="entry-note">不用登入。你存的配方和收藏只留在這個瀏覽器裡，不會傳到任何伺服器。</p>
      </section>
    </main>
  )
}
