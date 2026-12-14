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
