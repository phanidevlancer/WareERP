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

function POList() {
  const { data: session } = useSession()
  const router = useRouter()
  const token = (session as any)?.accessToken

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['purchase-orders'],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/purchase-orders`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      return res.json()
    },
    enabled: !!token,
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Purchase Orders</h1>
          <p className="text-sm text-muted-foreground">Manage vendor purchases</p>
        </div>
        <Button asChild><Link href="/purchases/orders/new"><Plus className="h-4 w-4 mr-1" />New PO</Link></Button>
      </div>
      <div className="border rounded-lg bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              {['PO Number', 'Vendor', 'Amount', 'Expected', 'Status'].map(h => (
                <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Loading...</td></tr>
            ) : orders.length === 0 ? (
              <tr><td colSpan={5}><EmptyState title="No purchase orders" actionLabel="New PO" actionHref="/purchases/orders/new" /></td></tr>
            ) : orders.map((po: any) => (
              <tr key={po.id} className="border-b last:border-0 hover:bg-gray-50 cursor-pointer" onClick={() => router.push(`/purchases/orders/${po.id}`)}>
                <td className="px-4 py-3 font-mono text-xs font-medium">{po.poNumber}</td>
                <td className="px-4 py-3">{po.vendorName || '—'}</td>
                <td className="px-4 py-3">{po.totalAmount ? formatIndianCurrency(po.totalAmount) : '—'}</td>
                <td className="px-4 py-3 text-muted-foreground">{po.expectedDeliveryDate ? formatDate(po.expectedDeliveryDate) : '—'}</td>
                <td className="px-4 py-3"><StatusBadge status={po.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function PurchaseOrdersPage() {
  return <QueryProvider><POList /></QueryProvider>
}
