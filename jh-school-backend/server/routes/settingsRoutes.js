import { Router } from 'express'
import * as settingsController from '../controllers/settingsController.js'
import { asyncRoute, requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

router.use('/settings', requireAuth, requireRole('super_admin'))

router.get('/settings/bootstrap', asyncRoute(settingsController.bootstrap))
router.put('/settings/collections', asyncRoute(settingsController.saveCollections))

export default router
