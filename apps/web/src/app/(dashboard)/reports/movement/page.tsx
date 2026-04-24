'use client'
import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { QueryProvider } from '@/components/providers/query-provider'
import { formatDate } from '@/lib/format'
import { EmptyState } from '@/components/shared/empty-state'

function MovementReport() {
  const { data: session } = useSession()
  const token = (session as any)?.accessToken

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ['stock-movement'],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/reports/stock-movement?days=30`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      return res.json()
    },
    enabled: !!token,
  })

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Stock Movement</h1>
        <p className="text-sm text-muted-foreground">All stock ledger entries — last 30 days</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Ledger Entries</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : entries.length === 0 ? (
            <EmptyState title="No stock movements" description="Stock movements are recorded when you receive GRNs or dispatch Sales Orders" />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  {['Date', 'SKU', 'Item', 'Type', 'Ref', 'Qty', 'Note'].map(h => (
                    <th key={h} className="pb-2 text-left font-medium text-muted-foreground pr-4">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {entries.map((e: any) => {
                  const qty = Number(e.qty)
                  const isIn = qty > 0
                  return (
                    <tr key={e.id} className="border-b last:border-0">
                      <td className="py-2 pr-4 text-muted-foreground text-xs">{formatDate(e.createdAt)}</td>
                      <td className="py-2 pr-4 font-mono text-xs">{e.itemSku}</td>
                      <td className="py-2 pr-4">{e.itemName}</td>
                      <td className="py-2 pr-4">
                        <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${isIn ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {e.entryType || (isIn ? 'IN' : 'OUT')}
                        </span>
                      </td>
                      <td className="py-2 pr-4 text-xs text-muted-foreground">{e.refType || '—'}</td>
                      <td className={`py-2 pr-4 font-semibold ${isIn ? 'text-green-700' : 'text-red-700'}`}>
                        {isIn ? '+' : ''}{qty.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2 text-xs text-muted-foreground">{e.narration || '—'}</td>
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

export default function MovementPage() {
  return <QueryProvider><MovementReport /></QueryProvider>
}
