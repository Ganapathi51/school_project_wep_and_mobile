import { useMemo, useState } from 'react'
import { BarChart3, CalendarRange, Download, Printer, Trophy } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { daBranches, daAcademicYears, daClasses } from '../../../data/dailyActivitiesData'
import { useDailyActivitiesStore, getCategory, getParticipantCount } from '../../../data/dailyActivitiesStore'
import { downloadTableCsv } from '../../../lib/tableExport'
import { PageHeader, Panel, SummaryCard, ToastHost, useToast, selectClass } from '../academic/AcademicUI'

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

function BarChart({ data, labelKey='label', valueKey='value', color='#0F3A78' }) {
  const max = Math.max(1, ...data.map(d=>d[valueKey]||0))
  return (
    <div className="space-y-2">
      {data.map((d,i)=>(
        <div key={i} className="flex items-center gap-2 text-[11px]">
          <div className="w-28 truncate text-slate-600 font-medium" title={d[labelKey]}>{d[labelKey]}</div>
          <div className="flex-1 h-4 rounded bg-slate-100 overflow-hidden"><div className="h-full rounded" style={{width:`${Math.round(((d[valueKey]||0)/max)*100)}%`, background: color}} /></div>
          <div className="w-8 text-right font-bold text-slate-800">{d[valueKey]}</div>
        </div>
      ))}
      {data.length===0 && <div className="text-[11px] text-slate-400">No data</div>}
    </div>
  )
}

function HBars({ data, color='#0F3A78' }) {
  const max = Math.max(1, ...data.map(d=>d.value||0))
  return (
    <div className="flex items-end gap-2 h-40 border-b border-slate-200 pb-1">
      {data.map((d,i)=>(
        <div key={i} className="flex-1 flex flex-col items-center gap-1">
          <div className="text-[9px] font-bold text-slate-700">{d.value}</div>
          <div className="w-full max-w-[28px] rounded-t" style={{height:`${Math.max(4, Math.round((d.value/max)*110))}px`, background: i%2? '#F59E0B' : color}} />
          <div className="text-[9px] text-slate-500 truncate w-full text-center" title={d.label}>{d.label.slice(0,3)}</div>
        </div>
      ))}
      {data.length===0 && <div className="text-[11px] text-slate-400 m-auto">No data</div>}
    </div>
  )
}

export function ActivityMonthlyReport() {
  const store = useDailyActivitiesStore()
  const { activities, categories } = store
  const { toast, notify, clearToast } = useToast()
  const now = new Date()
  const [filters, setFilters] = useState({ branch: 'all', academicYear: 'All', month: now.getMonth(), year: now.getFullYear(), className: 'All' })

  const monthStr = `${filters.year}-${String(Number(filters.month)+1).padStart(2,'0')}`
  const filtered = useMemo(() => activities.filter(a => {
    if (!(a.activityDate||'').startsWith(monthStr)) return false
    if (filters.branch !== 'all' && String(a.branchId) !== String(filters.branch)) return false
    if (filters.academicYear !== 'All' && a.academicYear !== filters.academicYear) return false
    if (filters.className !== 'All' && !(a.classes||[]).includes(filters.className)) return false
    return true
  }), [activities, filters, monthStr])

  const total = filtered.length
  const completed = filtered.filter(a=>a.status==='Completed').length
  const cancelled = filtered.filter(a=>a.status==='Cancelled').length
  const totalParticipants = filtered.reduce((s,a)=>s+getParticipantCount(a),0)
  const mostActiveCat = useMemo(() => {
    const map={}; filtered.forEach(a=>{ const n=getCategory(a.categoryId)?.name||'Unknown'; map[n]=(map[n]||0)+1 })
    const entries = Object.entries(map).sort((a,b)=>b[1]-a[1]); return entries[0]?.[0] || '-'
  }, [filtered, categories])

  const byCategory = useMemo(() => {
    const map={}; filtered.forEach(a=>{ const n=getCategory(a.categoryId)?.name||'Unknown'; map[n]=(map[n]||0)+1 })
    return Object.entries(map).map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value)
  }, [filtered, categories])
  const byDay = useMemo(() => {
    const days = new Date(filters.year, Number(filters.month)+1, 0).getDate()
    const arr = Array.from({length:days},(_,i)=>({label:String(i+1), value:0}))
    filtered.forEach(a=>{ const d=parseInt((a.activityDate||'').slice(8,10),10); if(d>=1 && d<=days) arr[d-1].value += 1 })
    return arr
  }, [filtered, filters.year, filters.month])

  const tableRows = useMemo(() => {
    const map={}
    filtered.forEach(a=>{
      const cat = getCategory(a.categoryId)?.name || 'Unknown'
      if(!map[cat]) map[cat]={category:cat,count:0,participants:0,completed:0,cancelled:0}
      map[cat].count++; map[cat].participants += getParticipantCount(a)
      if(a.status==='Completed') map[cat].completed++; if(a.status==='Cancelled') map[cat].cancelled++
    })
    return Object.values(map).sort((a,b)=>b.count-a.count)
  }, [filtered, categories])

  const exportCsv = () => {
    try {
      const head=['Category','Activities Conducted','Participants','Completed','Cancelled']
      const rows=tableRows.map(r=>[r.category,r.count,r.participants,r.completed,r.cancelled])
      downloadTableCsv(`monthly-activity-${monthStr}.csv`, [head, ...rows]); notify('CSV exported.')
    } catch(e){ notify(e.message||'Export failed.', 'error') }
  }
  const printReport = () => {
    try {
      const win=window.open('','_blank','width=1000,height=800'); if(!win) throw new Error('Allow pop-ups.')
      const esc=(v)=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      const head=['Category','Activities Conducted','Participants','Completed','Cancelled']
      const rows=tableRows.map(r=>[r.category,r.count,r.participants,r.completed,r.cancelled])
      win.document.write(`<html><head><meta charset="utf-8"><title>Monthly Activity Report</title><style>body{font-family:Arial;padding:20px;color:#1e293b}h2{color:#0F3A78;margin:0 0 4px}table{width:100%;border-collapse:collapse;font-size:11px}th{background:#0F3A78;color:#fff;padding:6px;text-align:left}td{border-bottom:1px solid #e2e8f0;padding:5px}</style></head><body><h2>Monthly Activity Report - ${esc(MONTHS[filters.month])} ${esc(filters.year)}</h2><p style="font-size:11px;color:#64748b">Generated ${new Date().toLocaleString()}</p><table><thead><tr>${head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table><script>window.onload=()=>window.print()</script></body></html>`)
      win.document.close(); win.focus()
    } catch(e){ notify(e.message, 'error') }
  }

  return (
    <div className="space-y-5">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader icon={CalendarRange} title="Activity Monthly Report" subtitle="Monthly analytics and category-wise summary from live activity data.">
        <button onClick={exportCsv} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-3.5 w-3.5"/>CSV</button>
        <button onClick={printReport} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Printer className="h-3.5 w-3.5"/>Print</button>
      </PageHeader>

      <Panel className="p-4"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <select value={filters.branch} onChange={e=>setFilters(f=>({...f,branch:e.target.value}))} className={selectClass}><option value="all">All Branches</option>{(store.branches || daBranches).map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
        <select value={filters.academicYear} onChange={e=>setFilters(f=>({...f,academicYear:e.target.value}))} className={selectClass}><option value="All">All Years</option>{daAcademicYears.map(y=><option key={y} value={y}>{y}</option>)}</select>
        <select value={filters.month} onChange={e=>setFilters(f=>({...f,month:Number(e.target.value)}))} className={selectClass}>{MONTHS.map((m,i)=><option key={m} value={i}>{m}</option>)}</select>
        <select value={filters.year} onChange={e=>setFilters(f=>({...f,year:Number(e.target.value)}))} className={selectClass}>{[2024,2025,2026,2027,2028].map(y=><option key={y} value={y}>{y}</option>)}</select>
        <select value={filters.className} onChange={e=>setFilters(f=>({...f,className:e.target.value}))} className={selectClass}><option value="All">All Classes</option>{(store.classes || daClasses).map(c=><option key={c} value={c}>{c}</option>)}</select>
      </div></Panel>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <SummaryCard label="Total Activities" value={total} tone="emerald" icon={CalendarRange} />
        <SummaryCard label="Completed" value={completed} tone="blue" icon={BarChart3} />
        <SummaryCard label="Cancelled" value={cancelled} tone="rose" icon={BarChart3} />
        <SummaryCard label="Participants" value={totalParticipants} tone="gold" icon={Trophy} />
        <SummaryCard label="Most Active Category" value={mostActiveCat} tone="slate" icon={Trophy} hint="This month" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="p-4"><div className="text-sm font-bold text-slate-900 mb-3">Activities per Category</div><BarChart data={byCategory} color="#0F3A78" /></Panel>
        <Panel className="p-4"><div className="text-sm font-bold text-slate-900 mb-3">Activities per Day</div><HBars data={byDay} /></Panel>
      </div>

      <Panel className="overflow-hidden">
        <div className="border-b border-slate-100 px-4 py-3"><div className="text-sm font-bold text-slate-900">Category-wise Monthly Summary</div></div>
        <div className="overflow-x-auto"><table className="w-full text-left text-xs min-w-[700px]">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200"><tr><th className="p-3">Category</th><th className="p-3">Activities Conducted</th><th className="p-3">Participants</th><th className="p-3">Completed</th><th className="p-3">Cancelled</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {tableRows.length===0 && <tr><td colSpan={5} className="p-8 text-center text-slate-500">No activities for the selected month/filters.</td></tr>}
            {tableRows.map(r=>(
              <tr key={r.category} className="hover:bg-slate-50/70">
                <td className="p-3 font-semibold text-slate-800">{r.category}</td>
                <td className="p-3">{r.count}</td><td className="p-3">{r.participants}</td><td className="p-3 text-emerald-700 font-semibold">{r.completed}</td><td className="p-3 text-rose-600 font-semibold">{r.cancelled}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </Panel>
    </div>
  )
}
