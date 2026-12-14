import { adminBranches } from '../data/adminData'

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

export function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return `${String(date.getDate()).padStart(2, '0')} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

export function getBranch(id, branchesList = adminBranches) {
  const list = Array.isArray(branchesList) && branchesList.length ? branchesList : adminBranches
  const match = list.find((branch) => String(branch.id) === String(id))
  if (match) return match
  return {
    id: String(id || ''),
    name: id === 'all' ? 'All Branches (Combined)' : String(id || '—'),
    code: id === 'all' ? 'ALL' : String(id || '—'),
  }
}

export function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export function getStatusStyle(status) {
  return status === 'Active'
    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
    : 'bg-slate-100 text-slate-600 border-slate-200'
}

export function getAccountStatusStyle(status) {
  return status === 'Active'
    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
    : 'bg-rose-50 text-rose-700 border-rose-200'
}
