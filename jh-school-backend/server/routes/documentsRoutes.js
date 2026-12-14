import { Router } from 'express'
import { ROLES } from '../auth/roles.js'
import { asyncRoute, requireAuth, requireRole } from '../middleware/auth.js'
import {
  bootstrapDocuments,
  createDocument,
  deleteDocument,
  downloadDocumentFile,
  getDocumentsSummary,
  renewDocument,
  runDocumentExpiryReminders,
  sendDocumentRenewalReminder,
  updateDocument,
} from '../controllers/documentsController.js'

const router = Router()

router.use('/documents', requireAuth, requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN))

router.get('/documents/bootstrap', asyncRoute(bootstrapDocuments))
router.get('/documents/summary', asyncRoute(getDocumentsSummary))
router.post('/documents/run-reminders', asyncRoute(runDocumentExpiryReminders))
router.get('/documents/:id/download', asyncRoute(downloadDocumentFile))
router.post('/documents', asyncRoute(createDocument))
router.put('/documents/:id', asyncRoute(updateDocument))
router.post('/documents/:id/renew', asyncRoute(renewDocument))
router.post('/documents/:id/remind', asyncRoute(sendDocumentRenewalReminder))
router.delete('/documents/:id', asyncRoute(deleteDocument))

export default router
