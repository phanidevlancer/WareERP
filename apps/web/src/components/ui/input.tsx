import { cn } from '@/lib/utils'

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'flex h-9 w-full rounded-[6px] border border-black/10 bg-black/[0.02] px-3 py-1 text-sm shadow-[0_1px_2px_rgb(0,0,0,0.02)] transition-all duration-200',
        'placeholder:text-muted-foreground outline-none focus:bg-white focus:border-primary/40 focus:ring-2 focus:ring-primary/20 hover:border-primary/40 hover:bg-white',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
}
