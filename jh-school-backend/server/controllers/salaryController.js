import crypto from 'node:crypto'
import { db, get } from '../db.js'
import { isBranchScoped, ROLES } from '../auth/roles.js'
import { buildDesignationMap, isEmployeeActive } from '../utils/employeeSync.js'
import { loadAcademicCatalog, parseAdmissionData, validBranchId } from '../utils/helpers.js'

const VALID_PAYROLL_MONTH = /^\d{4}-\d{2}$/
const VALID_PAYROLL_STATUS = new Set(['Draft', 'Approved', 'Paid'])

function round2(n) {
  return Number((Number(n) || 0).toFixed(2))
}

export function computePayrollBreakdown({
  basicSalary = 0,
  hra = 0,
  daTa = 0,
  specialAllowance = 0,
  bonus = 0,
  pfDeduction = 0,
  esiDeduction = 0,
  professionalTax = 0,
  loanAdvance = 0,
  otherDeduction = 0,
  workingDays = 26,
  absentDays = 0,
  leaveDays = 0,
  lateDays = 0,
  paidLeaveAllowance = 1,
  latePenaltyEnabled = true,
  overrideLopDays = null,
}) {
  const safeBasic = Math.max(0, round2(basicSalary))
  const safeHra = Math.max(0, round2(hra))
  const safeDaTa = Math.max(0, round2(daTa))
  const safeSpecial = Math.max(0, round2(specialAllowance))
  const safeBonus = Math.max(0, round2(bonus))
  const grossSalary = round2(safeBasic + safeHra + safeDaTa + safeSpecial)

  const safeWorkingDays = Math.max(1, round2(workingDays || 26))
  const safePaidLeave = Math.max(0, round2(paidLeaveAllowance))
  const excessLeave = Math.max(0, round2(leaveDays) - safePaidLeave)
  const lateLop = latePenaltyEnabled ? Math.floor(Math.max(0, Number(lateDays || 0)) / 3) * 0.5 : 0
  const computedLop = round2(Math.max(0, Number(absentDays || 0)) + excessLeave + lateLop)
  const lopDays = overrideLopDays !== null && overrideLopDays !== undefined
    ? Math.max(0, round2(overrideLopDays))
    : computedLop

  const perDayRate = grossSalary / safeWorkingDays
  const lopDeduction = round2(perDayRate * lopDays)

  const safePf = Math.max(0, round2(pfDeduction))
  const safeEsi = Math.max(0, round2(esiDeduction))
  const safePt = Math.max(0, round2(professionalTax))
  const safeLoan = Math.max(0, round2(loanAdvance))
  const safeOther = Math.max(0, round2(otherDeduction))

  const totalDeductions = round2(safePf + safeEsi + safePt + safeLoan + safeOther + lopDeduction)
  const netPayable = Math.max(0, round2((grossSalary + safeBonus) - totalDeductions))

  return {
    basicSalary: safeBasic,
    hra: safeHra,
    daTa: safeDaTa,
    specialAllowance: safeSpecial,
    bonus: safeBonus,
    grossSalary,
    workingDays: safeWorkingDays,
    paidLeaveAllowance: safePaidLeave,
    latePenaltyEnabled: Boolean(latePenaltyEnabled),
    lopDays,
    lopDeduction,
    pfDeduction: safePf,
    esiDeduction: safeEsi,
    professionalTax: safePt,
    loanAdvance: safeLoan,
    otherDeduction: safeOther,
    totalDeductions,
    netPayable,
  }
}

function serializeStructure(row) {
  const basic = Number(row.basic_salary ?? 0)
  const hra = Number(row.hra ?? 0)
  const daTa = Number(row.da_ta ?? 0)
  const special = Number(row.special_allowance ?? 0)
  const gross = round2(basic + hra + daTa + special)
  return {
    employeeId: String(row.employee_id),
    branchId: String(row.branch_id || '1'),
    basicSalary: basic,
    hra,
    daTa,
    specialAllowance: special,
    grossSalary: gross,
    pfDeduction: Number(row.pf_deduction ?? 0),
    esiDeduction: Number(row.esi_deduction ?? 0),
    professionalTax: Number(row.professional_tax ?? 0),
    paidLeaveAllowance: Number(row.paid_leave_allowance ?? 1),
    updatedByName: String(row.updated_by_name || ''),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : null,
  }
}

function serializePayroll(row) {
  return {
    id: String(row.id),
    branchId: String(row.branch_id || '1'),
    payrollMonth: String(row.payroll_month),
    employeeId: String(row.employee_id),
    employeeCode: String(row.employee_code || ''),
    employeeName: String(row.employee_name || ''),
    designation: String(row.designation || ''),
    workingDays: Number(row.working_days ?? 26),
    presentDays: Number(row.present_days ?? 0),
    absentDays: Number(row.absent_days ?? 0),
    leaveDays: Number(row.leave_days ?? 0),
    lateDays: Number(row.late_days ?? 0),
    paidLeaveAllowance: Number(row.paid_leave_allowance ?? 1),
    latePenaltyEnabled: Boolean(row.late_penalty_enabled),
    lopDays: Number(row.lop_days ?? 0),
    basicSalary: Number(row.basic_salary ?? 0),
    hra: Number(row.hra ?? 0),
    daTa: Number(row.da_ta ?? 0),
    specialAllowance: Number(row.special_allowance ?? 0),
    bonus: Number(row.bonus ?? 0),
    grossSalary: Number(row.gross_salary ?? 0),
    pfDeduction: Number(row.pf_deduction ?? 0),
    esiDeduction: Number(row.esi_deduction ?? 0),
    professionalTax: Number(row.professional_tax ?? 0),
    loanAdvance: Number(row.loan_advance ?? 0),
    otherDeduction: Number(row.other_deduction ?? 0),
    lopDeduction: Number(row.lop_deduction ?? 0),
    totalDeductions: Number(row.total_deductions ?? 0),
    netPayable: Number(row.net_payable ?? 0),
    status: String(row.status || 'Draft'),
    remarks: String(row.remarks || ''),
    generatedByName: String(row.generated_by_name || ''),
    approvedByName: String(row.approved_by_name || ''),
    paidAt: row.paid_at ? new Date(row.paid_at).toISOString() : null,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
  }
}

async function loadMonthlyEmployeeAttendanceMap(month) {
  const likePrefix = `${month}-%`
  const [[attRows], [qrRows]] = await Promise.all([
    db.execute(
      "SELECT att_date, record_data FROM attendance_records WHERE att_type = 'employee' AND att_date LIKE ?",
      [likePrefix],
    ),
    db.execute(
      "SELECT att_date, person_id, record_data FROM qr_attendance_records WHERE qr_type = 'employee' AND att_date LIKE ?",
      [likePrefix],
    ),
  ])

  const byPersonDate = new Map()
  const setDay = (personKey, date, status) => {
    const k = String(personKey || '').trim()
    if (!k) return
    if (!byPersonDate.has(k)) byPersonDate.set(k, new Map())
    byPersonDate.get(k).set(String(date), String(status || 'Present'))
  }

  for (const row of attRows) {
    const rec = parseAdmissionData(row.record_data)
    const key = rec?.personId || rec?.key || rec?.id
    setDay(key, row.att_date, rec?.status)
  }
  for (const row of qrRows) {
    const rec = parseAdmissionData(row.record_data)
    const key = row.person_id
    if (!byPersonDate.get(String(key))?.has(String(row.att_date))) {
      setDay(key, row.att_date, rec?.status || 'Present')
    }
  }

  return (empId, empCode) => {
    const mergedDates = new Map([
      ...(byPersonDate.get(String(empCode || '')) || new Map()),
      ...(byPersonDate.get(String(empId || '')) || new Map()),
    ])
    let presentDays = 0
    let absentDays = 0
    let leaveDays = 0
    let lateDays = 0
    for (const status of mergedDates.values()) {
      const s = String(status || '').trim().toLowerCase()
      if (s === 'present') presentDays += 1
      else if (s === 'late') {
        presentDays += 1
        lateDays += 1
      } else if (s === 'half day') {
        presentDays += 0.5
        absentDays += 0.5
      } else if (s === 'leave') {
        leaveDays += 1
      } else if (s === 'absent') {
        absentDays += 1
      }
    }
    return {
      presentDays: round2(presentDays),
      absentDays: round2(absentDays),
      leaveDays: round2(leaveDays),
      lateDays,
    }
  }
}

export async function bootstrap(req, res) {
  const user = req.user
  const monthParam = String(req.query.month || new Date().toISOString().slice(0, 7)).trim()
  const month = VALID_PAYROLL_MONTH.test(monthParam) ? monthParam : new Date().toISOString().slice(0, 7)

  const isStaffReadOnly = user.role === ROLES.TEACHER || user.role === ROLES.ARABIC_STAFF
  if (isStaffReadOnly) {
    const empId = String(user.employeeId || '').trim()
    const [payslipRows] = empId
      ? await db.execute('SELECT * FROM staff_payroll_runs WHERE employee_id = ? ORDER BY payroll_month DESC, created_at DESC', [empId])
      : [[]]
    const [structRows] = empId
      ? await db.execute('SELECT * FROM staff_salary_structures WHERE employee_id = ? LIMIT 1', [empId])
      : [[]]
    const payslips = payslipRows.map(serializePayroll)
    return res.json({
      month,
      payslips,
      structures: structRows.map(serializeStructure),
      employees: [],
      branches: [],
      summary: {
        totalPayslips: payslips.length,
        totalNetPayable: round2(payslips.reduce((s, p) => s + p.netPayable, 0)),
        paidCount: payslips.filter((p) => p.status === 'Paid').length,
      },
      permissions: { canManage: false },
    })
  }

  const requestedBranch = String(req.query.branch || 'all').trim() || 'all'
  if (requestedBranch !== 'all' && !validBranchId(requestedBranch)) {
    return res.status(400).json({ message: 'Invalid branch ID.' })
  }
  const branchScoped = isBranchScoped(user)
  if (branchScoped && requestedBranch !== 'all' && requestedBranch !== String(user.branchId)) {
    return res.status(403).json({ message: 'You do not have permission to view payroll for another campus.' })
  }
  const effectiveBranch = branchScoped ? String(user.branchId) : requestedBranch

  const empSql = effectiveBranch === 'all'
    ? 'SELECT id, employee_id, branch_id, record_data FROM employees ORDER BY created_at DESC'
    : 'SELECT id, employee_id, branch_id, record_data FROM employees WHERE branch_id = ? ORDER BY created_at DESC'
  const empParams = effectiveBranch === 'all' ? [] : [effectiveBranch]

  const structSql = effectiveBranch === 'all'
    ? 'SELECT * FROM staff_salary_structures'
    : 'SELECT * FROM staff_salary_structures WHERE branch_id = ?'

  const runSql = effectiveBranch === 'all'
    ? 'SELECT * FROM staff_payroll_runs WHERE payroll_month = ? ORDER BY employee_name ASC'
    : 'SELECT * FROM staff_payroll_runs WHERE payroll_month = ? AND branch_id = ? ORDER BY employee_name ASC'
  const runParams = effectiveBranch === 'all' ? [month] : [month, effectiveBranch]

  const [[empRows], [structRows], [runRows], desigMap, catalog, getAttForEmp] = await Promise.all([
    db.execute(empSql, empParams),
    db.execute(structSql, empParams),
    db.execute(runSql, runParams),
    buildDesignationMap(db),
    loadAcademicCatalog(),
    loadMonthlyEmployeeAttendanceMap(month),
  ])

  const structures = structRows.map(serializeStructure)
  const structMap = new Map(structures.map((s) => [s.employeeId, s]))

  const employees = empRows
    .map((row) => {
      const parsed = parseAdmissionData(row.record_data)
      if (!parsed || !isEmployeeActive(parsed)) return null
      const att = getAttForEmp(row.id, row.employee_id)
      const st = structMap.get(String(row.id))
      return {
        id: String(row.id),
        employeeId: String(row.employee_id),
        branchId: String(row.branch_id || '1'),
        name: String(parsed.name || row.employee_id),
        role: String(parsed.role || 'Staff'),
        designation: String(parsed.designationName || desigMap.get(String(parsed.designationId || '')) || parsed.role || ''),
        mobile: String(parsed.mobile || ''),
        attendance: att,
        structure: st || null,
      }
    })
    .filter(Boolean)

  const payslips = runRows.map(serializePayroll)
  return res.json({
    month,
    employees,
    structures,
    payslips,
    branches: branchScoped
      ? (catalog.branches || []).filter((b) => String(b.id) === String(user.branchId))
      : catalog.branches || [],
    summary: {
      totalEmployees: employees.length,
      configuredStructures: structures.length,
      generatedCount: payslips.length,
      draftCount: payslips.filter((p) => p.status === 'Draft').length,
      approvedCount: payslips.filter((p) => p.status === 'Approved').length,
      paidCount: payslips.filter((p) => p.status === 'Paid').length,
      totalGross: round2(payslips.reduce((s, p) => s + p.grossSalary + p.bonus, 0)),
      totalDeductions: round2(payslips.reduce((s, p) => s + p.totalDeductions, 0)),
      totalNetPayable: round2(payslips.reduce((s, p) => s + p.netPayable, 0)),
    },
    permissions: { canManage: true },
  })
}

export async function upsertSalaryStructure(req, res) {
  const user = req.user
  const employeeId = String(req.params.employeeId || '').trim()
  const empRow = await get('SELECT id, branch_id, record_data FROM employees WHERE id = ? LIMIT 1', [employeeId])
  if (!empRow) return res.status(404).json({ message: 'Employee not found.' })
  if (isBranchScoped(user) && String(empRow.branch_id) !== String(user.branchId)) {
    return res.status(403).json({ message: 'You cannot manage salary structures from another campus.' })
  }

  const body = req.body || {}
  const basicSalary = Math.max(0, round2(body.basicSalary))
  const hra = Math.max(0, round2(body.hra))
  const daTa = Math.max(0, round2(body.daTa))
  const specialAllowance = Math.max(0, round2(body.specialAllowance))
  const pfDeduction = Math.max(0, round2(body.pfDeduction))
  const esiDeduction = Math.max(0, round2(body.esiDeduction))
  const professionalTax = Math.max(0, round2(body.professionalTax))
  const paidLeaveAllowance = Math.max(0, round2(body.paidLeaveAllowance ?? 1))
  const updater = String(user.displayName || user.email || 'Admin').slice(0, 160)

  await db.execute(
    `INSERT INTO staff_salary_structures (
       employee_id, branch_id, basic_salary, hra, da_ta, special_allowance,
       pf_deduction, esi_deduction, professional_tax, paid_leave_allowance, updated_by_name
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       branch_id = VALUES(branch_id),
       basic_salary = VALUES(basic_salary),
       hra = VALUES(hra),
       da_ta = VALUES(da_ta),
       special_allowance = VALUES(special_allowance),
       pf_deduction = VALUES(pf_deduction),
       esi_deduction = VALUES(esi_deduction),
       professional_tax = VALUES(professional_tax),
       paid_leave_allowance = VALUES(paid_leave_allowance),
       updated_by_name = VALUES(updated_by_name)`,
    [
      employeeId,
      String(empRow.branch_id || '1'),
      basicSalary,
      hra,
      daTa,
      specialAllowance,
      pfDeduction,
      esiDeduction,
      professionalTax,
      paidLeaveAllowance,
      updater,
    ],
  )

  const saved = await get('SELECT * FROM staff_salary_structures WHERE employee_id = ? LIMIT 1', [employeeId])
  return res.json({ structure: serializeStructure(saved) })
}

export async function generateMonthlyPayroll(req, res) {
  const user = req.user
  const body = req.body || {}
  const month = String(body.month || new Date().toISOString().slice(0, 7)).trim()
  if (!VALID_PAYROLL_MONTH.test(month)) {
    return res.status(400).json({ message: 'Month must be in YYYY-MM format.' })
  }

  let branchId = String(body.branchId || 'all').trim() || 'all'
  if (isBranchScoped(user)) {
    if (branchId !== 'all' && branchId !== String(user.branchId)) {
      return res.status(403).json({ message: 'You cannot generate payroll for another campus.' })
    }
    branchId = String(user.branchId)
  }

  const workingDays = Math.max(1, Math.min(31, Number(body.workingDays || 26)))
  const latePenaltyEnabled = body.latePenaltyEnabled !== false
  const filterIds = Array.isArray(body.employeeIds) && body.employeeIds.length
    ? new Set(body.employeeIds.map((id) => String(id)))
    : null

  const empSql = branchId === 'all'
    ? 'SELECT id, employee_id, branch_id, record_data FROM employees'
    : 'SELECT id, employee_id, branch_id, record_data FROM employees WHERE branch_id = ?'
  const empParams = branchId === 'all' ? [] : [branchId]

  const [[empRows], [structRows], [existingRunRows], desigMap, getAttForEmp] = await Promise.all([
    db.execute(empSql, empParams),
    db.query('SELECT * FROM staff_salary_structures'),
    db.execute('SELECT * FROM staff_payroll_runs WHERE payroll_month = ?', [month]),
    buildDesignationMap(db),
    loadMonthlyEmployeeAttendanceMap(month),
  ])

  const structMap = new Map(structRows.map((s) => [String(s.employee_id), serializeStructure(s)]))
  const existingRunMap = new Map(existingRunRows.map((r) => [String(r.employee_id), r]))
  const generator = String(user.displayName || user.email || 'Admin').slice(0, 160)

  const generated = []
  let skippedLocked = 0

  for (const row of empRows) {
    const empId = String(row.id)
    if (filterIds && !filterIds.has(empId)) continue
    const parsed = parseAdmissionData(row.record_data)
    if (!parsed || !isEmployeeActive(parsed)) continue

    const struct = structMap.get(empId)
    if (!struct || struct.grossSalary <= 0) continue

    const existingRun = existingRunMap.get(empId)
    if (existingRun && (existingRun.status === 'Approved' || existingRun.status === 'Paid')) {
      skippedLocked += 1
      continue
    }

    const att = getAttForEmp(empId, row.employee_id)
    const paidLeaveAllowance = body.paidLeaveAllowance !== undefined
      ? Math.max(0, Number(body.paidLeaveAllowance))
      : struct.paidLeaveAllowance

    const calc = computePayrollBreakdown({
      basicSalary: struct.basicSalary,
      hra: struct.hra,
      daTa: struct.daTa,
      specialAllowance: struct.specialAllowance,
      bonus: existingRun ? Number(existingRun.bonus || 0) : 0,
      pfDeduction: struct.pfDeduction,
      esiDeduction: struct.esiDeduction,
      professionalTax: struct.professionalTax,
      loanAdvance: existingRun ? Number(existingRun.loan_advance || 0) : 0,
      otherDeduction: existingRun ? Number(existingRun.other_deduction || 0) : 0,
      workingDays,
      absentDays: att.absentDays,
      leaveDays: att.leaveDays,
      lateDays: att.lateDays,
      paidLeaveAllowance,
      latePenaltyEnabled,
    })

    const desigName = String(parsed.designationName || desigMap.get(String(parsed.designationId || '')) || parsed.role || '')
    const runId = existingRun ? String(existingRun.id) : `PAY-${month}-${crypto.randomBytes(4).toString('hex')}`

    await db.execute(
      `INSERT INTO staff_payroll_runs (
         id, branch_id, payroll_month, employee_id, employee_code, employee_name, designation,
         working_days, present_days, absent_days, leave_days, late_days,
         paid_leave_allowance, late_penalty_enabled, lop_days,
         basic_salary, hra, da_ta, special_allowance, bonus, gross_salary,
         pf_deduction, esi_deduction, professional_tax, loan_advance, other_deduction,
         lop_deduction, total_deductions, net_payable, status, generated_by_name
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Draft', ?)
       ON DUPLICATE KEY UPDATE
         branch_id = VALUES(branch_id),
         employee_name = VALUES(employee_name),
         designation = VALUES(designation),
         working_days = VALUES(working_days),
         present_days = VALUES(present_days),
         absent_days = VALUES(absent_days),
         leave_days = VALUES(leave_days),
         late_days = VALUES(late_days),
         paid_leave_allowance = VALUES(paid_leave_allowance),
         late_penalty_enabled = VALUES(late_penalty_enabled),
         lop_days = VALUES(lop_days),
         basic_salary = VALUES(basic_salary),
         hra = VALUES(hra),
         da_ta = VALUES(da_ta),
         special_allowance = VALUES(special_allowance),
         gross_salary = VALUES(gross_salary),
         pf_deduction = VALUES(pf_deduction),
         esi_deduction = VALUES(esi_deduction),
         professional_tax = VALUES(professional_tax),
         lop_deduction = VALUES(lop_deduction),
         total_deductions = VALUES(total_deductions),
         net_payable = VALUES(net_payable),
         generated_by_name = VALUES(generated_by_name)`,
      [
        runId,
        String(row.branch_id || '1'),
        month,
        empId,
        String(row.employee_id || ''),
        String(parsed.name || row.employee_id).slice(0, 200),
        desigName.slice(0, 120),
        calc.workingDays,
        att.presentDays,
        att.absentDays,
        att.leaveDays,
        att.lateDays,
        calc.paidLeaveAllowance,
        calc.latePenaltyEnabled ? 1 : 0,
        calc.lopDays,
        calc.basicSalary,
        calc.hra,
        calc.daTa,
        calc.specialAllowance,
        calc.bonus,
        calc.grossSalary,
        calc.pfDeduction,
        calc.esiDeduction,
        calc.professionalTax,
        calc.loanAdvance,
        calc.otherDeduction,
        calc.lopDeduction,
        calc.totalDeductions,
        calc.netPayable,
        generator,
      ],
    )

    const savedRun = await get('SELECT * FROM staff_payroll_runs WHERE id = ? LIMIT 1', [runId])
    generated.push(serializePayroll(savedRun))
  }

  return res.json({
    month,
    generatedCount: generated.length,
    skippedLocked,
    payslips: generated,
  })
}

export async function updatePayslip(req, res) {
  const user = req.user
  const id = String(req.params.id || '').trim()
  const existing = await get('SELECT * FROM staff_payroll_runs WHERE id = ? LIMIT 1', [id])
  if (!existing) return res.status(404).json({ message: 'Payroll record not found.' })

  if (isBranchScoped(user) && String(existing.branch_id) !== String(user.branchId)) {
    return res.status(403).json({ message: 'You cannot modify payroll from another campus.' })
  }

  const body = req.body || {}
  const nextStatus = body.status ? String(body.status).trim() : String(existing.status)
  if (!VALID_PAYROLL_STATUS.has(nextStatus)) {
    return res.status(400).json({ message: 'Invalid payroll status.' })
  }

  const isEditingNumbers =
    body.bonus !== undefined ||
    body.loanAdvance !== undefined ||
    body.otherDeduction !== undefined ||
    body.lopDays !== undefined

  if (isEditingNumbers && existing.status === 'Paid') {
    return res.status(409).json({ message: 'Paid salary slips cannot be modified.' })
  }

  const calc = computePayrollBreakdown({
    basicSalary: existing.basic_salary,
    hra: existing.hra,
    daTa: existing.da_ta,
    specialAllowance: existing.special_allowance,
    bonus: body.bonus !== undefined ? body.bonus : existing.bonus,
    pfDeduction: existing.pf_deduction,
    esiDeduction: existing.esi_deduction,
    professionalTax: existing.professional_tax,
    loanAdvance: body.loanAdvance !== undefined ? body.loanAdvance : existing.loan_advance,
    otherDeduction: body.otherDeduction !== undefined ? body.other_deduction : existing.other_deduction,
    workingDays: existing.working_days,
    absentDays: existing.absent_days,
    leaveDays: existing.leave_days,
    lateDays: existing.late_days,
    paidLeaveAllowance: existing.paid_leave_allowance,
    latePenaltyEnabled: Boolean(existing.late_penalty_enabled),
    overrideLopDays: body.lopDays !== undefined ? body.lopDays : existing.lop_days,
  })

  const actor = String(user.displayName || user.email || 'Admin').slice(0, 160)
  const approvedBy = nextStatus !== 'Draft' ? (existing.approved_by_name || actor) : existing.approved_by_name
  const remarks = body.remarks !== undefined ? String(body.remarks || '').trim() : String(existing.remarks || '')

  await db.execute(
    `UPDATE staff_payroll_runs
     SET bonus = ?, loan_advance = ?, other_deduction = ?, lop_days = ?,
         lop_deduction = ?, total_deductions = ?, net_payable = ?,
         status = ?, remarks = ?, approved_by_name = ?,
         paid_at = CASE WHEN ? = 'Paid' AND paid_at IS NULL THEN NOW() ELSE paid_at END
     WHERE id = ?`,
    [
      calc.bonus,
      calc.loanAdvance,
      calc.otherDeduction,
      calc.lopDays,
      calc.lopDeduction,
      calc.totalDeductions,
      calc.netPayable,
      nextStatus,
      remarks,
      approvedBy,
      nextStatus,
      id,
    ],
  )

  const updated = await get('SELECT * FROM staff_payroll_runs WHERE id = ? LIMIT 1', [id])
  return res.json({ payslip: serializePayroll(updated) })
}

export async function removePayslip(req, res) {
  const user = req.user
  const id = String(req.params.id || '').trim()
  const existing = await get('SELECT branch_id, status FROM staff_payroll_runs WHERE id = ? LIMIT 1', [id])
  if (!existing) return res.status(404).json({ message: 'Payroll record not found.' })

  if (isBranchScoped(user) && String(existing.branch_id) !== String(user.branchId)) {
    return res.status(403).json({ message: 'You cannot delete payroll from another campus.' })
  }
  if (existing.status !== 'Draft') {
    return res.status(409).json({ message: 'Only Draft payroll entries can be deleted.' })
  }

  await db.execute('DELETE FROM staff_payroll_runs WHERE id = ?', [id])
  return res.status(204).end()
}
