import crypto from 'node:crypto'
import { createUser, db, get, hashPassword, run } from '../db.js'
import { DEFAULT_BRANCH_ADMIN_MODULES, normalizeAllowedModules, sanitizeAuthUser } from '../auth/roles.js'
import { isEmployeeActive, syncAcademicAssignmentsForEmployee } from '../utils/employeeSync.js'
import { syncArabicAssignmentsForEmployee } from '../utils/arabicSync.js'
import { parseAdmissionData } from '../utils/helpers.js'
import {
  SESSION_HOURS,
  clearSessionCookie,
  extractSessionToken,
  getSessionUser,
  loadRolesConfig,
  setSessionCookie,
  tokenHash,
} from '../middleware/auth.js'

export async function login(req, res) {
  const loginValue = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  const email = loginValue === 'superadmin'
    ? (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
    : loginValue
  const password = typeof req.body?.password === 'string' ? req.body.password : ''
  if (!email || !password || email.length > 254 || password.length > 256) {
    return res.status(400).json({ message: 'Enter your email and password.' })
  }

  const user = await get(
    'SELECT id, email, role, display_name, branch_id, employee_id, student_id, is_active, allowed_modules, password_hash, password_salt FROM users WHERE email = ?',
    [email],
  )
  if (!user) return res.status(401).json({ message: 'Invalid email or password.' })
  if (user.is_active === 0) return res.status(403).json({ message: 'This account has been deactivated.' })

  const { hash } = hashPassword(password, user.password_salt)
  const actual = Buffer.from(hash, 'hex')
  const expected = Buffer.from(user.password_hash, 'hex')
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) {
    return res.status(401).json({ message: 'Invalid email or password.' })
  }

  const rolesConfig = await loadRolesConfig()
  const sanitizedUser = sanitizeAuthUser(user, rolesConfig)
  const portal = typeof req.body?.portal === 'string' ? req.body.portal.trim().toLowerCase() : ''
  if (portal === 'super_admin' && sanitizedUser.role !== 'super_admin') {
    return res.status(403).json({
      message: 'This account does not have Super Admin access. Please use Branch Admin Login.',
    })
  }
  if ((portal === 'branch_admin' || portal === 'admin') && sanitizedUser.role !== 'admin') {
    if (sanitizedUser.role === 'super_admin') {
      return res.status(403).json({
        message: 'Super Admin accounts must sign in using the Super Admin Login tab.',
      })
    }
    return res.status(403).json({
      message: 'Only Branch Admin accounts can sign in here.',
    })
  }
  if (portal === 'arabic_staff' && sanitizedUser.role !== 'arabic_staff') {
    return res.status(403).json({
      message: 'Only Arabic Staff accounts can sign in using the Arabic Staff Login tab.',
    })
  }

  if (sanitizedUser.employeeId && (sanitizedUser.role === 'arabic_staff' || sanitizedUser.role === 'teacher')) {
    const empRow = await get('SELECT record_data FROM employees WHERE id = ? LIMIT 1', [sanitizedUser.employeeId])
    if (!empRow) {
      if (sanitizedUser.role === 'arabic_staff') {
        return res.status(403).json({ message: 'Linked employee record was not found or has been removed.' })
      }
    } else {
      const empData = parseAdmissionData(empRow.record_data)
      if (!isEmployeeActive(empData)) {
        return res.status(403).json({ message: 'This employee account is inactive or deactivated.' })
      }
    }
  }

  const token = crypto.randomBytes(32).toString('base64url')
  const expiresAt = Date.now() + SESSION_HOURS * 60 * 60 * 1000
  await run('DELETE FROM sessions WHERE expires_at <= ?', [Date.now()])
  await run('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)', [tokenHash(token), user.id, expiresAt])
  setSessionCookie(res, token, req)
  return res.json({ user: sanitizedUser, token, expiresAt })
}

export async function me(req, res) {
  const user = await getSessionUser(req)
  if (!user) return res.status(401).json({ message: 'Please sign in.' })
  return res.json({ user })
}

export async function logout(req, res) {
  const token = extractSessionToken(req)
  if (token) await run('DELETE FROM sessions WHERE token_hash = ?', [tokenHash(token)])
  clearSessionCookie(res, req)
  return res.status(204).end()
}

export async function listUsers(_req, res) {
  const [rows] = await db.query(
    'SELECT id, email, role, display_name, branch_id, employee_id, student_id, is_active, allowed_modules, created_at FROM users ORDER BY id ASC',
  )
  const rolesConfig = await loadRolesConfig()
  return res.json({
    users: rows.map((row) => ({
      ...sanitizeAuthUser(row, rolesConfig),
      isActive: row.is_active !== 0,
      createdAt: row.created_at,
    })),
  })
}

export async function createPortalUser(req, res) {
  const body = req.body || {}
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  const role = typeof body.role === 'string' ? body.role.trim().toLowerCase() : 'admin'
  const branchId = role === 'super_admin' ? 'all' : String(body.branchId || '1').trim()
  const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : null
  const employeeId = typeof body.employeeId === 'string' && body.employeeId.trim() ? body.employeeId.trim() : null
  const studentId = typeof body.studentId === 'string' && body.studentId.trim() ? body.studentId.trim() : null

  if (!['admin', 'teacher', 'arabic_staff', 'student'].includes(role)) {
    return res.status(400).json({ message: 'Role must be admin (Principal), teacher, arabic_staff, or student.' })
  }
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ message: 'Enter a valid email address.' })
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters long.' })
  }

  try {
    const allowedModules = role === 'admin'
      ? (Array.isArray(body.allowedModules)
          ? normalizeAllowedModules(body.allowedModules, role)
          : [...DEFAULT_BRANCH_ADMIN_MODULES])
      : null

    const result = await createUser(email, password, {
      role,
      displayName,
      branchId,
      employeeId,
      studentId,
      isActive: true,
      allowedModules,
    })
    const created = await get(
      'SELECT id, email, role, display_name, branch_id, employee_id, student_id, is_active, allowed_modules, created_at FROM users WHERE id = ?',
      [result.insertId],
    )
    const rolesConfig = await loadRolesConfig()
    return res.status(201).json({
      user: {
        ...sanitizeAuthUser(created, rolesConfig),
        isActive: created.is_active !== 0,
        createdAt: created.created_at,
      },
    })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'An account with this email or linked ID already exists.' })
    }
    return res.status(400).json({ message: error.message || 'Could not create user account.' })
  }
}

export async function updatePortalUser(req, res) {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Invalid user ID.' })
  }
  const existing = await get(
    'SELECT id, email, role, display_name, branch_id, employee_id, student_id, is_active, allowed_modules FROM users WHERE id = ?',
    [id],
  )
  if (!existing) return res.status(404).json({ message: 'User not found.' })

  const body = req.body || {}
  const updates = []
  const params = []

  if (typeof body.displayName === 'string') {
    updates.push('display_name = ?')
    params.push(body.displayName.trim().slice(0, 120) || null)
  }
  if (typeof body.branchId === 'string' && existing.role !== 'super_admin') {
    updates.push('branch_id = ?')
    params.push(body.branchId.trim() || '1')
  }
  if (existing.role !== 'super_admin') {
    if (body.resetToRoleDefault === true) {
      updates.push('allowed_modules = NULL')
    } else if (Array.isArray(body.allowedModules)) {
      updates.push('allowed_modules = ?')
      params.push(JSON.stringify(normalizeAllowedModules(body.allowedModules, existing.role)))
    }
  }
  if (typeof body.isActive === 'boolean') {
    if (id === req.user?.id && !body.isActive) {
      return res.status(400).json({ message: 'You cannot deactivate your own active account.' })
    }
    updates.push('is_active = ?')
    params.push(body.isActive ? 1 : 0)
  }
  if (typeof body.password === 'string' && body.password.length > 0) {
    if (body.password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters long.' })
    }
    const { hash, salt } = hashPassword(body.password)
    updates.push('password_hash = ?', 'password_salt = ?')
    params.push(hash, salt)
  }

  if (!updates.length) {
    return res.status(400).json({ message: 'No updates provided.' })
  }

  params.push(id)
  await run(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params)
  if (body.isActive === false || (typeof body.password === 'string' && body.password.length >= 8)) {
    await run('DELETE FROM sessions WHERE user_id = ?', [id])
  }
  if (typeof body.isActive === 'boolean' && existing.employee_id) {
    const empRow = await get('SELECT record_data FROM employees WHERE id = ?', [existing.employee_id])
    if (empRow) {
      const empData = {
        ...parseAdmissionData(empRow.record_data),
        accountStatus: body.isActive ? 'Active' : 'Deactivated',
      }
      await run('UPDATE employees SET record_data = ? WHERE id = ?', [
        JSON.stringify(empData),
        existing.employee_id,
      ])
    }
    if (!body.isActive) {
      await syncAcademicAssignmentsForEmployee(db, existing.employee_id, { mode: 'deactivate' })
      await syncArabicAssignmentsForEmployee(db, existing.employee_id, { mode: 'deactivate' })
    }
  }

  const updated = await get(
    'SELECT id, email, role, display_name, branch_id, employee_id, student_id, is_active, allowed_modules, created_at FROM users WHERE id = ?',
    [id],
  )
  const rolesConfig = await loadRolesConfig()
  return res.json({
    user: {
      ...sanitizeAuthUser(updated, rolesConfig),
      isActive: updated.is_active !== 0,
      createdAt: updated.created_at,
    },
  })
}

export async function updatePortalUserPermissions(req, res) {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Invalid user ID.' })
  }
  const existing = await get(
    'SELECT id, email, role, display_name, branch_id, employee_id, student_id, is_active, allowed_modules FROM users WHERE id = ?',
    [id],
  )
  if (!existing) return res.status(404).json({ message: 'User not found.' })
  if (existing.role === 'super_admin') {
    return res.status(400).json({ message: 'Super Admin permissions are protected and cannot be modified.' })
  }

  const body = req.body || {}
  if (body.resetToRoleDefault === true) {
    await run('UPDATE users SET allowed_modules = NULL WHERE id = ?', [id])
  } else if (Array.isArray(body.allowedModules)) {
    const normalized = normalizeAllowedModules(body.allowedModules, existing.role)
    await run('UPDATE users SET allowed_modules = ? WHERE id = ?', [JSON.stringify(normalized), id])
  } else {
    return res.status(400).json({ message: 'Provide allowedModules array or resetToRoleDefault: true.' })
  }

  const updated = await get(
    'SELECT id, email, role, display_name, branch_id, employee_id, student_id, is_active, allowed_modules, created_at FROM users WHERE id = ?',
    [id],
  )
  const rolesConfig = await loadRolesConfig()
  return res.json({
    user: {
      ...sanitizeAuthUser(updated, rolesConfig),
      isActive: updated.is_active !== 0,
      createdAt: updated.created_at,
    },
  })
}

export async function deletePortalUser(req, res) {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Invalid user ID.' })
  }
  const existing = await get('SELECT id, role, employee_id FROM users WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ message: 'User not found.' })
  if (existing.role === 'super_admin' || id === req.user?.id) {
    return res.status(400).json({ message: 'Super Admin accounts cannot be deleted.' })
  }
  await run('DELETE FROM sessions WHERE user_id = ?', [id])
  await run('DELETE FROM users WHERE id = ?', [id])
  if (existing.employee_id) {
    const empRow = await get('SELECT record_data FROM employees WHERE id = ?', [existing.employee_id])
    if (empRow) {
      const empData = {
        ...parseAdmissionData(empRow.record_data),
        accountStatus: 'Deactivated',
      }
      await run('UPDATE employees SET record_data = ? WHERE id = ?', [
        JSON.stringify(empData),
        existing.employee_id,
      ])
    }
    await syncAcademicAssignmentsForEmployee(db, existing.employee_id, { mode: 'deactivate' })
    await syncArabicAssignmentsForEmployee(db, existing.employee_id, { mode: 'deactivate' })
  }
  return res.status(204).end()
}
