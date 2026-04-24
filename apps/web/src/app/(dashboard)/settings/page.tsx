'use client'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function SettingsPage() {
  const { data: session } = useSession()
  const user = (session as any)?.user

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground">Organization configuration and demo credentials</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Current Session</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex gap-4">
            <span className="text-muted-foreground w-24">Name</span>
            <span className="font-medium">{user?.name}</span>
          </div>
          <div className="flex gap-4">
            <span className="text-muted-foreground w-24">Email</span>
            <span>{user?.email}</span>
          </div>
          <div className="flex gap-4">
            <span className="text-muted-foreground w-24">Role</span>
            <span className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded">{user?.role}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Demo Credentials</CardTitle></CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                {['Role', 'Email', 'Password', 'Access'].map(h => (
                  <th key={h} className="pb-2 text-left font-medium text-muted-foreground pr-6">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                { role: 'ADMIN', email: 'admin@waresmart.com', password: 'admin123', access: 'Full access — all modules' },
                { role: 'FINANCE', email: 'finance@waresmart.com', password: 'finance123', access: 'Finance, Reports, GST' },
                { role: 'WAREHOUSE_STAFF', email: 'warehouse@waresmart.com', password: 'staff123', access: 'Inventory, Pick Lists, Dispatch' },
              ].map(u => (
                <tr key={u.role} className="border-b last:border-0">
                  <td className="py-2 pr-6"><span className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded">{u.role}</span></td>
                  <td className="py-2 pr-6 font-medium">{u.email}</td>
                  <td className="py-2 pr-6 font-mono text-xs">{u.password}</td>
                  <td className="py-2 text-muted-foreground">{u.access}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Organization</CardTitle></CardHeader>
        <CardContent className="text-sm space-y-2">
          <div className="flex gap-4">
            <span className="text-muted-foreground w-32">Name</span>
            <span>WareSmart Technologies Pvt. Ltd.</span>
          </div>
          <div className="flex gap-4">
            <span className="text-muted-foreground w-32">GSTIN</span>
            <span className="font-mono">27AABCW1234A1Z5</span>
          </div>
          <div className="flex gap-4">
            <span className="text-muted-foreground w-32">State</span>
            <span>Maharashtra (MH)</span>
          </div>
          <div className="flex gap-4">
            <span className="text-muted-foreground w-32">Fiscal Year</span>
            <span>April 1 – March 31</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
