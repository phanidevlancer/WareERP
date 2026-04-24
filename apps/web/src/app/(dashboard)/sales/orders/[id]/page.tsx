'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { StatusBadge } from '@/components/shared/status-badge'
import { formatIndianCurrency, formatDate } from '@/lib/format'
import { toast } from 'sonner'
import { ArrowLeft, Download, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { QueryProvider } from '@/components/providers/query-provider'
import { downloadInvoicePdf } from '@/lib/download-pdf'

const SO_STEPS = ['DRAFT', 'CONFIRMED', 'PICKING', 'PACKED', 'DISPATCHED', 'DELIVERED']

function SODetail() {
  const { id } = useParams()
  const router = useRouter()
  const { data: session } = useSession()
  const token = (session as any)?.accessToken
  const qc = useQueryClient()
  const [showDispatch, setShowDispatch] = useState(false)
  const [dispatch, setDispatch] = useState({ carrier: 'Delhivery', trackingNumber: '', eWayBillNumber: '' })
  const [downloadingPdf, setDownloadingPdf] = useState(false)

  const { data: so, isLoading } = useQuery({
    queryKey: ['so', id],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/sales-orders/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      return res.json()
    },
    enabled: !!token && !!id,
  })

  const { data: invoice } = useQuery({
    queryKey: ['so-invoice', id],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/sales-orders/${id}/invoice`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return null
      return res.json()
    },
    enabled: !!token && !!id && (so?.status === 'DISPATCHED' || so?.status === 'DELIVERED'),
  })

  const confirmMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/sales-orders/${id}/confirm`, {
        method: 'PATCH', headers: { Authorization: `Bearer ${token}` }
      })
      if (!res.ok) throw new Error('Confirmation failed')
      return res.json()
    },
    onSuccess: () => { toast.success('Order confirmed — pick list generated'); qc.invalidateQueries({ queryKey: ['so', id] }) },
    onError: (e: any) => toast.error(e.message),
  })

  const packMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/sales-orders/${id}/pack`, {
        method: 'PATCH', headers: { Authorization: `Bearer ${token}` }
      })
      return res.json()
    },
    onSuccess: () => { toast.success('Marked as packed'); qc.invalidateQueries({ queryKey: ['so', id] }) },
  })

  const dispatchMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/sales-orders/${id}/dispatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(dispatch),
      })
      if (!res.ok) throw new Error('Dispatch failed')
      return res.json()
    },
    onSuccess: () => {
      toast.success('Dispatched! Invoice generated automatically.')
      qc.invalidateQueries({ queryKey: ['so', id] })
      setShowDispatch(false)
    },
    onError: (e: any) => toast.error(e.message),
  })

  async function handleDownloadPdf() {
    if (!invoice) return
    setDownloadingPdf(true)
    try {
      await downloadInvoicePdf(invoice.id, token, invoice.invoiceNumber)
      toast.success(`Invoice ${invoice.invoiceNumber} downloaded`)
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to download invoice')
    } finally {
      setDownloadingPdf(false)
    }
  }

  if (isLoading) return <div className="p-4 text-muted-foreground">Loading...</div>
  if (!so) return <div className="p-4">SO not found</div>

  const currentStep = SO_STEPS.indexOf(so.status)

  return (
    <div className="space-y-4 max-w-4xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.back()}><ArrowLeft className="h-4 w-4" /></Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{so.soNumber}</h1>
            <StatusBadge status={so.status} />
          </div>
          <p className="text-sm text-muted-foreground">{so.customer?.name} — {so.warehouse?.name}</p>
        </div>
        <div className="flex gap-2">
          {so.status === 'DRAFT' && <Button onClick={() => confirmMutation.mutate()} disabled={confirmMutation.isPending}>Confirm Order</Button>}
          {so.status === 'PICKING' && <Button variant="outline" onClick={() => packMutation.mutate()} disabled={packMutation.isPending}>Mark Packed</Button>}
          {so.status === 'PACKED' && <Button onClick={() => setShowDispatch(true)}>Dispatch</Button>}
          {(so.status === 'DISPATCHED' || so.status === 'DELIVERED') && (
            <>
              <Button variant="outline" onClick={() => router.push(`/sales/invoices?soId=${id}`)}>View Invoice</Button>
              {invoice && (
                <Button variant="outline" disabled={downloadingPdf} onClick={handleDownloadPdf}>
                  {downloadingPdf ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Download className="h-4 w-4 mr-1" />}
                  Download PDF
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Progress stepper */}
      <div className="flex items-center bg-white border rounded-lg px-4 py-3">
        {SO_STEPS.map((step, i) => (
          <div key={step} className="flex items-center">
            <div className={`flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded ${
              i < currentStep ? 'text-green-700' : i === currentStep ? 'text-blue-700 bg-blue-50' : 'text-gray-400'
            }`}>
              {i < currentStep ? '✅' : i === currentStep ? '●' : '○'} {step}
            </div>
            {i < SO_STEPS.length - 1 && <div className="mx-1 text-gray-300">→</div>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-4 text-sm">
        <div className="bg-white border rounded-lg p-3">
          <div className="text-muted-foreground text-xs mb-1">Customer</div>
          <div className="font-medium">{so.customer?.name}</div>
          {so.customer?.gstin && <div className="text-xs text-muted-foreground">{so.customer.gstin}</div>}
        </div>
        <div className="bg-white border rounded-lg p-3">
          <div className="text-muted-foreground text-xs mb-1">Warehouse</div>
          <div className="font-medium">{so.warehouse?.name}</div>
        </div>
        <div className="bg-white border rounded-lg p-3">
          <div className="text-muted-foreground text-xs mb-1">Order Date</div>
          <div className="font-medium">{formatDate(so.orderDate)}</div>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Line Items</CardTitle></CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead><tr className="border-b">{['Item', 'SKU', 'Qty', 'Rate', 'Disc %', 'Taxable', 'Total'].map(h => <th key={h} className="pb-2 text-left font-medium text-muted-foreground pr-4">{h}</th>)}</tr></thead>
            <tbody>
              {so.lineItems?.map((li: any) => {
                const taxable = Number(li.taxableValue) || Number(li.qty) * Number(li.rate)
                const gst = taxable * (Number(li.gstRate) / 100)
                return (
                  <tr key={li.id} className="border-b last:border-0">
                    <td className="py-2 pr-4">{li.itemName}</td>
                    <td className="py-2 pr-4 font-mono text-xs text-muted-foreground">{li.itemSku}</td>
                    <td className="py-2 pr-4">{Number(li.qty)}</td>
                    <td className="py-2 pr-4">{formatIndianCurrency(li.rate)}</td>
                    <td className="py-2 pr-4">{Number(li.discountPct)}%</td>
                    <td className="py-2 pr-4">{formatIndianCurrency(taxable)}</td>
                    <td className="py-2 pr-4 font-medium">{formatIndianCurrency(taxable + gst)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <div className="flex justify-end mt-4">
            <div className="text-sm space-y-1 min-w-40">
              <div className="flex justify-between font-bold border-t pt-1"><span>Total:</span><span>{formatIndianCurrency(so.totalAmount)}</span></div>
            </div>
          </div>
        </CardContent>
      </Card>

      {so.pickLists?.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">Pick List</CardTitle>
            <Button variant="outline" size="sm" onClick={() => router.push(`/warehouse/picklists/${so.pickLists[0].id}`)}>View Pick List</Button>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">Pick list <span className="font-mono">{so.pickLists[0].id.slice(0, 8)}...</span> — Status: <StatusBadge status={so.pickLists[0].status} /></p>
          </CardContent>
        </Card>
      )}

      {showDispatch && (
        <Card>
          <CardHeader><CardTitle className="text-base">Create Shipment</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div><label className="text-xs font-medium">Carrier</label>
                <select className="mt-1 w-full border rounded px-2 py-1.5" value={dispatch.carrier} onChange={e => setDispatch(d => ({ ...d, carrier: e.target.value }))}>
                  {['Delhivery', 'Bluedart', 'Ecom Express', 'DTDC', 'India Post', 'UPS', 'FedEx', 'DHL'].map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div><label className="text-xs font-medium">Tracking Number *</label>
                <input className="mt-1 w-full border rounded px-2 py-1.5" value={dispatch.trackingNumber} onChange={e => setDispatch(d => ({ ...d, trackingNumber: e.target.value }))} placeholder="DEL2026042200123" /></div>
              <div><label className="text-xs font-medium">e-Way Bill No.</label>
                <input className="mt-1 w-full border rounded px-2 py-1.5" value={dispatch.eWayBillNumber} onChange={e => setDispatch(d => ({ ...d, eWayBillNumber: e.target.value }))} placeholder="EWB-2026-00451" /></div>
            </div>
            <p className="text-xs text-muted-foreground bg-blue-50 border border-blue-200 rounded p-2">
              ℹ️ Confirming dispatch will: decrement stock, generate GST Tax Invoice, post GL entries.
            </p>
            <div className="flex gap-3">
              <Button onClick={() => dispatchMutation.mutate()} disabled={!dispatch.trackingNumber || dispatchMutation.isPending}>Confirm Dispatch</Button>
              <Button variant="outline" onClick={() => setShowDispatch(false)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default function SODetailPage() {
  return <QueryProvider><SODetail /></QueryProvider>
}
