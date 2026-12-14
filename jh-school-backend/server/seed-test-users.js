import 'dotenv/config'

function parsePasswordArg() {
  const arg = process.argv.find((item) => item.startsWith('--password='))
  return arg ? arg.slice('--password='.length) : process.env.TEST_USERS_PASSWORD || ''
}

if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to seed test accounts when NODE_ENV=production.')
  process.exit(1)
}

const testPassword = parsePasswordArg()
if (typeof testPassword !== 'string' || testPassword.length < 8) {
  console.error('Set TEST_USERS_PASSWORD in .env or pass --password=<min-8-chars> before running npm run seed:test-users.')
  process.exit(1)
}

const { createUser, db, get } = await import('./db.js')
const { ensureSchemaAndSeed } = await import('./db/init.js')
const { parseAdmissionData } = await import('./utils/helpers.js')

try {
  await ensureSchemaAndSeed()

  // Resolve valid active Teacher record from employees table
  const teacherRow =
    (await get("SELECT id, employee_id, branch_id, record_data FROM employees WHERE id = 'emp-3' LIMIT 1")) ||
    (await get("SELECT id, employee_id, branch_id, record_data FROM employees WHERE JSON_UNQUOTE(JSON_EXTRACT(record_data, '$.role')) = 'Teacher' LIMIT 1"))
  if (!teacherRow) {
    throw new Error('No teacher record found in employees table to link the Teacher test account.')
  }
  const teacherMeta = parseAdmissionData(teacherRow.record_data)

  // Resolve valid active Student record from students table
  const studentRow =
    (await get("SELECT id, admission_no, branch_id, record_data FROM students WHERE id = 'JH-2026-001' LIMIT 1")) ||
    (await get('SELECT id, admission_no, branch_id, record_data FROM students LIMIT 1'))
  if (!studentRow) {
    throw new Error('No student record found in students table to link the Student test account.')
  }
  const studentMeta = parseAdmissionData(studentRow.record_data)

  const protectedEmail = (process.env.ADMIN_EMAIL || 'jhadmin@gmail.com').trim().toLowerCase()

  const accounts = [
    {
      label: 'Admin 1',
      email: 'admin1@jhschool.local',
      role: 'admin',
      displayName: 'Admin 1 (JH School)',
      branchId: '1',
      employeeId: null,
      studentId: null,
    },
    {
      label: 'Admin 2',
      email: 'admin2@jhschool.local',
      role: 'admin',
      displayName: 'Admin 2 (IH Madarasa)',
      branchId: '2',
      employeeId: null,
      studentId: null,
    },
    {
      label: 'Admin 3',
      email: 'admin3@jhschool.local',
      role: 'admin',
      displayName: 'Admin 3 (RAHA)',
      branchId: '3',
      employeeId: null,
      studentId: null,
    },
    {
      label: 'Teacher',
      email: 'teacher@jhschool.local',
      role: 'teacher',
      displayName: `${teacherMeta?.name || 'Teacher'} (Teacher)`,
      branchId: String(teacherRow.branch_id || '1'),
      employeeId: teacherRow.id,
      studentId: null,
    },
    {
      label: 'Student',
      email: 'student@jhschool.local',
      role: 'student',
      displayName: `${studentMeta?.name || 'Student'} (Student)`,
      branchId: String(studentRow.branch_id || '1'),
      employeeId: null,
      studentId: studentRow.id,
    },
  ]

  const summary = []
  for (const acc of accounts) {
    if (acc.email === protectedEmail) {
      summary.push({ label: acc.label, email: acc.email, status: 'skipped (protected admin)' })
      continue
    }

    const existingByEmail = await get('SELECT id, email, role FROM users WHERE email = ?', [acc.email])
    if (existingByEmail) {
      summary.push({ label: acc.label, email: acc.email, role: existingByEmail.role, status: 'exists (password preserved)' })
      continue
    }

    if (acc.employeeId) {
      const existingByEmp = await get('SELECT id, email FROM users WHERE employee_id = ?', [acc.employeeId])
      if (existingByEmp) {
        summary.push({ label: acc.label, email: existingByEmp.email, status: 'skipped (teacher already linked)' })
        continue
      }
    }

    if (acc.studentId) {
      const existingByStu = await get('SELECT id, email FROM users WHERE student_id = ?', [acc.studentId])
      if (existingByStu) {
        summary.push({ label: acc.label, email: existingByStu.email, status: 'skipped (student already linked)' })
        continue
      }
    }

    await createUser(acc.email, testPassword, {
      role: acc.role,
      displayName: acc.displayName,
      branchId: acc.branchId,
      employeeId: acc.employeeId,
      studentId: acc.studentId,
    })
    summary.push({
      label: acc.label,
      email: acc.email,
      role: acc.role,
      branchId: acc.branchId,
      linkedRecord: acc.employeeId || acc.studentId || 'none',
      status: 'created',
    })
  }

  console.table(summary)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  await db.end()
}
