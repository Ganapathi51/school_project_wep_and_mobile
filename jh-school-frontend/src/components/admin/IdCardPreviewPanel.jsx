import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Download,
  FileText,
  Loader2,
  Printer,
  X,
} from 'lucide-react'
import { chunkIdCardSheets, exportSheetsToPdf, getIdCardSheetLayout, printIdCards } from '../../lib/idCardPdf'
import { IdCardCanvas } from './IdCardCanvas'
import { IdCardSheet, buildSheetCards } from './IdCardSheet'

export function IdCardPreviewPanel({
  title,
  subtitle,
  template,
  records,
  onBack,
  backLabel = 'Back to Student List',
  recordNoun = 'Student',
  printDate,
  expiryDate,
}) {
  const [index, setIndex] = useState(0)
  const [showPdf, setShowPdf] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const sheetRefs = useRef([])

  useEffect(() => {
    document.body.classList.add('idc-print-active')
    return () => document.body.classList.remove('idc-print-active')
  }, [])

  const layout = useMemo(() => getIdCardSheetLayout(template || {}), [template])
  const sheetCards = useMemo(() => buildSheetCards(records), [records])
  const pages = useMemo(
    () => chunkIdCardSheets(sheetCards, layout.perPage),
    [sheetCards, layout.perPage],
  )

  if (!template || records.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
        <p className="text-sm font-semibold text-slate-700">Nothing to preview</p>
        <p className="mt-1 text-xs text-slate-500">
          Select a template and at least one {recordNoun.toLowerCase()} to continue.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-cream hover:bg-forest/90"
        >
          <ArrowLeft className="h-4 w-4" /> {backLabel}
        </button>
      </div>
    )
  }

  const safeIndex = Math.min(index, records.length - 1)
  const current = records[safeIndex]
  const widthMm = Number(template.widthMm) || 55
  const heightMm = Number(template.heightMm) || 88
  const previewScale = widthMm > heightMm ? 1.25 : 2
  const fileBase = `${template.name.replace(/[^\w-]+/g, '-').toLowerCase()}-${recordNoun.toLowerCase()}-id-cards`

  const handleDownload = async () => {
    setExporting(true)
    setFeedback(null)
    try {
      await new Promise((resolve) => setTimeout(resolve, 140))
      await exportSheetsToPdf(sheetRefs.current.slice(0, pages.length), `${fileBase}.pdf`)
      setFeedback({
        type: 'success',
        message: `PDF with ${records.length} ${recordNoun.toLowerCase()} card${records.length > 1 ? 's' : ''} downloaded successfully.`,
      })
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error?.message || 'Unable to generate the PDF right now.',
      })
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {backLabel}
          </button>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">{title}</h1>
          <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={() => setShowPdf(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
          >
            <FileText className="h-4 w-4 text-emerald-700" /> PDF Preview
          </button>
          <button
            type="button"
            onClick={printIdCards}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
          >
            <Printer className="h-4 w-4 text-emerald-700" /> Print
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-cream shadow-xs transition-colors hover:bg-forest/90 disabled:opacity-60"
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4 text-gold" />
            )}
            Download PDF
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <p className="flex-1 font-semibold">{feedback.message}</p>
          <button type="button" onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Meta strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Template</p>
          <p className="mt-1 truncate text-xs font-bold text-slate-900">{template.name}</p>
          <p className="text-[10px] font-medium text-emerald-700">{template.applicableUser} Template</p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {recordNoun}s Generated
          </p>
          <p className="mt-1 text-lg font-bold text-slate-900">{records.length}</p>
          <p className="text-[10px] font-medium text-slate-500">
            {pages.length} printable page{pages.length > 1 ? 's' : ''} · {layout.perPage} per page
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Card Size</p>
          <p className="mt-1 text-sm font-bold text-slate-900">
            {widthMm} × {heightMm} mm
          </p>
          <p className="text-[10px] font-medium text-slate-500">Front &amp; back included</p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Print / Expiry</p>
          <p className="mt-1 text-[11px] font-bold text-slate-900">{printDate || '—'}</p>
          <p className="text-[10px] font-medium text-slate-500">Valid till {expiryDate || '—'}</p>
        </div>
      </div>

      {/* Stage */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {recordNoun} {safeIndex + 1} of {records.length}
            </p>
            <h2 className="truncate text-sm font-bold text-slate-900">{current.name}</h2>
            <p className="truncate text-[11px] text-slate-500">{current.meta}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIndex((value) => Math.max(0, value - 1))}
              disabled={safeIndex === 0}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Previous {recordNoun}
            </button>
            <span className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600">
              {safeIndex + 1} / {records.length}
            </span>
            <button
              type="button"
              onClick={() => setIndex((value) => Math.min(records.length - 1, value + 1))}
              disabled={safeIndex === records.length - 1}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              Next {recordNoun} <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-8">
          {['front', 'back'].map((side) => (
            <div key={side} className="text-center">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                {side} side preview
              </p>
              <div className="inline-flex rounded-2xl border border-slate-200 bg-slate-100/80 p-3">
                <div className="overflow-hidden rounded-[2mm] shadow-lg">
                  <IdCardCanvas
                    template={template}
                    data={current.data}
                    side={side}
                    scale={previewScale}
                  />
                </div>
              </div>
              <p className="mt-2 text-[10px] font-medium text-slate-400">
                {widthMm} × {heightMm} mm
              </p>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
          >
            <CreditCard className="h-3.5 w-3.5" /> {backLabel}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-[11px] font-bold text-cream hover:bg-forest/90 disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5 text-gold" /> Download PDF
          </button>
          <button
            type="button"
            onClick={printIdCards}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
          >
            <Printer className="h-3.5 w-3.5" /> Print
          </button>
        </div>
      </div>

      {/* Offscreen printable sheets (also used for PDF capture) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div
            className={`idc-print-root${exporting ? ' idc-print-root--exporting' : ''}`}
            aria-hidden="true"
          >
            {pages.map((pageCards, pageIndex) => (
              <IdCardSheet
                key={pageIndex}
                template={template}
                cards={pageCards}
                pageIndex={pageIndex}
                totalPages={pages.length}
                sheetRef={(element) => {
                  sheetRefs.current[pageIndex] = element
                }}
              />
            ))}
          </div>,
          document.body,
        )}

      {exporting && (
        <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-3 bg-black/50 backdrop-blur-xs">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-xl">
            <Loader2 className="h-7 w-7 animate-spin text-emerald-700" />
          </div>
          <p className="rounded-xl bg-white/95 px-4 py-2 text-xs font-bold text-slate-800 shadow">
            Generating PDF · {pages.length} page{pages.length > 1 ? 's' : ''}
          </p>
        </div>
      )}

      {/* PDF preview modal */}
      {showPdf && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-fade-overlay">
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col rounded-3xl border border-slate-200 bg-white shadow-2xl animate-modal-pop">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-4">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <FileText className="h-4 w-4 text-emerald-700" /> PDF Preview
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  A4 sheets · {records.length} {recordNoun.toLowerCase()} card
                  {records.length > 1 ? 's' : ''} · front &amp; back ·{' '}
                  {widthMm} × {heightMm} mm · {pages.length} page{pages.length > 1 ? 's' : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPdf(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto bg-slate-100/70 p-4">
              <div className="flex flex-wrap justify-center gap-4">
                {pages.map((pageCards, pageIndex) => (
                  <div key={pageIndex} className="text-center">
                    <div
                      className="relative overflow-hidden border border-slate-300 bg-white shadow-md"
                      style={{ width: '79.5mm', height: '112.5mm' }}
                    >
                      <div style={{ transform: 'scale(0.378)', transformOrigin: 'top left' }}>
                        <IdCardSheet
                          template={template}
                          cards={pageCards}
                          pageIndex={pageIndex}
                          totalPages={pages.length}
                        />
                      </div>
                    </div>
                    <p className="mt-1 text-[10px] font-semibold text-slate-500">
                      Page {pageIndex + 1}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 p-4">
              <p className="text-[10px] font-medium text-slate-400">
                Print date {printDate || '—'} · Expiry {expiryDate || '—'}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPdf(false)}
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={exporting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-[11px] font-bold text-cream hover:bg-forest/90 disabled:opacity-60"
                >
                  {exporting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5 text-gold" />
                  )}
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={printIdCards}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  <Printer className="h-3.5 w-3.5" /> Print
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
