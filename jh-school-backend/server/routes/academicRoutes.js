import { Router } from 'express'
import * as academicController from '../controllers/academicController.js'
import { asyncRoute, requireAccess, requireAuth, requireWriteAccess } from '../middleware/auth.js'

const router = Router()

router.use('/academic', requireAuth, requireAccess('academic', 'super_admin', 'admin', 'teacher', 'student'), requireWriteAccess('academic', 'super_admin', 'admin', 'teacher'))

router.get('/academic/bootstrap', asyncRoute(academicController.bootstrap))
router.put('/academic/state', asyncRoute(academicController.saveState))
router.post('/academic/syllabus/import', asyncRoute(academicController.importSyllabusRows))
router.put('/academic/syllabus/integrations', asyncRoute(academicController.saveSyllabusIntegrations))

export default router
