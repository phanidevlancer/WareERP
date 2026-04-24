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
            'w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg hover:bg-white/10 transition-colors duration-200 text-indigo-100 hover:text-white group',
            isGroupActive && 'bg-white/10 text-white backdrop-blur-sm border-l-4 border-white opacity-90',
            depth > 0 && 'pl-8'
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
        'flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg hover:bg-white/10 transition-colors duration-200 text-indigo-100 hover:text-white group',
        isActive && 'bg-white/10 text-white backdrop-blur-sm border-l-4 border-white opacity-90',
        depth > 0 && 'pl-10'
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {item.label}
    </Link>
  )
}

export function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 h-screen w-64 border-r border-indigo-500/20 bg-[#3046D3] dark:bg-slate-900 shadow-2xl z-50">
      <div className="flex flex-col h-full p-4 space-y-2">
        <div className="px-4 py-6 mb-4 flex items-center space-x-3">
          <div className="w-8 h-8 rounded bg-white flex items-center justify-center shrink-0">
            <Warehouse className="h-5 w-5 text-[#3046D3]" strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-white">WareSmart</h1>
            <p className="text-[10px] text-indigo-200 font-medium tracking-wide uppercase mt-0.5">Enterprise Resource Planning</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 font-sans antialiased text-sm font-medium overflow-y-auto">
          {navItems.map(item => (
            <NavItemComponent key={item.href} item={item} />
          ))}
        </nav>
        <div className="pt-4 border-t border-white/10 text-xs text-indigo-200/60 px-4 pb-2">
          ERP v2.0 — Demo
        </div>
      </div>
    </aside>
  )
}
