const PAGE = { widthMm: 210, heightMm: 297, marginMm: 8, gapMm: 4 }

export const getIdCardSheetLayout = (template) => {
  const width = Number(template.widthMm) || 55
  const height = Number(template.heightMm) || 88
  const usableWidth = PAGE.widthMm - PAGE.marginMm * 2
  const usableHeight = PAGE.heightMm - PAGE.marginMm * 2
  const columns = Math.max(1, Math.floor((usableWidth + PAGE.gapMm) / (width + PAGE.gapMm)))
  const rows = Math.max(1, Math.floor((usableHeight + PAGE.gapMm) / (height + PAGE.gapMm)))
  return { columns, rows, perPage: columns * rows, page: PAGE }
}

export const chunkIdCardSheets = (cards, perPage) => {
  if (cards.length === 0) return []
  const chunks = []
  for (let index = 0; index < cards.length; index += perPage) {
    chunks.push(cards.slice(index, index + perPage))
  }
  return chunks
}

const waitForAssets = async (element) => {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready
    } catch {
      /* noop */
    }
  }
  const images = Array.from(element?.querySelectorAll?.('img') || [])
  await Promise.all(
    images.map(
      (image) =>
        new Promise((resolve) => {
          if (image.complete) {
            resolve()
            return
          }
          image.addEventListener('load', resolve, { once: true })
          image.addEventListener('error', resolve, { once: true })
        }),
    ),
  )
}

export async function exportSheetsToPdf(elements, filename = 'id-cards.pdf') {
  const sheets = (elements || []).filter(Boolean)
  if (sheets.length === 0) {
    throw new Error('Nothing to export. Generate ID cards first.')
  }

  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ])

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true })

  for (let index = 0; index < sheets.length; index += 1) {
    // eslint-disable-next-line no-await-in-loop
    await waitForAssets(sheets[index])
    // eslint-disable-next-line no-await-in-loop
    const canvas = await html2canvas(sheets[index], {
      scale: 2.4,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
      windowWidth: Math.round(210 * 3.7795),
      windowHeight: Math.round(297 * 3.7795),
    })
    const image = canvas.toDataURL('image/jpeg', 0.94)
    if (index > 0) pdf.addPage()
    pdf.addImage(image, 'JPEG', 0, 0, 210, 297, undefined, 'FAST')
  }

  pdf.save(filename)
}

export function printIdCards() {
  window.print()
}
