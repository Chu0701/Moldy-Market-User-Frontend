export const OUTCOME_OPTIONS = ['AGREE_PRICE', 'PROPOSE_PRICE']

export const CHECKLIST_ITEMS = [
  'exterior',
  'screen',
  'battery',
  'camera',
  'functions',
  'accessories',
  'warranty',
  'serial',
  'connectivity',
  'controls',
  'otherFunctions',
]

export const CHECKLIST_GROUPS = [
  { key: 'physical', items: ['exterior'] },
  { key: 'functional', items: ['screen', 'battery', 'connectivity', 'controls', 'otherFunctions'] },
  { key: 'accessories', items: ['accessories'] },
  { key: 'additional', items: ['camera', 'functions', 'warranty', 'serial'] },
]

export const CHECKLIST_RATINGS = ['GOOD', 'FAIR', 'ISSUE', 'NA']

/**
 * Maps each checklist item to its rating option group.
 * This determines which semantic labels are shown to the appraiser.
 * Values still serialize to GOOD/FAIR/ISSUE/NA for backend compatibility.
 */
export const RATING_OPTION_GROUP_BY_ITEM = {
  // Cosmetic/Exterior Assessment (4-tier: Rất tốt, Tốt, Trung bình, Kém)
  exterior: 'cosmetic',
  screen: 'cosmetic',
  battery: 'cosmetic', // Also has functional aspect, but primarily cosmetic in this context
  camera: 'cosmetic',
  controls: 'cosmetic',
  
  // Functional Assessment (5 options available, but we'll use 4: Hoạt động tốt, Không ổn định, Có lỗi, Không hoạt động)
  connectivity: 'functional',
  otherFunctions: 'functional',
  
  // Legacy functional
  functions: 'functional',
  
  // Presence/Accessory Assessment (4-tier: Đầy đủ, Thiếu một phần, Thiếu nhiều, Không có)
  accessories: 'presence',
  
  // Warranty Status (4-tier: Còn bảo hành, Hết bảo hành, Không có bảo hành, Chưa xác minh)
  warranty: 'warranty',
  
  // Verification/Authenticity (4-tier: Khớp thông tin, Không khớp, Không kiểm tra được, Không áp dụng)
  serial: 'verification',
}

export const RATIONALE_TAGS = [
  'cosmeticWear',
  'batteryOrParts',
  'fullBoxWarranty',
  'marketComparable',
  'rarityDemand',
]

const STRUCTURED_HEADER = '[STRUCTURED_APPRAISAL_V1]'
const EVIDENCE_HEADER = '[EVIDENCE_LABELS]'

/** @returns {Record<string, { rating: string, note: string }>} */
export function createDefaultChecklist() {
  return Object.fromEntries(CHECKLIST_ITEMS.map((key) => [key, { rating: 'GOOD', note: '' }]))
}

/**
 * Serialize structured checklist + rationales into conditionAssessment text (<= 5000 chars).
 * @param {{
 *   outcome?: string,
 *   checklist?: Record<string, { rating?: string, note?: string }>,
 *   rationales?: string[],
 *   extraNotes?: string,
 * }} input
 */
export function serializeStructuredAssessment({
  outcome = 'PROPOSE_PRICE',
  checklist = {},
  rationales = [],
  extraNotes = '',
} = {}) {
  const safeOutcome = OUTCOME_OPTIONS.includes(outcome) ? outcome : 'PROPOSE_PRICE'
  const lines = [STRUCTURED_HEADER, `outcome=${safeOutcome}`]

  for (const key of CHECKLIST_ITEMS) {
    const entry = checklist[key] ?? {}
    const rating = CHECKLIST_RATINGS.includes(entry.rating) ? entry.rating : 'GOOD'
    const cleanNote = String(entry.note ?? '')
      .replace(/[\r\n|]+/g, ' ')
      .trim()
      .slice(0, 200)
    lines.push(`${key}=${rating}|${cleanNote}`)
  }

  const safeRationales = (Array.isArray(rationales) ? rationales : []).filter((tag) =>
    RATIONALE_TAGS.includes(tag),
  )
  lines.push(`rationales=${safeRationales.join(',')}`)

  const cleanNotes = String(extraNotes ?? '').trim()
  if (cleanNotes) {
    lines.push(`notes=${cleanNotes}`)
  }

  return lines.join('\n').slice(0, 5000)
}

/**
 * Parse conditionAssessment text back into structured form state or plain-text fallback.
 * @param {string | null | undefined} rawText
 */
export function parseStructuredAssessment(rawText) {
  const text = typeof rawText === 'string' ? rawText.trim() : ''
  if (!text.startsWith(STRUCTURED_HEADER)) {
    return { isStructured: false, raw: text }
  }

  const lines = text.split(/\r?\n/).slice(1)
  let outcome = 'PROPOSE_PRICE'
  const checklist = createDefaultChecklist()
  let rationales = []
  let collectingNotes = false
  const noteLines = []

  for (const line of lines) {
    if (collectingNotes) {
      noteLines.push(line)
      continue
    }
    if (line.startsWith('notes=')) {
      collectingNotes = true
      noteLines.push(line.slice('notes='.length))
      continue
    }
    if (line.startsWith('outcome=')) {
      const value = line.slice('outcome='.length).trim()
      if (OUTCOME_OPTIONS.includes(value)) outcome = value
      continue
    }
    if (line.startsWith('rationales=')) {
      const rawTags = line.slice('rationales='.length).trim()
      rationales = rawTags
        ? rawTags
            .split(',')
            .map((item) => item.trim())
            .filter((tag) => RATIONALE_TAGS.includes(tag))
        : []
      continue
    }
    const eqIndex = line.indexOf('=')
    if (eqIndex > 0) {
      const key = line.slice(0, eqIndex).trim()
      if (CHECKLIST_ITEMS.includes(key)) {
        const rest = line.slice(eqIndex + 1)
        const pipeIndex = rest.indexOf('|')
        const rating = pipeIndex >= 0 ? rest.slice(0, pipeIndex).trim() : rest.trim()
        const note = pipeIndex >= 0 ? rest.slice(pipeIndex + 1).trim() : ''
        checklist[key] = {
          rating: CHECKLIST_RATINGS.includes(rating) ? rating : 'GOOD',
          note,
        }
      }
    }
  }

  const extraNotes = noteLines.join('\n').trim()

  return {
    isStructured: true,
    outcome,
    checklist,
    rationales,
    extraNotes,
  }
}

/**
 * Append optional per-image labels to report description without changing backend schema.
 * @param {string} description
 * @param {string[]} labels
 */
export function appendEvidenceCaptions(description, labels = []) {
  const base = String(description ?? '').trim()
  const cleanLabels = (Array.isArray(labels) ? labels : []).map((label) =>
    String(label ?? '')
      .replace(/[\r\n]+/g, ' ')
      .trim()
      .slice(0, 80),
  )
  if (!cleanLabels.some(Boolean)) return base

  const labelBlock = [
    EVIDENCE_HEADER,
    ...cleanLabels.map((label, index) => `${index + 1}. ${label}`),
  ].join('\n')
  const combined = `${base}\n\n${labelBlock}`
  return combined.length <= 5000 ? combined : base
}

/**
 * Extract clean summary description and per-image captions from report description.
 * @param {string | null | undefined} description
 */
export function extractEvidenceCaptions(description) {
  const raw = typeof description === 'string' ? description : ''
  const markerIndex = raw.indexOf(EVIDENCE_HEADER)
  if (markerIndex === -1) {
    return { cleanDescription: raw.trim(), captions: [] }
  }

  const cleanDescription = raw.slice(0, markerIndex).trim()
  const tail = raw.slice(markerIndex + EVIDENCE_HEADER.length).trim()
  const captions = tail.split(/\r?\n/).map((line) => line.replace(/^\d+\.\s*/, '').trim())
  return { cleanDescription, captions }
}
