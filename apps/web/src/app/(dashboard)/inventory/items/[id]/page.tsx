'use client'
import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Package, BarChart3, Info } from 'lucide-react'
import { QueryProvider } from '@/components/providers/query-provider'

function ItemDetail() {
  const { id } = useParams()
  const router = useRouter()
  const { data: session } = useSession()
  const token = (session as any)?.accessToken

  const { data: item, isLoading } = useQuery({
    queryKey: ['item', id],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/items/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('Item not found')
      return res.json()
    },
    enabled: !!token && !!id,
  })

  const { data: stockData = [] } = useQuery({
    queryKey: ['stock'],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/items/stock`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      return res.json()
    },
    enabled: !!token,
  })

  const { data: warehouses = [] } = useQuery({
    queryKey: ['warehouses'],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/warehouses`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      return res.json()
    },
    enabled: !!token,
  })
  const warehouseMap = Object.fromEntries((warehouses as any[]).map((w: any) => [w.id, w.name]))

  const itemStock = stockData.filter((s: any) => s.itemId === id)
  const totalQty = itemStock.reduce((sum: number, s: any) => sum + Number(s.totalQty), 0)

  if (isLoading) return <div className="p-4 text-muted-foreground">Loading...</div>
  if (!item) return <div className="p-4">Item not found</div>

  const reorderPoint = Number(item.reorderPoint ?? 0)
  const safetyStock = Number(item.safetyStock ?? 0)
  const stockStatus = totalQty <= safetyStock ? 'critical' : totalQty <= reorderPoint ? 'low' : 'ok'

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold">{item.name}</h1>
          <p className="text-sm text-muted-foreground font-mono">{item.sku}</p>
        </div>
        <Badge variant={item.isActive === 'true' ? 'default' : 'secondary'} className="ml-auto">
          {item.isActive === 'true' ? 'Active' : 'Inactive'}
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Package className="h-4 w-4" /> Current Stock
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{totalQty.toLocaleString('en-IN')}</div>
            <div className="text-sm text-muted-foreground mt-1">{item.uom}</div>
            <div className={`text-xs mt-2 font-medium ${stockStatus === 'critical' ? 'text-red-600' : stockStatus === 'low' ? 'text-amber-600' : 'text-green-600'}`}>
              {stockStatus === 'critical' ? 'Below safety stock' : stockStatus === 'low' ? 'Below reorder point' : 'Stock healthy'}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <BarChart3 className="h-4 w-4" /> Stock Controls
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Reorder Point</span>
              <span className="font-medium">{reorderPoint.toLocaleString('en-IN')} {item.uom}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Safety Stock</span>
              <span className="font-medium">{safetyStock.toLocaleString('en-IN')} {item.uom}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Valuation</span>
              <Badge variant="outline" className="text-xs">{item.valuationMethod === 'FIFO' ? 'FIFO' : 'Wtd. Avg'}</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Info className="h-4 w-4" /> GST & Compliance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">HSN Code</span>
              <span className="font-mono text-xs font-medium">{item.hsnCode}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">GST Rate</span>
              <span className="font-medium">{item.gstRate}%</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">UoM</span>
              <span className="font-medium">{item.uom}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {(item.lengthCm || item.widthCm || item.heightCm || item.weightKg) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Package Dimensions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              {item.lengthCm && <div><span className="text-muted-foreground">Length</span><div className="font-medium">{item.lengthCm} cm</div></div>}
              {item.widthCm && <div><span className="text-muted-foreground">Width</span><div className="font-medium">{item.widthCm} cm</div></div>}
              {item.heightCm && <div><span className="text-muted-foreground">Height</span><div className="font-medium">{item.heightCm} cm</div></div>}
              {item.weightKg && <div><span className="text-muted-foreground">Weight</span><div className="font-medium">{item.weightKg} kg</div></div>}
            </div>
          </CardContent>
        </Card>
      )}

      {itemStock.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Stock by Warehouse</CardTitle>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 text-muted-foreground font-medium">Warehouse</th>
                  <th className="text-right py-2 text-muted-foreground font-medium">Qty ({item.uom})</th>
                </tr>
              </thead>
              <tbody>
                {itemStock.map((s: any) => (
                  <tr key={s.warehouseId} className="border-b last:border-0">
                    <td className="py-2 text-muted-foreground">{warehouseMap[s.warehouseId] ?? s.warehouseId}</td>
                    <td className="py-2 text-right font-medium">{Number(s.totalQty).toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {item.description && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Description</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{item.description}</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default function ItemDetailPage() {
  return <QueryProvider><ItemDetail /></QueryProvider>
}
