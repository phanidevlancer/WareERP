'use client'
import { signOut, useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { LogOut } from 'lucide-react'

const roleColors: Record<string, string> = {
  ADMIN: 'bg-purple-100 text-purple-800',
  FINANCE: 'bg-blue-100 text-blue-800',
  WAREHOUSE_STAFF: 'bg-green-100 text-green-800',
  COMPLIANCE: 'bg-orange-100 text-orange-800',
  AUDITOR: 'bg-gray-100 text-gray-800',
}

export function Header() {
  const { data: session } = useSession()
  const user = session?.user as any
  const roleClass = roleColors[user?.role] || 'bg-gray-100 text-gray-800'

  return (
    <header className="border-b bg-background px-6 py-3 flex items-center justify-between h-14">
      <div />
      <div className="flex items-center gap-3">
        <span className={`text-xs font-medium px-2 py-1 rounded-full ${roleClass}`}>
          {user?.role}
        </span>
        <span className="text-sm text-muted-foreground">{user?.name || user?.email}</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="gap-1"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </div>
    </header>
  )
}
