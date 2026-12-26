import { Router } from 'express'
import * as examController from '../controllers/examController.js'
import { asyncRoute, requireAccess, requireAuth, requireRole, requireWriteAccess } from '../middleware/auth.js'

const router = Router()

router.use('/exam', requireAuth, requireAccess('exams', 'super_admin', 'admin', 'teacher', 'student'), requireWriteAccess('exams', 'super_admin', 'admin', 'teacher'))
router.use('/online-exam', requireAuth, requireAccess('online_exam', 'super_admin', 'admin', 'teacher', 'student'), requireWriteAccess('online_exam', 'super_admin', 'admin', 'teacher'))

router.get('/exam/bootstrap', asyncRoute(examController.examBootstrap))
router.put('/exam/report-cards/publish', requireRole('super_admin', 'admin'), asyncRoute(examController.publishReportCards))
router.put('/exam/state', asyncRoute(examController.saveExamState))
router.post('/exam/marks', asyncRoute(examController.createMarkEntry))
router.post('/exam/marks/bulk', asyncRoute(examController.bulkCreateMarkEntries))
router.put('/exam/marks/:id', requireRole('super_admin', 'admin'), asyncRoute(examController.updateMarkEntry))
router.delete('/exam/marks/:id', requireRole('super_admin', 'admin'), asyncRoute(examController.deleteMarkEntry))

router.get('/online-exam/bootstrap', asyncRoute(examController.onlineExamBootstrap))
router.put('/online-exam/state', asyncRoute(examController.saveOnlineExamState))

export default router
