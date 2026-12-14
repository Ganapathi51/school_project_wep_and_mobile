import { useState } from 'react'
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Edit,
  FileCheck,
  Filter,
  GraduationCap,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react'
import { cn } from '../../lib/utils'

export function AdminSubjects() {
  const [search, setSearch] = useState('')
  const [selectedType, setSelectedType] = useState('all')
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [selectedSubject, setSelectedSubject] = useState(null)

  const [subjects, setSubjects] = useState([])

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    type: 'Theory',
    classes: 'Standard I - V',
    weeklyPeriods: 5,
    assignedTeacher: '',
    passMarks: 35,
    fullMarks: 100,
  })

  const filteredSubjects = subjects.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.code.toLowerCase().includes(search.toLowerCase()) ||
      s.assignedTeacher.toLowerCase().includes(search.toLowerCase())
    const matchesType = selectedType === 'all' || s.type.toLowerCase().includes(selectedType.toLowerCase())
    return matchesSearch && matchesType
  })

  const handleAddSubject = (e) => {
    e.preventDefault()
    const newSub = {
      id: Date.now(),
      ...formData,
      status: 'Active',
    }
    setSubjects([...subjects, newSub])
    setIsAddOpen(false)
    setFormData({
      name: '',
      code: '',
      type: 'Theory',
      classes: 'Standard I - V',
      weeklyPeriods: 5,
      assignedTeacher: '',
      passMarks: 35,
      fullMarks: 100,
    })
  }

  const handleEditSubmit = (e) => {
    e.preventDefault()
    setSubjects((prev) =>
      prev.map((s) => (s.id === selectedSubject.id ? { ...s, ...selectedSubject } : s)),
    )
    setIsEditOpen(false)
  }

  const handleDeleteSubject = () => {
    setSubjects((prev) => prev.filter((s) => s.id !== selectedSubject.id))
    setIsDeleteOpen(false)
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl bg-white p-6 shadow-xs border border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center bg-emerald-50 text-emerald-800 rounded-xl justify-center font-bold">
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Subject & Syllabus Master
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Curriculum structure, syllabus allocation, weekly periods, and faculty assignments
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => setIsAddOpen(true)}
          className="flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900 transition-colors shadow-xs"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Subject</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs">
          <span className="text-[11px] text-slate-500 font-medium">Total Subjects</span>
          <p className="text-2xl font-bold text-slate-900 mt-1">{subjects.length}</p>
          <span className="text-[10px] text-emerald-700 font-semibold mt-1 block">
            Across 8 Grade Levels
          </span>
        </div>
        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs">
          <span className="text-[11px] text-slate-500 font-medium">Languages & Arts</span>
          <p className="text-2xl font-bold text-emerald-700 mt-1">4</p>
          <span className="text-[10px] text-slate-500 mt-1 block">English, Tamil, Arabic, Art</span>
        </div>
        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs">
          <span className="text-[11px] text-slate-500 font-medium">STEM & Science</span>
          <p className="text-2xl font-bold text-blue-600 mt-1">3</p>
          <span className="text-[10px] text-slate-500 mt-1 block">Maths, EVS & Computer</span>
        </div>
        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs">
          <span className="text-[11px] text-slate-500 font-medium">Dheeniyath & Hifz</span>
          <p className="text-2xl font-bold text-amber-600 mt-1">2</p>
          <span className="text-[10px] text-slate-500 mt-1 block">Tajweed Quran & Dheeniyath</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl bg-white p-4 shadow-xs border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search subjects, codes, or teachers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter className="h-4 w-4 text-slate-400" />
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:bg-white focus:outline-none"
          >
            <option value="all">All Subject Types</option>
            <option value="theory">Theory</option>
            <option value="practical">Practical / Lab</option>
            <option value="oral">Oral / Recitation</option>
          </select>
        </div>
      </div>

      {/* Subjects Table */}
      <div className="rounded-2xl bg-white shadow-xs border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Subject Name & Code</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Grade / Classes</th>
                <th className="py-3.5 px-4">Assigned Teacher</th>
                <th className="py-3.5 px-4 text-center">Weekly Periods</th>
                <th className="py-3.5 px-4 text-center">Marks (Pass/Full)</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSubjects.map((sub) => (
                <tr key={sub.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900">{sub.name}</div>
                    <span className="text-[10px] font-mono text-emerald-800 font-bold bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200 inline-block mt-0.5">
                      {sub.code}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 border border-slate-200">
                      {sub.type}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 font-medium">{sub.classes}</td>
                  <td className="py-3.5 px-4 font-medium text-slate-800">
                    <div className="flex items-center gap-1.5">
                      <UserCheck className="h-3.5 w-3.5 text-emerald-700" />
                      <span>{sub.assignedTeacher}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span className="inline-flex items-center gap-1 font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-full">
                      <Clock className="h-3 w-3 text-slate-400" />
                      {sub.weeklyPeriods}/wk
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span className="font-semibold text-slate-700">
                      {sub.passMarks} / {sub.fullMarks}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => {
                          setSelectedSubject({ ...sub })
                          setIsEditOpen(true)
                        }}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-800 transition-colors"
                        title="Edit Subject"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          setSelectedSubject(sub)
                          setIsDeleteOpen(true)
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                        title="Delete Subject"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD SUBJECT DIALOG */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-emerald-700" />
                Add New Curriculum Subject
              </h3>
              <button
                onClick={() => setIsAddOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubject} className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Subject Name *</label>
                  <input
                    required
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Science & Discovery"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Subject Code *</label>
                  <input
                    required
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    placeholder="e.g. SCI-104"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Subject Type</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
                  >
                    <option value="Theory">Theory</option>
                    <option value="Theory + Practical">Theory + Practical</option>
                    <option value="Lab Practical">Lab Practical</option>
                    <option value="Oral / Recitation">Oral / Recitation</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Weekly Periods</label>
                  <input
                    type="number"
                    min="1"
                    max="12"
                    value={formData.weeklyPeriods}
                    onChange={(e) =>
                      setFormData({ ...formData, weeklyPeriods: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Pass Marks</label>
                  <input
                    type="number"
                    value={formData.passMarks}
                    onChange={(e) =>
                      setFormData({ ...formData, passMarks: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700">Assigned Teacher *</label>
                <input
                  required
                  type="text"
                  value={formData.assignedTeacher}
                  onChange={(e) => setFormData({ ...formData, assignedTeacher: e.target.value })}
                  placeholder="e.g. Mrs. Shabana Begum"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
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
                  Save Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {isEditOpen && selectedSubject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Edit className="h-4 w-4 text-emerald-700" />
                Edit Subject: {selectedSubject.name}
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
                <label className="text-[11px] font-bold text-slate-700">Subject Name</label>
                <input
                  type="text"
                  value={selectedSubject.name}
                  onChange={(e) =>
                    setSelectedSubject({ ...selectedSubject, name: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Assigned Teacher</label>
                  <input
                    type="text"
                    value={selectedSubject.assignedTeacher}
                    onChange={(e) =>
                      setSelectedSubject({ ...selectedSubject, assignedTeacher: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Weekly Periods</label>
                  <input
                    type="number"
                    value={selectedSubject.weeklyPeriods}
                    onChange={(e) =>
                      setSelectedSubject({
                        ...selectedSubject,
                        weeklyPeriods: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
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
                  Update Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE DIALOG */}
      {isDeleteOpen && selectedSubject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 text-center animate-modal-pop">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-900">Remove Subject</h3>
            <p className="mt-1 text-xs text-slate-500">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-slate-800">{selectedSubject.name}</span> ({selectedSubject.code})?
            </p>
            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                onClick={() => setIsDeleteOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteSubject}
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

