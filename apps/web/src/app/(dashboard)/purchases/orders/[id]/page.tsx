'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { StatusBadge } from '@/components/shared/status-badge'
import { formatIndianCurrency, formatDate } from '@/lib/format'
import { toast } from 'sonner'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { QueryProvider } from '@/components/providers/query-provider'

function PODetail() {
  const { id } = useParams()
  const router = useRouter()
  const { data: session } = useSession()
  const token = (session as any)?.accessToken
  const qc = useQueryClient()
  const [showGRN, setShowGRN] = useState(false)
  const [grnLines, setGrnLines] = useState<any[]>([])

  const { data: po, isLoading } = useQuery({
    queryKey: ['po', id],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/purchase-orders/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      return res.json()
    },
    enabled: !!token && !!id,
  })

  const approveMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/purchase-orders/${id}/approve`, {
        method: 'PATCH', headers: { Authorization: `Bearer ${token}` }
      })
      if (!res.ok) throw new Error('Approval failed')
      return res.json()
    },
    onSuccess: () => { toast.success('PO Approved'); qc.invalidateQueries({ queryKey: ['po', id] }) },
    onError: (e: any) => toast.error(e.message),
  })

  const submitGRN = async () => {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/purchase-orders/${id}/grn`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ lineItems: grnLines }),
    })
    if (!res.ok) return toast.error('GRN failed')
    toast.success('GRN created — stock updated')
    qc.invalidateQueries({ queryKey: ['po', id] })
    setShowGRN(false)
  }

  if (isLoading) return <div className="p-4 text-muted-foreground">Loading...</div>
  if (!po) return <div className="p-4">PO not found</div>

  const initGRN = () => {
    setGrnLines(po.lineItems.map((li: any) => ({
      poLineItemId: li.id,
      itemId: li.itemId,
      qtyReceived: Number(li.qtyOrdered),
      qtyAccepted: Number(li.qtyOrdered),
      qtyRejected: 0,
    })))
    setShowGRN(true)
  }

  return (
    <div className="space-y-4 max-w-4xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.back()}><ArrowLeft className="h-4 w-4" /></Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{po.poNumber}</h1>
            <StatusBadge status={po.status} />
          </div>
          <p className="text-sm text-muted-foreground">{po.vendor?.name} — {po.warehouse?.name}</p>
        </div>
        <div className="flex gap-2">
          {po.status === 'DRAFT' && (
            <Button onClick={() => approveMutation.mutate()} disabled={approveMutation.isPending}>
              Approve PO
            </Button>
          )}
          {po.status === 'APPROVED' && (
            <Button onClick={initGRN}>Create GRN</Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 text-sm">
        <div className="bg-white border rounded-lg p-3">
          <div className="text-muted-foreground text-xs mb-1">Vendor</div>
          <div className="font-medium">{po.vendor?.name}</div>
          {po.vendor?.gstin && <div className="text-xs text-muted-foreground">{po.vendor.gstin}</div>}
        </div>
        <div className="bg-white border rounded-lg p-3">
          <div className="text-muted-foreground text-xs mb-1">Warehouse</div>
          <div className="font-medium">{po.warehouse?.name}</div>
        </div>
        <div className="bg-white border rounded-lg p-3">
          <div className="text-muted-foreground text-xs mb-1">Expected Delivery</div>
          <div className="font-medium">{po.expectedDeliveryDate ? formatDate(po.expectedDeliveryDate) : '—'}</div>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Line Items</CardTitle></CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                {['Item', 'SKU', 'Qty Ordered', 'Qty Received', 'Rate', 'Total'].map(h => (
                  <th key={h} className="pb-2 text-left font-medium text-muted-foreground pr-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {po.lineItems?.map((li: any) => (
                <tr key={li.id} className="border-b last:border-0">
                  <td className="py-2 pr-4">{li.itemName}</td>
                  <td className="py-2 pr-4 font-mono text-xs text-muted-foreground">{li.itemSku}</td>
                  <td className="py-2 pr-4">{Number(li.qtyOrdered)}</td>
                  <td className="py-2 pr-4">{Number(li.qtyReceived)}</td>
                  <td className="py-2 pr-4">{formatIndianCurrency(li.rate)}</td>
                  <td className="py-2 pr-4 font-medium">{formatIndianCurrency(Number(li.qtyOrdered) * Number(li.rate))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex justify-end mt-4">
            <div className="text-sm space-y-1 min-w-40">
              <div className="flex justify-between font-bold border-t pt-1">
                <span>Total:</span><span>{formatIndianCurrency(po.totalAmount)}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3-Way Match */}
      <Card>
        <CardHeader><CardTitle className="text-base">3-Way Match Status</CardTitle></CardHeader>
        <CardContent>
          <div className="flex items-center gap-3 text-sm">
            <div className="flex items-center gap-1"><span className="text-green-600">✅</span> PO Created</div>
            <div className="text-muted-foreground">→</div>
            <div className="flex items-center gap-1">
              {po.grns?.length > 0 ? <span className="text-green-600">✅</span> : <span className="text-amber-500">⏳</span>}
              GRN Received {po.grns?.length > 0 && `(${po.grns.length})`}
            </div>
            <div className="text-muted-foreground">→</div>
            <div className="flex items-center gap-1"><span className="text-amber-500">⏳</span> Vendor Bill Pending</div>
          </div>
        </CardContent>
      </Card>

      {showGRN && (
        <Card>
          <CardHeader><CardTitle className="text-base">Create GRN — Goods Receipt</CardTitle></CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  {['Item', 'Ordered', 'Received', 'Accepted', 'Rejected'].map(h => (
                    <th key={h} className="pb-2 text-left font-medium text-muted-foreground pr-4">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {grnLines.map((gl: any, i: number) => {
                  const li = po.lineItems.find((l: any) => l.id === gl.poLineItemId)
                  return (
                    <tr key={i} className="border-b last:border-0">
                      <td className="py-2 pr-4">{li?.itemName}</td>
                      <td className="py-2 pr-4">{Number(li?.qtyOrdered)}</td>
                      <td className="py-2 pr-4">
                        <input type="number" className="border rounded px-2 py-1 w-20 text-sm" value={gl.qtyReceived}
                          onChange={e => setGrnLines(lines => lines.map((l, idx) => idx === i ? {...l, qtyReceived: Number(e.target.value), qtyAccepted: Number(e.target.value)} : l))} />
                      </td>
                      <td className="py-2 pr-4">
                        <input type="number" className="border rounded px-2 py-1 w-20 text-sm" value={gl.qtyAccepted}
                          onChange={e => setGrnLines(lines => lines.map((l, idx) => idx === i ? {...l, qtyAccepted: Number(e.target.value), qtyRejected: gl.qtyReceived - Number(e.target.value)} : l))} />
                      </td>
                      <td className="py-2 pr-4 text-red-500">{gl.qtyRejected}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <div className="flex gap-3 mt-4">
              <Button onClick={submitGRN}>Save GRN & Update Stock</Button>
              <Button variant="outline" onClick={() => setShowGRN(false)}>Cancel</Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              ℹ️ Saving GRN will increment stock for accepted quantities and post stock ledger entries.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default function PODetailPage() {
  return <QueryProvider><PODetail /></QueryProvider>
}
