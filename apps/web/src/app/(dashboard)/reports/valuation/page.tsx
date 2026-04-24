'use client'
import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { QueryProvider } from '@/components/providers/query-provider'
import { formatIndianCurrency } from '@/lib/format'

function ValuationReport() {
  const { data: session } = useSession()
  const token = (session as any)?.accessToken

  const { data, isLoading } = useQuery({
    queryKey: ['inventory-valuation'],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/reports/inventory-valuation`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      return res.json()
    },
    enabled: !!token,
  })

  if (isLoading) return <div className="p-4 text-muted-foreground">Loading valuation report...</div>

  const items = data?.items || []
  const totalValue = items.reduce((sum: number, i: any) => sum + Number(i.totalValue || 0), 0)

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Inventory Valuation</h1>
        <p className="text-sm text-muted-foreground">Stock on hand valued at weighted average cost (Ind AS 2)</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white border rounded-lg p-4">
          <div className="text-xs text-muted-foreground">Total Inventory Value</div>
          <div className="text-2xl font-bold text-green-700 mt-1">{formatIndianCurrency(totalValue)}</div>
        </div>
        <div className="bg-white border rounded-lg p-4">
          <div className="text-xs text-muted-foreground">Unique SKUs</div>
          <div className="text-2xl font-bold mt-1">{items.length}</div>
        </div>
        <div className="bg-white border rounded-lg p-4">
          <div className="text-xs text-muted-foreground">Valuation Method</div>
          <div className="text-lg font-semibold mt-1">Weighted Average</div>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Item-wise Valuation</CardTitle></CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground">No stock data available. Add items and receive goods via Purchase Orders.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  {['SKU', 'Item Name', 'UOM', 'Qty on Hand', 'Avg Cost', 'Total Value', 'Reorder Point', 'Status'].map(h => (
                    <th key={h} className="pb-2 text-left font-medium text-muted-foreground pr-4">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item: any) => {
                  const qty = Number(item.qtyOnHand || 0)
                  const reorder = Number(item.reorderPoint || 0)
                  const isLow = qty <= reorder && reorder > 0
                  const isOut = qty <= 0
                  return (
                    <tr key={item.id} className="border-b last:border-0">
                      <td className="py-2 pr-4 font-mono text-xs">{item.sku}</td>
                      <td className="py-2 pr-4 font-medium">{item.name}</td>
                      <td className="py-2 pr-4 text-muted-foreground">{item.uom}</td>
                      <td className="py-2 pr-4">{qty.toLocaleString('en-IN')}</td>
                      <td className="py-2 pr-4">{formatIndianCurrency(item.avgCost)}</td>
                      <td className="py-2 pr-4 font-medium">{formatIndianCurrency(item.totalValue)}</td>
                      <td className="py-2 pr-4 text-muted-foreground">{reorder > 0 ? reorder : '—'}</td>
                      <td className="py-2">
                        {isOut ? (
                          <span className="text-xs font-medium px-2 py-0.5 rounded bg-red-100 text-red-700">Out of Stock</span>
                        ) : isLow ? (
                          <span className="text-xs font-medium px-2 py-0.5 rounded bg-amber-100 text-amber-700">Low Stock</span>
                        ) : (
                          <span className="text-xs font-medium px-2 py-0.5 rounded bg-green-100 text-green-700">OK</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr className="border-t bg-gray-50">
                  <td colSpan={5} className="py-2 px-0 font-bold text-sm">Total</td>
                  <td className="py-2 font-bold text-sm">{formatIndianCurrency(totalValue)}</td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default function ValuationPage() {
  return <QueryProvider><ValuationReport /></QueryProvider>
}
