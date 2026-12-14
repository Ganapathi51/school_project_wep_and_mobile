import { useMemo, useState } from 'react'
import { Download, Eye, Pencil, Trash2 } from 'lucide-react'
import { PageHeader, Panel, Modal, ConfirmDialog, ToastHost, useToast, SearchBox, Field, Paginator, SummaryCard, inputClass, selectClass, EmptyState } from '../academic/AcademicUI'
import { useSAStore, addAllocation, updateAllocation, deleteAllocation } from '../../../data/studentAccountingStore'
import { money, fmtDate } from '../../../data/studentAccountingData'
import { downloadTableCsv } from '../../../lib/tableExport'

const PAGE_SIZE = 10
const today = () => new Date().toISOString().slice(0, 10)
const blank = { branchId: '1', academicYear: '2026-2027', class: '', section: '', studentId: '', feesGroupId: '', allocationDate: today(), dueDate: '', totalFees: '', discount: '0', remarks: '', status: 'Allocated' }

export function SAFeesAllocation() {
  const { allocations, feesGroups, branches, academicYears, classes, sections, students } = useSAStore()
  const toast = useToast()
  const [filters, setFilters] = useState({ branch: 'All', academicYear: 'All', class: 'All', section: 'All', student: '', feesGroupId: 'All', status: 'All', search: '' })
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState({ open: false, editing: null })
  const [view, setView] = useState(null)
  const [form, setForm] = useState(blank)
  const [errors, setErrors] = useState({})
  const [confirm, setConfirm] = useState(null)

  const setF = (k, v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1) }
  const resetFilters = () => { setFilters({ branch: 'All', academicYear: 'All', class: 'All', section: 'All', student: '', feesGroupId: 'All', status: 'All', search: '' }); setPage(1) }
  const fgName = (id) => feesGroups.find((g) => g.id === id)?.name || '—'
  const stInfo = (id) => students.find((s) => s.id === id || s.admissionNo === id)
  const balanceOf = (a) => Math.max(0, Number(a.totalFees || 0) - Number(a.discount || 0) - Number(a.paidAmount || 0))

  const filtered = useMemo(() => allocations.filter((a) => {
    if (filters.branch !== 'All' && String(a.branchId) !== String(filters.branch)) return false
    if (filters.academicYear !== 'All' && a.academicYear !== filters.academicYear) return false
    if (filters.class !== 'All' && a.class !== filters.class) return false
    if (filters.section !== 'All' && a.section !== filters.section) return false
    if (filters.feesGroupId !== 'All' && a.feesGroupId !== filters.feesGroupId) return false
    if (filters.status !== 'All' && a.status !== filters.status) return false
    if (filters.student && a.studentId !== filters.student && stInfo(a.studentId)?.id !== filters.student) return false
    const q = filters.search.toLowerCase()
    if (q) { const st = stInfo(a.studentId); const hay = `${a.studentId} ${st?.name || ''} ${st?.admissionNo || ''}`.toLowerCase(); if (!hay.includes(q)) return false }
    return true
  }), [allocations, filters, students])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const totalStudents = new Set(students.map((s) => s.id)).size
  const allocatedStudents = new Set(filtered.map((a) => a.studentId)).size
  const notAllocated = Math.max(0, totalStudents - allocatedStudents)
  const totalAllocatedFees = filtered.reduce((s, a) => s + Number(a.totalFees || 0), 0)

  const eligibleStudents = useMemo(() => students.filter((s) => (!form.class || s.class === form.class) && (!form.section || s.section === form.section) && (!form.branchId || String(s.branchId) === String(form.branchId))), [form.class, form.section, form.branchId, students])

  const openAdd = () => { setForm({ ...blank, branchId: branches[0]?.id || '1', academicYear: academicYears[academicYears.length - 1] || '2026-2027' }); setErrors({}); setModal({ open: true, editing: null }) }
  const openEdit = (a) => { setForm({ branchId: a.branchId, academicYear: a.academicYear, class: a.class, section: a.section, studentId: a.studentId, feesGroupId: a.feesGroupId, allocationDate: a.allocationDate, dueDate: a.dueDate || '', totalFees: String(a.totalFees ?? ''), discount: String(a.discount ?? 0), remarks: a.remarks || '', status: a.status }); setErrors({}); setModal({ open: true, editing: a }) }
  const pickStudent = (id) => { const st = stInfo(id); if (!st) { setForm((f) => ({ ...f, studentId: id })); return } setForm((f) => ({ ...f, studentId: id, class: st.class, section: st.section, branchId: st.branchId })) }
  const validate = () => { const e = {}; if (!form.studentId) e.studentId = 'Student required'; if (!form.feesGroupId) e.feesGroupId = 'Fees Group required'; if (!form.allocationDate) e.allocationDate = 'Allocation Date required'; if (!form.dueDate) e.dueDate = 'Due Date required'; if (form.totalFees === '' || Number(form.totalFees) <= 0) e.totalFees = 'Total Fees required'; setErrors(e); return !Object.keys(e).length }
  const save = () => {
    if (!validate()) return
    const st = stInfo(form.studentId)
    const payload = { ...form, totalFees: Number(form.totalFees || 0), discount: Number(form.discount || 0), branchId: st?.branchId || form.branchId, class: st?.class || form.class, section: st?.section || form.section }
    if (modal.editing) { updateAllocation(modal.editing.id, payload); toast.show('Allocation updated') }
    else { addAllocation(payload); toast.show('Fees allocated') }
    setModal({ open: false, editing: null })
  }

  const exportCsv = () => {
    if (!filtered.length) return toast.show('No allocations to export', 'warning')
    downloadTableCsv('fees-allocations.csv', [
      ['S.No', 'Admission No', 'Student Name', 'Class', 'Section', 'Fees Group', 'Total Fees', 'Discount', 'Allocated Date', 'Due Date', 'Paid Amount', 'Balance', 'Status'],
      ...filtered.map((a, i) => {
        const st = stInfo(a.studentId)
        return [i + 1, st?.admissionNo || a.studentId, st?.name || '', a.class, a.section, fgName(a.feesGroupId), a.totalFees, a.discount, a.allocationDate, a.dueDate, a.paidAmount, balanceOf(a), a.status]
      }),
    ])
    toast.show('Fees allocations CSV exported')
  }

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader title="Fees Allocation" subtitle="Allocate fees to students" onAdd={openAdd} addLabel="Allocate Fees">
        <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"><Download className="h-3.5 w-3.5" />Export CSV</button>
      </PageHeader>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Total Students" value={totalStudents} />
        <SummaryCard label="Allocated Students" value={allocatedStudents} tone="green" />
        <SummaryCard label="Not Allocated" value={notAllocated} tone="amber" />
        <SummaryCard label="Total Allocated Fees" value={money(totalAllocatedFees)} tone="default" />
      </div>
      <Panel>
        <div className="border-b border-slate-100 p-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
          <select className={selectClass} value={filters.branch} onChange={(e) => setF('branch', e.target.value)}><option value="All">All Branches</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}</select>
          <select className={selectClass} value={filters.academicYear} onChange={(e) => setF('academicYear', e.target.value)}><option value="All">All Academic Years</option>{academicYears.map((y) => <option key={y}>{y}</option>)}</select>
          <select className={selectClass} value={filters.class} onChange={(e) => setF('class', e.target.value)}><option value="All">All Classes</option>{classes.map((c) => <option key={c}>{c}</option>)}</select>
          <select className={selectClass} value={filters.section} onChange={(e) => setF('section', e.target.value)}><option value="All">All Sections</option>{sections.map((s) => <option key={s}>{s}</option>)}</select>
          <select className={selectClass} value={filters.feesGroupId} onChange={(e) => setF('feesGroupId', e.target.value)}><option value="All">All Fees Groups</option>{feesGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
          <select className={selectClass} value={filters.student} onChange={(e) => setF('student', e.target.value)}><option value="">All Students</option>{students.map((s) => <option key={s.id} value={s.id}>{s.admissionNo} - {s.name}</option>)}</select>
          <select className={selectClass} value={filters.status} onChange={(e) => setF('status', e.target.value)}><option value="All">All Status</option><option>Allocated</option><option>Paid</option><option>Partially Paid</option><option>Unpaid</option><option>Overdue</option></select>
          <SearchBox value={filters.search} onChange={(v) => setF('search', v)} placeholder="Search student..." />
          <button type="button" onClick={resetFilters} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Reset Filters</button>
        </div>
        <div className="overflow-x-auto"><table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500"><tr>
            <th className="px-4 py-3">S.No</th><th className="px-4 py-3">Admission No</th><th className="px-4 py-3">Student Name</th><th className="px-4 py-3">Class</th><th className="px-4 py-3">Section</th><th className="px-4 py-3">Fees Group</th><th className="px-4 py-3">Total Fees</th><th className="px-4 py-3">Discount</th><th className="px-4 py-3">Allocated Date</th><th className="px-4 py-3">Due Date</th><th className="px-4 py-3">Paid Amount</th><th className="px-4 py-3">Balance</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">{rows.length ? rows.map((a, i) => { const st = stInfo(a.studentId); const bal = balanceOf(a); return (
            <tr key={a.id} className="hover:bg-slate-50/70">
              <td className="px-4 py-3 text-slate-500">{(safePage - 1) * PAGE_SIZE + i + 1}</td>
              <td className="px-4 py-3 font-mono">{st?.admissionNo || a.studentId}</td>
              <td className="px-4 py-3 font-semibold text-slate-900">{st?.name || '—'}</td>
              <td className="px-4 py-3">{a.class}</td><td className="px-4 py-3">{a.section}</td>
              <td className="px-4 py-3">{fgName(a.feesGroupId)}</td>
              <td className="px-4 py-3">{money(a.totalFees)}</td>
              <td className="px-4 py-3">{money(a.discount)}</td>
              <td className="px-4 py-3">{fmtDate(a.allocationDate)}</td>
              <td className="px-4 py-3">{fmtDate(a.dueDate)}</td>
              <td className="px-4 py-3">{money(a.paidAmount)}</td>
              <td className="px-4 py-3 font-semibold">{money(bal)}</td>
              <td className="px-4 py-3"><span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${a.status === 'Paid' ? 'bg-success-bg text-success-dark border border-success/30' : a.status === 'Partially Paid' ? 'bg-warning-bg text-warning-dark border border-warning/30' : a.status === 'Overdue' ? 'bg-error-bg text-error border border-error/30' : 'bg-slate-100 text-slate-700 border border-slate-200'}`}>{a.status}</span></td>
              <td className="px-4 py-3"><div className="flex justify-end gap-1">
                <button type="button" onClick={() => setView(a)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700"><Eye className="h-4 w-4" /></button>
                <button type="button" onClick={() => openEdit(a)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"><Pencil className="h-4 w-4" /></button>
                <button type="button" onClick={() => setConfirm(a)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
              </div></td>
            </tr>
          ) }) : <tr><td colSpan={14} className="p-8"><EmptyState title="No allocations" description="Allocate fees to students." /></td></tr>}</tbody>
        </table></div>
        <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="allocations" />
      </Panel>

      <Modal open={modal.open} onClose={() => setModal({ open: false, editing: null })} title={modal.editing ? 'Edit Allocation' : 'Allocate Fees'} width="max-w-3xl"
        footer={<><button type="button" onClick={() => setModal({ open: false, editing: null })} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button><button type="button" onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">Save</button></>}>
        <div className="space-y-4">
          <div><h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">Student Selection</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Branch"><select className={selectClass} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>{branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}</select></Field>
              <Field label="Academic Year"><select className={selectClass} value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })}>{academicYears.map((y) => <option key={y}>{y}</option>)}</select></Field>
              <Field label="Class"><select className={selectClass} value={form.class} onChange={(e) => setForm({ ...form, class: e.target.value })}><option value="">Select</option>{classes.map((c) => <option key={c}>{c}</option>)}</select></Field>
              <Field label="Section"><select className={selectClass} value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })}><option value="">Select</option>{sections.map((s) => <option key={s}>{s}</option>)}</select></Field>
              <Field label="Student" required error={errors.studentId}><select className={selectClass} value={form.studentId} onChange={(e) => pickStudent(e.target.value)}><option value="">Select student</option>{(eligibleStudents.length ? eligibleStudents : students).map((s) => <option key={s.id} value={s.id}>{s.admissionNo} - {s.name}</option>)}</select></Field>
              <Field label="Admission Number"><input className={inputClass} readOnly value={stInfo(form.studentId)?.admissionNo || ''} /></Field>
            </div>
          </div>
          <div><h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">Fees Allocation Information</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Fees Group" required error={errors.feesGroupId}><select className={selectClass} value={form.feesGroupId} onChange={(e) => setForm({ ...form, feesGroupId: e.target.value })}><option value="">Select group</option>{feesGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></Field>
              <Field label="Allocation Date" required error={errors.allocationDate}><input type="date" className={inputClass} value={form.allocationDate} onChange={(e) => setForm({ ...form, allocationDate: e.target.value })} /></Field>
              <Field label="Due Date" required error={errors.dueDate}><input type="date" className={inputClass} value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></Field>
              <Field label="Total Fees Amount" required error={errors.totalFees}><input type="number" className={inputClass} value={form.totalFees} onChange={(e) => setForm({ ...form, totalFees: e.target.value })} /></Field>
              <Field label="Discount Amount (optional)"><input type="number" className={inputClass} value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} /></Field>
              <Field label="Allocation Status"><select className={selectClass} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option>Allocated</option><option>Unpaid</option><option>Partially Paid</option><option>Paid</option><option>Overdue</option></select></Field>
              <div className="lg:col-span-3"><Field label="Remarks"><textarea className={inputClass} rows={2} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></Field></div>
            </div>
          </div>
        </div>
      </Modal>

      <Modal open={!!view} onClose={() => setView(null)} title="Allocation Details" width="max-w-xl"
        footer={<button type="button" onClick={() => setView(null)} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200">Close</button>}>
        {view && (() => { const st = stInfo(view.studentId); return <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2 text-xs text-slate-700">
          {[['Admission No', st?.admissionNo || view.studentId], ['Student', st?.name], ['Class', `${view.class} ${view.section}`], ['Fees Group', fgName(view.feesGroupId)], ['Total Fees', money(view.totalFees)], ['Discount', money(view.discount)], ['Allocated Date', fmtDate(view.allocationDate)], ['Due Date', fmtDate(view.dueDate)], ['Paid Amount', money(view.paidAmount)], ['Balance', money(balanceOf(view))], ['Status', view.status], ['Remarks', view.remarks || '—']].map(([k, v]) => <p key={k}><span className="font-bold text-slate-500">{k}:</span> {v}</p>)}
        </div> })()}
      </Modal>
      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} onConfirm={() => { deleteAllocation(confirm.id); setConfirm(null); toast.show('Allocation removed') }} title="Remove Allocation" message="Remove this fee allocation?" />
    </div>
  )
}
