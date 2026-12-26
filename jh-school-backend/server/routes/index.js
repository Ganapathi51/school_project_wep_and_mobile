import { Router } from 'express'
import { enforceAdminModuleAccess, getSessionUser } from '../middleware/auth.js'
import authRoutes from './authRoutes.js'
import coreRoutes from './coreRoutes.js'
import admissionsRoutes from './admissionsRoutes.js'
import studentsRoutes from './studentsRoutes.js'
import parentsRoutes from './parentsRoutes.js'
import eventsRoutes from './eventsRoutes.js'
import employeesRoutes from './employeesRoutes.js'
import idCardsRoutes from './idCardsRoutes.js'
import certificatesRoutes from './certificatesRoutes.js'
import academicRoutes from './academicRoutes.js'
import arabicRoutes from './arabicRoutes.js'
import homeworkRoutes from './homeworkRoutes.js'
import examRoutes from './examRoutes.js'
import transportRoutes from './transportRoutes.js'
import dailyActivitiesRoutes from './dailyActivitiesRoutes.js'
import attendanceRoutes from './attendanceRoutes.js'
import accountingRoutes from './accountingRoutes.js'
import reportsRoutes from './reportsRoutes.js'
import settingsRoutes from './settingsRoutes.js'
import notificationsRoutes from './notificationsRoutes.js'
import documentsRoutes from './documentsRoutes.js'
import staffDutiesRoutes from './staffDutiesRoutes.js'
import incidentsRoutes from './incidentsRoutes.js'
import propertyMaintenanceRoutes from './propertyMaintenanceRoutes.js'
import staffAdmissionsRoutes from './staffAdmissionsRoutes.js'
import salaryRoutes from './salaryRoutes.js'
import leaveRoutes from './leaveRoutes.js'

const apiRouter = Router()

apiRouter.use(async (req, res, next) => {
  try {
    if (!req.user) {
      req.user = await getSessionUser(req)
    }
    return enforceAdminModuleAccess(req, res, next)
  } catch (error) {
    return next(error)
  }
})

apiRouter.use(authRoutes)
apiRouter.use(coreRoutes)
apiRouter.use(admissionsRoutes)
apiRouter.use(studentsRoutes)
apiRouter.use(parentsRoutes)
apiRouter.use(eventsRoutes)
apiRouter.use(employeesRoutes)
apiRouter.use(idCardsRoutes)
apiRouter.use(certificatesRoutes)
apiRouter.use(academicRoutes)
apiRouter.use(arabicRoutes)
apiRouter.use(homeworkRoutes)
apiRouter.use(examRoutes)
apiRouter.use(transportRoutes)
apiRouter.use(dailyActivitiesRoutes)
apiRouter.use(attendanceRoutes)
apiRouter.use(accountingRoutes)
apiRouter.use(reportsRoutes)
apiRouter.use(settingsRoutes)
apiRouter.use(notificationsRoutes)
apiRouter.use(documentsRoutes)
apiRouter.use(staffDutiesRoutes)
apiRouter.use(incidentsRoutes)
apiRouter.use(propertyMaintenanceRoutes)
apiRouter.use(staffAdmissionsRoutes)
apiRouter.use(salaryRoutes)
apiRouter.use(leaveRoutes)

export default apiRouter
