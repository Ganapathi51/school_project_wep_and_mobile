import { db, get } from '../db.js'
import { isBranchScoped, ROLES } from '../auth/roles.js'
import { evaluateDocumentExpiry } from './documentReminders.js'
import { loadAcademicCatalog, parseAdmissionData } from './helpers.js'
import { isExamReportCardVisibleToParents, normalizeReportCardConfig } from './reportCardVisibility.js'
import { loadTransportFeeControlSnapshot } from './transportAccess.js'

const ADMIN_STUDENT_MODULES = new Set([
  'students',
  'admission',
  'parents',
  'student_accounting',
  'documents',
  'academic',
  'arabic',
  'homework',
  'exams',
  'online_exam',
  'supervision',
  'daily_activities',
  'attendance',
  'qr_attendance',
  'cards',
])

export function computeStudentDetailsVisibility(user) {
  const role = user?.role || ''
  if (role === ROLES.SUPER_ADMIN) {
    return {
      role,
      hasAnySection: true,
      profile: true,
      contactFull: true,
      guardians: true,
      academics: true,
      arabic: true,
      attendance: true,
      homework: true,
      exams: true,
      transport: true,
      transportFinance: true,
      fees: true,
      documents: true,
      dailyActivities: true,
      idCard: true,
      adminMeta: true,
    }
  }

  if (role === ROLES.ADMIN) {
    const mods = new Set(Array.isArray(user?.allowedModules) ? user.allowedModules : [])
    const hasAny = [...mods].some((m) => ADMIN_STUDENT_MODULES.has(m))
    const hasStudents = mods.has('students')
    return {
      role,
      hasAnySection: hasAny || true, // admin always has documents access at minimum
      profile: true,
      contactFull: hasStudents || mods.has('admission') || mods.has('parents') || mods.has('student_accounting'),
      guardians: hasStudents || mods.has('parents') || mods.has('admission'),
      academics: hasStudents || mods.has('academic') || mods.has('admission'),
      arabic: hasStudents || mods.has('arabic'),
      attendance: hasStudents || mods.has('attendance') || mods.has('qr_attendance'),
      homework: hasStudents || mods.has('homework'),
      exams: hasStudents || mods.has('exams') || mods.has('online_exam'),
      transport: hasStudents || mods.has('supervision'),
      transportFinance: mods.has('supervision') && mods.has('student_accounting'),
      fees: mods.has('student_accounting'),
      documents: true, // Document Management is available to Admin and Branch Admin
      dailyActivities: hasStudents || mods.has('daily_activities'),
      idCard: hasStudents || mods.has('cards'),
      adminMeta: hasStudents || mods.has('admission'),
    }
  }

  if (role === ROLES.TEACHER) {
    return {
      role,
      hasAnySection: true,
      profile: true,
      contactFull: true,
      guardians: true,
      academics: true,
      arabic: true,
      attendance: true,
      homework: true,
      exams: true,
      transport: true,
      transportFinance: false, // teachers cannot inspect sensitive ledger amounts or admin overrides
      fees: false, // teachers do not have access to fee accounting
      documents: false, // Document Management is strictly Admin & Branch Admin only
      dailyActivities: true,
      idCard: true,
      adminMeta: false,
    }
  }

  if (role === ROLES.ARABIC_STAFF) {
    return {
      role,
      hasAnySection: true,
      profile: true,
      contactFull: false,
      guardians: true, // emergency contact name & phone only
      academics: true,
      arabic: true,
      attendance: false,
      homework: false,
      exams: false,
      transport: false,
      transportFinance: false,
      fees: false,
      documents: false,
      dailyActivities: false,
      idCard: false,
      adminMeta: false,
    }
  }

  if (role === ROLES.STUDENT) {
    return {
      role,
      hasAnySection: true,
      profile: true,
      contactFull: true,
      guardians: true,
      academics: true,
      arabic: true,
      attendance: true,
      homework: true,
      exams: true,
      transport: true,
      transportFinance: false,
      fees: true,
      documents: false, // Document Management is Admin & Branch Admin only
      dailyActivities: true,
      idCard: true,
      adminMeta: false,
    }
  }

  return {
    role,
    hasAnySection: false,
    profile: false,
    contactFull: false,
    guardians: false,
    academics: false,
    arabic: false,
    attendance: false,
    homework: false,
    exams: false,
    transport: false,
    transportFinance: false,
    fees: false,
    documents: false,
    dailyActivities: false,
    idCard: false,
    adminMeta: false,
  }
}

async function verifyArabicStaffStudentAccess(user, studentRow) {
  const empId = String(user?.employeeId || '').trim()
  if (!empId) return false
  const branchId = String(user?.branchId || studentRow.branch_id || '').trim()
  const [allocRows] = await db.execute(
    `SELECT asa.id
     FROM arabic_student_allocations asa
     INNER JOIN arabic_staff_assignments stf
       ON stf.arabic_class_id = asa.arabic_class_id
      AND stf.branch_id = asa.branch_id
      AND stf.status = 'Active'
      AND (stf.arabic_section_id IS NULL OR stf.arabic_section_id = '' OR stf.arabic_section_id = asa.arabic_section_id)
     WHERE asa.student_id = ?
       AND asa.branch_id = ?
       AND asa.status = 'Active'
       AND stf.employee_id = ?
     LIMIT 1`,
    [studentRow.id, branchId, empId],
  )
  return allocRows.length > 0
}

function buildSanitizedStudentHeader(parsed, row, branchInfo, visibility) {
  const fullName = String(
    parsed.name || `${parsed.firstName || ''} ${parsed.lastName || ''}`.trim() || row.admission_no,
  ).trim()
  const base = {
    id: String(row.id),
    admissionNo: String(parsed.admissionNo || row.admission_no || row.id),
    name: fullName,
    firstName: String(parsed.firstName || ''),
    lastName: String(parsed.lastName || ''),
    rollNo: String(parsed.rollNo || parsed.roll || ''),
    class: String(parsed.class || parsed.classApplied || ''),
    section: String(parsed.section || ''),
    gender: String(parsed.gender || ''),
    branchId: String(row.branch_id || parsed.branchId || '1'),
    branchName: String(branchInfo?.name || parsed.branchName || `Branch ${row.branch_id}`),
    branchCode: String(branchInfo?.code || parsed.branchCode || row.branch_id || ''),
    studentPhoto: row.photo_data || parsed.studentPhoto || '',
    status: parsed.status === 'Approved' ? 'Active' : String(parsed.status || 'Active'),
  }

  if (visibility.adminMeta) {
    base.accountStatus = String(parsed.accountStatus || (base.status === 'Deactivated' ? 'Deactivated' : 'Active'))
    base.trashed = Boolean(parsed.trashed)
  }

  if (visibility.contactFull) {
    base.contact = String(parsed.contact || parsed.phone || '')
    base.email = String(parsed.email || '')
    base.dob = String(parsed.dob || parsed.dateOfBirth || '')
    base.bloodGroup = String(parsed.bloodGroup || '')
    base.religion = String(parsed.religion || '')
    base.caste = String(parsed.caste || '')
    base.motherTongue = String(parsed.motherTongue || '')
    base.city = String(parsed.city || '')
    base.state = String(parsed.state || '')
    base.presentAddress = String(parsed.presentAddress || parsed.address || '')
    base.permanentAddress = String(parsed.permanentAddress || parsed.address || '')
    base.previousSchool = String(parsed.previousSchool || '')
    base.admissionDate = String(parsed.admissionDate || parsed.dateOfAdmission || '')
    base.academicYear = String(parsed.academicYear || '2026-2027')
    base.hostelName = String(parsed.hostelName || 'N/A (Day Scholar)')
  }

  return base
}

async function loadGuardiansSection(studentHeader, parsed, visibility) {
  const [parentRows] = await db.execute(
    'SELECT record_data FROM parents WHERE branch_id = ? ORDER BY created_at DESC',
    [studentHeader.branchId],
  )
  const linkedParents = []
  const normStuName = studentHeader.name.toLowerCase()
  for (const r of parentRows) {
    const p = parseAdmissionData(r.record_data)
    if (!p || p.trashed) continue
    const matchesId = p.studentId && String(p.studentId) === studentHeader.id
    const matchesAdm = p.studentAdmissionNo && String(p.studentAdmissionNo) === studentHeader.admissionNo
    const matchesName = normStuName && String(p.studentName || '').trim().toLowerCase() === normStuName
    if (!matchesId && !matchesAdm && !matchesName) continue
    linkedParents.push({
      id: String(p.id || ''),
      name: String(p.name || ''),
      relation: String(p.relation || 'Parent'),
      phone: String(p.phone || p.contact || ''),
      ...(visibility.contactFull
        ? {
            email: String(p.email || ''),
            occupation: String(p.occupation || ''),
            address: String(p.address || ''),
            portalAccess: Boolean(p.portalAccess ?? p.active),
          }
        : {}),
    })
  }

  return {
    fatherName: String(parsed.fatherName || ''),
    motherName: String(parsed.motherName || ''),
    primaryGuardian: String(parsed.parentName || parsed.fatherName || parsed.motherName || ''),
    guardianRelation: String(parsed.guardianRelation || parsed.relation || 'Parent'),
    emergencyPhone: String(parsed.parentPhone || parsed.contact || parsed.phone || ''),
    ...(visibility.contactFull
      ? {
          guardianEmail: String(parsed.guardianEmail || parsed.parentEmail || ''),
          occupation: String(parsed.occupation || parsed.parentOccupation || ''),
          guardianAddress: String(parsed.guardianAddress || parsed.permanentAddress || parsed.address || ''),
        }
      : {}),
    linkedParents,
  }
}

async function loadAcademicsSection(studentHeader, parsed, catalog) {
  const matchingClass = (catalog.classes || []).find(
    (c) => String(c.id) === String(parsed.classId || '') ||
      (String(c.branchId || '1') === studentHeader.branchId && String(c.name || '').toLowerCase() === studentHeader.class.toLowerCase()),
  )
  const matchingSection = (catalog.sections || []).find(
    (s) => String(s.id) === String(parsed.sectionId || '') ||
      (String(s.classId || '') === String(matchingClass?.id || '') && String(s.name || '').toLowerCase() === studentHeader.section.toLowerCase()),
  )
  const [acRows] = await db.query(
    "SELECT collection_key, record_data FROM academic_collections WHERE collection_key IN ('subjects', 'classTeacherAssignments')",
  )
  const acMap = Object.fromEntries(acRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const subjects = Array.isArray(acMap.subjects)
    ? acMap.subjects
        .filter((sub) => {
          const clsMatch = !sub.className || String(sub.className).toLowerCase() === studentHeader.class.toLowerCase()
          const brMatch = !sub.branchId || String(sub.branchId) === studentHeader.branchId
          return clsMatch && brMatch
        })
        .map((sub) => ({
          id: String(sub.id || ''),
          name: String(sub.name || sub.subjectName || ''),
          code: String(sub.code || sub.subjectCode || ''),
          type: String(sub.type || 'Theory'),
        }))
    : []

  const assignments = Array.isArray(acMap.classTeacherAssignments) ? acMap.classTeacherAssignments : []
  const classTeacher = assignments.find(
    (a) =>
      String(a.branchId || '1') === studentHeader.branchId &&
      String(a.className || a.class || '').toLowerCase() === studentHeader.class.toLowerCase() &&
      (!a.section || String(a.section).toLowerCase() === studentHeader.section.toLowerCase()),
  )

  return {
    academicYear: String(parsed.academicYear || '2026-2027'),
    className: studentHeader.class,
    section: studentHeader.section,
    rollNo: studentHeader.rollNo,
    classId: String(matchingClass?.id || parsed.classId || ''),
    sectionId: String(matchingSection?.id || parsed.sectionId || ''),
    classTeacherName: String(classTeacher?.teacherName || classTeacher?.employeeName || ''),
    subjects,
  }
}

async function loadArabicSection(studentHeader) {
  const [rows] = await db.execute(
    `SELECT asa.id, asa.academic_year, asa.status, asa.allocated_at,
            ac.id AS class_id, ac.name AS class_name, ac.code AS class_code,
            asec.id AS section_id, asec.name AS section_name
     FROM arabic_student_allocations asa
     INNER JOIN arabic_classes ac ON ac.id = asa.arabic_class_id
     INNER JOIN arabic_sections asec ON asec.id = asa.arabic_section_id
     WHERE asa.student_id = ? AND asa.status = 'Active'
     ORDER BY asa.allocated_at DESC`,
    [studentHeader.id],
  )
  return {
    enrolled: rows.length > 0,
    allocations: rows.map((r) => ({
      id: String(r.id),
      academicYear: String(r.academic_year || ''),
      arabicClassId: String(r.class_id),
      arabicClassName: String(r.class_name || ''),
      arabicClassCode: String(r.class_code || ''),
      arabicSectionId: String(r.section_id),
      arabicSectionName: String(r.section_name || ''),
      status: String(r.status || 'Active'),
    })),
  }
}

async function loadAttendanceSection(studentHeader) {
  const ids = new Set([studentHeader.id, studentHeader.admissionNo].filter(Boolean))
  const [attRows] = await db.query(
    "SELECT att_date, record_data FROM attendance_records WHERE att_type = 'student' ORDER BY att_date DESC",
  )
  const [qrRows] = await db.query(
    "SELECT att_date, person_id, record_data FROM qr_attendance_records WHERE qr_type = 'student' ORDER BY att_date DESC",
  )

  const byDate = new Map()
  for (const row of attRows) {
    const rec = parseAdmissionData(row.record_data)
    const key = String(rec?.personId || rec?.key || rec?.id || '')
    if (!ids.has(key)) continue
    byDate.set(String(row.att_date), {
      date: String(row.att_date),
      status: String(rec?.status || 'Present'),
      source: 'Register',
      remark: String(rec?.remark || rec?.remarks || ''),
    })
  }
  for (const row of qrRows) {
    if (!ids.has(String(row.person_id || ''))) continue
    const rec = parseAdmissionData(row.record_data)
    if (!byDate.has(String(row.att_date))) {
      byDate.set(String(row.att_date), {
        date: String(row.att_date),
        status: String(rec?.status || 'Present'),
        source: 'QR Scan',
        remark: String(rec?.remark || 'QR Attendance'),
      })
    }
  }

  const records = [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date))
  let daysPresent = 0
  let daysAbsent = 0
  let leaveDays = 0
  for (const r of records) {
    const st = r.status.toLowerCase()
    if (st === 'present' || st === 'late' || st === 'half day') daysPresent += 1
    else if (st === 'leave') leaveDays += 1
    else daysAbsent += 1
  }
  const totalWorkingDays = records.length
  const percentage = totalWorkingDays > 0 ? Number(((daysPresent / totalWorkingDays) * 100).toFixed(1)) : 0
  return {
    totalWorkingDays,
    daysPresent,
    daysAbsent,
    leaveDays,
    percentage,
    recentRecords: records.slice(0, 10),
  }
}

async function loadHomeworkSection(studentHeader) {
  const [rows] = await db.query('SELECT collection_key, record_data FROM homework_collections')
  const stored = Object.fromEntries(rows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const assignments = Array.isArray(stored.assignments) ? stored.assignments : []
  const submissions = Array.isArray(stored.submissions) ? stored.submissions : []
  const ids = new Set([studentHeader.id, studentHeader.admissionNo].filter(Boolean))

  const matchingAssignments = assignments.filter((a) => {
    if (String(a.status || 'Published') === 'Draft') return false
    if (String(a.branchId || '1') !== studentHeader.branchId) return false
    const clsMatch = !a.className || String(a.className).toLowerCase() === studentHeader.class.toLowerCase()
    const secMatch = !a.section || String(a.section).toLowerCase() === studentHeader.section.toLowerCase()
    return clsMatch && secMatch
  })

  const subByHw = new Map()
  for (const s of submissions) {
    if (ids.has(String(s.studentId || '')) || ids.has(String(s.admissionNo || ''))) {
      subByHw.set(String(s.homeworkId), s)
    }
  }

  const recentItems = matchingAssignments.slice(0, 10).map((hw) => {
    const sub = subByHw.get(String(hw.id))
    return {
      id: String(hw.id),
      title: String(hw.title || ''),
      subject: String(hw.subject || ''),
      homeworkDate: String(hw.homeworkDate || ''),
      dueDate: String(hw.submissionDeadline || ''),
      submissionStatus: sub ? String(sub.status || 'Submitted') : 'Pending',
      marksObtained: sub?.marksObtained ?? null,
      maxMarks: hw.maxMarks ?? null,
    }
  })

  const submittedCount = recentItems.filter((i) => i.submissionStatus !== 'Pending').length
  return {
    totalAssigned: matchingAssignments.length,
    submittedCount,
    pendingCount: Math.max(0, matchingAssignments.length - submittedCount),
    recentItems,
  }
}

async function loadExamsSection(studentHeader, viewerRole = '') {
  const [examRows] = await db.query(
    "SELECT collection_key, record_data FROM exam_collections WHERE collection_key IN ('examSetups', 'examTerms', 'reportCardPublishConfig')",
  )
  const storedMap = Object.fromEntries(examRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const setups = Array.isArray(storedMap.examSetups) ? storedMap.examSetups : []
  const terms = Array.isArray(storedMap.examTerms) ? storedMap.examTerms : []
  const reportCardConfig = normalizeReportCardConfig(storedMap.reportCardPublishConfig)
  const setupMap = new Map(setups.map((e) => [String(e.id), e]))

  const [markRows] = await db.execute(
    'SELECT id, exam_id, exam_date, subject_name, student_id, obtained_marks, remarks FROM exam_marks WHERE student_id = ? OR student_id = ? ORDER BY exam_date ASC, created_at ASC',
    [studentHeader.id, studentHeader.admissionNo],
  )

  const isStudentViewer = viewerRole === ROLES.STUDENT
  const visibleRows = isStudentViewer
    ? markRows.filter((r) => isExamReportCardVisibleToParents(r.exam_id, reportCardConfig, setups))
    : markRows

  const reportCardPublished = isStudentViewer
    ? reportCardConfig.enabled && (markRows.length > 0 ? visibleRows.length > 0 : reportCardConfig.mode === 'all' || reportCardConfig.publishedExamIds.length > 0)
    : reportCardConfig.enabled

  if (isStudentViewer && !reportCardPublished) {
    return {
      totalEntries: 0,
      averagePercentage: 0,
      latestExam: null,
      previousExam: null,
      termCount: terms.length,
      reportCardPublished: false,
      publishMessage: 'Report cards have not been published by Admin yet.',
      marks: [],
    }
  }

  const normalized = visibleRows.map((r) => ({
    id: String(r.id),
    examId: String(r.exam_id),
    examDate: String(r.exam_date || ''),
    subject: String(r.subject_name || ''),
    studentId: String(r.student_id || studentHeader.id),
    obtainedMarks: Number(r.obtained_marks || 0),
    remarks: String(r.remarks || ''),
  }))

  // Chronological per-subject comparison
  const bySubj = new Map()
  for (const m of normalized) {
    const k = m.subject.trim().toLowerCase()
    const list = bySubj.get(k) || []
    list.push(m)
    bySubj.set(k, list)
  }
  const enriched = []
  for (const m of normalized) {
    const setup = setupMap.get(String(m.examId))
    const subjCfg = Array.isArray(setup?.subjects)
      ? setup.subjects.find((s) => String(s?.subject || '').trim().toLowerCase() === m.subject.trim().toLowerCase())
      : null
    const maxMarks = Number(subjCfg?.maxMarks ?? setup?.maxMarks ?? setup?.totalMarks ?? 100) || 100
    const percentage = Number(((m.obtainedMarks / maxMarks) * 100).toFixed(1))
    enriched.push({
      id: m.id,
      examId: m.examId,
      examName: String(setup?.name || setup?.examName || m.examId),
      examDate: m.examDate || String(setup?.startDate || ''),
      subjectName: m.subject,
      obtainedMarks: m.obtainedMarks,
      maxMarks,
      percentage,
      remarks: m.remarks,
    })
  }
  const enrichedBySubj = new Map()
  for (const item of enriched) {
    const k = item.subjectName.trim().toLowerCase()
    const list = enrichedBySubj.get(k) || []
    list.push(item)
    enrichedBySubj.set(k, list)
  }
  for (const list of enrichedBySubj.values()) {
    for (let i = 0; i < list.length; i++) {
      if (i > 0) {
        list[i].previousExamName = list[i - 1].examName
        list[i].previousPercentage = list[i - 1].percentage
        list[i].percentageDelta = Number((list[i].percentage - list[i - 1].percentage).toFixed(1))
      } else {
        list[i].previousExamName = ''
        list[i].previousPercentage = null
        list[i].percentageDelta = null
      }
    }
  }
  enriched.reverse()

  // Overall latest vs previous exam summary
  const examBuckets = new Map()
  for (const m of [...enriched].reverse()) {
    const b = examBuckets.get(m.examId) || { examId: m.examId, examName: m.examName, examDate: m.examDate, obt: 0, max: 0 }
    b.obt += m.obtainedMarks
    b.max += m.maxMarks
    examBuckets.set(m.examId, b)
  }
  const examOrder = [...examBuckets.values()].map((b) => ({
    ...b,
    percentage: b.max > 0 ? Number(((b.obt / b.max) * 100).toFixed(1)) : 0,
  }))
  const latestExam = examOrder.length > 0 ? examOrder[examOrder.length - 1] : null
  const previousExam = examOrder.length > 1 ? examOrder[examOrder.length - 2] : null

  const totalObtained = enriched.reduce((sum, m) => sum + m.obtainedMarks, 0)
  const totalMax = enriched.reduce((sum, m) => sum + (m.maxMarks > 0 ? m.maxMarks : 100), 0)
  return {
    totalEntries: enriched.length,
    averagePercentage: totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(1)) : 0,
    latestExam,
    previousExam,
    termCount: terms.length,
    reportCardPublished,
    marks: enriched.slice(0, 15),
  }
}

async function loadTransportSection(studentHeader, visibility) {
  const snapshot = await loadTransportFeeControlSnapshot(db)
  const summary = snapshot.buildSummaryForKey(studentHeader.id) || snapshot.buildSummaryForKey(studentHeader.admissionNo)
  const [trRows] = await db.query(
    "SELECT collection_key, record_data FROM transport_collections WHERE collection_key IN ('routes', 'vehicles', 'stoppages', 'studentAllocations')",
  )
  const trMap = Object.fromEntries(trRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const allocs = Array.isArray(trMap.studentAllocations) ? trMap.studentAllocations : []
  const routes = Array.isArray(trMap.routes) ? trMap.routes : []
  const vehicles = Array.isArray(trMap.vehicles) ? trMap.vehicles : []
  const stoppages = Array.isArray(trMap.stoppages) ? trMap.stoppages : []

  const alloc = allocs.find(
    (a) =>
      String(a.status || 'Active') === 'Active' &&
      (String(a.studentId || '') === studentHeader.id || String(a.admissionNo || '') === studentHeader.admissionNo),
  )
  const route = routes.find((r) => String(r.id) === String(alloc?.routeId || ''))
  const vehicle = vehicles.find((v) => String(v.id) === String(alloc?.vehicleId || ''))
  const stoppage = stoppages.find((s) => String(s.id) === String(alloc?.stoppageId || ''))

  return {
    hasTransportAllocation: Boolean(alloc || summary?.hasTransportAllocation),
    canUseTransport: summary ? Boolean(summary.canUseTransport) : Boolean(alloc),
    accessStatus: String(summary?.accessStatus || (alloc ? 'Allowed' : 'Day Scholar')),
    routeName: String(route?.routeTitle || route?.name || alloc?.routeName || ''),
    vehicleNumber: String(vehicle?.vehicleNumber || vehicle?.vehicleNo || alloc?.vehicleNumber || ''),
    driverName: String(vehicle?.driverName || ''),
    stoppageName: String(stoppage?.stoppageName || stoppage?.name || alloc?.stoppageName || ''),
    tripNumber: alloc?.tripNumber ? Number(alloc.tripNumber) : null,
    ...(visibility.transportFinance && summary
      ? {
          manualOverride: summary.manualOverride,
          overrideReason: summary.overrideReason,
          transportPending: summary.transportPending,
          totalPendingFees: summary.pendingAmount,
        }
      : {}),
  }
}

async function loadFeesSection(studentHeader) {
  const [saRows] = await db.query(
    "SELECT collection_key, record_data FROM student_accounting_collections WHERE collection_key IN ('allocations', 'offlinePayments', 'feesGroups', 'feesTypes')",
  )
  const saMap = Object.fromEntries(saRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const allocationsRaw = Array.isArray(saMap.allocations) ? saMap.allocations : []
  const paymentsRaw = Array.isArray(saMap.offlinePayments) ? saMap.offlinePayments : []
  const feesGroups = new Map((Array.isArray(saMap.feesGroups) ? saMap.feesGroups : []).map((g) => [String(g.id), g]))
  const feesTypes = new Map((Array.isArray(saMap.feesTypes) ? saMap.feesTypes : []).map((t) => [String(t.id), t]))

  const ids = new Set([studentHeader.id, studentHeader.admissionNo].filter(Boolean))
  const matchedAllocs = allocationsRaw.filter((a) => ids.has(String(a?.studentId || '')) || ids.has(String(a?.admissionNo || '')))
  const matchedPayments = paymentsRaw.filter((p) => ids.has(String(p?.studentId || '')) || ids.has(String(p?.admissionNo || '')))

  let totalFees = 0
  let totalDiscount = 0
  let paidAmount = 0
  let pendingAmount = 0
  const allocations = matchedAllocs.map((a) => {
    const gross = Number(a.totalFees || 0)
    const discount = Number(a.discount || 0)
    const net = Math.max(0, gross - discount)
    const paid = Number(a.paidAmount || 0)
    const balance = Math.max(0, net - paid)
    totalFees += net
    totalDiscount += discount
    paidAmount += paid
    pendingAmount += balance
    return {
      id: String(a.id || ''),
      feesGroupName: String(feesGroups.get(String(a.feesGroupId || ''))?.name || a.feesGroupName || 'School Fee'),
      dueDate: String(a.dueDate || ''),
      totalFees: net,
      discount,
      paidAmount: paid,
      pendingAmount: balance,
      status: String(a.status || (balance <= 0 ? 'Paid' : 'Pending')),
    }
  })

  const recentPayments = matchedPayments.slice(0, 10).map((p) => ({
    id: String(p.id || ''),
    receiptNo: String(p.receiptNo || ''),
    feeTitle: String(feesTypes.get(String(p.feesTypeId || ''))?.name || feesGroups.get(String(p.feesGroupId || ''))?.name || 'Fee Payment'),
    amount: Number(p.amount || 0),
    paymentDate: String(p.paymentDate || ''),
    status: String(p.status || 'Verified'),
  }))

  const feeStatus = pendingAmount > 0 ? 'Pending' : (allocations.length > 0 ? 'Paid' : 'No Dues')
  return {
    feeStatus,
    totalFees,
    totalDiscount,
    paidAmount,
    pendingAmount,
    allocations,
    recentPayments,
  }
}

async function loadDocumentsSection(studentHeader) {
  const [rows] = await db.execute(
    `SELECT id, doc_type, title, document_number, issue_date, expiry_date, file_name, file_type, file_size,
            (CASE WHEN file_data IS NOT NULL AND file_data <> '' THEN 1 ELSE 0 END) AS has_file,
            notes, status, created_at
     FROM documents
     WHERE category = 'student' AND (owner_id = ? OR owner_id = ?)
     ORDER BY created_at DESC`,
    [studentHeader.id, studentHeader.admissionNo],
  )
  const items = rows.map((row) => {
    const expiry = row.expiry_date ? evaluateDocumentExpiry(row.expiry_date) : { expiryStatus: 'No Expiry' }
    return {
      id: String(row.id),
      docType: String(row.doc_type || ''),
      title: String(row.title || ''),
      documentNumber: String(row.document_number || ''),
      issueDate: String(row.issue_date || ''),
      expiryDate: String(row.expiry_date || ''),
      fileName: String(row.file_name || ''),
      fileType: String(row.file_type || ''),
      fileSize: Number(row.file_size || 0),
      hasFile: Boolean(row.has_file),
      notes: String(row.notes || ''),
      status: row.expiry_date ? expiry.expiryStatus : String(row.status || 'Active'),
    }
  })
  return {
    totalDocuments: items.length,
    items,
  }
}

async function loadDailyActivitiesSection(studentHeader) {
  const [rows] = await db.query(
    "SELECT record_data FROM daily_activities_collections WHERE collection_key = 'activities' LIMIT 1",
  )
  const raw = rows[0] ? parseAdmissionData(rows[0].record_data) : []
  const list = Array.isArray(raw) ? raw : []
  const ids = new Set([studentHeader.id, studentHeader.admissionNo].filter(Boolean))
  const matched = list
    .filter((act) => {
      if (String(act.branchId || '1') !== studentHeader.branchId) return false
      if (act.studentId && ids.has(String(act.studentId))) return true
      const clsMatch = act.className && String(act.className).toLowerCase() === studentHeader.class.toLowerCase()
      const secMatch = !act.section || String(act.section).toLowerCase() === studentHeader.section.toLowerCase()
      return Boolean(clsMatch && secMatch)
    })
    .slice(0, 10)
    .map((act) => ({
      id: String(act.id || ''),
      title: String(act.title || act.activityName || ''),
      category: String(act.category || ''),
      date: String(act.date || act.activityDate || ''),
      status: String(act.status || 'Completed'),
      remarks: String(act.remarks || act.description || ''),
    }))

  return {
    totalActivities: matched.length,
    recentActivities: matched,
  }
}

export async function buildRoleScopedStudentDetails(reqUser, studentLookupKey) {
  const key = String(studentLookupKey || '').trim()
  if (!key) return { errorStatus: 400, message: 'Student identifier is required.' }

  const row = await get(
    'SELECT id, admission_no, branch_id, record_data, photo_data FROM students WHERE id = ? OR admission_no = ? LIMIT 1',
    [key, key],
  )
  if (!row) return { errorStatus: 404, message: 'Student not found.' }

  if (reqUser?.role === ROLES.STUDENT) {
    const owned = String(row.id) === String(reqUser.studentId || '') ||
      String(row.admission_no) === String(reqUser.studentId || '')
    if (!owned) {
      return { errorStatus: 403, message: 'Students can only view their own profile.' }
    }
  }

  if (isBranchScoped(reqUser) && String(row.branch_id) !== String(reqUser.branchId)) {
    return { errorStatus: 403, message: 'You do not have permission to view students from another campus.' }
  }

  if (reqUser?.role === ROLES.ARABIC_STAFF) {
    const allowedArabic = await verifyArabicStaffStudentAccess(reqUser, row)
    if (!allowedArabic) {
      return { errorStatus: 403, message: 'You do not have permission to view students outside your assigned Arabic classes.' }
    }
  }

  const visibility = computeStudentDetailsVisibility(reqUser)
  if (!visibility.hasAnySection) {
    return { errorStatus: 403, message: 'You do not have permission to view student details.' }
  }

  const parsed = parseAdmissionData(row.record_data) || {}
  const catalog = await loadAcademicCatalog()
  const branchInfo = (catalog.branches || []).find((b) => String(b.id) === String(row.branch_id)) || null
  const studentHeader = buildSanitizedStudentHeader(parsed, row, branchInfo, visibility)

  const [
    guardians,
    academics,
    arabic,
    attendance,
    homework,
    exams,
    transport,
    fees,
    documents,
    dailyActivities,
  ] = await Promise.all([
    visibility.guardians ? loadGuardiansSection(studentHeader, parsed, visibility) : null,
    visibility.academics ? loadAcademicsSection(studentHeader, parsed, catalog) : null,
    visibility.arabic ? loadArabicSection(studentHeader) : null,
    visibility.attendance ? loadAttendanceSection(studentHeader) : null,
    visibility.homework ? loadHomeworkSection(studentHeader) : null,
    visibility.exams ? loadExamsSection(studentHeader, reqUser.role) : null,
    visibility.transport ? loadTransportSection(studentHeader, visibility) : null,
    visibility.fees ? loadFeesSection(studentHeader) : null,
    visibility.documents ? loadDocumentsSection(studentHeader) : null,
    visibility.dailyActivities ? loadDailyActivitiesSection(studentHeader) : null,
  ])

  const sections = {}
  if (visibility.guardians && guardians) sections.guardians = guardians
  if (visibility.academics && academics) sections.academics = academics
  if (visibility.arabic && arabic) sections.arabic = arabic
  if (visibility.attendance && attendance) sections.attendance = attendance
  if (visibility.homework && homework) sections.homework = homework
  if (visibility.exams && exams) sections.exams = exams
  if (visibility.transport && transport) sections.transport = transport
  if (visibility.fees && fees) sections.fees = fees
  if (visibility.documents && documents) sections.documents = documents
  if (visibility.dailyActivities && dailyActivities) sections.dailyActivities = dailyActivities

  const visibleSections = [
    visibility.profile ? 'profile' : null,
    ...Object.keys(sections),
    visibility.idCard ? 'idCard' : null,
  ].filter(Boolean)

  return {
    viewerRole: reqUser.role,
    visibility,
    visibleSections,
    student: studentHeader,
    sections,
  }
}
