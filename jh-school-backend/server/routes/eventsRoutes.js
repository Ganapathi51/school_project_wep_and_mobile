import { Router } from 'express'
import * as eventsController from '../controllers/eventsController.js'
import { asyncRoute, requireAccess, requireAuth, requireWriteRole } from '../middleware/auth.js'

const router = Router()

router.use('/event-types', requireAuth, requireAccess('events', 'super_admin', 'admin', 'teacher', 'student'), requireWriteRole('super_admin', 'admin'))
router.use('/events', requireAuth, requireAccess('events', 'super_admin', 'admin', 'teacher', 'student'), requireWriteRole('super_admin', 'admin'))

router.get('/event-types', asyncRoute(eventsController.listTypes))
router.post('/event-types', asyncRoute(eventsController.createType))
router.put('/event-types/:id', asyncRoute(eventsController.updateType))
router.delete('/event-types/:id', asyncRoute(eventsController.removeType))

router.get('/events/bootstrap', asyncRoute(eventsController.bootstrap))
router.get('/events', asyncRoute(eventsController.listEvents))
router.post('/events', asyncRoute(eventsController.createEvent))
router.put('/events/:id', asyncRoute(eventsController.updateEvent))
router.delete('/events/:id', asyncRoute(eventsController.removeEvent))

export default router
