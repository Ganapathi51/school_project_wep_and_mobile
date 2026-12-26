import { useEffect, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  DollarSign,
  Download,
  FileText,
  Filter,
  Plus,
  Receipt,
  Search,
  X,
} from 'lucide-react'
import { adminBranches, recentFeeInvoices } from '../../data/adminData'
import { DailyFeeCollectionWidget } from '../../components/DailyFeeCollectionWidget'

export function AdminFees() {
  const [searchParams, setSearchParams] = useSearchParams()
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const setSelectedBranch = outletCtx.setSelectedBranch || (() => {})
  const currentBranch =
    outletCtx.currentBranch ||
    adminBranches.find((b) => b.id === selectedBranch) ||
    adminBranches[0]

  const [invoices, setInvoices] = useState(recentFeeInvoices)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [paymentModalInvoice, setPaymentModalInvoice] = useState(null)
  const [paidAmountInput, setPaidAmountInput] = useState('')

  const closePaymentModal = () => {
    setPaymentModalInvoice(null)
    setPaidAmountInput('')
    if (searchParams.get('action')) {
      const newParams = new URLSearchParams(searchParams)
      newParams.delete('action')
      setSearchParams(newParams)
    }
  }

  // Auto-open collect payment modal if ?action=collect
  useEffect(() => {
    if (searchParams.get('action') === 'collect') {
      const firstDue = invoices.find((inv) => inv.due > 0) || invoices[0]
      if (firstDue) {
        setPaymentModalInvoice(firstDue)
        setPaidAmountInput(String(firstDue.due))
      }
    }
  }, [searchParams, invoices])

  const handleCollectPayment = () => {
    if (!paymentModalInvoice) return
    const amt = parseFloat(paidAmountInput) || paymentModalInvoice.due
    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.invoiceNo === paymentModalInvoice.invoiceNo) {
          const newPaid = inv.paid + amt
          const newDue = Math.max(0, inv.amount - newPaid)
          return {
            ...inv,
            paid: newPaid,
            due: newDue,
            status: newDue === 0 ? 'Paid' : 'Partially Paid',
          }
        }
        return inv
      }),
    )
    alert(`Payment of ₹${amt.toLocaleString()} recorded for ${paymentModalInvoice.student}! Official receipt generated.`)
    closePaymentModal()
  }

  const totalTargetAmount = invoices.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0)
  const totalCollectedAmount = invoices.reduce((sum, inv) => sum + (Number(inv.paid) || 0), 0)
  const totalDueAmount = invoices.reduce((sum, inv) => sum + (Number(inv.due) || 0), 0)
  const collectedPct = totalTargetAmount > 0 ? Math.min(100, Math.round((totalCollectedAmount * 1000) / totalTargetAmount) / 10) : 0
  const pendingInvoicesCount = invoices.filter((inv) => (Number(inv.due) || 0) > 0).length

  const filteredInvoices = invoices.filter((inv) => {
    const matchesSearch =
      inv.invoiceNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.student.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.class.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'All' || inv.status === statusFilter
    return matchesSearch && matchesStatus
  })

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Branch Context Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800 font-extrabold text-xs border border-emerald-200">
            {currentBranch.code}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900">{currentBranch.name}</span>
              <span className="rounded-full bg-emerald-100 text-emerald-800 text-[9.5px] font-bold px-2 py-0.2">
                Collected: ₹{((currentBranch.stats?.annualFeeCollected ?? totalCollectedAmount) / 100000).toFixed(2)} L
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Campus: {currentBranch.location} &bull; Target: ₹{((currentBranch.stats?.annualFeeTarget ?? totalTargetAmount) / 100000).toFixed(2)} L
            </p>
          </div>
        </div>

        {/* Quick Branch Switcher */}
        <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200 self-start sm:self-auto">
          {adminBranches.map((b) => (
            <button
              key={b.id}
              onClick={() => setSelectedBranch(b.id)}
              className={`rounded-lg px-2.5 py-1 text-[10px] font-bold transition-all cursor-pointer ${
                selectedBranch === b.id
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              {b.code}
            </button>
          ))}
        </div>
      </div>

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Fees Collection &amp; Invoices
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage fee allocations, invoice receipts, and tuition payments
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => alert('Opening Bulk Invoice Generator...')}
            className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-cream shadow-xs hover:bg-forest/90 transition-colors"
          >
            <Plus className="h-4 w-4 text-gold" />
            <span>Generate Invoices</span>
          </button>
        </div>
      </div>

      <DailyFeeCollectionWidget selectedBranch={selectedBranch} />

      {/* Summary KPI Cards: White Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Total Target (Annual)
          </span>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900">
            ₹{totalTargetAmount.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Tuition, Van, &amp; Dheeniyath</p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
            Collected To Date
          </span>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900">
            ₹{totalCollectedAmount.toLocaleString('en-IN')}
          </p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full rounded-full bg-emerald-600" style={{ width: `${collectedPct}%` }} />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
            Outstanding Due
          </span>
          <p className="mt-2 font-display text-2xl font-bold text-rose-600">
            ₹{totalDueAmount.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-rose-500 mt-1">{pendingInvoicesCount} Invoices Pending</p>
        </div>
      </div>

      {/* Search & Filter Bar: White Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by student, class, invoice number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-10 pr-4 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-600">Payment Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 focus:outline-none"
            >
              <option value="All" className="text-slate-800 bg-white">All Statuses</option>
              <option value="Overdue" className="text-slate-800 bg-white">Overdue</option>
              <option value="Partially Paid" className="text-slate-800 bg-white">Partially Paid</option>
              <option value="Pending" className="text-slate-800 bg-white">Pending</option>
              <option value="Paid" className="text-slate-800 bg-white">Paid</option>
            </select>
          </div>
        </div>
      </div>

      {/* Invoices Table: White Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Student &amp; Class</th>
                <th className="py-3 px-4">Fee Type</th>
                <th className="py-3 px-4">Total Amount</th>
                <th className="py-3 px-4">Amount Due</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-xs text-slate-400">
                    No fee invoices found yet.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => (
                <tr key={inv.invoiceNo} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-slate-700">
                    {inv.invoiceNo}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-900">
                    {inv.student}
                    <span className="block text-[10px] font-normal text-slate-400">{inv.class}</span>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{inv.type}</td>
                  <td className="py-3 px-4 text-slate-700">₹{inv.amount.toLocaleString()}</td>
                  <td className="py-3 px-4 font-bold text-slate-900">
                    ₹{inv.due.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-slate-500">{inv.dueDate}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        inv.status === 'Paid'
                          ? 'bg-success-bg text-success-dark border border-success/30'
                          : inv.status === 'Overdue'
                          ? 'bg-rose-50 text-rose-800 border border-rose-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {inv.due > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentModalInvoice(inv)
                          setPaidAmountInput(inv.due.toString())
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 transition-colors"
                      >
                        <CreditCard className="h-3 w-3" />
                        Collect
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => alert(`Printing official receipt for ${inv.invoiceNo}...`)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
                      >
                        <Receipt className="h-3 w-3 text-emerald-700" />
                        Receipt
                      </button>
                    )}
                  </td>
                </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Collect Payment Modal: White Card */}
      {paymentModalInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5 animate-modal-pop">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider font-mono">
                  {paymentModalInvoice.invoiceNo}
                </span>
                <h3 className="font-display text-xl font-bold text-slate-900">
                  Record Fee Payment
                </h3>
              </div>
              <button
                type="button"
                onClick={closePaymentModal}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Student Name:</span>
                <span className="font-semibold text-slate-900">{paymentModalInvoice.student}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Class &amp; Section:</span>
                <span className="font-semibold text-slate-900">{paymentModalInvoice.class}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Fee Type:</span>
                <span className="font-semibold text-slate-900">{paymentModalInvoice.type}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2">
                <span className="text-slate-700 font-bold">Total Due:</span>
                <span className="font-bold text-slate-900 text-sm">₹{paymentModalInvoice.due.toLocaleString()}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                Payment Amount to Collect (₹):
              </label>
              <input
                type="number"
                value={paidAmountInput}
                onChange={(e) => setPaidAmountInput(e.target.value)}
                placeholder="Enter amount"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 font-bold focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={closePaymentModal}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCollectPayment}
                className="rounded-xl bg-forest px-5 py-2 text-xs font-bold text-cream shadow-xs hover:bg-forest/90 transition-colors cursor-pointer"
              >
                Confirm &amp; Generate Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
