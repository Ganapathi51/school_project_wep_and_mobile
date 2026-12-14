import { cn } from '../../lib/utils'

export const inputClass =
  'h-11 w-full rounded-xl border border-forest/15 bg-white px-3.5 text-[13px] text-ink placeholder:text-muted/60 transition-colors focus:border-emerald focus:outline-none focus:ring-2 focus:ring-emerald/10'

export const textareaClass =
  'w-full rounded-xl border border-forest/15 bg-white px-3.5 py-3 text-[13px] leading-6 text-ink placeholder:text-muted/60 transition-colors focus:border-emerald focus:outline-none focus:ring-2 focus:ring-emerald/10'

export const selectClass =
  'h-11 w-full appearance-none rounded-xl border border-forest/15 bg-white px-3.5 pr-9 text-[13px] text-ink transition-colors focus:border-emerald focus:outline-none focus:ring-2 focus:ring-emerald/10'

export function Field({ label, htmlFor, required, children, className }) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label
        htmlFor={htmlFor}
        className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-forest/65"
      >
        {label}
        {required && (
          <span className="ml-0.5 text-gold-600" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
    </div>
  )
}
