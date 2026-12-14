import { parseJsonResponse } from '../lib/utils'

export async function fetchReportsSummary({ branch = 'all', period = 'session' } = {}) {
  const params = new URLSearchParams({ branch, period })
  const response = await fetch(`/api/reports/summary?${params.toString()}`, { credentials: 'same-origin' })
  const data = await parseJsonResponse(response, 'Unable to load analytics report summary.')
  if (!response.ok) throw new Error(data.message || 'Unable to load analytics report summary.')
  return data
}
