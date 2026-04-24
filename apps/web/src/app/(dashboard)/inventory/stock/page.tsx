'use client'
import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { Input } from '@/components/ui/input'
import { EmptyState } from '@/components/shared/empty-state'
import { QueryProvider } from '@/components/providers/query-provider'
import { formatIndianCurrency } from '@/lib/format'
import { useState } from 'react'
import { Search } from 'lucide-react'

function StockLevels() {
  const { data: session } = useSession()
  const token = (session as any)?.accessToken
  const [search, setSearch] = useState('')

  const { data: stockItems = [], isLoading } = useQuery({
    queryKey: ['stock-levels'],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/items/stock`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      return res.json()
    },
    enabled: !!token,
  })

  const filtered = stockItems.filter((i: any) =>
    !search || i.sku?.toLowerCase().includes(search.toLowerCase()) || i.name?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Stock Levels</h1>
          <p className="text-sm text-muted-foreground">Current inventory on hand across all warehouses</p>
        </div>
      </div>

      <div className="relative w-80">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input className="pl-9" placeholder="Search SKU or item name..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <div className="border rounded-lg bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              {['SKU', 'Item Name', 'UOM', 'Qty on Hand', 'Reorder Point', 'Safety Stock', 'Avg Cost', 'Stock Value', 'Status'].map(h => (
                <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={9} className="px-4 py-8 text-center text-muted-foreground">Loading stock...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={9}>
                <EmptyState title="No stock data" description="Stock is updated automatically when Purchase Orders are received via GRN" />
              </td></tr>
            ) : (
              filtered.map((item: any) => {
                const qty = Number(item.qtyOnHand || 0)
                const reorder = Number(item.reorderPoint || 0)
                const safety = Number(item.safetyStock || 0)
                const isOut = qty <= 0
                const isLow = !isOut && reorder > 0 && qty <= reorder
                const isSafe = !isOut && safety > 0 && qty <= safety && qty > reorder
                return (
                  <tr key={item.itemId || item.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs font-medium">{item.sku || item.itemSku}</td>
                    <td className="px-4 py-3">{item.name || item.itemName}</td>
                    <td className="px-4 py-3 text-muted-foreground">{item.uom}</td>
                    <td className="px-4 py-3 font-semibold">{qty.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-muted-foreground">{reorder > 0 ? reorder : '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{safety > 0 ? safety : '—'}</td>
                    <td className="px-4 py-3">{item.avgRate ? formatIndianCurrency(item.avgRate) : '—'}</td>
                    <td className="px-4 py-3">{item.totalValue ? formatIndianCurrency(item.totalValue) : '—'}</td>
                    <td className="px-4 py-3">
                      {isOut ? (
                        <span className="text-xs font-medium px-2 py-0.5 rounded bg-red-100 text-red-700">Out of Stock</span>
                      ) : isLow ? (
                        <span className="text-xs font-medium px-2 py-0.5 rounded bg-amber-100 text-amber-700">Below Reorder</span>
                      ) : isSafe ? (
                        <span className="text-xs font-medium px-2 py-0.5 rounded bg-yellow-100 text-yellow-700">Low Stock</span>
                      ) : (
                        <span className="text-xs font-medium px-2 py-0.5 rounded bg-green-100 text-green-700">In Stock</span>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function StockPage() {
  return <QueryProvider><StockLevels /></QueryProvider>
}
