'use client'
import { signOut, useSession } from 'next-auth/react'
import { Search, Bell, HelpCircle, Settings, Plus, User } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export function Header() {
  const { data: session } = useSession()
  const user = session?.user as any

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/80 backdrop-blur-md shadow-sm h-16 flex items-center justify-between px-8">
      {/* Left side - Search */}
      <div className="flex-1 max-w-md">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-5 w-5" />
          <input 
            type="text" 
            placeholder="Search orders, items, or records..." 
            className="w-full pl-10 pr-4 py-2 bg-muted/30 border border-border rounded-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-foreground text-sm transition-all h-9"
          />
        </div>
      </div>

      {/* Right side - Actions */}
      <div className="flex items-center space-x-4">
        <button className="p-2 text-muted-foreground hover:text-primary rounded-full hover:bg-muted transition-colors duration-150 relative">
          <Bell className="h-5 w-5" />
          <span className="absolute top-2 right-2 w-2 h-2 bg-destructive rounded-full border border-background"></span>
        </button>
        <button className="p-2 text-muted-foreground hover:text-primary rounded-full hover:bg-muted transition-colors duration-150">
          <HelpCircle className="h-5 w-5" />
        </button>
        <button className="p-2 text-muted-foreground hover:text-primary rounded-full hover:bg-muted transition-colors duration-150">
          <Settings className="h-5 w-5" />
        </button>
        
        <div className="h-6 w-px bg-border mx-2"></div>
        
        <button className="flex items-center gap-2 px-4 h-9 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:opacity-90 transition-opacity shadow-sm">
          <Plus className="h-4 w-4" />
          Create New
        </button>

        <div className="ml-2">
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center outline-none">
              <div className="w-8 h-8 rounded-full border border-border hover:border-primary/50 transition-colors bg-muted flex items-center justify-center overflow-hidden">
                {user?.image ? (
                  <img src={user.image} alt="User" className="w-full h-full object-cover" />
                ) : (
                  <User className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{user?.name || 'User'}</p>
                  <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                  <span className="text-[10px] uppercase font-bold text-primary mt-1">{user?.role}</span>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => signOut({ callbackUrl: '/login' })} className="text-destructive focus:text-destructive cursor-pointer">
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
