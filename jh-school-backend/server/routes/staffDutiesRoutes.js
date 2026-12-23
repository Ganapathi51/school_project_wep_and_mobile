import { Router } from 'express'
import { ROLES } from '../auth/roles.js'
import * as staffDutiesController from '../controllers/staffDutiesController.js'
import { asyncRoute, requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

router.get(
  '/staff-duties/bootstrap',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.ARABIC_STAFF),
  asyncRoute(staffDutiesController.bootstrap),
)
router.put(
  '/staff-duties/feature',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN),
  asyncRoute(staffDutiesController.toggleFeature),
)
router.put(
  '/staff-duties/workbook/roster',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  asyncRoute(staffDutiesController.saveWorkbookRoster),
)
router.post(
  '/staff-duties/workbook/load-template',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  asyncRoute(staffDutiesController.loadWorkbookTemplate),
)
router.put(
  '/staff-duties/workbook/daily-log',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.ARABIC_STAFF),
  asyncRoute(staffDutiesController.updateWorkbookDailyLog),
)
router.post(
  '/staff-duties',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  asyncRoute(staffDutiesController.createDuty),
)
router.put(
  '/staff-duties/:id',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.ARABIC_STAFF),
  asyncRoute(staffDutiesController.updateDuty),
)
router.delete(
  '/staff-duties/:id',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  asyncRoute(staffDutiesController.removeDuty),
)

export default router
