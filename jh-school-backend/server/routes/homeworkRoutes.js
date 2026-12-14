import { Router } from 'express'
import * as homeworkController from '../controllers/homeworkController.js'
import { asyncRoute, requireAuth, requireRole, requireWriteRole } from '../middleware/auth.js'

const router = Router()

router.use('/homework', requireAuth, requireRole('super_admin', 'admin', 'teacher', 'student'))

router.get('/homework/bootstrap', asyncRoute(homeworkController.bootstrap))
router.put('/homework/state', requireWriteRole('teacher'), asyncRoute(homeworkController.saveState))
router.post('/homework', requireWriteRole('teacher'), asyncRoute(homeworkController.createAssignment))
router.put('/homework/:id', requireWriteRole('teacher'), asyncRoute(homeworkController.updateAssignment))
router.delete('/homework/:id', requireWriteRole('teacher'), asyncRoute(homeworkController.removeAssignment))
router.post('/homework/:id/submit', asyncRoute(homeworkController.submitHomework))

export default router
