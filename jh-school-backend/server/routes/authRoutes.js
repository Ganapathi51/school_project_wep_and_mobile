import { Router } from 'express'
import * as authController from '../controllers/authController.js'
import { asyncRoute, requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

router.post('/auth/login', asyncRoute(authController.login))
router.get('/auth/me', asyncRoute(authController.me))
router.post('/auth/logout', asyncRoute(authController.logout))

router.get('/users', requireAuth, requireRole('super_admin'), asyncRoute(authController.listUsers))
router.post('/users', requireAuth, requireRole('super_admin'), asyncRoute(authController.createPortalUser))
router.patch('/users/:id', requireAuth, requireRole('super_admin'), asyncRoute(authController.updatePortalUser))
router.patch('/users/:id/permissions', requireAuth, requireRole('super_admin'), asyncRoute(authController.updatePortalUserPermissions))
router.delete('/users/:id', requireAuth, requireRole('super_admin'), asyncRoute(authController.deletePortalUser))

export default router
