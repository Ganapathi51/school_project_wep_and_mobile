import { Router } from 'express'
import * as homeworkController from '../controllers/homeworkController.js'
import { asyncRoute, requireAccess, requireAuth, requireWriteAccess } from '../middleware/auth.js'

const router = Router()

router.use('/homework', requireAuth, requireAccess('homework', 'super_admin', 'admin', 'teacher', 'student'))

router.get('/homework/bootstrap', asyncRoute(homeworkController.bootstrap))
router.put('/homework/state', requireWriteAccess('homework', 'super_admin', 'admin', 'teacher'), asyncRoute(homeworkController.saveState))
router.post('/homework', requireWriteAccess('homework', 'super_admin', 'admin', 'teacher'), asyncRoute(homeworkController.createAssignment))
router.put('/homework/:id', requireWriteAccess('homework', 'super_admin', 'admin', 'teacher'), asyncRoute(homeworkController.updateAssignment))
router.delete('/homework/:id', requireWriteAccess('homework', 'super_admin', 'admin', 'teacher'), asyncRoute(homeworkController.removeAssignment))
router.post('/homework/:id/submit', asyncRoute(homeworkController.submitHomework))

export default router
