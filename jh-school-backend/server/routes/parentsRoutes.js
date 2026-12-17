import { Router } from 'express'
import * as parentsController from '../controllers/parentsController.js'
import { asyncRoute, requireAccess, requireAuth } from '../middleware/auth.js'

const router = Router()

router.use('/parents', requireAuth, requireAccess('parents', 'super_admin', 'admin'))

router.get('/parents', asyncRoute(parentsController.list))
router.post('/parents', asyncRoute(parentsController.create))
router.put('/parents/:id', asyncRoute(parentsController.update))
router.delete('/parents/:id', asyncRoute(parentsController.remove))

export default router
