export const subjectTones = [
  {
    card: 'border-emerald-200 bg-emerald-50 hover:border-emerald-300',
    text: 'text-emerald-900',
    sub: 'text-emerald-700/80',
    dot: 'bg-emerald-500',
  },
  {
    card: 'border-blue-200 bg-blue-50 hover:border-blue-300',
    text: 'text-blue-900',
    sub: 'text-blue-700/80',
    dot: 'bg-blue-500',
  },
  {
    card: 'border-violet-200 bg-violet-50 hover:border-violet-300',
    text: 'text-violet-900',
    sub: 'text-violet-700/80',
    dot: 'bg-violet-500',
  },
  {
    card: 'border-amber-200 bg-amber-50 hover:border-amber-300',
    text: 'text-amber-900',
    sub: 'text-amber-700/80',
    dot: 'bg-amber-500',
  },
  {
    card: 'border-rose-200 bg-rose-50 hover:border-rose-300',
    text: 'text-rose-900',
    sub: 'text-rose-700/80',
    dot: 'bg-rose-500',
  },
  {
    card: 'border-cyan-200 bg-cyan-50 hover:border-cyan-300',
    text: 'text-cyan-900',
    sub: 'text-cyan-700/80',
    dot: 'bg-cyan-500',
  },
  {
    card: 'border-lime-200 bg-lime-50 hover:border-lime-300',
    text: 'text-lime-900',
    sub: 'text-lime-700/80',
    dot: 'bg-lime-500',
  },
  {
    card: 'border-indigo-200 bg-indigo-50 hover:border-indigo-300',
    text: 'text-indigo-900',
    sub: 'text-indigo-700/80',
    dot: 'bg-indigo-500',
  },
]

export function subjectTone(subjectId, subjects) {
  const index = subjects.findIndex((subject) => subject.id === subjectId)
  if (index < 0) return subjectTones[0]
  return subjectTones[index % subjectTones.length]
}

export function buildTimetableLookup(entries) {
  const lookup = {}
  entries.forEach((entry) => {
    lookup[`${entry.day}-${entry.periodId}`] = entry
  })
  return lookup
}

export function getEmptyPeriods(entries, day, periods) {
  const used = new Set(entries.filter((entry) => entry.day === day).map((entry) => entry.periodId))
  return periods.filter((period) => !used.has(period.id))
}
