import { Router } from 'express'
import { ROLES } from '../auth/roles.js'
import * as leaveController from '../controllers/leaveRequestsController.js'
import { asyncRoute, requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

router.get(
  '/leave-requests/bootstrap',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.ARABIC_STAFF, ROLES.STUDENT),
  asyncRoute(leaveController.bootstrap),
)

router.post(
  '/leave-requests',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.ARABIC_STAFF, ROLES.STUDENT),
  asyncRoute(leaveController.createLeaveRequest),
)

router.put(
  '/leave-requests/:id/review',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  asyncRoute(leaveController.reviewLeaveRequest),
)

router.delete(
  '/leave-requests/:id',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.ARABIC_STAFF, ROLES.STUDENT),
  asyncRoute(leaveController.removeLeaveRequest),
)

export default router
