import { useMemo, useState } from 'react'
import { Ban, CheckCircle2, CreditCard, Search, Trash2 } from 'lucide-react'
import { formatCardDate, idCardBranches } from '../../data/idCardData'

const branchLabel = (id) =>
  idCardBranches.find((branch) => branch.id === String(id))?.shortName || `Branch ${id}`

/** Shared MySQL-backed issued ID cards log for Students and Employees. */
export function IssuedIdCardsTable({ cards, loading, userNoun, onToggleStatus, onDelete }) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return cards.filter((card) => {
      const matchesStatus = statusFilter === 'All' || card.status === statusFilter
      const matchesQuery =
        !q ||
        card.cardNo?.toLowerCase().includes(q) ||
        card.holderName?.toLowerCase().includes(q) ||
        card.holderCode?.toLowerCase().includes(q) ||
        card.templateName?.toLowerCase().includes(q)
      return matchesStatus && matchesQuery
    })
  }, [cards, query, statusFilter])

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            Issued {userNoun} ID Cards
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
              {filtered.length}
            </span>
          </h2>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Saved MySQL issue log with card numbers, expiry dates and active/revoked status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search card no, holder, ID..."
              className="rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-emerald-600 focus:bg-white focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Issued">Issued</option>
            <option value="Revoked">Revoked</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="py-3 pl-4 pr-3">Card No</th>
              <th className="py-3 px-3">{userNoun}</th>
              <th className="py-3 px-3">ID / Code</th>
              <th className="py-3 px-3">Template</th>
              <th className="py-3 px-3">Branch</th>
              <th className="py-3 px-3">Print / Expiry</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {loading ? (
              <tr>
                <td colSpan="8" className="py-12 text-center text-xs text-slate-400">
                  Loading issued card records from MySQL...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan="8" className="py-14 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-400">
                    <CreditCard className="h-6 w-6" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-700">
                    No issued {userNoun.toLowerCase()} cards yet
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Select {userNoun.toLowerCase()}s in the Generate tab to issue and log ID cards.
                  </p>
                </td>
              </tr>
            ) : (
              filtered.map((card) => {
                const isIssued = card.status === 'Issued'
                return (
                  <tr key={card.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pl-4 pr-3 font-mono text-[11px] font-bold text-emerald-800">
                      {card.cardNo}
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-semibold text-slate-900">{card.holderName}</p>
                      <p className="text-[10px] text-slate-400">{card.holderMeta || '—'}</p>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-700">
                      {card.holderCode || '—'}
                    </td>
                    <td className="py-3 px-3 text-[11px] font-medium text-slate-700">
                      {card.templateName || card.templateId}
                    </td>
                    <td className="py-3 px-3 text-[11px] font-semibold text-slate-600">
                      {branchLabel(card.branchId)}
                    </td>
                    <td className="py-3 px-3 text-[11px] text-slate-600">
                      <p>{formatCardDate(card.printDate) || '—'}</p>
                      <p className="text-[10px] text-slate-400">
                        Till {formatCardDate(card.expiryDate) || '—'}
                      </p>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                          isIssued
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-rose-200 bg-rose-50 text-rose-700'
                        }`}
                      >
                        {card.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onToggleStatus(card)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold transition-colors ${
                            isIssued
                              ? 'text-rose-600 hover:bg-rose-50'
                              : 'text-emerald-700 hover:bg-emerald-50'
                          }`}
                          title={isIssued ? 'Revoke Card' : 'Reissue Card'}
                        >
                          {isIssued ? (
                            <>
                              <Ban className="h-3.5 w-3.5" /> Revoke
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" /> Reissue
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(card)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete Log"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
