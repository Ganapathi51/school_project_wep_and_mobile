import { useMemo } from 'react'
import { Award } from 'lucide-react'

export function interpolateCertificateBody(templateText, recipient = {}) {
  return String(templateText || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_m, key) => {
    const val = recipient[key]
    return val !== undefined && val !== null && String(val).trim() !== '' ? String(val) : `[${key}]`
  })
}

function MiniCertQrSvg({ code = 'CERT:JH-CERT-1001', size = 56 }) {
  const cells = useMemo(() => {
    const grid = 21
    const str = String(code || 'CERT:1001')
    let hash = 0
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 31 + str.charCodeAt(i)) >>> 0
    }
    if (hash === 0) hash = 0x5a3c19
    const isFinder = (r, c) =>
      (r < 7 && c < 7) || (r < 7 && c >= grid - 7) || (r >= grid - 7 && c < 7)
    const rects = []
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        let active = false
        if (isFinder(r, c)) {
          const lr = r >= grid - 7 ? r - (grid - 7) : r
          const lc = c >= grid - 7 ? c - (grid - 7) : c
          active = lr === 0 || lr === 6 || lc === 0 || lc === 6 || (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4)
        } else if (r !== 7 && c !== 7) {
          const mixed = (hash ^ (r * 73856093) ^ (c * 19349663) ^ ((r + 1) * (c + 3) * 83492791)) >>> 0
          active = (mixed & 1) === 1
        }
        if (active) rects.push({ r, c })
      }
    }
    return rects
  }, [code])

  return (
    <svg width={size} height={size} viewBox="0 0 21 21" className="rounded bg-white border border-slate-200 p-0.5">
      <rect x="0" y="0" width="21" height="21" fill="#ffffff" />
      {cells.map((cell) => (
        <rect key={`${cell.r}-${cell.c}`} x={cell.c} y={cell.r} width="1" height="1" fill="#0f172a" />
      ))}
    </svg>
  )
}

export function CertificateCanvas({ template, recipient = {}, compact = false }) {
  if (!template) return null
  const primary = template.primaryColor || '#0F3A78'
  const accent = template.accentColor || '#B45309'
  const isLandscape = template.orientation === 'Landscape'

  const sampleRecipient = {
    name: recipient.name || 'Ayaan Ahmed',
    admissionNo: recipient.admissionNo || 'JH-2026-001',
    class: recipient.class || 'Standard III',
    section: recipient.section || 'A',
    parentName: recipient.parentName || 'Mohammed Ali',
    dob: recipient.dob || '2017-05-14',
    academicYear: recipient.academicYear || '2026-2027',
    branchName: recipient.branchName || template.headerTitle || 'JH School Main Campus',
    date: recipient.date || new Date().toISOString().slice(0, 10),
    certificateNo: recipient.certificateNo || 'JH-CERT-1001',
    remarks: recipient.remarks || 'Good & Exemplary Conduct',
  }

  const bodyText = recipient.renderedBody || interpolateCertificateBody(template.bodyTemplate, sampleRecipient)
  const footerText = recipient.renderedFooter || interpolateCertificateBody(template.footerNote, sampleRecipient)

  return (
    <div
      className={`relative mx-auto overflow-hidden bg-white shadow-md ${compact ? 'p-4' : 'p-6 sm:p-8'}`}
      style={{
        maxWidth: isLandscape ? 720 : 540,
        minHeight: compact ? (isLandscape ? 320 : 400) : (isLandscape ? 430 : 580),
        border: template.showBorder !== false ? `6px double ${accent}` : '1px solid #e2e8f0',
        borderRadius: 12,
      }}
    >
      {template.backgroundImage && (
        <img
          src={template.backgroundImage}
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-15"
        />
      )}

      {/* Inner Ornamental Frame */}
      <div
        className="relative flex h-full flex-col justify-between gap-4 rounded-lg p-4 sm:p-6"
        style={{
          border: template.showBorder !== false ? `1.5px solid ${primary}44` : 'none',
          minHeight: compact ? (isLandscape ? 280 : 360) : (isLandscape ? 370 : 520),
        }}
      >
        {/* Top Row: Ref No & Header */}
        <div className="space-y-3 text-center">
          <div className="flex items-center justify-between text-[10px] font-mono font-semibold text-slate-500">
            <span>Cert No: {sampleRecipient.certificateNo}</span>
            <span>Date: {sampleRecipient.date}</span>
          </div>

          <div className="flex flex-col items-center gap-1.5">
            {template.logo ? (
              <img src={template.logo} alt="School Crest" className="h-14 w-14 rounded-full object-contain border border-slate-200 p-0.5 bg-white" />
            ) : (
              <div
                className="flex h-12 w-12 items-center justify-center rounded-full"
                style={{ backgroundColor: `${primary}14`, color: primary }}
              >
                <Award className="h-6 w-6" />
              </div>
            )}
            <h2
              className="text-lg sm:text-xl font-black tracking-wide uppercase"
              style={{ color: primary }}
            >
              {template.headerTitle || 'JH SCHOOL'}
            </h2>
            {template.headerSubtitle && (
              <p className="text-[10px] font-semibold tracking-widest uppercase text-slate-500">
                {template.headerSubtitle}
              </p>
            )}
          </div>

          <div className="pt-1">
            <span
              className="inline-block rounded-full px-4 py-1 text-xs sm:text-sm font-black tracking-widest uppercase text-white shadow-xs"
              style={{ backgroundColor: accent }}
            >
              {template.certificateHeading || template.certificateType || 'CERTIFICATE'}
            </span>
          </div>
        </div>

        {/* Certificate Main Body */}
        <div className="my-auto py-3 text-center space-y-3">
          <p className="text-xs sm:text-sm leading-relaxed text-slate-800 font-serif">
            {bodyText}
          </p>
          {footerText && (
            <p className="text-[11px] italic text-slate-500">{footerText}</p>
          )}
        </div>

        {/* Bottom Signatory, Seal & QR Row */}
        <div className="grid grid-cols-3 items-end gap-3 pt-4 border-t border-slate-100">
          <div className="text-center">
            {template.authorizedSignature ? (
              <img src={template.authorizedSignature} alt="Authorized Signature" className="mx-auto mb-1 h-9 object-contain" />
            ) : (
              <div className="h-8" />
            )}
            <div className="mx-auto w-28 border-t border-slate-400 pt-1 text-[10px] font-bold text-slate-700">
              {template.leftSignLabel || 'Class Teacher'}
            </div>
          </div>

          <div className="flex flex-col items-center justify-center gap-1">
            {template.showSchoolSeal && (
              template.sealImage ? (
                <img src={template.sealImage} alt="School Seal" className="h-14 w-14 rounded-full object-contain opacity-85" />
              ) : (
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-dashed text-[8px] font-black uppercase tracking-tighter text-center leading-tight"
                  style={{ borderColor: accent, color: accent }}
                >
                  OFFICIAL<br />SEAL
                </div>
              )
            )}
            {template.showQrVerification && (
              <MiniCertQrSvg code={`CERT:${sampleRecipient.certificateNo}`} size={compact ? 40 : 48} />
            )}
          </div>

          <div className="text-center">
            {template.principalSignature ? (
              <img src={template.principalSignature} alt="Principal Signature" className="mx-auto mb-1 h-9 object-contain" />
            ) : (
              <div className="h-8" />
            )}
            <div className="mx-auto w-28 border-t border-slate-400 pt-1 text-[10px] font-bold text-slate-700">
              {template.rightSignLabel || 'Principal'}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function printIssuedCertificates(certificates = [], templatesById = new Map()) {
  if (!certificates.length) return
  const pages = certificates
    .map((cert) => {
      const tpl = templatesById.get(cert.templateId) || {}
      const primary = cert.primaryColor || tpl.primaryColor || '#0F3A78'
      const accent = cert.accentColor || tpl.accentColor || '#B45309'
      const isLandscape = (cert.orientation || tpl.orientation) === 'Landscape'
      return `
        <div class="cert-page ${isLandscape ? 'landscape' : 'portrait'}" style="border:6px double ${accent}; padding:24px; margin:0 auto 24px; box-sizing:border-box; font-family:Georgia, serif;">
          <div style="border:1.5px solid ${primary}55; padding:24px; min-height:540px; display:flex; flex-direction:column; justify-content:space-between;">
            <div style="display:flex; justify-content:space-between; font-family:monospace; font-size:11px; color:#64748b;">
              <span>Cert No: ${cert.certificateNo || ''}</span>
              <span>Date: ${cert.issueDate || ''}</span>
            </div>
            <div style="text-align:center;">
              <h1 style="margin:8px 0 4px; color:${primary}; font-size:24px; letter-spacing:1px;">${tpl.headerTitle || 'JH SCHOOL'}</h1>
              <div style="font-size:11px; color:#64748b; text-transform:uppercase; letter-spacing:2px;">${tpl.headerSubtitle || ''}</div>
              <div style="display:inline-block; margin-top:14px; background:${accent}; color:#fff; padding:6px 20px; border-radius:999px; font-weight:bold; font-size:14px; letter-spacing:1.5px;">${cert.certificateHeading || cert.certificateType || 'CERTIFICATE'}</div>
            </div>
            <div style="text-align:center; font-size:15px; line-height:1.8; color:#1e293b; margin:28px 16px;">
              ${cert.renderedBody || ''}
              ${cert.renderedFooter ? `<p style="font-size:12px; color:#64748b; font-style:italic; margin-top:14px;">${cert.renderedFooter}</p>` : ''}
            </div>
            <div style="display:flex; justify-content:space-between; align-items:flex-end; padding-top:24px; border-top:1px solid #e2e8f0; font-size:12px;">
              <div style="width:160px; text-align:center; border-top:1px solid #64748b; padding-top:6px;">${tpl.leftSignLabel || 'Class Teacher'}</div>
              <div style="font-family:monospace; font-size:10px; color:#475569;">Ref: ${cert.qrValue || cert.certificateNo}</div>
              <div style="width:160px; text-align:center; border-top:1px solid #64748b; padding-top:6px;">${tpl.rightSignLabel || 'Principal'}</div>
            </div>
          </div>
        </div>
      `
    })
    .join('<div style="page-break-after: always;"></div>')

  const win = window.open('', '_blank', 'width=960,height=720')
  if (!win) return
  win.document.write(`<!doctype html><html><head><title>Certificates Print</title></head><body>${pages}<script>window.onload=function(){window.print();}</script></body></html>`)
  win.document.close()
}
