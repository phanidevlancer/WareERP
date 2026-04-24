'use client'
import { cn } from '@/lib/utils'

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  onValueChange?: (value: string) => void
}

export function Select({ children, onValueChange, onChange, ...props }: SelectProps) {
  return (
    <SelectRoot onValueChange={onValueChange} onChange={onChange} {...props}>
      {children}
    </SelectRoot>
  )
}

function SelectRoot({ children, onValueChange, onChange, className, ...props }: SelectProps) {
  return (
    <select
      className={cn(
        'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm',
        'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      onChange={(e) => {
        onChange?.(e)
        onValueChange?.(e.target.value)
      }}
      {...props}
    >
      {children}
    </select>
  )
}

// Compatibility shims — render as <option> wrappers
export function SelectTrigger({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <>{children}</>
}

export function SelectValue({ placeholder }: { placeholder?: string }) {
  return <option value="" disabled>{placeholder}</option>
}

export function SelectContent({ children }: { children?: React.ReactNode }) {
  return <>{children}</>
}

export function SelectItem({ value, children }: { value: string; children?: React.ReactNode }) {
  return <option value={value}>{children}</option>
}
