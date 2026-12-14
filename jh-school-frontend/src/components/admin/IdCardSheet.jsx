import { getIdCardSheetLayout } from '../../lib/idCardPdf'
import { IdCardCanvas } from './IdCardCanvas'

export function IdCardSheet({ template, cards, sheetRef, pageIndex = 0, totalPages = 1 }) {
  const { page } = getIdCardSheetLayout(template)
  const widthMm = Number(template.widthMm) || 55
  const heightMm = Number(template.heightMm) || 88

  return (
    <div
      ref={sheetRef}
      className="idc-print-sheet relative bg-white"
      style={{
        width: `${page.widthMm}mm`,
        height: `${page.heightMm}mm`,
        padding: `${page.marginMm}mm`,
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: `${page.gapMm}mm`,
          alignContent: 'flex-start',
        }}
      >
        {cards.map((card) => (
          <div
            key={card.key}
            style={{
              width: `${widthMm}mm`,
              height: `${heightMm}mm`,
              border: '0.25mm dashed #cbd5e1',
              overflow: 'hidden',
            }}
          >
            <IdCardCanvas template={template} data={card.data} side={card.side} scale={1} />
          </div>
        ))}
      </div>

      <div
        style={{
          position: 'absolute',
          right: `${page.marginMm}mm`,
          bottom: '2mm',
          fontSize: '2.4mm',
          color: '#94a3b8',
          fontFamily: "'Poppins', system-ui, sans-serif",
        }}
      >
        {template.name} · {widthMm} × {heightMm} mm · Page {pageIndex + 1} / {totalPages}
      </div>
    </div>
  )
}

export const buildSheetCards = (records) =>
  records.flatMap((record) => [
    { key: `${record.id}-front`, data: record.data, side: 'front' },
    { key: `${record.id}-back`, data: record.data, side: 'back' },
  ])
