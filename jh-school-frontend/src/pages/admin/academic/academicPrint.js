export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

export function printAcademicDocument({ title, subtitle, meta = [], bodyHtml }) {
  const printWindow = window.open('', '_blank', 'width=1100,height=800')
  if (!printWindow) return false

  const metaHtml = meta
    .map(
      ([label, value]) =>
        `<div class="meta-item"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`,
    )
    .join('')

  printWindow.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 28px; font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; background: #fff; }
    .brand { display: flex; align-items: center; justify-content: space-between; gap: 20px; border-bottom: 3px solid #1765B5; padding-bottom: 14px; }
    .brand h1 { margin: 0; font-size: 20px; color: #1765B5; letter-spacing: -0.02em; }
    .brand p { margin: 3px 0 0; font-size: 11px; color: #64748b; }
    .brand .tag { border: 1px solid #F59E0B; background: #FFFBEB; color: #92400E; font-size: 10px; font-weight: 700; padding: 4px 9px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.08em; }
    .meta { display: flex; flex-wrap: wrap; gap: 8px 26px; margin: 16px 0 20px; padding: 12px 14px; border: 1px solid #e2e8f0; border-radius: 10px; background: #f8fafc; }
    .meta-item { font-size: 11px; color: #64748b; }
    .meta-item strong { display: block; margin-top: 2px; font-size: 12px; color: #0f172a; }
    h2.section { margin: 20px 0 8px; font-size: 13px; color: #1765B5; text-transform: uppercase; letter-spacing: 0.08em; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th { background: #1765B5; color: #fff; text-align: left; padding: 8px 9px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; }
    td { border: 1px solid #e2e8f0; padding: 7px 9px; vertical-align: top; }
    tr:nth-child(even) td { background: #f8fafc; }
    .center { text-align: center; }
    .subject { font-weight: 700; color: #0f172a; }
    .teacher { font-size: 10px; color: #64748b; margin-top: 2px; }
    .muted { color: #94a3b8; font-size: 10px; }
    .break { background: #f1f5f9 !important; color: #64748b; font-weight: 700; text-align: center; font-size: 10px; text-transform: uppercase; letter-spacing: 0.12em; }
    .free { color: #94A3B8; font-style: italic; }
    .foot { display: flex; justify-content: space-between; margin-top: 30px; padding-top: 10px; border-top: 1px solid #e2e8f0; font-size: 10px; color: #94a3b8; }
    .sign { margin-top: 46px; display: flex; justify-content: space-between; font-size: 11px; color: #475569; }
    .sign div { width: 180px; border-top: 1px solid #94a3b8; padding-top: 6px; text-align: center; }
    @page { size: A4 landscape; margin: 10mm; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="brand">
    <div>
      <h1>JH School &amp; IH Madarasa</h1>
      <p>${escapeHtml(title)}${subtitle ? ` · ${escapeHtml(subtitle)}` : ''}</p>
    </div>
    <span class="tag">Academic Module</span>
  </div>
  ${metaHtml ? `<div class="meta">${metaHtml}</div>` : ''}
  ${bodyHtml}
  <div class="sign"><div>Class Teacher</div><div>Principal / Correspondent</div></div>
  <div class="foot"><span>Generated from JH School Admin Panel</span><span>${escapeHtml(new Date().toLocaleString())}</span></div>
</body>
</html>`)

  printWindow.document.close()
  printWindow.focus()
  setTimeout(() => {
    printWindow.print()
  }, 350)
  return true
}

export function printTable(headers, rows, options = {}) {
  const headerHtml = headers.map((header) => `<th>${escapeHtml(header)}</th>`).join('')
  const rowsHtml = rows
    .map(
      (row) =>
        `<tr>${row
          .map((cell) => `<td>${cell?.html ? cell.html : escapeHtml(cell)}</td>`)
          .join('')}</tr>`,
    )
    .join('')

  return `<table><thead><tr>${headerHtml}</tr></thead><tbody>${rowsHtml}</tbody></table>`
}
