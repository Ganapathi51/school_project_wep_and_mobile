import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  Award,
  BookOpen,
  Bus,
  CalendarCheck,
  CreditCard,
  Download,
  FileText,
  GraduationCap,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Printer,
  ShieldCheck,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { ROLE_LABELS } from '../lib/roles'
import { parseJsonResponse } from '../lib/utils'

function InfoTile({ label, value, mono = false, accent = '' }) {
  if (value === undefined || value === null || value === '') return null
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 space-y-1">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
      <p className={`text-xs font-semibold break-words ${mono ? 'font-mono' : ''} ${accent || 'text-slate-900'}`}>
        {value}
      </p>
    </div>
  )
}

function SectionHeading({ icon: Icon, title, badge }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 mb-3">
      <div className="flex items-center gap-2">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
          <Icon className="h-4 w-4" />
        </span>
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">{title}</h4>
      </div>
      {badge && (
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
          {badge}
        </span>
      )}
    </div>
  )
}

export function StudentDetailsModal({ studentId, initialStudent = null, onClose, renderFooterActions }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [details, setDetails] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    if (!studentId) return undefined
    let active = true
    setLoading(true)
    setError('')
    setActiveTab('overview')

    fetch(`/api/students/${encodeURIComponent(studentId)}/details`)
      .then((res) => parseJsonResponse(res, 'Could not load student details.'))
      .then((data) => {
        if (!active) return
        setDetails(data)
      })
      .catch((err) => {
        if (!active) return
        setError(err?.message || 'Unable to load student details for your role.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [studentId])

  const student = details?.student || initialStudent || {}
  const sections = details?.sections || {}
  const visibility = details?.visibility || {}
  const viewerRole = details?.viewerRole || ''

  const tabs = useMemo(() => {
    const items = [{ id: 'overview', label: 'Overview', icon: User }]
    if (visibility.guardians && sections.guardians) {
      items.push({ id: 'guardians', label: 'Parents', icon: Users })
    }
    if ((visibility.academics && sections.academics) || (visibility.arabic && sections.arabic)) {
      items.push({ id: 'academics', label: 'Academics', icon: GraduationCap })
    }
    if ((visibility.attendance && sections.attendance) || (visibility.dailyActivities && sections.dailyActivities)) {
      items.push({ id: 'attendance', label: 'Attendance', icon: CalendarCheck })
    }
    if ((visibility.homework && sections.homework) || (visibility.exams && sections.exams)) {
      items.push({ id: 'learning', label: 'Homework & Exams', icon: BookOpen })
    }
    if (visibility.transport && sections.transport) {
      items.push({ id: 'transport', label: 'Transport', icon: Bus })
    }
    if (visibility.fees && sections.fees) {
      items.push({ id: 'fees', label: 'Fees', icon: Wallet })
    }
    if (visibility.documents && sections.documents) {
      items.push({ id: 'documents', label: 'Documents', icon: FileText })
    }
    if (visibility.idCard) {
      items.push({ id: 'idcard', label: 'ID Card', icon: CreditCard })
    }
    return items
  }, [visibility, sections])

  useEffect(() => {
    if (!tabs.some((t) => t.id === activeTab)) {
      setActiveTab('overview')
    }
  }, [tabs, activeTab])

  if (!studentId) return null

  const roleLabel = ROLE_LABELS[viewerRole] || viewerRole || 'Authorized User'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5 animate-fade-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Student Details Popup"
    >
      <div className="flex w-full max-w-3xl max-h-[90vh] flex-col rounded-3xl border border-slate-200 bg-white shadow-2xl animate-modal-pop overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-linear-to-r from-emerald-50/70 via-white to-slate-50 px-6 py-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {student.studentPhoto ? (
              <img
                src={student.studentPhoto}
                alt={student.name || 'Student'}
                className="h-14 w-14 shrink-0 rounded-2xl object-cover border border-emerald-200 shadow-xs"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-forest text-cream font-bold text-lg shadow-xs">
                {String(student.name || 'S').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 truncate">
                  {student.name || 'Student Profile'}
                </h3>
                {student.status && (
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                      student.status === 'Active'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-rose-200 bg-rose-50 text-rose-700'
                    }`}
                  >
                    {student.status}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-emerald-800 font-mono font-semibold">
                {student.admissionNo || studentId}
                {student.rollNo ? ` • Roll: ${student.rollNo}` : ''}
                {student.class ? ` • ${student.class}${student.section ? ` (${student.section})` : ''}` : ''}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[10.5px] text-slate-500">
                {student.branchName && (
                  <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                    {student.branchName}
                  </span>
                )}
                {viewerRole && (
                  <span className="inline-flex items-center gap-1 rounded bg-sky-50 px-2 py-0.5 font-semibold text-sky-700">
                    <ShieldCheck className="h-3 w-3" />
                    Role View: {roleLabel}
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close student details"
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Role-Scoped Tab Bar */}
        {!loading && !error && tabs.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-100 bg-slate-50/60 px-6 py-2.5">
            {tabs.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-forest text-cream shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-14 gap-3 text-slate-500">
              <Loader2 className="h-7 w-7 animate-spin text-emerald-700" />
              <p className="text-xs font-semibold">Loading role-authorized student details...</p>
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-center space-y-1">
              <p className="text-sm font-bold text-rose-700">Unable to Open Student Details</p>
              <p className="text-xs text-rose-600">{error}</p>
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <div className="space-y-5">
                  <div>
                    <SectionHeading icon={User} title="Personal & Admission Details" badge={student.academicYear || undefined} />
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <InfoTile label="Full Name" value={student.name} />
                      <InfoTile label="Admission No" value={student.admissionNo} mono />
                      <InfoTile label="Roll No" value={student.rollNo} mono />
                      <InfoTile label="Class & Section" value={student.class ? `${student.class}${student.section ? ` - ${student.section}` : ''}` : ''} />
                      <InfoTile label="Gender" value={student.gender} />
                      <InfoTile label="Date of Birth" value={student.dob} />
                      <InfoTile label="Blood Group" value={student.bloodGroup} />
                      <InfoTile label="Religion" value={student.religion} />
                      <InfoTile label="Caste" value={student.caste} />
                      <InfoTile label="Mother Tongue" value={student.motherTongue} />
                      <InfoTile label="Admission Date" value={student.admissionDate} />
                      <InfoTile label="Branch" value={`${student.branchName || ''}${student.branchCode ? ` (${student.branchCode})` : ''}`} />
                      <InfoTile label="Mobile" value={student.contact} mono />
                      <InfoTile label="Email" value={student.email} />
                      <InfoTile label="City / State" value={[student.city, student.state].filter(Boolean).join(', ')} />
                      <InfoTile label="Previous School" value={student.previousSchool} />
                      <InfoTile label="Hostel / Day Scholar" value={student.hostelName} />
                      {visibility.adminMeta && (
                        <InfoTile
                          label="Portal Account"
                          value={student.accountStatus || 'Active'}
                          accent={student.accountStatus === 'Deactivated' ? 'text-rose-700' : 'text-emerald-700'}
                        />
                      )}
                    </div>
                    {(student.presentAddress || student.permanentAddress) && (
                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <InfoTile label="Present Address" value={student.presentAddress} />
                        <InfoTile label="Permanent Address" value={student.permanentAddress} />
                      </div>
                    )}
                  </div>

                  {/* Quick role-aware snapshot tiles */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {visibility.attendance && sections.attendance && (
                      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                        <p className="text-[10px] font-bold uppercase text-emerald-700">Attendance</p>
                        <p className="mt-1 text-lg font-black text-emerald-900">{sections.attendance.percentage}%</p>
                        <p className="text-[10.5px] text-emerald-700">
                          {sections.attendance.daysPresent}/{sections.attendance.totalWorkingDays} days present
                        </p>
                      </div>
                    )}
                    {visibility.exams && sections.exams && (
                      <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-3.5">
                        <p className="text-[10px] font-bold uppercase text-sky-700">Exam Average</p>
                        <p className="mt-1 text-lg font-black text-sky-900">{sections.exams.averagePercentage}%</p>
                        <p className="text-[10.5px] text-sky-700">{sections.exams.totalEntries} evaluated score(s)</p>
                      </div>
                    )}
                    {visibility.homework && sections.homework && (
                      <div className="rounded-2xl border border-violet-200 bg-violet-50/70 p-3.5">
                        <p className="text-[10px] font-bold uppercase text-violet-700">Homework</p>
                        <p className="mt-1 text-lg font-black text-violet-900">
                          {sections.homework.submittedCount}/{sections.homework.totalAssigned}
                        </p>
                        <p className="text-[10.5px] text-violet-700">{sections.homework.pendingCount} pending</p>
                      </div>
                    )}
                    {visibility.fees && sections.fees && (
                      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5">
                        <p className="text-[10px] font-bold uppercase text-amber-800">Fee Status</p>
                        <p className="mt-1 text-lg font-black text-amber-900">{sections.fees.feeStatus}</p>
                        <p className="text-[10.5px] text-amber-800">
                          Pending: ₹{Number(sections.fees.pendingAmount || 0).toLocaleString('en-IN')}
                        </p>
                      </div>
                    )}
                    {visibility.transport && sections.transport && (
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                        <p className="text-[10px] font-bold uppercase text-slate-600">Transport</p>
                        <p className="mt-1 text-sm font-black text-slate-900">{sections.transport.accessStatus}</p>
                        <p className="text-[10.5px] text-slate-500 truncate">
                          {sections.transport.routeName || 'No route assigned'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'guardians' && sections.guardians && (
                <div className="space-y-4">
                  <SectionHeading icon={Users} title="Parents & Guardian Contacts" />
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <InfoTile label="Father Name" value={sections.guardians.fatherName} />
                    <InfoTile label="Mother Name" value={sections.guardians.motherName} />
                    <InfoTile label="Primary Guardian" value={sections.guardians.primaryGuardian} />
                    <InfoTile label="Relation" value={sections.guardians.guardianRelation} />
                    <InfoTile label="Emergency Phone" value={sections.guardians.emergencyPhone} mono />
                    <InfoTile label="Guardian Email" value={sections.guardians.guardianEmail} />
                    <InfoTile label="Occupation" value={sections.guardians.occupation} />
                  </div>
                  {sections.guardians.guardianAddress && (
                    <InfoTile label="Guardian Address" value={sections.guardians.guardianAddress} />
                  )}
                  {Array.isArray(sections.guardians.linkedParents) && sections.guardians.linkedParents.length > 0 && (
                    <div className="space-y-2 pt-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Registered Directory Profiles ({sections.guardians.linkedParents.length})
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {sections.guardians.linkedParents.map((p) => (
                          <div key={p.id || p.name} className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-900">{p.name}</span>
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                {p.relation}
                              </span>
                            </div>
                            {p.phone && (
                              <p className="flex items-center gap-1.5 text-xs font-mono text-slate-600">
                                <Phone className="h-3 w-3 text-emerald-700" /> {p.phone}
                              </p>
                            )}
                            {p.email && (
                              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                                <Mail className="h-3 w-3 text-slate-400" /> {p.email}
                              </p>
                            )}
                            {p.address && (
                              <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                                <MapPin className="h-3 w-3 text-slate-400 shrink-0" /> {p.address}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'academics' && (sections.academics || sections.arabic) && (
                <div className="space-y-5">
                  {sections.academics && (
                    <div>
                      <SectionHeading icon={GraduationCap} title="Academic Enrollment" badge={sections.academics.academicYear} />
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <InfoTile label="Class" value={sections.academics.className} />
                        <InfoTile label="Section" value={sections.academics.section} />
                        <InfoTile label="Roll Number" value={sections.academics.rollNo} mono />
                        <InfoTile label="Class Teacher" value={sections.academics.classTeacherName || 'Not assigned'} />
                      </div>
                      {Array.isArray(sections.academics.subjects) && sections.academics.subjects.length > 0 && (
                        <div className="mt-3">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                            Subjects ({sections.academics.subjects.length})
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {sections.academics.subjects.map((sub, idx) => (
                              <span
                                key={sub.id || idx}
                                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700"
                              >
                                {sub.name}{sub.code ? ` (${sub.code})` : ''}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {sections.arabic && (
                    <div>
                      <SectionHeading
                        icon={BookOpen}
                        title="Arabic Studies Enrollment"
                        badge={sections.arabic.enrolled ? 'Enrolled' : 'Not Allocated'}
                      />
                      {sections.arabic.allocations?.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {sections.arabic.allocations.map((al) => (
                            <div key={al.id} className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-1">
                              <p className="text-xs font-bold text-emerald-950">
                                {al.arabicClassName} — {al.arabicSectionName}
                              </p>
                              <p className="text-[11px] text-emerald-700">
                                Year: {al.academicYear} • Status: {al.status}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">No active Arabic Studies class allocation.</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'attendance' && (sections.attendance || sections.dailyActivities) && (
                <div className="space-y-5">
                  {sections.attendance && (
                    <div>
                      <SectionHeading
                        icon={CalendarCheck}
                        title="Attendance Summary"
                        badge={`${sections.attendance.percentage}% Present`}
                      />
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
                        <InfoTile label="Working Days" value={String(sections.attendance.totalWorkingDays)} />
                        <InfoTile label="Present" value={String(sections.attendance.daysPresent)} accent="text-emerald-700" />
                        <InfoTile label="Absent" value={String(sections.attendance.daysAbsent)} accent="text-rose-700" />
                        <InfoTile label="Leave" value={String(sections.attendance.leaveDays)} accent="text-amber-700" />
                      </div>
                      {sections.attendance.recentRecords?.length > 0 ? (
                        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                          {sections.attendance.recentRecords.map((rec, i) => (
                            <div key={`${rec.date}-${i}`} className="flex items-center justify-between px-3.5 py-2 text-xs bg-white">
                              <div>
                                <span className="font-mono font-semibold text-slate-800">{rec.date}</span>
                                <span className="ml-2 text-[11px] text-slate-400">({rec.source})</span>
                              </div>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                  rec.status.toLowerCase() === 'absent'
                                    ? 'bg-rose-50 text-rose-700'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {rec.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">No marked attendance logs yet.</p>
                      )}
                    </div>
                  )}

                  {sections.dailyActivities && (
                    <div>
                      <SectionHeading
                        icon={Activity}
                        title="Daily Activities"
                        badge={`${sections.dailyActivities.totalActivities} Recent`}
                      />
                      {sections.dailyActivities.recentActivities?.length > 0 ? (
                        <div className="space-y-2">
                          {sections.dailyActivities.recentActivities.map((act, idx) => (
                            <div key={act.id || idx} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex items-center justify-between gap-2 text-xs">
                              <div>
                                <p className="font-bold text-slate-900">{act.title}</p>
                                <p className="text-[11px] text-slate-500">{[act.category, act.date].filter(Boolean).join(' • ')}</p>
                              </div>
                              <span className="rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                                {act.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">No daily activities recorded yet.</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'learning' && (sections.homework || sections.exams) && (
                <div className="space-y-5">
                  {sections.homework && (
                    <div>
                      <SectionHeading
                        icon={BookOpen}
                        title="Homework Tracker"
                        badge={`${sections.homework.submittedCount}/${sections.homework.totalAssigned} Submitted`}
                      />
                      {sections.homework.recentItems?.length > 0 ? (
                        <div className="space-y-2">
                          {sections.homework.recentItems.map((hw) => (
                            <div key={hw.id} className="rounded-xl border border-slate-200 bg-white p-3 flex items-center justify-between gap-2 text-xs">
                              <div>
                                <p className="font-bold text-slate-900">{hw.title}</p>
                                <p className="text-[11px] text-slate-500">
                                  {hw.subject} {hw.dueDate ? `• Due ${hw.dueDate}` : ''}
                                </p>
                              </div>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                  hw.submissionStatus === 'Pending'
                                    ? 'bg-amber-50 text-amber-800'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {hw.submissionStatus}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">No homework assignments for this class.</p>
                      )}
                    </div>
                  )}

                  {sections.exams && (
                    <div>
                      <SectionHeading
                        icon={Award}
                        title="Examination Marks"
                        badge={sections.exams.reportCardPublished === false ? 'Unpublished' : `Avg ${sections.exams.averagePercentage}%`}
                      />
                      {sections.exams.reportCardPublished === false && (
                        <div className="mb-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                          {sections.exams.publishMessage || 'Report cards are currently hidden from parents & students until published by Admin.'}
                        </div>
                      )}
                      {sections.exams.latestExam && (
                        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                          <div>
                            <span className="font-semibold text-slate-500">Latest Exam: </span>
                            <span className="font-bold text-slate-900">
                              {sections.exams.latestExam.examName} ({sections.exams.latestExam.percentage}%)
                            </span>
                          </div>
                          {sections.exams.previousExam ? (
                            <div className="flex items-center gap-1.5">
                              <span className="text-slate-500">
                                Prev ({sections.exams.previousExam.examName}):{' '}
                                <strong className="text-slate-800">{sections.exams.previousExam.percentage}%</strong>
                              </span>
                              {(() => {
                                const d = Number((sections.exams.latestExam.percentage - sections.exams.previousExam.percentage).toFixed(1))
                                return (
                                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${d > 0 ? 'bg-emerald-100 text-emerald-800' : d < 0 ? 'bg-rose-100 text-rose-700' : 'bg-slate-200 text-slate-700'}`}>
                                    {d > 0 ? `+${d}%` : `${d}%`}
                                  </span>
                                )
                              })()}
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400">No previous exam for comparison</span>
                          )}
                        </div>
                      )}
                      {sections.exams.marks?.length > 0 ? (
                        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                          {sections.exams.marks.map((m) => {
                            const pct = m.percentage ?? (m.maxMarks > 0 ? Number(((m.obtainedMarks / m.maxMarks) * 100).toFixed(1)) : 0)
                            return (
                              <div key={m.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs bg-white">
                                <div>
                                  <p className="font-bold text-slate-900">{m.subjectName}</p>
                                  <p className="text-[11px] text-slate-500">
                                    {m.examName}{m.examDate ? ` • ${m.examDate}` : ''}
                                    {m.previousPercentage != null ? ` • Prev (${m.previousExamName}): ${m.previousPercentage}%` : ''}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  {m.percentageDelta != null && (
                                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${m.percentageDelta > 0 ? 'bg-emerald-50 text-emerald-700' : m.percentageDelta < 0 ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>
                                      {m.percentageDelta > 0 ? `+${m.percentageDelta}%` : `${m.percentageDelta}%`}
                                    </span>
                                  )}
                                  <span className="rounded bg-blue-50 px-2 py-0.5 font-mono font-bold text-blue-800">
                                    {pct}%
                                  </span>
                                  <span className="font-mono font-semibold text-slate-600">
                                    ({m.obtainedMarks}/{m.maxMarks})
                                  </span>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">No exam marks recorded yet.</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'transport' && sections.transport && (
                <div className="space-y-4">
                  <SectionHeading
                    icon={Bus}
                    title="Transport & Bus Pickup Control"
                    badge={sections.transport.canUseTransport ? 'Pickup Allowed' : 'Pickup Blocked'}
                  />
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <InfoTile
                      label="Transport Access"
                      value={sections.transport.accessStatus}
                      accent={sections.transport.canUseTransport ? 'text-emerald-700' : 'text-rose-700'}
                    />
                    <InfoTile label="Route" value={sections.transport.routeName || 'Not allocated'} />
                    <InfoTile label="Vehicle No" value={sections.transport.vehicleNumber || '—'} mono />
                    <InfoTile label="Stoppage" value={sections.transport.stoppageName || '—'} />
                    <InfoTile label="Driver" value={sections.transport.driverName || '—'} />
                    <InfoTile label="Trip Number" value={sections.transport.tripNumber ? `Trip ${sections.transport.tripNumber}` : '—'} />
                  </div>
                  {visibility.transportFinance && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <InfoTile label="Admin Override" value={sections.transport.manualOverride} />
                      <InfoTile label="Override Note" value={sections.transport.overrideReason || '—'} />
                      <InfoTile
                        label="Transport Pending Dues"
                        value={`₹${Number(sections.transport.transportPending || 0).toLocaleString('en-IN')}`}
                        mono
                      />
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'fees' && sections.fees && (
                <div className="space-y-4">
                  <SectionHeading icon={Wallet} title="Student Fee Ledger" badge={sections.fees.feeStatus} />
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <InfoTile label="Total Allocated" value={`₹${Number(sections.fees.totalFees || 0).toLocaleString('en-IN')}`} mono />
                    <InfoTile label="Discount" value={`₹${Number(sections.fees.totalDiscount || 0).toLocaleString('en-IN')}`} mono />
                    <InfoTile label="Paid" value={`₹${Number(sections.fees.paidAmount || 0).toLocaleString('en-IN')}`} mono accent="text-emerald-700" />
                    <InfoTile label="Pending Balance" value={`₹${Number(sections.fees.pendingAmount || 0).toLocaleString('en-IN')}`} mono accent="text-rose-700" />
                  </div>
                  {sections.fees.allocations?.length > 0 && (
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                      {sections.fees.allocations.map((al) => (
                        <div key={al.id} className="flex items-center justify-between px-3.5 py-2.5 text-xs bg-white">
                          <div>
                            <p className="font-bold text-slate-900">{al.feesGroupName}</p>
                            <p className="text-[11px] text-slate-500">Due: {al.dueDate || 'N/A'}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-mono font-bold text-slate-900">
                              ₹{Number(al.paidAmount || 0).toLocaleString('en-IN')} / ₹{Number(al.totalFees || 0).toLocaleString('en-IN')}
                            </p>
                            <span className="text-[10px] font-bold text-emerald-700">{al.status}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'documents' && sections.documents && (
                <div className="space-y-4">
                  <SectionHeading
                    icon={FileText}
                    title="Student Documents"
                    badge={`${sections.documents.totalDocuments} File(s)`}
                  />
                  {sections.documents.items?.length > 0 ? (
                    <div className="space-y-2.5">
                      {sections.documents.items.map((doc) => (
                        <div key={doc.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-xs">
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">{doc.title}</p>
                            <p className="text-[11px] text-slate-500">
                              {doc.docType}
                              {doc.documentNumber ? ` • #${doc.documentNumber}` : ''}
                              {doc.expiryDate ? ` • Exp: ${doc.expiryDate}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                              {doc.status}
                            </span>
                            {doc.hasFile && (
                              <a
                                href={`/api/documents/${encodeURIComponent(doc.id)}/download`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                              >
                                <Download className="h-3 w-3" /> Download
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">No student documents uploaded yet.</p>
                  )}
                </div>
              )}

              {activeTab === 'idcard' && visibility.idCard && (
                <div className="rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-emerald-200 pb-2">
                    <span className="text-[11px] font-bold text-emerald-800 uppercase">JH SCHOOL OFFICIAL ID CARD</span>
                    <span className="text-[11px] font-mono text-emerald-700">{student.academicYear || '2026–2027'}</span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      {student.studentPhoto ? (
                        <img src={student.studentPhoto} alt={student.name} className="h-18 w-18 rounded-xl object-cover border border-emerald-200 shadow-xs" />
                      ) : (
                        <div className="flex h-18 w-18 shrink-0 items-center justify-center rounded-xl bg-forest text-gold font-bold text-2xl shadow-xs">
                          {String(student.name || 'S').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="text-xs space-y-1">
                        <p className="text-sm font-bold text-slate-900">{student.name}</p>
                        <p className="text-slate-600">Class: {student.class} ({student.section}) • Roll: {student.rollNo || '—'}</p>
                        <p className="font-mono text-emerald-800 font-semibold">Admission ID: {student.admissionNo}</p>
                        {student.bloodGroup && <p className="text-rose-700 font-semibold">Blood Group: {student.bloodGroup}</p>}
                        {student.branchName && <p className="text-slate-500">Campus: {student.branchName}</p>}
                      </div>
                    </div>
                    <div className="flex flex-col items-center justify-center rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-center shadow-2xs">
                      <div className="grid grid-cols-5 gap-0.5 p-1 bg-white border border-slate-200 rounded">
                        {Array.from({ length: 25 }).map((_, idx) => {
                          const code = String(student.admissionNo || student.id || 'JH').charCodeAt(idx % Math.max(1, String(student.admissionNo || student.id || 'JH').length))
                          const filled = idx % 2 === 0 ? (code + idx) % 3 !== 0 : (code * (idx + 1)) % 2 === 0
                          return <span key={idx} className={`h-1.5 w-1.5 ${filled ? 'bg-slate-900' : 'bg-transparent'}`} />
                        })}
                      </div>
                      <span className="mt-1 font-mono text-[9.5px] font-bold text-slate-600">{student.admissionNo || student.id}</span>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
          <p className="text-[11px] text-slate-500">
            Showing {details?.visibleSections?.length || 0} section(s) authorized for your role.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {typeof renderFooterActions === 'function' ? renderFooterActions(details, student) : null}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-cream hover:bg-forest/90 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default StudentDetailsModal
