import { Router } from 'express'
import * as attendanceController from '../controllers/attendanceController.js'
import { asyncRoute, requireAuth, requireRole, requireWriteRole } from '../middleware/auth.js'

const router = Router()

router.use('/attendance', requireAuth, requireRole('super_admin', 'admin', 'teacher', 'student'), requireWriteRole('super_admin', 'admin', 'teacher'))
router.use('/qr-attendance', requireAuth, requireRole('super_admin', 'admin', 'teacher', 'student'), requireWriteRole('super_admin', 'admin', 'teacher'))

router.get('/attendance/bootstrap', asyncRoute(attendanceController.attendanceBootstrap))
router.get('/attendance/records', asyncRoute(attendanceController.getAttendanceRecords))
router.get('/attendance/my-summary', asyncRoute(attendanceController.mySummary))
router.post('/attendance/mark-by-identifier', asyncRoute(attendanceController.markByIdentifier))
router.put('/attendance/records', asyncRoute(attendanceController.saveAttendanceRecords))

router.get('/qr-attendance/bootstrap', asyncRoute(attendanceController.qrBootstrap))
router.put('/qr-attendance/settings', requireRole('super_admin', 'admin'), asyncRoute(attendanceController.saveQrSettings))
router.get('/qr-attendance/records', asyncRoute(attendanceController.getQrRecords))
router.post('/qr-attendance/scan', asyncRoute(attendanceController.scanQr))
router.put('/qr-attendance/records', asyncRoute(attendanceController.saveQrRecords))

export default router
