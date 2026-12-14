import { cn } from '../../lib/utils'

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  light = false,
  className,
}) {
  return (
    <div
      className={cn(
        'max-w-2xl',
        align === 'center' && 'mx-auto text-center',
        className,
      )}
    >
      {eyebrow && (
        <p className={cn('eyebrow', light && 'eyebrow-light')}>
          <span className="h-px w-7 bg-gold" aria-hidden="true" />
          {eyebrow}
        </p>
      )}
      <h2
        className={cn(
          'mt-4 font-display text-[2.1rem] font-semibold leading-[1.08] tracking-[-0.01em] sm:text-[2.6rem] lg:text-[3.1rem]',
          light ? 'text-cream' : 'text-forest',
        )}
      >
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            'mt-5 text-[15px] leading-7 sm:text-base',
            light ? 'text-cream/70' : 'text-muted',
          )}
        >
          {description}
        </p>
      )}
    </div>
  )
}
