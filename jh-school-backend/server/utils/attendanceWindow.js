import { ROLES } from '../auth/roles.js'

export function parseTimeMinutes(value, fallbackMinutes = 450) {
  if (typeof value !== 'string') return fallbackMinutes
  const match = value.trim().match(/^(\d{1,2}):(\d{2})$/)
  if (!match) return fallbackMinutes
  const hours = Number(match[1])
  const mins = Number(match[2])
  if (!Number.isFinite(hours) || !Number.isFinite(mins) || hours < 0 || hours > 23 || mins < 0 || mins > 59) {
    return fallbackMinutes
  }
  return hours * 60 + mins
}

export function formatMinutesHHMM(totalMinutes) {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)))
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0')
  const mm = String(clamped % 60).padStart(2, '0')
  return `${hh}:${mm}`
}

export function localIsoDate(now = new Date()) {
  const yyyy = now.getFullYear()
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const dd = String(now.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

export function canBypassAttendanceWindow(user) {
  return user?.role === ROLES.SUPER_ADMIN || user?.role === ROLES.ADMIN
}

export function resolveWindowStartTime(type, settings = {}) {
  const cleanType = String(type || 'student').toLowerCase()
  if (cleanType === 'employee') {
    return String(
      settings?.employee?.checkIn ||
        settings?.attendance?.employeeStartTime ||
        settings?.attendance?.startTime ||
        '08:30',
    )
  }
  return String(
    settings?.attendance?.startTime ||
      settings?.school?.startTime ||
      '07:30',
  )
}

/**
 * Evaluates whether attendance entry for `type` & `date` falls inside the allowed
 * time window (default: 10 minutes after start time) or requires Principal approval.
 */
export function evaluateAttendanceEntryWindow({
  type = 'student',
  date,
  settings = {},
  now = new Date(),
} = {}) {
  const attCfg = settings?.attendance || {}
  const enabled = attCfg.entryWindowEnabled !== false
  const rawMinutes = Number(attCfg.entryWindowMinutes ?? 10)
  const windowMinutes = Number.isFinite(rawMinutes) && rawMinutes >= 1 ? Math.round(rawMinutes) : 10
  const startTime = resolveWindowStartTime(type, settings)
  const startMinutes = parseTimeMinutes(startTime, type === 'employee' ? 8 * 60 + 30 : 7 * 60 + 30)
  const cutoffMinutes = startMinutes + windowMinutes
  const cutoffTime = formatMinutesHHMM(cutoffMinutes)

  const todayDate = localIsoDate(now)
  const targetDate = String(date || todayDate).trim().slice(0, 10) || todayDate
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const currentTime = formatMinutesHHMM(nowMinutes)

  if (!enabled) {
    return {
      enabled: false,
      withinWindow: true,
      requiresApproval: false,
      windowMinutes,
      unit: 'minutes',
      startTime,
      cutoffTime,
      targetDate,
      todayDate,
      currentTime,
      reason: 'Time window enforcement is disabled; direct entry allowed.',
    }
  }

  if (targetDate < todayDate) {
    return {
      enabled: true,
      withinWindow: false,
      requiresApproval: true,
      windowMinutes,
      unit: 'minutes',
      startTime,
      cutoffTime,
      targetDate,
      todayDate,
      currentTime,
      reason: `Backdated attendance for ${targetDate} requires Principal approval.`,
    }
  }

  if (targetDate > todayDate) {
    return {
      enabled: true,
      withinWindow: true,
      requiresApproval: false,
      windowMinutes,
      unit: 'minutes',
      startTime,
      cutoffTime,
      targetDate,
      todayDate,
      currentTime,
      reason: `Entry window open (${windowMinutes} minutes from ${startTime}, until ${cutoffTime}).`,
    }
  }

  const requiresApproval = nowMinutes > cutoffMinutes
  return {
    enabled: true,
    withinWindow: !requiresApproval,
    requiresApproval,
    windowMinutes,
    unit: 'minutes',
    startTime,
    cutoffTime,
    targetDate,
    todayDate,
    currentTime,
    reason: requiresApproval
      ? `Attendance entry window closed at ${cutoffTime} (${windowMinutes} min after ${startTime}). Principal approval required.`
      : `Within ${windowMinutes}-minute entry window (open until ${cutoffTime}).`,
  }
}

export function buildAttendanceWindowsSummary({ settings = {}, date, now = new Date() } = {}) {
  return {
    student: evaluateAttendanceEntryWindow({ type: 'student', date, settings, now }),
    employee: evaluateAttendanceEntryWindow({ type: 'employee', date, settings, now }),
    school: evaluateAttendanceEntryWindow({ type: 'school', date, settings, now }),
    vanbus: evaluateAttendanceEntryWindow({ type: 'vanbus', date, settings, now }),
  }
}
