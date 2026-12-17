import { Router } from 'express'
import * as idCardsController from '../controllers/idCardsController.js'
import { asyncRoute, requireAccess, requireAuth } from '../middleware/auth.js'

const router = Router()

router.use('/id-card-templates', requireAuth, requireAccess('cards', 'super_admin', 'admin'))
router.use('/issued-id-cards', requireAuth, requireAccess('cards', 'super_admin', 'admin'))

router.get('/id-card-templates', asyncRoute(idCardsController.listTemplates))
router.post('/id-card-templates', asyncRoute(idCardsController.createTemplate))
router.put('/id-card-templates/:id', asyncRoute(idCardsController.updateTemplate))
router.delete('/id-card-templates/:id', asyncRoute(idCardsController.removeTemplate))

router.get('/issued-id-cards', asyncRoute(idCardsController.listIssuedCards))
router.post('/issued-id-cards/batch', asyncRoute(idCardsController.batchIssueCards))
router.put('/issued-id-cards/:id/status', asyncRoute(idCardsController.updateIssuedCardStatus))
router.delete('/issued-id-cards/:id', asyncRoute(idCardsController.removeIssuedCard))

export default router
