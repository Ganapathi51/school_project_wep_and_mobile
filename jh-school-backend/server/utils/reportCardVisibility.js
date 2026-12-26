export const DEFAULT_REPORT_CARD_CONFIG = {
  enabled: false,
  mode: 'selected',
  publishedExamIds: [],
  updatedAt: '',
  updatedBy: '',
}

export function normalizeReportCardConfig(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_REPORT_CARD_CONFIG, publishedExamIds: [] }
  }
  const publishedExamIds = Array.isArray(raw.publishedExamIds)
    ? [...new Set(raw.publishedExamIds.map((id) => String(id || '').trim()).filter(Boolean))]
    : []
  const mode = raw.mode === 'all' ? 'all' : 'selected'
  return {
    enabled: Boolean(raw.enabled),
    mode,
    publishedExamIds,
    updatedAt: String(raw.updatedAt || ''),
    updatedBy: String(raw.updatedBy || ''),
  }
}

export function isExamReportCardVisibleToParents(examId, config, examSetups = []) {
  const cfg = normalizeReportCardConfig(config)
  if (!cfg.enabled) return false

  const id = String(examId || '').trim()
  const setupsList = Array.isArray(examSetups) ? examSetups : []
  const setup = setupsList.find((ex) => String(ex?.id || '').trim() === id) || null

  if (cfg.mode === 'all') {
    if (setup && setup.reportCardPublished === false) return false
    return true
  }

  if (setup && setup.reportCardPublished === true) return true
  if (id && cfg.publishedExamIds.includes(id)) return true
  return false
}
