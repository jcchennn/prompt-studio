import { Plus, RotateCcw, Save, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { blockApplies, optionsFor } from '../core/assemble'
import { BLOCK_BY_KIND, BLOCK_ORDER, BLOCKS, blockLabel } from '../core/blocks'
import type { BlockKind, BlockValue, Recipe, TaskMode, VarDef } from '../core/types'

interface Props {
  recipe: Recipe
  isMine: boolean
  dirty: boolean
  missing: Set<string>
  linkedBlock: number | null
  onHoverBlock: (i: number | null) => void
  onChange: (r: Recipe, changedBlock?: number) => void
  onReset: () => void
  onSaveCopy: () => void
  onDelete: () => void
}

export function Editor({ recipe, isMine, dirty, missing, linkedBlock, onHoverBlock, onChange, onReset, onSaveCopy, onDelete }: Props) {
  const [openText, setOpenText] = useState<Set<number>>(new Set())

  const setBlock = (i: number, next: BlockValue) => {
    const blocks = recipe.blocks.slice()
    blocks[i] = next
    onChange({ ...recipe, blocks }, i)
  }

  const toggle = (i: number, id: string) => {
    const b = recipe.blocks[i]
    const def = b.kind === 'custom' ? undefined : BLOCK_BY_KIND[b.kind]
    const on = b.options.includes(id)
    const options = on ? b.options.filter((x) => x !== id) : def?.single ? [id] : [...b.options, id]
    setBlock(i, { ...b, options })
  }

  const removeBlock = (i: number) => {
    onChange({ ...recipe, blocks: recipe.blocks.filter((_, j) => j !== i) })
  }

  const addBlock = (kind: BlockKind) => {
    const blocks = recipe.blocks.slice()
    const order = BLOCK_ORDER.indexOf(kind)
    let at = blocks.findIndex((b) => BLOCK_ORDER.indexOf(b.kind) > order)
    if (at < 0) at = blocks.length
    blocks.splice(at, 0, { kind, options: [], text: kind === 'custom' ? '' : undefined })
    if (kind === 'custom') setOpenText(new Set([...openText, at]))
    onChange({ ...recipe, blocks }, at)
  }

  const setVar = (key: string, value: string) => {
    const variables: VarDef[] = recipe.variables.map((v) => (v.key === key ? { ...v, value } : v))
    const changed = recipe.blocks.findIndex((b) => b.text?.includes(`{{${key}}}`))
    onChange({ ...recipe, variables }, changed >= 0 ? changed : undefined)
  }

  const setMode = (mode: TaskMode) => {
    if (mode === recipe.mode) return
    // Task options are mode-specific: switch to the first option of the new mode.
    const blocks = recipe.blocks.map((b) =>
      b.kind === 'task' && !b.text ? { ...b, options: [optionsFor(BLOCK_BY_KIND.task, mode)[0].id] } : b,
    )
    onChange({ ...recipe, mode, blocks })
  }

  const present = new Set(recipe.blocks.map((b) => b.kind))
  const addable = BLOCKS.filter((d) => !present.has(d.kind) && (!d.modes || d.modes.includes(recipe.mode)))

  return (
    <main className="editor" id="editor">
      <div className="ed-head">
        {isMine ? (
          <label className="vh" htmlFor="title">配方名稱</label>
        ) : (
          <h1>編輯積木</h1>
        )}
        {isMine && (
          <input
            id="title"
            className="title-input"
            value={recipe.title}
            onChange={(e) => onChange({ ...recipe, title: e.target.value })}
          />
        )}
        <div className="ed-actions">
          {dirty && !isMine && (
            <button className="btn ghost" onClick={onReset}>
              <RotateCcw size={14} /> 還原
            </button>
          )}
          {isMine ? (
            <button className="btn ghost" onClick={onDelete}>
              <Trash2 size={14} /> 刪除
            </button>
          ) : (
            <button className="btn" onClick={onSaveCopy}>
              <Save size={14} /> 另存為我的配方
            </button>
          )}
        </div>
      </div>

      <div className="segmented" role="group" aria-label="任務類型" style={{ marginBottom: 'var(--s4)' }}>
        <button aria-pressed={recipe.mode === 'generate'} onClick={() => setMode('generate')}>從零生圖</button>
        <button aria-pressed={recipe.mode === 'transform'} onClick={() => setMode('transform')}>轉換照片</button>
      </div>

      {recipe.variables.length > 0 && (
        <div className="vars">
          {recipe.variables.map((v) => (
            <div key={v.key} className={`var${missing.has(v.key) ? ' missing' : ''}`}>
              <label htmlFor={`var-${v.key}`}>{v.label}</label>
              <input
                id={`var-${v.key}`}
                value={v.value}
                placeholder={`輸入${v.label}`}
                aria-invalid={missing.has(v.key) || undefined}
                onChange={(e) => setVar(v.key, e.target.value)}
              />
            </div>
          ))}
        </div>
      )}

      {recipe.blocks.map((b, i) => {
        if (!blockApplies(b, recipe.mode)) return null
        const def = b.kind === 'custom' ? undefined : BLOCK_BY_KIND[b.kind]
        const opts = def ? optionsFor(def, recipe.mode) : []
        const textOpen = b.text !== undefined && (b.text !== '' || openText.has(i) || b.kind === 'custom')
        return (
          <section
            key={`${b.kind}-${i}`}
            className={`row${linkedBlock === i ? ' linked' : ''}`}
            onMouseEnter={() => onHoverBlock(i)}
            onMouseLeave={() => onHoverBlock(null)}
            aria-label={blockLabel(b.kind, b.heading)}
          >
            <h3>
              {blockLabel(b.kind, b.heading)}
              {def?.single && <span className="hint">單選</span>}
            </h3>
            <div>
              <div className="chips">
                {opts.map((o) => (
                  <button key={o.id} className="chip" aria-pressed={b.options.includes(o.id)} onClick={() => toggle(i, o.id)} title={o.text}>
                    {o.label}
                  </button>
                ))}
                {!textOpen && (
                  <button
                    className="chip add"
                    onClick={() => {
                      setOpenText(new Set([...openText, i]))
                      setBlock(i, { ...b, text: b.text ?? '' })
                    }}
                  >
                    <Plus size={12} style={{ verticalAlign: '-1px' }} /> 自訂文字
                  </button>
                )}
              </div>
              {textOpen && (
                <textarea
                  className="custom"
                  aria-label={`${blockLabel(b.kind, b.heading)}的自訂文字`}
                  placeholder="用英文寫一句補充，可以用 {{變數}}"
                  value={b.text ?? ''}
                  onChange={(e) => setBlock(i, { ...b, text: e.target.value })}
                />
              )}
            </div>
            <button className="remove" aria-label={`移除「${blockLabel(b.kind, b.heading)}」積木`} onClick={() => removeBlock(i)}>
              <X size={15} />
            </button>
          </section>
        )
      })}

      <div className="addblock">
        <span>加入積木</span>
        {addable.map((d) => (
          <button key={d.kind} className="chip add" onClick={() => addBlock(d.kind)}>
            <Plus size={12} style={{ verticalAlign: '-1px' }} /> {d.label}
          </button>
        ))}
        <button className="chip add" onClick={() => addBlock('custom')}>
          <Plus size={12} style={{ verticalAlign: '-1px' }} /> 自訂段落
        </button>
      </div>
    </main>
  )
}
