'use client'
import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/shared/status-badge'
import { EmptyState } from '@/components/shared/empty-state'
import { QueryProvider } from '@/components/providers/query-provider'
import { formatIndianCurrency } from '@/lib/format'
import { Package } from 'lucide-react'

function DispatchQueue() {
  const { data: session } = useSession()
  const router = useRouter()
  const token = (session as any)?.accessToken

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['sales-orders-packed'],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/sales-orders`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const all = await res.json()
      return all.filter((so: any) => so.status === 'PACKED')
    },
    enabled: !!token,
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dispatch Queue</h1>
          <p className="text-sm text-muted-foreground">Orders ready to ship</p>
        </div>
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          <Package className="h-4 w-4 text-amber-600" />
          <span className="text-sm font-medium text-amber-700">{orders.length} order{orders.length !== 1 ? 's' : ''} awaiting dispatch</span>
        </div>
      </div>

      <div className="border rounded-lg bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              {['SO Number', 'Customer', 'Warehouse', 'Amount', 'Status', 'Action'].map(h => (
                <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Loading...</td></tr>
            ) : orders.length === 0 ? (
              <tr><td colSpan={6}><EmptyState title="No orders ready for dispatch" description="Orders in PACKED status will appear here" /></td></tr>
            ) : (
              orders.map((so: any) => (
                <tr key={so.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs font-medium">{so.soNumber}</td>
                  <td className="px-4 py-3">{so.customerName || '—'}</td>
                  <td className="px-4 py-3 text-muted-foreground">{so.warehouseName || '—'}</td>
                  <td className="px-4 py-3">{so.totalAmount ? formatIndianCurrency(so.totalAmount) : '—'}</td>
                  <td className="px-4 py-3"><StatusBadge status={so.status} /></td>
                  <td className="px-4 py-3">
                    <Button size="sm" onClick={() => router.push(`/sales/orders/${so.id}`)}>
                      Create Shipment
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function DispatchPage() {
  return <QueryProvider><DispatchQueue /></QueryProvider>
}
