import { cn } from '@/lib/utils'

/** @param {{ children: import('react').ReactNode, className?: string }} props */
export function ProductGrid({ children, className }) {
  return (
    <div
      className={cn(
        'grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5',
        className,
      )}
    >
      {children}
    </div>
  )
}
