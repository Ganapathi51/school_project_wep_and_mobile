import 'dotenv/config'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { db } from '../db.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BACKUP_DIR = path.resolve(__dirname, '../../../backups')

function escapeSqlValue(value) {
  if (value === null || value === undefined) return 'NULL'
  if (typeof value === 'number' || typeof value === 'bigint') return String(value)
  if (typeof value === 'boolean') return value ? '1' : '0'
  if (value instanceof Date) {
    return `'${value.toISOString().slice(0, 19).replace('T', ' ')}'`
  }
  const str = typeof value === 'object' ? JSON.stringify(value) : String(value)
  return `'${str
    .replace(/\\/g, '\\\\')
    .replace(/\u0000/g, '\\0')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\x1a/g, '\\Z')
    .replace(/'/g, "\\'")}'`
}

async function main() {
  await fs.mkdir(BACKUP_DIR, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const outFile = path.join(BACKUP_DIR, `jh_school_backup_${stamp}.sql`)

  const [tables] = await db.query('SHOW TABLES')
  const tableNames = tables.map((row) => Object.values(row)[0])

  const chunks = [
    `-- JH School Management System Database Backup`,
    `-- Generated: ${new Date().toISOString()}`,
    `SET FOREIGN_KEY_CHECKS=0;`,
    `SET SQL_MODE="NO_AUTO_VALUE_ON_ZERO";`,
    '',
  ]

  for (const tbl of tableNames) {
    const [ddlRows] = await db.query(`SHOW CREATE TABLE \`${tbl}\``)
    const ddl = String(ddlRows[0]?.['Create Table'] || '').replace(/^CREATE TABLE `/, 'CREATE TABLE IF NOT EXISTS `')
    chunks.push(`-- Table: ${tbl}`)
    chunks.push(`${ddl};`)

    const [rows] = await db.query(`SELECT * FROM \`${tbl}\``)
    if (rows.length > 0) {
      const cols = Object.keys(rows[0]).map((c) => `\`${c}\``).join(', ')
      for (const row of rows) {
        const vals = Object.keys(rows[0]).map((k) => escapeSqlValue(row[k])).join(', ')
        chunks.push(`INSERT IGNORE INTO \`${tbl}\` (${cols}) VALUES (${vals});`)
      }
    }
    chunks.push('')
  }

  chunks.push('SET FOREIGN_KEY_CHECKS=1;')
  await fs.writeFile(outFile, chunks.join('\n'), 'utf8')
  console.log(`SQL backup written: ${outFile} (${tableNames.length} tables)`)
}

try {
  await main()
} finally {
  await db.end()
}
