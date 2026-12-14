import { createUser, db, get, hashPassword, run } from '../db.js'
import { DEFAULT_BRANCH_ADMIN_MODULES, isBranchScoped } from '../auth/roles.js'
import {
  buildDesignationMap,
  isArabicStaffEmployee,
  isEmployeeActive,
  isTeacherRole,
  resolveEmployeePortalRole,
  syncAcademicAssignmentsForEmployee,
} from '../utils/employeeSync.js'
import { syncArabicAssignmentsForEmployee } from '../utils/arabicSync.js'
import { parseAdmissionData, validBranchId, validImageDataUrl } from '../utils/helpers.js'

function validEmployeeDepartment(record) {
  return (
    record &&
    typeof record === 'object' &&
    !Array.isArray(record) &&
    typeof record.id === 'string' &&
    /^[a-zA-Z0-9_-]{1,80}$/.test(record.id) &&
    typeof record.name === 'string' &&
    record.name.trim().length > 0 &&
    record.name.length <= 120 &&
    typeof record.code === 'string' &&
    record.code.trim().length > 0 &&
    record.code.length <= 16
  )
}

function validEmployeeDesignation(record) {
  return (
    record &&
    typeof record === 'object' &&
    !Array.isArray(record) &&
    typeof record.id === 'string' &&
    /^[a-zA-Z0-9_-]{1,80}$/.test(record.id) &&
    typeof record.name === 'string' &&
    record.name.trim().length > 0 &&
    record.name.length <= 120 &&
    typeof record.code === 'string' &&
    record.code.trim().length > 0 &&
    record.code.length <= 16 &&
    typeof record.departmentId === 'string' &&
    record.departmentId.trim().length > 0 &&
    record.departmentId.length <= 80
  )
}

function validEmployee(record) {
  return (
    record &&
    typeof record === 'object' &&
    !Array.isArray(record) &&
    typeof record.id === 'string' &&
    /^[a-zA-Z0-9_-]{1,80}$/.test(record.id) &&
    typeof record.name === 'string' &&
    record.name.trim().length > 0 &&
    record.name.length <= 200 &&
    validBranchId(record.branchId) &&
    typeof record.departmentId === 'string' &&
    record.departmentId.trim().length > 0 &&
    typeof record.designationId === 'string' &&
    record.designationId.trim().length > 0 &&
    typeof record.mobile === 'string' &&
    record.mobile.trim().length > 0 &&
    record.mobile.length <= 40 &&
    validImageDataUrl(record.profileImage)
  )
}

export async function getMe(req, res) {
  const empId = req.user?.employeeId
  if (!empId) {
    return res.json({ employee: null, departments: [], designations: [] })
  }
  const row = await get(
    'SELECT record_data, photo_data FROM employees WHERE id = ? OR employee_id = ? LIMIT 1',
    [empId, empId],
  )
  if (!row) {
    return res.json({ employee: null, departments: [], designations: [] })
  }
  const [deptRows] = await db.query('SELECT record_data FROM employee_departments ORDER BY created_at ASC')
  const [desigRows] = await db.query('SELECT record_data FROM employee_designations ORDER BY created_at ASC')
  const { passwordHash: _omitHash, ...safe } = parseAdmissionData(row.record_data)
  return res.json({
    employee: { ...safe, profileImage: row.photo_data || '' },
    departments: deptRows.map((r) => parseAdmissionData(r.record_data)),
    designations: desigRows.map((r) => parseAdmissionData(r.record_data)),
  })
}

export async function bootstrap(req, res) {
  const [branchRows] = await db.query("SELECT branch_data FROM admin_branches ORDER BY (id = 'all') DESC, id")
  const allBranches = branchRows.map((row) => parseAdmissionData(row.branch_data))
  const branches = isBranchScoped(req.user)
    ? allBranches.filter((branch) => String(branch.id) === req.user.branchId)
    : allBranches
  const [deptRows] = await db.query('SELECT record_data FROM employee_departments ORDER BY created_at ASC')
  const [desigRows] = await db.query('SELECT record_data FROM employee_designations ORDER BY created_at ASC')
  const [empRows] = isBranchScoped(req.user)
    ? await db.execute('SELECT record_data, photo_data FROM employees WHERE branch_id = ? ORDER BY created_at DESC', [req.user.branchId])
    : await db.query('SELECT record_data, photo_data FROM employees ORDER BY created_at DESC')
  return res.json({
    branches: branches.length ? branches : allBranches,
    departments: deptRows.map((row) => parseAdmissionData(row.record_data)),
    designations: desigRows.map((row) => parseAdmissionData(row.record_data)),
    employees: empRows.map((row) => {
      const { passwordHash: _omitHash, ...safe } = parseAdmissionData(row.record_data)
      return { ...safe, profileImage: row.photo_data || '' }
    }),
  })
}

export async function createDepartment(req, res) {
  const body = req.body
  if (!validEmployeeDepartment(body)) return res.status(400).json({ message: 'Department name and code are required.' })
  const record = {
    ...body,
    name: body.name.trim(),
    code: body.code.trim().toUpperCase(),
    description: String(body.description || '').trim(),
    status: body.status === 'Inactive' ? 'Inactive' : 'Active',
  }
  try {
    await run('INSERT INTO employee_departments (id, record_data) VALUES (?, ?)', [record.id, JSON.stringify(record)])
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'This department ID already exists.' })
    throw error
  }
  return res.status(201).json({ department: record })
}

export async function updateDepartment(req, res) {
  const body = req.body
  if (!validEmployeeDepartment(body) || body.id !== req.params.id) {
    return res.status(400).json({ message: 'Valid department ID, name, and code are required.' })
  }
  const record = {
    ...body,
    name: body.name.trim(),
    code: body.code.trim().toUpperCase(),
    description: String(body.description || '').trim(),
    status: body.status === 'Inactive' ? 'Inactive' : 'Active',
  }
  const result = await run('UPDATE employee_departments SET record_data = ? WHERE id = ?', [
    JSON.stringify(record),
    record.id,
  ])
  if (!result.affectedRows) return res.status(404).json({ message: 'Department not found.' })
  return res.json({ department: record })
}

export async function removeDepartment(req, res) {
  const result = await run('DELETE FROM employee_departments WHERE id = ?', [req.params.id])
  if (!result.affectedRows) return res.status(404).json({ message: 'Department not found.' })
  return res.status(204).end()
}

export async function createDesignation(req, res) {
  const body = req.body
  if (!validEmployeeDesignation(body)) {
    return res.status(400).json({ message: 'Designation name, code, and department are required.' })
  }
  const record = {
    ...body,
    name: body.name.trim(),
    code: body.code.trim().toUpperCase(),
    departmentId: body.departmentId.trim(),
    description: String(body.description || '').trim(),
    status: body.status === 'Inactive' ? 'Inactive' : 'Active',
  }
  try {
    await run('INSERT INTO employee_designations (id, department_id, record_data) VALUES (?, ?, ?)', [
      record.id,
      record.departmentId,
      JSON.stringify(record),
    ])
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'This designation ID already exists.' })
    throw error
  }
  return res.status(201).json({ designation: record })
}

export async function updateDesignation(req, res) {
  const body = req.body
  if (!validEmployeeDesignation(body) || body.id !== req.params.id) {
    return res.status(400).json({ message: 'Valid designation ID, name, code, and department are required.' })
  }
  const record = {
    ...body,
    name: body.name.trim(),
    code: body.code.trim().toUpperCase(),
    departmentId: body.departmentId.trim(),
    description: String(body.description || '').trim(),
    status: body.status === 'Inactive' ? 'Inactive' : 'Active',
  }
  const result = await run('UPDATE employee_designations SET department_id = ?, record_data = ? WHERE id = ?', [
    record.departmentId,
    JSON.stringify(record),
    record.id,
  ])
  if (!result.affectedRows) return res.status(404).json({ message: 'Designation not found.' })
  return res.json({ designation: record })
}

export async function removeDesignation(req, res) {
  const result = await run('DELETE FROM employee_designations WHERE id = ?', [req.params.id])
  if (!result.affectedRows) return res.status(404).json({ message: 'Designation not found.' })
  return res.status(204).end()
}

async function ensureBranchExists(branchId) {
  const row = await get('SELECT id FROM admin_branches WHERE id = ? LIMIT 1', [String(branchId || '').trim()])
  return Boolean(row)
}

export async function createEmployee(req, res) {
  const body = req.body
  if (!validEmployee(body)) {
    return res.status(400).json({ message: 'Employee name, branch, department, designation, mobile and a valid image are required.' })
  }
  if (isBranchScoped(req.user) && String(body.branchId) !== req.user.branchId) {
    return res.status(403).json({ message: 'You can only create employees in your assigned campus.' })
  }
  if (!(await ensureBranchExists(body.branchId))) {
    return res.status(400).json({ message: 'Selected branch does not exist in the system. Please choose a valid branch.' })
  }
  const [existingRows] = await db.query('SELECT employee_id FROM employees')
  const maxNum = existingRows.reduce((max, row) => {
    const num = Number.parseInt(String(row.employee_id || '').replace(/\D+/g, ''), 10)
    return Number.isNaN(num) ? max : Math.max(max, num)
  }, 0)
  const employeeId =
    typeof body.employeeId === 'string' && /^EMP-\d{1,12}$/.test(body.employeeId.trim())
      ? body.employeeId.trim()
      : `EMP-${String(maxNum + 1).padStart(3, '0')}`
  const photo = body.profileImage || ''
  const { password, confirmPassword: _confirm, profileImage: _omitPhoto, ...safeRest } = body
  const record = {
    ...safeRest,
    id: body.id,
    employeeId,
    name: body.name.trim(),
    branchId: String(body.branchId),
    mobile: body.mobile.trim(),
    accountStatus: body.accountStatus === 'Deactivated' ? 'Deactivated' : 'Active',
    status: body.status === 'Inactive' ? 'Inactive' : 'Active',
    ...(password ? { passwordHash: hashPassword(String(password)) } : {}),
  }
  const responseRecord = { ...record, profileImage: photo }
  delete responseRecord.passwordHash
  const desigMap = await buildDesignationMap(db)
  const designationName = String(
    body.designationName || desigMap.get(String(body.designationId || '')) || '',
  ).trim()
  const portalRole = resolveEmployeePortalRole({
    role: body.role,
    designationName,
  })
  const loginEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const rawPassword = typeof password === 'string' ? password : ''
  const shouldCreateLogin =
    Boolean(portalRole) &&
    Boolean(loginEmail && /^\S+@\S+\.\S+$/.test(loginEmail) && rawPassword.length >= 8)

  if (shouldCreateLogin) {
    const existingByEmail = await get('SELECT id FROM users WHERE email = ?', [loginEmail])
    if (existingByEmail) {
      return res.status(409).json({ message: 'An account with this email already exists.' })
    }
  }

  try {
    await run('INSERT INTO employees (id, employee_id, branch_id, record_data, photo_data) VALUES (?, ?, ?, ?, ?)', [
      record.id,
      record.employeeId,
      record.branchId,
      JSON.stringify({ ...record, profileImage: '' }),
      photo,
    ])
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'An employee with this ID already exists.' })
    throw error
  }

  // Create linked portal user login only for Teaching ('teacher') or Admin ('admin') roles when email + 8+ char password are provided.
  if (shouldCreateLogin) {
    const existingLogin = await get('SELECT id FROM users WHERE email = ? OR employee_id = ?', [loginEmail, record.id])
    if (!existingLogin) {
      await createUser(loginEmail, rawPassword, {
        role: portalRole,
        displayName: record.name,
        branchId: record.branchId,
        employeeId: record.id,
        isActive: isEmployeeActive(record),
        ...(portalRole === 'admin' ? { allowedModules: [...DEFAULT_BRANCH_ADMIN_MODULES] } : {}),
      })
    }
  }

  return res.status(201).json({ employee: responseRecord })
}

export async function updateEmployee(req, res) {
  const body = req.body
  if (!validEmployee(body) || body.id !== req.params.id) {
    return res.status(400).json({ message: 'Valid employee ID, name, branch, department, designation and mobile are required.' })
  }
  const existing = await get('SELECT branch_id, employee_id, record_data, photo_data FROM employees WHERE id = ?', [req.params.id])
  if (!existing) return res.status(404).json({ message: 'Employee not found.' })
  if (isBranchScoped(req.user) && (String(existing.branch_id) !== req.user.branchId || String(body.branchId) !== req.user.branchId)) {
    return res.status(403).json({ message: 'You cannot modify employees from another campus.' })
  }
  if (!(await ensureBranchExists(body.branchId))) {
    return res.status(400).json({ message: 'Selected branch does not exist in the system. Please choose a valid branch.' })
  }
  const existingData = parseAdmissionData(existing.record_data)
  const photo = body.profileImage !== undefined ? body.profileImage || '' : existing.photo_data || ''
  const { password: _pwd, confirmPassword: _confirm, profileImage: _omitPhoto, ...safeRest } = body
  const merged = {
    ...existingData,
    ...safeRest,
    id: req.params.id,
    employeeId: existing.employee_id,
    name: body.name.trim(),
    branchId: String(body.branchId),
    mobile: body.mobile.trim(),
    status: body.status === 'Inactive' ? 'Inactive' : (existingData.status === 'Inactive' && body.status === undefined ? 'Inactive' : 'Active'),
    accountStatus: body.accountStatus === 'Deactivated' ? 'Deactivated' : (existingData.accountStatus === 'Deactivated' && body.accountStatus === undefined ? 'Deactivated' : 'Active'),
    profileImage: '',
  }
  await run('UPDATE employees SET branch_id = ?, record_data = ?, photo_data = ? WHERE id = ?', [
    merged.branchId,
    JSON.stringify(merged),
    photo,
    req.params.id,
  ])

  const desigMap = await buildDesignationMap(db)
  const designationName = String(
    body.designationName || desigMap.get(String(merged.designationId || '')) || '',
  ).trim()
  const nextPortalRole = resolveEmployeePortalRole({
    role: merged.role,
    designationName,
  })
  const linkedUser = await get(
    'SELECT id, email, role, allowed_modules FROM users WHERE employee_id = ? LIMIT 1',
    [req.params.id],
  )
  if (linkedUser) {
    const shouldBeActive = Boolean(nextPortalRole) && isEmployeeActive(merged)
    const updates = ['display_name = ?', 'branch_id = ?', 'is_active = ?']
    const params = [merged.name.slice(0, 120), merged.branchId.slice(0, 32), shouldBeActive ? 1 : 0]

    if (nextPortalRole && linkedUser.role !== 'super_admin') {
      updates.push('role = ?')
      params.push(nextPortalRole)
      if (nextPortalRole === 'admin' && linkedUser.allowed_modules == null) {
        updates.push('allowed_modules = ?')
        params.push(JSON.stringify([...DEFAULT_BRANCH_ADMIN_MODULES]))
      }
    }

    const nextEmail = typeof merged.email === 'string' ? merged.email.trim().toLowerCase() : ''
    if (nextEmail && /^\S+@\S+\.\S+$/.test(nextEmail) && nextEmail !== linkedUser.email) {
      const emailConflict = await get('SELECT id FROM users WHERE email = ? AND id <> ?', [nextEmail, linkedUser.id])
      if (!emailConflict) {
        updates.push('email = ?')
        params.push(nextEmail)
      }
    }

    params.push(linkedUser.id)
    await run(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params)
    if (!shouldBeActive) {
      await run('DELETE FROM sessions WHERE user_id = ?', [linkedUser.id])
    }
  }

  if (!isEmployeeActive(merged) || !isTeacherRole(merged)) {
    await syncAcademicAssignmentsForEmployee(db, req.params.id, { mode: 'deactivate' })
  }
  const arabicEligible = isEmployeeActive(merged) && isArabicStaffEmployee(merged, designationName)
  if (!arabicEligible) {
    await syncArabicAssignmentsForEmployee(db, req.params.id, { mode: 'deactivate', isArabicEligible: false })
  } else if (String(existing.branch_id) !== String(merged.branchId)) {
    await syncArabicAssignmentsForEmployee(db, req.params.id, {
      mode: 'branch_changed',
      branchId: merged.branchId,
      isArabicEligible: true,
    })
  }

  const responseRecord = { ...merged, profileImage: photo }
  delete responseRecord.passwordHash
  return res.json({ employee: responseRecord })
}

export async function updateAccountStatus(req, res) {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.filter((id) => typeof id === 'string' && id.trim()) : []
  const accountStatus =
    req.body?.accountStatus === 'Deactivated'
      ? 'Deactivated'
      : req.body?.accountStatus === 'Active'
        ? 'Active'
        : null
  if (!ids.length || !accountStatus) {
    return res.status(400).json({ message: 'Select at least one employee and a valid account status.' })
  }
  const placeholders = ids.map(() => '?').join(', ')
  const [rows] = await db.execute(`SELECT id, branch_id, record_data FROM employees WHERE id IN (${placeholders})`, ids)
  if (isBranchScoped(req.user) && rows.some((row) => String(row.branch_id) !== req.user.branchId)) {
    return res.status(403).json({ message: 'You cannot change login status for employees from another campus.' })
  }
  const desigMap = await buildDesignationMap(db)
  for (const row of rows) {
    const data = { ...parseAdmissionData(row.record_data), accountStatus }
    await run('UPDATE employees SET record_data = ? WHERE id = ?', [JSON.stringify(data), row.id])
    const designationName = desigMap.get(String(data.designationId || '')) || data.designationName || ''
    const portalRole = resolveEmployeePortalRole({ role: data.role, designationName })
    const userShouldBeActive = accountStatus === 'Active' && isEmployeeActive(data) && Boolean(portalRole)
    await run('UPDATE users SET is_active = ? WHERE employee_id = ?', [userShouldBeActive ? 1 : 0, row.id])
    if (!userShouldBeActive) {
      await run('DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE employee_id = ?)', [row.id])
      await syncAcademicAssignmentsForEmployee(db, row.id, { mode: 'deactivate' })
      await syncArabicAssignmentsForEmployee(db, row.id, { mode: 'deactivate' })
    }
  }
  return res.json({ updatedIds: rows.map((row) => row.id), accountStatus })
}

export async function removeEmployee(req, res) {
  if (isBranchScoped(req.user)) {
    const existing = await get('SELECT branch_id FROM employees WHERE id = ?', [req.params.id])
    if (existing && String(existing.branch_id) !== req.user.branchId) {
      return res.status(403).json({ message: 'You cannot delete employees from another campus.' })
    }
  }
  const result = await run('DELETE FROM employees WHERE id = ?', [req.params.id])
  if (!result.affectedRows) return res.status(404).json({ message: 'Employee not found.' })
  await run('DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE employee_id = ?)', [req.params.id])
  await run('DELETE FROM users WHERE employee_id = ?', [req.params.id])
  await syncAcademicAssignmentsForEmployee(db, req.params.id, { mode: 'remove' })
  await syncArabicAssignmentsForEmployee(db, req.params.id, { mode: 'deactivate' })
  return res.status(204).end()
}
