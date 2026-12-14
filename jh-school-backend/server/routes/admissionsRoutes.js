import { Router } from 'express'
import * as admissionsController from '../controllers/admissionsController.js'
import { asyncRoute, requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

// Public online admission metadata & submission
router.get('/admissions/public-options', asyncRoute(admissionsController.getPublicAcademicOptions))
router.post('/admissions/online', asyncRoute(admissionsController.submitOnlineAdmission))

// Protected admission management routes
router.get('/admission-options', requireAuth, requireRole('super_admin', 'admin'), asyncRoute(admissionsController.getAdmissionOptions))
router.put('/admission-options', requireAuth, requireRole('super_admin', 'admin'), asyncRoute(admissionsController.saveAdmissionOptions))
router.get('/admissions', requireAuth, requireRole('super_admin', 'admin'), asyncRoute(admissionsController.listAdmissions))
router.post('/admissions', requireAuth, requireRole('super_admin', 'admin'), asyncRoute(admissionsController.createAdmission))
router.post('/admissions/bulk', requireAuth, requireRole('super_admin', 'admin'), asyncRoute(admissionsController.bulkAdmissions))
router.put('/admissions/:id', requireAuth, requireRole('super_admin', 'admin'), asyncRoute(admissionsController.updateAdmission))
router.delete('/admissions/:id', requireAuth, requireRole('super_admin', 'admin'), asyncRoute(admissionsController.removeAdmission))

router.get('/admission-categories', requireAuth, requireRole('super_admin', 'admin'), asyncRoute(admissionsController.listCategories))
router.post('/admission-categories', requireAuth, requireRole('super_admin', 'admin'), asyncRoute(admissionsController.createCategory))
router.put('/admission-categories/:id', requireAuth, requireRole('super_admin', 'admin'), asyncRoute(admissionsController.updateCategory))
router.delete('/admission-categories/:id', requireAuth, requireRole('super_admin', 'admin'), asyncRoute(admissionsController.removeCategory))

export default router
