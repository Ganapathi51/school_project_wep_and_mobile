import { Router } from 'express'
import { ROLES } from '../auth/roles.js'
import * as staffAdmissionsController from '../controllers/staffAdmissionsController.js'
import { asyncRoute, requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

router.use(
  '/staff-admissions',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN),
)

router.get('/staff-admissions/bootstrap', asyncRoute(staffAdmissionsController.bootstrap))
router.post('/staff-admissions', asyncRoute(staffAdmissionsController.createStaffAdmission))
router.put('/staff-admissions/:id', asyncRoute(staffAdmissionsController.updateStaffAdmission))
router.post('/staff-admissions/:id/review', asyncRoute(staffAdmissionsController.reviewStaffAdmission))
router.get('/staff-admissions/:id/documents/:docId/download', asyncRoute(staffAdmissionsController.downloadOnboardingDocument))
router.delete('/staff-admissions/:id', asyncRoute(staffAdmissionsController.removeStaffAdmission))

export default router
