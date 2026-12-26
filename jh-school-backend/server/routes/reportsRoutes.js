import { Router } from 'express'
import * as reportsController from '../controllers/reportsController.js'
import { asyncRoute, requireAccess, requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/reports/summary', requireAuth, requireAccess(['reports', 'dashboard', 'student_accounting', 'office_accounting'], 'super_admin', 'admin'), asyncRoute(reportsController.getSummary))
router.get('/reports/daily-fee-collection', requireAuth, requireAccess(['reports', 'dashboard', 'student_accounting', 'office_accounting'], 'super_admin', 'admin'), asyncRoute(reportsController.getDailyFeeCollection))

export default router
