import { Router } from 'express'
import * as dailyActivitiesController from '../controllers/dailyActivitiesController.js'
import { asyncRoute, requireAccess, requireAuth, requireWriteAccess } from '../middleware/auth.js'

const router = Router()

router.use('/daily-activities', requireAuth, requireAccess('daily_activities', 'super_admin', 'admin', 'teacher', 'student'), requireWriteAccess('daily_activities', 'super_admin', 'admin', 'teacher'))

router.get('/daily-activities/bootstrap', asyncRoute(dailyActivitiesController.bootstrap))
router.get('/daily-activities/report', asyncRoute(dailyActivitiesController.dailyReport))
router.get('/daily-activities/monthly-report', asyncRoute(dailyActivitiesController.monthlyReport))
router.put('/daily-activities/state', asyncRoute(dailyActivitiesController.saveState))

export default router
