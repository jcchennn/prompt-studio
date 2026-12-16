import type { BlockDef, BlockKind } from './types'

/**
 * The block library. Every chip maps a Traditional Chinese label to the English
 * fragment it contributes to the final prompt. Order here is the canonical
 * assembly order: constraints first, the summary line last.
 */
export const BLOCKS: BlockDef[] = [
  {
    kind: 'task',
    label: '任務',
    heading: 'TASK',
    render: 'sentences',
    single: true,
    options: [
      { id: 'gen-illustration', label: '插畫', text: 'Create a single illustration.', modes: ['generate'] },
      { id: 'gen-photo', label: '寫實照片', text: 'Create a single photorealistic image.', modes: ['generate'] },
      { id: 'gen-poster', label: '海報', text: 'Create a single poster design.', modes: ['generate'] },
      { id: 'gen-character', label: '角色設計', text: 'Create a single character design.', modes: ['generate'] },
      { id: 'tf-restyle', label: '整張轉風格', text: 'Transform the entire uploaded image into a single new artwork in the style described below.', modes: ['transform'] },
      { id: 'tf-grade', label: '只調色調光', text: 'Retouch the uploaded photo: adjust only color, light and tone, keeping every subject and detail exactly as it is.', modes: ['transform'] },
      { id: 'tf-each', label: '每張各做一張', text: 'Create one independent result for each uploaded photo. Never combine photos into a collage.', modes: ['transform'] },
      { id: 'tf-bg', label: '只換背景', text: 'Replace only the background of the uploaded photo; keep the main subject untouched.', modes: ['transform'] },
    ],
  },
  {
    kind: 'subject',
    label: '主題內容',
    heading: 'SUBJECT',
    render: 'sentences',
    modes: ['generate'],
    options: [
      { id: 'real-landmarks', label: '真實地標', text: 'Use real, recognizable landmarks.' },
      { id: 'landmark-set', label: '主地標＋次地標', text: 'Include one main landmark slightly off-center, one secondary landmark, and one small distant scene half-hidden.' },
      { id: 'local-vehicle', label: '在地交通工具', text: 'Add one local means of transport.' },
      { id: 'daily-details', label: '日常小細節', text: 'Add 3–5 small everyday details.' },
      { id: 'locals', label: '5–6 位市民', text: 'Add 5–6 ordinary locals doing everyday chores.' },
      { id: 'single-subject', label: '單一主體', text: 'Focus on a single subject.' },
      { id: 'no-people', label: '無人物', text: 'No people in the scene.' },
    ],
  },
  {
    kind: 'format',
    label: '版面',
    heading: 'FORMAT',
    render: 'sentences',
    options: [
      { id: 'r-1-1', label: '1:1', text: 'Square 1:1 composition.', mj: '--ar 1:1' },
      { id: 'r-4-5', label: '4:5 直式', text: 'Vertical 4:5 composition.', mj: '--ar 4:5' },
      { id: 'r-3-4', label: '3:4 直式', text: 'Strict 3:4 vertical composition.', mj: '--ar 3:4' },
      { id: 'r-2-3', label: '2:3 直式', text: 'Vertical 2:3 composition.', mj: '--ar 2:3' },
      { id: 'r-9-16', label: '9:16 限動', text: 'Vertical 9:16 composition for stories.', mj: '--ar 9:16' },
      { id: 'r-16-9', label: '16:9 橫式', text: 'Horizontal 16:9 composition.', mj: '--ar 16:9' },
      { id: 'split-h', label: '上下對半', text: 'Divide the canvas horizontally into two exactly equal halves that feel connected as one design.' },
      { id: 'extend-bg', label: '補背景到比例', text: 'If needed, naturally extend the background to fit the ratio. Never stretch or distort the subject.', modes: ['transform'] },
    ],
  },
  {
    kind: 'preserve',
    label: '保留原貌',
    heading: 'PRESERVE',
    render: 'list',
    lead: 'Preserve faithfully:',
    sectionJoin: ', ',
    modes: ['transform'],
    options: [
      { id: 'identity', label: '臉部與身分', text: 'identity and facial features' },
      { id: 'pose', label: '姿勢表情', text: 'pose and expression' },
      { id: 'proportions', label: '身形比例', text: 'body proportions' },
      { id: 'clothing', label: '服裝', text: 'clothing' },
      { id: 'composition', label: '原構圖', text: 'original composition and perspective' },
      { id: 'lighting', label: '光影', text: 'lighting and shadows' },
      { id: 'color-mood', label: '原色調', text: 'original color mood' },
      { id: 'objects', label: '物件位置', text: 'objects and spatial relationships' },
    ],
  },
  {
    kind: 'style',
    label: '風格',
    heading: 'STYLE',
    render: 'sentences',
    options: [
      { id: 'folk-flat', label: '民俗扁平插畫', text: 'Decorative folk flat illustration with doodle elements.' },
      { id: 'retro-picturebook', label: '50–60 年代繪本', text: 'Retro hand-drawn picture-book illustration inspired by 1950s–60s European city picture books.' },
      { id: 'charcoal-line', label: '鬆散炭筆線', text: 'Loose charcoal and navy ink lines, wobbly outlines, as few lines as possible.' },
      { id: 'paper-cover', label: '手繪紙本封面', text: 'Minimal hand-drawn paper-cover illustration with delicate imperfect lines and rough paper texture.' },
      { id: 'risograph', label: '孔版印刷', text: 'Risograph print look with two or three spot inks, visible grain and slight misregistration.' },
      { id: 'ukiyoe', label: '浮世繪木刻', text: 'Japanese ukiyo-e woodblock print style with flat color areas and carved outlines.' },
      { id: 'claymation', label: '黏土定格', text: 'Handmade claymation look with visible fingerprints and soft studio lighting.' },
      { id: 'film-35mm', label: '35mm 底片', text: 'Shot on 35mm film with natural grain, soft highlight roll-off and slight halation.' },
      { id: 'editorial-photo', label: '雜誌編輯攝影', text: 'High-end editorial photography with subtle premium color grading.' },
      { id: 'tilt-shift', label: '微縮移軸', text: 'Tilt-shift miniature effect with a narrow band of focus.' },
      { id: 'watercolor-botanical', label: '植物圖鑑水彩', text: 'Botanical field-guide watercolor with precise outlines and soft washes.' },
      { id: 'pixel', label: '像素風', text: 'Clean pixel art with a limited palette and crisp edges.' },
      { id: 'handmade', label: '手作不完美感', text: 'Handmade, slightly imperfect feel, as if drawn on a sheet of white paper.' },
    ],
  },
  {
    kind: 'composition',
    label: '構圖',
    heading: 'COMPOSITION',
    render: 'sentences',
    options: [
      { id: 'negative-space', label: '大量留白', text: 'Keep the subject small and centered, surrounded by large negative space.' },
      { id: 'one-street', label: '壓進一條街', text: 'Press everything into one imagined street.' },
      { id: 'eye-level', label: '平視角度', text: 'Eye-level viewpoint.' },
      { id: 'close-up', label: '近距離特寫', text: 'Close-up framing.' },
      { id: 'symmetry', label: '對稱構圖', text: 'Symmetrical, centered composition.' },
      { id: 'simplify', label: '大膽簡化', text: 'Simplify aggressively; remove unnecessary details while keeping immediate recognition.' },
    ],
  },
  {
    kind: 'color',
    label: '色彩',
    heading: 'COLOR',
    render: 'sentences',
    options: [
      { id: 'bold-playful', label: '大膽活潑', text: 'Bold and playful color palette.' },
      { id: 'different-from-original', label: '跟原圖完全不同', text: 'Use colors completely different from the original image.', modes: ['transform'] },
      { id: 'extract-4', label: '從原圖取 ≤4 色', text: 'Extract the dominant colors from the original photo and reduce them to no more than 4 harmonious colors.', modes: ['transform'] },
      { id: 'restrained-7', label: '克制 6–7 色', text: 'Restrained palette of 6–7 colors matching the place.' },
      { id: 'gouache', label: '霧面水粉平塗', text: 'Matte gouache flat fills with uneven edges and small white gaps.' },
      { id: 'misregister', label: '輕微套印錯位', text: 'Slight print misregistration.' },
      { id: 'unpainted-sky', label: '天空留白', text: 'Leave the large sky area as unpainted paper.' },
      { id: 'pastel', label: '柔和粉彩', text: 'Soft pastel palette.' },
      { id: 'mono', label: '單色', text: 'Monochrome palette.' },
    ],
  },
  {
    kind: 'characters',
    label: '人物',
    heading: 'CHARACTERS',
    render: 'sentences',
    options: [
      { id: 'big-head', label: '大頭細腿', text: 'Big heads, thin legs, narrow bodies, small faces.' },
      { id: 'clumsy', label: '動作笨拙', text: 'Clumsy but readable gestures, accessories worn slightly askew.' },
      { id: 'ordinary', label: '普通在地人', text: 'Ordinary local people, no celebrity clichés.' },
      { id: 'cute', label: '可愛童趣', text: 'Cute, childlike and whimsical characters.' },
    ],
  },
  {
    kind: 'typography',
    label: '文字',
    heading: 'TYPOGRAPHY',
    render: 'sentences',
    options: [
      { id: 'none', label: '不要文字', text: 'No text in the image.' },
      { id: 'handwritten-bottom', label: '底部手寫小字', text: 'Small handwritten text at the bottom.' },
      { id: 'editorial-minimal', label: '極簡編輯字', text: 'Optional minimal editorial text: a short title, place, year or phrase, placed naturally in the negative space. Do not force text if it does not fit.' },
    ],
  },
  {
    kind: 'mood',
    label: '氛圍',
    heading: 'VISUAL DIRECTION',
    render: 'list',
    lead: 'Mood:',
    sectionJoin: ' · ',
    options: [
      { id: 'quiet', label: '安靜', text: 'quiet' },
      { id: 'poetic', label: '詩意', text: 'poetic' },
      { id: 'refined', label: '精緻', text: 'refined' },
      { id: 'minimal', label: '極簡', text: 'minimal' },
      { id: 'warm', label: '溫暖', text: 'warm' },
      { id: 'humorous', label: '幽默', text: 'humorous' },
      { id: 'whimsical', label: '異想', text: 'whimsical' },
      { id: 'nostalgic', label: '懷舊', text: 'nostalgic' },
      { id: 'cinematic', label: '電影感', text: 'cinematic' },
      { id: 'premium', label: '高級', text: 'premium' },
    ],
  },
  {
    kind: 'avoid',
    label: '避免',
    heading: 'AVOID',
    render: 'list',
    lead: 'Avoid:',
    sectionJoin: ', ',
    options: [
      { id: 'photoreal', label: '照片寫實', text: 'photorealism' },
      { id: 'birdseye', label: '鳥瞰', text: "bird's-eye view" },
      { id: 'gradient', label: '漸層', text: 'gradients' },
      { id: '3d', label: '3D 算圖', text: '3D rendering' },
      { id: 'vector', label: '精修向量', text: 'polished vector art' },
      { id: 'glossy', label: '光滑質感', text: 'glossy textures' },
      { id: 'aged-paper', label: '做舊紙', text: 'aged paper effects' },
      { id: 'watercolor-bleed', label: '水彩暈染', text: 'watercolor bleeding' },
      { id: 'busy', label: '畫面太滿', text: 'busy composition' },
      { id: 'text-heavy', label: '過多文字', text: 'excessive typography' },
      { id: 'collage', label: '拼貼', text: 'collage' },
      { id: 'over-retouch', label: '過度修圖', text: 'over-retouching' },
    ],
  },
  {
    kind: 'priority',
    label: '優先順序',
    heading: 'FINAL PRIORITY',
    render: 'sentences',
    single: true,
    options: [
      { id: 'restraint', label: '克制與留白', text: 'Prioritize recognition, restraint, negative space and material texture over decorative complexity.' },
      { id: 'faithful', label: '忠於原圖', text: 'Above all, keep the original subject recognizable and unaltered.', modes: ['transform'] },
      { id: 'memory', label: '溫柔的記憶感', text: 'It should feel like a gently misremembered memory, not a map or a postcard.' },
      { id: 'handmade-first', label: '手作感優先', text: 'Prioritize a handmade, imperfect feel over polish.' },
    ],
  },
]

export const BLOCK_BY_KIND = Object.fromEntries(BLOCKS.map((b) => [b.kind, b])) as Record<
  Exclude<BlockKind, 'custom'>,
  BlockDef
>

export const BLOCK_ORDER: BlockKind[] = [...BLOCKS.map((b) => b.kind), 'custom']

export function blockLabel(kind: BlockKind, heading?: string): string {
  if (kind === 'custom') return heading || '自訂段落'
  return BLOCK_BY_KIND[kind].label
}

export function blockHeading(kind: BlockKind, heading?: string): string {
  if (heading) return heading
  if (kind === 'custom') return 'NOTES'
  return BLOCK_BY_KIND[kind].heading
}
