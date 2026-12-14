import { adminBranches, academicSessions } from './adminData'
import { directoryClasses, directorySections, studentDirectory } from './studentDirectoryData'
import { initialEmployees, initialDepartments, initialDesignations } from './employeeData'
import { initialExamTerms, initialExamSetups, initialExamHalls, examSubjectsMaster } from './examData'
import { initialRoutes, initialVehicles, initialStoppages } from './transportData'

export const attBranches = adminBranches.filter((b) => b.id !== 'all')
export const attAcademicYears = academicSessions.map((s) => s.replace(' (Active)', ''))
export const attClasses = directoryClasses
export const attSections = directorySections

export const studentStatusOptions = ['Present', 'Absent', 'Late', 'Half Day', 'Leave']
export const employeeStatusOptions = ['Present', 'Absent', 'Late', 'Half Day', 'Leave']
export const examStatusOptions = ['Present', 'Absent', 'Malpractice / UFM', 'Medical Leave', 'Exempted']
export const transportStatusOptions = ['Boarded', 'Not Boarded', 'Absent', 'Parent Drop', 'Parent Pickup']

const pick = (arr, i) => arr[i % arr.length]

export function getStudentAttendanceRows({ branchId, className, section }) {
  return studentDirectory
    .filter((s) => s.status !== 'Deactivated')
    .filter((s) => !branchId || branchId === 'all' || String(s.branchId) === String(branchId))
    .filter((s) => !className || className === 'All' || s.class === className)
    .filter((s) => !section || section === 'All' || s.section === section)
    .map((s, i) => ({
      key: s.id,
      admissionNo: s.admissionNo || s.id,
      name: s.name,
      className: s.class,
      section: s.section,
      rollNo: s.rollNo || String(100 + i + 1),
      status: pick(['Present', 'Present', 'Present', 'Late', 'Absent', 'Leave', 'Half Day'], i),
      remarks: '',
    }))
}

function deptName(id) { return initialDepartments.find((d) => d.id === id)?.name || '-' }
function desigName(id) { return initialDesignations.find((d) => d.id === id)?.name || '-' }

export function getEmployeeAttendanceRows({ branchId, departmentId, designationId, role }) {
  return initialEmployees
    .filter((e) => e.status !== 'Inactive')
    .filter((e) => !branchId || branchId === 'all' || String(e.branchId) === String(branchId))
    .filter((e) => !departmentId || departmentId === 'All' || e.departmentId === departmentId)
    .filter((e) => !designationId || designationId === 'All' || e.designationId === designationId)
    .filter((e) => !role || role === 'All' || e.role === role)
    .map((e, i) => ({
      key: e.id,
      employeeId: e.employeeCode || e.id,
      name: e.name,
      department: e.departmentName || deptName(e.departmentId),
      designation: e.designationName || desigName(e.designationId),
      role: e.role || '-',
      mobile: e.mobile || e.phone || '-',
      status: pick(['Present', 'Present', 'Present', 'Late', 'Absent', 'Leave', 'Half Day'], i),
      checkIn: i % 5 === 1 ? '' : '08:30',
      checkOut: i % 5 === 1 ? '' : '15:30',
      remarks: '',
    }))
}

export function getExamAttendanceRows({ branchId, className, section, examHall }) {
  const hallNames = examHalls.map((h) => h.hallName || h.name)
  return studentDirectory
    .filter((s) => s.status !== 'Deactivated')
    .filter((s) => !branchId || branchId === 'all' || String(s.branchId) === String(branchId))
    .filter((s) => !className || className === 'All' || s.class === className)
    .filter((s) => !section || section === 'All' || s.section === section)
    .map((s, i) => ({
      key: s.id,
      admissionNo: s.admissionNo || s.id,
      name: s.name,
      className: s.class,
      section: s.section,
      rollNo: s.rollNo || String(100 + i + 1),
      examHall: examHall && examHall !== 'All' ? examHall : pick(hallNames.length ? hallNames : ['Main Hall A', 'Main Hall B'], i),
      status: pick(['Present', 'Present', 'Present', 'Absent', 'Medical Leave', 'Exempted'], i),
      remarks: '',
    }))
}

export function getVanBusAttendanceRows({ branchId, routeId, vehicleId, stoppageId, pickupDrop }) {
  const routes = initialRoutes
  const vehicles = initialVehicles
  const stops = initialStoppages
  const routeById = Object.fromEntries(routes.map((r) => [r.id, r]))
  const vehicleById = Object.fromEntries(vehicles.map((v) => [v.id, v]))
  const stopById = Object.fromEntries(stops.map((s) => [s.id, s]))
  return studentDirectory
    .filter((s) => s.status !== 'Deactivated')
    .filter((s) => !branchId || branchId === 'all' || String(s.branchId) === String(branchId))
    .map((s, i) => {
      const r = routes[i % routes.length]
      const v = vehicles.find((x) => x.routeId === r?.id) || vehicles[i % vehicles.length]
      const st = stops.filter((x) => x.routeId === r?.id)[0] || stops[i % stops.length]
      return {
        key: s.id,
        admissionNo: s.admissionNo || s.id,
        name: s.name,
        className: s.class,
        section: s.section,
        routeId: r?.id, routeName: r?.routeName || '-',
        vehicleId: v?.id, vehicleNumber: v?.vehicleNumber || '-',
        stoppageId: st?.id, stoppageName: st?.stoppageName || '-',
        pickupTime: st?.pickupTime || '07:30',
        dropTime: st?.dropTime || '16:30',
        pickupAttendance: pick(['Boarded', 'Boarded', 'Absent', 'Parent Drop', 'Not Boarded'], i),
        dropAttendance: pick(['Boarded', 'Boarded', 'Parent Pickup', 'Absent', 'Not Boarded'], i),
        remarks: '',
        mode: r ? (pickupDropOptions.includes('Both') ? 'Both' : 'Both') : 'Both',
      }
    })
    .filter((r) => !routeId || routeId === 'All' || r.routeId === routeId)
    .filter((r) => !vehicleId || vehicleId === 'All' || r.vehicleId === vehicleId)
    .filter((r) => !stoppageId || stoppageId === 'All' || r.stoppageId === stoppageId)
}

export const examTerms = initialExamTerms
export const examSetups = initialExamSetups
export const examHalls = initialExamHalls
export { initialDepartments, initialDesignations, examSubjectsMaster, initialRoutes, initialVehicles, initialStoppages }
