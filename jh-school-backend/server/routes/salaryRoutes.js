import { Router } from 'express'
import { ROLES } from '../auth/roles.js'
import * as salaryController from '../controllers/salaryController.js'
import { asyncRoute, requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

router.get(
  '/salary/bootstrap',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.ARABIC_STAFF),
  asyncRoute(salaryController.bootstrap),
)

router.put(
  '/salary/structures/:employeeId',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  asyncRoute(salaryController.upsertSalaryStructure),
)

router.post(
  '/salary/generate',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  asyncRoute(salaryController.generateMonthlyPayroll),
)

router.put(
  '/salary/payslips/:id',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  asyncRoute(salaryController.updatePayslip),
)

router.delete(
  '/salary/payslips/:id',
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  asyncRoute(salaryController.removePayslip),
)

export default router
