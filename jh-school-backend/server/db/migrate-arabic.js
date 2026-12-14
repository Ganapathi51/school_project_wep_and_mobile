import 'dotenv/config'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { db } from '../db.js'
import { createArabicTables } from './init.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BACKUP_DIR = path.resolve(__dirname, '../../../backups')

const ARABIC_TABLES = [
  'arabic_classes',
  'arabic_sections',
  'arabic_staff_assignments',
  'arabic_student_allocations',
  'arabic_allocation_history',
]

async function backupDatabase() {
  await fs.mkdir(BACKUP_DIR, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const backupFile = path.join(BACKUP_DIR, `jh_school_pre_arabic_${stamp}.json`)

  const [tables] = await db.query('SHOW TABLES')
  const tableNames = tables.map((row) => Object.values(row)[0])
  const dump = {
    createdAt: new Date().toISOString(),
    database: process.env.DB_NAME || 'jh_school',
    tables: {},
  }

  for (const tbl of tableNames) {
    const [createRows] = await db.query(`SHOW CREATE TABLE \`${tbl}\``)
    const [rows] = await db.query(`SELECT * FROM \`${tbl}\``)
    dump.tables[tbl] = {
      ddl: createRows[0]?.['Create Table'] || '',
      rowCount: rows.length,
      rows,
    }
  }

  await fs.writeFile(backupFile, JSON.stringify(dump, null, 2), 'utf8')
  return { backupFile, tableCount: tableNames.length }
}

async function main() {
  const [verRows] = await db.query('SELECT VERSION() AS version')
  const [engineRows] = await db.query("SHOW ENGINES")
  const inno = engineRows.find((e) => e.Engine === 'InnoDB')
  console.log('MariaDB version:', verRows[0]?.version, '| InnoDB:', inno?.Support)

  const backup = await backupDatabase()
  console.log(`Backup written: ${backup.backupFile} (${backup.tableCount} tables)`)

  await createArabicTables(db)

  const [fkRows] = await db.query(
    `
      SELECT TABLE_NAME, CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
      FROM information_schema.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME IN (?, ?, ?, ?, ?)
        AND REFERENCED_TABLE_NAME IS NOT NULL
      ORDER BY TABLE_NAME, CONSTRAINT_NAME
    `,
    ARABIC_TABLES,
  )

  const [idxRows] = await db.query(
    `
      SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX) AS cols
      FROM information_schema.STATISTICS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME IN (?, ?, ?, ?, ?)
      GROUP BY TABLE_NAME, INDEX_NAME, NON_UNIQUE
      ORDER BY TABLE_NAME, INDEX_NAME
    `,
    ARABIC_TABLES,
  )

  console.log(`Created/verified ${ARABIC_TABLES.length} Arabic tables.`)
  console.log(`Foreign keys verified: ${fkRows.length}`)
  console.log(`Indexes verified: ${idxRows.length}`)
  for (const fk of fkRows) {
    console.log(`  FK: ${fk.TABLE_NAME}.${fk.COLUMN_NAME} -> ${fk.REFERENCED_TABLE_NAME}.${fk.REFERENCED_COLUMN_NAME} (${fk.CONSTRAINT_NAME})`)
  }
  for (const idx of idxRows) {
    console.log(`  IDX: ${idx.TABLE_NAME}.${idx.INDEX_NAME} (${idx.NON_UNIQUE === 0 ? 'UNIQUE' : 'INDEX'}) [${idx.cols}]`)
  }
}

try {
  await main()
} finally {
  await db.end()
}
