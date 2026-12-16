import { Router } from 'express'
import { ROLES } from '../auth/roles.js'
import * as incidentsController from '../controllers/incidentsController.js'
import { asyncRoute, requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

router.get(
  '/incidents/bootstrap',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.ARABIC_STAFF, ROLES.STUDENT),
  asyncRoute(incidentsController.bootstrap),
)

router.post(
  '/incidents',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.ARABIC_STAFF),
  asyncRoute(incidentsController.createIncident),
)

router.post(
  '/incidents/:id/review',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  asyncRoute(incidentsController.reviewIncident),
)

router.delete(
  '/incidents/:id',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.ARABIC_STAFF),
  asyncRoute(incidentsController.removeIncident),
)

export default router
