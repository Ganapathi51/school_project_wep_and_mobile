import { db, run } from '../db.js'
import { adminBranches } from '../../seed-data/adminData.js'
import { parseAdmissionData, validBranchId, validImageDataUrl } from '../utils/helpers.js'

function validEventType(record) {
  return (
    record &&
    typeof record === 'object' &&
    !Array.isArray(record) &&
    typeof record.id === 'string' &&
    /^[a-zA-Z0-9_-]{1,80}$/.test(record.id) &&
    typeof record.name === 'string' &&
    record.name.trim().length > 0 &&
    record.name.length <= 150
  )
}

function validEvent(record) {
  return (
    record &&
    typeof record === 'object' &&
    !Array.isArray(record) &&
    typeof record.id === 'string' &&
    /^[a-zA-Z0-9_-]{1,80}$/.test(record.id) &&
    typeof record.name === 'string' &&
    record.name.trim().length > 0 &&
    record.name.length <= 200 &&
    validBranchId(record.branchId || '1') &&
    validImageDataUrl(record.image)
  )
}

export async function listTypes(_req, res) {
  const [rows] = await db.query('SELECT record_data FROM event_types ORDER BY created_at DESC')
  return res.json({ eventTypes: rows.map((row) => parseAdmissionData(row.record_data)) })
}

export async function createType(req, res) {
  const record = req.body
  if (!validEventType(record)) return res.status(400).json({ message: 'Event type ID and name are required.' })
  const saved = { ...record, name: record.name.trim() }
  try {
    await run('INSERT INTO event_types (id, record_data) VALUES (?, ?)', [saved.id, JSON.stringify(saved)])
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'This event type already exists.' })
    throw error
  }
  return res.status(201).json({ eventType: saved })
}

export async function updateType(req, res) {
  const record = req.body
  if (!validEventType(record) || record.id !== req.params.id) {
    return res.status(400).json({ message: 'Valid event type ID and name are required.' })
  }
  const saved = { ...record, name: record.name.trim() }
  const result = await run('UPDATE event_types SET record_data = ? WHERE id = ?', [JSON.stringify(saved), saved.id])
  if (!result.affectedRows) return res.status(404).json({ message: 'Event type not found.' })
  return res.json({ eventType: saved })
}

export async function removeType(req, res) {
  const result = await run('DELETE FROM event_types WHERE id = ?', [req.params.id])
  if (!result.affectedRows) return res.status(404).json({ message: 'Event type not found.' })
  return res.status(204).end()
}

export async function bootstrap(_req, res) {
  const [branchRows] = await db.query("SELECT branch_data FROM admin_branches WHERE id <> 'all'")
  const branches =
    branchRows.length > 0
      ? branchRows.map((row) => {
          const b = parseAdmissionData(row.branch_data)
          return { id: String(b.id), name: b.name, code: b.code }
        })
      : adminBranches.filter((b) => b.id !== 'all')

  const [[sessionsRow]] = await db.query("SELECT record_data FROM academic_collections WHERE collection_key = 'sessions' LIMIT 1")
  const sessionList = sessionsRow ? parseAdmissionData(sessionsRow.record_data) : []
  const academicYearSet = new Set(
    Array.isArray(sessionList) && sessionList.length > 0
      ? sessionList.map((s) => s?.name || s?.label || s).filter(Boolean)
      : [],
  )
  const [typeRows] = await db.query('SELECT record_data FROM event_types ORDER BY created_at DESC')
  const [eventRows] = await db.query('SELECT record_data, image_data FROM events ORDER BY created_at DESC')
  const events = eventRows.map((row) => ({ ...parseAdmissionData(row.record_data), image: row.image_data || '' }))
  for (const ev of events) {
    if (ev?.academicYear) academicYearSet.add(ev.academicYear)
  }

  return res.json({
    branches,
    academicYears: [...academicYearSet],
    eventTypes: typeRows.map((row) => parseAdmissionData(row.record_data)),
    events,
  })
}

export async function listEvents(req, res) {
  const branch = String(req.query.branch || 'all')
  if (branch !== 'all' && !validBranchId(branch)) return res.status(400).json({ message: 'Invalid branch.' })
  const [rows] = branch === 'all'
    ? await db.query('SELECT record_data, image_data FROM events ORDER BY created_at DESC')
    : await db.execute('SELECT record_data, image_data FROM events WHERE branch_id = ? ORDER BY created_at DESC', [branch])
  return res.json({ events: rows.map((row) => ({ ...parseAdmissionData(row.record_data), image: row.image_data || '' })) })
}

export async function createEvent(req, res) {
  const ev = req.body
  if (!validEvent(ev)) return res.status(400).json({ message: 'Event name, branch, and valid image are required.' })
  const record = { ...ev, branchId: String(ev.branchId || '1'), name: ev.name.trim() }
  const image = record.image || ''
  try {
    await run('INSERT INTO events (id, branch_id, record_data, image_data) VALUES (?, ?, ?, ?)', [
      record.id,
      record.branchId,
      JSON.stringify({ ...record, image: '' }),
      image,
    ])
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'This event ID already exists.' })
    throw error
  }
  return res.status(201).json({ event: record })
}

export async function updateEvent(req, res) {
  const ev = req.body
  if (!validEvent(ev) || ev.id !== req.params.id) {
    return res.status(400).json({ message: 'Valid event ID, name, branch, and image are required.' })
  }
  const record = { ...ev, branchId: String(ev.branchId || '1'), name: ev.name.trim() }
  const image = record.image || ''
  const result = await run('UPDATE events SET branch_id = ?, record_data = ?, image_data = ? WHERE id = ?', [
    record.branchId,
    JSON.stringify({ ...record, image: '' }),
    image,
    record.id,
  ])
  if (!result.affectedRows) return res.status(404).json({ message: 'Event not found.' })
  return res.json({ event: record })
}

export async function removeEvent(req, res) {
  const result = await run('DELETE FROM events WHERE id = ?', [req.params.id])
  if (!result.affectedRows) return res.status(404).json({ message: 'Event not found.' })
  return res.status(204).end()
}
