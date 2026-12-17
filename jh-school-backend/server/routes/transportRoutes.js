import { Router } from 'express'
import * as transportController from '../controllers/transportController.js'
import { asyncRoute, requireAccess, requireAuth, requireRole, requireWriteRole } from '../middleware/auth.js'

const router = Router()

router.get('/transport/my-status', requireAuth, asyncRoute(transportController.myTransportStatus))
router.put(
  '/transport/student-control',
  requireAuth,
  requireRole('super_admin', 'admin'),
  asyncRoute(transportController.setStudentTransportControl),
)

router.use('/transport', requireAuth, requireAccess('supervision', 'super_admin', 'admin', 'teacher'), requireWriteRole('super_admin', 'admin'))

router.get('/transport/bootstrap', asyncRoute(transportController.bootstrap))
router.put('/transport/state', asyncRoute(transportController.saveState))

export default router
