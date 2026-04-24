'use client'
import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { QueryProvider } from '@/components/providers/query-provider'
import { formatIndianCurrency, formatDate } from '@/lib/format'
import { StatusBadge } from '@/components/shared/status-badge'

function FulfillmentReport() {
  const { data: session } = useSession()
  const token = (session as any)?.accessToken

  const { data, isLoading } = useQuery({
    queryKey: ['fulfillment-report'],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/reports/fulfillment`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      return res.json()
    },
    enabled: !!token,
  })

  if (isLoading) return <div className="p-4 text-muted-foreground">Loading fulfillment report...</div>

  const stats = data?.stats || {}
  const orders = data?.orders || []

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Fulfillment Report</h1>
        <p className="text-sm text-muted-foreground">Order fulfillment KPIs — last 30 days</p>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Orders', value: stats.totalOrders || 0, color: '' },
          { label: 'Dispatched', value: stats.dispatched || 0, color: 'text-green-700' },
          { label: 'In Progress', value: stats.inProgress || 0, color: 'text-blue-700' },
          { label: 'Fulfillment Rate', value: `${stats.fulfillmentRate || 0}%`, color: stats.fulfillmentRate >= 90 ? 'text-green-700' : 'text-amber-700' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white border rounded-lg p-4">
            <div className="text-xs text-muted-foreground">{label}</div>
            <div className={`text-2xl font-bold mt-1 ${color}`}>{value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Order Status Breakdown</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {[
                { label: 'Draft', count: stats.byStatus?.DRAFT || 0, color: 'bg-gray-400' },
                { label: 'Confirmed', count: stats.byStatus?.CONFIRMED || 0, color: 'bg-blue-400' },
                { label: 'Picking', count: stats.byStatus?.PICKING || 0, color: 'bg-yellow-400' },
                { label: 'Packed', count: stats.byStatus?.PACKED || 0, color: 'bg-orange-400' },
                { label: 'Dispatched', count: stats.byStatus?.DISPATCHED || 0, color: 'bg-green-400' },
                { label: 'Delivered', count: stats.byStatus?.DELIVERED || 0, color: 'bg-emerald-600' },
              ].map(({ label, count, color }) => {
                const pct = stats.totalOrders > 0 ? Math.round((count / stats.totalOrders) * 100) : 0
                return (
                  <div key={label} className="flex items-center gap-3 text-sm">
                    <div className="w-24 text-muted-foreground">{label}</div>
                    <div className="flex-1 bg-gray-100 rounded-full h-2">
                      <div className={`${color} h-2 rounded-full transition-all`} style={{ width: `${pct}%` }} />
                    </div>
                    <div className="w-8 text-right font-medium">{count}</div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Revenue (Last 30 Days)</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div>
                <div className="text-xs text-muted-foreground">Total Revenue Dispatched</div>
                <div className="text-2xl font-bold text-green-700">{formatIndianCurrency(stats.totalRevenue || 0)}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Avg Order Value</div>
                <div className="text-lg font-semibold">{formatIndianCurrency(stats.avgOrderValue || 0)}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Pending (not yet dispatched)</div>
                <div className="text-lg font-semibold text-amber-600">{formatIndianCurrency(stats.pendingRevenue || 0)}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Recent Orders</CardTitle></CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <p className="text-sm text-muted-foreground">No orders in the last 30 days.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  {['SO Number', 'Customer', 'Amount', 'Order Date', 'Status'].map(h => (
                    <th key={h} className="pb-2 text-left font-medium text-muted-foreground pr-4">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {orders.map((so: any) => (
                  <tr key={so.id} className="border-b last:border-0">
                    <td className="py-2 pr-4 font-mono text-xs font-medium">{so.soNumber}</td>
                    <td className="py-2 pr-4">{so.customerName || '—'}</td>
                    <td className="py-2 pr-4">{formatIndianCurrency(so.totalAmount)}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{formatDate(so.orderDate)}</td>
                    <td className="py-2"><StatusBadge status={so.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default function FulfillmentPage() {
  return <QueryProvider><FulfillmentReport /></QueryProvider>
}
