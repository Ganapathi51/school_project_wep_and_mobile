import { useEffect, useMemo, useState } from 'react'
import { Award, Download, Medal, Printer, Trophy } from 'lucide-react'
import { savePositions, useOnlineExamStore } from '../../../data/onlineExamStore'
import { downloadTableCsv, openTablePrint } from '../../../lib/tableExport'
import {
  EmptyState, PageHeader, Panel, Pill, SearchBox, SummaryCard, ToastHost, selectClass, useToast,
} from '../academic/AcademicUI'

function rankResults(results) {
  const sorted = [...results].sort((a, b) => b.obtainedMarks - a.obtainedMarks || a.studentName.localeCompare(b.studentName))
  let lastMarks = null
  let lastPosition = 0
  return sorted.map((result, index) => {
    const position = result.obtainedMarks === lastMarks ? lastPosition : index + 1
    lastMarks = result.obtainedMarks
    lastPosition = position
    return { ...result, position }
  })
}

export function PositionGenerate() {
  const store = useOnlineExamStore()
  const { toast, notify, clearToast } = useToast()
  const [examId, setExamId] = useState(store.onlineExams[0]?.id || '')
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!store.onlineExams.some((exam) => exam.id === examId)) setExamId(store.onlineExams[0]?.id || '')
  }, [store.onlineExams, examId])

  const exam = store.onlineExams.find((item) => item.id === examId)
  const examResults = useMemo(() => store.results.filter((result) => result.examId === examId), [store.results, examId])
  const generated = store.positions[examId] || []
  const generatedExamId = generated[0]?.examId
  const rows = generatedExamId === examId ? generated : []

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((row) => row.studentName.toLowerCase().includes(q) || String(row.admissionNo).toLowerCase().includes(q))
  }, [rows, search])

  const topper = rows[0]
  const passCount = examResults.filter((result) => result.status === 'Pass').length
  const average = examResults.length
    ? Math.round((examResults.reduce((sum, result) => sum + result.percentage, 0) / examResults.length) * 10) / 10
    : 0

  const generate = () => {
    if (!exam) { notify('Select a quiz first', 'error'); return }
    if (!examResults.length) { notify('No results available for this quiz', 'error'); return }
    savePositions(examId, rankResults(examResults))
    notify(`Positions generated for ${examResults.length} students`)
  }

  const exportRows = () => [
    ['Position', 'Student', 'Admission No', 'Class', 'Marks', 'Percentage', 'Grade', 'Result'],
    ...filtered.map((row) => [row.position, row.studentName, row.admissionNo, `${row.className} / ${row.section}`, `${row.obtainedMarks}/${row.totalMarks}`, `${row.percentage}%`, row.grade, row.status]),
  ]

  return (
    <div className="space-y-5">
      <PageHeader icon={Trophy} title="Position Generate" subtitle="Generate merit positions from online quiz results">
        <button onClick={generate} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"><Medal className="h-4 w-4" />Generate Positions</button>
        {rows.length > 0 && <button onClick={() => downloadTableCsv('exam-positions.csv', exportRows())} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-4 w-4" />Export</button>}
        {rows.length > 0 && <button onClick={() => openTablePrint('Exam Positions', exportRows())} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Printer className="h-4 w-4" />Print</button>}
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <SummaryCard label="Results Received" value={examResults.length} icon={Award} tone="emerald" />
        <SummaryCard label="Passed" value={passCount} icon={Award} tone="blue" />
        <SummaryCard label="Average Score" value={`${average}%`} icon={Award} tone="gold" />
        <SummaryCard label="Topper" value={topper ? topper.studentName.split(' ')[0] : '—'} hint={topper ? `${topper.obtainedMarks}/${topper.totalMarks}` : 'Generate positions'} icon={Trophy} tone="rose" />
      </div>

      <Panel className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <select value={examId} onChange={(e) => { setExamId(e.target.value); setSearch('') }} className={selectClass}>
            {store.onlineExams.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
          <SearchBox value={search} onChange={setSearch} placeholder="Search student or admission no..." />
          <div className="flex items-center rounded-xl border border-slate-200 px-3 py-2 text-[11px] font-medium text-slate-600">
            {exam ? `${exam.className} / ${exam.section} · ${examResults.length} results` : 'No quiz selected'}
          </div>
        </div>
      </Panel>

      <Panel>
        {rows.length === 0 ? (
          <EmptyState icon={Trophy} title="Positions not generated" message={examResults.length ? 'Click "Generate Positions" to rank students for the selected quiz.' : 'This quiz has no results yet. Results must exist before positions can be generated.'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600"><tr>
                <th className="p-3">Position</th><th className="p-3">Student</th><th className="p-3">Admission No</th><th className="p-3">Class</th><th className="p-3">Marks</th><th className="p-3">Percentage</th><th className="p-3">Grade</th><th className="p-3">Result</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 && <tr><td colSpan={8}><EmptyState title="No matching students" message="Adjust the search text." /></td></tr>}
                {filtered.map((row) => (
                  <tr key={row.id} className={row.position <= 3 ? 'bg-emerald-50/40' : 'hover:bg-slate-50/70'}>
                    <td className="p-3"><span className={row.position <= 3 ? 'inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-800 text-xs font-bold text-white' : 'inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700'}>{row.position}</span></td>
                    <td className="p-3 font-semibold text-slate-900">{row.studentName}</td>
                    <td className="p-3">{row.admissionNo}</td>
                    <td className="p-3">{row.className} / {row.section}</td>
                    <td className="p-3">{row.obtainedMarks} / {row.totalMarks}</td>
                    <td className="p-3">{row.percentage}%</td>
                    <td className="p-3">{row.grade}</td>
                    <td className="p-3"><Pill tone={row.status === 'Pass' ? 'emerald' : 'rose'}>{row.status}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}

