import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { BarChart3, ChevronRight, Download, Eye, FileSpreadsheet, Filter, Printer, Search, X } from 'lucide-react'
import { cn } from '../../../lib/utils'
import {
  homeworkBranches, homeworkAcademicYears, homeworkClasses, homeworkSections,
  homeworkSubjectsByClass, getSubjectsForClass, getBranchName,
  computeReportStats, computePerformance,
} from '../../../data/homeworkData'
import {
  subscribe, getAssignments, getSubmissions, getHomeworkTeachers, getHomeworkTeacherDirectory,
  loadHomeworkStore,
} from '../../../data/homeworkStore'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'

const statusBadge = {
  Pending: 'bg-slate-100 text-slate-400 border-slate-200',
  Submitted: 'bg-blue-50 text-blue-700 border-blue-200',
  Evaluated: 'bg-success-bg text-success-dark border-success/30',
  Late: 'bg-warning-bg text-warning-dark border-warning/30',
  'Not Submitted': 'bg-error-bg text-error border-error/30',
}

export function EvaluationReports() {
  const assignments = useSyncExternalStore(subscribe, getAssignments, getAssignments)
  const submissions = useSyncExternalStore(subscribe, getSubmissions, getSubmissions)
  const liveTeachers = useSyncExternalStore(subscribe, getHomeworkTeachers, getHomeworkTeachers)
  const liveTeacherDirectory = useSyncExternalStore(
    subscribe,
    getHomeworkTeacherDirectory,
    getHomeworkTeacherDirectory,
  )

  useEffect(() => {
    loadHomeworkStore().catch(() => {})
  }, [])

  const teacherLookup = useMemo(() => {
    const map = new Map()
    for (const t of liveTeacherDirectory) {
      map.set(String(t.id), t)
      if (t.employeeId) map.set(String(t.employeeId), t)
    }
    return map
  }, [liveTeacherDirectory])

  const [f, setF] = useState({ branchId: '', academicYear: '', className: '', section: '', subject: '', teacherId: '', homeworkId: '', fromDate: '', toDate: '', evalStatus: '' })
  const [applied, setApplied] = useState(null)
  const [detailRow, setDetailRow] = useState(null)
  const [toast, setToast] = useState('')
  const showToast = (m) => { setToast(m); setTimeout(()=>setToast(''), 2500) }

  const subjects = f.className ? getSubjectsForClass(f.className) : [...new Set(Object.values(homeworkSubjectsByClass).flat())]
  const homeworksForFilter = assignments.filter((hw) => {
    if (f.branchId && hw.branchId !== f.branchId) return false
    if (f.className && hw.className !== f.className) return false
    if (f.section && hw.section !== f.section) return false
    if (f.subject && hw.subject !== f.subject) return false
    return true
  })

  const generate = () => { setApplied({ ...f }) }
  const reset = () => { const r={branchId:'',academicYear:'',className:'',section:'',subject:'',teacherId:'',homeworkId:'',fromDate:'',toDate:'',evalStatus:''}; setF(r); setApplied(null) }

  const reportData = useMemo(() => {
    if (!applied) return null
    let hws = assignments.filter((a) => a.status === 'Published')
    if (applied.branchId) hws = hws.filter((a) => a.branchId === applied.branchId)
    if (applied.academicYear) hws = hws.filter((a) => a.academicYear === applied.academicYear)
    if (applied.className) hws = hws.filter((a) => a.className === applied.className)
    if (applied.section) hws = hws.filter((a) => a.section === applied.section)
    if (applied.subject) hws = hws.filter((a) => a.subject === applied.subject)
    if (applied.teacherId) hws = hws.filter((a) => a.teacherId === applied.teacherId)
    if (applied.homeworkId) hws = hws.filter((a) => a.id === applied.homeworkId)
    if (applied.fromDate) hws = hws.filter((a) => a.homeworkDate >= applied.fromDate)
    if (applied.toDate) hws = hws.filter((a) => a.homeworkDate <= applied.toDate)
    const hwIds = new Set(hws.map((h) => h.id))
    let subs = submissions.filter((s) => hwIds.has(s.homeworkId))
    // status filter
    if (applied.evalStatus) {
      subs = subs.filter((s) => {
        const display = displayStatus(s)
        return display === applied.evalStatus
      })
    }
    // join rows
    const rows = subs.map((s) => {
      const rawHw = hws.find((h) => h.id === s.homeworkId)
      const matchedTeacher = rawHw?.teacherId ? teacherLookup.get(String(rawHw.teacherId)) : null
      const hw = rawHw && matchedTeacher ? { ...rawHw, teacherName: matchedTeacher.name } : rawHw
      const pct = s.marksObtained != null && hw?.maxMarks ? (s.marksObtained / hw.maxMarks) * 100 : null
      return { ...s, hw, percentage: pct }
    })
    const stats = computeReportStats(hws, submissions.filter((s)=>hwIds.has(s.homeworkId)))
    const perf = computePerformance(hws, submissions.filter((s)=>hwIds.has(s.homeworkId)))
    // submission breakdown
    const allForHws = submissions.filter((s)=>hwIds.has(s.homeworkId))
    const breakdown = {
      totalAssigned: hws.length,
      submitted: allForHws.filter((s)=>s.status==='Submitted' || s.status==='Evaluated').length,
      pending: allForHws.filter((s)=>s.status==='Not Submitted').length,
      late: allForHws.filter((s)=>s.status==='Late Submission').length,
    }
    return { hws, rows, stats, perf, breakdown }
  }, [applied, assignments, submissions])

  function displayStatus(s) {
    if (s.evaluationStatus === 'Evaluated') return 'Evaluated'
    if (s.status === 'Late Submission') return 'Late'
    if (s.status === 'Submitted') return 'Submitted'
    if (s.status === 'Not Submitted') return 'Not Submitted'
    return 'Pending'
  }

  const exportExcel = () => {
    if (!reportData) return
    const header = ['SL No','Student Name','Admission Number','Class','Section','Subject','Homework Title','Assigned Date','Submission Date','Maximum Marks','Marks Obtained','Percentage','Teacher','Evaluation Status']
    const lines = reportData.rows.map((r,i)=>[i+1,r.studentName,r.admissionNo,r.className,r.section,r.hw?.subject||'',r.hw?.title||'',r.hw?.homeworkDate||'',r.submissionDate||'',r.hw?.maxMarks??'',r.marksObtained??'',r.percentage!=null?r.percentage.toFixed(1)+'%':'',r.hw?.teacherName||'',displayStatus(r)])
    const csv = [header,...lines].map(row=>row.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='evaluation-report.csv'; a.click(); URL.revokeObjectURL(url)
    showToast('Excel (CSV) exported')
  }

  const exportPDF = async () => {
    const el = document.getElementById('eval-report-print-area')
    if (!el) return
    try {
      const canvas = await html2canvas(el, { scale: 1.5, backgroundColor: '#ffffff' })
      const img = canvas.toDataURL('image/png')
      const pdf = new jsPDF('p', 'mm', 'a4')
      const pageW = pdf.internal.pageSize.getWidth(); const pageH = pdf.internal.pageSize.getHeight()
      const imgW = pageW - 10; const imgH = (canvas.height * imgW) / canvas.width
      let y = 5; let remaining = imgH
      pdf.addImage(img, 'PNG', 5, y, imgW, imgH)
      remaining -= (pageH - 10)
      while (remaining > 0) { pdf.addPage(); y = 5 - (imgH - remaining); pdf.addImage(img, 'PNG', 5, y, imgW, imgH); remaining -= (pageH - 10) }
      pdf.save('evaluation-report.pdf'); showToast('PDF exported')
    } catch (e) { showToast('PDF export failed') }
  }

  const printReport = () => { window.print() }

  return (
    <div className="space-y-5">
      {toast && <div className="fixed top-4 right-4 z-[60] rounded-xl bg-emerald-800 text-white px-4 py-2 text-xs font-semibold shadow-lg">{toast}</div>}
      <div className="rounded-2xl bg-white p-5 shadow-xs border border-slate-200">
        <div className="flex items-center gap-2 text-[11px] text-slate-500 mb-1"><span>Homework</span><ChevronRight className="h-3 w-3" /><span className="text-slate-700 font-medium">Evaluation Reports</span></div>
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800"><BarChart3 className="h-5 w-5"/></span>Evaluation Reports</h1>
        <p className="text-xs text-slate-500 mt-1">Student homework evaluation performance and submission statistics</p>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white p-4 shadow-xs border border-slate-200 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Filter className="h-4 w-4 text-emerald-700"/>Report Filters</div>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 text-xs">
          <F label="Branch *"><select value={f.branchId} onChange={(e)=>setF(p=>({...p,branchId:e.target.value}))} className={sel}><option value="">All</option>{homeworkBranches.filter(b=>b.id!=='all').map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></F>
          <F label="Academic Year *"><select value={f.academicYear} onChange={(e)=>setF(p=>({...p,academicYear:e.target.value}))} className={sel}><option value="">All</option>{homeworkAcademicYears.map(y=><option key={y}>{y}</option>)}</select></F>
          <F label="Class *"><select value={f.className} onChange={(e)=>setF(p=>({...p,className:e.target.value,section:'',subject:'',homeworkId:''}))} className={sel}><option value="">All</option>{homeworkClasses.map(c=><option key={c}>{c}</option>)}</select></F>
          <F label="Section *"><select value={f.section} onChange={(e)=>setF(p=>({...p,section:e.target.value,homeworkId:''}))} className={sel}><option value="">All</option>{homeworkSections.map(s=><option key={s}>{s}</option>)}</select></F>
          <F label="Subject"><select value={f.subject} onChange={(e)=>setF(p=>({...p,subject:e.target.value,homeworkId:''}))} className={sel}><option value="">All</option>{subjects.map(s=><option key={s}>{s}</option>)}</select></F>
          <F label="Teacher"><select value={f.teacherId} onChange={(e)=>setF(p=>({...p,teacherId:e.target.value}))} className={sel}><option value="">All</option>{liveTeachers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></F>
          <F label="Homework"><select value={f.homeworkId} onChange={(e)=>setF(p=>({...p,homeworkId:e.target.value}))} className={sel}><option value="">All</option>{homeworksForFilter.map(h=><option key={h.id} value={h.id}>{h.title}</option>)}</select></F>
          <F label="From Date"><input type="date" value={f.fromDate} onChange={(e)=>setF(p=>({...p,fromDate:e.target.value}))} className={sel}/></F>
          <F label="To Date"><input type="date" value={f.toDate} onChange={(e)=>setF(p=>({...p,toDate:e.target.value}))} className={sel}/></F>
          <F label="Evaluation Status"><select value={f.evalStatus} onChange={(e)=>setF(p=>({...p,evalStatus:e.target.value}))} className={sel}><option value="">All</option><option>Pending</option><option>Submitted</option><option>Evaluated</option><option>Late</option><option>Not Submitted</option></select></F>
        </div>
        <div className="flex items-center gap-2 pt-1">
          <button onClick={generate} className="rounded-xl bg-emerald-800 text-white px-4 py-2 text-xs font-semibold hover:bg-emerald-900">Generate Report</button>
          <button onClick={reset} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Reset Filters</button>
        </div>
      </div>

      {!reportData && <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">Select filters and click <span className="font-semibold text-slate-700">Generate Report</span> to view evaluation statistics.</div>}

      {reportData && (
        <div id="eval-report-print-area" className="space-y-5">
          {/* Summary cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <Kpi label="Total Homework Assigned" value={reportData.stats.totalHomeworkAssigned} />
            <Kpi label="Total Students" value={reportData.stats.totalStudents} />
            <Kpi label="Total Submissions" value={reportData.stats.totalSubmissions} color="emerald" />
            <Kpi label="Pending Submissions" value={reportData.stats.pendingSubmissions} color="rose" />
            <Kpi label="Evaluated Submissions" value={reportData.stats.evaluatedSubmissions} color="blue" />
            <Kpi label="Average Marks" value={`${reportData.stats.averageMarks.toFixed(1)}%`} color="amber" />
          </div>

          {/* Table + export */}
          <div className="rounded-2xl bg-white shadow-xs border border-slate-200 overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 border-b border-slate-100">
              <div className="text-sm font-bold text-slate-900">Student Evaluation Records <span className="text-slate-400 font-medium">({reportData.rows.length})</span></div>
              <div className="flex items-center gap-2">
                <button onClick={exportPDF} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"><Download className="h-3.5 w-3.5"/>Export PDF</button>
                <button onClick={exportExcel} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"><FileSpreadsheet className="h-3.5 w-3.5"/>Export Excel</button>
                <button onClick={printReport} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"><Printer className="h-3.5 w-3.5"/>Print Report</button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[1300px]">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200"><tr>
                  <th className="p-3">SL</th><th className="p-3">Student Name</th><th className="p-3">Admission No</th><th className="p-3">Class</th><th className="p-3">Section</th><th className="p-3">Subject</th><th className="p-3">Homework Title</th><th className="p-3">Assigned Date</th><th className="p-3">Submission Date</th><th className="p-3">Max Marks</th><th className="p-3">Marks Obtained</th><th className="p-3">Percentage</th><th className="p-3">Teacher</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {reportData.rows.length===0 && <tr><td colSpan={15} className="p-8 text-center text-slate-500">No records match the selected filters.</td></tr>}
                  {reportData.rows.map((r,i)=>(
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="p-3">{i+1}</td>
                      <td className="p-3 font-semibold text-slate-800">{r.studentName}</td>
                      <td className="p-3">{r.admissionNo}</td>
                      <td className="p-3">{r.className}</td><td className="p-3">{r.section}</td>
                      <td className="p-3">{r.hw?.subject}</td>
                      <td className="p-3 max-w-[200px] truncate" title={r.hw?.title}>{r.hw?.title}</td>
                      <td className="p-3">{r.hw?.homeworkDate}</td>
                      <td className="p-3">{r.submissionDate || '-'}</td>
                      <td className="p-3">{r.hw?.maxMarks ?? '-'}</td>
                      <td className="p-3 font-semibold">{r.marksObtained ?? '-'}</td>
                      <td className="p-3">{r.percentage!=null ? `${r.percentage.toFixed(1)}%` : '-'}</td>
                      <td className="p-3">{r.hw?.teacherName}</td>
                      <td className="p-3"><span className={cn('px-2 py-0.5 rounded-full border text-[10px] font-bold', statusBadge[displayStatus(r)])}>{displayStatus(r)}</span></td>
                      <td className="p-3"><div className="flex justify-end gap-1">
                        <button onClick={()=>setDetailRow({type:'details',r})} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600" title="View Details"><Eye className="h-4 w-4"/></button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Performance Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-3">1. Homework Submission Statistics</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3 text-xs">
                <Mini label="Total Assigned" value={reportData.breakdown.totalAssigned} />
                <Mini label="Submitted" value={reportData.breakdown.submitted} />
                <Mini label="Pending" value={reportData.breakdown.pending} />
                <Mini label="Late Submissions" value={reportData.breakdown.late} />
              </div>
              <StackedBar parts={[
                {label:'Submitted', value:reportData.breakdown.submitted, color:'bg-emerald-500'},
                {label:'Late', value:reportData.breakdown.late, color:'bg-amber-400'},
                {label:'Pending', value:reportData.breakdown.pending, color:'bg-rose-400'},
              ]} />
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-3">2. Evaluation Performance</h3>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <Metric label="Average Marks" value={`${reportData.perf.average.toFixed(1)}%`} bar={reportData.perf.average} color="bg-emerald-600" />
                <Metric label="Highest Marks" value={`${reportData.perf.highest.toFixed(1)}%`} bar={reportData.perf.highest} color="bg-blue-600" />
                <Metric label="Lowest Marks" value={`${reportData.perf.lowest.toFixed(1)}%`} bar={reportData.perf.lowest} color="bg-amber-500" />
                <div className="rounded-xl border border-slate-200 p-3"><div className="text-[10px] text-slate-500 font-semibold uppercase">Evaluated Count</div><div className="text-xl font-extrabold text-slate-900 mt-1">{reportData.perf.evaluatedCount}</div></div>
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-3">3. Subject-wise Performance</h3>
              {reportData.perf.subjectPerf.length===0 ? <Empty/> : <div className="space-y-2">{reportData.perf.subjectPerf.map(s=> <BarRow key={s.subject} label={s.subject} value={s.avg} />)}</div>}
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-3">4. Class-wise Performance</h3>
              {reportData.perf.classPerf.length===0 ? <Empty/> : (
                <div className="space-y-3">
                  {reportData.perf.classPerf.map(c=>(
                    <div key={c.className} className="text-xs">
                      <div className="flex justify-between font-semibold text-slate-800 mb-1"><span>{c.className}</span><span className="text-slate-500">Avg {c.avgMarks.toFixed(1)}% • Completion {c.completion.toFixed(0)}%</span></div>
                      <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex"><div className="h-full bg-emerald-500" style={{width:`${Math.min(100,c.completion)}%`}} title="Completion"/></div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden mt-1"><div className="h-full bg-blue-500" style={{width:`${Math.min(100,c.avgMarks)}%`}} title="Avg Marks"/></div>
                    </div>
                  ))}
                  <div className="flex items-center gap-3 text-[10px] text-slate-500 pt-1"><span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded bg-emerald-500"/>Completion</span><span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded bg-blue-500"/>Avg Marks</span></div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {detailRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3"><h3 className="text-sm font-bold text-slate-900">Evaluation Details</h3><button onClick={()=>setDetailRow(null)} className="p-1 rounded hover:bg-slate-100"><X className="h-4 w-4 text-slate-500"/></button></div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <Info label="Student" value={`${detailRow.r.studentName} (${detailRow.r.admissionNo})`} />
              <Info label="Class / Section" value={`${detailRow.r.className} - ${detailRow.r.section}`} />
              <Info label="Homework" value={detailRow.r.hw?.title} />
              <Info label="Subject" value={detailRow.r.hw?.subject} />
              <Info label="Assigned / Submission" value={`${detailRow.r.hw?.homeworkDate} / ${detailRow.r.submissionDate || '-'}`} />
              <Info label="Marks" value={detailRow.r.marksObtained!=null ? `${detailRow.r.marksObtained} / ${detailRow.r.hw?.maxMarks ?? '-'} (${detailRow.r.percentage!=null?detailRow.r.percentage.toFixed(1)+'%':'-'})` : 'Not evaluated'} />
              <Info label="Teacher" value={detailRow.r.hw?.teacherName} />
              <Info label="Status" value={displayStatus(detailRow.r)} />
              <div className="col-span-2"><Info label="Teacher Remarks" value={detailRow.r.teacherRemarks || '—'} /></div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const sel = 'mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs'
function F({label,children}){return <div><label className="text-[10px] font-semibold text-slate-600">{label}</label>{children}</div>}
function Kpi({label,value,color}){const c={emerald:'border-emerald-200 bg-emerald-50',rose:'border-rose-200 bg-rose-50',blue:'border-blue-200 bg-blue-50',amber:'border-amber-200 bg-amber-50'}[color]||'border-slate-200 bg-white';return <div className={cn('rounded-2xl border p-4 shadow-xs',c)}><div className="text-[10px] font-bold uppercase tracking-wide text-slate-600">{label}</div><div className="text-xl font-extrabold text-slate-900 mt-1">{value}</div></div>}
function Mini({label,value}){return <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5"><div className="text-[10px] text-slate-500 font-semibold">{label}</div><div className="text-base font-bold text-slate-900">{value}</div></div>}
function Metric({label,value,bar,color}){return <div className="rounded-xl border border-slate-200 p-3"><div className="text-[10px] text-slate-500 font-semibold uppercase">{label}</div><div className="text-lg font-extrabold text-slate-900 mt-0.5">{value}</div><div className="h-1.5 w-full bg-slate-100 rounded-full mt-2 overflow-hidden"><div className={cn('h-full rounded-full',color)} style={{width:`${Math.min(100,Math.max(0,bar||0))}%`}}/></div></div>}
function BarRow({label,value}){return <div className="text-xs"><div className="flex justify-between mb-1"><span className="font-medium text-slate-700">{label}</span><span className="font-bold text-slate-900">{value.toFixed(1)}%</span></div><div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-emerald-600 rounded-full" style={{width:`${Math.min(100,value)}%`}}/></div></div>}
function StackedBar({parts}){const total=parts.reduce((a,b)=>a+b.value,0)||1; return <div><div className="h-4 w-full rounded-full overflow-hidden flex bg-slate-100">{parts.map(p=>p.value>0?<div key={p.label} className={p.color} style={{width:`${(p.value/total)*100}%`}} title={`${p.label}: ${p.value}`}/>:null)}</div><div className="flex flex-wrap gap-3 mt-2 text-[10px] text-slate-600">{parts.map(p=><span key={p.label} className="inline-flex items-center gap-1"><span className={cn('h-2.5 w-2.5 rounded-sm',p.color)}/>{p.label}: {p.value}</span>)}</div></div>}
function Empty(){return <div className="text-xs text-slate-500 py-4 text-center">No data available</div>}
function Info({label,value}){return <div><div className="text-[10px] text-slate-500 font-semibold uppercase">{label}</div><div className="text-slate-800 font-medium mt-0.5">{value}</div></div>}
