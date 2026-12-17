import { Router } from 'express'
import * as employeesController from '../controllers/employeesController.js'
import { asyncRoute, requireAccess, requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

router.get('/employees/me', requireAuth, requireRole('super_admin', 'admin', 'teacher', 'arabic_staff'), asyncRoute(employeesController.getMe))

router.use('/employees', requireAuth, requireAccess('employee', 'super_admin', 'admin'))
router.use('/employee-departments', requireAuth, requireAccess('employee', 'super_admin', 'admin'))
router.use('/employee-designations', requireAuth, requireAccess('employee', 'super_admin', 'admin'))

router.get('/employees/bootstrap', asyncRoute(employeesController.bootstrap))
router.post('/employees', asyncRoute(employeesController.createEmployee))
router.post('/employees/account-status', asyncRoute(employeesController.updateAccountStatus))
router.put('/employees/:id', asyncRoute(employeesController.updateEmployee))
router.delete('/employees/:id', asyncRoute(employeesController.removeEmployee))

router.post('/employee-departments', asyncRoute(employeesController.createDepartment))
router.put('/employee-departments/:id', asyncRoute(employeesController.updateDepartment))
router.delete('/employee-departments/:id', asyncRoute(employeesController.removeDepartment))

router.post('/employee-designations', asyncRoute(employeesController.createDesignation))
router.put('/employee-designations/:id', asyncRoute(employeesController.updateDesignation))
router.delete('/employee-designations/:id', asyncRoute(employeesController.removeDesignation))

export default router
