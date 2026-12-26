import { db, ensureInitialAdmin, get, run } from '../db.js'
import { adminBranches } from '../../seed-data/adminData.js'
import { studentDirectory } from '../../seed-data/studentDirectoryData.js'
import { initialEvents, initialEventTypes } from '../../seed-data/eventsData.js'
import { initialDepartments, initialDesignations, initialEmployees } from '../../seed-data/employeeData.js'
import { initialIdCardTemplates } from '../../seed-data/idCardData.js'
import { initialCertificateTemplates } from '../../seed-data/certificateData.js'
import { initialAcademicState } from '../../seed-data/academicData.js'
import {
  defaultGradeRanges,
  initialDistributions,
  initialExamHalls,
  initialExamSetups,
  initialExamTerms,
  initialMarksEntries,
  initialSchedules,
} from '../../seed-data/examData.js'
import {
  initialOnlineExams,
  initialQuestionGroups,
  initialQuestions,
  initialResults,
} from '../../seed-data/onlineExamData.js'
import {
  initialAssignments,
  initialRoutes,
  initialStoppages,
  initialStudentAllocations,
  initialVehicles,
} from '../../seed-data/transportData.js'
import {
  initialHomeworkAssignments,
  initialSubmissions,
} from '../../seed-data/homeworkData.js'
import {
  defaultCategories,
  defaultSettings,
  defaultStatuses,
  initialActivities,
} from '../../seed-data/dailyActivitiesData.js'
import { defaultQrSettings } from '../../seed-data/qrAttendanceData.js'
import {
  initialAllocations,
  initialFeesGroups,
  initialFeesTypes,
  initialFineSetups,
  initialInvoices,
  initialOfflinePayments,
  initialPaymentTypes,
  initialReminderLogs,
} from '../../seed-data/studentAccountingData.js'
import {
  initialAccounts,
  initialTransactions,
  initialVoucherHeads,
} from '../../seed-data/officeAccountingData.js'
import {
  admissionFieldSeed,
  customFieldSeed,
  defaultGlobalSettings,
  defaultRoles,
  defaultSchoolSettings,
  defaultSessions,
  moduleCatalog,
  systemFieldSeed,
} from '../../seed-data/settingsData.js'

const EXAM_DEFAULTS = {
  examTerms: initialExamTerms,
  examHalls: initialExamHalls,
  examSetups: initialExamSetups,
  distributions: initialDistributions,
  schedules: initialSchedules,
  gradeRanges: defaultGradeRanges,
}

const ONLINE_EXAM_DEFAULTS = {
  questionGroups: initialQuestionGroups,
  questions: initialQuestions,
  onlineExams: initialOnlineExams,
  results: initialResults,
  positions: {},
}

const TRANSPORT_DEFAULTS = {
  routes: initialRoutes,
  stoppages: initialStoppages,
  vehicles: initialVehicles,
  assignments: initialAssignments,
  studentAllocations: initialStudentAllocations,
}

const DAILY_ACTIVITIES_DEFAULTS = {
  activities: initialActivities,
  categories: defaultCategories,
  statuses: defaultStatuses,
  settings: defaultSettings,
}

const HOMEWORK_DEFAULTS = {
  assignments: initialHomeworkAssignments,
  submissions: initialSubmissions,
}

const SA_DEFAULTS = {
  paymentTypes: initialPaymentTypes,
  feesTypes: initialFeesTypes,
  feesGroups: initialFeesGroups,
  fineSetups: initialFineSetups,
  allocations: initialAllocations,
  offlinePayments: initialOfflinePayments,
  invoices: initialInvoices,
  reminderLogs: initialReminderLogs,
}

const OA_DEFAULTS = {
  accounts: initialAccounts,
  voucherHeads: initialVoucherHeads,
  transactions: initialTransactions,
}

const SETTINGS_DEFAULTS = {
  globalSettings: defaultGlobalSettings,
  schoolSettings: defaultSchoolSettings,
  roles: defaultRoles,
  sessions: defaultSessions,
  modules: moduleCatalog,
  systemFields: systemFieldSeed,
  admissionFields: admissionFieldSeed,
  customFields: customFieldSeed,
}

const COLLECTION_TABLE_SQL = (name) => `
  CREATE TABLE IF NOT EXISTS ${name} (
    collection_key VARCHAR(64) NOT NULL PRIMARY KEY,
    record_data JSON NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB
`

async function seedCollectionIfEmpty(tableName, defaults, serializeFallback = []) {
  const row = await get(`SELECT COUNT(*) AS count FROM ${tableName}`)
  if (Number(row.count) !== 0) return
  for (const [key, value] of Object.entries(defaults)) {
    await run(
      `INSERT INTO ${tableName} (collection_key, record_data) VALUES (?, ?)`,
      [key, JSON.stringify(value ?? serializeFallback)],
    )
  }
}

export async function createTables() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS admin_branches (
      id VARCHAR(32) NOT NULL PRIMARY KEY,
      code VARCHAR(32) NOT NULL UNIQUE,
      branch_data JSON NOT NULL
    ) ENGINE=InnoDB
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS inventory_records (
      branch_id VARCHAR(32) NOT NULL,
      collection_name VARCHAR(24) NOT NULL,
      record_id VARCHAR(80) NOT NULL,
      record_data JSON NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (branch_id, collection_name, record_id),
      INDEX inventory_collection_branch_idx (collection_name, branch_id)
    ) ENGINE=InnoDB
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS admission_records (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      register_no VARCHAR(80) NOT NULL UNIQUE,
      branch_id VARCHAR(32) NOT NULL,
      record_data JSON NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX admission_branch_idx (branch_id, created_at)
    ) ENGINE=InnoDB
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS students (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      admission_no VARCHAR(80) NOT NULL UNIQUE,
      branch_id VARCHAR(32) NOT NULL,
      record_data JSON NOT NULL,
      photo_data LONGTEXT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX students_branch_idx (branch_id, created_at)
    ) ENGINE=InnoDB
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS parents (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      branch_id VARCHAR(32) NOT NULL,
      record_data JSON NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX parents_branch_idx (branch_id, created_at)
    ) ENGINE=InnoDB
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS event_types (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      record_data JSON NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS events (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      branch_id VARCHAR(32) NOT NULL,
      record_data JSON NOT NULL,
      image_data LONGTEXT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX events_branch_idx (branch_id, created_at)
    ) ENGINE=InnoDB
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS employee_departments (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      record_data JSON NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS employee_designations (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      department_id VARCHAR(80) NOT NULL,
      record_data JSON NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX emp_desig_dept_idx (department_id)
    ) ENGINE=InnoDB
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS employees (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      employee_id VARCHAR(32) NOT NULL UNIQUE,
      branch_id VARCHAR(32) NOT NULL,
      record_data JSON NOT NULL,
      photo_data LONGTEXT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX employees_branch_idx (branch_id, created_at)
    ) ENGINE=InnoDB
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS id_card_templates (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      branch_id VARCHAR(32) NOT NULL,
      applicable_user VARCHAR(32) NOT NULL,
      record_data JSON NOT NULL,
      background_data LONGTEXT NULL,
      logo_data LONGTEXT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX id_card_templates_user_idx (applicable_user, branch_id)
    ) ENGINE=InnoDB
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS issued_id_cards (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      card_no VARCHAR(40) NOT NULL UNIQUE,
      user_type VARCHAR(32) NOT NULL,
      holder_id VARCHAR(80) NOT NULL,
      template_id VARCHAR(80) NOT NULL,
      branch_id VARCHAR(32) NOT NULL,
      status VARCHAR(24) NOT NULL DEFAULT 'Issued',
      record_data JSON NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX issued_id_cards_type_idx (user_type, branch_id, created_at)
    ) ENGINE=InnoDB
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS certificate_templates (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      branch_id VARCHAR(32) NOT NULL,
      certificate_type VARCHAR(64) NOT NULL,
      applicable_user VARCHAR(32) NOT NULL,
      record_data JSON NOT NULL,
      logo_data LONGTEXT NULL,
      background_data LONGTEXT NULL,
      principal_sign_data LONGTEXT NULL,
      authorized_sign_data LONGTEXT NULL,
      seal_data LONGTEXT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX certificate_templates_type_idx (certificate_type, applicable_user, branch_id)
    ) ENGINE=InnoDB
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS issued_certificates (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      certificate_no VARCHAR(48) NOT NULL UNIQUE,
      template_id VARCHAR(80) NOT NULL,
      certificate_type VARCHAR(64) NOT NULL,
      applicable_user VARCHAR(32) NOT NULL,
      holder_id VARCHAR(80) NOT NULL,
      branch_id VARCHAR(32) NOT NULL,
      issue_date VARCHAR(24) NOT NULL DEFAULT '',
      expiry_date VARCHAR(24) NOT NULL DEFAULT '',
      status VARCHAR(24) NOT NULL DEFAULT 'Issued',
      record_data JSON NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX issued_certificates_idx (certificate_type, branch_id, created_at)
    ) ENGINE=InnoDB
  `)

  for (const tbl of [
    'academic_collections',
    'homework_collections',
    'exam_collections',
    'online_exam_collections',
    'transport_collections',
    'daily_activities_collections',
    'student_accounting_collections',
    'office_accounting_collections',
    'system_settings_collections',
  ]) {
    await db.query(COLLECTION_TABLE_SQL(tbl))
  }

  await db.query(`
    CREATE TABLE IF NOT EXISTS attendance_records (
      id VARCHAR(160) NOT NULL PRIMARY KEY,
      att_type VARCHAR(32) NOT NULL,
      att_date VARCHAR(24) NOT NULL,
      branch_id VARCHAR(32) NOT NULL,
      context_key VARCHAR(160) NOT NULL,
      record_data JSON NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX att_lookup_idx (att_type, att_date, branch_id)
    ) ENGINE=InnoDB
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS qr_attendance_settings (
      id VARCHAR(64) NOT NULL PRIMARY KEY,
      settings_data JSON NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS qr_attendance_records (
      id VARCHAR(160) NOT NULL PRIMARY KEY,
      qr_type VARCHAR(32) NOT NULL,
      att_date VARCHAR(24) NOT NULL,
      branch_id VARCHAR(32) NOT NULL,
      person_id VARCHAR(120) NOT NULL,
      record_data JSON NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX qr_lookup_idx (qr_type, att_date, branch_id)
    ) ENGINE=InnoDB
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS attendance_approval_requests (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      source_kind VARCHAR(16) NOT NULL,
      att_type VARCHAR(32) NOT NULL,
      att_date VARCHAR(24) NOT NULL,
      branch_id VARCHAR(32) NOT NULL,
      context_key VARCHAR(160) NOT NULL,
      status VARCHAR(24) NOT NULL DEFAULT 'Pending',
      requested_by VARCHAR(160) NOT NULL,
      requested_by_role VARCHAR(32) NOT NULL,
      request_reason VARCHAR(500) NOT NULL,
      reviewed_by VARCHAR(160) NULL,
      reviewed_at TIMESTAMP NULL,
      review_notes VARCHAR(500) NULL,
      payload_data JSON NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX att_approval_status_idx (status, att_date, branch_id)
    ) ENGINE=InnoDB
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS leave_requests (
      id VARCHAR(64) NOT NULL PRIMARY KEY,
      branch_id VARCHAR(32) NOT NULL,
      applicant_role VARCHAR(32) NOT NULL,
      applicant_user_id INT NULL,
      person_id VARCHAR(80) NOT NULL DEFAULT '',
      person_name VARCHAR(200) NOT NULL,
      department_or_class VARCHAR(160) NOT NULL DEFAULT '',
      leave_type VARCHAR(64) NOT NULL,
      from_date VARCHAR(24) NOT NULL,
      to_date VARCHAR(24) NOT NULL,
      days_count INT NOT NULL DEFAULT 1,
      reason VARCHAR(1000) NOT NULL,
      attachment_name VARCHAR(255) NOT NULL DEFAULT '',
      status VARCHAR(24) NOT NULL DEFAULT 'Pending',
      reviewed_by_user_id INT NULL,
      reviewed_by_name VARCHAR(160) NOT NULL DEFAULT '',
      review_remarks VARCHAR(500) NOT NULL DEFAULT '',
      reviewed_at TIMESTAMP NULL,
      synced_to_attendance TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX leave_status_idx (status, branch_id, applicant_role)
    ) ENGINE=InnoDB
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS exam_marks (
      id VARCHAR(64) NOT NULL PRIMARY KEY,
      exam_id VARCHAR(64) NOT NULL,
      exam_date VARCHAR(16) NOT NULL,
      subject_key VARCHAR(80) NOT NULL,
      subject_name VARCHAR(120) NOT NULL,
      student_id VARCHAR(64) NOT NULL,
      obtained_marks DECIMAL(10, 2) NOT NULL,
      remarks VARCHAR(500) NOT NULL DEFAULT '',
      branch_id VARCHAR(32) NOT NULL DEFAULT '',
      class_name VARCHAR(80) NOT NULL DEFAULT '',
      section VARCHAR(40) NOT NULL DEFAULT '',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_exam_marks_entry (exam_id, subject_key, student_id),
      INDEX exam_marks_exam_idx (exam_id, exam_date, subject_key),
      INDEX exam_marks_student_idx (student_id)
    ) ENGINE=InnoDB
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS admission_categories (
      id VARCHAR(80) NOT NULL,
      branch_id VARCHAR(32) NOT NULL,
      category_data JSON NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (branch_id, id),
      INDEX admission_category_branch_idx (branch_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS notifications (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      student_id VARCHAR(80) NOT NULL DEFAULT '',
      admission_no VARCHAR(80) NOT NULL DEFAULT '',
      branch_id VARCHAR(32) NOT NULL DEFAULT '1',
      role_scope VARCHAR(32) NOT NULL DEFAULT 'student',
      title VARCHAR(200) NOT NULL,
      message TEXT NOT NULL,
      type VARCHAR(32) NOT NULL DEFAULT 'fee',
      category VARCHAR(64) NOT NULL DEFAULT 'general',
      status_tag VARCHAR(64) NOT NULL DEFAULT '',
      payload_json JSON NULL,
      is_read TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX notifications_student_idx (student_id, created_at),
      INDEX notifications_admission_idx (admission_no, created_at),
      INDEX notifications_branch_idx (branch_id, role_scope, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS staff_duties (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      branch_id VARCHAR(32) NOT NULL DEFAULT '1',
      employee_id VARCHAR(80) NOT NULL DEFAULT '',
      employee_name VARCHAR(160) NOT NULL DEFAULT '',
      title VARCHAR(200) NOT NULL,
      duty_type VARCHAR(80) NOT NULL DEFAULT 'General Duty',
      description TEXT NULL,
      priority VARCHAR(24) NOT NULL DEFAULT 'Medium',
      due_date VARCHAR(24) NOT NULL DEFAULT '',
      time_slot VARCHAR(64) NOT NULL DEFAULT '',
      status VARCHAR(32) NOT NULL DEFAULT 'Pending',
      remarks TEXT NULL,
      assigned_by VARCHAR(160) NOT NULL DEFAULT '',
      assigned_by_role VARCHAR(32) NOT NULL DEFAULT 'super_admin',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX staff_duties_branch_idx (branch_id, status, due_date),
      INDEX staff_duties_emp_idx (employee_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS staff_duty_sheets (
      sheet_key VARCHAR(120) NOT NULL PRIMARY KEY,
      branch_id VARCHAR(32) NOT NULL DEFAULT '1',
      sheet_type VARCHAR(32) NOT NULL DEFAULT 'roster',
      sheet_date VARCHAR(24) NOT NULL DEFAULT '',
      record_data LONGTEXT NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX staff_duty_sheets_branch_idx (branch_id, sheet_type, sheet_date)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS notification_sound_preferences (
      pref_key VARCHAR(160) NOT NULL PRIMARY KEY,
      user_id VARCHAR(80) NOT NULL DEFAULT '',
      role VARCHAR(32) NOT NULL DEFAULT 'student',
      branch_id VARCHAR(32) NOT NULL DEFAULT '1',
      homework_notifications_enabled TINYINT(1) NOT NULL DEFAULT 1,
      sound_preset VARCHAR(64) NOT NULL DEFAULT 'warm_chime',
      custom_sound_name VARCHAR(255) NOT NULL DEFAULT '',
      custom_sound_mime VARCHAR(120) NOT NULL DEFAULT '',
      custom_sound_data LONGTEXT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS documents (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      category VARCHAR(24) NOT NULL,
      branch_id VARCHAR(32) NOT NULL DEFAULT '1',
      owner_id VARCHAR(80) NOT NULL DEFAULT '',
      owner_name VARCHAR(160) NOT NULL DEFAULT '',
      doc_type VARCHAR(100) NOT NULL,
      title VARCHAR(200) NOT NULL,
      document_number VARCHAR(120) NOT NULL DEFAULT '',
      issue_date VARCHAR(24) NOT NULL DEFAULT '',
      expiry_date VARCHAR(24) NOT NULL DEFAULT '',
      file_name VARCHAR(255) NOT NULL DEFAULT '',
      file_type VARCHAR(120) NOT NULL DEFAULT '',
      file_size INT UNSIGNED NOT NULL DEFAULT 0,
      file_data LONGTEXT NULL,
      notes TEXT NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'Active',
      renewal_history JSON NULL,
      created_by VARCHAR(160) NOT NULL DEFAULT '',
      updated_by VARCHAR(160) NOT NULL DEFAULT '',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX docs_category_branch_idx (category, branch_id, created_at),
      INDEX docs_owner_idx (category, owner_id),
      INDEX docs_expiry_idx (category, expiry_date)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS student_incidents (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      branch_id VARCHAR(32) NOT NULL DEFAULT '1',
      student_id VARCHAR(80) NOT NULL,
      student_name VARCHAR(200) NOT NULL,
      admission_no VARCHAR(80) NOT NULL DEFAULT '',
      class_name VARCHAR(80) NOT NULL DEFAULT '',
      section VARCHAR(40) NOT NULL DEFAULT '',
      title VARCHAR(200) NOT NULL,
      category VARCHAR(80) NOT NULL DEFAULT 'Behaviour',
      severity VARCHAR(24) NOT NULL DEFAULT 'Low',
      incident_date VARCHAR(24) NOT NULL DEFAULT '',
      description TEXT NULL,
      action_taken TEXT NULL,
      fa_deduction_marks DECIMAL(6, 2) NOT NULL DEFAULT 1.00,
      target_exam_id VARCHAR(80) NOT NULL DEFAULT '',
      target_exam_name VARCHAR(200) NOT NULL DEFAULT '',
      target_subject VARCHAR(120) NOT NULL DEFAULT '',
      applied_mark_id VARCHAR(80) NOT NULL DEFAULT '',
      marks_before DECIMAL(8, 2) NULL,
      marks_after DECIMAL(8, 2) NULL,
      applied_reduction DECIMAL(8, 2) NOT NULL DEFAULT 0.00,
      status VARCHAR(24) NOT NULL DEFAULT 'Pending',
      reported_by_user_id INT UNSIGNED NULL,
      reported_by_name VARCHAR(160) NOT NULL DEFAULT '',
      reported_by_role VARCHAR(32) NOT NULL DEFAULT 'teacher',
      reviewed_by_user_id INT UNSIGNED NULL,
      reviewed_by_name VARCHAR(160) NOT NULL DEFAULT '',
      review_remarks TEXT NULL,
      reviewed_at TIMESTAMP NULL DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX incidents_branch_status_idx (branch_id, status, incident_date),
      INDEX incidents_student_idx (student_id, status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS property_maintenance (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      branch_id VARCHAR(32) NOT NULL DEFAULT '1',
      property_name VARCHAR(200) NOT NULL,
      category VARCHAR(80) NOT NULL DEFAULT 'Building & Civil',
      location VARCHAR(200) NOT NULL DEFAULT '',
      issue_title VARCHAR(200) NOT NULL,
      description TEXT NULL,
      priority VARCHAR(24) NOT NULL DEFAULT 'Medium',
      reported_date VARCHAR(24) NOT NULL DEFAULT '',
      target_date VARCHAR(24) NOT NULL DEFAULT '',
      estimated_cost DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      actual_cost DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      assigned_to_employee_id VARCHAR(80) NOT NULL DEFAULT '',
      assigned_to_name VARCHAR(160) NOT NULL DEFAULT '',
      vendor_name VARCHAR(160) NOT NULL DEFAULT '',
      vendor_phone VARCHAR(40) NOT NULL DEFAULT '',
      status VARCHAR(24) NOT NULL DEFAULT 'Reported',
      reported_by_user_id INT UNSIGNED NULL,
      reported_by_name VARCHAR(160) NOT NULL DEFAULT '',
      reported_by_role VARCHAR(32) NOT NULL DEFAULT 'teacher',
      approved_by_name VARCHAR(160) NOT NULL DEFAULT '',
      completion_notes TEXT NULL,
      completed_at TIMESTAMP NULL DEFAULT NULL,
      verified_at TIMESTAMP NULL DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX maintenance_branch_status_idx (branch_id, status, priority),
      INDEX maintenance_date_idx (reported_date)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS staff_admissions (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      branch_id VARCHAR(32) NOT NULL DEFAULT '1',
      application_no VARCHAR(80) NOT NULL UNIQUE,
      applicant_name VARCHAR(200) NOT NULL,
      mobile VARCHAR(40) NOT NULL DEFAULT '',
      email VARCHAR(254) NOT NULL DEFAULT '',
      role_name VARCHAR(120) NOT NULL DEFAULT 'Teacher',
      department_id VARCHAR(80) NOT NULL DEFAULT '',
      designation_id VARCHAR(80) NOT NULL DEFAULT '',
      joining_date VARCHAR(24) NOT NULL DEFAULT '',
      qualification VARCHAR(200) NOT NULL DEFAULT '',
      status VARCHAR(32) NOT NULL DEFAULT 'Pending Review',
      record_data JSON NOT NULL,
      photo_data LONGTEXT NULL,
      documents_data LONGTEXT NULL,
      approved_employee_id VARCHAR(80) NOT NULL DEFAULT '',
      reviewed_by_name VARCHAR(160) NOT NULL DEFAULT '',
      review_remarks TEXT NULL,
      reviewed_at TIMESTAMP NULL DEFAULT NULL,
      created_by_name VARCHAR(160) NOT NULL DEFAULT '',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX staff_adm_branch_status_idx (branch_id, status, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS staff_salary_structures (
      employee_id VARCHAR(80) NOT NULL PRIMARY KEY,
      branch_id VARCHAR(32) NOT NULL DEFAULT '1',
      basic_salary DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      hra DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      da_ta DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      special_allowance DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      pf_deduction DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      esi_deduction DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      professional_tax DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      paid_leave_allowance DECIMAL(5, 2) NOT NULL DEFAULT 1.00,
      updated_by_name VARCHAR(160) NOT NULL DEFAULT '',
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX salary_struct_branch_idx (branch_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS staff_payroll_runs (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      branch_id VARCHAR(32) NOT NULL DEFAULT '1',
      payroll_month VARCHAR(7) NOT NULL,
      employee_id VARCHAR(80) NOT NULL,
      employee_code VARCHAR(40) NOT NULL DEFAULT '',
      employee_name VARCHAR(200) NOT NULL,
      designation VARCHAR(120) NOT NULL DEFAULT '',
      working_days DECIMAL(6, 2) NOT NULL DEFAULT 26.00,
      present_days DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
      absent_days DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
      leave_days DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
      late_days INT UNSIGNED NOT NULL DEFAULT 0,
      paid_leave_allowance DECIMAL(5, 2) NOT NULL DEFAULT 1.00,
      late_penalty_enabled TINYINT(1) NOT NULL DEFAULT 1,
      lop_days DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
      basic_salary DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      hra DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      da_ta DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      special_allowance DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      bonus DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      gross_salary DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      pf_deduction DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      esi_deduction DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      professional_tax DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      loan_advance DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      other_deduction DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      lop_deduction DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      total_deductions DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      net_payable DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      status VARCHAR(24) NOT NULL DEFAULT 'Draft',
      remarks TEXT NULL,
      generated_by_name VARCHAR(160) NOT NULL DEFAULT '',
      approved_by_name VARCHAR(160) NOT NULL DEFAULT '',
      paid_at TIMESTAMP NULL DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_payroll_month_emp (payroll_month, employee_id),
      INDEX payroll_branch_month_idx (branch_id, payroll_month, status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS document_reminders (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      document_id VARCHAR(80) NOT NULL,
      branch_id VARCHAR(32) NOT NULL DEFAULT '1',
      expiry_date VARCHAR(24) NOT NULL,
      milestone VARCHAR(24) NOT NULL,
      milestone_key VARCHAR(64) NOT NULL,
      title VARCHAR(200) NOT NULL,
      message TEXT NOT NULL,
      sent_by VARCHAR(160) NOT NULL DEFAULT 'System',
      sent_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_doc_milestone_key (document_id, expiry_date, milestone_key),
      INDEX doc_rem_branch_idx (branch_id, sent_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await createArabicTables(db)
}

export async function createArabicTables(executor = db) {
  await executor.query(`
    CREATE TABLE IF NOT EXISTS arabic_classes (
      id VARCHAR(64) NOT NULL PRIMARY KEY,
      branch_id VARCHAR(32) NOT NULL,
      name VARCHAR(100) NOT NULL,
      code VARCHAR(32) NOT NULL DEFAULT '',
      academic_year VARCHAR(32) NOT NULL DEFAULT '',
      description VARCHAR(500) NOT NULL DEFAULT '',
      status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_arabic_class_branch_name (branch_id, name),
      INDEX idx_arabic_classes_branch_status (branch_id, status),
      CONSTRAINT fk_arabic_class_branch FOREIGN KEY (branch_id) REFERENCES admin_branches(id) ON DELETE RESTRICT ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await executor.query(`
    CREATE TABLE IF NOT EXISTS arabic_sections (
      id VARCHAR(64) NOT NULL PRIMARY KEY,
      branch_id VARCHAR(32) NOT NULL,
      arabic_class_id VARCHAR(64) NOT NULL,
      name VARCHAR(80) NOT NULL,
      code VARCHAR(40) NOT NULL DEFAULT '',
      capacity INT UNSIGNED NULL DEFAULT 30,
      status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_arabic_section_class_name (arabic_class_id, name),
      INDEX idx_arabic_sections_branch_class (branch_id, arabic_class_id, status),
      CONSTRAINT fk_arabic_section_branch FOREIGN KEY (branch_id) REFERENCES admin_branches(id) ON DELETE RESTRICT ON UPDATE CASCADE,
      CONSTRAINT fk_arabic_section_class FOREIGN KEY (arabic_class_id) REFERENCES arabic_classes(id) ON DELETE RESTRICT ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await executor.query(`
    CREATE TABLE IF NOT EXISTS arabic_staff_assignments (
      id VARCHAR(64) NOT NULL PRIMARY KEY,
      branch_id VARCHAR(32) NOT NULL,
      employee_id VARCHAR(80) NOT NULL,
      arabic_class_id VARCHAR(64) NOT NULL,
      arabic_section_id VARCHAR(64) NULL,
      section_scope VARCHAR(64) NOT NULL DEFAULT 'ALL',
      academic_year VARCHAR(32) NOT NULL DEFAULT '',
      assigned_by INT UNSIGNED NULL,
      status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
      assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_arabic_staff_scope (employee_id, arabic_class_id, section_scope, academic_year),
      INDEX idx_arabic_staff_emp_status (employee_id, status),
      INDEX idx_arabic_staff_branch_class (branch_id, arabic_class_id, status),
      INDEX idx_arabic_staff_section (arabic_section_id, status),
      CONSTRAINT fk_arabic_staff_branch FOREIGN KEY (branch_id) REFERENCES admin_branches(id) ON DELETE RESTRICT ON UPDATE CASCADE,
      CONSTRAINT fk_arabic_staff_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT fk_arabic_staff_class FOREIGN KEY (arabic_class_id) REFERENCES arabic_classes(id) ON DELETE RESTRICT ON UPDATE CASCADE,
      CONSTRAINT fk_arabic_staff_section FOREIGN KEY (arabic_section_id) REFERENCES arabic_sections(id) ON DELETE RESTRICT ON UPDATE CASCADE,
      CONSTRAINT fk_arabic_staff_assigned_by FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await executor.query(`
    CREATE TABLE IF NOT EXISTS arabic_student_allocations (
      id VARCHAR(64) NOT NULL PRIMARY KEY,
      branch_id VARCHAR(32) NOT NULL,
      student_id VARCHAR(80) NOT NULL,
      arabic_class_id VARCHAR(64) NOT NULL,
      arabic_section_id VARCHAR(64) NOT NULL,
      academic_year VARCHAR(32) NOT NULL,
      status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
      allocated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      allocated_by INT UNSIGNED NULL,
      updated_by INT UNSIGNED NULL,
      UNIQUE KEY uq_arabic_student_year (student_id, academic_year),
      INDEX idx_arabic_alloc_branch_year_status (branch_id, academic_year, status),
      INDEX idx_arabic_alloc_section_status (arabic_section_id, status),
      INDEX idx_arabic_alloc_class_status (arabic_class_id, status),
      CONSTRAINT fk_arabic_alloc_branch FOREIGN KEY (branch_id) REFERENCES admin_branches(id) ON DELETE RESTRICT ON UPDATE CASCADE,
      CONSTRAINT fk_arabic_alloc_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT fk_arabic_alloc_class FOREIGN KEY (arabic_class_id) REFERENCES arabic_classes(id) ON DELETE RESTRICT ON UPDATE CASCADE,
      CONSTRAINT fk_arabic_alloc_section FOREIGN KEY (arabic_section_id) REFERENCES arabic_sections(id) ON DELETE RESTRICT ON UPDATE CASCADE,
      CONSTRAINT fk_arabic_alloc_allocated_by FOREIGN KEY (allocated_by) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
      CONSTRAINT fk_arabic_alloc_updated_by FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await executor.query(`
    CREATE TABLE IF NOT EXISTS arabic_allocation_history (
      id VARCHAR(64) NOT NULL PRIMARY KEY,
      allocation_id VARCHAR(64) NULL,
      branch_id VARCHAR(32) NOT NULL,
      branch_name_snapshot VARCHAR(160) NOT NULL DEFAULT '',
      student_id VARCHAR(80) NULL,
      student_admission_no_snapshot VARCHAR(80) NOT NULL DEFAULT '',
      student_name_snapshot VARCHAR(200) NOT NULL DEFAULT '',
      academic_class_snapshot VARCHAR(80) NOT NULL DEFAULT '',
      academic_section_snapshot VARCHAR(40) NOT NULL DEFAULT '',
      academic_year VARCHAR(32) NOT NULL,
      previous_arabic_class_id VARCHAR(64) NULL,
      previous_arabic_section_id VARCHAR(64) NULL,
      new_arabic_class_id VARCHAR(64) NULL,
      new_arabic_section_id VARCHAR(64) NULL,
      previous_class_name_snapshot VARCHAR(120) NOT NULL DEFAULT '',
      previous_section_name_snapshot VARCHAR(120) NOT NULL DEFAULT '',
      new_class_name_snapshot VARCHAR(120) NOT NULL DEFAULT '',
      new_section_name_snapshot VARCHAR(120) NOT NULL DEFAULT '',
      changed_by INT UNSIGNED NULL,
      staff_employee_id_snapshot VARCHAR(80) NULL,
      staff_name_snapshot VARCHAR(160) NOT NULL DEFAULT '',
      action_type ENUM('Assigned', 'Reassigned', 'Deactivated', 'Reactivated') NOT NULL,
      remarks VARCHAR(500) NOT NULL DEFAULT '',
      changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_arabic_hist_student (student_id, changed_at),
      INDEX idx_arabic_hist_branch (branch_id, academic_year, changed_at),
      INDEX idx_arabic_hist_new_sec (new_arabic_section_id, changed_at),
      INDEX idx_arabic_hist_prev_sec (previous_arabic_section_id, changed_at),
      CONSTRAINT fk_arabic_hist_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE SET NULL ON UPDATE CASCADE,
      CONSTRAINT fk_arabic_hist_prev_class FOREIGN KEY (previous_arabic_class_id) REFERENCES arabic_classes(id) ON DELETE SET NULL ON UPDATE CASCADE,
      CONSTRAINT fk_arabic_hist_prev_sec FOREIGN KEY (previous_arabic_section_id) REFERENCES arabic_sections(id) ON DELETE SET NULL ON UPDATE CASCADE,
      CONSTRAINT fk_arabic_hist_new_class FOREIGN KEY (new_arabic_class_id) REFERENCES arabic_classes(id) ON DELETE SET NULL ON UPDATE CASCADE,
      CONSTRAINT fk_arabic_hist_new_sec FOREIGN KEY (new_arabic_section_id) REFERENCES arabic_sections(id) ON DELETE SET NULL ON UPDATE CASCADE,
      CONSTRAINT fk_arabic_hist_changed_by FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)
}

async function migrateAndSeedExamMarks({ allowDemoSeed = false } = {}) {
  const [rows] = await db.query(
    "SELECT collection_key, record_data FROM exam_collections WHERE collection_key IN ('marksEntries', 'schedules', 'examSetups')",
  )
  const stored = Object.fromEntries(
    rows.map((r) => [r.collection_key, typeof r.record_data === 'string' ? JSON.parse(r.record_data) : r.record_data]),
  )
  const legacyMarks = Array.isArray(stored.marksEntries) ? stored.marksEntries : null
  const schedules = Array.isArray(stored.schedules) ? stored.schedules : []
  const examSetups = Array.isArray(stored.examSetups) ? stored.examSetups : []

  const resolveLegacyDate = (entry) => {
    const explicit = String(entry?.examDate || '').trim()
    if (explicit) return explicit
    const subjKey = String(entry?.subject || '').trim().toLowerCase()
    const sched = schedules.find(
      (sc) => String(sc?.examId || '') === String(entry?.examId || '') && String(sc?.subject || '').trim().toLowerCase() === subjKey,
    )
    if (sched?.examDate) return String(sched.examDate).trim()
    const setup = examSetups.find((ex) => String(ex?.id || '') === String(entry?.examId || ''))
    if (setup?.startDate) return String(setup.startDate).trim()
    return ''
  }

  if (legacyMarks) {
    let conflictCount = 0
    const connection = await db.getConnection()
    try {
      await connection.beginTransaction()
      for (const entry of legacyMarks) {
        if (!entry || !entry.examId || !entry.subject || !entry.studentId) continue
        const markId = String(entry.id || `MK-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`)
        const examId = String(entry.examId).trim()
        const subjectName = String(entry.subject).trim()
        const subjectKey = subjectName.toLowerCase()
        const studentId = String(entry.studentId).trim()
        const examDate = resolveLegacyDate(entry)
        const obtainedMarks = Number(entry.obtainedMarks ?? 0)
        const remarks = String(entry.remarks || '').trim()
        const setup = examSetups.find((ex) => String(ex?.id || '') === examId)

        const [existing] = await connection.execute(
          'SELECT id FROM exam_marks WHERE id = ? OR (exam_id = ? AND subject_key = ? AND student_id = ?) LIMIT 1',
          [markId, examId, subjectKey, studentId],
        )
        if (existing.length > 0) {
          if (existing[0].id !== markId) {
            conflictCount += 1
            console.warn(
              `[exam_marks] Skipped duplicate legacy mark ${markId} for student=${studentId}, exam=${examId}, date=${examDate}, subject=${subjectName}`,
            )
          }
          continue
        }

        await connection.execute(
          'INSERT INTO exam_marks (id, exam_id, exam_date, subject_key, subject_name, student_id, obtained_marks, remarks, branch_id, class_name, section) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [
            markId,
            examId,
            examDate,
            subjectKey,
            subjectName,
            studentId,
            obtainedMarks,
            remarks,
            String(entry.branchId || setup?.branchId || ''),
            String(entry.className || setup?.className || ''),
            String(entry.section || setup?.section || ''),
          ],
        )
      }
      if (conflictCount === 0) {
        await connection.execute("DELETE FROM exam_collections WHERE collection_key = 'marksEntries'")
      }
      await connection.commit()
    } catch (error) {
      await connection.rollback()
      throw error
    } finally {
      connection.release()
    }
    return
  }

  // Upgrade existing uq_exam_marks_entry index if it still includes exam_date
  const [idxCols] = await db.query("SHOW INDEX FROM exam_marks WHERE Key_name = 'uq_exam_marks_entry'")
  const colNames = idxCols.map((row) => String(row.Column_name || ''))
  if (colNames.includes('exam_date')) {
    const [dups] = await db.query(
      'SELECT exam_id, subject_key, student_id, COUNT(*) AS cnt FROM exam_marks GROUP BY exam_id, subject_key, student_id HAVING cnt > 1',
    )
    if (dups.length === 0) {
      await db.query(
        'ALTER TABLE exam_marks DROP INDEX uq_exam_marks_entry, ADD UNIQUE KEY uq_exam_marks_entry (exam_id, subject_key, student_id)',
      )
    } else {
      console.warn('[exam_marks] Duplicate (exam_id, subject_key, student_id) rows detected; skipped automatic unique key alter:', dups)
    }
  }

  if (!allowDemoSeed) return

  const markCount = await get('SELECT COUNT(*) AS count FROM exam_marks')
  const examColCount = await get('SELECT COUNT(*) AS count FROM exam_collections')
  if (Number(markCount.count) === 0 && Number(examColCount.count) === 0 && Array.isArray(initialMarksEntries)) {
    for (const entry of initialMarksEntries) {
      if (!entry || !entry.examId || !entry.subject || !entry.studentId) continue
      await run(
        'INSERT IGNORE INTO exam_marks (id, exam_id, exam_date, subject_key, subject_name, student_id, obtained_marks, remarks, branch_id, class_name, section) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          String(entry.id),
          String(entry.examId),
          String(entry.examDate || '2026-12-08'),
          String(entry.subject).trim().toLowerCase(),
          String(entry.subject).trim(),
          String(entry.studentId),
          Number(entry.obtainedMarks ?? 0),
          String(entry.remarks || ''),
          String(entry.branchId || ''),
          String(entry.className || ''),
          String(entry.section || ''),
        ],
      )
    }
  }
}

export async function ensureSchemaAndSeed() {
  await createTables()
  await ensureInitialAdmin()

  const [[qrSeedRow]] = await db.query("SELECT id FROM qr_attendance_settings WHERE id = 'default' LIMIT 1")
  if (!qrSeedRow) {
    await db.execute(
      'INSERT INTO qr_attendance_settings (id, settings_data) VALUES (?, ?)',
      ['default', JSON.stringify(defaultQrSettings)],
    )
  }

  const branchCount = await get('SELECT COUNT(*) AS count FROM admin_branches')
  if (Number(branchCount.count) === 0) {
    const zeroStats = {
      totalStudents: 0,
      maleStudents: 0,
      femaleStudents: 0,
      parentsCount: 0,
      teachersCount: 0,
      staffCount: 0,
      transportRoutes: 0,
      attendancePercentage: 0,
      monthlyIncome: 0,
      monthlyExpense: 0,
      annualFeeTarget: 0,
      annualFeeCollected: 0,
      annualFeeDue: 0,
      newAdmissionsCount: 0,
      pendingInvoices: 0,
    }
    for (const branch of adminBranches) {
      await run('INSERT INTO admin_branches (id, code, branch_data) VALUES (?, ?, ?)', [
        String(branch.id),
        branch.code,
        JSON.stringify({ ...branch, stats: zeroStats }),
      ])
    }
  }

  const admissionCategoryCount = await get('SELECT COUNT(*) AS count FROM admission_categories')
  if (Number(admissionCategoryCount.count) === 0) {
    const seedCategories = [
      { id: '1', branchId: '1', branchName: 'JH SCHOOL', name: 'RTE', discount: '100%', seats: 40, description: 'Right To Education quota' },
      { id: '2', branchId: '1', branchName: 'JH SCHOOL', name: 'OTP', discount: '30%', seats: 25, description: 'One Time Payment concession' },
      { id: '3', branchId: '1', branchName: 'JH SCHOOL', name: 'YATHEEM', discount: '100%', seats: 35, description: 'Orphan welfare sponsorship' },
      { id: '4', branchId: '1', branchName: 'JH SCHOOL', name: 'CHILD OF AALIM', discount: '50%', seats: 20, description: 'Islamic scholars children concession' },
      { id: '5', branchId: '1', branchName: 'JH SCHOOL', name: 'REGULAR', discount: '0%', seats: 350, description: 'General standard admission' },
      { id: '6', branchId: '2', branchName: 'IH MADARASA', name: 'REGULAR', discount: '0%', seats: 120, description: 'Madarasa Islamic track' },
      { id: '7', branchId: '2', branchName: 'IH MADARASA', name: 'YATHEEM', discount: '100%', seats: 45, description: 'Hifz orphan sponsorship' },
      { id: '10', branchId: '3', branchName: 'RAHA', name: 'REGULAR', discount: '0%', seats: 100, description: 'Montessori and foundation quota' },
    ]
    for (const category of seedCategories) {
      await run('INSERT INTO admission_categories (id, branch_id, category_data) VALUES (?, ?, ?)', [
        category.id,
        category.branchId,
        JSON.stringify(category),
      ])
    }
  }

  const certTplCount = await get('SELECT COUNT(*) AS count FROM certificate_templates')
  if (Number(certTplCount.count) === 0) {
    for (const tpl of initialCertificateTemplates) {
      await run(
        `INSERT INTO certificate_templates
          (id, branch_id, certificate_type, applicable_user, record_data, logo_data, background_data, principal_sign_data, authorized_sign_data, seal_data)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          tpl.id,
          String(tpl.branchId || '1'),
          tpl.certificateType || 'Bonafide Certificate',
          tpl.applicableUser || 'Student',
          JSON.stringify({ ...tpl, logo: '', backgroundImage: '', principalSignature: '', authorizedSignature: '', sealImage: '' }),
          tpl.logo || '',
          tpl.backgroundImage || '',
          tpl.principalSignature || '',
          tpl.authorizedSignature || '',
          tpl.sealImage || '',
        ],
      )
    }
  }

  if (process.env.SEED_DEMO_DATA === 'true') {
    const studentsCount = await get('SELECT COUNT(*) AS count FROM students')
  if (Number(studentsCount.count) === 0) {
    for (const student of studentDirectory) {
      await run(
        'INSERT INTO students (id, admission_no, branch_id, record_data, photo_data) VALUES (?, ?, ?, ?, ?)',
        [student.id, student.admissionNo, student.branchId, JSON.stringify({ ...student, studentPhoto: '' }), student.studentPhoto || ''],
      )
    }
  }

  const parentsCount = await get('SELECT COUNT(*) AS count FROM parents')
  if (Number(parentsCount.count) === 0) {
    const occupations = ['Business', 'Teacher', 'Engineer', 'Merchant', 'Contractor', 'Agriculture', 'Accountant', 'Tailor']
    for (let index = 0; index < studentDirectory.length; index++) {
      const student = studentDirectory[index]
      const parentId = `PAR-${String(index + 1).padStart(3, '0')}`
      const emailSlug = String(student.parentName || 'parent').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '')
      const parentRecord = {
        id: parentId,
        name: student.parentName,
        relation: 'Father',
        studentName: student.name,
        studentAdmissionNo: student.admissionNo,
        studentClass: `${student.class}-${student.section}`,
        phone: student.contact,
        email: `${emailSlug}@gmail.com`,
        occupation: occupations[index % occupations.length],
        address: 'Lalpet, Cuddalore Dist, Tamil Nadu',
        branchId: student.branchId || '1',
        branchCode: student.branchCode || 'JH-MAIN',
        portalAccess: true,
        smsAlerts: true,
        trashed: false,
      }
      await run('INSERT INTO parents (id, branch_id, record_data) VALUES (?, ?, ?)', [
        parentRecord.id,
        parentRecord.branchId,
        JSON.stringify(parentRecord),
      ])
    }
  }

  const eventTypeCount = await get('SELECT COUNT(*) AS count FROM event_types')
  if (Number(eventTypeCount.count) === 0) {
    for (const et of initialEventTypes) {
      await run('INSERT INTO event_types (id, record_data) VALUES (?, ?)', [et.id, JSON.stringify(et)])
    }
  }

  const eventsCount = await get('SELECT COUNT(*) AS count FROM events')
  if (Number(eventsCount.count) === 0) {
    for (const ev of initialEvents) {
      await run('INSERT INTO events (id, branch_id, record_data, image_data) VALUES (?, ?, ?, ?)', [
        ev.id,
        String(ev.branchId || '1'),
        JSON.stringify({ ...ev, image: '' }),
        ev.image || '',
      ])
    }
  }

  const empDeptCount = await get('SELECT COUNT(*) AS count FROM employee_departments')
  if (Number(empDeptCount.count) === 0) {
    for (const dept of initialDepartments) {
      await run('INSERT INTO employee_departments (id, record_data) VALUES (?, ?)', [dept.id, JSON.stringify(dept)])
    }
  }

  const empDesigCount = await get('SELECT COUNT(*) AS count FROM employee_designations')
  if (Number(empDesigCount.count) === 0) {
    for (const desig of initialDesignations) {
      await run('INSERT INTO employee_designations (id, department_id, record_data) VALUES (?, ?, ?)', [
        desig.id,
        String(desig.departmentId || ''),
        JSON.stringify(desig),
      ])
    }
  }

  const empCount = await get('SELECT COUNT(*) AS count FROM employees')
  if (Number(empCount.count) === 0) {
    for (const emp of initialEmployees) {
      await run(
        'INSERT INTO employees (id, employee_id, branch_id, record_data, photo_data) VALUES (?, ?, ?, ?, ?)',
        [emp.id, emp.employeeId, String(emp.branchId || '1'), JSON.stringify({ ...emp, profileImage: '' }), emp.profileImage || ''],
      )
    }
  }

  const tplCount = await get('SELECT COUNT(*) AS count FROM id_card_templates')
  if (Number(tplCount.count) === 0) {
    for (const tpl of initialIdCardTemplates) {
      await run(
        'INSERT INTO id_card_templates (id, branch_id, applicable_user, record_data, background_data, logo_data) VALUES (?, ?, ?, ?, ?, ?)',
        [
          tpl.id,
          String(tpl.branchId || '1'),
          tpl.applicableUser || 'Student',
          JSON.stringify({ ...tpl, backgroundImage: '', logo: '' }),
          tpl.backgroundImage || '',
          tpl.logo || '',
        ],
      )
    }
  }

  const academicCount = await get('SELECT COUNT(*) AS count FROM academic_collections')
  if (Number(academicCount.count) === 0) {
    const academicKeys = ['classes', 'sections', 'subjects', 'subjectAssignments', 'teacherAllocations', 'timetableEntries']
    for (const key of academicKeys) {
      await run('INSERT INTO academic_collections (collection_key, record_data) VALUES (?, ?)', [
        key,
        JSON.stringify(initialAcademicState[key] || []),
      ])
    }
  }

  await seedCollectionIfEmpty('exam_collections', EXAM_DEFAULTS, [])
  await seedCollectionIfEmpty('online_exam_collections', ONLINE_EXAM_DEFAULTS, {})
  await seedCollectionIfEmpty('transport_collections', TRANSPORT_DEFAULTS, [])
  await seedCollectionIfEmpty('daily_activities_collections', DAILY_ACTIVITIES_DEFAULTS, {})
  await seedCollectionIfEmpty('homework_collections', HOMEWORK_DEFAULTS, [])
    await seedCollectionIfEmpty('student_accounting_collections', SA_DEFAULTS, [])
    await seedCollectionIfEmpty('office_accounting_collections', OA_DEFAULTS, [])
  }
  await seedCollectionIfEmpty('system_settings_collections', SETTINGS_DEFAULTS, {})
  await migrateAndSeedExamMarks({ allowDemoSeed: process.env.SEED_DEMO_DATA === 'true' })
}
