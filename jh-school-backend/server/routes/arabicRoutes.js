import { Router } from 'express'
import * as arabicController from '../controllers/arabicController.js'
import { asyncRoute, requireAccess, requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

router.use('/arabic', requireAuth, requireAccess('arabic', 'super_admin', 'admin', 'arabic_staff'))

router.get('/arabic/dashboard', asyncRoute(arabicController.dashboard))

router.get('/arabic/classes', asyncRoute(arabicController.listClasses))
router.post('/arabic/classes', requireRole('super_admin', 'admin'), asyncRoute(arabicController.createClass))
router.put('/arabic/classes/:id', requireRole('super_admin', 'admin'), asyncRoute(arabicController.updateClass))
router.delete('/arabic/classes/:id', requireRole('super_admin', 'admin'), asyncRoute(arabicController.deleteClass))

router.get('/arabic/sections', asyncRoute(arabicController.listSections))
router.post('/arabic/sections', requireRole('super_admin', 'admin'), asyncRoute(arabicController.createSection))
router.put('/arabic/sections/:id', requireRole('super_admin', 'admin'), asyncRoute(arabicController.updateSection))
router.delete('/arabic/sections/:id', requireRole('super_admin', 'admin'), asyncRoute(arabicController.deleteSection))

router.get('/arabic/staff', requireRole('super_admin', 'admin'), asyncRoute(arabicController.listStaff))
router.get('/arabic/staff-assignments', asyncRoute(arabicController.listStaffAssignments))
router.post('/arabic/staff-assignments', requireRole('super_admin', 'admin'), asyncRoute(arabicController.createStaffAssignment))
router.put('/arabic/staff-assignments/:id', requireRole('super_admin', 'admin'), asyncRoute(arabicController.updateStaffAssignment))
router.delete('/arabic/staff-assignments/:id', requireRole('super_admin', 'admin'), asyncRoute(arabicController.deleteStaffAssignment))

router.get('/arabic/students', asyncRoute(arabicController.listAllocations))
router.get('/arabic/available-students', asyncRoute(arabicController.availableStudents))
router.get('/arabic/sections/:id/students', asyncRoute(arabicController.sectionStudents))
router.post('/arabic/allocations', asyncRoute(arabicController.createAllocations))
router.put('/arabic/allocations/:id/reassign', asyncRoute(arabicController.reassignAllocation))
router.put('/arabic/allocations/:id/deactivate', asyncRoute(arabicController.deactivateAllocation))

router.get('/arabic/history', asyncRoute(arabicController.listHistory))
router.get('/arabic/students/:id/history', asyncRoute(arabicController.listHistory))

export default router
