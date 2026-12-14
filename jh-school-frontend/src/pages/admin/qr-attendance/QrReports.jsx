import { Link } from 'react-router-dom'
import { BarChart3, Bus, FileText, Users } from 'lucide-react'
import { PageHeader, Panel } from '../academic/AcademicUI'

const reports = [
  { title: 'Student Reports By Date', desc: 'Date-range student QR attendance report with class/section filters, summary and export.', to: '/admin/qr-attendance/reports/student', icon: Users },
  { title: 'Employee Reports By Date', desc: 'Employee QR attendance by department, designation and role over a date range.', to: '/admin/qr-attendance/reports/employee', icon: FileText },
  { title: 'Van Student Reports By Date', desc: 'Transport pickup/drop QR attendance report by route, vehicle and stoppage.', to: '/admin/qr-attendance/reports/van-student', icon: Bus },
]

export function QrReports() {
  return (
    <div className="space-y-5">
      <PageHeader icon={BarChart3} title="Reports" subtitle="QR Code Attendance date-based reports for students, employees and transport." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {reports.map((r) => {
          const Icon = r.icon
          return (
            <Panel key={r.to} className="p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800"><Icon className="h-5 w-5" /></span>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-bold text-slate-900">{r.title}</h3>
                  <p className="mt-1 text-xs text-slate-500 leading-relaxed">{r.desc}</p>
                  <Link to={r.to} className="mt-3 inline-flex items-center rounded-lg bg-emerald-800 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-900">Open Report</Link>
                </div>
              </div>
            </Panel>
          )
        })}
      </div>
    </div>
  )
}
