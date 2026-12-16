import { Router } from 'express'
import { ROLES } from '../auth/roles.js'
import * as propertyMaintenanceController from '../controllers/propertyMaintenanceController.js'
import { asyncRoute, requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

router.get(
  '/property-maintenance/bootstrap',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.ARABIC_STAFF),
  asyncRoute(propertyMaintenanceController.bootstrap),
)

router.post(
  '/property-maintenance',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.ARABIC_STAFF),
  asyncRoute(propertyMaintenanceController.createMaintenanceRequest),
)

router.put(
  '/property-maintenance/:id',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  asyncRoute(propertyMaintenanceController.updateMaintenanceWorkflow),
)

router.delete(
  '/property-maintenance/:id',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.ARABIC_STAFF),
  asyncRoute(propertyMaintenanceController.removeMaintenanceRequest),
)

export default router
