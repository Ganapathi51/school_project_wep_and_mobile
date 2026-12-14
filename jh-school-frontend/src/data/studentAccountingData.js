import { studentDirectory, directoryClasses, directorySections } from './studentDirectoryData.js'

export const saBranches = [
  { id: 'all', name: 'All Branches', shortName: 'All', code: 'ALL' },
  { id: '1', name: "Jaigopal Garodia's Vivekananda Vidyalaya Matriculation Higher Secondary School", shortName: 'JGVV Matric HSS', code: 'JH-MAIN' },
  { id: '2', name: "Jaigopal Garodia's Vivekananda Vidyalaya Nursery & Primary School", shortName: 'JGVV Nursery & Primary', code: 'JH-NP' },
  { id: '3', name: "Jaigopal Garodia's Vivekananda Vidyalaya (ICSE)", shortName: 'JGVV ICSE', code: 'JH-ICSE' },
]

export const saAcademicYears = ['2024-2025', '2025-2026', '2026-2027']
export const saClasses = directoryClasses
export const saSections = directorySections

export const saStudents = studentDirectory.map((s, i) => ({
  ...s,
  admissionNo: s.admissionNo || s.id,
  parentName: s.parentName || 'Parent/Guardian',
  mobile: s.contact || '+91 90000 00000',
  branchId: s.branchId || (i % 2 === 0 ? '1' : '2'),
  academicYear: '2026-2027',
}))

export const fmtDate = (iso) => {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}
export const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`

export function computeDynamicFine(allocation, fineSetups = [], asOfDate = new Date().toISOString().slice(0, 10)) {
  if (!allocation || !allocation.dueDate) return 0
  const baseRemaining = Math.max(0, Number(allocation.totalFees || 0) - Number(allocation.discount || 0) - Number(allocation.paidAmount || 0))
  if (baseRemaining <= 0) return 0
  const dueMs = Date.parse(`${allocation.dueDate}T00:00:00`)
  const nowMs = Date.parse(`${asOfDate}T00:00:00`)
  if (Number.isNaN(dueMs) || Number.isNaN(nowMs) || nowMs <= dueMs) return 0
  const overdueDays = Math.floor((nowMs - dueMs) / 86400000)

  let totalFine = 0
  for (const setup of fineSetups || []) {
    if (!setup || setup.status !== 'Active') continue
    if (setup.applicableFeesGroupId && setup.applicableFeesGroupId !== allocation.feesGroupId) continue
    if (setup.effectiveFrom && asOfDate < setup.effectiveFrom) continue
    if (setup.effectiveTo && asOfDate > setup.effectiveTo) continue
    const graceDays = Math.max(0, Number(setup.applyAfterDays || 0))
    if (overdueDays < graceDays) continue

    const effectiveDays = Math.max(1, overdueDays - graceDays + 1)
    const unit = Number(setup.amount || 0)
    const perOccurrence = setup.fineType === 'Percentage'
      ? Math.round((baseRemaining * unit) / 100)
      : unit

    if (setup.frequency === 'Daily') {
      totalFine += perOccurrence * Math.min(effectiveDays, 30)
    } else if (setup.frequency === 'Monthly') {
      const months = Math.max(1, Math.ceil(effectiveDays / 30))
      totalFine += perOccurrence * Math.min(months, 12)
    } else {
      totalFine += perOccurrence
    }
  }
  return Math.max(0, Math.round(totalFine))
}

export const initialPaymentTypes = [
  { id: 'PT-001', name: 'Cash', description: 'Cash payment collected at fee counter', status: 'Active', createdDate: '2026-04-01' },
  { id: 'PT-002', name: 'Cheque', description: 'Payment by bank cheque', status: 'Active', createdDate: '2026-04-01' },
  { id: 'PT-003', name: 'Demand Draft', description: 'Payment via demand draft', status: 'Active', createdDate: '2026-04-01' },
  { id: 'PT-004', name: 'Bank Transfer', description: 'NEFT/RTGS/IMPS bank transfer', status: 'Active', createdDate: '2026-04-01' },
  { id: 'PT-005', name: 'UPI', description: 'Unified Payments Interface', status: 'Active', createdDate: '2026-04-01' },
  { id: 'PT-006', name: 'Other', description: 'Other offline payment modes', status: 'Inactive', createdDate: '2026-04-01' },
]

export const initialFeesTypes = [
  { id: 'FT-001', name: 'Tuition Fees', code: 'TUI', description: 'Regular tuition fee', category: 'Academic', status: 'Active' },
  { id: 'FT-002', name: 'Admission Fees', code: 'ADM', description: 'One-time admission fee', category: 'Admission', status: 'Active' },
  { id: 'FT-003', name: 'Examination Fees', code: 'EXM', description: 'Term examination charges', category: 'Academic', status: 'Active' },
  { id: 'FT-004', name: 'Library Fees', code: 'LIB', description: 'Library access and maintenance', category: 'Facility', status: 'Active' },
  { id: 'FT-005', name: 'Laboratory Fees', code: 'LAB', description: 'Science/computer lab usage', category: 'Facility', status: 'Active' },
  { id: 'FT-006', name: 'Sports Fees', code: 'SPT', description: 'Sports and physical education', category: 'Activity', status: 'Active' },
  { id: 'FT-007', name: 'Transport Fees', code: 'TRN', description: 'School transport charges', category: 'Transport', status: 'Active' },
  { id: 'FT-008', name: 'Other Fees', code: 'OTH', description: 'Miscellaneous charges', category: 'Other', status: 'Inactive' },
  { id: 'FT-009', name: 'Book Fees', code: 'BOK', description: 'Textbooks, notebooks, and study material charges', category: 'Academic', status: 'Active' },
]

export const initialFeesGroups = [
  { id: 'FG-001', name: 'Term 1 - Primary', academicYear: '2026-2027', branch: '1', description: 'Primary term 1 fee structure', feeTypeIds: ['FT-001','FT-003','FT-004','FT-006'], status: 'Active', createdDate: '2026-04-05' },
  { id: 'FG-002', name: 'Term 1 - Nursery', academicYear: '2026-2027', branch: '2', description: 'Nursery & primary term 1', feeTypeIds: ['FT-001','FT-002','FT-006'], status: 'Active', createdDate: '2026-04-05' },
  { id: 'FG-003', name: 'Annual - Transport', academicYear: '2026-2027', branch: '1', description: 'Annual transport charges', feeTypeIds: ['FT-007'], status: 'Active', createdDate: '2026-04-06' },
]

export const initialFineSetups = [
  { id: 'FN-001', name: 'Late Fee - Term', fineType: 'Fixed Amount', amount: 200, applyAfterDays: 7, frequency: 'One Time', applicableFeesGroupId: 'FG-001', effectiveFrom: '2026-04-01', effectiveTo: '2027-03-31', status: 'Active', description: 'One-time late fee after due date' },
  { id: 'FN-002', name: 'Monthly Delay', fineType: 'Percentage', amount: 2, applyAfterDays: 10, frequency: 'Monthly', applicableFeesGroupId: 'FG-002', effectiveFrom: '2026-04-01', effectiveTo: '', status: 'Active', description: '2% monthly delay fine' },
  { id: 'FN-003', name: 'Daily Late Fine', fineType: 'Fixed Amount', amount: 25, applyAfterDays: 5, frequency: 'Daily', applicableFeesGroupId: 'FG-003', effectiveFrom: '2026-04-01', effectiveTo: '', status: 'Inactive', description: 'Daily fine for transport dues' },
]

export const initialAllocations = [
  { id: 'AL-001', studentId: 'JH-2026-001', branchId: '1', academicYear: '2026-2027', class: 'Standard I', section: 'A', feesGroupId: 'FG-001', allocationDate: '2026-04-10', dueDate: '2026-05-10', totalFees: 12000, discount: 0, paidAmount: 12000, remarks: '', status: 'Paid' },
  { id: 'AL-002', studentId: 'JH-2026-002', branchId: '1', academicYear: '2026-2027', class: 'LKG', section: 'B', feesGroupId: 'FG-002', allocationDate: '2026-04-10', dueDate: '2026-05-10', totalFees: 10000, discount: 500, paidAmount: 4000, remarks: 'Sibling concession', status: 'Partially Paid' },
  { id: 'AL-003', studentId: 'JH-2026-003', branchId: '1', academicYear: '2026-2027', class: 'Standard III', section: 'A', feesGroupId: 'FG-001', allocationDate: '2026-04-10', dueDate: '2026-05-10', totalFees: 12000, discount: 0, paidAmount: 0, remarks: '', status: 'Unpaid' },
  { id: 'AL-004', studentId: 'JH-2026-005', branchId: '1', academicYear: '2026-2027', class: 'Standard IV', section: 'B', feesGroupId: 'FG-003', allocationDate: '2026-04-12', dueDate: '2026-05-12', totalFees: 8000, discount: 0, paidAmount: 3000, remarks: '', status: 'Overdue' },
]

export const initialOfflinePayments = [
  { id: 'OP-001', receiptNo: 'RCP-2026-001', admissionNo: 'JH-2026-001', studentName: 'Mohammed Zayan', class: 'Standard I', section: 'A', parentName: 'Ibrahim Ali', mobile: '+91 98421 11201', branchId: '1', academicYear: '2026-2027', feesGroupId: 'FG-001', feesTypeId: 'FT-001', totalFees: 12000, previousPaid: 0, outstanding: 12000, amount: 12000, paymentDate: '2026-04-15', paymentTypeId: 'PT-001', referenceNo: '-', chequeNo: '', bankName: '', remarks: 'Full payment', status: 'Verified' },
  { id: 'OP-002', receiptNo: 'RCP-2026-002', admissionNo: 'JH-2026-002', studentName: 'Ayesha Fathima', class: 'LKG', section: 'B', parentName: 'Syed Noorullah', mobile: '+91 97890 22312', branchId: '1', academicYear: '2026-2027', feesGroupId: 'FG-002', feesTypeId: 'FT-001', totalFees: 9500, previousPaid: 0, outstanding: 9500, amount: 4000, paymentDate: '2026-04-18', paymentTypeId: 'PT-005', referenceNo: 'UPI-88221', chequeNo: '', bankName: '', remarks: 'Part payment', status: 'Verified' },
  { id: 'OP-003', receiptNo: 'RCP-2026-003', admissionNo: 'JH-2026-005', studentName: 'Abdul Rahman', class: 'Standard IV', section: 'B', parentName: 'Abdul Kareem', mobile: '+91 91234 55643', branchId: '1', academicYear: '2026-2027', feesGroupId: 'FG-003', feesTypeId: 'FT-007', totalFees: 8000, previousPaid: 0, outstanding: 8000, amount: 3000, paymentDate: '2026-04-20', paymentTypeId: 'PT-002', referenceNo: 'CHQ-1023', chequeNo: '1023', bankName: 'SBI', remarks: 'Cheque submitted', status: 'Pending Verification' },
]

export const initialInvoices = [
  { id: 'INV-2026-001', receiptNo: 'RCP-2026-001', admissionNo: 'JH-2026-001', studentName: 'Mohammed Zayan', class: 'Standard I', section: 'A', branchId: '1', academicYear: '2026-2027', feesGroupId: 'FG-001', totalAmount: 12000, paidAmount: 12000, balance: 0, fineAmount: 0, discountAmount: 0, paymentDate: '2026-04-15', paymentTypeId: 'PT-001', referenceNo: '-', status: 'Paid' },
  { id: 'INV-2026-002', receiptNo: 'RCP-2026-002', admissionNo: 'JH-2026-002', studentName: 'Ayesha Fathima', class: 'LKG', section: 'B', branchId: '1', academicYear: '2026-2027', feesGroupId: 'FG-002', totalAmount: 9500, paidAmount: 4000, balance: 5500, fineAmount: 0, discountAmount: 500, paymentDate: '2026-04-18', paymentTypeId: 'PT-005', referenceNo: 'UPI-88221', status: 'Partially Paid' },
  { id: 'INV-2026-003', receiptNo: 'RCP-2026-003', admissionNo: 'JH-2026-005', studentName: 'Abdul Rahman', class: 'Standard IV', section: 'B', branchId: '1', academicYear: '2026-2027', feesGroupId: 'FG-003', totalAmount: 8000, paidAmount: 3000, balance: 5000, fineAmount: 200, discountAmount: 0, paymentDate: '2026-04-20', paymentTypeId: 'PT-002', referenceNo: 'CHQ-1023', status: 'Partially Paid' },
  { id: 'INV-2026-004', receiptNo: '-', admissionNo: 'JH-2026-003', studentName: 'Umar Farooq', class: 'Standard III', section: 'A', branchId: '1', academicYear: '2026-2027', feesGroupId: 'FG-001', totalAmount: 12000, paidAmount: 0, balance: 12000, fineAmount: 0, discountAmount: 0, paymentDate: '', paymentTypeId: '', referenceNo: '', status: 'Unpaid' },
]

export const initialReminderLogs = [
  { id: 'RM-LOG-001', admissionNo: 'JH-2026-002', message: 'Dear Parent, fee payment pending for Ayesha Fathima. Kindly pay before due date.', type: 'SMS', date: '2026-05-12', status: 'Sent' },
  { id: 'RM-LOG-002', admissionNo: 'JH-2026-003', message: 'Dear Parent, outstanding balance of ₹12000 is due. Please complete payment.', type: 'WhatsApp', date: '2026-05-15', status: 'Sent' },
]

export const reminderTemplates = [
  'Dear Parent, this is a reminder that the school fee payment for your child is pending. Kindly complete the payment before the due date.',
  'Dear Parent, your child has an outstanding fee balance. Please clear the dues at the earliest to avoid inconvenience.',
  'Dear Parent, this is a gentle reminder regarding overdue school fees. Kindly contact the school office or make the payment soon.',
]
