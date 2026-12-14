import { demoCardData, resolveCardValue } from '../../data/idCardData'
import { images } from '../../data/school'
import { cn } from '../../lib/utils'

const PX_PER_MM = 96 / 25.4

const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'JH'

const pseudoQrCells = (seed = 'JH') => {
  let hash = 7
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 100000
  }
  return Array.from({ length: 49 }, (_, index) => (hash * (index + 3) + index * 17) % 7 < 3)
}

function TextBlock({ field, value, applicableUser }) {
  if (!value && field.hideIfEmpty !== false) return null

  return (
    <div
      className="h-full w-full overflow-hidden"
      style={{
        fontSize: `${field.fontSize || 2.6}mm`,
        color: field.color || '#0F3A78',
        fontWeight: field.bold ? 700 : 500,
        textAlign: field.align || 'left',
        lineHeight: 1.22,
        fontFamily: "'Poppins', system-ui, sans-serif",
        wordBreak: 'break-word',
      }}
    >
      {field.showLabel && field.key ? (
        <>
          <span style={{ opacity: 0.62, fontWeight: 500 }}>{field.label}: </span>
          <span>{value || '—'}</span>
        </>
      ) : (
        value
      )}
    </div>
  )
}

function PhotoBlock({ field, data }) {
  const name = data?.studentName || data?.employeeName || 'JH'
  if (data?.[field.key]) {
    return (
      <div className="h-full w-full overflow-hidden" style={{ borderRadius: '1.4mm' }}>
        <img
          src={data[field.key]}
          alt={name}
          className="h-full w-full object-cover"
          crossOrigin="anonymous"
        />
      </div>
    )
  }
  return (
    <div
      className="flex h-full w-full items-center justify-center"
      style={{
        borderRadius: '1.4mm',
        background: 'linear-gradient(145deg, #E3F2FD 0%, #DBEAFE 100%)',
        border: '0.5mm solid #C9A34A',
        color: '#1565C0',
        fontFamily: "'Poppins', system-ui, sans-serif",
        fontWeight: 700,
        fontSize: `${Math.max(4, Math.min(field.w, field.h) * 0.34)}mm`,
        letterSpacing: '0.4mm',
      }}
    >
      {getInitials(name)}
    </div>
  )
}

function QrBlock({ seed, color }) {
  const cells = pseudoQrCells(seed)
  return (
    <div
      className="h-full w-full"
      style={{ background: '#ffffff', borderRadius: '0.8mm', padding: '0.5mm' }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          width: '100%',
          height: '100%',
        }}
      >
        {cells.map((filled, index) => (
          <span key={index} style={{ background: filled ? color || '#0F3A78' : 'transparent' }} />
        ))}
      </div>
    </div>
  )
}

export function IdCardCanvas({
  template,
  data,
  side = 'front',
  scale = 1,
  interactive = false,
  selectedFieldId = null,
  onSelectField,
  onFieldUpdate,
  className = '',
}) {
  const fields = template?.[side] || []
  const widthMm = Number(template?.widthMm) || 55
  const heightMm = Number(template?.heightMm) || 88
  const applicableUser = template?.applicableUser || 'Student'
  const sample = data || demoCardData[applicableUser]
  const personName = sample?.studentName || sample?.employeeName || 'JH'

  const startPointer = (event, field, mode) => {
    if (!interactive) return
    event.preventDefault()
    event.stopPropagation()
    onSelectField?.(field.id)
    if (!onFieldUpdate) return

    const startX = event.clientX
    const startY = event.clientY
    const origin = { x: field.x, y: field.y, w: field.w, h: field.h }

    const handleMove = (moveEvent) => {
      const dx = (moveEvent.clientX - startX) / PX_PER_MM / scale
      const dy = (moveEvent.clientY - startY) / PX_PER_MM / scale
      if (mode === 'resize') {
        onFieldUpdate(field.id, {
          w: clamp(Number((origin.w + dx).toFixed(2)), 3, widthMm),
          h: clamp(Number((origin.h + dy).toFixed(2)), 2, heightMm),
        })
      } else {
        onFieldUpdate(field.id, {
          x: clamp(Number((origin.x + dx).toFixed(2)), 0, Math.max(0, widthMm - 1)),
          y: clamp(Number((origin.y + dy).toFixed(2)), 0, Math.max(0, heightMm - 1)),
        })
      }
    }

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
  }

  return (
    <div
      className={cn('relative shrink-0', className)}
      style={{ width: `${widthMm * scale}mm`, height: `${heightMm * scale}mm` }}
    >
      <div
        className="relative overflow-hidden bg-white"
        style={{
          width: `${widthMm}mm`,
          height: `${heightMm}mm`,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          boxShadow: interactive ? '0 12px 30px -18px rgba(15,58,120,0.5)' : undefined,
        }}
      >
        {template?.backgroundImage ? (
          <img
            src={template.backgroundImage}
            alt="Card background"
            className="absolute inset-0 h-full w-full object-cover"
            crossOrigin="anonymous"
          />
        ) : (
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(160deg, #ffffff 0%, #F8FAFC 55%, #E3F2FD 100%)',
            }}
          />
        )}

        {fields
          .filter((field) => field.visible !== false)
          .map((field) => {
            const isSelected = selectedFieldId === field.id
            const value =
              field.type === 'text' ? resolveCardValue(field, sample, applicableUser) : ''

            return (
              <div
                key={field.id}
                onPointerDown={(event) => startPointer(event, field, 'move')}
                className={cn(
                  'absolute',
                  interactive && 'cursor-move',
                  isSelected && 'z-20 outline outline-[0.4mm] outline-emerald-500',
                )}
                style={{
                  left: `${field.x}mm`,
                  top: `${field.y}mm`,
                  width: `${field.w}mm`,
                  height: `${field.h}mm`,
                }}
              >
                {field.type === 'text' && (
                  <TextBlock field={field} value={value} applicableUser={applicableUser} />
                )}
                {field.type === 'band' && (
                  <div
                    className="h-full w-full"
                    style={{ background: field.color || '#0F3A78' }}
                  />
                )}
                {field.type === 'line' && (
                  <div
                    className="h-full w-full"
                    style={{ background: field.color || '#C9A34A' }}
                  />
                )}
                {field.type === 'logo' && (
                  <img
                    src={template.logo || images.logo}
                    alt="School logo"
                    className="h-full w-full object-contain"
                    crossOrigin="anonymous"
                    onError={(event) => {
                      event.currentTarget.style.display = 'none'
                    }}
                  />
                )}
                {field.type === 'photo' && <PhotoBlock field={field} data={sample} />}
                {field.type === 'qr' && (
                  <QrBlock seed={personName} color={template?.applicableUser === 'Employee' ? '#1565C0' : '#0F3A78'} />
                )}

                {interactive && isSelected && (
                  <div
                    onPointerDown={(event) => startPointer(event, field, 'resize')}
                    className="absolute -bottom-1 -right-1 z-30 cursor-se-resize border border-white bg-emerald-600"
                    style={{ width: '2mm', height: '2mm' }}
                    title="Drag to resize"
                  />
                )}
              </div>
            )
          })}

        {interactive && (
          <div className="pointer-events-none absolute inset-0 border border-dashed border-emerald-500/40" />
        )}
      </div>
    </div>
  )
}
