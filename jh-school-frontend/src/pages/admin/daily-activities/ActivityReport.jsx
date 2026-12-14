import { useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { BarChart3, Calendar, CheckCircle2, Download, Eye, FileText, List, Printer } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { daBranches, daAcademicYears, daClasses, daSections, daEmployees } from '../../../data/dailyActivitiesData'
import { useDailyActivitiesStore, getCategory, getParticipantCount, getParticipantsForActivity } from '../../../data/dailyActivitiesStore'
import { downloadTableCsv } from '../../../lib/tableExport'
import { PageHeader, Panel, SummaryCard, SearchBox, Modal, ToastHost, useToast, Paginator, selectClass } from '../academic/AcademicUI'

const statusStyles = {
  emerald: 'bg-success-bg text-success-dark border-success/30', blue: 'bg-blue-50 text-blue-700 border-blue-200',
  amber: 'bg-warning-bg text-warning-dark border-warning/30', rose: 'bg-error-bg text-error border-error/30',
  slate: 'bg-slate-100 text-slate-700 border-slate-200', violet: 'bg-violet-50 text-violet-700 border-violet-200',
  gold: 'bg-warning-bg text-warning-dark border-warning/30',
}
function Badge({ name, statuses }) {
  const def = statuses.find((s) => s.name === name)
  return <span className={cn('inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold', statusStyles[def?.color] || statusStyles.slate)}>{name}</span>
}
const fmtDate = (d) => d ? new Date(d+'T00:00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}) : '-'
const fmtTime = (t) => { if(!t) return ''; const [h,m]=t.split(':'); const hr=+h; return `${hr%12||12}:${m} ${hr>=12?'PM':'AM'}` }
const DAY_LABELS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
const PAGE_SIZE = 10

function monthMatrix(year, month) {
  const first = new Date(year, month, 1)
  const startDay = first.getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells = []
  for (let i = 0; i < startDay; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

function BarChart({ data, labelKey='label', valueKey='value', color='#0F3A78' }) {
  const max = Math.max(1, ...data.map(d=>d[valueKey]||0))
  return (
    <div className="space-y-2">
      {data.map((d, i) => (
        <div key={i} className="flex items-center gap-2 text-[11px]">
          <div className="w-28 truncate text-slate-600 font-medium" title={d[labelKey]}>{d[labelKey]}</div>
          <div className="flex-1 h-4 rounded bg-slate-100 overflow-hidden"><div className="h-full rounded" style={{ width: `${Math.round(((d[valueKey]||0)/max)*100)}%`, background: color }} /></div>
          <div className="w-8 text-right font-bold text-slate-800">{d[valueKey]}</div>
        </div>
      ))}
      {data.length===0 && <div className="text-[11px] text-slate-400">No data</div>}
    </div>
  )
}

export function ActivityReport() {
  const outletCtx = useOutletContext() || {}
  const globalBranch = outletCtx.selectedBranch || 'all'
  const store = useDailyActivitiesStore()
  const { activities, categories, statuses } = store
  const { toast, notify, clearToast } = useToast()

  const [view, setView] = useState('list')
  const [filters, setFilters] = useState({ branch: globalBranch, academicYear: 'All', category: 'All', className: 'All', section: 'All', status: 'All', from: '', to: '' })
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [viewing, setViewing] = useState(null)
  const [calMonth, setCalMonth] = useState(() => { const d=new Date(); return { y:d.getFullYear(), m:d.getMonth() } })
  const [dayModal, setDayModal] = useState(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return activities.filter((a) => {
      if (filters.branch !== 'all' && String(a.branchId) !== String(filters.branch)) return false
      if (filters.academicYear !== 'All' && a.academicYear !== filters.academicYear) return false
      if (filters.category !== 'All' && a.categoryId !== filters.category) return false
      if (filters.className !== 'All' && !(a.classes||[]).includes(filters.className)) return false
      if (filters.section !== 'All' && !(a.sections||[]).includes(filters.section)) return false
      if (filters.status !== 'All' && a.status !== filters.status) return false
      if (filters.from && a.activityDate < filters.from) return false
      if (filters.to && a.activityDate > filters.to) return false
      if (q && !`${a.activityName} ${a.id} ${getCategory(a.categoryId)?.name||''}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [activities, filters, search, categories])

  const sorted = useMemo(() => [...filtered].sort((a,b)=> (b.activityDate||'').localeCompare(a.activityDate||'')), [filtered])
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageRows = sorted.slice((safePage-1)*PAGE_SIZE, safePage*PAGE_SIZE)

  const summary = useMemo(() => ({
    total: filtered.length,
    upcoming: filtered.filter(a=>a.status!=='Completed' && a.status!=='Cancelled').length,
    completed: filtered.filter(a=>a.status==='Completed').length,
    cancelled: filtered.filter(a=>a.status==='Cancelled').length,
  }), [filtered])

  const byCategory = useMemo(() => {
    const map = {}
    filtered.forEach(a => { const n = getCategory(a.categoryId)?.name || 'Unknown'; map[n]=(map[n]||0)+1 })
    return Object.entries(map).map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value)
  }, [filtered, categories])
  const byStatus = useMemo(() => {
    const map = {}; filtered.forEach(a=>{ map[a.status]=(map[a.status]||0)+1 }); return Object.entries(map).map(([label,value])=>({label,value}))
  }, [filtered])

  const exportCsv = () => {
    try {
      const head = ['ID','Activity','Category','Date','Time','Branch','Class','Section','Participants','Teacher','Status']
      const liveEmployees = store.employees || daEmployees
      const liveBranches = store.branches || daBranches
      const rows = sorted.map(a => [a.id,a.activityName,getCategory(a.categoryId)?.name||'-',fmtDate(a.activityDate),`${fmtTime(a.startTime)}-${fmtTime(a.endTime)}`,liveBranches.find(b=>String(b.id)===String(a.branchId))?.name||a.branchId,(a.classes||[]).join(','),(a.sections||[]).join(','),getParticipantCount(a),liveEmployees.find(e=>e.id===a.assignedTeacherId)?.name||'-',a.status])
      downloadTableCsv('activity-report.csv', [head, ...rows]); notify('CSV exported.')
    } catch(e){ notify(e.message||'Export failed.', 'error') }
  }
  const printReport = () => {
    try {
      const win = window.open('', '_blank', 'width=1100,height=800'); if(!win) throw new Error('Allow pop-ups.')
      const esc=(v)=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      const head=['Activity','Category','Date','Time','Venue','Participants','Status']
      const rows=sorted.map(a=>[a.activityName,getCategory(a.categoryId)?.name||'-',fmtDate(a.activityDate),`${fmtTime(a.startTime)}-${fmtTime(a.endTime)}`,a.venue||'-',getParticipantCount(a),a.status])
      win.document.write(`<html><head><meta charset="utf-8"><title>Activity Report</title><style>body{font-family:Arial;padding:20px;color:#1e293b}h2{color:#0F3A78;margin:0 0 4px}table{width:100%;border-collapse:collapse;font-size:11px}th{background:#0F3A78;color:#fff;padding:6px;text-align:left}td{border-bottom:1px solid #e2e8f0;padding:5px}</style></head><body><h2>Activity Report</h2><p style="font-size:11px;color:#64748b">Generated ${new Date().toLocaleString()}</p><table><thead><tr>${head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table><script>window.onload=()=>window.print()</script></body></html>`)
      win.document.close(); win.focus()
    } catch(e){ notify(e.message, 'error') }
  }

  const calCells = monthMatrix(calMonth.y, calMonth.m)
  const calMonthStr = `${calMonth.y}-${String(calMonth.m+1).padStart(2,'0')}`
  const activitiesByDay = useMemo(() => {
    const map = {}
    filtered.filter(a => (a.activityDate||'').startsWith(calMonthStr)).forEach(a => { const d = parseInt(a.activityDate.slice(8,10),10); (map[d]=map[d]||[]).push(a) })
    return map
  }, [filtered, calMonthStr])

  return (
    <div className="space-y-5">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader icon={FileText} title="Activity Report" subtitle="Calendar and list views of activities with analytics from live data.">
        <div className="flex rounded-xl border border-slate-200 overflow-hidden">
          <button onClick={()=>setView('list')} className={cn('px-3 py-2 text-xs font-bold flex items-center gap-1.5', view==='list'?'bg-emerald-800 text-white':'bg-white text-slate-600')}><List className="h-3.5 w-3.5"/>List</button>
          <button onClick={()=>setView('calendar')} className={cn('px-3 py-2 text-xs font-bold flex items-center gap-1.5 border-l border-slate-200', view==='calendar'?'bg-emerald-800 text-white':'bg-white text-slate-600')}><Calendar className="h-3.5 w-3.5"/>Calendar</button>
        </div>
        <button onClick={exportCsv} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-3.5 w-3.5"/>CSV</button>
        <button onClick={printReport} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Printer className="h-3.5 w-3.5"/>Print</button>
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Total Activities" value={summary.total} tone="emerald" icon={FileText} />
        <SummaryCard label="Upcoming / Ongoing" value={summary.upcoming} tone="blue" icon={Calendar} />
        <SummaryCard label="Completed" value={summary.completed} tone="gold" icon={CheckCircle2} />
        <SummaryCard label="Cancelled" value={summary.cancelled} tone="rose" icon={BarChart3} />
      </div>

      <Panel className="p-4"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
        <SearchBox value={search} onChange={(v)=>{setSearch(v); setPage(1)}} placeholder="Search activities..." />
        <select value={filters.branch} onChange={e=>setFilters(f=>({...f,branch:e.target.value}))} className={selectClass}><option value="all">All Branches</option>{(store.branches || daBranches).map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
        <select value={filters.academicYear} onChange={e=>setFilters(f=>({...f,academicYear:e.target.value}))} className={selectClass}><option value="All">All Years</option>{daAcademicYears.map(y=><option key={y} value={y}>{y}</option>)}</select>
        <select value={filters.category} onChange={e=>setFilters(f=>({...f,category:e.target.value}))} className={selectClass}><option value="All">All Categories</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select value={filters.status} onChange={e=>setFilters(f=>({...f,status:e.target.value}))} className={selectClass}><option value="All">All Statuses</option>{statuses.map(s=><option key={s.id} value={s.name}>{s.name}</option>)}</select>
        <select value={filters.className} onChange={e=>setFilters(f=>({...f,className:e.target.value}))} className={selectClass}><option value="All">All Classes</option>{(store.classes || daClasses).map(c=><option key={c} value={c}>{c}</option>)}</select>
        <select value={filters.section} onChange={e=>setFilters(f=>({...f,section:e.target.value}))} className={selectClass}><option value="All">All Sections</option>{(store.sections || daSections).map(s=><option key={s} value={s}>{s}</option>)}</select>
        <input type="date" value={filters.from} onChange={e=>setFilters(f=>({...f,from:e.target.value}))} className={selectClass} />
        <input type="date" value={filters.to} onChange={e=>setFilters(f=>({...f,to:e.target.value}))} className={selectClass} />
      </div></Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="p-4"><div className="text-sm font-bold text-slate-900 mb-3">Activities by Category</div><BarChart data={byCategory} color="#0F3A78" /></Panel>
        <Panel className="p-4"><div className="text-sm font-bold text-slate-900 mb-3">Activities by Status</div><BarChart data={byStatus} color="#F59E0B" /></Panel>
      </div>

      {view === 'list' && (
        <Panel className="overflow-hidden">
          <div className="overflow-x-auto"><table className="w-full text-left text-xs min-w-[900px]">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200"><tr>
              <th className="p-3">Date</th><th className="p-3">Activity</th><th className="p-3">Category</th><th className="p-3">Class/Section</th><th className="p-3">Time</th><th className="p-3">Venue</th><th className="p-3">Participants</th><th className="p-3">Teacher</th><th className="p-3">Status</th><th className="p-3 text-right">View</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.length===0 && <tr><td colSpan={10} className="p-8 text-center text-slate-500">No activities match filters.</td></tr>}
              {pageRows.map(a=>(
                <tr key={a.id} className="hover:bg-slate-50/70">
                  <td className="p-3 whitespace-nowrap">{fmtDate(a.activityDate)}</td>
                  <td className="p-3 font-semibold text-slate-800">{a.activityName}</td>
                  <td className="p-3">{getCategory(a.categoryId)?.name||'-'}</td>
                  <td className="p-3">{(a.classes||[]).join(', ')||'All'} {(a.sections||[]).length?`/ ${(a.sections||[]).join(',')}`:''}</td>
                  <td className="p-3 whitespace-nowrap">{fmtTime(a.startTime)} - {fmtTime(a.endTime)}</td>
                  <td className="p-3">{a.venue||'-'}</td>
                  <td className="p-3 font-semibold">{getParticipantCount(a)}</td>
                  <td className="p-3">{(store.employees || daEmployees).find(e=>e.id===a.assignedTeacherId)?.name||'-'}</td>
                  <td className="p-3"><Badge name={a.status} statuses={statuses} /></td>
                  <td className="p-3 text-right"><button onClick={()=>setViewing(a)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"><Eye className="h-4 w-4"/></button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
          {totalPages>1 && <Paginator page={safePage} setPage={setPage} total={sorted.length} pageSize={PAGE_SIZE} label="activities" />}
        </Panel>
      )}

      {view === 'calendar' && (
        <Panel className="p-4">
          <div className="flex items-center justify-between mb-3">
            <button onClick={()=>setCalMonth(({y,m})=> m===0?{y:y-1,m:11}:{y,m:m-1})} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold">Prev</button>
            <div className="text-sm font-bold text-slate-900">{new Date(calMonth.y, calMonth.m, 1).toLocaleString('en-GB',{month:'long', year:'numeric'})}</div>
            <button onClick={()=>setCalMonth(({y,m})=> m===11?{y:y+1,m:0}:{y,m:m+1})} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold">Next</button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-500 mb-1">{DAY_LABELS.map(d=><div key={d} className="py-1">{d}</div>)}</div>
          <div className="grid grid-cols-7 gap-1">
            {calCells.map((day, idx) => {
              const acts = day ? (activitiesByDay[day]||[]) : []
              return (
                <button key={idx} type="button" disabled={!day} onClick={()=> day && acts.length && setDayModal({day, acts})}
                  className={cn('min-h-[72px] rounded-lg border p-1.5 text-left align-top', day ? 'bg-white border-slate-200 hover:border-emerald-300' : 'bg-slate-50 border-transparent', acts.length && 'cursor-pointer')}>
                  {day && <>
                    <div className="text-[11px] font-bold text-slate-700">{day}</div>
                    <div className="mt-1 space-y-0.5">
                      {acts.slice(0,2).map(a=><div key={a.id} className="truncate rounded bg-emerald-50 px-1 py-0.5 text-[9px] font-semibold text-emerald-800">{a.activityName}</div>)}
                      {acts.length>2 && <div className="text-[9px] font-bold text-slate-500">+{acts.length-2} more</div>}
                    </div>
                  </>}
                </button>
              )
            })}
          </div>
        </Panel>
      )}

      <Modal open={!!dayModal} onClose={()=>setDayModal(null)} title={`Activities on ${dayModal?.day ? new Date(calMonth.y, calMonth.m, dayModal.day).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}) : ''}`} subtitle={`${dayModal?.acts?.length||0} activities`} icon={Calendar} size="lg"
        footer={<button onClick={()=>setDayModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Close</button>}>
        <div className="space-y-2">{(dayModal?.acts||[]).map(a=>(
          <div key={a.id} className="rounded-xl border border-slate-200 p-3 text-xs flex items-start justify-between gap-3">
            <div><div className="font-bold text-slate-800">{a.activityName}</div><div className="text-slate-500">{getCategory(a.categoryId)?.name} • {fmtTime(a.startTime)}-{fmtTime(a.endTime)} • {a.venue||'-'}</div></div>
            <div className="flex items-center gap-2"><Badge name={a.status} statuses={statuses} /><button onClick={()=>{ setViewing(a); setDayModal(null) }} className="p-1 rounded hover:bg-slate-100"><Eye className="h-4 w-4"/></button></div>
          </div>
        ))}</div>
      </Modal>

      <Modal open={!!viewing} onClose={()=>setViewing(null)} title={viewing?.activityName||'Activity'} subtitle={viewing?.id} icon={Eye} size="lg"
        footer={<button onClick={()=>setViewing(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Close</button>}>
        {viewing && (
          <div className="space-y-3 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <KV k="Category" v={getCategory(viewing.categoryId)?.name} /><KV k="Status" v={<Badge name={viewing.status} statuses={statuses} />} />
              <KV k="Date" v={fmtDate(viewing.activityDate)} /><KV k="Time" v={`${fmtTime(viewing.startTime)} - ${fmtTime(viewing.endTime)}`} />
              <KV k="Venue" v={viewing.venue||'-'} /><KV k="Participants" v={getParticipantCount(viewing)} />
              <KV k="Classes" v={(viewing.classes||[]).join(', ')||'All'} /><KV k="Sections" v={(viewing.sections||[]).join(', ')||'All'} />
              <KV k="Teacher" v={daEmployees.find(e=>e.id===viewing.assignedTeacherId)?.name||'-'} /><KV k="Branch" v={daBranches.find(b=>String(b.id)===String(viewing.branchId))?.name||viewing.branchId} />
            </div>
            <KV k="Description" v={viewing.description||'-'} />
            <div><div className="text-[10px] uppercase font-bold text-slate-400 mb-1">Participants List</div>
              <div className="max-h-36 overflow-auto rounded-xl border border-slate-200"><table className="w-full text-[11px]"><thead className="bg-slate-50"><tr><th className="p-2 text-left">Name</th><th className="p-2 text-left">Class</th><th className="p-2 text-left">Section</th></tr></thead>
              <tbody>{getParticipantsForActivity(viewing).map(p=><tr key={p.id} className="border-t border-slate-100"><td className="p-2">{p.name}</td><td className="p-2">{p.class}</td><td className="p-2">{p.section}</td></tr>)}{getParticipantsForActivity(viewing).length===0 && <tr><td colSpan={3} className="p-3 text-slate-400">None</td></tr>}</tbody></table></div></div>
          </div>
        )}
      </Modal>
    </div>
  )
}

function KV({ k, v }) { return <div><div className="text-[10px] uppercase tracking-wide font-bold text-slate-400">{k}</div><div className="mt-0.5 font-medium text-slate-800">{v ?? '-'}</div></div> }
