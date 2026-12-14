import { cva } from 'class-variance-authority'
import { cn } from '../../lib/utils'

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-wide transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60',
  {
    variants: {
      variant: {
        primary:
          'bg-emerald text-cream shadow-soft hover:-translate-y-0.5 hover:bg-emerald-700 hover:shadow-lift',
        gold: 'bg-gold text-forest shadow-soft hover:-translate-y-0.5 hover:bg-gold-400 hover:shadow-lift',
        outline:
          'border border-forest/20 bg-transparent text-forest hover:border-emerald hover:text-emerald',
        outlineLight:
          'border border-white/40 bg-white/5 text-cream backdrop-blur-sm hover:border-white/70 hover:bg-white/10',
        light: 'bg-cream text-forest shadow-soft hover:-translate-y-0.5 hover:bg-white hover:shadow-lift',
        ghost: 'text-emerald hover:bg-emerald/5',
      },
      size: {
        sm: 'h-10 px-5 text-[13px]',
        default: 'h-12 px-7 text-sm',
        lg: 'h-14 px-8 text-[15px]',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'default',
    },
  },
)

export function Button({ className, variant, size, ...props }) {
  return (
    <button
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}
