import crypto from 'node:crypto'
import mysql from 'mysql2/promise'

function resolveDbConfig() {
  const rawUrl = (process.env.DATABASE_URL || process.env.MYSQL_URL || '').trim()
  if (rawUrl) {
    const parsed = new URL(rawUrl)
    const dbName = parsed.pathname.replace(/^\/+/, '') || 'jh_school'
    const sslMode = (parsed.searchParams.get('ssl-mode') || parsed.searchParams.get('sslmode') || '').toLowerCase()
    const sslParam = (parsed.searchParams.get('ssl') || '').toLowerCase()
    const needsSsl =
      process.env.DB_SSL === 'true' ||
      sslMode === 'required' ||
      sslMode === 'verify_ca' ||
      sslMode === 'verify_identity' ||
      sslParam === 'true'
    return {
      host: parsed.hostname || '127.0.0.1',
      port: Number(parsed.port || 3306),
      user: decodeURIComponent(parsed.username || 'root'),
      password: decodeURIComponent(parsed.password || ''),
      database: dbName,
      ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
    }
  }
  return {
    host: process.env.DB_HOST || process.env.MYSQLHOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
    user: process.env.DB_USER || process.env.MYSQLUSER || 'root',
    password: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD || '',
    database: process.env.DB_NAME || process.env.MYSQLDATABASE || 'jh_school',
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
  }
}

const { host, port, user, password, database, ssl } = resolveDbConfig()

if (!/^[a-zA-Z0-9_-]+$/.test(database)) {
  throw new Error('DB_NAME may contain only letters, numbers, hyphens, and underscores.')
}

try {
  const bootstrap = await mysql.createConnection({ host, port, user, password, ...(ssl ? { ssl } : {}) })
  await bootstrap.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`)
  await bootstrap.end()
} catch {
  // Managed/shared MySQL hosts often pre-create the database and restrict CREATE DATABASE privileges.
}

export const db = mysql.createPool({
  host,
  port,
  user,
  password,
  database,
  ...(ssl ? { ssl } : {}),
  waitForConnections: true,
  connectionLimit: 5,
  charset: 'utf8mb4',
})

await db.query(`
  CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(254) NOT NULL UNIQUE,
    password_hash CHAR(128) NOT NULL,
    password_salt CHAR(32) NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'admin',
    display_name VARCHAR(120) NULL,
    branch_id VARCHAR(32) NULL DEFAULT 'all',
    employee_id VARCHAR(80) NULL,
    student_id VARCHAR(80) NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB
`)

async function ensureUsersSchema() {
  const [cols] = await db.query('SHOW COLUMNS FROM users')
  const colNames = new Set(cols.map((c) => c.Field))
  const additions = [
    ['display_name', 'VARCHAR(120) NULL'],
    ['branch_id', "VARCHAR(32) NULL DEFAULT 'all'"],
    ['employee_id', 'VARCHAR(80) NULL'],
    ['student_id', 'VARCHAR(80) NULL'],
    ['is_active', 'TINYINT(1) NOT NULL DEFAULT 1'],
    ['allowed_modules', 'JSON NULL'],
  ]
  for (const [col, def] of additions) {
    if (!colNames.has(col)) {
      await db.query(`ALTER TABLE users ADD COLUMN ${col} ${def}`)
    }
  }
  const [indexes] = await db.query('SHOW INDEX FROM users')
  const indexNames = new Set(indexes.map((i) => i.Key_name))
  if (!indexNames.has('users_employee_uq')) {
    await db.query('ALTER TABLE users ADD UNIQUE INDEX users_employee_uq (employee_id)')
  }
  if (!indexNames.has('users_student_uq')) {
    await db.query('ALTER TABLE users ADD UNIQUE INDEX users_student_uq (student_id)')
  }
}

await ensureUsersSchema()

await db.query(`
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash CHAR(64) NOT NULL PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    expires_at BIGINT UNSIGNED NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX sessions_expiry_idx (expires_at),
    CONSTRAINT sessions_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB
`)

export async function get(sql, params = []) {
  const [rows] = await db.execute(sql, params)
  return rows[0]
}

export async function run(sql, params = []) {
  const [result] = await db.execute(sql, params)
  return result
}

export function hashPassword(value, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(value, salt, 64).toString('hex')
  return { hash, salt }
}

const VALID_ROLES = new Set(['super_admin', 'admin', 'teacher', 'arabic_staff', 'student'])

export async function createUser(email, value, options = {}) {
  const normalizedEmail = String(email || '').trim().toLowerCase()
  if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
    throw new Error('Enter a valid email address.')
  }
  if (typeof value !== 'string' || value.length < 8) {
    throw new Error('Password must be at least 8 characters long.')
  }
  const role = String(options.role || 'admin').trim().toLowerCase()
  if (!VALID_ROLES.has(role)) {
    throw new Error(`Invalid user role: ${role}`)
  }
  const displayName = options.displayName ? String(options.displayName).trim().slice(0, 120) : null
  const branchId = options.branchId ? String(options.branchId).trim().slice(0, 32) : 'all'
  const employeeId = options.employeeId ? String(options.employeeId).trim().slice(0, 80) : null
  const studentId = options.studentId ? String(options.studentId).trim().slice(0, 80) : null
  const isActive = options.isActive === false || options.isActive === 0 ? 0 : 1
  const allowedModules = Array.isArray(options.allowedModules)
    ? JSON.stringify(options.allowedModules)
    : null

  const { hash, salt } = hashPassword(value)
  return run(
    'INSERT INTO users (email, password_hash, password_salt, role, display_name, branch_id, employee_id, student_id, is_active, allowed_modules) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [normalizedEmail, hash, salt, role, displayName, branchId, employeeId, studentId, isActive, allowedModules],
  )
}

export async function ensureInitialAdmin() {
  const result = await get('SELECT COUNT(*) AS count FROM users')
  if (Number(result.count) > 0) return

  const email = process.env.ADMIN_EMAIL
  const value = process.env.ADMIN_PASSWORD
  if (!email || !value) {
    throw new Error('No admin account exists. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env, then restart.')
  }
  await createUser(email, value, { role: 'super_admin', displayName: 'Super Admin', branchId: 'all' })
  console.log(`Initial admin account created for ${email}; password stored as a hash in MySQL.`)
}
