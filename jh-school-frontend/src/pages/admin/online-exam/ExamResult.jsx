import { useEffect, useMemo, useState } from 'react'
import { Download, Eye, GraduationCap, Printer, Users, XCircle } from 'lucide-react'
import { updateResult, useOnlineExamStore } from '../../../data/onlineExamStore'
import { downloadTableCsv, openTablePrint } from '../../../lib/tableExport'
import {
  EmptyState, Field, Modal, PageHeader, Paginator, Panel, Pill, SearchBox, SummaryCard,
  ToastHost, inputClass, selectClass, useToast,
} from '../academic/AcademicUI'

export function ExamResult() {
  const store = useOnlineExamStore()
  const { toast, notify, clearToast } = useToast()
  const [search, setSearch] = useState('')
  const [examFilter, setExamFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [viewing, setViewing] = useState(null)
  const [remarks, setRemarks] = useState('')

  useEffect(() => { setPage(1) }, [search, examFilter, statusFilter])

  const examName = (id) => store.onlineExams.find((exam) => exam.id === id)?.title || id

  const previousByResultId = useMemo(() => {
    const byStudent = new Map()
    for (const r of store.results) {
      const key = String(r.admissionNo || r.studentName || '').trim().toLowerCase()
      if (!key) continue
      const list = byStudent.get(key) || []
      list.push(r)
      byStudent.set(key, list)
    }
    const map = {}
    for (const list of byStudent.values()) {
      list.sort((a, b) => String(a.submittedAt || a.id || '').localeCompare(String(b.submittedAt || b.id || '')))
      for (let i = 0; i < list.length; i++) {
        if (i > 0) {
          const prev = list[i - 1]
          const delta = Number((Number(list[i].percentage || 0) - Number(prev.percentage || 0)).toFixed(1))
          map[list[i].id] = {
            examTitle: examName(prev.examId),
            percentage: Number(prev.percentage || 0),
            delta,
          }
        }
      }
    }
    return map
  }, [store.results, store.onlineExams])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return store.results.filter((result) => {
      if (examFilter !== 'all' && result.examId !== examFilter) return false
      if (statusFilter !== 'all' && result.status !== statusFilter) return false
      if (q && !result.studentName.toLowerCase().includes(q) && !String(result.admissionNo).toLowerCase().includes(q)) return false
      return true
    })
  }, [store.results, search, examFilter, statusFilter])

  const pageSize = 8
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize)
  const passCount = store.results.filter((result) => result.status === 'Pass').length
  const failCount = store.results.filter((result) => result.status === 'Fail').length
  const average = store.results.length
    ? Math.round((store.results.reduce((sum, result) => sum + result.percentage, 0) / store.results.length) * 10) / 10
    : 0

  const openView = (result) => {
    setViewing(result)
    setRemarks(result.remarks || '')
  }

  const saveRemarks = () => {
    if (!viewing) return
    updateResult(viewing.id, { remarks })
    notify('Result remarks saved')
    setViewing(null)
  }

  const exportRows = () => [
    ['Student', 'Admission No', 'Quiz', 'Class', 'Marks', 'Percentage', 'Prev Quiz %', 'Change', 'Grade', 'Result'],
    ...filtered.map((result) => {
      const prev = previousByResultId[result.id]
      return [
        result.studentName,
        result.admissionNo,
        examName(result.examId),
        `${result.className} / ${result.section}`,
        `${result.obtainedMarks}/${result.totalMarks}`,
        `${result.percentage}%`,
        prev ? `${prev.percentage}% (${prev.examTitle})` : '-',
        prev ? `${prev.delta > 0 ? '+' : ''}${prev.delta}%` : '-',
        result.grade,
        result.status,
      ]
    }),
  ]

  const viewingExam = viewing ? store.onlineExams.find((exam) => exam.id === viewing.examId) : null

  return (
    <div className="space-y-5">
      <PageHeader icon={GraduationCap} title="Exam Result" subtitle="Review submitted online quiz results and student performance">
        <button onClick={() => downloadTableCsv('online-exam-results.csv', exportRows())} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-4 w-4" />Export</button>
        <button onClick={() => openTablePrint('Online Exam Results', exportRows())} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Printer className="h-4 w-4" />Print</button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <SummaryCard label="Total Results" value={store.results.length} icon={Users} tone="emerald" />
        <SummaryCard label="Passed" value={passCount} icon={GraduationCap} tone="blue" />
        <SummaryCard label="Failed" value={failCount} icon={XCircle} tone="rose" />
        <SummaryCard label="Average Score" value={`${average}%`} icon={GraduationCap} tone="gold" />
      </div>

      <Panel className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <SearchBox value={search} onChange={setSearch} placeholder="Search student or admission no..." />
          <select value={examFilter} onChange={(e) => setExamFilter(e.target.value)} className={selectClass}>
            <option value="all">All Quizzes</option>
            {store.onlineExams.map((exam) => <option key={exam.id} value={exam.id}>{exam.title}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectClass}>
            <option value="all">All Results</option>
            <option>Pass</option>
            <option>Fail</option>
          </select>
          <button onClick={() => { setSearch(''); setExamFilter('all'); setStatusFilter('all') }} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Reset Filters</button>
        </div>
      </Panel>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600"><tr>
              <th className="p-3">SL</th><th className="p-3">Student</th><th className="p-3">Quiz</th><th className="p-3">Class</th><th className="p-3">Marks</th><th className="p-3">Percentage</th><th className="p-3">Previous Quiz</th><th className="p-3">Grade</th><th className="p-3">Result</th><th className="p-3 text-right">Action</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {paged.length === 0 && <tr><td colSpan={10}><EmptyState title="No results found" message="Adjust the filters or wait for students to submit a quiz." /></td></tr>}
              {paged.map((result, index) => {
                const prev = previousByResultId[result.id]
                return (
                <tr key={result.id} className="hover:bg-slate-50/70">
                  <td className="p-3">{(page - 1) * pageSize + index + 1}</td>
                  <td className="p-3"><div className="font-semibold text-slate-900">{result.studentName}</div><div className="text-[10px] text-slate-500">{result.admissionNo}</div></td>
                  <td className="p-3 max-w-[240px] truncate">{examName(result.examId)}</td>
                  <td className="p-3">{result.className} / {result.section}</td>
                  <td className="p-3">{result.obtainedMarks} / {result.totalMarks}</td>
                  <td className="p-3 font-mono font-bold text-blue-800">{result.percentage}%</td>
                  <td className="p-3">
                    {prev ? (
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-semibold text-slate-700">{prev.percentage}%</span>
                          <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${prev.delta > 0 ? 'bg-emerald-50 text-emerald-700' : prev.delta < 0 ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>
                            {prev.delta > 0 ? `+${prev.delta}%` : `${prev.delta}%`}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate max-w-[140px]">{prev.examTitle}</div>
                      </div>
                    ) : (
                      <span className="text-slate-400">First quiz</span>
                    )}
                  </td>
                  <td className="p-3">{result.grade}</td>
                  <td className="p-3"><Pill tone={result.status === 'Pass' ? 'emerald' : 'rose'}>{result.status}</Pill></td>
                  <td className="p-3"><div className="flex justify-end"><button title="View Result" onClick={() => openView(result)} className="rounded-lg p-1.5 text-blue-700 hover:bg-slate-100"><Eye className="h-4 w-4" /></button></div></td>
                </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <Paginator page={page} setPage={setPage} total={filtered.length} pageSize={pageSize} label="results" />
      </Panel>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title="Student Result" icon={GraduationCap}
        footer={<><button onClick={() => setViewing(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Close</button><button onClick={saveRemarks} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Save Remarks</button></>}>
        {viewing && (
          <div className="space-y-3">
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-sm font-bold text-slate-900">{viewing.studentName}</div>
              <div className="text-[11px] text-slate-500">{viewing.admissionNo} · {viewing.className} / {viewing.section}</div>
              <div className="mt-1 text-[11px] text-slate-600">{viewingExam?.title || examName(viewing.examId)}</div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 p-3 text-center"><div className="text-[10px] font-semibold uppercase text-slate-500">Marks</div><div className="text-sm font-bold text-slate-900">{viewing.obtainedMarks}/{viewing.totalMarks}</div></div>
              <div className="rounded-xl border border-slate-200 p-3 text-center"><div className="text-[10px] font-semibold uppercase text-slate-500">Percentage</div><div className="text-sm font-bold text-slate-900">{viewing.percentage}%</div></div>
              <div className="rounded-xl border border-slate-200 p-3 text-center"><div className="text-[10px] font-semibold uppercase text-slate-500">Grade</div><div className="text-sm font-bold text-slate-900">{viewing.grade}</div></div>
              <div className="rounded-xl border border-slate-200 p-3 text-center"><div className="text-[10px] font-semibold uppercase text-slate-500">Result</div><div className="mt-0.5"><Pill tone={viewing.status === 'Pass' ? 'emerald' : 'rose'}>{viewing.status}</Pill></div></div>
            </div>
            <div className="text-[11px] text-slate-600">Submitted: <span className="font-semibold text-slate-800">{viewing.submittedAt}</span>{viewingExam ? ` · Pass marks: ${viewingExam.passMarks}/${viewingExam.totalMarks}` : ''}</div>
            <Field label="Remarks"><textarea rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)} className={inputClass} placeholder="Optional teacher remarks" /></Field>
          </div>
        )}
      </Modal>

      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}
