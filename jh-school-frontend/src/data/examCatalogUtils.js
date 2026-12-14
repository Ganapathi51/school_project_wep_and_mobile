export function getClassesForBranch(store, branchId) {
  const bId = String(branchId || '').trim()
  const allClasses = Array.isArray(store?.classes) ? store.classes : []
  if (!bId || bId === 'all') return allClasses
  const map = store?.classesByBranch
  if (!map || typeof map !== 'object') return allClasses
  if (Array.isArray(map[bId])) return map[bId]
  return Object.keys(map).length === 0 ? allClasses : []
}

export function getSectionsForClass(store, branchId, className) {
  const bId = String(branchId || '').trim()
  const cName = String(className || '').trim()
  const allSections = Array.isArray(store?.sections) ? store.sections : []
  const byBranchClass = store?.sectionsByBranchClass || {}
  const byBranch = store?.sectionsByBranch || {}

  if (bId && bId !== 'all' && cName) {
    const exact = byBranchClass[`${bId}::${cName}`]
    if (Array.isArray(exact) && exact.length > 0) return exact
  }

  if ((!bId || bId === 'all') && cName) {
    const matching = new Set()
    const suffix = `::${cName}`
    for (const [key, list] of Object.entries(byBranchClass)) {
      if (key.endsWith(suffix) && Array.isArray(list)) {
        for (const sec of list) matching.add(sec)
      }
    }
    if (matching.size > 0) return [...matching]
  }

  if (bId && bId !== 'all' && Array.isArray(byBranch[bId]) && byBranch[bId].length > 0) {
    return byBranch[bId]
  }

  return allSections
}

export function normalizeBranchesList(branchesList) {
  if (!Array.isArray(branchesList)) return null
  return branchesList
    .filter((b) => b && String(b.id || '') !== 'all')
    .map((b) => ({
      id: String(b.id),
      name: String(b.name || b.shortName || b.id),
      shortName: String(b.shortName || b.name || b.id),
      code: String(b.code || b.id),
    }))
}
