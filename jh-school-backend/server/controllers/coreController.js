import { db, get, run } from '../db.js'
import { isBranchScoped } from '../auth/roles.js'
import { INVENTORY_COLLECTIONS } from '../utils/helpers.js'

const INVENTORY_REQUIRED_FIELDS = {
  products: ['name', 'code', 'category'],
  categories: ['name', 'code'],
  stores: ['name', 'code'],
  suppliers: ['name'],
  units: ['name', 'code'],
  purchases: ['supplier', 'invoiceNo'],
  sales: ['studentName', 'billNo'],
  issues: ['issuedTo', 'issueSlipNo'],
}

function inventoryCollection(value) {
  return INVENTORY_COLLECTIONS.includes(value) ? value : null
}

function inventoryBranch(value) {
  const branch = String(value || 'all')
  return /^[a-zA-Z0-9_-]{1,32}$/.test(branch) ? branch : null
}

function parseInventoryRecord(row) {
  return typeof row.record_data === 'string' ? JSON.parse(row.record_data) : row.record_data
}

function hasRequiredInventoryFields(collection, record) {
  return INVENTORY_REQUIRED_FIELDS[collection].every((field) => (
    typeof record[field] === 'string' && record[field].trim().length > 0 && record[field].length <= 500
  ))
}

export async function health(_req, res) {
  await get('SELECT 1 AS connected')
  return res.json({ status: 'ok', database: 'mysql' })
}

export async function listBranches(req, res) {
  const [rows] = await db.query("SELECT branch_data FROM admin_branches ORDER BY (id = 'all') DESC, id")
  const allBranches = rows.map((row) => (
    typeof row.branch_data === 'string' ? JSON.parse(row.branch_data) : row.branch_data
  ))
  if (isBranchScoped(req.user)) {
    const scoped = allBranches.filter((branch) => String(branch.id) === req.user.branchId)
    return res.json({ branches: scoped.length ? scoped : allBranches })
  }
  return res.json({ branches: allBranches })
}

const PROTECTED_BRANCH_DEPENDENCY_CHECKS = [
  { table: 'students', label: 'students', sql: 'SELECT COUNT(*) AS cnt FROM students WHERE branch_id = ?' },
  { table: 'employees', label: 'employees', sql: 'SELECT COUNT(*) AS cnt FROM employees WHERE branch_id = ?' },
  { table: 'admission_records', label: 'admissions', sql: 'SELECT COUNT(*) AS cnt FROM admission_records WHERE branch_id = ?' },
  { table: 'parents', label: 'parents', sql: 'SELECT COUNT(*) AS cnt FROM parents WHERE branch_id = ?' },
  { table: 'users', label: 'portal user accounts', sql: "SELECT COUNT(*) AS cnt FROM users WHERE branch_id = ? AND role <> 'super_admin'" },
  { table: 'arabic_classes', label: 'Arabic classes', sql: 'SELECT COUNT(*) AS cnt FROM arabic_classes WHERE branch_id = ?' },
  { table: 'arabic_sections', label: 'Arabic sections', sql: 'SELECT COUNT(*) AS cnt FROM arabic_sections WHERE branch_id = ?' },
  { table: 'arabic_staff_assignments', label: 'Arabic staff assignments', sql: 'SELECT COUNT(*) AS cnt FROM arabic_staff_assignments WHERE branch_id = ?' },
  { table: 'arabic_student_allocations', label: 'Arabic student allocations', sql: 'SELECT COUNT(*) AS cnt FROM arabic_student_allocations WHERE branch_id = ?' },
]

async function findProtectedBranchDependencies(connection, branchId) {
  const [tableRows] = await connection.query(
    'SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()',
  )
  const existingTables = new Set(tableRows.map((row) => String(row.TABLE_NAME || '').toLowerCase()))
  const blockedBy = []

  for (const check of PROTECTED_BRANCH_DEPENDENCY_CHECKS) {
    if (!existingTables.has(check.table)) continue
    const [rows] = await connection.execute(check.sql, [branchId])
    if (Number(rows[0]?.cnt || 0) > 0) {
      blockedBy.push(check.label)
    }
  }
  return blockedBy
}

export async function replaceBranches(req, res) {
  const branches = req.body?.branches
  if (!Array.isArray(branches) || !branches.length || !branches.some((branch) => branch?.id === 'all')) {
    return res.status(400).json({ message: 'A branch list including All Branches is required.' })
  }
  const ids = new Set()
  const codes = new Set()
  const normalizedBranches = []
  for (const branch of branches) {
    const id = String(branch?.id || '').trim()
    const code = String(branch?.code || '').trim().toUpperCase()
    if (!id || id.length > 32 || !/^[a-zA-Z0-9_-]{1,32}$/.test(id) || !code || code.length > 32 || ids.has(id) || codes.has(code)) {
      return res.status(400).json({ message: 'Each branch needs a unique ID and branch code.' })
    }
    ids.add(id)
    codes.add(code)
    normalizedBranches.push({ ...branch, id, code })
  }

  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()

    const [existingRows] = await connection.query('SELECT id, code FROM admin_branches FOR UPDATE')
    const existingById = new Map(existingRows.map((row) => [String(row.id), row]))
    const removedIds = existingRows
      .map((row) => String(row.id))
      .filter((id) => id !== 'all' && !ids.has(id))

    for (const removedId of removedIds) {
      const deps = await findProtectedBranchDependencies(connection, removedId)
      if (deps.length > 0) {
        await connection.rollback()
        return res.status(409).json({
          message: `Cannot delete branch "${removedId}" because it still has ${deps.join(', ')} assigned to it.`,
        })
      }
    }

    for (const removedId of removedIds) {
      await connection.execute('DELETE FROM admin_branches WHERE id = ?', [removedId])
    }

    // Two-phase code update avoids unique key collisions if two existing branches swap codes.
    for (const savedBranch of normalizedBranches) {
      if (existingById.has(savedBranch.id)) {
        const tempCode = `__TMP_${savedBranch.id}`.slice(0, 32)
        await connection.execute('UPDATE admin_branches SET code = ? WHERE id = ?', [tempCode, savedBranch.id])
      }
    }

    for (const savedBranch of normalizedBranches) {
      const serialized = JSON.stringify(savedBranch)
      if (existingById.has(savedBranch.id)) {
        await connection.execute(
          'UPDATE admin_branches SET code = ?, branch_data = ? WHERE id = ?',
          [savedBranch.code, serialized, savedBranch.id],
        )
      } else {
        await connection.execute(
          'INSERT INTO admin_branches (id, code, branch_data) VALUES (?, ?, ?)',
          [savedBranch.id, savedBranch.code, serialized],
        )
      }
    }

    await connection.commit()
    return res.json({ branches: normalizedBranches })
  } catch (error) {
    await connection.rollback()
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        message: 'Cannot delete this branch because other campus records depend on it.',
      })
    }
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'A branch with this ID or code already exists.',
      })
    }
    throw error
  } finally {
    connection.release()
  }
}

export async function getInventory(req, res) {
  let branch = inventoryBranch(req.query.branch)
  if (!branch) return res.status(400).json({ message: 'Invalid branch.' })
  if (isBranchScoped(req.user)) {
    if (branch !== 'all' && branch !== req.user.branchId) {
      return res.status(403).json({ message: 'You do not have permission to view inventory for another campus.' })
    }
    branch = req.user.branchId
  }

  const [rows] = branch === 'all'
    ? await db.query('SELECT branch_id, collection_name, record_id, record_data FROM inventory_records ORDER BY created_at DESC')
    : await db.execute(
      "SELECT branch_id, collection_name, record_id, record_data FROM inventory_records WHERE branch_id IN ('all', ?) ORDER BY (branch_id = 'all') DESC, created_at DESC",
      [branch],
    )
  const inventory = Object.fromEntries(INVENTORY_COLLECTIONS.map((name) => [name, []]))
  const recordsByCollection = new Map(INVENTORY_COLLECTIONS.map((name) => [name, new Map()]))
  for (const row of rows) {
    recordsByCollection.get(row.collection_name).set(row.record_id, {
      ...parseInventoryRecord(row),
      branchId: row.branch_id,
    })
  }
  for (const name of INVENTORY_COLLECTIONS) inventory[name] = [...recordsByCollection.get(name).values()]
  return res.json({ inventory })
}

export async function createInventoryItem(req, res) {
  const collection = inventoryCollection(req.params.collection)
  const branch = inventoryBranch(req.query.branch)
  const record = req.body
  const id = String(record?.id || '')
  if (!collection || !branch) return res.status(400).json({ message: 'Invalid inventory collection or branch.' })
  if (isBranchScoped(req.user) && branch !== req.user.branchId) {
    return res.status(403).json({ message: 'You can only manage inventory in your assigned campus.' })
  }
  if (!record || typeof record !== 'object' || Array.isArray(record) || !/^[a-zA-Z0-9_-]{1,80}$/.test(id)) {
    return res.status(400).json({ message: 'A valid inventory record ID is required.' })
  }
  if (!hasRequiredInventoryFields(collection, record)) {
    return res.status(400).json({ message: 'Complete the required inventory fields before saving.' })
  }
  try {
    await run(
      'INSERT INTO inventory_records (branch_id, collection_name, record_id, record_data) VALUES (?, ?, ?, ?)',
      [branch, collection, id, JSON.stringify(record)],
    )
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'An inventory record with this ID already exists.' })
    throw error
  }
  return res.status(201).json({ item: { ...record, branchId: branch } })
}

export async function updateInventoryItem(req, res) {
  const collection = inventoryCollection(req.params.collection)
  const branch = inventoryBranch(req.query.branch)
  const id = String(req.params.id || '')
  const record = req.body
  if (!collection || !branch || !/^[a-zA-Z0-9_-]{1,80}$/.test(id)) {
    return res.status(400).json({ message: 'Invalid inventory record.' })
  }
  if (isBranchScoped(req.user) && branch !== req.user.branchId) {
    return res.status(403).json({ message: 'You can only manage inventory in your assigned campus.' })
  }
  if (!record || typeof record !== 'object' || Array.isArray(record) || String(record.id) !== id) {
    return res.status(400).json({ message: 'The updated record must keep its ID.' })
  }
  if (!hasRequiredInventoryFields(collection, record)) {
    return res.status(400).json({ message: 'Complete the required inventory fields before saving.' })
  }
  const recordData = Object.fromEntries(Object.entries(record).filter(([key]) => key !== 'branchId'))
  const result = await run(
    'UPDATE inventory_records SET record_data = ? WHERE branch_id = ? AND collection_name = ? AND record_id = ?',
    [JSON.stringify(recordData), branch, collection, id],
  )
  if (!result.affectedRows) return res.status(404).json({ message: 'Inventory record not found.' })
  return res.json({ item: { ...recordData, branchId: branch } })
}

export async function removeInventoryItem(req, res) {
  const collection = inventoryCollection(req.params.collection)
  const branch = inventoryBranch(req.query.branch)
  const id = String(req.params.id || '')
  if (!collection || !branch || !/^[a-zA-Z0-9_-]{1,80}$/.test(id)) {
    return res.status(400).json({ message: 'Invalid inventory record.' })
  }
  if (isBranchScoped(req.user) && branch !== req.user.branchId) {
    return res.status(403).json({ message: 'You can only manage inventory in your assigned campus.' })
  }
  const result = await run(
    'DELETE FROM inventory_records WHERE branch_id = ? AND collection_name = ? AND record_id = ?',
    [branch, collection, id],
  )
  if (!result.affectedRows) return res.status(404).json({ message: 'Inventory record not found.' })
  return res.status(204).end()
}
