import { Router } from 'express'
import * as accountingController from '../controllers/accountingController.js'
import { asyncRoute, requireAccess, requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

router.get(
  '/student-accounting/my-fees',
  requireAuth,
  requireRole('super_admin', 'admin', 'student'),
  asyncRoute(accountingController.myFees),
)

router.use('/student-accounting', requireAuth, requireAccess('student_accounting', 'super_admin', 'admin'))
router.use('/office-accounting', requireAuth, requireAccess('office_accounting', 'super_admin', 'admin'))

router.get('/student-accounting/bootstrap', asyncRoute(accountingController.saBootstrap))
router.put('/student-accounting/collections', asyncRoute(accountingController.saveSaCollections))

router.get('/office-accounting/bootstrap', asyncRoute(accountingController.oaBootstrap))
router.put('/office-accounting/collections', asyncRoute(accountingController.saveOaCollections))

export default router
