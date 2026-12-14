import 'dotenv/config'
import { createUser, db, get, hashPassword, run } from './db.js'

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
const password = process.env.ADMIN_PASSWORD

if (!email || !password) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env before running npm run admin:create.')
  await db.end()
  process.exit(1)
}

try {
  const existing = await get('SELECT id FROM users WHERE email = ?', [email])
  if (existing) {
    const { hash, salt } = hashPassword(password)
    await run('UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?', [hash, salt, existing.id])
    console.log(`Password updated for ${email}.`)
  } else {
    await createUser(email, password)
    console.log(`Admin account created for ${email}.`)
  }
  if (email !== 'admin@localhost.local') {
    await run(`DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email = 'admin@localhost.local')`)
    await run(`DELETE FROM users WHERE email = 'admin@localhost.local'`)
    console.log('Removed the previous local demo admin account.')
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  await db.end()
}
