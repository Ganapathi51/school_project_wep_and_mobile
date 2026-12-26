import { useMemo } from 'react'

function hashString(text) {
  let hash = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function isFinderCell(r, c, size) {
  const inTopLeft = r < 7 && c < 7
  const inTopRight = r < 7 && c >= size - 7
  const inBottomLeft = r >= size - 7 && c < 7
  if (!inTopLeft && !inTopRight && !inBottomLeft) return null

  const lr = r >= size - 7 ? r - (size - 7) : r
  const lc = c >= size - 7 ? c - (size - 7) : c
  if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true
  if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true
  return false
}

export default function QrPassVisual({ code, size = 112 }) {
  const cells = useMemo(() => {
    const dim = 21
    const list = []
    const base = hashString(String(code || 'JH-QR'))
    for (let r = 0; r < dim; r += 1) {
      for (let c = 0; c < dim; c += 1) {
        const finder = isFinderCell(r, c, dim)
        let active = false
        if (finder !== null) {
          active = finder
        } else if (r === 6 || c === 6) {
          active = (r + c) % 2 === 0
        } else {
          const mixed = hashString(`${base}:${r}:${c}:${code}`)
          active = (mixed & 1) === 1
        }
        if (active) list.push({ r, c })
      }
    }
    return list
  }, [code])

  return (
    <div className="inline-flex flex-col items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <svg
        width={size}
        height={size}
        viewBox="0 0 21 21"
        role="img"
        aria-label={`QR code ${code}`}
        className="rounded-md bg-white"
      >
        <rect x="0" y="0" width="21" height="21" fill="#ffffff" />
        {cells.map((cell) => (
          <rect key={`${cell.r}-${cell.c}`} x={cell.c} y={cell.r} width="1" height="1" fill="#0f172a" />
        ))}
      </svg>
      <span className="font-mono text-[11px] font-semibold text-slate-600">{code}</span>
    </div>
  )
}

export function BarcodeVisual({ code, height = 54, width = 220 }) {
  const bars = useMemo(() => {
    const safe = String(code || 'VAN-0001')
    // Start guard: narrow-space-narrow-space-narrow-space
    const modules = [1, 0, 1, 1, 0, 1, 0]
    let checksum = 0
    for (let i = 0; i < safe.length; i++) {
      const ch = safe.charCodeAt(i)
      checksum = (checksum + (i + 1) * ch) % 103
      for (let b = 0; b < 7; b++) {
        const bit = ((ch >> (b % 6)) + i + b) & 1
        modules.push(bit === 1 ? 1 : 0)
        if (b % 3 === 1) modules.push(0)
      }
    }
    // Checksum + Stop guard
    for (let b = 0; b < 6; b++) {
      modules.push(((checksum >> b) & 1) ? 1 : 0)
    }
    modules.push(1, 1, 0, 1, 0, 1, 1)

    const rects = []
    let x = 2
    for (let idx = 0; idx < modules.length; idx++) {
      if (modules[idx] === 1) {
        rects.push({ x, w: 1 })
      }
      x += 1
    }
    return { rects, totalWidth: x + 2 }
  }, [code])

  return (
    <div className="inline-flex flex-col items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${bars.totalWidth} 32`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Van Barcode ${code}`}
        className="rounded bg-white"
      >
        <rect x="0" y="0" width={bars.totalWidth} height="32" fill="#ffffff" />
        {bars.rects.map((bar) => (
          <rect key={bar.x} x={bar.x} y="2" width={bar.w} height="28" fill="#0f172a" />
        ))}
      </svg>
      <span className="font-mono text-[11px] font-bold tracking-widest text-slate-700">{code}</span>
    </div>
  )
}
