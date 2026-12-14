import { parseAdmissionData, validBranchId } from './helpers.js'

const MAX_GUARDIANS_PER_STUDENT = 5

function safeSlug(value) {
  return String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 56)
}

function buildStudentClassLabel(record) {
  const cls = String(record.class || record.classApplied || '').trim()
  const sec = String(record.section || '').trim()
  if (cls && sec) return `${cls}-${sec}`
  return cls || sec || '—'
}

function extractGuardiansFromStudent(record) {
  const list = []
  const seen = new Set()
  const addEntry = (entry) => {
    const cleanName = String(entry?.name || '').trim()
    const cleanRelation = String(entry?.relation || 'Guardian').trim() || 'Guardian'
    if (!cleanName) return
    const dedupeKey = `${cleanRelation.toLowerCase()}::${cleanName.toLowerCase()}`
    if (seen.has(dedupeKey)) return
    seen.add(dedupeKey)
    list.push({
      relation: cleanRelation,
      name: cleanName,
      phone: String(entry?.phone || entry?.mobile || '').trim(),
      email: String(entry?.email || '').trim(),
      occupation: String(entry?.occupation || '').trim(),
      address: String(entry?.address || '').trim(),
    })
  }

  const defaultPhone = record.guardianMobile || record.contact || record.phone || ''
  const defaultEmail = record.guardianEmail || record.email || ''
  const defaultOccupation = record.guardianOccupation || record.occupation || ''
  const defaultAddress = record.guardianAddress || record.address || record.presentAddress || ''

  const primaryName = record.parentName || record.fatherName || ''
  const primaryRelation = record.guardianRelation || record.relation || (record.fatherName ? 'Father' : 'Guardian')
  addEntry({
    relation: primaryRelation,
    name: primaryName,
    phone: defaultPhone,
    email: defaultEmail,
    occupation: defaultOccupation,
    address: defaultAddress,
  })

  if (Array.isArray(record.extraGuardians)) {
    for (const extra of record.extraGuardians) {
      addEntry({
        relation: extra?.relation || 'Guardian',
        name: extra?.name,
        phone: extra?.mobile || extra?.phone || defaultPhone,
        email: extra?.email || defaultEmail,
        occupation: extra?.occupation || defaultOccupation,
        address: extra?.address || defaultAddress,
      })
    }
  }

  if (record.motherName) {
    addEntry({
      relation: 'Mother',
      name: record.motherName,
      phone: defaultPhone,
      email: defaultEmail,
      occupation: defaultOccupation,
      address: defaultAddress,
    })
  }

  return list.slice(0, MAX_GUARDIANS_PER_STUDENT)
}

export async function syncStudentGuardiansToParents(executor, record) {
  if (!record || typeof record !== 'object' || record.trashed) return
  const branchId = String(record.branchId || '').trim()
  const studentName = String(record.name || '').trim()
  if (!validBranchId(branchId) || branchId === 'all' || !studentName) return

  const safeStudentId = safeSlug(record.id)
  if (!safeStudentId) return

  let branchCode = String(record.branchCode || '').trim()
  if (!branchCode) {
    const [bRows] = await executor.execute('SELECT code FROM admin_branches WHERE id = ? LIMIT 1', [branchId])
    branchCode = String(bRows[0]?.code || branchId)
  }

  const guardians = extractGuardiansFromStudent(record)
  const studentClass = buildStudentClassLabel(record)
  const studentAdmissionNo = String(record.admissionNo || record.registerNo || '').trim()

  const [branchParents] = await executor.execute(
    'SELECT id, record_data FROM parents WHERE branch_id = ?',
    [branchId],
  )
  const byNameAndStudent = new Map()
  for (const row of branchParents) {
    const parsed = parseAdmissionData(row.record_data)
    if (!parsed) continue
    const key = `${String(parsed.name || '').trim().toLowerCase()}::${String(parsed.studentName || '').trim().toLowerCase()}`
    byNameAndStudent.set(key, { id: row.id, parsed })
  }

  for (let idx = 0; idx < guardians.length; idx += 1) {
    const g = guardians[idx]
    const defaultId = `P_${safeStudentId}_${idx}`
    const matchKey = `${g.name.toLowerCase()}::${studentName.toLowerCase()}`
    const matched = byNameAndStudent.get(matchKey)
    const parentId = matched?.id || defaultId
    const [existingRows] = await executor.execute(
      'SELECT record_data FROM parents WHERE id = ? LIMIT 1',
      [parentId],
    )
    const existing = existingRows[0] ? parseAdmissionData(existingRows[0].record_data) : matched?.parsed || null
    const parentRecord = {
      ...(existing && typeof existing === 'object' ? existing : {}),
      id: parentId,
      studentId: String(record.id),
      branchId,
      branchCode,
      name: g.name,
      relation: g.relation,
      studentName,
      studentAdmissionNo,
      studentClass,
      phone: g.phone,
      email: g.email,
      occupation: g.occupation,
      address: g.address,
      portalAccess: existing?.portalAccess !== undefined ? existing.portalAccess : true,
      smsAlerts: existing?.smsAlerts !== undefined ? existing.smsAlerts : true,
      trashed: existing?.trashed === true,
    }
    if (existingRows.length) {
      await executor.execute(
        'UPDATE parents SET branch_id = ?, record_data = ? WHERE id = ?',
        [branchId, JSON.stringify(parentRecord), parentId],
      )
    } else {
      await executor.execute(
        'INSERT INTO parents (id, branch_id, record_data) VALUES (?, ?, ?)',
        [parentId, branchId, JSON.stringify(parentRecord)],
      )
    }
  }
}
