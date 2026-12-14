import { useState } from 'react'
import {
  Award,
  CheckCircle2,
  ChevronRight,
  Download,
  Edit,
  Eye,
  FileCheck,
  FileSpreadsheet,
  Filter,
  GraduationCap,
  Plus,
  Printer,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react'
import { mockStudents } from '../../data/adminData'
import { school } from '../../data/school'
import { cn } from '../../lib/utils'

export function AdminExams() {
  const [activeTab, setActiveTab] = useState('marks') // 'terms' | 'marks' | 'reportcards'
  const [search, setSearch] = useState('')
  const [selectedClass, setSelectedClass] = useState('Standard I')
  const [isAddTermOpen, setIsAddTermOpen] = useState(false)
  const [isEnterMarksOpen, setIsEnterMarksOpen] = useState(false)
  const [isReportCardOpen, setIsReportCardOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [selectedTerm, setSelectedTerm] = useState('Term I Mid-Term Assessment')

  const [examTerms, setExamTerms] = useState([])

  const [studentMarks, setStudentMarks] = useState([])

  const [editMarksForm, setEditMarksForm] = useState(null)

  const filteredStudents = studentMarks.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.rollNo.includes(search),
  )

  const openEnterMarks = (student) => {
    setSelectedStudent(student)
    setEditMarksForm({ ...student.marks })
    setIsEnterMarksOpen(true)
  }

  const handleSaveMarks = (e) => {
    e.preventDefault()
    const marksObj = {
      english: Number(editMarksForm.english),
      tamil: Number(editMarksForm.tamil),
      maths: Number(editMarksForm.maths),
      science: Number(editMarksForm.science),
      dheeniyath: Number(editMarksForm.dheeniyath),
      quranTajweed: Number(editMarksForm.quranTajweed),
    }
    const tot = Object.values(marksObj).reduce((a, b) => a + b, 0)
    const pct = ((tot / 600) * 100).toFixed(1) + '%'
    const grd = tot >= 540 ? 'A+' : tot >= 480 ? 'A' : tot >= 420 ? 'B+' : 'B'

    setStudentMarks((prev) =>
      prev.map((s) =>
        s.id === selectedStudent.id
          ? {
              ...s,
              marks: marksObj,
              total: tot,
              percentage: pct,
              grade: grd,
            }
          : s,
      ),
    )
    setIsEnterMarksOpen(false)
  }

  const openReportCard = (student) => {
    setSelectedStudent(student)
    setIsReportCardOpen(true)
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl bg-white p-6 shadow-xs border border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center bg-emerald-50 text-emerald-800 rounded-xl justify-center font-bold">
              <Award className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Exam Master, Mark Entries & Grade Cards
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage exam terms, enter subject marks, generate printable Islamic-curriculum marksheets
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAddTermOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900 transition-colors shadow-xs"
          >
            <Plus className="h-4 w-4" />
            <span>Create New Exam Term</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-4">
        <button
          onClick={() => setActiveTab('marks')}
          className={cn(
            'pb-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-2',
            activeTab === 'marks'
              ? 'border-emerald-700 text-emerald-800'
              : 'border-transparent text-slate-500 hover:text-slate-700',
          )}
        >
          <FileSpreadsheet className="h-4 w-4" />
          <span>Mark Entries & Grading Sheet</span>
        </button>
        <button
          onClick={() => setActiveTab('terms')}
          className={cn(
            'pb-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-2',
            activeTab === 'terms'
              ? 'border-emerald-700 text-emerald-800'
              : 'border-transparent text-slate-500 hover:text-slate-700',
          )}
        >
          <Award className="h-4 w-4" />
          <span>Exam Terms & Schedules ({examTerms.length})</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl bg-white p-4 shadow-xs border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search student by name or roll number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600">Exam Term:</span>
            <select
              value={selectedTerm}
              onChange={(e) => setSelectedTerm(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:bg-white focus:outline-none"
            >
              <option value="Term I Mid-Term Assessment">Term I Mid-Term Assessment</option>
              <option value="Half Yearly Examination 2026">Half Yearly Examination</option>
              <option value="Annual Promotion Exam 2027">Annual Promotion Exam</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600">Class:</span>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:bg-white focus:outline-none"
            >
              <option value="LKG">LKG</option>
              <option value="UKG">UKG</option>
              <option value="Standard I">Standard I - Section A</option>
              <option value="Standard II">Standard II</option>
              <option value="Standard III">Standard III</option>
              <option value="Standard IV">Standard IV</option>
              <option value="Standard V">Standard V</option>
            </select>
          </div>
        </div>
      </div>

      {/* MARKS TAB CONTENT */}
      {activeTab === 'marks' && (
        <div className="rounded-2xl bg-white shadow-xs border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">Roll #</th>
                  <th className="py-3.5 px-4">Student Name</th>
                  <th className="py-3.5 px-3 text-center">English (100)</th>
                  <th className="py-3.5 px-3 text-center">Tamil (100)</th>
                  <th className="py-3.5 px-3 text-center">Maths (100)</th>
                  <th className="py-3.5 px-3 text-center">Science (100)</th>
                  <th className="py-3.5 px-3 text-center">Dheeniyath (100)</th>
                  <th className="py-3.5 px-3 text-center">Tajweed (100)</th>
                  <th className="py-3.5 px-4 text-center">Total / 600</th>
                  <th className="py-3.5 px-3 text-center">Grade</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((st) => (
                  <tr key={st.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">{st.rollNo}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{st.name}</div>
                      <span className="text-[10px] text-slate-500">{st.class} - Sec {st.section}</span>
                    </td>
                    <td className="py-3 px-3 text-center font-semibold text-slate-700">
                      {st.marks.english}
                    </td>
                    <td className="py-3 px-3 text-center font-semibold text-slate-700">
                      {st.marks.tamil}
                    </td>
                    <td className="py-3 px-3 text-center font-semibold text-slate-700">
                      {st.marks.maths}
                    </td>
                    <td className="py-3 px-3 text-center font-semibold text-slate-700">
                      {st.marks.science}
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-emerald-800">
                      {st.marks.dheeniyath}
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-emerald-800">
                      {st.marks.quranTajweed}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="font-extrabold text-slate-900">{st.total}</span>
                      <span className="text-[10px] text-slate-500 block">({st.percentage})</span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-black text-emerald-800 border border-emerald-300">
                        {st.grade}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEnterMarks(st)}
                          className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-emerald-600 hover:text-emerald-800 transition-colors shadow-2xs"
                        >
                          <Edit className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => openReportCard(st)}
                          className="flex items-center gap-1 rounded-lg bg-emerald-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-900 transition-colors shadow-2xs"
                        >
                          <Printer className="h-3 w-3" />
                          <span>Report Card</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TERMS TAB CONTENT */}
      {activeTab === 'terms' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {examTerms.map((term) => (
            <div
              key={term.id}
              className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      'text-[10px] font-bold px-2 py-0.5 rounded-full',
                      term.status === 'Published'
                        ? 'bg-success-bg text-success-dark border border-success/30'
                        : 'bg-blue-50 text-blue-700 border border-blue-200',
                    )}
                  >
                    ● {term.status}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400">ID #{term.id}</span>
                </div>
                <h3 className="font-bold text-sm text-slate-900 mt-2">{term.name}</h3>
                <div className="mt-3 space-y-1 text-xs text-slate-600">
                  <p>
                    <span className="text-slate-400">Starts:</span> {term.startDate}
                  </p>
                  <p>
                    <span className="text-slate-400">Ends:</span> {term.endDate}
                  </p>
                  <p>
                    <span className="text-slate-400">Target:</span> {term.totalClasses}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Results: {term.resultsDeclared}</span>
                <button
                  onClick={() => setActiveTab('marks')}
                  className="font-bold text-emerald-800 hover:text-emerald-950 flex items-center gap-1"
                >
                  <span>Open Entries</span>
                  <ChevronRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ENTER MARKS MODAL */}
      {isEnterMarksOpen && selectedStudent && editMarksForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Award className="h-4 w-4 text-emerald-700" />
                Enter Marks: {selectedStudent.name} (Roll #{selectedStudent.rollNo})
              </h3>
              <button
                onClick={() => setIsEnterMarksOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMarks} className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700">English (Max 100)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={editMarksForm.english}
                    onChange={(e) =>
                      setEditMarksForm({ ...editMarksForm, english: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Tamil (Max 100)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={editMarksForm.tamil}
                    onChange={(e) =>
                      setEditMarksForm({ ...editMarksForm, tamil: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Mathematics (Max 100)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={editMarksForm.maths}
                    onChange={(e) =>
                      setEditMarksForm({ ...editMarksForm, maths: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Science / EVS (Max 100)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={editMarksForm.science}
                    onChange={(e) =>
                      setEditMarksForm({ ...editMarksForm, science: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-emerald-800">Dheeniyath & Akhlaq (Max 100)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={editMarksForm.dheeniyath}
                    onChange={(e) =>
                      setEditMarksForm({ ...editMarksForm, dheeniyath: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-emerald-300 bg-emerald-50/30 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-emerald-800">Holy Quran Tajweed (Max 100)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={editMarksForm.quranTajweed}
                    onChange={(e) =>
                      setEditMarksForm({ ...editMarksForm, quranTajweed: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-emerald-300 bg-emerald-50/30 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEnterMarksOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-800 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                >
                  Calculate & Save Marks
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REPORT CARD PRINT PREVIEW MODAL */}
      {isReportCardOpen && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Printer className="h-4 w-4 text-emerald-700" />
                <h3 className="text-sm font-bold text-slate-900">
                  Official Academic & Moral Progress Report
                </h3>
              </div>
              <button
                onClick={() => setIsReportCardOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Marksheet Simulation */}
            <div className="py-4 space-y-4 font-sans text-xs">
              <div className="text-center border-b border-slate-200 pb-3">
                <h2 className="text-base font-extrabold uppercase tracking-wide text-slate-900">
                  {school.name}
                </h2>
                <p className="text-[11px] text-slate-500">
                  Primary & Higher Elementary Campus &bull; Lalpet, Cuddalore Dist, TN
                </p>
                <span className="inline-block mt-1 font-bold text-emerald-800 bg-emerald-50 px-3 py-0.5 rounded-full border border-emerald-200 text-[10px]">
                  {selectedTerm}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded-xl border border-slate-100 text-[11px]">
                <div>
                  <p><span className="text-slate-400">Student:</span> <strong className="text-slate-800">{selectedStudent.name}</strong></p>
                  <p><span className="text-slate-400">Roll No:</span> <strong className="text-slate-800">{selectedStudent.rollNo}</strong></p>
                </div>
                <div>
                  <p><span className="text-slate-400">Class & Section:</span> <strong className="text-slate-800">{selectedStudent.class} ({selectedStudent.section})</strong></p>
                  <p><span className="text-slate-400">Academic Year:</span> <strong className="text-slate-800">2026 - 2027</strong></p>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-bold">
                    <tr>
                      <th className="p-2.5">Subject</th>
                      <th className="p-2.5 text-center">Max Marks</th>
                      <th className="p-2.5 text-center">Pass Marks</th>
                      <th className="p-2.5 text-center">Marks Obtained</th>
                      <th className="p-2.5 text-center">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="p-2.5 font-medium">English Grammar & Prose</td>
                      <td className="p-2.5 text-center">100</td>
                      <td className="p-2.5 text-center">35</td>
                      <td className="p-2.5 text-center font-bold text-slate-800">{selectedStudent.marks.english}</td>
                      <td className="p-2.5 text-center font-semibold text-emerald-700">A</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-medium">Tamil Language (தமிழ்)</td>
                      <td className="p-2.5 text-center">100</td>
                      <td className="p-2.5 text-center">35</td>
                      <td className="p-2.5 text-center font-bold text-slate-800">{selectedStudent.marks.tamil}</td>
                      <td className="p-2.5 text-center font-semibold text-emerald-700">A</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-medium">Mathematics</td>
                      <td className="p-2.5 text-center">100</td>
                      <td className="p-2.5 text-center">35</td>
                      <td className="p-2.5 text-center font-bold text-slate-800">{selectedStudent.marks.maths}</td>
                      <td className="p-2.5 text-center font-bold text-emerald-800">A+</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-medium">Environmental Studies (Science)</td>
                      <td className="p-2.5 text-center">100</td>
                      <td className="p-2.5 text-center">35</td>
                      <td className="p-2.5 text-center font-bold text-slate-800">{selectedStudent.marks.science}</td>
                      <td className="p-2.5 text-center font-semibold text-emerald-700">A</td>
                    </tr>
                    <tr className="bg-emerald-50/40">
                      <td className="p-2.5 font-semibold text-emerald-900">Dheeniyath & Islamic Morals</td>
                      <td className="p-2.5 text-center">100</td>
                      <td className="p-2.5 text-center">40</td>
                      <td className="p-2.5 text-center font-bold text-emerald-900">{selectedStudent.marks.dheeniyath}</td>
                      <td className="p-2.5 text-center font-bold text-emerald-800">A+</td>
                    </tr>
                    <tr className="bg-emerald-50/40">
                      <td className="p-2.5 font-semibold text-emerald-900">Holy Quran Tajweed Recitation</td>
                      <td className="p-2.5 text-center">100</td>
                      <td className="p-2.5 text-center">50</td>
                      <td className="p-2.5 text-center font-bold text-emerald-900">{selectedStudent.marks.quranTajweed}</td>
                      <td className="p-2.5 text-center font-bold text-emerald-800">A+</td>
                    </tr>
                  </tbody>
                  <tfoot className="bg-slate-100 font-extrabold text-slate-900 border-t border-slate-200">
                    <tr>
                      <td className="p-2.5">Grand Total & Final Standing</td>
                      <td className="p-2.5 text-center">600</td>
                      <td className="p-2.5 text-center">-</td>
                      <td className="p-2.5 text-center text-emerald-800 font-black">{selectedStudent.total} ({selectedStudent.percentage})</td>
                      <td className="p-2.5 text-center text-emerald-800 font-black">{selectedStudent.grade}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="pt-4 flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100">
                <div>
                  <span className="block text-[9px] text-slate-400">Class Teacher Signature</span>
                  <span className="font-semibold text-slate-700">Mrs. Shabana Begum</span>
                </div>
                <div>
                  <span className="block text-[9px] text-slate-400">Head of Examination</span>
                  <span className="font-semibold text-slate-700">Moulavi Noorul Ameen</span>
                </div>
                <div>
                  <span className="block text-[9px] text-slate-400">Principal Stamp</span>
                  <span className="font-serif italic font-bold text-slate-800">JH Educational Trust</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setIsReportCardOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print Official Marksheet</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE EXAM TERM MODAL */}
      {isAddTermOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Award className="h-4 w-4 text-emerald-700" />
                Schedule New Exam Term
              </h3>
              <button
                onClick={() => setIsAddTermOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                alert('New exam term created successfully!')
                setIsAddTermOpen(false)
              }}
              className="space-y-4 pt-4 text-xs"
            >
              <div>
                <label className="font-bold text-slate-700">Exam Title *</label>
                <input
                  required
                  placeholder="e.g. Model Revision Exam 2027"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700">Start Date</label>
                  <input
                    type="date"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">End Date</label>
                  <input
                    type="date"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddTermOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-800 px-5 py-2 font-bold text-white hover:bg-emerald-900"
                >
                  Create Term
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

