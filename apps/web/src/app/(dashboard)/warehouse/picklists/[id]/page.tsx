'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { StatusBadge } from '@/components/shared/status-badge'
import { toast } from 'sonner'
import { ArrowLeft, CheckCircle } from 'lucide-react'
import { useState } from 'react'
import { QueryProvider } from '@/components/providers/query-provider'

function PickListDetail() {
  const { id } = useParams()
  const router = useRouter()
  const { data: session } = useSession()
  const token = (session as any)?.accessToken
  const qc = useQueryClient()
  const [picked, setPicked] = useState<Record<string, number>>({})

  const { data: pl, isLoading } = useQuery({
    queryKey: ['picklist', id],
    queryFn: async () => {
      // find the SO that has this picklist
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/sales-orders`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const orders = await res.json()
      for (const so of orders) {
        const detail = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/sales-orders/${so.id}/picklist`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (detail.ok) {
          const pl = await detail.json()
          if (pl.id === id) return { ...pl, soId: so.id }
        }
      }
      return null
    },
    enabled: !!token && !!id,
  })

  if (isLoading) return <div className="p-4 text-muted-foreground">Loading pick list...</div>
  if (!pl) return <div className="p-4">Pick list not found</div>

  const totalItems = pl.items?.length || 0
  const pickedCount = pl.items?.filter((i: any) => i.isPicked === 'true').length || Object.keys(picked).length
  const progress = totalItems > 0 ? Math.round((pickedCount / totalItems) * 100) : 0

  async function markPicked(itemId: string, qty: number) {
    setPicked(p => ({ ...p, [itemId]: qty }))
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/sales-orders/picklist-items/${itemId}/pick`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ qtyPicked: qty }),
    })
  }

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.back()}><ArrowLeft className="h-4 w-4" /></Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Pick List</h1>
          <p className="text-sm text-muted-foreground">For SO — {pl.soId?.slice(0, 8)}...</p>
        </div>
        <StatusBadge status={pl.status} />
      </div>

      <div className="bg-white border rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium">{pickedCount}/{totalItems} items picked</span>
          <span className="text-sm text-muted-foreground">{progress}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div className="bg-green-500 h-2 rounded-full transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Items to Pick</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3">
            {pl.items?.map((item: any) => {
              const isDone = item.isPicked === 'true' || picked[item.id]
              return (
                <div key={item.id} className={`flex items-center justify-between p-3 border rounded-lg ${isDone ? 'bg-green-50 border-green-200' : 'bg-white'}`}>
                  <div className="flex items-center gap-3">
                    {isDone ? <CheckCircle className="h-5 w-5 text-green-600" /> : <div className="h-5 w-5 border-2 rounded-full" />}
                    <div>
                      <div className="font-medium text-sm">{item.itemName}</div>
                      <div className="text-xs text-muted-foreground font-mono">{item.itemSku}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-sm font-medium">{Number(item.qtyToPick)} units</div>
                      {item.binLocationId && <div className="text-xs text-muted-foreground">Bin: {item.binLocationId.slice(0, 8)}</div>}
                    </div>
                    {!isDone && (
                      <Button size="sm" onClick={() => markPicked(item.id, Number(item.qtyToPick))}>
                        Mark Picked
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {progress === 100 && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
          <p className="text-green-700 font-medium">All items picked! Go back to the Sales Order to mark as Packed.</p>
          <Button className="mt-2" onClick={() => pl.soId && router.push(`/sales/orders/${pl.soId}`)}>
            Go to Sales Order
          </Button>
        </div>
      )}
    </div>
  )
}

export default function PickListPage() {
  return <QueryProvider><PickListDetail /></QueryProvider>
}
