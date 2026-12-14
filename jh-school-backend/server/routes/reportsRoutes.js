import { Router } from 'express'
import * as reportsController from '../controllers/reportsController.js'
import { asyncRoute, requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

router.get('/reports/summary', requireAuth, requireRole('super_admin', 'admin'), asyncRoute(reportsController.getSummary))

export default router
