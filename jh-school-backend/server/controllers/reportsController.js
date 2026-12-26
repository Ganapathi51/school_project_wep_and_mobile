import { db } from '../db.js'
import { isBranchScoped } from '../auth/roles.js'
import { adminBranches } from '../../seed-data/adminData.js'
import { initialEmployees } from '../../seed-data/employeeData.js'
import { initialAccounts, initialTransactions } from '../../seed-data/officeAccountingData.js'
import {
  initialAllocations,
  initialInvoices,
  initialOfflinePayments,
} from '../../seed-data/studentAccountingData.js'
import { studentDirectory } from '../../seed-data/studentDirectoryData.js'
import {
  initialDrivers,
  initialRoutes,
  initialStoppages,
  initialStudentAllocations,
  initialVehicles,
} from '../../seed-data/transportData.js'
import { parseAdmissionData } from '../utils/helpers.js'
import { buildDailyFeeCollectionReport } from '../utils/dailyFeeCollection.js'
import { buildDocumentExpirySnapshot, dispatchDueSchoolDocumentReminders } from '../utils/documentReminders.js'

export async function getSummary(req, res) {
  const branch = String(req.query.branch || 'all')
  const period = String(req.query.period || 'session')
  const currentMonth = new Date().toISOString().slice(0, 7)

  const [branchRows] = await db.query("SELECT branch_data FROM admin_branches WHERE id <> 'all'")
  const branches = branchRows.length > 0
    ? branchRows.map((row) => {
      const b = parseAdmissionData(row.branch_data)
      return { id: String(b.id), name: b.name, shortName: b.shortName || b.name, code: b.code }
    })
    : adminBranches.filter((b) => b.id !== 'all')

  const [studentRows] = await db.query('SELECT record_data FROM students')
  const allStudents = studentRows.map((r) => parseAdmissionData(r.record_data))
  const students = branch === 'all'
    ? allStudents
    : allStudents.filter((s) => String(s.branchId || '1') === branch)

  const [admissionRows] = await db.query('SELECT record_data FROM admission_records')
  const admissions = admissionRows
    .map((r) => parseAdmissionData(r.record_data))
    .filter((a) => branch === 'all' || String(a.branchId || '1') === branch)

  const [empRows] = await db.query('SELECT record_data FROM employees')
  const allEmployees = empRows.map((r) => parseAdmissionData(r.record_data))
  const employees = branch === 'all'
    ? allEmployees
    : allEmployees.filter((e) => String(e.branchId || '1') === branch)

  const [saRows] = await db.query('SELECT collection_key, record_data FROM student_accounting_collections')
  const saMap = Object.fromEntries(saRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const allocations = (Array.isArray(saMap.allocations) ? saMap.allocations : [])
    .filter((a) => branch === 'all' || String(a.branchId || '1') === branch)
  const offlinePayments = (Array.isArray(saMap.offlinePayments) ? saMap.offlinePayments : [])
    .filter((p) => branch === 'all' || String(p.branchId || '1') === branch)
  const invoices = (Array.isArray(saMap.invoices) ? saMap.invoices : [])
    .filter((i) => branch === 'all' || String(i.branchId || '1') === branch)

  const [oaRows] = await db.query('SELECT collection_key, record_data FROM office_accounting_collections')
  const oaMap = Object.fromEntries(oaRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const accounts = Array.isArray(oaMap.accounts) ? oaMap.accounts : []
  const transactions = (Array.isArray(oaMap.transactions) ? oaMap.transactions : [])
    .filter((t) => branch === 'all' || String(t.branchId || '1') === branch)

  const studentByKey = new Map()
  for (const s of allStudents) {
    if (s.id) studentByKey.set(String(s.id), s)
    if (s.admissionNo) studentByKey.set(String(s.admissionNo), s)
  }
  const feesByClass = new Map()
  for (const alloc of allocations) {
    const st = studentByKey.get(String(alloc.studentId))
    const cls = alloc.class || st?.class || st?.className || 'Unassigned'
    const entry = feesByClass.get(cls) || { className: cls, studentIds: new Set(), target: 0, collected: 0, due: 0 }
    entry.studentIds.add(String(alloc.studentId))
    const net = Math.max(0, Number(alloc.totalFees || 0) - Number(alloc.discount || 0))
    const paid = Number(alloc.paidAmount || 0)
    const due = Math.max(0, net - paid)
    entry.target += net
    entry.collected += paid
    entry.due += due
    feesByClass.set(cls, entry)
  }
  const feesRows = [...feesByClass.values()].map((row) => ({
    className: row.className,
    students: row.studentIds.size,
    target: row.target,
    collected: row.collected,
    due: row.due,
    rate: row.target > 0 ? Number(((row.collected / row.target) * 100).toFixed(1)) : 0,
  }))
  const feeTotalTarget = feesRows.reduce((s, r) => s + r.target, 0)
  const feeTotalCollected = feesRows.reduce((s, r) => s + r.collected, 0)
  const feeTotalDue = feesRows.reduce((s, r) => s + r.due, 0)
  const dailyFeeSnapshot = buildDailyFeeCollectionReport({
    offlinePayments: Array.isArray(saMap.offlinePayments) ? saMap.offlinePayments : [],
    invoices: Array.isArray(saMap.invoices) ? saMap.invoices : [],
    paymentTypes: saMap.paymentTypes,
    feesGroups: saMap.feesGroups,
    feesTypes: saMap.feesTypes,
    students: allStudents,
    branches,
    filters: { branch },
  })
  const oaDeposits = transactions.filter((t) => t.type === 'Deposit').reduce((s, t) => s + Number(t.amount || 0), 0)
  const oaExpenses = transactions.filter((t) => t.type === 'Expense').reduce((s, t) => s + Number(t.amount || 0), 0)

  const stuByClass = new Map()
  let maleCount = 0
  let femaleCount = 0
  let activeStuCount = 0
  let inactiveStuCount = 0
  for (const s of students) {
    const cls = s.class || s.className || 'Unassigned'
    const row = stuByClass.get(cls) || { className: cls, total: 0, male: 0, female: 0, active: 0, inactive: 0 }
    row.total += 1
    if (String(s.gender || '').toLowerCase() === 'female') {
      row.female += 1
      femaleCount += 1
    } else {
      row.male += 1
      maleCount += 1
    }
    if (String(s.status || 'Active') === 'Active') {
      row.active += 1
      activeStuCount += 1
    } else {
      row.inactive += 1
      inactiveStuCount += 1
    }
    stuByClass.set(cls, row)
  }
  const branchBreakdown = branches.map((b) => ({
    branchId: b.id,
    name: b.shortName || b.name,
    students: allStudents.filter((s) => String(s.branchId || '1') === String(b.id)).length,
  }))

  const [attRows] = await db.query('SELECT att_type, att_date, branch_id, record_data FROM attendance_records')
  const [qrRows] = await db.query('SELECT qr_type, att_date, branch_id, record_data FROM qr_attendance_records')
  const attGroups = new Map()
  const addAttEntry = (moduleLabel, date, bId, statusRaw) => {
    if (branch !== 'all' && bId !== 'all' && String(bId || '1') !== branch) return
    if (period === 'month' && date && !String(date).startsWith(currentMonth)) return
    const key = `${date || 'Unknown'}|${moduleLabel}`
    const g = attGroups.get(key) || { date: date || '-', module: moduleLabel, total: 0, present: 0, late: 0, absent: 0 }
    g.total += 1
    const st = String(statusRaw || 'Present')
    if (st === 'Present' || st === 'Boarded' || st === 'Dropped') g.present += 1
    else if (st === 'Late' || st === 'Half Day') g.late += 1
    else g.absent += 1
    attGroups.set(key, g)
  }
  for (const r of attRows) {
    const rec = parseAdmissionData(r.record_data)
    addAttEntry(`Register: ${r.att_type}`, r.att_date, r.branch_id, rec?.status)
  }
  for (const r of qrRows) {
    const rec = parseAdmissionData(r.record_data)
    addAttEntry(`QR Scan: ${r.qr_type}`, r.att_date, r.branch_id, rec?.status)
  }
  const attendanceRows = [...attGroups.values()]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .map((g) => ({
      ...g,
      rate: g.total > 0 ? Number((((g.present + g.late * 0.5) / g.total) * 100).toFixed(1)) : 0,
    }))
  const attTotal = attendanceRows.reduce((s, r) => s + r.total, 0)
  const attPresent = attendanceRows.reduce((s, r) => s + r.present, 0)
  const attLate = attendanceRows.reduce((s, r) => s + r.late, 0)
  const attAbsent = attendanceRows.reduce((s, r) => s + r.absent, 0)
  const attAverage = attTotal > 0 ? Number((((attPresent + attLate * 0.5) / attTotal) * 100).toFixed(1)) : 0

  const [trRows] = await db.query("SELECT collection_key, record_data FROM transport_collections WHERE collection_key IN ('routes', 'vehicles', 'drivers', 'stoppages', 'studentAllocations')")
  const trMap = Object.fromEntries(trRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const routes = (Array.isArray(trMap.routes) ? trMap.routes : [])
    .filter((r) => branch === 'all' || String(r.branchId || '1') === branch)
  const vehicles = Array.isArray(trMap.vehicles) ? trMap.vehicles : []
  const drivers = Array.isArray(trMap.drivers) ? trMap.drivers : []
  const stoppages = Array.isArray(trMap.stoppages) ? trMap.stoppages : []
  const trAllocs = Array.isArray(trMap.studentAllocations) ? trMap.studentAllocations : []

  const vehicleById = new Map(vehicles.map((v) => [String(v.id), v]))
  const driverById = new Map(drivers.map((d) => [String(d.id), d]))
  const transportRows = routes.map((route) => {
    const assigned = trAllocs.filter((a) => String(a.routeId) === String(route.id)).length
    const stopCount = stoppages.filter((st) => String(st.routeId) === String(route.id)).length
    const veh = vehicleById.get(String(route.vehicleId))
    const drv = driverById.get(String(route.driverId || veh?.driverId))
    const capacity = Number(veh?.capacity || route.capacity || 40)
    const monthlyFee = Number(route.fare || route.monthlyFee || 1200)
    return {
      routeName: route.routeName || route.name || route.id,
      vehicleNo: veh?.vehicleNo || veh?.registrationNo || '-',
      driverName: drv?.name || '-',
      stoppages: stopCount,
      assigned,
      capacity,
      utilization: capacity > 0 ? Number(((assigned / capacity) * 100).toFixed(1)) : 0,
      estCollection: assigned * monthlyFee,
    }
  })

  const docLimit = Math.min(50, Math.max(5, Number(req.query.docLimit || 15)))
  await dispatchDueSchoolDocumentReminders({ executor: db, branchId: branch }).catch(() => {})
  const documents = await buildDocumentExpirySnapshot({ executor: db, branchId: branch, limit: docLimit })

  return res.json({
    generatedAt: new Date().toISOString(),
    branch,
    period,
    branches,
    documents,
    fees: {
      rows: feesRows,
      totals: {
        students: allocations.length,
        target: feeTotalTarget,
        collected: feeTotalCollected,
        due: feeTotalDue,
        todayCollected: dailyFeeSnapshot.summary.todayCollected,
        todayCount: dailyFeeSnapshot.summary.todayCount,
        rate: feeTotalTarget > 0 ? Number(((feeTotalCollected / feeTotalTarget) * 100).toFixed(1)) : 0,
        offlinePayments: offlinePayments.length,
        invoices: invoices.length,
        officeAccounts: accounts.length,
        officeDeposits: oaDeposits,
        officeExpenses: oaExpenses,
        officeNet: oaDeposits - oaExpenses,
      },
    },
    students: {
      rows: [...stuByClass.values()],
      branchBreakdown,
      totals: {
        total: students.length,
        male: maleCount,
        female: femaleCount,
        active: activeStuCount,
        inactive: inactiveStuCount,
        pendingAdmissions: admissions.filter((a) => String(a.status || 'Pending') === 'Pending').length,
      },
    },
    attendance: {
      rows: attendanceRows,
      totals: {
        totalRecords: attTotal,
        present: attPresent,
        late: attLate,
        absent: attAbsent,
        averageRate: attAverage,
        totalEmployees: employees.length,
        activeEmployees: employees.filter((e) => e.status === 'Active').length,
      },
    },
    transport: {
      rows: transportRows,
      totals: {
        routes: transportRows.length,
        vehicles: vehicles.length,
        drivers: drivers.length,
        assigned: transportRows.reduce((s, r) => s + r.assigned, 0),
        capacity: transportRows.reduce((s, r) => s + r.capacity, 0),
        estCollection: transportRows.reduce((s, r) => s + r.estCollection, 0),
      },
    },
  })
}

export async function getDailyFeeCollection(req, res) {
  const requestedBranch = String(req.query.branch || 'all')
  const branch = isBranchScoped(req.user) ? String(req.user.branchId) : requestedBranch

  const [[branchRows], [studentRows], [saRows]] = await Promise.all([
    db.query("SELECT branch_data FROM admin_branches WHERE id <> 'all'"),
    db.query('SELECT record_data FROM students'),
    db.query('SELECT collection_key, record_data FROM student_accounting_collections'),
  ])

  const branches = branchRows.length > 0
    ? branchRows.map((row) => {
        const b = parseAdmissionData(row.branch_data)
        return { id: String(b.id), name: b.name, shortName: b.shortName || b.name, code: b.code }
      })
    : adminBranches.filter((b) => b.id !== 'all')

  const allStudents = studentRows.map((r) => parseAdmissionData(r.record_data))
  const saMap = Object.fromEntries(saRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))

  const result = buildDailyFeeCollectionReport({
    offlinePayments: Array.isArray(saMap.offlinePayments) ? saMap.offlinePayments : [],
    invoices: Array.isArray(saMap.invoices) ? saMap.invoices : [],
    paymentTypes: saMap.paymentTypes,
    feesGroups: saMap.feesGroups,
    feesTypes: saMap.feesTypes,
    students: allStudents,
    branches,
    filters: {
      branch,
      date: req.query.date ? String(req.query.date) : '',
      from: req.query.from ? String(req.query.from) : '',
      to: req.query.to ? String(req.query.to) : '',
      className: req.query.className ? String(req.query.className) : 'all',
      paymentMode: req.query.paymentMode ? String(req.query.paymentMode) : 'all',
      feesGroupId: req.query.feesGroupId ? String(req.query.feesGroupId) : 'all',
      feesTypeId: req.query.feesTypeId ? String(req.query.feesTypeId) : 'all',
      status: req.query.status ? String(req.query.status) : 'all',
      search: req.query.search ? String(req.query.search) : '',
    },
  })

  return res.json(result)
}
