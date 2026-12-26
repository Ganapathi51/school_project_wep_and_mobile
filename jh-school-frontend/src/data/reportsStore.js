import { parseJsonResponse } from '../lib/utils'

export async function fetchReportsSummary({ branch = 'all', period = 'session' } = {}) {
  const params = new URLSearchParams({ branch, period })
  const response = await fetch(`/api/reports/summary?${params.toString()}`, { credentials: 'same-origin' })
  const data = await parseJsonResponse(response, 'Unable to load analytics report summary.')
  if (!response.ok) throw new Error(data.message || 'Unable to load analytics report summary.')
  return data
}

export async function fetchDailyFeeCollection({
  branch = 'all',
  date = '',
  from = '',
  to = '',
  className = 'all',
  paymentMode = 'all',
  feesGroupId = 'all',
  feesTypeId = 'all',
  status = 'all',
  search = '',
} = {}) {
  const params = new URLSearchParams({ branch })
  if (date) params.set('date', date)
  if (from) params.set('from', from)
  if (to) params.set('to', to)
  if (className && className !== 'all') params.set('className', className)
  if (paymentMode && paymentMode !== 'all') params.set('paymentMode', paymentMode)
  if (feesGroupId && feesGroupId !== 'all') params.set('feesGroupId', feesGroupId)
  if (feesTypeId && feesTypeId !== 'all') params.set('feesTypeId', feesTypeId)
  if (status && status !== 'all') params.set('status', status)
  if (search) params.set('search', search)
  const response = await fetch(`/api/reports/daily-fee-collection?${params.toString()}`, {
    credentials: 'same-origin',
  })
  const data = await parseJsonResponse(response, 'Unable to load daily fee collection summary.')
  if (!response.ok) throw new Error(data.message || 'Unable to load daily fee collection summary.')
  return data
}
