import { useState } from 'react'
import {
  Calendar,
  CheckCircle2,
  Clock,
  Edit,
  Eye,
  FileCheck,
  FileText,
  Filter,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import { cn } from '../../lib/utils'

export function AdminHomework() {
  const [search, setSearch] = useState('')
  const [selectedClass, setSelectedClass] = useState('all')
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [isEvaluateOpen, setIsEvaluateOpen] = useState(false)
  const [selectedHomework, setSelectedHomework] = useState(null)

  const [homeworkList, setHomeworkList] = useState([])

  const [formData, setFormData] = useState({
    title: '',
    subject: 'Mathematics',
    class: 'Standard I',
    section: 'A',
    assignDate: '',
    dueDate: '',
    assignedBy: '',
    description: '',
  })

  const filteredList = homeworkList.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.subject.toLowerCase().includes(search.toLowerCase()) ||
      item.assignedBy.toLowerCase().includes(search.toLowerCase())
    const matchesClass = selectedClass === 'all' || item.class.includes(selectedClass)
    return matchesSearch && matchesClass
  })

  const handleAddSubmit = (e) => {
    e.preventDefault()
    const newHw = {
      id: Date.now(),
      ...formData,
      totalAssigned: 36,
      submitted: 0,
      evaluated: 0,
      status: 'Active',
    }
    setHomeworkList([newHw, ...homeworkList])
    setIsAddOpen(false)
    setFormData({
      title: '',
      subject: 'Mathematics',
      class: 'Standard I',
      section: 'A',
      assignDate: '13 Nov 2026',
      dueDate: '16 Nov 2026',
      assignedBy: 'Mrs. Shabana Begum',
      description: '',
    })
  }

  const handleEditSubmit = (e) => {
    e.preventDefault()
    setHomeworkList((prev) =>
      prev.map((h) => (h.id === selectedHomework.id ? { ...h, ...selectedHomework } : h)),
    )
    setIsEditOpen(false)
  }

  const handleDeleteSubmit = () => {
    setHomeworkList((prev) => prev.filter((h) => h.id !== selectedHomework.id))
    setIsDeleteOpen(false)
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl bg-white p-6 shadow-xs border border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center bg-emerald-50 text-emerald-800 rounded-xl justify-center font-bold">
              <FileText className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Daily Homework & Assignment Board
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Assign coursework, monitor student submissions, and evaluate academic progress
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => setIsAddOpen(true)}
          className="flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900 transition-colors shadow-xs"
        >
          <Plus className="h-4 w-4" />
          <span>Post New Homework</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl bg-white p-4 shadow-xs border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search homework by title, subject, or teacher..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter className="h-4 w-4 text-slate-400" />
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:bg-white focus:outline-none"
          >
            <option value="all">All Classes</option>
            <option value="LKG">LKG</option>
            <option value="UKG">UKG</option>
            <option value="Standard I">Standard I</option>
            <option value="Standard II">Standard II</option>
            <option value="Standard III">Standard III</option>
            <option value="Standard IV">Standard IV</option>
            <option value="Standard V">Standard V</option>
          </select>
        </div>
      </div>

      {/* Homework Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredList.map((hw) => {
          const submissionPercent = Math.round((hw.submitted / hw.totalAssigned) * 100)
          return (
            <div
              key={hw.id}
              className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
                    {hw.subject}
                  </span>
                  <span
                    className={cn(
                      'text-[10px] font-bold px-2 py-0.5 rounded-full',
                      hw.status === 'Completed'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'bg-warning-bg text-warning-dark border border-warning/30',
                    )}
                  >
                    ● {hw.status}
                  </span>
                </div>

                <h3 className="font-bold text-sm text-slate-900 mt-2.5 line-clamp-2">
                  {hw.title}
                </h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{hw.description}</p>

                <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Grade & Sec</span>
                    <span className="font-bold text-slate-800">
                      {hw.class} ({hw.section})
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Due Date</span>
                    <span className="font-bold text-rose-600">{hw.dueDate}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Assigned By</span>
                    <span className="font-medium text-slate-700 truncate block">
                      {hw.assignedBy}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Assigned Date</span>
                    <span className="font-medium text-slate-600">{hw.assignDate}</span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-4 space-y-1">
                  <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600">
                    <span>Submissions</span>
                    <span>
                      {hw.submitted}/{hw.totalAssigned} ({submissionPercent}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                      style={{ width: `${submissionPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  onClick={() => {
                    setSelectedHomework(hw)
                    setIsEvaluateOpen(true)
                  }}
                  className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:text-emerald-950 transition-colors"
                >
                  <FileCheck className="h-3.5 w-3.5" />
                  <span>Evaluate Submissions</span>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setSelectedHomework({ ...hw })
                      setIsEditOpen(true)
                    }}
                    className="p-1.5 text-slate-500 hover:text-emerald-800 hover:bg-slate-100 rounded-lg transition-colors"
                    title="Edit Homework"
                  >
                    <Edit className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      setSelectedHomework(hw)
                      setIsDeleteOpen(true)
                    }}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Delete Homework"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* EVALUATION DIALOG */}
      {isEvaluateOpen && selectedHomework && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FileCheck className="h-4 w-4 text-emerald-700" />
                <h3 className="text-sm font-bold text-slate-900">
                  Evaluation: {selectedHomework.title}
                </h3>
              </div>
              <button
                onClick={() => setIsEvaluateOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="py-4 space-y-4">
              <div className="bg-emerald-50/60 p-3 rounded-xl border border-emerald-100 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-emerald-900">{selectedHomework.class} - {selectedHomework.subject}</span>
                  <p className="text-slate-600 text-[11px] mt-0.5">Assigned by {selectedHomework.assignedBy}</p>
                </div>
                <div className="text-right">
                  <span className="font-extrabold text-emerald-800">{selectedHomework.submitted} Submissions</span>
                  <p className="text-slate-500 text-[10px]">Total enrolled: {selectedHomework.totalAssigned}</p>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="p-2.5">Student Name</th>
                      <th className="p-2.5">Status</th>
                      <th className="p-2.5">Remarks / Grade</th>
                      <th className="p-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr className="hover:bg-slate-50">
                      <td className="p-2.5 font-bold text-slate-800">Mohammed Zayan</td>
                      <td className="p-2.5"><span className="text-emerald-700 font-bold">Submitted</span></td>
                      <td className="p-2.5 text-slate-600">Excellent handwriting (A+)</td>
                      <td className="p-2.5 text-right"><span className="text-emerald-800 font-semibold">Verified</span></td>
                    </tr>
                    <tr className="hover:bg-slate-50">
                      <td className="p-2.5 font-bold text-slate-800">Ayesha Fathima</td>
                      <td className="p-2.5"><span className="text-emerald-700 font-bold">Submitted</span></td>
                      <td className="p-2.5 text-slate-600">Well attempted (A)</td>
                      <td className="p-2.5 text-right"><span className="text-emerald-800 font-semibold">Verified</span></td>
                    </tr>
                    <tr className="hover:bg-slate-50">
                      <td className="p-2.5 font-bold text-slate-800">Abdul Rahman</td>
                      <td className="p-2.5"><span className="text-amber-600 font-bold">Late Submission</span></td>
                      <td className="p-2.5 text-slate-600">Needs neater margins</td>
                      <td className="p-2.5 text-right"><span className="text-emerald-800 font-semibold">Verified</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setIsEvaluateOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                onClick={() => {
                  alert('Evaluation marks sent to parent mobile portal successfully!')
                  setIsEvaluateOpen(false)
                }}
                className="rounded-xl bg-emerald-800 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-900"
              >
                Publish Evaluation to Parents
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POST HOMEWORK MODAL */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileText className="h-4 w-4 text-emerald-700" />
                Post New Homework Assignment
              </h3>
              <button
                onClick={() => setIsAddOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4 pt-4">
              <div>
                <label className="text-[11px] font-bold text-slate-700">Homework Title *</label>
                <input
                  required
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Science Chapter 4 Revision Questions"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Subject</label>
                  <select
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
                  >
                    <option value="English">English</option>
                    <option value="Tamil Language">Tamil Language</option>
                    <option value="Mathematics">Mathematics</option>
                    <option value="EVS / Science">EVS / Science</option>
                    <option value="Dheeniyath & Quran">Dheeniyath & Quran</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Class</label>
                  <select
                    value={formData.class}
                    onChange={(e) => setFormData({ ...formData, class: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
                  >
                    <option value="LKG">LKG</option>
                    <option value="UKG">UKG</option>
                    <option value="Standard I">Standard I</option>
                    <option value="Standard II">Standard II</option>
                    <option value="Standard III">Standard III</option>
                    <option value="Standard IV">Standard IV</option>
                    <option value="Standard V">Standard V</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Section</label>
                  <select
                    value={formData.section}
                    onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
                  >
                    <option value="A">Section A</option>
                    <option value="B">Section B</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Due Date *</label>
                  <input
                    required
                    type="text"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    placeholder="e.g. 18 Nov 2026"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Teacher In-Charge</label>
                  <input
                    type="text"
                    value={formData.assignedBy}
                    onChange={(e) => setFormData({ ...formData, assignedBy: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700">Task Instructions & Description</label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Detail what pages to solve, questions to memorize, or chart work..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-800 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                >
                  Publish Homework
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {isEditOpen && selectedHomework && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Edit className="h-4 w-4 text-emerald-700" />
                Edit Homework Assignment
              </h3>
              <button
                onClick={() => setIsEditOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 pt-4">
              <div>
                <label className="text-[11px] font-bold text-slate-700">Title</label>
                <input
                  type="text"
                  value={selectedHomework.title}
                  onChange={(e) =>
                    setSelectedHomework({ ...selectedHomework, title: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Due Date</label>
                  <input
                    type="text"
                    value={selectedHomework.dueDate}
                    onChange={(e) =>
                      setSelectedHomework({ ...selectedHomework, dueDate: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Status</label>
                  <select
                    value={selectedHomework.status}
                    onChange={(e) =>
                      setSelectedHomework({ ...selectedHomework, status: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
                  >
                    <option value="Active">Active</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700">Instructions</label>
                <textarea
                  rows={3}
                  value={selectedHomework.description}
                  onChange={(e) =>
                    setSelectedHomework({ ...selectedHomework, description: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-800 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {isDeleteOpen && selectedHomework && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 text-center animate-modal-pop">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-900">Delete Homework</h3>
            <p className="mt-1 text-xs text-slate-500">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-slate-800">{selectedHomework.title}</span>?
            </p>
            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                onClick={() => setIsDeleteOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteSubmit}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

