'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { ChevronDown, ChevronRight, Warehouse } from 'lucide-react'
import { navItems, type NavItem } from './nav-items'
import { cn } from '@/lib/utils'
import { useSession } from 'next-auth/react'

function NavItemComponent({ item, depth = 0 }: { item: NavItem; depth?: number }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(() => pathname.startsWith(item.href) && item.href !== '/dashboard')
  const { data: session } = useSession()
  const role = (session?.user as any)?.role as string | undefined

  if (item.roles && role && !item.roles.includes(role)) return null

  const isActive = pathname === item.href
  const isGroupActive = pathname.startsWith(item.href + '/') || pathname === item.href
  const Icon = item.icon

  if (item.children) {
    return (
      <div>
        <button
          onClick={() => setOpen(!open)}
          className={cn(
            'w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md hover:bg-accent transition-colors text-foreground/80',
            isGroupActive && 'bg-accent font-medium text-foreground',
            depth > 0 && 'pl-6'
          )}
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span className="flex-1 text-left">{item.label}</span>
          {open ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
        </button>
        {open && (
          <div className="mt-0.5">
            {item.children.map(child => (
              <NavItemComponent key={child.href} item={child} depth={depth + 1} />
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <Link
      href={item.href}
      className={cn(
        'flex items-center gap-2 px-3 py-2 text-sm rounded-md hover:bg-accent transition-colors text-foreground/80',
        isActive && 'bg-accent font-medium text-foreground border-l-2 border-primary',
        depth > 0 && 'pl-8'
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {item.label}
    </Link>
  )
}

export function Sidebar() {
  return (
    <aside className="w-60 border-r bg-background flex flex-col h-screen fixed left-0 top-0 z-30">
      <div className="p-4 border-b flex items-center gap-2">
        <Warehouse className="h-6 w-6 text-primary" />
        <span className="font-bold text-lg">WareSmart</span>
      </div>
      <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {navItems.map(item => (
          <NavItemComponent key={item.href} item={item} />
        ))}
      </nav>
      <div className="p-3 border-t text-xs text-muted-foreground">
        ERP v2.0 — Demo
      </div>
    </aside>
  )
}
