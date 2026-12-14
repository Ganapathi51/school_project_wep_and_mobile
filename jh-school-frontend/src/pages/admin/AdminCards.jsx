import { useState } from 'react'
import {
  CreditCard,
  Download,
  Edit,
  Eye,
  Filter,
  Layers,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react'
import { mockStudents } from '../../data/adminData'
import { school } from '../../data/school'
import { cn } from '../../lib/utils'

export function AdminCards() {
  const [activeTab, setActiveTab] = useState('students') // 'students' | 'staff' | 'templates'
  const [search, setSearch] = useState('')
  const [selectedClass, setSelectedClass] = useState('all')
  const [selectedCard, setSelectedCard] = useState(null)
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false)
  const [isAddCardOpen, setIsAddCardOpen] = useState(false)
  const [isEditCardOpen, setIsEditCardOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [cardToEdit, setCardToEdit] = useState(null)
  const [cardToDelete, setCardToDelete] = useState(null)

  const [cardsList, setCardsList] = useState(
    mockStudents.map((s, idx) => ({
      ...s,
      cardNo: `JH-IDC-${1000 + idx}`,
      bloodGroup: ['O+', 'B+', 'A+', 'AB+'][idx % 4],
      issueDate: '01 Jun 2026',
      validThru: '31 May 2027',
      status: 'Active',
      emergencyContact: s.contact,
    })),
  )

  const [formData, setFormData] = useState({
    name: '',
    rollNo: '',
    class: 'Standard I',
    section: 'A',
    bloodGroup: 'B+',
    parentName: '',
    contact: '',
    issueDate: '01 Jun 2026',
    validThru: '31 May 2027',
  })

  const filteredCards = cardsList.filter((card) => {
    const matchesSearch =
      card.name.toLowerCase().includes(search.toLowerCase()) ||
      card.cardNo.toLowerCase().includes(search.toLowerCase()) ||
      card.rollNo.includes(search)
    const matchesClass = selectedClass === 'all' || card.class.includes(selectedClass)
    return matchesSearch && matchesClass
  })

  const handleCreateCard = (e) => {
    e.preventDefault()
    const newCard = {
      id: `JH-2024-${Date.now().toString().slice(-3)}`,
      cardNo: `JH-IDC-${1050 + cardsList.length}`,
      name: formData.name,
      rollNo: formData.rollNo || '199',
      class: formData.class,
      section: formData.section,
      bloodGroup: formData.bloodGroup,
      parentName: formData.parentName,
      contact: formData.contact,
      emergencyContact: formData.contact,
      issueDate: formData.issueDate,
      validThru: formData.validThru,
      status: 'Active',
      gender: 'Male',
      avatarColor: 'bg-emerald-100 text-emerald-800',
    }
    setCardsList([newCard, ...cardsList])
    setIsAddCardOpen(false)
    setFormData({
      name: '',
      rollNo: '',
      class: 'Standard I',
      section: 'A',
      bloodGroup: 'B+',
      parentName: '',
      contact: '',
      issueDate: '01 Jun 2026',
      validThru: '31 May 2027',
    })
  }

  const handleEditSubmit = (e) => {
    e.preventDefault()
    setCardsList((prev) =>
      prev.map((c) => (c.id === cardToEdit.id ? { ...c, ...cardToEdit } : c)),
    )
    setIsEditCardOpen(false)
  }

  const handleDeleteCard = () => {
    setCardsList((prev) => prev.filter((c) => c.id !== cardToDelete.id))
    setIsDeleteModalOpen(false)
  }

  const openPrintModal = (card) => {
    setSelectedCard(card)
    setIsPrintModalOpen(true)
  }

  const openEditModal = (card) => {
    setCardToEdit({ ...card })
    setIsEditCardOpen(true)
  }

  const openDeleteModal = (card) => {
    setCardToDelete(card)
    setIsDeleteModalOpen(true)
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl bg-white p-6 shadow-xs border border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center dark:bg-emerald-950/40 bg-emerald-50 text-emerald-700 rounded-xl justify-center font-bold">
              <CreditCard className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                ID Card Management & Studio
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Generate, customize, and print high-resolution RFID & QR identity cards
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAddCardOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900 transition-colors shadow-xs"
          >
            <Plus className="h-4 w-4" />
            <span>Issue New ID Card</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 gap-4">
        <button
          onClick={() => setActiveTab('students')}
          className={cn(
            'pb-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-2',
            activeTab === 'students'
              ? 'border-emerald-700 text-emerald-800'
              : 'border-transparent text-slate-500 hover:text-slate-700',
          )}
        >
          <CreditCard className="h-4 w-4" />
          <span>Student ID Cards ({cardsList.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('staff')}
          className={cn(
            'pb-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-2',
            activeTab === 'staff'
              ? 'border-emerald-700 text-emerald-800'
              : 'border-transparent text-slate-500 hover:text-slate-700',
          )}
        >
          <UserCheck className="h-4 w-4" />
          <span>Staff & Faculty Cards (29)</span>
        </button>
        <button
          onClick={() => setActiveTab('templates')}
          className={cn(
            'pb-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-2',
            activeTab === 'templates'
              ? 'border-emerald-700 text-emerald-800'
              : 'border-transparent text-slate-500 hover:text-slate-700',
          )}
        >
          <Layers className="h-4 w-4" />
          <span>Card Templates & Layouts</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl bg-white p-4 shadow-xs border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by student name, card #, roll #..."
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
            <option value="all">All Grades / Classes</option>
            <option value="LKG">LKG</option>
            <option value="UKG">UKG</option>
            <option value="Standard I">Standard I</option>
            <option value="Standard II">Standard II</option>
            <option value="Standard III">Standard III</option>
            <option value="Standard IV">Standard IV</option>
          </select>
        </div>
      </div>

      {/* Cards Grid */}
      {activeTab === 'students' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCards.map((card) => (
            <div
              key={card.id}
              className="rounded-2xl bg-white border border-slate-200 shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
            >
              {/* Card Header Preview */}
              <div className="bg-gradient-to-r from-[#0F3A78] to-emerald-900 p-4 text-white relative">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-lg bg-gold/20 flex items-center justify-center font-bold text-gold text-xs border border-gold/40">
                      JH
                    </div>
                    <div>
                      <h4 className="text-xs font-bold leading-tight text-cream">
                        {school.name}
                      </h4>
                      <p className="text-[9px] text-emerald-200/80">Lalpet, Tamil Nadu</p>
                    </div>
                  </div>
                  <span className="text-[9px] font-bold bg-gold/20 text-gold px-2 py-0.5 rounded-full border border-gold/30">
                    {card.cardNo}
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 space-y-4">
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      'h-16 w-16 rounded-xl flex items-center justify-center font-bold text-lg border-2 border-emerald-600/30 shrink-0 shadow-inner',
                      card.avatarColor,
                    )}
                  >
                    {card.name.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-sm text-slate-900 truncate">
                      {card.name}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium">
                      Roll No: <span className="text-slate-800 font-bold">{card.rollNo}</span>
                    </p>
                    <p className="text-xs text-emerald-700 font-semibold">
                      {card.class} - Sec {card.section}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Blood Group</span>
                    <span className="font-bold text-red-600">{card.bloodGroup}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Emergency Phone</span>
                    <span className="font-semibold text-slate-700 truncate block">
                      {card.contact}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Valid Thru</span>
                    <span className="font-semibold text-slate-700">{card.validThru}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Status</span>
                    <span className="inline-flex items-center text-emerald-700 font-bold">
                      ● Active
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Actions Footer */}
              <div className="border-t border-slate-100 bg-slate-50/70 p-3 flex items-center justify-between">
                <button
                  onClick={() => openPrintModal(card)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:text-emerald-950 transition-colors"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Preview & Print</span>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEditModal(card)}
                    className="p-1.5 text-slate-500 hover:text-emerald-800 hover:bg-white rounded-lg transition-colors"
                    title="Edit Card Details"
                  >
                    <Edit className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => openDeleteModal(card)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Move to Trash"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'staff' && (
        <div className="rounded-2xl bg-white p-8 text-center border border-slate-200 space-y-3">
          <UserCheck className="h-10 w-10 text-emerald-700 mx-auto" />
          <h3 className="font-bold text-base text-slate-800">Faculty & Staff Identity Cards</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            All 29 teaching and 19 administrative staff members have digital RFID credentials
            assigned with biometric sync.
          </p>
          <button
            onClick={() => setActiveTab('students')}
            className="rounded-xl bg-slate-100 text-slate-700 px-4 py-2 text-xs font-bold hover:bg-slate-200"
          >
            Return to Student Cards
          </button>
        </div>
      )}

      {activeTab === 'templates' && (
        <div className="rounded-2xl bg-white p-8 border border-slate-200 space-y-4">
          <div className="flex items-center gap-3">
            <Layers className="h-6 w-6 text-emerald-700" />
            <div>
              <h3 className="font-bold text-sm text-slate-900">ID Card Layout Studio</h3>
              <p className="text-xs text-slate-500">
                Choose template orientations: Vertical ID (CR80 standard) or Horizontal Landscape
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="border-2 border-emerald-600 rounded-xl p-4 bg-emerald-50/30">
              <span className="text-xs font-bold text-emerald-800">Standard Blue & Gold Vertical (Default)</span>
              <p className="text-[11px] text-slate-600 mt-1">Includes school emblem, barcode, QR code for automated attendance scan.</p>
            </div>
            <div className="border border-slate-200 rounded-xl p-4 hover:border-slate-300">
              <span className="text-xs font-bold text-slate-700">Horizontal Executive White</span>
              <p className="text-[11px] text-slate-600 mt-1">Ideal for staff and board management identification.</p>
            </div>
          </div>
        </div>
      )}

      {/* PRINT & PREVIEW MODAL */}
      {isPrintModalOpen && selectedCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Printer className="h-4 w-4 text-emerald-700" />
                <h3 className="text-sm font-bold text-slate-900">
                  ID Card Print Preview
                </h3>
              </div>
              <button
                onClick={() => setIsPrintModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Visual Physical ID Card Simulation */}
            <div className="py-6 flex justify-center">
              <div className="w-72 rounded-2xl bg-white border-2 border-slate-300 shadow-xl overflow-hidden font-sans">
                {/* Header */}
                <div className="bg-[#0F3A78] text-white p-3 text-center border-b-2 border-gold/60">
                  <h4 className="text-[11px] font-black tracking-wide text-gold uppercase">
                    {school.name}
                  </h4>
                  <p className="text-[8px] text-emerald-200">
                    Recognised by Govt of Tamil Nadu
                  </p>
                </div>

                {/* Photo & Identity */}
                <div className="p-4 text-center space-y-2">
                  <div
                    className={cn(
                      'mx-auto h-20 w-20 rounded-xl flex items-center justify-center font-bold text-2xl border-2 border-slate-200 shadow-xs',
                      selectedCard.avatarColor,
                    )}
                  >
                    {selectedCard.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 leading-tight">
                      {selectedCard.name}
                    </h4>
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full mt-1 inline-block border border-emerald-200">
                      STUDENT
                    </span>
                  </div>

                  <div className="text-left text-[10px] space-y-1 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Roll No:</span>
                      <span className="font-bold text-slate-800">{selectedCard.rollNo}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Class & Sec:</span>
                      <span className="font-bold text-slate-800">
                        {selectedCard.class} - {selectedCard.section}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Blood Group:</span>
                      <span className="font-bold text-red-600">{selectedCard.bloodGroup}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Emergency Phone:</span>
                      <span className="font-bold text-slate-800">{selectedCard.contact}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Card ID:</span>
                      <span className="font-bold text-slate-800">{selectedCard.cardNo}</span>
                    </div>
                  </div>

                  {/* QR Code Bar */}
                  <div className="pt-2 flex items-center justify-between border-t border-slate-100 px-2">
                    <QrCode className="h-8 w-8 text-slate-800" />
                    <div className="text-right">
                      <span className="text-[8px] text-slate-400 block">Principal Signature</span>
                      <span className="font-serif italic text-xs font-bold text-slate-700">
                        M.H. Ismail
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setIsPrintModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                onClick={() => {
                  window.print()
                }}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Send to ID Card Printer</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD NEW CARD DIALOG */}
      {isAddCardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-emerald-700" />
                Issue New Student ID Card
              </h3>
              <button
                onClick={() => setIsAddCardOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCard} className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Full Name *</label>
                  <input
                    required
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Salman Khan"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Roll Number *</label>
                  <input
                    required
                    type="text"
                    value={formData.rollNo}
                    onChange={(e) => setFormData({ ...formData, rollNo: e.target.value })}
                    placeholder="e.g. 109"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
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
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Blood Group</label>
                  <select
                    value={formData.bloodGroup}
                    onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
                  >
                    <option value="A+">A+</option>
                    <option value="B+">B+</option>
                    <option value="O+">O+</option>
                    <option value="AB+">AB+</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Parent / Guardian</label>
                  <input
                    type="text"
                    value={formData.parentName}
                    onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
                    placeholder="Father / Mother name"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Emergency Phone</label>
                  <input
                    type="text"
                    value={formData.contact}
                    onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                    placeholder="+91 98400 00000"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddCardOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-800 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                >
                  Generate & Save Card
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {isEditCardOpen && cardToEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Edit className="h-4 w-4 text-emerald-700" />
                Edit ID Card Details: {cardToEdit.cardNo}
              </h3>
              <button
                onClick={() => setIsEditCardOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 pt-4">
              <div>
                <label className="text-[11px] font-bold text-slate-700">Student Name</label>
                <input
                  type="text"
                  value={cardToEdit.name}
                  onChange={(e) => setCardToEdit({ ...cardToEdit, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Blood Group</label>
                  <input
                    type="text"
                    value={cardToEdit.bloodGroup}
                    onChange={(e) => setCardToEdit({ ...cardToEdit, bloodGroup: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Emergency Phone</label>
                  <input
                    type="text"
                    value={cardToEdit.contact}
                    onChange={(e) => setCardToEdit({ ...cardToEdit, contact: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditCardOpen(false)}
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

      {/* MOVE TO TRASH / REVOKE DIALOG */}
      {isDeleteModalOpen && cardToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 text-center animate-modal-pop">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-900">Revoke ID Card</h3>
            <p className="mt-1 text-xs text-slate-500">
              Are you sure you want to deactivate and revoke{' '}
              <span className="font-semibold text-slate-800">{cardToDelete.cardNo}</span> for{' '}
              <span className="font-semibold text-slate-800">{cardToDelete.name}</span>?
            </p>
            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteCard}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                Yes, Revoke Card
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

