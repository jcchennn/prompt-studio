import { localizeLabel, msg, named as inLanguage } from '../i18n'
import { BLOCKS_EN, GROUPS_EN, MORE_EN, OPTIONS_EN, RULES_EN } from '../i18n/catalog.en'
import type { BlockDef, BlockKind, BlockValue, OptionDef, Recipe, TaskMode } from './types'

/**
 * The block library. Every chip maps a Traditional Chinese label to the English
 * fragment it contributes to the final prompt. The English interface reads its labels from
 * src/i18n/catalog.en.ts by id; `label` returns the one for the interface language. Order here is the canonical
 * assembly order, front-loaded for image models: what to make, what to keep
 * (photo edits), the subject and the style come first, because models weigh the
 * opening most (Midjourney and CLIP-based models especially). Details follow,
 * negatives come late, and the priority line closes as a recap.
 * Built-in recipes must follow it (recipes.test.ts); saved recipes keep their own order.
 */
export const BLOCKS: BlockDef[] = [
  {
    kind: 'task',
    label: '任務',
    heading: 'TASK',
    // 轉換照片 has one job, restyling, so it says it in its fixed rules (MODE_RULES) and has nothing to choose here.
    modes: ['generate', 'grade'],
    render: 'sentences',
    options: [
      { id: 'gen-illustration', label: '插畫', text: 'Create a single illustration.', modes: ['generate'], group: 'job' },
      { id: 'gen-photo', label: '寫實照片', text: 'Create a single photorealistic image.', modes: ['generate'], group: 'job' },
      { id: 'gen-poster', label: '海報', text: 'Create a single poster design.', modes: ['generate'], group: 'job' },
      { id: 'gen-character', label: '角色設計', text: 'Create a single character design.', modes: ['generate'], group: 'job' },
      // 轉換照片's tasks, retired: the mode always restyles (its fixed rules say so). Kept so saved recipes still parse,
      // offered and rendered nowhere (`modes: []`), so an imported task's free text never shows them or says them twice.
      { id: 'tf-restyle', label: '整張轉風格', text: 'Restyle the uploaded photo as a new artwork in the style described below, transforming the whole scene rather than parts of it.', modes: [], group: 'job' },
      { id: 'tf-bg', label: '只換背景', text: 'Replace only the background of the uploaded photo; keep the main subject untouched.', modes: [], group: 'job' },
      // 照片調色: choose how to fix the light, and stack 修正畫質 on either.
      { id: 'tf-grade', label: '調色', text: 'Retouch the uploaded photo: adjust only color, light and tone, keeping every subject and detail exactly as it is.', modes: ['grade'], group: 'job' },
      { id: 'tf-relight', label: '修正曝光', text: 'Fix the light of the uploaded photo: correct the exposure and white balance, recover blown highlights and lift dark shadows, keeping every subject and detail exactly as it is.', modes: ['grade'], group: 'job' },
      { id: 'tf-enhance', label: '修正畫質', text: 'Improve the image quality: reduce noise, blur and compression artifacts for clean, crisp detail, without inventing new details or changing any face.', modes: ['grade'] },
      // Every photo mode says this in its fixed rules (MODE_RULES); kept so saved recipes still parse, rendered nowhere.
      { id: 'tf-each', label: '每張各一', text: 'Create one independent result for each uploaded photo. Never combine photos into a collage.', modes: [] },
    ],
  },
  {
    kind: 'original',
    label: '原照並排',
    heading: 'ORIGINAL PHOTO',
    render: 'sentences',
    modes: ['transform'],
    options: [
      { id: 'orig-top', label: '上方', text: 'Keep the original photo itself in the top part of the canvas and place the new artwork in the bottom part. The two parts should read as one connected design.', group: 'orig-pos' },
      { id: 'orig-bottom', label: '下方', text: 'Keep the original photo itself in the bottom part of the canvas and place the new artwork in the top part. The two parts should read as one connected design.', group: 'orig-pos' },
      { id: 'orig-left', label: '左方', text: 'Keep the original photo itself in the left part of the canvas and place the new artwork in the right part. The two parts should read as one connected design.', group: 'orig-pos' },
      { id: 'orig-right', label: '右方', text: 'Keep the original photo itself in the right part of the canvas and place the new artwork in the left part. The two parts should read as one connected design.', group: 'orig-pos' },
      { id: 'orig-half', label: '1/2', text: 'The photo and the artwork each take exactly half of the canvas.', group: 'orig-share' },
      { id: 'orig-third', label: '1/3', text: 'The photo takes exactly one third of the canvas and the artwork the other two thirds.', group: 'orig-share' },
      { id: 'orig-two-thirds', label: '2/3', text: 'The photo takes exactly two thirds of the canvas and the artwork the remaining third.', group: 'orig-share' },
      { id: 'orig-untouched', label: '不調色', text: 'Leave the photo part completely untouched: no retouching, filters or color grading.', group: 'orig-grade' },
      { id: 'orig-graded', label: '微調色', text: 'Allow only subtle, premium color grading on the photo part so it matches the artwork; keep it fully photorealistic.', group: 'orig-grade' },
      { id: 'orig-full-bleed', label: '滿版直切', text: 'The photo runs full-bleed to the canvas edges on its side and meets the artwork part along one clean, straight line.' },
      { id: 'orig-story', label: '兩邊呼應', text: 'Both parts tell the same visual story with a strong contrast: an authentic editorial photograph on one side, a small handmade visual poem derived from it on the other.' },
    ],
  },
  {
    kind: 'preserve',
    label: '保留原貌',
    heading: 'PRESERVE',
    render: 'list',
    lead: 'Preserve faithfully:',
    sectionJoin: ', ',
    // 照片調色 keeps everything through its fixed rules (MODE_RULES), so it has nothing to choose here.
    modes: ['transform'],
    options: [
      // Lined up by what they keep (`line`); the array order stays, since it is the order they are said in.
      { id: 'identity', label: '五官長相', text: 'identity and facial features', line: 'keep-person' },
      { id: 'pose', label: '姿勢表情', text: 'pose and expression', line: 'keep-person' },
      { id: 'proportions', label: '身形', text: 'body proportions', line: 'keep-person' },
      { id: 'clothing', label: '服裝', text: 'clothing', line: 'keep-person' },
      { id: 'composition', label: '構圖視角', text: 'original composition and perspective', line: 'keep-scene' },
      { id: 'lighting', label: '光影', text: 'lighting and shadows', line: 'keep-light' },
      { id: 'color-mood', label: '色調', text: 'original color mood', line: 'keep-light' },
      { id: 'objects', label: '物件位置', text: 'objects and spatial relationships', line: 'keep-scene' },
      { id: 'makeup', label: '妝容', text: 'makeup', line: 'keep-person' },
      { id: 'lettering', label: '原有文字', text: 'real lettering on objects, copied exactly and never invented', line: 'keep-scene' },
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
      { id: 'landmark-set', label: '主次地標', text: 'Include one main landmark slightly off-center, one secondary landmark, and one small distant scene half-hidden.', group: 'scope' },
      // A whole city in one picture: everything it is known for, spread across the canvas rather than one main sight.
      { id: 'city-sampler', label: '城市縮影', text: 'Gather the whole place: its iconic landmarks, famous streets and transport, local urban patterns, nearby nature, skyline, bridges, rivers or coastline where they belong, and culturally symbolic architecture, so its atmosphere is recognizable at a glance.', group: 'scope' },
      { id: 'local-vehicle', label: '在地交通', text: 'Add one local means of transport.' },
      { id: 'daily-details', label: '生活細節', text: 'Add 3–5 small everyday details.' },
      { id: 'locals', label: '在地路人', text: 'Add 5–6 ordinary locals doing everyday chores.' },
      { id: 'single-subject', label: '單一主體', text: 'Focus on a single subject.', group: 'scope' },
      { id: 'no-people', label: '不畫人', text: 'No people in the scene.', group: 'people' },
      { id: 'solo', label: '單人', text: 'One person as the subject.', group: 'people' },
      { id: 'pair', label: '雙人', text: 'Two people together, close and interacting.', group: 'people' },
      { id: 'people-group', label: '多人', text: 'A small group of three to five people, close together like a family photo.', group: 'people' },
      { id: 'with-pet', label: '人和寵物', text: 'Include a pet with the people.', group: 'pet' },
      { id: 'pet-lead', label: '寵物主角', text: 'The animal is the main subject; any people stay secondary or partly out of frame.', group: 'pet' },
      { id: 'family', label: '家人', text: 'They are family: warm, relaxed closeness across generations.', group: 'bond' },
      { id: 'friends', label: '朋友', text: 'They are friends: playful, easy closeness, like a day out together.', group: 'bond' },
      { id: 'couple', label: '情侶', text: 'They are a couple: tender, quiet closeness between two people.', group: 'bond' },
    ],
  },
  {
    kind: 'style',
    label: '風格',
    heading: 'STYLE',
    render: 'sentences',
    options: [
      // Main styles: few enough to choose at a glance. Those no longer offered (hideIn) still render in saved recipes.
      { id: 'hand-drawn', label: '手繪筆觸', text: 'Hand-drawn illustration with natural, visible strokes.', group: 'main-style', modes: ['generate', 'transform'] },
      { id: 'childlike', label: '童書插畫', text: "Playful, childlike illustration with simple rounded shapes, cheerful colors and a naive, wobbly charm, like a page from a children's book.", group: 'main-style', modes: ['generate', 'transform'] },
      { id: 'folk-flat', label: '裝飾插畫', text: 'Decorative style folk flat illustration.', group: 'main-style', modes: ['generate', 'transform'] },
      { id: 'paper-cutout', label: '剪紙拼貼', text: 'Layered paper cut-out collage: flat shapes cut from colored paper, stacked with soft shadows and visible paper fibers at the edges.', group: 'main-style', modes: ['generate', 'transform'] },
      { id: 'japanese', label: '日系插畫', text: 'Soft Japanese editorial illustration: gentle muted colors, flat fills and fine, delicate lines, like a magazine or book-cover illustration.', group: 'main-style', modes: ['generate', 'transform'] },
      { id: 'retro-picturebook', label: '復古繪本', text: 'Retro hand-drawn picture-book illustration inspired by 1950s–60s European city picture books.', group: 'main-style', modes: ['generate', 'transform'], hideIn: ['generate', 'transform'] },
      { id: 'charcoal-line', label: '炭筆線條', text: 'Loose charcoal and navy ink lines, wobbly outlines, as few lines as possible.', modes: ['generate', 'transform'] },
      { id: 'paper-cover', label: '紙本封面', text: 'Minimal hand-drawn paper-cover illustration with delicate imperfect lines and rough paper texture.', group: 'main-style', modes: ['generate', 'transform'], hideIn: ['generate', 'transform'] },
      { id: 'acrylic-handmade', label: '壓克力色塊', text: 'A few bold, clearly defined acrylic-style flat color shapes with visible handmade brush marks and slightly irregular, organic edges.', modes: ['generate', 'transform'] },
      { id: 'risograph', label: '孔版印刷', text: 'Risograph print look with two or three spot inks and visible grain.', group: 'main-style', modes: ['generate', 'transform'] },
      { id: 'ukiyoe', label: '浮世繪', text: 'Japanese ukiyo-e woodblock print style with flat color areas and carved outlines.', group: 'main-style', modes: ['generate', 'transform'] },
      { id: 'geometric-flat', label: '幾何扁平', text: 'Mid-century modern illustration in the Swiss graphic tradition: flat geometric vector shapes with perfectly clean edges, simplified forms, clean geometric shadows and subtle line-art details.', group: 'main-style', modes: ['generate', 'transform'] },
      { id: 'tile-mosaic', label: '方格拼貼', text: 'Rebuild the scene as a mosaic of hundreds of small square paper tiles on one even horizontal and vertical grid, about 30–45 tiles across the subject, nearly equal in size with only slight shifts. Each tile takes the color and value of its spot in the photo, so together they form a recognizable image; generalize the details instead of laying a grid over the photo. Thin, slightly uneven gaps of bare paper show between tiles, whose corners are soft and a little irregular. Each tile reads as its own separately colored piece of thin paper with natural variation in tone, lying almost flat with only a faint edge shadow.', group: 'main-style', modes: ['generate', 'transform'] },
      { id: 'claymation', label: '黏土動畫', text: 'Handmade claymation look with visible fingerprints and soft studio lighting.', group: 'main-style', modes: ['generate', 'transform'] },
      { id: 'film-35mm', label: '底片攝影', text: 'Shot on 35mm film with natural grain, soft highlight roll-off and slight halation.', group: 'main-style', hideIn: ['transform'] },
      { id: 'compact-flash', label: '閃光燈', text: 'Natural, subtle on-camera flash look, as if shot on a compact camera: an evenly lit subject with true-to-camera texture.', group: 'main-style', hideIn: ['generate', 'transform'] },
      { id: 'editorial-photo', label: '雜誌攝影', text: 'High-end editorial photography with subtle premium color grading.', group: 'main-style', hideIn: ['generate', 'transform'] },
      { id: 'tilt-shift', label: '微縮模型', text: 'Tilt-shift miniature effect with a narrow band of focus.', group: 'main-style', modes: ['generate', 'transform'], hideIn: ['generate'] },
      { id: 'watercolor-botanical', label: '圖鑑水彩', text: 'Botanical field-guide watercolor with precise outlines and soft washes.', group: 'main-style', modes: ['generate', 'transform'], hideIn: ['generate', 'transform'] },
      { id: 'pixel', label: '像素', text: 'Clean pixel art with a limited palette and crisp edges.', group: 'main-style', modes: ['generate', 'transform'], hideIn: ['generate', 'transform'] },
      // 畫材: how a hand-drawn style is made. Pairs with any drawn main style, not with photos, pixels, clay or prints.
      { id: 'm-watercolor', label: '水彩', text: 'Painted in transparent watercolor: soft washes, wet edges and paper showing through.', group: 'medium', modes: ['generate', 'transform'] },
      { id: 'm-colored-pencil', label: '色鉛筆', text: 'Drawn in colored pencil: fine hatched strokes layered softly over visible paper grain.', group: 'medium', modes: ['generate', 'transform'] },
      { id: 'm-crayon', label: '蠟筆', text: 'Drawn in wax crayon: thick, waxy strokes that skip over the paper tooth.', group: 'medium', modes: ['generate', 'transform'] },
      { id: 'm-oil', label: '油畫', text: 'Painted in oil: thick, visible brushstrokes and rich, blended color.', group: 'medium', modes: ['generate', 'transform'] },
      { id: 'm-graphite', label: '鉛筆', text: 'Drawn in graphite pencil: soft gray shading and hatching, almost no color.', group: 'medium', modes: ['generate', 'transform'] },
      { id: 'm-marker', label: '麥克筆', text: 'Drawn with alcohol markers: bold, flat strokes with visible streaks where they overlap.', group: 'medium', modes: ['generate', 'transform'] },
      { id: 'handmade', label: '手作感', text: 'Handmade, slightly imperfect feel, as if drawn on a sheet of white paper.', modes: ['generate', 'transform'] },
      { id: 'dissolve-edges', label: '邊緣消散', text: 'Let the artwork dissolve into the paper toward its edges: dense and continuous over the core of the subject, breaking up near its outline, with a few loose fragments scattered beyond it in nearby colors. Vary the density; never fill the background evenly or close it in a rectangular border, and keep the key features intact.', modes: ['generate', 'transform'] },
      { id: 'doodles', label: '小塗鴉', text: 'Add small hand-drawn doodles around the subject: stars, squiggles, dots and little hearts.', modes: ['generate', 'transform'] },
    ],
  },
  {
    kind: 'format',
    label: '版面',
    heading: 'FORMAT',
    render: 'sentences',
    modes: ['generate', 'transform'],
    options: [
      // Orientation turns the ratio below it; with no ratio picked it stands as its own sentence.
      { id: 'orient-portrait', label: '直式', text: 'Vertical (portrait) orientation.', orient: 'portrait', group: 'orient' },
      { id: 'orient-landscape', label: '橫式', text: 'Horizontal (landscape) orientation.', orient: 'landscape', group: 'orient' },
      { id: 'r-1-1', label: '1:1', text: 'Square 1:1 composition.', ratio: [1, 1], group: 'ratio' },
      { id: 'r-4-5', label: '4:5', text: 'Vertical 4:5 composition.', turned: 'Horizontal 5:4 composition.', ratio: [4, 5], group: 'ratio' },
      { id: 'r-3-4', label: '3:4', text: 'Strict 3:4 vertical composition.', turned: 'Strict 4:3 horizontal composition.', ratio: [3, 4], group: 'ratio' },
      { id: 'r-2-3', label: '2:3', text: 'Vertical 2:3 composition.', turned: 'Horizontal 3:2 composition.', ratio: [2, 3], group: 'ratio' },
      { id: 'r-9-16', label: '9:16', text: 'Vertical 9:16 composition for stories.', turned: 'Horizontal 16:9 composition.', ratio: [9, 16], group: 'ratio' },
      // No longer offered: 橫式 with 2:3 is the same 3:2 canvas, and 邊緣留白 the margin; models size by ratio, not by millimeters.
      // Saved recipes keep it.
      {
        id: 'r-postcard',
        label: '明信片',
        text: 'Standard postcard format, 148 × 100 mm (A6), horizontal, with a small safe margin so nothing important touches the edge.',
        turned: 'Standard postcard format, 100 × 148 mm (A6), vertical, with a small safe margin so nothing important touches the edge.',
        ratio: [3, 2],
        group: 'ratio',
        hideIn: ['generate', 'transform', 'grade'],
      },
      // Saved before orientation had its own chips; 9:16 with 橫式 now says the same.
      { id: 'r-16-9', label: '16:9', text: 'Horizontal 16:9 composition.', turned: 'Vertical 9:16 composition.', ratio: [16, 9], group: 'ratio', hideIn: ['generate', 'transform'] },
      { id: 'keep-ratio', label: '原照比例', text: 'Keep the aspect ratio of the uploaded photo.', modes: ['transform'], group: 'ratio' },
      { id: 'split-h', label: '上下對半', text: 'Divide the canvas horizontally into two exactly equal halves that feel connected as one design.', hideIn: ['transform'] },
      { id: 'extend-bg', label: '延伸背景', text: 'If needed, naturally extend the background to fit the ratio. Never stretch or distort the subject.', modes: ['transform'] },
    ],
  },
  {
    kind: 'composition',
    label: '構圖',
    heading: 'COMPOSITION',
    render: 'sentences',
    modes: ['generate', 'transform'],
    options: [
      { id: 'negative-space', label: '大量留白', text: 'Keep the subject small and centered, surrounded by large negative space.', group: 'scale' },
      { id: 'subject-small', label: '主體很小', text: 'The main subject occupies only about 10–20% of the artwork area.' },
      { id: 'one-street', label: '一條街景', text: 'Press everything into one imagined street.' },
      { id: 'eye-level', label: '平視', text: 'Eye-level viewpoint.' },
      { id: 'close-up', label: '特寫', text: 'Close-up framing.', group: 'scale' },
      { id: 'symmetry', label: '對稱置中', text: 'Symmetrical, centered composition.' },
      { id: 'simplify', label: '大膽簡化', text: 'Simplify aggressively; remove unnecessary details while keeping immediate recognition.' },
      { id: 'margin-frame', label: '四周留邊', text: 'The artwork fills about 70–80% of the width of its part, centered or slightly right of center, with clear paper margins around it.', group: 'scale' },
      { id: 'subject-first', label: '只留主體', text: 'For people and single objects, keep the subject and only a little of the surroundings; for landscapes, keep the broad shapes of sky, horizon, water and land.' },
      { id: 'top-strip', label: '頂部天際線', text: 'Run a thin panoramic strip along the top: a minimal silhouette skyline with only a few small details, such as a tram, a boat, birds or the sun, evenly spaced and quiet, to balance the heavier composition below.' },
      { id: 'edge-margin', label: '邊緣留白', text: 'Leave a clear, even margin of plain background along all four edges, so nothing touches the edge of the canvas.' },
      { id: 'hint-surroundings', label: '環境簡筆', text: 'Suggest the surroundings with only a few lines or small color shapes.' },
      { id: 'half-length', label: '半身', text: 'Half-length framing, from the waist up.', group: 'crop' },
      { id: 'full-length', label: '全身', text: 'Full-length framing, showing the whole body from head to feet.', group: 'crop' },
    ],
  },
  {
    kind: 'characters',
    label: '人物',
    heading: 'CHARACTERS',
    render: 'sentences',
    modes: ['generate', 'transform'],
    options: [
      { id: 'big-head', label: '大頭細腿', text: 'Big heads, thin legs, narrow bodies, small faces.' },
      { id: 'clumsy', label: '動作笨拙', text: 'Clumsy but readable gestures, accessories worn slightly askew.' },
      { id: 'ordinary', label: '平凡路人', text: 'Ordinary local people, no celebrity clichés.' },
      { id: 'cute', label: '可愛童趣', text: 'Cute, childlike and whimsical characters.' },
    ],
  },
  {
    kind: 'color',
    label: '色彩',
    heading: 'COLOR',
    render: 'sentences',
    options: [
      { id: 'bold-playful', label: '鮮豔活潑', text: 'Bold and playful color palette.', group: 'palette' },
      { id: 'different-from-original', label: '全換新色', text: 'Use colors completely different from the original image.', modes: ['transform'], line: 'color-paint' },
      { id: 'extract-4', label: '取原照 4 色', text: 'Extract the dominant colors from the original photo and reduce them to no more than 4 harmonious colors.', modes: ['transform'], group: 'palette' },
      { id: 'restrained-7', label: '6–7 色', text: 'Restrained palette of 6–7 colors matching the place.', group: 'palette', modes: ['generate', 'transform'] },
      { id: 'gouache', label: '不透明水彩', text: 'Matte gouache flat fills with uneven edges and small white gaps.', modes: ['generate', 'transform'], line: 'color-paint' },
      { id: 'misregister', label: '色塊偏移', text: 'Slight print misregistration.', modes: ['generate', 'transform'], line: 'color-paint' },
      { id: 'unpainted-sky', label: '天空留白', text: 'Leave the large sky area as unpainted paper.', modes: ['generate', 'transform'], line: 'color-paint' },
      { id: 'pastel', label: '粉彩', text: 'Soft pastel palette.', group: 'palette' },
      { id: 'place-muted', label: '在地柔色', text: 'A cohesive palette of only four to six muted, low-saturation colors drawn from the place itself: for example aqua, sand, coral and muted teal for a coastal city, or terracotta, beige and ochre for a desert one.', group: 'palette', modes: ['generate', 'transform'] },
      { id: 'mono', label: '單色', text: 'Monochrome palette.', group: 'palette' },
      { id: 'film-warm', label: '暖調底片', text: 'Warm, slightly faded film colors with gentle contrast and soft blacks.', group: 'palette' },
      { id: 'cool-blue', label: '藍調', text: 'Cool blue-hour tones with deep, clean shadows.', group: 'palette' },
      { id: 'clear-vivid', label: '鮮明通透', text: "Clear, vivid, luminous color that keeps the photo's key hues, with no overall yellow or sepia cast.", modes: ['transform'], line: 'color-contrast' },
      { id: 'soft-contrast', label: '低對比', text: 'Soft, low contrast with gently lifted blacks.', line: 'color-contrast' },
      { id: 'true-skin', label: '自然膚色', text: 'Keep skin tones natural and true to life.', line: 'color-skin' },
      { id: 'clear-skin', label: '白皙透亮', text: 'Bright, fair and clear skin with even, flattering light on the face.', line: 'color-skin' },
      { id: 'dehaze', label: '去灰霧', text: 'Remove haze and dullness while keeping a natural rosy glow.', line: 'color-contrast' },
      { id: 'hair-sheen', label: '髮絲光澤', text: 'Smooth, glossy hair with a soft sheen.', line: 'color-skin' },
    ],
  },
  {
    kind: 'typography',
    label: '文字',
    heading: 'TYPOGRAPHY',
    render: 'sentences',
    modes: ['generate', 'transform'],
    options: [
      { id: 'none', label: '不放字', text: 'No text in the image.', alone: true },
      { id: 'handwritten-bottom', label: '底部手寫', text: 'Small handwritten text at the bottom.', group: 'text' },
      { id: 'editorial-minimal', label: '雜誌小字', text: 'Optional minimal editorial text: a short title, place, year or phrase, placed naturally in the negative space. Do not force text if it does not fit.', group: 'text' },
      { id: 'side-hand', label: '側邊手寫', text: 'Optional short English phrase in a thin handwritten script, broken over two to four lines in the empty margin beside the artwork; at most one tiny, widely spaced serif word and a thin short dash may go with it. No headline, no watermark.', group: 'text' },
      { id: 'letter-windows', label: '字母窗景', text: 'Set the place name as one giant word across the center in bold, heavy sans-serif letters (capitals in Latin script) that fill most of the canvas height, at their natural proportions, never squashed or stretched; a short name spans the width with wider letter spacing instead. Each letter or character is a window onto a different scene of the place, and the scenes flow from letter to letter like one connected panorama.', group: 'text' },
      { id: 'centered-hand', label: '置中手寫', text: 'Optional small handwritten text centered in the empty space below the artwork: a few lowercase keywords, a short phrase and a year, widely letter-spaced. Leave it out if it does not fit.', group: 'text' },
      // How a place name is written: in English (澎湖 → Penghu), as the user typed it, or as the locals write it (威尼斯 → Venezia).
      // Their examples are in Chinese, which a Midjourney copy would take for the user's own words and translate: Midjourney gets them without.
      {
        id: 'name-english',
        label: '一律英文',
        text: 'Write the place name in English, whatever language it is given in, translating or romanizing it into its usual English name (for example, 澎湖 becomes Penghu, 威尼斯 becomes Venice).',
        midjourney: 'Write the place name in English, whatever language it is given in, translating or romanizing it into its usual English name',
        group: 'name-form',
        needs: 'letter-windows',
      },
      { id: 'name-as-typed', label: '照我輸入', text: 'Write the place name in the language and script it is given in; a name given in Chinese is set in Traditional Chinese characters.', group: 'name-form', needs: 'letter-windows' },
      {
        id: 'name-local',
        label: '當地寫法',
        text: 'Write the place name the way locals write it, in their own language and script, whatever language it is given in (for example, Venice or 威尼斯 becomes Venezia).',
        midjourney: 'Write the place name the way locals write it, in their own language and script, whatever language it is given in',
        group: 'name-form',
        needs: 'letter-windows',
      },
      { id: 'exact-type', label: '拼字正確', text: 'Correct any misspelling of the place name to its standard spelling (for example, Kaoshiung becomes Kaohsiung), and spell the place name and any caption exactly, professionally typeset.', needs: 'letter-windows' },
      // Rich scenes in the letters, as the original prompt asked; left off, the style's own simplification leads.
      { id: 'window-detail', label: '細節豐富', text: 'Fill each letter with a rich, detailed scene with its own depth and perspective: iconic landmarks, famous streets and transport, local nature and characteristic architecture, mixing map-like top-down views with side-view streets.', line: 'window-scene', needs: 'letter-windows' },
      // An outline around giant letters (字母窗景), thin or bold; its color is picked beside it (`stroke`).
      { id: 'outline-thin', label: '細框', text: 'Outline each letter with a thin, even line.', group: 'outline', needs: 'letter-windows' },
      { id: 'outline-bold', label: '粗框', text: 'Outline each letter with a bold, even line.', group: 'outline', needs: 'letter-windows' },
      // A small caption under the giant word, as travel posters have: none, made up by the model, or the user's own words (`caption`).
      { id: 'subline-none', label: '不放', text: 'The place name is the only text in the image: no caption, subtitle or small print.', group: 'subline', needs: 'letter-windows' },
      { id: 'subline-auto', label: '自動', text: 'Under the giant word, add a small, centered caption of one or a few short lines in widely spaced capitals: the country or region, optionally with a short phrase in the local language. Every word appears only once: do not repeat the place name, and write a name that is spelled the same in the local language once, not twice; each line says something new. Keep it quiet so the word leads.', group: 'subline', needs: 'letter-windows' },
      { id: 'subline-custom', label: '自訂', text: 'Under the giant word, add one small, centered caption in widely spaced capitals, kept quiet so the word leads; no other text.', group: 'subline', needs: 'letter-windows' },
    ],
  },
  {
    kind: 'mood',
    label: '氛圍',
    heading: 'VISUAL DIRECTION',
    render: 'list',
    lead: 'Mood:',
    sectionJoin: ' · ',
    // Lined up by feeling (`line`); the array order stays, since it is the order they are said in.
    options: [
      { id: 'quiet', label: '安靜', text: 'quiet', line: 'mood-gentle' },
      { id: 'poetic', label: '詩意', text: 'poetic', line: 'mood-gentle' },
      { id: 'refined', label: '精緻', text: 'refined', line: 'mood-finish' },
      { id: 'minimal', label: '極簡', text: 'minimal', line: 'mood-finish' },
      { id: 'innocent', label: '純真', text: 'innocent', line: 'mood-light' },
      { id: 'relaxed', label: '放鬆', text: 'relaxed', line: 'mood-gentle' },
      { id: 'thoughtful', label: '沉思', text: 'thoughtful', line: 'mood-gentle' },
      { id: 'warm', label: '溫暖', text: 'warm', line: 'mood-gentle' },
      { id: 'humorous', label: '幽默', text: 'humorous', line: 'mood-light' },
      { id: 'whimsical', label: '異想', text: 'whimsical', line: 'mood-light' },
      { id: 'nostalgic', label: '懷舊', text: 'nostalgic', line: 'mood-gentle' },
      { id: 'cinematic', label: '電影感', text: 'cinematic', line: 'mood-finish' },
      { id: 'premium', label: '高級感', text: 'premium', line: 'mood-finish' },
      { id: 'fresh', label: '清新', text: 'fresh', line: 'mood-light' },
      { id: 'bright', label: '明亮', text: 'bright', line: 'mood-light' },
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
      { id: 'photoreal', label: '照片寫實', text: 'photorealism', modes: ['generate', 'transform'] },
      { id: 'birdseye', label: '鳥瞰', text: "bird's-eye view", modes: ['generate', 'transform'] },
      { id: 'gradient', label: '漸層', text: 'gradients', modes: ['generate', 'transform'] },
      { id: '3d', label: '3D 渲染', text: '3D rendering', modes: ['generate', 'transform'] },
      { id: 'vector', label: '向量感', text: 'polished vector art', modes: ['generate', 'transform'] },
      { id: 'glossy', label: '亮面質感', text: 'glossy textures' },
      { id: 'aged-paper', label: '仿舊紙', text: 'aged paper effects', modes: ['generate', 'transform'] },
      { id: 'watercolor-bleed', label: '水彩暈染', text: 'watercolor bleeding', modes: ['generate', 'transform'] },
      { id: 'busy', label: '畫面太滿', text: 'busy composition', modes: ['generate', 'transform'] },
      { id: 'text-heavy', label: '字太多', text: 'excessive typography', modes: ['generate', 'transform'] },
      { id: 'collage', label: '拼貼', text: 'collage', modes: ['generate', 'transform'] },
      { id: 'over-retouch', label: '過度修圖', text: 'over-retouching' },
      { id: 'pencil-crayon', label: '色鉛蠟筆', text: 'colored-pencil or crayon textures', modes: ['generate', 'transform'] },
      { id: 'oil-paint', label: '厚重油畫', text: 'heavy oil-painting effects', modes: ['generate', 'transform'] },
      { id: 'commercial-cartoon', label: '商業卡通', text: 'commercial cartoon or cute mascot character design', modes: ['generate', 'transform'] },
      { id: 'ad-template', label: '電商廣告', text: 'e-commerce advertising looks or generic poster templates', modes: ['generate', 'transform'] },
      { id: 'over-decorated', label: '過度裝飾', text: 'excessive decorative elements', modes: ['generate', 'transform'] },
      { id: 'oversaturated', label: '過度飽和', text: 'oversaturated colors' },
      { id: 'hdr', label: '邊緣光暈', text: 'HDR halos' },
      { id: 'plastic-skin', label: '過度磨皮', text: 'plastic, over-smoothed skin' },
      { id: 'over-sharpen', label: '過度銳化', text: 'over-sharpening' },
      { id: 'ai-look', label: 'AI 感', text: 'a fake, AI-generated look' },
      { id: 'pixelated', label: '像素化', text: 'digital pixelation or 8-bit pixel art', modes: ['generate', 'transform'] },
      { id: 'hard-tiles', label: '磁磚方塊', text: 'flat, hard-edged solid squares or ceramic tiles with grout', modes: ['generate', 'transform'] },
      { id: 'grid-filter', label: '網格濾鏡', text: 'a grid filter laid over the whole photo', modes: ['transform'] },
      { id: 'relief', label: '厚重浮雕', text: 'heavy embossing or relief', modes: ['generate', 'transform'] },
      { id: 'debris', label: '過量碎屑', text: 'excessive scattered fragments', modes: ['generate', 'transform'] },
      { id: 'texture-noise', label: '雜訊質感', text: 'texture noise or grain', modes: ['generate', 'transform'] },
      { id: 'garbled-text', label: '亂碼文字', text: 'misspelled, distorted or gibberish lettering and random symbols', modes: ['generate', 'transform'] },
      { id: 'unrecognizable', label: '主體難認', text: 'an unrecognizable subject', modes: ['generate', 'transform'] },
    ],
  },
  {
    kind: 'priority',
    label: '優先順序',
    heading: 'FINAL PRIORITY',
    render: 'sentences',
    single: true,
    options: [
      { id: 'restraint', label: '克制留白', text: 'Prioritize recognition, restraint, negative space and material texture over decorative complexity.', hideIn: ['grade'] },
      { id: 'faithful', label: '忠於原照', text: 'Above all, keep the original subject recognizable and unaltered.', modes: ['transform', 'grade'] },
      { id: 'memory', label: '回憶感', text: 'It should feel like a gently misremembered memory, not a map or a postcard.' },
      { id: 'handmade-first', label: '手作優先', text: 'Prioritize a handmade, imperfect feel over polish.', modes: ['generate', 'transform'] },
      { id: 'type-first', label: '字體優先', text: 'Prioritize exactly spelled, cleanly set lettering and crisp, print-ready edges over extra detail.', modes: ['generate', 'transform'] },
    ],
  },
]

// Every `label` below is read in the interface language from here on; the Chinese stays above, the English in src/i18n.
for (const b of BLOCKS) {
  localizeLabel(b, BLOCKS_EN[b.kind])
  for (const o of b.options) localizeLabel(o, OPTIONS_EN[o.id])
}

export const BLOCK_BY_KIND = Object.fromEntries(BLOCKS.map((b) => [b.kind, b])) as Record<
  Exclude<BlockKind, 'custom'>,
  BlockDef
>

export const BLOCK_ORDER: BlockKind[] = [...BLOCKS.map((b) => b.kind), 'custom']

/** The library's option by block kind and id; undefined for an id the library no longer has (saved recipes may hold one). */
export function optionOf(kind: BlockKind, id: string): OptionDef | undefined {
  return kind === 'custom' ? undefined : BLOCK_BY_KIND[kind].options.find((o) => o.id === id)
}

/** An option's chip label in the interface language, or its id when the library no longer has it. */
export const optionLabel = (kind: BlockKind, id: string) => optionOf(kind, id)?.label ?? id

/** An option as picked in a block of a kind. Its label is read when shown, so it follows the interface language. */
export interface OptionRef {
  kind: BlockKind
  id: string
}
export const refLabel = (r: OptionRef): string => optionLabel(r.kind, r.id)

/**
 * Option pairs that contradict each other across blocks (or across groups in one block).
 * The editor flags them instead of preventing them, since the user may mean it.
 */
/** One option against each of several. */
const against = (id: string, others: string[]) => others.map((o): [string, string] => [id, o])

/** The drawing media (畫材 in 風格). */
const MEDIA = ['m-watercolor', 'm-colored-pencil', 'm-crayon', 'm-oil', 'm-graphite', 'm-marker']

export const CONFLICTS: [string, string][] = [
  // 細節豐富 fills the letters; 大膽簡化 and 環境簡筆 strip the scene down.
  ...against('window-detail', ['simplify', 'hint-surroundings']),
  // 邊緣留白 keeps every edge clear; 滿版直切 runs the photo to them.
  ['edge-margin', 'orig-full-bleed'],
  ...against('photoreal', ['gen-photo', 'film-35mm', 'editorial-photo', 'tilt-shift', 'compact-flash']),
  ['watercolor-bleed', 'watercolor-botanical'],
  ...against('claymation', ['3d', 'relief']),
  ...against('different-from-original', ['extract-4', 'color-mood']),
  ...against('keep-ratio', ['extend-bg', 'orient-portrait', 'orient-landscape']),
  // Who is in the picture must add up.
  ...against('no-people', ['ordinary', 'big-head', 'clumsy', 'with-pet', 'locals', 'family', 'friends', 'couple', 'half-length', 'full-length']),
  ...against('single-subject', ['locals', 'pair', 'people-group', 'family', 'friends']),
  ...against('couple', ['solo', 'people-group', 'single-subject']),
  ...against('solo', ['family', 'friends']),
  ['orig-untouched', 'over-retouch'],
  ...against('close-up', ['subject-small', 'full-length']),
  ...against('one-street', ['negative-space', 'hint-surroundings']),
  ['symmetry', 'landmark-set'],
  ['cute', 'commercial-cartoon'],
  ...against('bold-playful', ['soft-contrast', 'oversaturated']),
  ['true-skin', 'clear-skin'],
  ['paper-cutout', 'collage'],
  // A drawing medium contradicts photos and styles with a process of their own (pixels, clay, prints).
  ...MEDIA.flatMap((m) =>
    against(m, ['gen-photo', 'film-35mm', 'compact-flash', 'editorial-photo', 'tilt-shift', 'pixel', 'claymation', 'risograph', 'ukiyoe', 'paper-cutout']),
  ),
  // ...and what 避免 asks to leave out of its own look.
  ['m-watercolor', 'watercolor-bleed'],
  ['m-colored-pencil', 'pencil-crayon'],
  ['m-crayon', 'pencil-crayon'],
  ['m-oil', 'oil-paint'],
  // A photograph is not drawn: drawn styles, painting techniques and sketched surroundings contradict it.
  ...against('gen-photo', [
    'hand-drawn', 'childlike', 'folk-flat', 'paper-cutout', 'japanese', 'retro-picturebook', 'charcoal-line', 'paper-cover', 'acrylic-handmade',
    'risograph', 'ukiyoe', 'claymation', 'watercolor-botanical', 'pixel', 'handmade', 'doodles', 'gouache', 'misregister', 'unpainted-sky',
    'hint-surroundings', 'handmade-first', 'big-head',
  ]),
  // The photo styles, likewise; an illustration or a character sheet is not shot on a camera.
  ...['film-35mm', 'compact-flash', 'editorial-photo', 'tilt-shift'].flatMap((photo) =>
    against(photo, [
      'gen-illustration', 'gen-character', 'charcoal-line', 'acrylic-handmade', 'handmade', 'gouache', 'misregister', 'unpainted-sky',
      'hint-surroundings', 'handmade-first',
    ]),
  ),
  // Graphite is almost colorless: only 單色 fits it.
  ...against('m-graphite', ['bold-playful', 'extract-4', 'restrained-7', 'pastel', 'place-muted', 'film-warm', 'cool-blue']),
  // What 保留原貌 keeps cannot be redrawn by another block.
  ...against('composition', ['negative-space', 'subject-small', 'close-up', 'symmetry', 'one-street', 'eye-level', 'half-length', 'full-length', 'subject-first', 'margin-frame']),
  ...against('objects', ['one-street', 'simplify']),
  ...against('color-mood', ['bold-playful', 'pastel', 'mono', 'film-warm', 'cool-blue']),
  ['proportions', 'big-head'],
  ['pose', 'clumsy'],
  ['soft-contrast', 'dehaze'],
  // 方格拼貼 and what it asks to avoid.
  ['pixelated', 'pixel'],
  ['debris', 'doodles'],
  ...against('clear-vivid', ['different-from-original', 'film-warm', 'mono', 'soft-contrast', 'place-muted']),
  ['glossy', 'hair-sheen'],
  // 幾何扁平 is clean vector work: nothing handmade, painted or drawn with a medium.
  ...against('geometric-flat', ['gen-photo', 'vector', 'handmade', 'handmade-first', 'charcoal-line', 'acrylic-handmade', 'gouache', 'doodles', ...MEDIA]),
  // 字母窗景 fills the canvas with its word; 字體優先 needs lettering; 雜訊質感 rules out grainy looks.
  ...against('letter-windows', ['negative-space', 'subject-small']),
  ['type-first', 'none'],
  ...against('texture-noise', ['risograph', 'film-35mm']),
]

export interface Conflict {
  /** Index in recipe.blocks of each side. */
  a: { block: number; id: string; label: string }
  b: { block: number; id: string; label: string }
}

/** Contradicting selections in a recipe, each pair once. */
export function conflictsIn(blocks: BlockValue[]): Conflict[] {
  const picked = blocks.flatMap((b, block) =>
    b.kind === 'custom'
      ? []
      : b.options.map((id) => ({ block, id, label: optionLabel(b.kind, id) })),
  )
  const out: Conflict[] = []
  for (const [x, y] of CONFLICTS) {
    const a = picked.find((p) => p.id === x)
    const b = picked.find((p) => p.id === y)
    if (a && b) out.push({ a, b })
  }
  return out
}

export interface ModeRule {
  /** Names its English label in src/i18n/catalog.en.ts. */
  id: string
  /** What the editor shows: Chinese here, read in the interface language. */
  label: string
  text: string
}

/**
 * Sentences a mode always says, right after the task, that no option can change or remove. 照片調色
 * promises an untouched photo that still looks real, whatever color the user asks for.
 */
const RESTYLE: ModeRule = { id: 'restyle', label: '把整張照片轉成新的風格', text: 'Restyle the uploaded photo as a new artwork in the style described below, transforming the whole scene rather than parts of it.' }
const EACH_PHOTO: ModeRule = { id: 'each-photo', label: '每張照片各做一張，不合併、不拼貼', text: 'Create one independent result for each uploaded photo. Never combine photos into a collage.' }

/**
 * Words that speak of a photo the user uploads. A pasted prompt that says them is a 轉換照片 one (`detectMode`), and a
 * task whose own words say them already tells the model what to do with the photo (`rulesFor`).
 */
export const PHOTO_HINT =
  /(uploaded (photo|image)|this photo|the original (photo|image)|original photograph|(transform|turn|convert|restyle|redraw|retouch|edit) (this|the|my) (image|picture)|上傳|原圖|原照|這張(照片|圖)|照片(轉|改|變成))/i

export const MODE_RULES: Partial<Record<TaskMode, { heading: string; rules: ModeRule[] }>> = {
  transform: { heading: 'GROUND RULES', rules: [RESTYLE, EACH_PHOTO] },
  grade: {
    heading: 'GROUND RULES',
    rules: [
      EACH_PHOTO,
      { id: 'untouched', label: '原圖不動：不增減、不移動、不重畫任何東西', text: 'Do not add, remove, move or redraw anything in the photo.' },
      { id: 'same-look', label: '五官、臉型、妝容、髮型、服裝和背景維持原樣', text: 'Faces, features, face shape, makeup, hair, clothing and background stay exactly as they are.' },
      { id: 'no-crop', label: '維持原本的比例和取景，不裁切', text: 'Keep the original aspect ratio and framing; do not crop.' },
      { id: 'real-photo', label: '要像真的照片：保留皮膚紋理，沒有 AI 假感或繪畫感', text: 'It must still look like a real, unedited camera photo with natural skin texture: no fake AI look, no painterly or illustrated effect.' },
    ],
  },
}

for (const rules of Object.values(MODE_RULES)) for (const r of rules.rules) if (!Object.getOwnPropertyDescriptor(r, 'label')?.get) localizeLabel(r, RULES_EN[r.id])

/** Whether the recipe's task is in its own words about the photo, like a pasted 「只換這張照片的背景」. */
export const ownPhotoTask = (blocks: BlockValue[]) => blocks.some((b) => b.kind === 'task' && PHOTO_HINT.test(b.text ?? ''))

/**
 * The fixed rules the recipe's prompt says: its mode's, unless its task already says in its own words what to do
 * with the photo. The rules would repeat that or contradict it (「只換背景」 against "transforming the whole scene").
 */
export function rulesFor(recipe: Pick<Recipe, 'mode' | 'blocks'>): ModeRule[] {
  const rules = MODE_RULES[recipe.mode]
  return !rules || ownPhotoTask(recipe.blocks) ? [] : rules.rules
}

/** Each option's partners in CONFLICTS, both ways; the table never changes, so it is indexed once. */
const PARTNERS = new Map<string, Set<string>>()
for (const [a, b] of CONFLICTS) {
  for (const [x, y] of [[a, b], [b, a]]) {
    const set = PARTNERS.get(x) ?? new Set<string>()
    set.add(y)
    PARTNERS.set(x, set)
  }
}
const NO_PARTNERS: ReadonlySet<string> = new Set()

/** The options that contradict `id`. */
export const partnersOf = (id: string): ReadonlySet<string> => PARTNERS.get(id) ?? NO_PARTNERS

/**
 * Picking an option takes back whatever contradicts it anywhere in the recipe, the way a group
 * takes back its other options inside one block. Returns the new blocks and the labels taken back.
 */
export function dropConflicts(blocks: BlockValue[], id: string): { blocks: BlockValue[]; dropped: OptionRef[] } {
  const partners = partnersOf(id)
  const dropped: OptionRef[] = []
  const next = blocks.map((b) => {
    if (b.kind === 'custom' || !b.options.some((x) => partners.has(x))) return b
    for (const x of b.options) if (partners.has(x)) dropped.push({ kind: b.kind, id: x })
    return { ...b, options: b.options.filter((x) => !partners.has(x)) }
  })
  return { blocks: next, dropped }
}

/** For every option that contradicts a current selection: the label of the selection it would take back. */
/** A choose-one group that waits on another group of its block: 畫材 is picked once the 主要風格 admits one. */
export const FOLLOWS: Record<string, string> = { medium: 'main-style' }

/**
 * Whether a group's line waits, hidden: nothing in it is picked, and the block's pick in the group it
 * follows contradicts every option it offers (a 主要風格 with a process of its own, like 黏土動畫, takes no 畫材).
 */
export function waiting(group: string, offered: OptionDef[], picks: string[]): boolean {
  const lead = FOLLOWS[group]
  const options = offered.filter((o) => o.group === group)
  if (!lead || !options.length || options.some((o) => picks.includes(o.id))) return false
  const leads = picks.filter((id) => offered.some((o) => o.id === id && o.group === lead))
  return leads.length > 0 && options.every((o) => leads.some((id) => partnersOf(id).has(o.id)))
}

export function contradicted(blocks: BlockValue[]): Map<string, string> {
  const out = new Map<string, string>()
  for (const b of blocks) {
    if (b.kind === 'custom') continue
    for (const id of b.options) for (const p of partnersOf(id)) if (!out.has(p)) out.set(p, optionLabel(b.kind, id))
  }
  return out
}

/**
 * The block's selection after clicking option `id`: applies single, group and alone rules. A new pick takes the place
 * of the option it replaces (a swap within a group), or else its place in the library's order; the picks already
 * there keep their own order, so a recipe's prompt reads the same after a click and its undo, and picks made from
 * scratch read in library order whatever order the chips were clicked in.
 */
export function toggleOption(def: BlockDef | undefined, selected: string[], id: string): string[] {
  if (selected.includes(id)) {
    const rest = selected.filter((x) => x !== id)
    return def ? rest.filter((x) => !unmet(def, x, rest)) : rest
  }
  if (!def || def.single) return [id]
  const opt = def.options.find((o) => o.id === id)
  if (opt?.alone) return [id]
  const clash = (other: string) => {
    const o = def.options.find((x) => x.id === other)
    return !!o?.alone || (!!opt?.group && o?.group === opt.group)
  }
  const order = (x: string) => {
    const i = def.options.findIndex((o) => o.id === x)
    return i < 0 ? Infinity : i
  }
  const kept = selected.filter((x) => !clash(x))
  const replaced = selected.findIndex(clash)
  let at = replaced >= 0 ? selected.slice(0, replaced).filter((x) => !clash(x)).length : kept.findIndex((x) => order(x) > order(id))
  if (at < 0) at = kept.length
  const next = [...kept.slice(0, at), id, ...kept.slice(at)]
  // Options that need another one of the block go with it.
  return next.filter((x) => !unmet(def, x, next))
}

/** Whether an option needs another of its block (`needs`) that is not among the picks. */
export function unmet(def: BlockDef, id: string, picks: string[]): boolean {
  const need = def.options.find((o) => o.id === id)?.needs
  return !!need && !picks.includes(need)
}

/** Names of the exclusive option groups and of the lines of stacking options, shown in front of each line of chips. */
export const GROUP_LABEL: Record<string, string> = {
  job: '主任務',
  orient: '方向',
  'orig-pos': '原照位置',
  'orig-share': '原照占比',
  'orig-grade': '原照調色',
  scope: '主體安排',
  people: '人物',
  pet: '寵物',
  bond: '關係',
  'main-style': '主要風格',
  medium: '畫材',
  crop: '取景',
  ratio: '比例',
  scale: '主體大小',
  palette: '主色調',
  text: '文字樣式',
  'name-form': '地名寫法',
  outline: '字框',
  subline: '副標',
  // Lines of options that stack (`line`), not choose-one groups.
  'keep-person': '人物',
  'keep-scene': '畫面',
  'keep-light': '光影色調',
  'mood-gentle': '溫柔',
  'mood-light': '輕快',
  'mood-finish': '質感',
  'color-paint': '上色',
  'color-contrast': '對比',
  'color-skin': '膚色髮色',
  'window-scene': '窗景',
}

/** A group's or line's name in the interface language. */
export const groupLabel = (key: string) => inLanguage(GROUP_LABEL[key] ?? key, GROUPS_EN[key])

/**
 * The name of a block's line of other options that stack, saying what they are: 可多選 only says how to pick,
 * which a line without 擇一 already shows. Blocks not listed fall back to 其他 (after named lines) or 可多選.
 */
export const MORE_LABEL: Partial<Record<BlockKind, string>> = {
  task: '加做',
  original: '呈現方式',
  subject: '畫面元素',
  style: '效果',
  format: '調整',
  composition: '構圖手法',
  typography: '排字',
}

/** The name of a block's line of the other stacking options, in the interface language. */
function moreLabel(kind: BlockKind, afterNamed: boolean): string {
  const zh = MORE_LABEL[kind]
  if (zh) return inLanguage(zh, MORE_EN[kind])
  return afterNamed ? msg().blocks.other : msg().blocks.pickAny
}

export interface OptionLine {
  /** Shown in front of the line; empty when the block is one line. */
  label: string
  /** Picking one option in this line drops the others. */
  exclusive: boolean
  /** Shown from the start. */
  options: OptionDef[]
  /** Folded behind 展開: the line's less common options, in library order. */
  more: OptionDef[]
}

/** How many options a folding line shows before 展開. */
export const FOLD_AT = 6

/**
 * Choose-one groups that fold: their most common, most general options come first, in this order, and only
 * the first FOLD_AT offered in a mode show until 展開, so the group can grow without crowding the editor.
 */
export const FEATURED: Record<string, string[]> = {
  'main-style': ['hand-drawn', 'childlike', 'japanese', 'folk-flat', 'paper-cutout', 'film-35mm', 'claymation'],
}

/** Splits a folding group's options into the ones shown and the ones behind 展開. */
function fold(group: string | undefined, options: OptionDef[]): Pick<OptionLine, 'options' | 'more'> {
  const featured = group ? FEATURED[group] : undefined
  if (!featured || options.length <= FOLD_AT) return { options, more: [] }
  const rank = (o: OptionDef) => (featured.includes(o.id) ? featured.indexOf(o.id) : Infinity)
  const ranked = options.map((o, i) => ({ o, i })).sort((a, b) => rank(a.o) - rank(b.o) || a.i - b.i).map((x) => x.o)
  const shown = ranked.slice(0, FOLD_AT)
  return { options: shown, more: options.filter((o) => !shown.includes(o)) }
}

/**
 * Splits a block's chips into lines so choose-one options never sit among options that stack:
 * one line per exclusive group, in library order, then one line per `line` of stacking options,
 * then the other options that can be combined (可多選, or 其他 after named lines).
 * A block whose options all exclude each other (single, or one group plus alone options) stays one line.
 */
export function optionLines(def: BlockDef, options: OptionDef[]): OptionLine[] {
  const groups = [...new Set(options.flatMap((o) => (o.group ? [o.group] : [])))]
  const free = options.filter((o) => !o.group && !o.alone)
  // Named lines run in GROUP_LABEL order, so they read in a set order whatever order their options are said in.
  const lineOrder = Object.keys(GROUP_LABEL)
  const named = [...new Set(free.flatMap((o) => (o.line ? [o.line] : [])))].sort((x, y) => lineOrder.indexOf(x) - lineOrder.indexOf(y))
  const loose = free.filter((o) => !o.line)
  if (def.single || (groups.length <= 1 && free.length === 0)) return [{ label: '', exclusive: options.length > 1, ...fold(groups.length === 1 ? groups[0] : undefined, options) }]
  if (groups.length === 0 && named.length <= 1) return [{ label: '', exclusive: false, options, more: [] }]
  const alone = options.filter((o) => o.alone)
  const lines: OptionLine[] = groups.map((g, i) => ({
    label: groupLabel(g),
    // A group with one option offered in this mode is an on/off chip, not a choice of one.
    exclusive: options.filter((o) => o.group === g).length + (i === 0 ? alone.length : 0) > 1,
    // An option that clears the whole block reads as one more choice in the first line.
    ...fold(g, [...(i === 0 ? alone : []), ...options.filter((o) => o.group === g)]),
  }))
  for (const n of named) lines.push({ label: groupLabel(n), exclusive: false, options: free.filter((o) => o.line === n), more: [] })
  if (loose.length) lines.push({ label: moreLabel(def.kind, named.length > 0), exclusive: false, options: loose, more: [] })
  return lines
}

export interface Canvas {
  /** Width and height, after orientation. Undefined when nothing sets a shape. */
  ar?: [number, number]
  /** The sentence each selected format option contributes; an orientation folded into a ratio says nothing. */
  textOf: (o: OptionDef) => string
}

/** Combines the format block's ratio and orientation chips into one canvas shape. */
export function canvasOf(selected: OptionDef[]): Canvas {
  const ratio = selected.find((o) => o.ratio)
  const orient = selected.find((o) => o.orient)?.orient
  if (!ratio?.ratio) return { textOf: (o) => o.text }
  const [w, h] = ratio.ratio
  const turn = !!orient && w !== h && orient !== (w > h ? 'landscape' : 'portrait')
  return {
    ar: turn ? [h, w] : [w, h],
    textOf: (o) => (o.orient ? '' : o === ratio && turn ? (o.turned ?? o.text) : o.text),
  }
}

/** The canvas as the interface names it, e.g. 「4:5 直式」、「明信片 橫式」、「1:1」 (in English, 4:5 portrait). */
export function canvasLabel(formatIds: string[]): string | undefined {
  const selected = formatIds.map((id) => BLOCK_BY_KIND.format.options.find((o) => o.id === id)).filter((o) => o !== undefined)
  const ratio = selected.find((o) => o.ratio)
  const orient = selected.find((o) => o.orient)
  if (!ratio) return selected.find((o) => o.id === 'keep-ratio')?.label ?? orient?.label
  const { ar } = canvasOf(selected)
  const [w, h] = ar!
  if (w === h) return ratio.label
  const side = w > h ? msg().blocks.landscape : msg().blocks.portrait
  return ratio.id === 'r-postcard' ? `${msg().blocks.postcard} ${side}` : `${w}:${h} ${side}`
}

export function blockLabel(kind: BlockKind, heading?: string): string {
  if (kind === 'custom') return heading || msg().blocks.customBlock
  return BLOCK_BY_KIND[kind].label
}

export function blockHeading(kind: BlockKind, heading?: string): string {
  if (heading) return heading
  if (kind === 'custom') return 'NOTES'
  return BLOCK_BY_KIND[kind].heading
}
