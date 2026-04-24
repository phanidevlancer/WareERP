'use client'
import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/shared/status-badge'
import { EmptyState } from '@/components/shared/empty-state'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { QueryProvider } from '@/components/providers/query-provider'
import { formatIndianCurrency, formatDate } from '@/lib/format'

function SOList() {
  const { data: session } = useSession()
  const router = useRouter()
  const token = (session as any)?.accessToken

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['sales-orders'],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/sales-orders`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      return res.json()
    },
    enabled: !!token,
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold">Sales Orders</h1><p className="text-sm text-muted-foreground">Manage customer orders</p></div>
        <Button asChild><Link href="/sales/orders/new"><Plus className="h-4 w-4 mr-1" />New Order</Link></Button>
      </div>
      <div className="border rounded-lg bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead><tr className="border-b bg-gray-50">{['SO Number', 'Customer', 'Amount', 'Order Date', 'Status'].map(h => <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground">{h}</th>)}</tr></thead>
          <tbody>
            {isLoading ? <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Loading...</td></tr>
              : orders.length === 0 ? <tr><td colSpan={5}><EmptyState title="No sales orders" actionLabel="New Order" actionHref="/sales/orders/new" /></td></tr>
              : orders.map((so: any) => (
                <tr key={so.id} className="border-b last:border-0 hover:bg-gray-50 cursor-pointer" onClick={() => router.push(`/sales/orders/${so.id}`)}>
                  <td className="px-4 py-3 font-mono text-xs font-medium">{so.soNumber}</td>
                  <td className="px-4 py-3">{so.customerName || '—'}</td>
                  <td className="px-4 py-3">{so.totalAmount ? formatIndianCurrency(so.totalAmount) : '—'}</td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(so.orderDate)}</td>
                  <td className="px-4 py-3"><StatusBadge status={so.status} /></td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function SalesOrdersPage() {
  return <QueryProvider><SOList /></QueryProvider>
}
