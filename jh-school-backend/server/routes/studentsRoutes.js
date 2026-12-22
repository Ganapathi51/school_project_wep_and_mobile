import { Router } from 'express'
import * as studentsController from '../controllers/studentsController.js'
import { asyncRoute, requireAccess, requireAuth, requireRole, requireWriteRole } from '../middleware/auth.js'

const router = Router()

router.get(
  '/students/:id/details',
  requireAuth,
  requireRole('super_admin', 'admin', 'teacher', 'arabic_staff', 'student'),
  asyncRoute(studentsController.getFullDetails),
)

router.use('/students', requireAuth, requireAccess('students', 'super_admin', 'admin', 'teacher', 'student'), requireWriteRole('super_admin', 'admin'))

router.get('/students', asyncRoute(studentsController.list))
router.get('/students/academic-options', asyncRoute(studentsController.academicOptions))
router.post('/students/bulk-status', asyncRoute(studentsController.bulkUpdateStatus))
router.post('/students/bulk-promote', asyncRoute(studentsController.bulkPromote))
router.post('/students/bulk-import', asyncRoute(studentsController.bulkImport))
router.get('/students/:id', asyncRoute(studentsController.getById))
router.post('/students', asyncRoute(studentsController.create))
router.put('/students/:id', asyncRoute(studentsController.update))
router.delete('/students/:id', asyncRoute(studentsController.remove))

export default router
