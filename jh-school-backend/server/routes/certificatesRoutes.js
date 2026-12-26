import { Router } from 'express'
import * as certificatesController from '../controllers/certificatesController.js'
import { asyncRoute, requireAccess, requireAuth, requireRole } from '../middleware/auth.js'
import { ROLES } from '../auth/roles.js'

const router = Router()

router.use(
  ['/certificate-templates', '/issued-certificates'],
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  requireAccess(['cards', 'documents'], ROLES.SUPER_ADMIN, ROLES.ADMIN),
)

router.get('/certificate-templates/bootstrap', asyncRoute(certificatesController.bootstrapCertificates))
router.get('/certificate-templates', asyncRoute(certificatesController.listCertificateTemplates))
router.post('/certificate-templates', asyncRoute(certificatesController.createCertificateTemplate))
router.put('/certificate-templates/:id', asyncRoute(certificatesController.updateCertificateTemplate))
router.delete('/certificate-templates/:id', asyncRoute(certificatesController.removeCertificateTemplate))

router.get('/issued-certificates', asyncRoute(certificatesController.listIssuedCertificates))
router.post('/issued-certificates/batch', asyncRoute(certificatesController.batchIssueCertificates))
router.put('/issued-certificates/:id/status', asyncRoute(certificatesController.updateIssuedCertificateStatus))
router.delete('/issued-certificates/:id', asyncRoute(certificatesController.removeIssuedCertificate))

export default router
