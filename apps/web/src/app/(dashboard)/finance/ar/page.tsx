'use client'
import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { QueryProvider } from '@/components/providers/query-provider'
import { formatIndianCurrency, formatDate } from '@/lib/format'

function ARPage() {
  const { data: session } = useSession()
  const token = (session as any)?.accessToken

  const { data: customers = [], isLoading: loadingCustomers } = useQuery({
    queryKey: ['customers'],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/customers`, { headers: { Authorization: `Bearer ${token}` } })
      return res.json()
    },
    enabled: !!token,
  })

  const { data: orders = [], isLoading: loadingOrders } = useQuery({
    queryKey: ['sales-orders'],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/sales-orders`, { headers: { Authorization: `Bearer ${token}` } })
      return res.json()
    },
    enabled: !!token,
  })

  if (loadingCustomers || loadingOrders) return <div className="p-4 text-muted-foreground">Loading AR data...</div>

  // Build AR aging from dispatched/delivered orders
  const dispatched = orders.filter((so: any) => ['DISPATCHED', 'DELIVERED'].includes(so.status))
  const now = Date.now()
  const buckets = { current: 0, '1-30': 0, '31-60': 0, '61-90': 0, 'over90': 0 }

  const arItems = dispatched.map((so: any) => {
    const dispatchDate = new Date(so.updatedAt || so.createdAt || 0)
    const ageDays = isNaN(dispatchDate.getTime()) ? 0 : Math.floor((now - dispatchDate.getTime()) / (1000 * 60 * 60 * 24))
    const amount = Number(so.totalAmount || 0)
    if (ageDays <= 0) buckets.current += amount
    else if (ageDays <= 30) buckets['1-30'] += amount
    else if (ageDays <= 60) buckets['31-60'] += amount
    else if (ageDays <= 90) buckets['61-90'] += amount
    else buckets.over90 += amount
    return { ...so, ageDays, amount }
  })

  const totalAR = arItems.reduce((s: number, i: any) => s + i.amount, 0)

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Accounts Receivable</h1>
        <p className="text-sm text-muted-foreground">AR aging analysis for dispatched orders</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white border rounded-lg p-4">
          <div className="text-xs text-muted-foreground">Total Outstanding AR</div>
          <div className="text-2xl font-bold text-red-600 mt-1">{formatIndianCurrency(totalAR)}</div>
        </div>
        <div className="bg-white border rounded-lg p-4">
          <div className="text-xs text-muted-foreground">Invoices Outstanding</div>
          <div className="text-2xl font-bold mt-1">{arItems.length}</div>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Aging Buckets</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-5 gap-3">
            {[
              { label: 'Current (0d)', value: buckets.current, color: 'bg-green-100 text-green-800' },
              { label: '1–30 days', value: buckets['1-30'], color: 'bg-blue-100 text-blue-800' },
              { label: '31–60 days', value: buckets['31-60'], color: 'bg-yellow-100 text-yellow-800' },
              { label: '61–90 days', value: buckets['61-90'], color: 'bg-orange-100 text-orange-800' },
              { label: 'Over 90 days', value: buckets.over90, color: 'bg-red-100 text-red-800' },
            ].map(({ label, value, color }) => (
              <div key={label} className={`rounded-lg p-3 ${color}`}>
                <div className="text-xs font-medium">{label}</div>
                <div className="text-lg font-bold mt-1">{formatIndianCurrency(value)}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Outstanding Invoices</CardTitle></CardHeader>
        <CardContent>
          {arItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">No outstanding receivables. All orders have been settled.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  {['SO Number', 'Customer', 'Amount', 'Dispatch Date', 'Age (Days)', 'Bucket'].map(h => (
                    <th key={h} className="pb-2 text-left font-medium text-muted-foreground pr-4">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {arItems.map((item: any) => {
                  const bucket = item.ageDays <= 0 ? 'Current'
                    : item.ageDays <= 30 ? '1–30d'
                    : item.ageDays <= 60 ? '31–60d'
                    : item.ageDays <= 90 ? '61–90d' : '>90d'
                  const bucketColor = item.ageDays <= 0 ? 'text-green-700' : item.ageDays <= 30 ? 'text-blue-700' : item.ageDays <= 60 ? 'text-yellow-700' : item.ageDays <= 90 ? 'text-orange-700' : 'text-red-700'
                  return (
                    <tr key={item.id} className="border-b last:border-0">
                      <td className="py-2 pr-4 font-mono text-xs font-medium">{item.soNumber}</td>
                      <td className="py-2 pr-4">{item.customerName || '—'}</td>
                      <td className="py-2 pr-4 font-medium">{formatIndianCurrency(item.amount)}</td>
                      <td className="py-2 pr-4 text-muted-foreground">{formatDate(item.updatedAt || item.createdAt)}</td>
                      <td className="py-2 pr-4">{item.ageDays}</td>
                      <td className="py-2"><span className={`text-xs font-medium ${bucketColor}`}>{bucket}</span></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default function AccountsReceivablePage() {
  return <QueryProvider><ARPage /></QueryProvider>
}
