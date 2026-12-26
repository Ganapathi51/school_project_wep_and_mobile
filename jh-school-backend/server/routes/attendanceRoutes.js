import { Router } from 'express'
import * as attendanceController from '../controllers/attendanceController.js'
import { asyncRoute, requireAccess, requireAuth, requireRole, requireWriteAccess } from '../middleware/auth.js'

const router = Router()

router.use('/attendance', requireAuth, requireAccess('attendance', 'super_admin', 'admin', 'teacher', 'student'), requireWriteAccess('attendance', 'super_admin', 'admin', 'teacher'))
router.use('/qr-attendance', requireAuth, requireAccess('qr_attendance', 'super_admin', 'admin', 'teacher', 'student'), requireWriteAccess('qr_attendance', 'super_admin', 'admin', 'teacher'))

router.get('/attendance/bootstrap', asyncRoute(attendanceController.attendanceBootstrap))
router.get('/attendance/window-status', asyncRoute(attendanceController.getWindowStatus))
router.get('/attendance/approvals', asyncRoute(attendanceController.listAttendanceApprovals))
router.put('/attendance/approvals/:id/review', requireRole('super_admin', 'admin'), asyncRoute(attendanceController.reviewAttendanceApproval))
router.get('/attendance/records', asyncRoute(attendanceController.getAttendanceRecords))
router.get('/attendance/my-summary', asyncRoute(attendanceController.mySummary))
router.get('/attendance/teacher-summary', asyncRoute(attendanceController.teacherSummary))
router.post('/attendance/mark-by-identifier', asyncRoute(attendanceController.markByIdentifier))
router.put('/attendance/records', asyncRoute(attendanceController.saveAttendanceRecords))

router.get('/qr-attendance/bootstrap', asyncRoute(attendanceController.qrBootstrap))
router.put('/qr-attendance/settings', requireRole('super_admin', 'admin'), asyncRoute(attendanceController.saveQrSettings))
router.get('/qr-attendance/records', asyncRoute(attendanceController.getQrRecords))
router.post('/qr-attendance/scan', asyncRoute(attendanceController.scanQr))
router.put('/qr-attendance/records', asyncRoute(attendanceController.saveQrRecords))

export default router
