import { adminBranches, academicSessions } from './adminData.js'
import { directoryClasses, directorySections, studentDirectory } from './studentDirectoryData.js'
import { initialEmployees, initialDepartments, initialDesignations } from './employeeData.js'
import { initialRoutes, initialVehicles, initialStoppages } from './transportData.js'

export const qrBranches = adminBranches.filter((b) => b.id !== 'all')
export const qrAcademicYears = academicSessions.map((s) => s.replace(' (Active)', ''))
export const qrClasses = directoryClasses
export const qrSections = directorySections
export const qrRoutes = initialRoutes
export const qrVehicles = initialVehicles
export const qrStoppages = initialStoppages

export const qrSchoolStatuses = ['Present', 'Absent', 'Not Marked']
export const qrVanStatuses = ['Boarded', 'Not Boarded', 'Dropped']
export const qrVanAttendanceTypes = ['Pickup', 'Drop']
export const qrEmpStatuses = ['Present', 'Absent', 'Late']

const pick = (arr, i) => arr[i % arr.length]
const avatar = (name) => `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=1765B5&color=fff&size=64`

export function getQrSchoolRows({ branch = 'all', className = 'All', section = 'All' } = {}) {
  return studentDirectory
    .filter((s) => s.status !== 'Deactivated')
    .filter((s) => branch === 'all' || String(s.branchId) === String(branch))
    .filter((s) => className === 'All' || s.class === className)
    .filter((s) => section === 'All' || s.section === section)
    .map((s, i) => ({
      key: s.id,
      photo: s.photo || avatar(s.name),
      admissionNo: s.admissionNo || s.id,
      name: s.name,
      className: s.class,
      section: s.section,
      guardian: s.fatherName || s.motherName || s.guardianName || '-',
      mobile: s.mobile || s.phone || s.contact || '-',
      checkIn: i % 4 === 2 ? '' : pick(['07:45', '07:52', '08:01', '08:10', '08:18'], i),
      status: pick(['Present', 'Present', 'Absent', 'Not Marked'], i),
    }))
}

export function getQrVanRows({ branch = 'all', routeId = 'All', vehicleId = 'All', stoppageId = 'All', type = 'Pickup' } = {}) {
  const routes = qrRoutes
  const vehicles = qrVehicles
  const stops = qrStoppages
  return studentDirectory
    .filter((s) => s.status !== 'Deactivated')
    .filter((s) => branch === 'all' || String(s.branchId) === String(branch))
    .map((s, i) => {
      const r = routes[i % routes.length]
      const v = vehicles.find((x) => x.routeId === r?.id) || vehicles[i % vehicles.length]
      const st = stops.filter((x) => x.routeId === r?.id)[0] || stops[i % stops.length]
      const boarded = pick(['Boarded', 'Boarded', 'Not Boarded', 'Dropped'], i)
      return {
        key: s.id,
        photo: s.photo || avatar(s.name),
        name: s.name,
        admissionNo: s.admissionNo || s.id,
        className: s.class,
        routeId: r?.id, routeName: r?.routeName || '-',
        vehicleId: v?.id, vehicleNumber: v?.vehicleNumber || '-',
        stoppageId: st?.id, stoppageName: st?.stoppageName || '-',
        pickupTime: type === 'Drop' ? (st?.pickupTime || '07:30') : pick(['07:25', '07:32', '07:40', ''], i),
        dropTime: type === 'Drop' ? pick(['15:40', '15:55', '16:05', ''], i) : (st?.dropTime || '16:30'),
        status: boarded,
      }
    })
    .filter((r) => routeId === 'All' || r.routeId === routeId)
    .filter((r) => vehicleId === 'All' || r.vehicleId === vehicleId)
    .filter((r) => stoppageId === 'All' || r.stoppageId === stoppageId)
}

function deptName(id) { return initialDepartments.find((d) => d.id === id)?.name || '-' }
function desigName(id) { return initialDesignations.find((d) => d.id === id)?.name || '-' }

export function getQrStudentReportRows({ branch = 'all', className = 'All', section = 'All', from, to } = {}) {
  const base = studentDirectory
    .filter((s) => s.status !== 'Deactivated')
    .filter((s) => branch === 'all' || String(s.branchId) === String(branch))
    .filter((s) => className === 'All' || s.class === className)
    .filter((s) => section === 'All' || s.section === section)
  const dates = buildDateRange(from, to)
  const rows = []
  base.forEach((s, si) => {
    dates.forEach((d, di) => {
      const status = pick(['Present', 'Present', 'Present', 'Absent'], si + di)
      rows.push({
        key: `${s.id}-${d}`,
        admissionNo: s.admissionNo || s.id,
        name: s.name,
        className: s.class,
        section: s.section,
        date: d,
        checkIn: status === 'Absent' ? '' : pick(['07:45', '07:52', '08:01', '08:12'], si + di),
        status,
      })
    })
  })
  return rows
}

export function getQrEmployeeReportRows({ branch = 'all', department = 'All', designation = 'All', role = 'All', from, to } = {}) {
  const base = initialEmployees
    .filter((e) => e.status !== 'Inactive')
    .filter((e) => branch === 'all' || String(e.branchId) === String(branch))
    .filter((e) => department === 'All' || e.departmentId === department)
    .filter((e) => designation === 'All' || e.designationId === designation)
    .filter((e) => role === 'All' || e.role === role)
  const dates = buildDateRange(from, to)
  const rows = []
  base.forEach((e, ei) => {
    dates.forEach((d, di) => {
      const status = pick(['Present', 'Present', 'Late', 'Absent'], ei + di)
      rows.push({
        key: `${e.id}-${d}`,
        employeeId: e.employeeCode || e.id,
        name: e.name,
        department: e.departmentName || deptName(e.departmentId),
        designation: e.designationName || desigName(e.designationId),
        date: d,
        checkIn: status === 'Absent' ? '' : pick(['08:20', '08:28', '08:35', '08:50'], ei + di),
        checkOut: status === 'Absent' ? '' : pick(['15:30', '15:40', '16:00'], ei + di),
        status,
      })
    })
  })
  return rows
}

export function getQrVanReportRows({ branch = 'all', routeId = 'All', vehicleId = 'All', stoppageId = 'All', type = 'Pickup', from, to } = {}) {
  const base = getQrVanRows({ branch, routeId, vehicleId, stoppageId, type })
  const dates = buildDateRange(from, to)
  const rows = []
  base.forEach((s, si) => {
    dates.forEach((d, di) => {
      const status = pick(['Boarded', 'Boarded', 'Not Boarded', 'Dropped'], si + di)
      rows.push({
        key: `${s.key}-${d}`,
        admissionNo: s.admissionNo,
        name: s.name,
        className: s.className,
        section: directorySections[(si + di) % directorySections.length],
        routeName: s.routeName,
        vehicleNumber: s.vehicleNumber,
        stoppageName: s.stoppageName,
        date: d,
        pickupTime: status === 'Not Boarded' ? '' : (s.pickupTime || '07:30'),
        dropTime: status === 'Not Boarded' ? '' : (s.dropTime || '16:30'),
        status,
      })
    })
  })
  return rows
}

export function buildDateRange(from, to) {
  const start = from ? new Date(from) : new Date()
  const end = to ? new Date(to) : new Date(from || Date.now())
  if (isNaN(start) || isNaN(end)) return [new Date().toISOString().slice(0,10)]
  const out = []
  const cur = new Date(start)
  const last = new Date(end)
  let guard = 0
  while (cur <= last && guard < 14) { // cap for UI demo
    out.push(cur.toISOString().slice(0,10))
    cur.setDate(cur.getDate() + 1)
    guard++
  }
  return out.length ? out : [new Date().toISOString().slice(0,10)]
}

export const defaultQrSettings = {
  qr: { enabled: true, type: 'Student', format: 'QR Code', size: 'Medium', expiryEnabled: false, expiryDays: 30 },
  attendance: {
    defaultStatus: 'Present',
    allowMultipleScans: false,
    duplicateHandling: 'Ignore',
    startTime: '07:30',
    endTime: '09:00',
    lateAfter: '08:10',
    entryWindowEnabled: true,
    entryWindowMinutes: 10,
    employeeStartTime: '08:30',
  },
  school: { enabled: true, startTime: '07:30', endTime: '09:00' },
  transport: { enabled: true, pickup: true, drop: true },
  employee: { enabled: true, checkIn: '08:30', checkOut: '16:00' },
}
