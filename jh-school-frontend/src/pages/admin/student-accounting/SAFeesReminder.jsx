import { useMemo, useState } from 'react'
import { Eye, Pencil, Send, History, BellRing, CheckSquare } from 'lucide-react'
import { PageHeader, Panel, Modal, ToastHost, useToast, SearchBox, Field, Paginator, SummaryCard, inputClass, selectClass, EmptyState } from '../academic/AcademicUI'
import { useSAStore, sendFeeRemindersToParents } from '../../../data/studentAccountingStore'
import { money, fmtDate, reminderTemplates } from '../../../data/studentAccountingData'

const PAGE_SIZE = 10

const FEE_CATEGORY_TEMPLATES = {
  exam_fee: 'Dear Parent, your child\'s Exam Fee payment is pending. Kindly complete the payment before the due date to avoid exam hall ticket delays.',
  book_fee: 'Dear Parent, your child\'s Book Fee payment is pending. Please clear the dues at the earliest so textbooks and study materials can be issued.',
  exam_and_book_fee: 'Dear Parent, your child\'s Exam Fee and Book Fee payments are pending. Please clear the outstanding balance at the earliest.',
}

function classifyFeeRow(allocation, feesGroups, feesTypes) {
  const group = feesGroups.find((g) => g.id === allocation.feesGroupId)
  const typeById = new Map(feesTypes.map((t) => [String(t.id), t]))
  const typeLabels = (Array.isArray(group?.feeTypeIds) ? group.feeTypeIds : [])
    .map((id) => {
      const t = typeById.get(String(id))
      return t ? `${t.name || ''} ${t.code || ''}`.toLowerCase() : String(id || '').toLowerCase()
    })
  if (group?.name) typeLabels.push(String(group.name).toLowerCase())
  const joined = typeLabels.join(' ')
  const isExamFee = joined.includes('exam') || joined.includes('exm')
  const isBookFee = joined.includes('book') || joined.includes('bok')
  const feeCategory = isExamFee && isBookFee
    ? 'exam_and_book_fee'
    : isExamFee
      ? 'exam_fee'
      : isBookFee
        ? 'book_fee'
        : 'general_fee'
  return { groupName: group?.name || '—', isExamFee, isBookFee, feeCategory }
}

function FeeCategoryBadge({ feeCategory }) {
  if (feeCategory === 'exam_and_book_fee') {
    return <span className="inline-flex rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">Exam & Book Fee</span>
  }
  if (feeCategory === 'exam_fee') {
    return <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">Exam Fee</span>
  }
  if (feeCategory === 'book_fee') {
    return <span className="inline-flex rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800">Book Fee</span>
  }
  return <span className="inline-flex rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">Regular Fee</span>
}

export function SAFeesReminder() {
  const { allocations, feesGroups, feesTypes, reminderLogs, branches, academicYears, classes, sections, students } = useSAStore()
  const toast = useToast()
  const [filters, setFilters] = useState({
    branch: 'All',
    academicYear: 'All',
    class: 'All',
    section: 'All',
    feesGroupId: 'All',
    feeCategory: 'All',
    dueDate: '',
    status: 'All',
    search: '',
  })
  const [page, setPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState([])
  const [sending, setSending] = useState(false)
  const [bulkChannel, setBulkChannel] = useState('Parent App Notification')
  const [modal, setModal] = useState({ open: false, mode: 'view', row: null })
  const [form, setForm] = useState({ reminderType: 'Parent App Notification', template: reminderTemplates[0], customMessage: '' })
  const [history, setHistory] = useState(null)

  const setF = (k, v) => {
    setFilters((f) => ({ ...f, [k]: v }))
    setPage(1)
  }
  const resetFilters = () => {
    setFilters({ branch: 'All', academicYear: 'All', class: 'All', section: 'All', feesGroupId: 'All', feeCategory: 'All', dueDate: '', status: 'All', search: '' })
    setPage(1)
  }
  const stInfo = (id) => students.find((s) => s.id === id || s.admissionNo === id)

  const dueBase = useMemo(() => allocations.map((a) => {
    const st = stInfo(a.studentId)
    const outstanding = Math.max(0, Number(a.totalFees || 0) - Number(a.discount || 0) - Number(a.paidAmount || 0))
    const admKey = st?.admissionNo || a.studentId
    const logs = reminderLogs.filter((l) => (l.admissionNo === admKey || l.studentId === a.studentId) && (!l.feesGroupId || l.feesGroupId === a.feesGroupId))
    const last = [...logs].sort((x, y) => (y.date || '').localeCompare(x.date || ''))[0]
    const reminderStatus = outstanding <= 0 ? 'Cleared' : (last ? 'Sent' : 'Pending')
    const meta = classifyFeeRow(a, feesGroups, feesTypes)
    return {
      ...a,
      st,
      outstanding,
      lastReminderDate: last?.date || '',
      reminderStatus,
      ...meta,
    }
  }).filter((r) => r.outstanding > 0), [allocations, reminderLogs, students, feesGroups, feesTypes])

  const filtered = useMemo(() => dueBase.filter((r) => {
    if (filters.branch !== 'All' && String(r.branchId) !== String(filters.branch)) return false
    if (filters.academicYear !== 'All' && r.academicYear !== filters.academicYear) return false
    if (filters.class !== 'All' && r.class !== filters.class) return false
    if (filters.section !== 'All' && r.section !== filters.section) return false
    if (filters.feesGroupId !== 'All' && r.feesGroupId !== filters.feesGroupId) return false
    if (filters.feeCategory === 'exam_or_book' && !r.isExamFee && !r.isBookFee) return false
    if (filters.feeCategory === 'exam_fee' && !r.isExamFee) return false
    if (filters.feeCategory === 'book_fee' && !r.isBookFee) return false
    if (filters.feeCategory === 'general_fee' && (r.isExamFee || r.isBookFee)) return false
    if (filters.dueDate && r.dueDate !== filters.dueDate) return false
    if (filters.status !== 'All' && r.reminderStatus !== filters.status) return false
    const q = filters.search.toLowerCase()
    if (q) {
      const hay = `${r.st?.admissionNo || ''} ${r.st?.name || ''} ${r.st?.parentName || ''} ${r.groupName}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  }), [dueBase, filters])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const pendingExamBookRows = useMemo(() => dueBase.filter((r) => r.isExamFee || r.isBookFee), [dueBase])
  const selectedRows = useMemo(() => filtered.filter((r) => selectedIds.includes(r.id)), [filtered, selectedIds])
  const totalDueStudents = new Set(filtered.map((r) => r.studentId)).size
  const examBookDueCount = filtered.filter((r) => r.isExamFee || r.isBookFee).length
  const remindersSent = filtered.filter((r) => r.reminderStatus === 'Sent').length
  const pendingReminders = filtered.filter((r) => r.reminderStatus === 'Pending').length

  const toggleRow = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }
  const allFilteredSelected = filtered.length > 0 && filtered.every((r) => selectedIds.includes(r.id))
  const toggleAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filtered.map((r) => r.id))
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)))
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...filtered.map((r) => r.id)])))
    }
  }
  const selectAllExamAndBook = () => {
    setFilters((f) => ({ ...f, feeCategory: 'exam_or_book' }))
    setSelectedIds(pendingExamBookRows.map((r) => r.id))
    setPage(1)
  }

  const buildPayloadItem = (row, customMessage = '', reminderType = bulkChannel) => ({
    studentId: row.studentId,
    admissionNo: row.st?.admissionNo || row.studentId,
    studentName: row.st?.name || '',
    branchId: String(row.branchId || '1'),
    feesGroupId: row.feesGroupId,
    feesGroupName: row.groupName,
    feeCategory: row.feeCategory,
    outstanding: row.outstanding,
    dueDate: row.dueDate || '',
    reminderType,
    message: customMessage || FEE_CATEGORY_TEMPLATES[row.feeCategory] || reminderTemplates[0],
  })

  const sendBulkReminders = async (targetRows, label = 'selected students') => {
    if (!targetRows.length || sending) return
    setSending(true)
    try {
      const payload = targetRows.map((row) => buildPayloadItem(row, '', bulkChannel))
      const res = await sendFeeRemindersToParents(payload)
      setSelectedIds([])
      toast.show(`Sent ${res.sentCount} fee reminder notification(s) for ${label} to Parent App.`)
    } catch (err) {
      toast.show(err.message || 'Failed to send fee reminders.')
    } finally {
      setSending(false)
    }
  }

  const openModal = (mode, row) => {
    const defaultTpl = FEE_CATEGORY_TEMPLATES[row.feeCategory] || reminderTemplates[0]
    setModal({ open: true, mode, row })
    setForm({ reminderType: 'Parent App Notification', template: defaultTpl, customMessage: '' })
  }
  const msg = () => form.customMessage.trim() || form.template

  const sendSingleReminder = async () => {
    if (!modal.row || sending) return
    setSending(true)
    try {
      await sendFeeRemindersToParents([buildPayloadItem(modal.row, msg(), form.reminderType)])
      toast.show('Reminder sent to Parent/Student App and logged.')
      setModal({ open: false, mode: 'view', row: null })
    } catch (err) {
      toast.show(err.message || 'Unable to send fee reminder.')
    } finally {
      setSending(false)
    }
  }

  const allTemplateOptions = [
    FEE_CATEGORY_TEMPLATES.exam_fee,
    FEE_CATEGORY_TEMPLATES.book_fee,
    FEE_CATEGORY_TEMPLATES.exam_and_book_fee,
    ...reminderTemplates,
  ]

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader
        title="Fees Reminder"
        subtitle="Send manual Exam Fee, Book Fee, and pending fee reminders to Parents & Students App"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
              value={bulkChannel}
              onChange={(e) => setBulkChannel(e.target.value)}
            >
              <option>Parent App Notification</option>
              <option>SMS + Parent App</option>
              <option>WhatsApp + Parent App</option>
              <option>Email + Parent App</option>
            </select>
            {pendingExamBookRows.length > 0 && (
              <button
                type="button"
                onClick={selectAllExamAndBook}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
              >
                <CheckSquare className="h-4 w-4" />
                Select Exam & Book Dues ({pendingExamBookRows.length})
              </button>
            )}
            <button
              type="button"
              disabled={!selectedRows.length || sending}
              onClick={() => sendBulkReminders(selectedRows, `${selectedRows.length} selected row(s)`)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <BellRing className="h-4 w-4" />
              {sending ? 'Sending...' : `Send Reminder (${selectedRows.length})`}
            </button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Total Due Students" value={totalDueStudents} />
        <SummaryCard label="Pending Exam / Book Dues" value={examBookDueCount} tone="amber" />
        <SummaryCard label="Reminders Sent" value={remindersSent} tone="green" />
        <SummaryCard label="Pending Reminders" value={pendingReminders} tone="red" />
      </div>

      <Panel>
        <div className="border-b border-slate-100 p-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
          <select className={selectClass} value={filters.branch} onChange={(e) => setF('branch', e.target.value)}><option value="All">All Branches</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}</select>
          <select className={selectClass} value={filters.academicYear} onChange={(e) => setF('academicYear', e.target.value)}><option value="All">All Academic Years</option>{academicYears.map((y) => <option key={y}>{y}</option>)}</select>
          <select className={selectClass} value={filters.class} onChange={(e) => setF('class', e.target.value)}><option value="All">All Classes</option>{classes.map((c) => <option key={c}>{c}</option>)}</select>
          <select className={selectClass} value={filters.section} onChange={(e) => setF('section', e.target.value)}><option value="All">All Sections</option>{sections.map((s) => <option key={s}>{s}</option>)}</select>
          <select className={selectClass} value={filters.feesGroupId} onChange={(e) => setF('feesGroupId', e.target.value)}><option value="All">All Fees Groups</option>{feesGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
          <select className={selectClass} value={filters.feeCategory} onChange={(e) => setF('feeCategory', e.target.value)}>
            <option value="All">All Fee Categories</option>
            <option value="exam_or_book">Exam & Book Fees</option>
            <option value="exam_fee">Exam Fees Pending</option>
            <option value="book_fee">Book Fees Pending</option>
            <option value="general_fee">Other Regular Fees</option>
          </select>
          <input type="date" className={inputClass} value={filters.dueDate} onChange={(e) => setF('dueDate', e.target.value)} />
          <select className={selectClass} value={filters.status} onChange={(e) => setF('status', e.target.value)}><option value="All">All Reminder Status</option><option>Pending</option><option>Sent</option></select>
          <SearchBox value={filters.search} onChange={(v) => setF('search', v)} placeholder="Search student/parent/group..." />
          <button type="button" onClick={resetFilters} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Reset Filters</button>
        </div>

        <div className="overflow-x-auto"><table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500"><tr>
            <th className="px-3 py-3"><input type="checkbox" aria-label="Select all filtered rows" checked={allFilteredSelected} onChange={toggleAllFiltered} /></th>
            <th className="px-3 py-3">S.No</th>
            <th className="px-3 py-3">Admission No</th>
            <th className="px-3 py-3">Student Name</th>
            <th className="px-3 py-3">Class / Sec</th>
            <th className="px-3 py-3">Fees Group</th>
            <th className="px-3 py-3">Fee Type</th>
            <th className="px-3 py-3">Parent Name</th>
            <th className="px-3 py-3">Outstanding</th>
            <th className="px-3 py-3">Due Date</th>
            <th className="px-3 py-3">Last Reminder</th>
            <th className="px-3 py-3">Status</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">{rows.length ? rows.map((r, i) => (
            <tr key={r.id} className="hover:bg-slate-50/70">
              <td className="px-3 py-3"><input type="checkbox" aria-label={`Select ${r.st?.name || r.studentId}`} checked={selectedIds.includes(r.id)} onChange={() => toggleRow(r.id)} /></td>
              <td className="px-3 py-3 text-slate-500">{(safePage - 1) * PAGE_SIZE + i + 1}</td>
              <td className="px-3 py-3 font-mono">{r.st?.admissionNo || r.studentId}</td>
              <td className="px-3 py-3 font-semibold text-slate-900">{r.st?.name || '—'}</td>
              <td className="px-3 py-3">{r.class} {r.section ? `- ${r.section}` : ''}</td>
              <td className="px-3 py-3 font-medium text-slate-700">{r.groupName}</td>
              <td className="px-3 py-3"><FeeCategoryBadge feeCategory={r.feeCategory} /></td>
              <td className="px-3 py-3">{r.st?.parentName || '—'}</td>
              <td className="px-3 py-3 font-semibold text-rose-700">{money(r.outstanding)}</td>
              <td className="px-3 py-3">{fmtDate(r.dueDate)}</td>
              <td className="px-3 py-3">{r.lastReminderDate ? fmtDate(r.lastReminderDate) : '—'}</td>
              <td className="px-3 py-3"><span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${r.reminderStatus === 'Sent' ? 'bg-success-bg text-success-dark border border-success/30' : 'bg-warning-bg text-warning-dark border border-warning/30'}`}>{r.reminderStatus}</span></td>
              <td className="px-4 py-3"><div className="flex justify-end gap-1">
                <button type="button" onClick={() => openModal('view', r)} title="View Details" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700"><Eye className="h-4 w-4" /></button>
                <button type="button" onClick={() => openModal('edit', r)} title="Customize Message" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"><Pencil className="h-4 w-4" /></button>
                <button type="button" onClick={() => openModal('preview', r)} title="Send Reminder" className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100"><Send className="h-3.5 w-3.5" /> Send</button>
                <button type="button" onClick={() => setHistory(reminderLogs.filter((l) => l.admissionNo === (r.st?.admissionNo || r.studentId) || l.studentId === r.studentId))} title="History" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"><History className="h-4 w-4" /></button>
              </div></td>
            </tr>
          )) : <tr><td colSpan={13} className="p-8"><EmptyState title="No due students for reminders" description="No outstanding balances match filters." /></td></tr>}</tbody>
        </table></div>
        <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="records" />
      </Panel>

      <Modal open={modal.open} onClose={() => setModal({ open: false, mode: 'view', row: null })} title={modal.mode === 'view' ? 'Reminder Details' : modal.mode === 'edit' ? 'Edit Reminder Message' : 'Send Fee Reminder'} width="max-w-2xl"
        footer={<><button type="button" onClick={() => setModal({ open: false, mode: 'view', row: null })} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Close</button>{modal.mode !== 'view' && <button type="button" disabled={sending} onClick={sendSingleReminder} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50">{sending ? 'Sending...' : 'Send Reminder Now'}</button>}</>}>
        {modal.row && <div className="space-y-4 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Select Student"><input className={inputClass} readOnly value={`${modal.row.st?.admissionNo || modal.row.studentId} - ${modal.row.st?.name || ''}`} /></Field>
            <Field label="Parent / Guardian Name"><input className={inputClass} readOnly value={modal.row.st?.parentName || ''} /></Field>
            <Field label="Mobile Number"><input className={inputClass} readOnly value={modal.row.st?.mobile || ''} /></Field>
            <Field label="Outstanding Amount"><input className={inputClass} readOnly value={money(modal.row.outstanding)} /></Field>
            <Field label="Due Date"><input className={inputClass} readOnly value={fmtDate(modal.row.dueDate)} /></Field>
            <Field label="Reminder Channel">
              <select className={selectClass} value={form.reminderType} onChange={(e) => setForm({ ...form, reminderType: e.target.value })} disabled={modal.mode === 'view'}>
                <option>Parent App Notification</option>
                <option>SMS + Parent App</option>
                <option>WhatsApp + Parent App</option>
                <option>Email + Parent App</option>
              </select>
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Fees Group"><input className={inputClass} readOnly value={modal.row.groupName} /></Field>
            <Field label="Fee Category"><div className="pt-2"><FeeCategoryBadge feeCategory={modal.row.feeCategory} /></div></Field>
          </div>
          <Field label="Message Template">
            <select className={selectClass} value={form.template} onChange={(e) => setForm({ ...form, template: e.target.value })} disabled={modal.mode === 'view'}>
              {allTemplateOptions.map((t, i) => <option key={i} value={t}>{t.slice(0, 68)}...</option>)}
            </select>
          </Field>
          <Field label="Custom Message"><textarea className={inputClass} rows={4} value={form.customMessage} onChange={(e) => setForm({ ...form, customMessage: e.target.value })} placeholder="Type custom message or leave blank to use template" disabled={modal.mode === 'view'} /></Field>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3"><p className="font-bold text-slate-600 mb-1">Preview (Delivered to Parent/Student App Notification Bell)</p><p className="whitespace-pre-wrap">{msg()}</p></div>
        </div>}
      </Modal>

      <Modal open={!!history} onClose={() => setHistory(null)} title="Reminder History" width="max-w-2xl"
        footer={<button type="button" onClick={() => setHistory(null)} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200">Close</button>}>
        {history && <div className="space-y-2 text-xs">{history.length ? history.map((h) => <div key={h.id} className="rounded-lg border border-slate-200 p-3"><div className="flex flex-wrap justify-between gap-2 mb-1"><span className="font-semibold">{h.type}</span><span>{fmtDate(h.date)}</span><span className="text-emerald-700 font-bold">{h.status}</span></div><p className="text-slate-600">{h.message}</p></div>) : <p className="text-slate-500">No reminder history.</p>}</div>}
      </Modal>
    </div>
  )
}
