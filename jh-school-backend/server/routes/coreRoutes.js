import { Router } from 'express'
import * as coreController from '../controllers/coreController.js'
import { asyncRoute, requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

// Public health check
router.get('/health', asyncRoute(coreController.health))

// Protected branches & inventory routes
router.get('/branches', requireAuth, asyncRoute(coreController.listBranches))
router.put('/branches', requireAuth, requireRole('super_admin'), asyncRoute(coreController.replaceBranches))

router.get('/inventory', requireAuth, requireRole('super_admin', 'admin'), asyncRoute(coreController.getInventory))
router.post('/inventory/:collection', requireAuth, requireRole('super_admin', 'admin'), asyncRoute(coreController.createInventoryItem))
router.put('/inventory/:collection/:id', requireAuth, requireRole('super_admin', 'admin'), asyncRoute(coreController.updateInventoryItem))
router.delete('/inventory/:collection/:id', requireAuth, requireRole('super_admin', 'admin'), asyncRoute(coreController.removeInventoryItem))

export default router
