import { db, run } from '../db.js'
import { parseAdmissionData, validBranchId } from '../utils/helpers.js'

function validParent(record) {
  return (
    record &&
    typeof record === 'object' &&
    !Array.isArray(record) &&
    typeof record.id === 'string' &&
    /^[a-zA-Z0-9_-]{1,80}$/.test(record.id) &&
    typeof record.name === 'string' &&
    record.name.trim().length > 0 &&
    record.name.length <= 200 &&
    typeof record.studentName === 'string' &&
    record.studentName.trim().length > 0 &&
    record.studentName.length <= 200 &&
    validBranchId(record.branchId) &&
    record.branchId !== 'all'
  )
}

export async function list(req, res) {
  const branch = String(req.query.branch || 'all')
  if (branch !== 'all' && !validBranchId(branch)) return res.status(400).json({ message: 'Invalid branch.' })
  const [rows] = branch === 'all'
    ? await db.query('SELECT record_data FROM parents ORDER BY created_at DESC')
    : await db.execute('SELECT record_data FROM parents WHERE branch_id = ? ORDER BY created_at DESC', [branch])
  return res.json({ parents: rows.map((row) => parseAdmissionData(row.record_data)) })
}

export async function create(req, res) {
  const parent = req.body
  if (!validParent(parent)) {
    return res.status(400).json({ message: 'Parent name, student name, and branch are required.' })
  }
  const record = {
    ...parent,
    branchId: String(parent.branchId).trim(),
    name: parent.name.trim(),
    studentName: parent.studentName.trim(),
  }
  try {
    await run('INSERT INTO parents (id, branch_id, record_data) VALUES (?, ?, ?)', [
      record.id,
      record.branchId,
      JSON.stringify(record),
    ])
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'This parent ID already exists.' })
    throw error
  }
  return res.status(201).json({ parent: record })
}

export async function update(req, res) {
  const parent = req.body
  if (!validParent(parent) || parent.id !== req.params.id) {
    return res.status(400).json({ message: 'Valid parent ID, name, student name, and branch are required.' })
  }
  const record = {
    ...parent,
    branchId: String(parent.branchId).trim(),
    name: parent.name.trim(),
    studentName: parent.studentName.trim(),
  }
  const result = await run('UPDATE parents SET branch_id = ?, record_data = ? WHERE id = ?', [
    record.branchId,
    JSON.stringify(record),
    record.id,
  ])
  if (!result.affectedRows) return res.status(404).json({ message: 'Parent record not found.' })
  return res.json({ parent: record })
}

export async function remove(req, res) {
  const result = await run('DELETE FROM parents WHERE id = ?', [req.params.id])
  if (!result.affectedRows) return res.status(404).json({ message: 'Parent record not found.' })
  return res.status(204).end()
}
