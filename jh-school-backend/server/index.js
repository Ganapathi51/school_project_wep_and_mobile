import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { db } from './db.js'
import { ensureSchemaAndSeed } from './db/init.js'
import apiRouter from './routes/index.js'
import { dispatchDueSchoolDocumentReminders } from './utils/documentReminders.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
app.set('trust proxy', 1)
const host = process.env.API_HOST || '0.0.0.0'
const port = Number(process.env.PORT || process.env.API_PORT || 3001)

const allowedCorsOrigins = String(process.env.CORS_ORIGINS || '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean)

app.disable('x-powered-by')
app.use((req, res, next) => {
  const origin = req.headers.origin
  if (origin) {
    const allowed = allowedCorsOrigins.length === 0 || allowedCorsOrigins.includes(origin)
    if (allowed) {
      res.setHeader('Access-Control-Allow-Origin', origin)
      res.setHeader('Vary', 'Origin')
      res.setHeader('Access-Control-Allow-Credentials', 'true')
    }
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  if (req.method === 'OPTIONS') return res.status(204).end()
  return next()
})
app.use(express.json({ limit: '16mb' }))

app.use('/api', apiRouter)
app.use('/api/*', (_req, res) => {
  res.status(404).json({ message: 'API route not found.' })
})

const frontendDistCandidates = [
  process.env.FRONTEND_DIST_DIR,
  path.resolve(__dirname, '../public'),
  path.resolve(__dirname, '../../jh-school-frontend/dist'),
].filter(Boolean)

const frontendDistDir =
  process.env.SERVE_FRONTEND !== 'false'
    ? frontendDistCandidates.find((dir) => fs.existsSync(path.join(dir, 'index.html')))
    : null

if (frontendDistDir) {
  app.use(
    express.static(frontendDistDir, {
      maxAge: '1d',
      index: 'index.html',
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.html')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate')
        }
      },
    }),
  )
  app.get('*', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate')
    res.sendFile(path.join(frontendDistDir, 'index.html'))
  })
} else {
  app.get('/', (_req, res) => {
    res.json({ status: 'ok', service: 'jh-school-backend', health: '/api/health' })
  })
}

app.use((error, _req, res, _next) => {
  console.error(error)
  res.status(500).json({ message: 'Server error. Please try again.' })
})

try {
  await ensureSchemaAndSeed()
  await dispatchDueSchoolDocumentReminders().catch((err) => {
    console.warn('[documents] initial reminder check warning:', err.message)
  })
  const docReminderTimer = setInterval(() => {
    dispatchDueSchoolDocumentReminders().catch(() => {})
  }, 6 * 60 * 60 * 1000)
  docReminderTimer.unref()
  app.listen(port, host, () => {
    console.log(`JH School API listening at http://${host}:${port}`)
    console.log(`MySQL database: ${process.env.DB_NAME || 'jh_school'} on ${process.env.DB_HOST || '127.0.0.1'}:${process.env.DB_PORT || 3306}`)
    if (frontendDistDir) {
      console.log(`Serving production frontend from ${frontendDistDir}`)
    }
  })
} catch (error) {
  console.error(`Could not start the MySQL backend: ${error.message}`)
  process.exitCode = 1
  await db.end()
}
