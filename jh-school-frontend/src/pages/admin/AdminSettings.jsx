import { useState } from 'react'
import { Check, Globe, Lock, Save, School, ShieldCheck } from 'lucide-react'
import { school } from '../../data/school'

export function AdminSettings() {
  const [schoolName, setSchoolName] = useState(school.fullName)
  const [phone, setPhone] = useState(school.phoneDisplay)
  const [email, setEmail] = useState(school.contactEmail)
  const [saved, setSaved] = useState(false)

  const handleSave = (e) => {
    e.preventDefault()
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
          School &amp; Branch Settings
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Configure universal school credentials, branch details, and administrative access
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs space-y-6"
      >
        <div className="border-b border-slate-100 pb-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Universal School Identity
          </h2>
          <p className="text-xs text-slate-500">Primary institution profile and contact details</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 text-xs">
          <div>
            <label className="block text-slate-700 font-semibold mb-1.5">School Name:</label>
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1.5">Government Reg No:</label>
            <input
              type="text"
              value="Reg. 15/2005 (Govt. of Tamil Nadu)"
              disabled
              className="w-full rounded-xl border border-slate-200 bg-slate-100/70 p-2.5 text-xs text-slate-400 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1.5">Official Phone:</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1.5">Official Email:</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5 flex items-center justify-between">
          {saved ? (
            <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
              <Check className="h-4 w-4 text-emerald-600" /> Settings updated successfully!
            </span>
          ) : (
            <span className="text-[11px] text-slate-400">Last synchronized with live server: Today</span>
          )}

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-2.5 text-xs font-bold text-cream shadow-xs hover:bg-forest/90 transition-colors"
          >
            <Save className="h-4 w-4 text-gold" />
            <span>Save Settings</span>
          </button>
        </div>
      </form>
    </div>
  )
}
