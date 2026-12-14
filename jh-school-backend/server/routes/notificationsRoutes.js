import { Router } from 'express'
import { ROLES } from '../auth/roles.js'
import { asyncRoute, requireAuth, requireRole } from '../middleware/auth.js'
import {
  clearNotifications,
  listNotifications,
  markNotificationRead,
  sendFeeReminders,
} from '../controllers/notificationsController.js'

const router = Router()

router.get('/notifications', requireAuth, asyncRoute(listNotifications))
router.post(
  '/notifications/fee-reminders',
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  asyncRoute(sendFeeReminders),
)
router.post('/notifications/:id/read', requireAuth, asyncRoute(markNotificationRead))
router.post('/notifications/clear', requireAuth, asyncRoute(clearNotifications))
router.delete('/notifications', requireAuth, asyncRoute(clearNotifications))

export default router
