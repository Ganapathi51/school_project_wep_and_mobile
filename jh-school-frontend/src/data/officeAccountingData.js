export const oaBranches = ['All Branches', 'JH-MAIN', 'JH-NP', 'JH-ICSE']

export const fmtDate = (iso) => {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}
export const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`
export const todayISO = () => new Date().toISOString().slice(0, 10)

export const initialAccounts = [
  { id: 'ACC-001', name: 'Cash in Hand', accountNumber: 'CASH-001', accountType: 'Cash', bankName: '', branchName: '', holderName: 'School Office', ifsc: '', openingBalance: 25000, description: 'Petty cash for daily office expenses', status: 'Active' },
  { id: 'ACC-002', name: 'Indian Bank - Main', accountNumber: '50120088991', accountType: 'Bank', bankName: 'Indian Bank', branchName: 'Main Branch', holderName: 'JH School Trust', ifsc: 'IDIB000M123', openingBalance: 350000, description: 'Primary school operations account', status: 'Active' },
  { id: 'ACC-003', name: 'Canara Bank - Fees', accountNumber: '88201122334', accountType: 'Bank', bankName: 'Canara Bank', branchName: 'City Branch', holderName: 'JH School Trust', ifsc: 'CNRB0008820', openingBalance: 520000, description: 'Fee collections and receipts', status: 'Active' },
  { id: 'ACC-004', name: 'Reserve Fund', accountNumber: 'OTH-RES-01', accountType: 'Other', bankName: '', branchName: '', holderName: 'Management', ifsc: '', openingBalance: 100000, description: 'Reserved contingency fund', status: 'Inactive' },
]

export const initialVoucherHeads = [
  { id: 'VH-001', name: 'Student Fees Collection', code: 'INC-FEE', voucherType: 'Income', description: 'Income from student fee payments', status: 'Active', createdDate: '2026-04-01' },
  { id: 'VH-002', name: 'Donations', code: 'INC-DON', voucherType: 'Income', description: 'Donations and contributions', status: 'Active', createdDate: '2026-04-01' },
  { id: 'VH-003', name: 'Admission Income', code: 'INC-ADM', voucherType: 'Income', description: 'Income from admissions', status: 'Active', createdDate: '2026-04-01' },
  { id: 'VH-004', name: 'Other Income', code: 'INC-OTH', voucherType: 'Income', description: 'Miscellaneous income', status: 'Active', createdDate: '2026-04-01' },
  { id: 'VH-101', name: 'Staff Salary', code: 'EXP-SAL', voucherType: 'Expense', description: 'Monthly staff salaries', status: 'Active', createdDate: '2026-04-01' },
  { id: 'VH-102', name: 'Electricity Bill', code: 'EXP-ELC', voucherType: 'Expense', description: 'Electricity charges', status: 'Active', createdDate: '2026-04-01' },
  { id: 'VH-103', name: 'Water Bill', code: 'EXP-WAT', voucherType: 'Expense', description: 'Water charges', status: 'Active', createdDate: '2026-04-01' },
  { id: 'VH-104', name: 'Stationery Expenses', code: 'EXP-STN', voucherType: 'Expense', description: 'Stationery and supplies', status: 'Active', createdDate: '2026-04-01' },
  { id: 'VH-105', name: 'Maintenance Expenses', code: 'EXP-MNT', voucherType: 'Expense', description: 'Repairs and maintenance', status: 'Active', createdDate: '2026-04-01' },
  { id: 'VH-106', name: 'Transport Expenses', code: 'EXP-TRN', voucherType: 'Expense', description: 'Fuel and transport costs', status: 'Active', createdDate: '2026-04-01' },
  { id: 'VH-107', name: 'Office Expenses', code: 'EXP-OFF', voucherType: 'Expense', description: 'General office expenses', status: 'Active', createdDate: '2026-04-01' },
  { id: 'VH-108', name: 'Other Expenses', code: 'EXP-OTH', voucherType: 'Expense', description: 'Miscellaneous expenses', status: 'Inactive', createdDate: '2026-04-01' },
]

export const initialTransactions = [
  { id: 'TXN-0001', voucherNo: 'DEP-2026-001', type: 'Deposit', date: '2026-04-10', voucherHeadId: 'VH-001', accountId: 'ACC-003', description: 'Term 1 fee collection', paymentMethod: 'Bank Transfer', referenceNo: 'NEFT-77821', chequeNo: '', bankName: '', amount: 85000, attachmentName: '', notes: '' },
  { id: 'TXN-0002', voucherNo: 'DEP-2026-002', type: 'Deposit', date: '2026-04-12', voucherHeadId: 'VH-002', accountId: 'ACC-002', description: 'Alumni donation', paymentMethod: 'Cheque', referenceNo: '', chequeNo: 'CHQ-2210', bankName: 'SBI', amount: 25000, attachmentName: '', notes: '' },
  { id: 'TXN-0003', voucherNo: 'EXP-2026-001', type: 'Expense', date: '2026-04-14', voucherHeadId: 'VH-104', accountId: 'ACC-001', description: 'Purchase of office stationery', paymentMethod: 'Cash', referenceNo: '', chequeNo: '', bankName: '', amount: 3200, attachmentName: '', notes: 'Receipt attached' },
  { id: 'TXN-0004', voucherNo: 'EXP-2026-002', type: 'Expense', date: '2026-04-16', voucherHeadId: 'VH-102', accountId: 'ACC-002', description: 'Monthly electricity bill', paymentMethod: 'UPI', referenceNo: 'UPI-55120', chequeNo: '', bankName: '', amount: 7800, attachmentName: '', notes: '' },
]
