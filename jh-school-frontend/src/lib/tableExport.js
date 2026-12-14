const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

export function copyTableRows(rows) {
  const text = rows.map((row) => row.map((cell) => String(cell ?? '')).join('\t')).join('\n')
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text)
  }
  return Promise.reject(new Error('Clipboard is not available in this browser.'))
}

const downloadBlob = (filename, blob) => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

const toCsv = (rows) =>
  rows
    .map((row) =>
      row
        .map((cell) => {
          const value = String(cell ?? '')
          return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
        })
        .join(','),
    )
    .join('\r\n')

export function downloadTableCsv(filename, rows) {
  downloadBlob(filename, new Blob(['\ufeff', toCsv(rows)], { type: 'text/csv;charset=utf-8;' }))
}

export function downloadTableExcel(filename, title, rows) {
  const [head, ...body] = rows
  const table = `
    <table border="1">
      <thead>
        <tr>${head.map((cell) => `<th style="background:#1765B5;color:#fff;padding:6px">${escapeHtml(cell)}</th>`).join('')}</tr>
      </thead>
      <tbody>
        ${body
          .map(
            (row) =>
              `<tr>${row
                .map((cell) => `<td style="padding:5px">${escapeHtml(cell)}</td>`)
                .join('')}</tr>`,
          )
          .join('')}
      </tbody>
    </table>`
  const html = `<html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head><body><h3>${escapeHtml(title)}</h3>${table}</body></html>`
  downloadBlob(filename, new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' }))
}

export function openTablePrint(title, rows) {
  const [head, ...body] = rows
  const win = window.open('', '_blank', 'width=1024,height=768')
  if (!win) {
    throw new Error('Please allow pop-ups to print or export this table as PDF.')
  }
  win.document.write(`<html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
    <style>
      body { font-family: Poppins, Arial, sans-serif; padding: 24px; color: #1e293b; }
      h2 { margin: 0 0 4px; font-size: 18px; color: #1765B5; }
      p { margin: 0 0 16px; font-size: 11px; color: #64748b; }
      table { width: 100%; border-collapse: collapse; font-size: 11px; }
      th { background: #1765B5; color: #fff; text-align: left; padding: 7px 8px; }
      td { border-bottom: 1px solid #e2e8f0; padding: 6px 8px; }
      tr:nth-child(even) td { background: #f8fafc; }
    </style></head><body>
    <h2>${escapeHtml(title)}</h2>
    <p>Generated on ${new Date().toLocaleString()} — JH School Admin Panel</p>
    <table>
      <thead><tr>${head.map((cell) => `<th>${escapeHtml(cell)}</th>`).join('')}</tr></thead>
      <tbody>${body
        .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`)
        .join('')}</tbody>
    </table>
    <script>window.onload = () => window.print()</script>
    </body></html>`)
  win.document.close()
  win.focus()
}
