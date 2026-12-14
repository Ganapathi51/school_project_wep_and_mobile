import { useMemo, useState } from 'react'
import { CalendarDays, Clock, Download, Edit2, Eye, Plus, Printer, Trash2, Users } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { daBranches, daAcademicYears, daClasses, daSections, daStudents, daTeachers, daStaff, daEmployees, participantTypes } from '../../../data/dailyActivitiesData'
import { useDailyActivitiesStore, addActivity, updateActivity, deleteActivity, getActiveCategories, getActiveStatuses, getCategory, getParticipantCount, resolveParticipantIds } from '../../../data/dailyActivitiesStore'
import { downloadTableCsv } from '../../../lib/tableExport'
import { PageHeader, Panel, SummaryCard, SearchBox, Field, Modal, ConfirmDialog, ToastHost, useToast, Paginator, inputClass, selectClass } from '../academic/AcademicUI'

const PAGE_SIZE = 10
const statusStyles = { emerald:'bg-success-bg text-success-dark border-success/30', blue:'bg-blue-50 text-blue-700 border-blue-200', amber:'bg-warning-bg text-warning-dark border-warning/30', rose:'bg-error-bg text-error border-error/30', slate:'bg-slate-100 text-slate-700 border-slate-200', violet:'bg-violet-50 text-violet-700 border-violet-200', gold:'bg-warning-bg text-warning-dark border-warning/30' }

function StatusBadge({ name, statuses }) {
  const def = statuses.find((s) => s.name === name)
  return <span className={cn('inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold', statusStyles[def?.color] || statusStyles.slate)}>{name}</span>
}
const fmtDate = (d) => d ? new Date(d+'T00:00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}) : '-'
const fmtTime = (t) => { if(!t) return ''; const [h,m]=t.split(':'); const hr=+h; return `${hr%12||12}:${m} ${hr>=12?'PM':'AM'}` }
function overlaps(a,b){ if(a.id===b.id) return false; if(String(a.branchId)!==String(b.branchId)||a.activityDate!==b.activityDate) return false; if(!a.startTime||!a.endTime||!b.startTime||!b.endTime) return false; return a.startTime<b.endTime && b.startTime<a.endTime }
function openPrint(title, head, rows) {
  const win = window.open('', '_blank', 'width=1100,height=800'); if(!win) throw new Error('Allow pop-ups to print.')
  const esc=(v)=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
  win.document.write(`<html><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font-family:Arial;padding:20px;color:#1e293b}h2{margin:0 0 4px;color:#0F3A78}p{margin:0 0 12px;font-size:11px;color:#64748b}table{width:100%;border-collapse:collapse;font-size:10.5px}th{background:#0F3A78;color:#fff;text-align:left;padding:6px}td{border-bottom:1px solid #e2e8f0;padding:5px}</style></head><body><h2>${esc(title)}</h2><p>Generated ${new Date().toLocaleString()} - JH School</p><table><thead><tr>${head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table><script>window.onload=()=>window.print()</script></body></html>`); win.document.close(); win.focus()
}
function MultiCheck({ label, options, values, onChange, disabled }) {
  const toggle = (v) => onChange(values.includes(v) ? values.filter(x=>x!==v) : [...values, v])
  return (<div><span className="text-[11px] font-bold text-slate-700">{label}</span><div className={cn('mt-1 flex flex-wrap gap-1.5 rounded-xl border border-slate-200 p-2 max-h-28 overflow-auto', disabled && 'opacity-50 pointer-events-none')}>
    {options.map((o)=>{ const val=typeof o==='string'?o:o.value; const lab=typeof o==='string'?o:o.label; const active=values.includes(val); return <button key={val} type="button" onClick={()=>toggle(val)} className={cn('rounded-lg border px-2 py-1 text-[10px] font-semibold', active?'bg-emerald-800 text-white border-emerald-800':'bg-white text-slate-600 border-slate-200 hover:bg-slate-50')}>{lab}</button> })}
    {options.length===0 && <span className="text-[10px] text-slate-400">No options</span>}</div></div>)
}
const emptyForm = (settings) => ({ branchId:'', academicYear: daAcademicYears[0]||'', activityName:'', categoryId:'', description:'', activityDate:'', startTime:'', endTime:'', venue:'', classes:[], sections:[], participantType: settings?.participant?.defaultParticipantType||'All Students', participantIds:[], assignedTeacherId:'', supportingStaffIds:[], imageData:'', instructions:'', requiredMaterials:'', remarks:'', status: settings?.config?.defaultActivityStatus||'Planned' })

export function Activities() {
  const store = useDailyActivitiesStore(); const { settings, categories, statuses, activities } = store
  const liveBranches = store.branches || daBranches
  const liveClasses = store.classes || daClasses
  const liveSections = store.sections || daSections
  const liveStudents = store.students || daStudents
  const liveEmployees = store.employees || daEmployees
  const liveTeachers = useMemo(() => liveEmployees.filter((e) => ['Teacher', 'Principal', 'Director', 'Admin'].includes(e.role)), [liveEmployees])
  const liveStaff = useMemo(() => liveEmployees.filter((e) => !['Teacher', 'Principal', 'Director', 'Admin'].includes(e.role)), [liveEmployees])
  const activeCategories = getActiveCategories(); const activeStatuses = getActiveStatuses()
  const { toast, notify, clearToast } = useToast()
  const [search,setSearch]=useState(''); const [page,setPage]=useState(1)
  const [filters,setFilters]=useState({ branch:'all', academicYear:'All', category:'All', className:'All', section:'All', status:'All', teacher:'All', from:'', to:'' })
  const [sortKey,setSortKey]=useState('date'); const [sortDir,setSortDir]=useState('desc')
  const [modal,setModal]=useState(null); const [form,setForm]=useState(null); const [errors,setErrors]=useState({})
  const [saving,setSaving]=useState(false); const [viewing,setViewing]=useState(null); const [deleting,setDeleting]=useState(null); const [statusTarget,setStatusTarget]=useState(null)

  const openAdd=()=>{ setForm(emptyForm(settings)); setErrors({}); setModal('add') }
  const openEdit=(a)=>{ setForm({...a, classes:a.classes||[], sections:a.sections||[], participantIds:a.participantIds||[], supportingStaffIds:a.supportingStaffIds||[]}); setErrors({}); setModal('edit') }
  const openView=(a)=>{ setViewing(a); setModal('view') }
  const close=()=>{ setModal(null); setForm(null); setViewing(null); setErrors({}) }

  const eligibleStudents = useMemo(()=>{ if(!form) return []; let pool=liveStudents.filter(s=>s.status!=='Deactivated'); if(form.branchId) pool=pool.filter(s=>String(s.branchId)===String(form.branchId)); if(form.classes?.length) pool=pool.filter(s=>form.classes.includes(s.class||s.className)); if(form.sections?.length) pool=pool.filter(s=>form.sections.includes(s.section)); return pool },[liveStudents,form?.branchId,form?.classes,form?.sections])

  const filtered = useMemo(()=>{ const q=search.trim().toLowerCase(); return activities.filter(a=>{ if(filters.branch!=='all'&&String(a.branchId)!==String(filters.branch)) return false; if(filters.academicYear!=='All'&&a.academicYear!==filters.academicYear) return false; if(filters.category!=='All'&&a.categoryId!==filters.category) return false; if(filters.className!=='All'&&!(a.classes||[]).includes(filters.className)) return false; if(filters.section!=='All'&&!(a.sections||[]).includes(filters.section)) return false; if(filters.status!=='All'&&a.status!==filters.status) return false; if(filters.teacher!=='All'&&a.assignedTeacherId!==filters.teacher) return false; if(filters.from&&a.activityDate<filters.from) return false; if(filters.to&&a.activityDate>filters.to) return false; if(q&&!`${a.activityName} ${a.id} ${a.venue||''} ${getCategory(a.categoryId)?.name||''}`.toLowerCase().includes(q)) return false; return true }) },[activities,filters,search,categories])

  const sorted = useMemo(()=>{ const keyers={date:a=>a.activityDate||'',name:a=>a.activityName||'',status:a=>a.status||'',category:a=>getCategory(a.categoryId)?.name||'',participants:a=>getParticipantCount(a)}; const k=keyers[sortKey]||keyers.date; return [...filtered].sort((a,b)=>{ const cmp=String(k(a)).localeCompare(String(k(b)),undefined,{numeric:true}); return sortDir==='asc'?cmp:-cmp }) },[filtered,sortKey,sortDir,categories])
  const totalPages=Math.max(1,Math.ceil(sorted.length/PAGE_SIZE)); const safePage=Math.min(page,totalPages); const pageRows=sorted.slice((safePage-1)*PAGE_SIZE,safePage*PAGE_SIZE)
  const toggleSort=(key)=>{ if(sortKey===key) setSortDir(d=>d==='asc'?'desc':'asc'); else { setSortKey(key); setSortDir('asc') } }
  const SortTh=({k,children,className})=> <th onClick={()=>toggleSort(k)} className={cn('cursor-pointer select-none',className)}>{children} {sortKey===k?(sortDir==='asc'?'▲':'▼'):''}</th>

  const summary = useMemo(()=>{ const today=new Date().toISOString().slice(0,10); return { total:filtered.length, completed:filtered.filter(a=>a.status==='Completed').length, upcoming:filtered.filter(a=>a.status!=='Cancelled'&&a.activityDate>=today).length, cats:new Set(filtered.map(a=>a.categoryId)).size } },[filtered])

  const validate = (draft) => { const e={}; if(!draft.activityName?.trim()) e.activityName='Activity name is required.'; if(!draft.categoryId) e.categoryId='Category is required.'; if(!draft.branchId) e.branchId='Branch is required.'; if(!draft.academicYear) e.academicYear='Academic year is required.'; if(!draft.activityDate) e.activityDate='Activity date is required.'; if(draft.startTime&&draft.endTime&&draft.startTime>=draft.endTime) e.endTime='End time must be after start time.'; if(settings.config.requireActivityDescription&&!draft.description?.trim()) e.description='Description is required.'; if(settings.config.requireVenue&&!draft.venue?.trim()) e.venue='Venue is required.'; if(settings.config.requireAssignedTeacher&&!draft.assignedTeacherId) e.assignedTeacherId='Assigned teacher is required.'; if(draft.participantType==='Selected Classes'&&!draft.classes?.length) e.classes='Select at least one class.'; if(draft.participantType==='Selected Sections'&&(!draft.classes?.length||!draft.sections?.length)) e.sections='Select class(es) and section(s).'; if(draft.participantType==='Individual Students'&&!draft.participantIds?.length) e.participantIds='Select at least one student.'; if(!draft.status) e.status='Status is required.'; return e }

  const onSave = (e) => { e.preventDefault(); if(!form) return; const errs=validate(form); setErrors(errs); if(Object.keys(errs).length){ notify('Please fix validation errors.','error'); return } const resolved=form.participantType==='Individual Students'?form.participantIds:resolveParticipantIds(form); const payload={...form, participantIds:resolved, classes:form.classes||[], sections:form.sections||[], supportingStaffIds:form.supportingStaffIds||[]}; if(!settings.config.allowOverlappingActivities){ const candidate={...payload,id:form.id||'__new__'}; const conflict=activities.find(a=>overlaps(candidate,a)); if(conflict){ notify(`Overlaps with "${conflict.activityName}" (${conflict.startTime}-${conflict.endTime}).`,'error'); return } } setSaving(true); try{ if(modal==='add') addActivity(payload); else updateActivity(form.id,payload); const msg = modal==='add' ? (settings.notifications?.onCreate ? 'Activity created successfully (notification sent).' : 'Activity created successfully.') : (settings.notifications?.onUpdate ? 'Activity updated successfully (notification sent).' : 'Activity updated successfully.'); notify(msg); close() } catch { notify('Failed to save activity.','error') } finally { setSaving(false) } }
  const confirmDelete = () => { if(!deleting) return; deleteActivity(deleting.id); notify('Activity deleted.'); setDeleting(null) }
  const confirmStatusChange = () => { if(!statusTarget) return; updateActivity(statusTarget.activity.id,{status:statusTarget.next}); if(statusTarget.next==='Cancelled'&&settings.notifications?.onCancel) notify('Notification: Activity cancelled.'); else notify(`Status updated to ${statusTarget.next}.`); setStatusTarget(null) }

  const exportCsv = () => { try { const head=['ID','Activity','Category','Date','Time','Venue','Participants','Assigned Teacher','Status','Branch']; const rows=sorted.map(a=>[a.id,a.activityName,getCategory(a.categoryId)?.name||'-',fmtDate(a.activityDate),`${fmtTime(a.startTime)}-${fmtTime(a.endTime)}`,a.venue||'-',getParticipantCount(a),liveEmployees.find(e=>e.id===a.assignedTeacherId)?.name||'-',a.status,liveBranches.find(b=>String(b.id)===String(a.branchId))?.name||a.branchId]); downloadTableCsv('activities.csv',[head,...rows]); notify('CSV exported.') } catch(e){ notify(e.message||'Export failed.','error') } }
  const printList = () => { try { const head=['ID','Activity','Category','Date','Time','Venue','Participants','Teacher','Status']; const rows=sorted.map(a=>[a.id,a.activityName,getCategory(a.categoryId)?.name||'-',fmtDate(a.activityDate),`${fmtTime(a.startTime)}-${fmtTime(a.endTime)}`,a.venue||'-',getParticipantCount(a),liveEmployees.find(e=>e.id===a.assignedTeacherId)?.name||'-',a.status]); openPrint('Daily Activities',head,rows) } catch(e){ notify(e.message,'error') } }

  const setF=(k,v)=>setForm(f=>({...f,[k]:v})); const setFs=(p)=>setForm(f=>({...f,...p}))

  return (
    <div className="space-y-5">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader icon={CalendarDays} title="Activities" subtitle="Create, manage and track daily activities across branches.">
        <button onClick={exportCsv} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-3.5 w-3.5"/>CSV</button>
        <button onClick={printList} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Printer className="h-3.5 w-3.5"/>Print</button>
        <button onClick={openAdd} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-900"><Plus className="h-4 w-4 text-gold"/>Add Activity</button>
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Total Activities" value={summary.total} hint="In current view" tone="emerald" icon={CalendarDays} />
        <SummaryCard label="Upcoming / Active" value={summary.upcoming} hint="Not cancelled, date >= today" tone="blue" icon={Clock} />
        <SummaryCard label="Completed" value={summary.completed} hint="Marked completed" tone="gold" icon={Users} />
        <SummaryCard label="Categories In Use" value={summary.cats} hint="Distinct categories" tone="slate" icon={CalendarDays} />
      </div>

      <Panel className="p-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
          <SearchBox value={search} onChange={(v)=>{setSearch(v); setPage(1)}} placeholder="Search activity, venue, id..." />
          <select value={filters.branch} onChange={(e)=>{setFilters(f=>({...f,branch:e.target.value})); setPage(1)}} className={selectClass}><option value="all">All Branches</option>{liveBranches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
          <select value={filters.academicYear} onChange={(e)=>{setFilters(f=>({...f,academicYear:e.target.value})); setPage(1)}} className={selectClass}><option value="All">All Years</option>{daAcademicYears.map(y=><option key={y} value={y}>{y}</option>)}</select>
          <select value={filters.category} onChange={(e)=>{setFilters(f=>({...f,category:e.target.value})); setPage(1)}} className={selectClass}><option value="All">All Categories</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <select value={filters.status} onChange={(e)=>{setFilters(f=>({...f,status:e.target.value})); setPage(1)}} className={selectClass}><option value="All">All Statuses</option>{statuses.map(s=><option key={s.id} value={s.name}>{s.name}</option>)}</select>
          <select value={filters.className} onChange={(e)=>{setFilters(f=>({...f,className:e.target.value})); setPage(1)}} className={selectClass}><option value="All">All Classes</option>{liveClasses.map(c=><option key={c} value={c}>{c}</option>)}</select>
          <select value={filters.section} onChange={(e)=>{setFilters(f=>({...f,section:e.target.value})); setPage(1)}} className={selectClass}><option value="All">All Sections</option>{liveSections.map(s=><option key={s} value={s}>{s}</option>)}</select>
          <select value={filters.teacher} onChange={(e)=>{setFilters(f=>({...f,teacher:e.target.value})); setPage(1)}} className={selectClass}><option value="All">All Teachers</option>{liveTeachers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>
          <input type="date" value={filters.from} onChange={(e)=>{setFilters(f=>({...f,from:e.target.value})); setPage(1)}} className={inputClass} />
          <input type="date" value={filters.to} onChange={(e)=>{setFilters(f=>({...f,to:e.target.value})); setPage(1)}} className={inputClass} />
        </div>
        <div className="text-[11px] text-slate-500">Showing <span className="font-bold text-slate-700">{sorted.length}</span> activities</div>
      </Panel>

      <Panel className="overflow-hidden">
        <div className="overflow-x-auto"><table className="w-full text-left text-xs min-w-[1100px]">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200"><tr>
            <SortTh k="date" className="p-3">Date</SortTh><SortTh k="name" className="p-3">Activity</SortTh><SortTh k="category" className="p-3">Category</SortTh>
            <th className="p-3">Class/Section</th><th className="p-3">Time / Venue</th><SortTh k="participants" className="p-3">Participants</SortTh>
            <th className="p-3">Teacher</th><SortTh k="status" className="p-3">Status</SortTh><th className="p-3 text-right">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">
            {pageRows.length===0 && <tr><td colSpan={9} className="p-8 text-center text-slate-500">No activities found for the selected filters.</td></tr>}
            {pageRows.map((a)=>{ const cat=getCategory(a.categoryId); const teacher=liveEmployees.find(e=>e.id===a.assignedTeacherId); return (
              <tr key={a.id} className="hover:bg-slate-50/70">
                <td className="p-3 whitespace-nowrap">{fmtDate(a.activityDate)}</td>
                <td className="p-3"><div className="font-semibold text-slate-800">{a.activityName}</div><div className="text-[10px] text-slate-400">{a.id}</div></td>
                <td className="p-3">{cat?.name||'-'}</td>
                <td className="p-3">{(a.classes||[]).join(', ')||'All'} {(a.sections||[]).length?`/ ${(a.sections||[]).join(',')}`:''}</td>
                <td className="p-3"><div>{fmtTime(a.startTime)} - {fmtTime(a.endTime)}</div><div className="text-[10px] text-slate-400">{a.venue||'-'}</div></td>
                <td className="p-3 font-semibold">{getParticipantCount(a)}</td>
                <td className="p-3">{teacher?.name||'-'}</td>
                <td className="p-3"><StatusBadge name={a.status} statuses={statuses} /></td>
                <td className="p-3"><div className="flex justify-end gap-1">
                  <button onClick={()=>openView(a)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600" title="View"><Eye className="h-4 w-4"/></button>
                  <button onClick={()=>openEdit(a)} className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-700" title="Edit"><Edit2 className="h-4 w-4"/></button>
                  <button onClick={()=>setStatusTarget({activity:a,next:a.status==='Completed'?'Planned':'Completed'})} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-700 text-[10px] font-bold" title="Quick status toggle">S</button>
                  <button onClick={()=>setDeleting(a)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600" title="Delete"><Trash2 className="h-4 w-4"/></button>
                </div></td>
              </tr>) })}
          </tbody>
        </table></div>
        {totalPages>1 && <Paginator page={safePage} setPage={setPage} total={sorted.length} pageSize={PAGE_SIZE} label="activities" />}
      </Panel>

      <Modal open={modal==='add'||modal==='edit'} onClose={close} title={modal==='add'?'Create Activity':'Edit Activity'} subtitle="Fill in activity details" icon={CalendarDays} size="xl"
        footer={<><button type="button" onClick={close} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button><button type="submit" form="da-activity-form" disabled={saving} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-60">{saving?'Saving...':'Save Activity'}</button></>}>
        {form && (
          <form id="da-activity-form" onSubmit={onSave} className="space-y-4 text-xs">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Activity Name" required error={errors.activityName}><input value={form.activityName} onChange={e=>setF('activityName',e.target.value)} className={inputClass} /></Field>
              <Field label="Category" required error={errors.categoryId}><select value={form.categoryId} onChange={e=>setF('categoryId',e.target.value)} className={selectClass}><option value="">Select</option>{activeCategories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
              <Field label="Status" required error={errors.status}><select value={form.status} onChange={e=>setF('status',e.target.value)} className={selectClass}>{activeStatuses.map(s=><option key={s.id} value={s.name}>{s.name}</option>)}</select></Field>
              <Field label="Branch" required error={errors.branchId}><select value={form.branchId} onChange={e=>setFs({branchId:e.target.value, participantIds:[]})} className={selectClass}><option value="">Select</option>{liveBranches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
              <Field label="Academic Year" required error={errors.academicYear}><select value={form.academicYear} onChange={e=>setF('academicYear',e.target.value)} className={selectClass}><option value="">Select</option>{daAcademicYears.map(y=><option key={y} value={y}>{y}</option>)}</select></Field>
              <Field label="Venue" required={settings.config.requireVenue} error={errors.venue}><input value={form.venue} onChange={e=>setF('venue',e.target.value)} className={inputClass} placeholder="e.g. Main Hall" /></Field>
              <Field label="Activity Date" required error={errors.activityDate}><input type="date" value={form.activityDate} onChange={e=>setF('activityDate',e.target.value)} className={inputClass} /></Field>
              <Field label="Start Time"><input type="time" value={form.startTime} onChange={e=>setF('startTime',e.target.value)} className={inputClass} /></Field>
              <Field label="End Time" error={errors.endTime}><input type="time" value={form.endTime} onChange={e=>setF('endTime',e.target.value)} className={inputClass} /></Field>
            </div>
            <Field label="Description" required={settings.config.requireActivityDescription} error={errors.description}><textarea value={form.description} onChange={e=>setF('description',e.target.value)} rows={2} className={inputClass} /></Field>
            <div className="rounded-xl border border-slate-200 p-3 space-y-3">
              <div className="text-[11px] font-bold text-slate-800">Participants</div>
              <Field label="Participant Type"><select value={form.participantType} onChange={e=>setFs({participantType:e.target.value, participantIds:[]})} className={selectClass}>{participantTypes.map(p=><option key={p} value={p}>{p}</option>)}</select></Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <MultiCheck label="Class(es)" options={liveClasses} values={form.classes||[]} onChange={v=>setFs({classes:v, participantIds:[]})} disabled={!settings.participant.allowMultipleClassSelection && (form.classes||[]).length>=1} />
                <MultiCheck label="Section(s)" options={liveSections} values={form.sections||[]} onChange={v=>setFs({sections:v, participantIds:[]})} disabled={!settings.participant.allowMultipleSectionSelection && (form.sections||[]).length>=1} />
              </div>
              {(errors.classes||errors.sections) && <div className="text-[10px] font-semibold text-rose-600">{errors.classes||errors.sections}</div>}
              {form.participantType==='Individual Students' && settings.participant.allowIndividualStudentSelection && (
                <div><span className="text-[11px] font-bold text-slate-700">Select Students</span>
                  <div className="mt-1 max-h-40 overflow-auto rounded-xl border border-slate-200 p-2 space-y-1">
                    {eligibleStudents.length===0 && <div className="text-[10px] text-slate-400">No students for selected branch/class/section.</div>}
                    {eligibleStudents.map(s=>{ const checked=(form.participantIds||[]).includes(s.id); return <label key={s.id} className="flex items-center gap-2 text-[11px]"><input type="checkbox" checked={checked} onChange={()=>{ const ids=form.participantIds||[]; setF('participantIds', checked?ids.filter(x=>x!==s.id):[...ids,s.id]) }} /> <span className="font-medium">{s.name}</span> <span className="text-slate-400">({s.class||s.className}-{s.section})</span></label> })}
                  </div>{errors.participantIds && <span className="text-[10px] font-semibold text-rose-600">{errors.participantIds}</span>}</div>
              )}
              <div className="text-[10px] text-slate-500">Resolved participants: <span className="font-bold text-slate-800">{(form.participantType==='Individual Students'?(form.participantIds||[]).length:resolveParticipantIds(form).length)}</span></div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Assigned Teacher" required={settings.config.requireAssignedTeacher} error={errors.assignedTeacherId}><select value={form.assignedTeacherId} onChange={e=>setF('assignedTeacherId',e.target.value)} className={selectClass} disabled={!settings.participant.allowTeacherAssignment}><option value="">Select teacher</option>{liveTeachers.map(t=><option key={t.id} value={t.id}>{t.name} ({t.role})</option>)}</select></Field>
              {settings.participant.allowSupportingStaffAssignment && <MultiCheck label="Supporting Staff" options={liveStaff.map(s=>({value:s.id,label:`${s.name} (${s.role})`}))} values={form.supportingStaffIds||[]} onChange={v=>setF('supportingStaffIds',v)} />}
            </div>
            <div className="grid gap-3 sm:grid-cols-2"><Field label="Instructions / Notes"><textarea value={form.instructions} onChange={e=>setF('instructions',e.target.value)} rows={2} className={inputClass} /></Field><Field label="Required Materials"><textarea value={form.requiredMaterials} onChange={e=>setF('requiredMaterials',e.target.value)} rows={2} className={inputClass} /></Field></div>
            <Field label="Remarks"><input value={form.remarks} onChange={e=>setF('remarks',e.target.value)} className={inputClass} /></Field>
            {settings.config.allowImageAttachments && <Field label="Attachment (Image)"><input type="file" accept="image/*" onChange={e=>{ const file=e.target.files?.[0]; if(!file) return setF('imageData',''); const r=new FileReader(); r.onload=()=>setF('imageData',r.result); r.readAsDataURL(file) }} className={inputClass} />{form.imageData && <img src={form.imageData} alt="attachment" className="mt-2 h-20 w-auto rounded-lg border" />}</Field>}
          </form>
        )}
      </Modal>

      <Modal open={modal==='view' && !!viewing} onClose={close} title={viewing?.activityName||'Activity Details'} subtitle={viewing?.id} icon={Eye} size="lg" footer={<button onClick={close} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Close</button>}>
        {viewing && (()=>{ const cat=getCategory(viewing.categoryId); const teacher=liveEmployees.find(e=>e.id===viewing.assignedTeacherId); const branch=liveBranches.find(b=>String(b.id)===String(viewing.branchId)); const participants=liveStudents.filter(s=>resolveParticipantIds(viewing).includes(s.id)); return (
          <div className="space-y-4 text-xs">
            <div className="grid gap-3 sm:grid-cols-2"><Info label="Category" value={cat?.name} /><Info label="Status" value={<StatusBadge name={viewing.status} statuses={statuses} />} /><Info label="Branch" value={branch?.name} /><Info label="Academic Year" value={viewing.academicYear} /><Info label="Date" value={fmtDate(viewing.activityDate)} /><Info label="Time" value={`${fmtTime(viewing.startTime)} - ${fmtTime(viewing.endTime)}`} /><Info label="Venue" value={viewing.venue||'-'} /><Info label="Assigned Teacher" value={teacher?.name||'-'} /><Info label="Classes" value={(viewing.classes||[]).join(', ')||'All'} /><Info label="Sections" value={(viewing.sections||[]).join(', ')||'All'} /></div>
            <Info label="Description" value={viewing.description||'-'} /><Info label="Instructions" value={viewing.instructions||'-'} /><Info label="Required Materials" value={viewing.requiredMaterials||'-'} /><Info label="Remarks" value={viewing.remarks||'-'} />
            {viewing.imageData && <div><div className="text-[11px] font-bold text-slate-700 mb-1">Attachment</div><img src={viewing.imageData} alt="attachment" className="h-32 w-auto rounded-lg border" /></div>}
            <div><div className="text-[11px] font-bold text-slate-700 mb-1">Participants ({participants.length})</div><div className="max-h-40 overflow-auto rounded-xl border border-slate-200"><table className="w-full text-[11px]"><thead className="bg-slate-50"><tr><th className="p-2 text-left">Name</th><th className="p-2 text-left">Class</th><th className="p-2 text-left">Section</th></tr></thead><tbody>{participants.map(p=><tr key={p.id} className="border-t border-slate-100"><td className="p-2">{p.name}</td><td className="p-2">{p.class}</td><td className="p-2">{p.section}</td></tr>)}{participants.length===0 && <tr><td colSpan={3} className="p-3 text-slate-400">No participants resolved.</td></tr>}</tbody></table></div></div>
          </div>) })()}
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={()=>setDeleting(null)} onConfirm={confirmDelete} title="Delete activity?" message={deleting?`Delete "${deleting.activityName}"? This cannot be undone.`:''} confirmLabel="Yes, Delete" tone="danger" />
      <ConfirmDialog open={!!statusTarget} onClose={()=>setStatusTarget(null)} onConfirm={confirmStatusChange} title="Update status?" message={statusTarget?`Change status of "${statusTarget.activity.activityName}" to ${statusTarget.next}?`:''} confirmLabel="Update" tone="warn" />
    </div>
  )
}
function Info({ label, value }) { return <div><div className="text-[10px] uppercase tracking-wide font-bold text-slate-400">{label}</div><div className="mt-0.5 font-medium text-slate-800">{value ?? '-'}</div></div> }
