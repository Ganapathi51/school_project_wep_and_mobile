import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Home } from './pages/Home'
import { Faq } from './pages/Faq'
import { Admission } from './pages/Admission'
import { PrivacyPolicy } from './pages/PrivacyPolicy'
import { Contact } from './pages/Contact'
import { Login } from './pages/Login'
import { NotFound } from './pages/NotFound'

// Superadmin Portal Pages
import { AdminLayout } from './pages/admin/AdminLayout'
import { AdminDashboard } from './pages/admin/AdminDashboard'
import { AdminStudents } from './pages/admin/AdminStudents'
import { AdminStudentDeactivate } from './pages/admin/AdminStudentDeactivate'
import { AdminAdmissions } from './pages/admin/AdminAdmissions'
import { AdminParents } from './pages/admin/AdminParents'
import { AdminEmployee } from './pages/admin/AdminEmployee'
import { AdminEmployeeDepartments } from './pages/admin/AdminEmployeeDepartments'
import { AdminEmployeeDesignations } from './pages/admin/AdminEmployeeDesignations'
import { AdminEmployeeAdd } from './pages/admin/AdminEmployeeAdd'
import { AdminStaffAdmission } from './pages/admin/AdminStaffAdmission'
import { AdminStaffSalary } from './pages/admin/AdminStaffSalary'
import { AdminEmployeeDeactivate } from './pages/admin/AdminEmployeeDeactivate'
import { AdminStaffDuties } from './pages/admin/AdminStaffDuties'
import { AdminCardTemplates } from './pages/admin/AdminCardTemplates'
import { AdminStudentIdCards } from './pages/admin/AdminStudentIdCards'
import { AdminEmployeeIdCards } from './pages/admin/AdminEmployeeIdCards'
import { AdminCertificates } from './pages/admin/AdminCertificates'
import { ControlClasses } from './pages/admin/academic/ControlClasses'
import { AssignClassTeacher } from './pages/admin/academic/AssignClassTeacher'
import { SubjectManagement } from './pages/admin/academic/SubjectManagement'
import { ClassAssign } from './pages/admin/academic/ClassAssign'
import { ClassSchedule } from './pages/admin/academic/ClassSchedule'
import { TeacherSchedule } from './pages/admin/academic/TeacherSchedule'
import { SyllabusExcelIntegration } from './pages/admin/academic/SyllabusExcelIntegration'
import { ArabicManagement } from './pages/admin/arabic/ArabicManagement'
import { DailyHomeworkBoard } from './pages/admin/homework/DailyHomeworkBoard'
import { EvaluationReports } from './pages/admin/homework/EvaluationReports'
import { ExamTerm } from './pages/admin/exams/ExamTerm'
import { ExamHall } from './pages/admin/exams/ExamHall'
import { Distribution } from './pages/admin/exams/Distribution'
import { ExamSetup } from './pages/admin/exams/ExamSetup'
import { Schedule } from './pages/admin/exams/Schedule'
import { AddSchedule } from './pages/admin/exams/AddSchedule'
import { MarkEntries } from './pages/admin/exams/MarkEntries'
import { GradesRange } from './pages/admin/exams/GradesRange'
import { OnlineExam } from './pages/admin/online-exam/OnlineExam'
import { QuestionBank } from './pages/admin/online-exam/QuestionBank'
import { QuestionGroup } from './pages/admin/online-exam/QuestionGroup'
import { PositionGenerate } from './pages/admin/online-exam/PositionGenerate'
import { ExamResult } from './pages/admin/online-exam/ExamResult'
import { AdminAttendance } from './pages/admin/AdminAttendance'
import { StudentAttendance } from './pages/admin/attendance/StudentAttendance'
import { EmployeeAttendance } from './pages/admin/attendance/EmployeeAttendance'
import { ExamAttendance } from './pages/admin/attendance/ExamAttendance'
import { VanBusAttendance } from './pages/admin/attendance/VanBusAttendance'
import { QrSchoolAttendance } from './pages/admin/qr-attendance/QrSchoolAttendance'
import { QrVanBusAttendance } from './pages/admin/qr-attendance/QrVanBusAttendance'
import { QrSettings } from './pages/admin/qr-attendance/QrSettings'
import { QrReports } from './pages/admin/qr-attendance/QrReports'
import { QrStudentReportsByDate } from './pages/admin/qr-attendance/QrStudentReportsByDate'
import { QrEmployeeReportsByDate } from './pages/admin/qr-attendance/QrEmployeeReportsByDate'
import { QrVanStudentReportsByDate } from './pages/admin/qr-attendance/QrVanStudentReportsByDate'
import { EventType } from './pages/admin/events/EventType'
import { Events } from './pages/admin/events/Events'
import { Activities } from './pages/admin/daily-activities/Activities'
import { AdminIncidents } from './pages/admin/AdminIncidents'
import { AdminPropertyMaintenance } from './pages/admin/AdminPropertyMaintenance'
import { AdminLeaveRequests } from './pages/admin/AdminLeaveRequests'
import { ActivityReport } from './pages/admin/daily-activities/ActivityReport'
import { ActivityMonthlyReport } from './pages/admin/daily-activities/ActivityMonthlyReport'
import { DailyActivitiesSettings } from './pages/admin/daily-activities/DailyActivitiesSettings'
import { AdminTransport } from './pages/admin/AdminTransport'
import { RouteMaster } from './pages/admin/transport/RouteMaster'
import { VehicleMaster } from './pages/admin/transport/VehicleMaster'
import { Stoppage } from './pages/admin/transport/Stoppage'
import { AssignVehicle } from './pages/admin/transport/AssignVehicle'
import { AllocationReport } from './pages/admin/transport/AllocationReport'
import { TransportFeeControl } from './pages/admin/transport/TransportFeeControl'
import { AdminFees } from './pages/admin/AdminFees'
import { SAPaymentsType } from './pages/admin/student-accounting/SAPaymentsType'
import { SAOfflinePayments } from './pages/admin/student-accounting/SAOfflinePayments'
import { SAFeesType } from './pages/admin/student-accounting/SAFeesType'
import { SAFeesGroup } from './pages/admin/student-accounting/SAFeesGroup'
import { SAFineSetup } from './pages/admin/student-accounting/SAFineSetup'
import { SAFeesAllocation } from './pages/admin/student-accounting/SAFeesAllocation'
import { SAFeesPayInvoice } from './pages/admin/student-accounting/SAFeesPayInvoice'
import { SADueFeesInvoice } from './pages/admin/student-accounting/SADueFeesInvoice'
import { SAFeesReminder } from './pages/admin/student-accounting/SAFeesReminder'
import { OAAccount } from './pages/admin/office-accounting/OAAccount'
import { OANewDeposit } from './pages/admin/office-accounting/OANewDeposit'
import { OANewExpense } from './pages/admin/office-accounting/OANewExpense'
import { OAAllTransactions } from './pages/admin/office-accounting/OAAllTransactions'
import { OAVoucherHead } from './pages/admin/office-accounting/OAVoucherHead'
import { AdminAccounting } from './pages/admin/AdminAccounting'
import { AdminInventory } from './pages/admin/AdminInventory'
import { AdminReports } from './pages/admin/AdminReports'
import { AdminDocuments } from './pages/admin/AdminDocuments'
import { AdminBranches } from './pages/admin/AdminBranches'
import { GlobalSettings } from './pages/admin/settings/GlobalSettings'
import { SchoolSettings } from './pages/admin/settings/SchoolSettings'
import { RolePermission } from './pages/admin/settings/RolePermission'
import { SessionSettings } from './pages/admin/settings/SessionSettings'
import { Modules } from './pages/admin/settings/Modules'
import { SystemStudentField } from './pages/admin/settings/SystemStudentField'
import { OnlineAdmissionField } from './pages/admin/settings/OnlineAdmissionField'
import { CustomField } from './pages/admin/settings/CustomField'

export default function App() {
  return (
    <Routes>
      {/* Superadmin Dashboard Portal */}
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="students" element={<AdminStudents />} />
        <Route path="students/deactivate" element={<AdminStudentDeactivate />} />
        <Route path="admissions" element={<AdminAdmissions />} />
        <Route path="parents" element={<AdminParents />} />
        <Route path="employee" element={<AdminEmployee />} />
        <Route path="employee/departments" element={<AdminEmployeeDepartments />} />
        <Route path="employee/designations" element={<AdminEmployeeDesignations />} />
        <Route path="employee/add" element={<AdminEmployeeAdd />} />
        <Route path="employee/admission" element={<AdminStaffAdmission />} />
        <Route path="employee/salary" element={<AdminStaffSalary />} />
        <Route path="employee/duties" element={<AdminStaffDuties />} />
        <Route path="employee/deactivate" element={<AdminEmployeeDeactivate />} />
        <Route path="cards" element={<AdminCardTemplates />} />
        <Route path="cards/students" element={<AdminStudentIdCards />} />
        <Route path="cards/employees" element={<AdminEmployeeIdCards />} />
        <Route path="certificates" element={<AdminCertificates initialTab="templates" />} />
        <Route path="certificates/designer" element={<AdminCertificates initialTab="designer" />} />
        <Route path="certificates/issue" element={<AdminCertificates initialTab="issue" />} />
        <Route path="certificates/issued" element={<AdminCertificates initialTab="issued" />} />
        <Route path="academics" element={<Navigate to="/admin/academics/control-classes" replace />} />
        <Route path="academics/control-classes" element={<ControlClasses />} />
        <Route path="academics/assign-teacher" element={<AssignClassTeacher />} />
        <Route path="academics/subjects" element={<SubjectManagement />} />
        <Route path="academics/class-assign" element={<ClassAssign />} />
        <Route path="academics/class-schedule" element={<ClassSchedule />} />
        <Route path="academics/teacher-schedule" element={<TeacherSchedule />} />
        <Route path="academics/syllabus" element={<SyllabusExcelIntegration />} />
        <Route path="arabic" element={<ArabicManagement />} />
        <Route path="arabic/classes" element={<ArabicManagement />} />
        <Route path="arabic/sections" element={<ArabicManagement />} />
        <Route path="arabic/staff" element={<ArabicManagement />} />
        <Route path="arabic/allocate" element={<ArabicManagement />} />
        <Route path="arabic/history" element={<ArabicManagement />} />
        <Route path="subjects" element={<SubjectManagement />} />
        <Route path="homework" element={<Navigate to="/admin/homework/daily-board" replace />} />
        <Route path="homework/daily-board" element={<DailyHomeworkBoard />} />
        <Route path="homework/evaluation-reports" element={<EvaluationReports />} />
        <Route path="exams" element={<Navigate to="/admin/exams/exam-term" replace />} />
        <Route path="exams/exam-term" element={<ExamTerm />} />
        <Route path="exams/exam-hall" element={<ExamHall />} />
        <Route path="exams/distribution" element={<Distribution />} />
        <Route path="exams/exam-setup" element={<ExamSetup />} />
        <Route path="exams/schedule" element={<Schedule />} />
        <Route path="exams/add-schedule" element={<AddSchedule />} />
        <Route path="exams/mark-entries" element={<MarkEntries />} />
        <Route path="exams/grades-range" element={<GradesRange />} />
        <Route path="online-exam" element={<OnlineExam />} />
        <Route path="online-exam/question-bank" element={<QuestionBank />} />
        <Route path="online-exam/question-group" element={<QuestionGroup />} />
        <Route path="online-exam/position-generate" element={<PositionGenerate />} />
        <Route path="online-exam/exam-result" element={<ExamResult />} />
        <Route path="attendance" element={<AdminAttendance />} />
        <Route path="attendance/student" element={<StudentAttendance />} />
        <Route path="attendance/employee" element={<EmployeeAttendance />} />
        <Route path="attendance/exam" element={<ExamAttendance />} />
        <Route path="attendance/van-bus" element={<VanBusAttendance />} />
        <Route path="qr-attendance" element={<Navigate to="/admin/qr-attendance/school" replace />} />
        <Route path="qr-attendance/school" element={<QrSchoolAttendance />} />
        <Route path="qr-attendance/van-bus" element={<QrVanBusAttendance />} />
        <Route path="qr-attendance/settings" element={<QrSettings />} />
        <Route path="qr-attendance/reports" element={<QrReports />} />
        <Route path="qr-attendance/reports/student" element={<QrStudentReportsByDate />} />
        <Route path="qr-attendance/reports/employee" element={<QrEmployeeReportsByDate />} />
        <Route path="qr-attendance/reports/van-student" element={<QrVanStudentReportsByDate />} />
        <Route path="events" element={<Navigate to="/admin/events/event-types" replace />} />
        <Route path="events/event-types" element={<EventType />} />
        <Route path="events/events" element={<Events />} />
        <Route path="daily-activities" element={<Navigate to="/admin/daily-activities/activities" replace />} />
        <Route path="daily-activities/activities" element={<Activities />} />
        <Route path="daily-activities/activity-report" element={<ActivityReport />} />
        <Route path="daily-activities/monthly-report" element={<ActivityMonthlyReport />} />
        <Route path="daily-activities/settings" element={<DailyActivitiesSettings />} />
        <Route path="incidents" element={<AdminIncidents />} />
        <Route path="property-maintenance" element={<AdminPropertyMaintenance />} />
        <Route path="leave-requests" element={<AdminLeaveRequests />} />
        <Route path="transport" element={<AdminTransport />} />
        <Route path="transport/route-master" element={<RouteMaster />} />
        <Route path="transport/vehicle-master" element={<VehicleMaster />} />
        <Route path="transport/stoppage" element={<Stoppage />} />
        <Route path="transport/assign-vehicle" element={<AssignVehicle />} />
        <Route path="transport/allocation-report" element={<AllocationReport />} />
        <Route path="transport/fee-control" element={<TransportFeeControl />} />
        <Route path="student-accounting" element={<Navigate to="offline-payments" replace />} />
        <Route path="student-accounting/payments-type" element={<SAPaymentsType />} />
        <Route path="student-accounting/offline-payments" element={<SAOfflinePayments />} />
        <Route path="student-accounting/fees-type" element={<SAFeesType />} />
        <Route path="student-accounting/fees-group" element={<SAFeesGroup />} />
        <Route path="student-accounting/fine-setup" element={<SAFineSetup />} />
        <Route path="student-accounting/fees-allocation" element={<SAFeesAllocation />} />
        <Route path="student-accounting/fees-pay-invoice" element={<SAFeesPayInvoice />} />
        <Route path="student-accounting/due-fees-invoice" element={<SADueFeesInvoice />} />
        <Route path="student-accounting/fees-reminder" element={<SAFeesReminder />} />
        <Route path="office-accounting" element={<Navigate to="account" replace />} />
        <Route path="office-accounting/account" element={<OAAccount />} />
        <Route path="office-accounting/new-deposit" element={<OANewDeposit />} />
        <Route path="office-accounting/new-expense" element={<OANewExpense />} />
        <Route path="office-accounting/all-transactions" element={<OAAllTransactions />} />
        <Route path="office-accounting/voucher-head" element={<OAVoucherHead />} />
        <Route path="fees" element={<AdminFees />} />
        <Route path="accounting" element={<AdminAccounting />} />
        <Route path="inventory" element={<AdminInventory />} />
        <Route path="branches" element={<AdminBranches />} />
        <Route path="reports" element={<AdminReports />} />
        <Route path="documents" element={<Navigate to="/admin/documents/school" replace />} />
        <Route path="documents/school" element={<AdminDocuments initialTab="school" />} />
        <Route path="documents/student" element={<AdminDocuments initialTab="student" />} />
        <Route path="documents/employee" element={<AdminDocuments initialTab="employee" />} />
        <Route path="documents/reminders" element={<AdminDocuments initialTab="reminders" />} />
        <Route path="settings" element={<Navigate to="/admin/settings/global" replace />} />
        <Route path="settings/global" element={<GlobalSettings />} />
        <Route path="settings/school" element={<SchoolSettings />} />
        <Route path="settings/role-permission" element={<RolePermission />} />
        <Route path="settings/session" element={<SessionSettings />} />
        <Route path="settings/modules" element={<Modules />} />
        <Route path="settings/system-student-field" element={<SystemStudentField />} />
        <Route path="settings/online-admission-field" element={<OnlineAdmissionField />} />
        <Route path="settings/custom-field" element={<CustomField />} />
      </Route>
      <Route path="/dashboard" element={<Navigate to="/admin/dashboard" replace />} />

      {/* Public School Website */}
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="faq" element={<Faq />} />
        <Route path="admission" element={<Admission />} />
        <Route path="privacy-policy" element={<PrivacyPolicy />} />
        <Route path="contact" element={<Contact />} />
        <Route path="login" element={<Login />} />
        <Route path="branch-admin/login" element={<Login defaultPortal="branch_admin" />} />
        <Route path="arabic-staff/login" element={<Login defaultPortal="arabic_staff" />} />
        <Route path="super-admin/login" element={<Login defaultPortal="super_admin" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
