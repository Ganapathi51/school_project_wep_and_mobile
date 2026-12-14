import { db } from '../db.js'
import {
  examBranches,
  examClasses,
  examSections,
  examStudents,
  examSubjectsMaster,
} from '../../seed-data/examData.js'

export const INVENTORY_COLLECTIONS = [
  'products',
  'categories',
  'stores',
  'suppliers',
  'units',
  'purchases',
  'sales',
  'issues',
]

export const parseAdmissionData = (value) => (typeof value === 'string' ? JSON.parse(value) : value)

export const validBranchId = (value) => /^[a-zA-Z0-9_-]{1,32}$/.test(String(value || ''))

export const validImageDataUrl = (value) =>
  value == null ||
  value === '' ||
  (typeof value === 'string' &&
    /^data:image\/(png|jpe?g|webp|gif|bmp|avif);base64,/.test(value) &&
    value.length <= 12_000_000)

export async function loadAcademicCatalog() {
  const [branchRows] = await db.query("SELECT id, code, branch_data FROM admin_branches WHERE id <> 'all' ORDER BY id ASC")
  const branches =
    branchRows.length > 0
      ? branchRows.map((row) => {
          const b = parseAdmissionData(row.branch_data) || {}
          return {
            id: String(row.id || b.id),
            name: String(b.name || b.shortName || row.id),
            shortName: String(b.shortName || b.name || row.id),
            code: String(b.code || row.code || row.id),
          }
        })
      : examBranches

  const [studentRows] = await db.query('SELECT branch_id, record_data FROM students ORDER BY created_at DESC')
  const liveStudents = []
  for (const row of studentRows) {
    const s = parseAdmissionData(row.record_data)
    if (!s || s.trashed) continue
    liveStudents.push({
      id: s.id,
      admissionNo: s.admissionNo || s.id,
      rollNo: s.rollNo || '',
      name: s.name,
      className: String(s.class || s.classApplied || s.className || '').trim(),
      section: String(s.section || '').trim(),
      branchId: String(s.branchId || row.branch_id || ''),
      status: s.status || 'Active',
    })
  }

  const [acadRows] = await db.query(
    "SELECT collection_key, record_data FROM academic_collections WHERE collection_key IN ('classes', 'sections', 'subjects')",
  )
  const acadMap = Object.fromEntries(acadRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))

  const [settingsRows] = await db.query(
    "SELECT collection_key, record_data FROM system_settings_collections WHERE collection_key IN ('admissionOptions', 'sessions')",
  )
  const settingsMap = Object.fromEntries(settingsRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const admissionOptions = settingsMap.admissionOptions || {}
  const settingsSessions = Array.isArray(settingsMap.sessions)
    ? settingsMap.sessions.map((s) => String(s?.name || '').replace(/–/g, '-').trim()).filter(Boolean)
    : []
  const academicYears = [...new Set([...settingsSessions, '2026-2027', '2025-2026', '2024-2025'])]

  const classIdToRecord = new Map()
  const classSet = new Set()
  const classesByBranchMap = new Map()
  const addBranchClass = (bId, clsName) => {
    const clean = String(clsName || '').trim()
    if (!clean) return
    classSet.add(clean)
    if (!bId || bId === 'all') return
    if (!classesByBranchMap.has(bId)) classesByBranchMap.set(bId, new Set())
    classesByBranchMap.get(bId).add(clean)
  }

  for (const c of acadMap.classes || []) {
    if (!c || c.status === 'Inactive' || !c.name) continue
    classIdToRecord.set(String(c.id), c)
    addBranchClass(String(c.branchId || ''), c.name)
  }

  if (admissionOptions.classesByBranch && typeof admissionOptions.classesByBranch === 'object') {
    for (const [bId, clsList] of Object.entries(admissionOptions.classesByBranch)) {
      if (!Array.isArray(clsList)) continue
      for (const clsName of clsList) addBranchClass(String(bId), clsName)
    }
  }

  for (const s of liveStudents) {
    if (s.className) addBranchClass(String(s.branchId || ''), s.className)
  }

  const sectionSet = new Set()
  const sectionsByBranchMap = new Map()
  const sectionsByBranchClassMap = new Map()
  const addBranchClassSection = (bId, clsName, secName) => {
    const cleanSec = String(secName || '').trim()
    if (!cleanSec) return
    sectionSet.add(cleanSec)
    if (bId && bId !== 'all') {
      if (!sectionsByBranchMap.has(bId)) sectionsByBranchMap.set(bId, new Set())
      sectionsByBranchMap.get(bId).add(cleanSec)
      const cleanCls = String(clsName || '').trim()
      if (cleanCls) {
        const key = `${bId}::${cleanCls}`
        if (!sectionsByBranchClassMap.has(key)) sectionsByBranchClassMap.set(key, new Set())
        sectionsByBranchClassMap.get(key).add(cleanSec)
      }
    }
  }

  for (const sec of acadMap.sections || []) {
    if (!sec || sec.status === 'Inactive' || !sec.name) continue
    const linkedClass = classIdToRecord.get(String(sec.classId || ''))
    addBranchClassSection(
      String(sec.branchId || linkedClass?.branchId || ''),
      linkedClass?.name || '',
      sec.name,
    )
  }

  if (Array.isArray(admissionOptions.sections)) {
    for (const secName of admissionOptions.sections) {
      const cleanSec = String(secName || '').trim()
      if (cleanSec) sectionSet.add(cleanSec)
    }
  }

  for (const s of liveStudents) {
    if (s.section) addBranchClassSection(String(s.branchId || ''), s.className, s.section)
  }

  const classes = classSet.size > 0 ? [...classSet] : [...examClasses]
  const sections = sectionSet.size > 0 ? [...sectionSet] : [...examSections]
  const classesByBranch = Object.fromEntries(
    [...classesByBranchMap.entries()].map(([k, set]) => [k, [...set]]),
  )
  const sectionsByBranch = Object.fromEntries(
    [...sectionsByBranchMap.entries()].map(([k, set]) => [k, [...set]]),
  )
  const sectionsByBranchClass = Object.fromEntries(
    [...sectionsByBranchClassMap.entries()].map(([k, set]) => [k, [...set]]),
  )

  const subjectSet = new Set(
    (acadMap.subjects || [])
      .filter((sub) => sub && sub.status !== 'Inactive' && sub.name)
      .map((sub) => String(sub.name).trim()),
  )
  if (subjectSet.size === 0) {
    for (const s of examSubjectsMaster) subjectSet.add(s)
  }

  return {
    branches,
    classes,
    sections,
    classesByBranch,
    sectionsByBranch,
    sectionsByBranchClass,
    subjects: [...subjectSet],
    academicYears,
    students: liveStudents,
  }
}
