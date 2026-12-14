import { Router } from 'express'
import * as academicController from '../controllers/academicController.js'
import { asyncRoute, requireAuth, requireRole, requireWriteRole } from '../middleware/auth.js'

const router = Router()

router.use('/academic', requireAuth, requireRole('super_admin', 'admin', 'teacher', 'student'), requireWriteRole('super_admin', 'admin', 'teacher'))

router.get('/academic/bootstrap', asyncRoute(academicController.bootstrap))
router.put('/academic/state', asyncRoute(academicController.saveState))
router.post('/academic/syllabus/import', asyncRoute(academicController.importSyllabusRows))
router.put('/academic/syllabus/integrations', asyncRoute(academicController.saveSyllabusIntegrations))

export default router
