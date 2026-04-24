'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { Plus, Trash2 } from 'lucide-react'
import { formatIndianCurrency } from '@/lib/format'
import { QueryProvider } from '@/components/providers/query-provider'

type LineItem = { itemId: string; qty: number; rate: number; discountPct: number; gstRate: number }

function NewSOForm() {
  const router = useRouter()
  const { data: session } = useSession()
  const token = (session as any)?.accessToken
  const [saving, setSaving] = useState(false)
  const [customers, setCustomers] = useState<any[]>([])
  const [warehouses, setWarehouses] = useState<any[]>([])
  const [items, setItems] = useState<any[]>([])
  const [customerId, setCustomerId] = useState('')
  const [warehouseId, setWarehouseId] = useState('')
  const [notes, setNotes] = useState('')
  const [lineItems, setLineItems] = useState<LineItem[]>([{ itemId: '', qty: 1, rate: 0, discountPct: 0, gstRate: 18 }])

  useEffect(() => {
    if (!token) return
    const h = { Authorization: `Bearer ${token}` }
    const base = process.env.NEXT_PUBLIC_API_URL
    Promise.all([
      fetch(`${base}/customers`, { headers: h }).then(r => r.json()),
      fetch(`${base}/warehouses`, { headers: h }).then(r => r.json()),
      fetch(`${base}/items?limit=200`, { headers: h }).then(r => r.json()),
    ]).then(([c, w, i]) => { setCustomers(c); setWarehouses(w); setItems(i) })
  }, [token])

  function addLine() { setLineItems(l => [...l, { itemId: '', qty: 1, rate: 0, discountPct: 0, gstRate: 18 }]) }
  function removeLine(i: number) { setLineItems(l => l.filter((_, idx) => idx !== i)) }
  function updateLine(i: number, key: keyof LineItem, value: string | number) {
    setLineItems(l => l.map((item, idx) => idx === i ? { ...item, [key]: value } : item))
    if (key === 'itemId') {
      const item = items.find((it: any) => it.id === value)
      if (item) setLineItems(l => l.map((li, idx) => idx === i ? { ...li, gstRate: Number(item.gstRate) } : li))
    }
  }

  const totals = lineItems.reduce((acc, li) => {
    const taxable = li.qty * li.rate * (1 - li.discountPct / 100)
    const gst = taxable * (li.gstRate / 100)
    return { taxable: acc.taxable + taxable, gst: acc.gst + gst }
  }, { taxable: 0, gst: 0 })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!customerId || !warehouseId) return toast.error('Select customer and warehouse')
    setSaving(true)
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/sales-orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ customerId, warehouseId, notes, lineItems }),
      })
      if (!res.ok) throw new Error('Failed to create SO')
      toast.success('Sales Order created')
      router.push('/sales/orders')
    } catch (err: any) {
      toast.error(err.message)
    } finally { setSaving(false) }
  }

  return (
    <div className="space-y-4 max-w-4xl">
      <div><h1 className="text-2xl font-bold">New Sales Order</h1></div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Card>
          <CardContent className="pt-4 grid grid-cols-3 gap-4">
            <div className="space-y-1">
              <Label>Customer *</Label>
              <Select value={customerId} onValueChange={setCustomerId}>
                <SelectTrigger><SelectValue placeholder="Select customer" /></SelectTrigger>
                <SelectContent>{customers.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Warehouse *</Label>
              <Select value={warehouseId} onValueChange={setWarehouseId}>
                <SelectTrigger><SelectValue placeholder="Select warehouse" /></SelectTrigger>
                <SelectContent>{warehouses.map((w: any) => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Notes</Label>
              <Input placeholder="Optional" value={notes} onChange={e => setNotes(e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">Line Items</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={addLine}><Plus className="h-3 w-3 mr-1" />Add Item</Button>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead><tr className="border-b">{['Item', 'Qty', 'Rate (₹)', 'Disc %', 'GST %', 'Taxable', 'Total', ''].map(h => <th key={h} className="pb-2 text-left font-medium text-muted-foreground pr-3">{h}</th>)}</tr></thead>
              <tbody>
                {lineItems.map((li, i) => {
                  const taxable = li.qty * li.rate * (1 - li.discountPct / 100)
                  const total = taxable * (1 + li.gstRate / 100)
                  return (
                    <tr key={i} className="border-b last:border-0">
                      <td className="py-2 pr-3">
                        <Select value={li.itemId} onValueChange={v => updateLine(i, 'itemId', v)}>
                          <SelectTrigger className="w-48"><SelectValue placeholder="Select item" /></SelectTrigger>
                          <SelectContent>{items.map((it: any) => <SelectItem key={it.id} value={it.id}>{it.name}</SelectItem>)}</SelectContent>
                        </Select>
                      </td>
                      <td className="py-2 pr-3"><Input type="number" className="w-20" value={li.qty} onChange={e => updateLine(i, 'qty', Number(e.target.value))} min={1} /></td>
                      <td className="py-2 pr-3"><Input type="number" className="w-28" value={li.rate} onChange={e => updateLine(i, 'rate', Number(e.target.value))} /></td>
                      <td className="py-2 pr-3"><Input type="number" className="w-16" value={li.discountPct} onChange={e => updateLine(i, 'discountPct', Number(e.target.value))} /></td>
                      <td className="py-2 pr-3"><Input type="number" className="w-16" value={li.gstRate} onChange={e => updateLine(i, 'gstRate', Number(e.target.value))} /></td>
                      <td className="py-2 pr-3 text-muted-foreground">{formatIndianCurrency(taxable)}</td>
                      <td className="py-2 pr-3 font-medium">{formatIndianCurrency(total)}</td>
                      <td className="py-2"><Button type="button" variant="ghost" size="sm" onClick={() => removeLine(i)}><Trash2 className="h-3 w-3 text-red-500" /></Button></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <div className="mt-4 flex justify-end">
              <div className="space-y-1 text-sm min-w-48">
                <div className="flex justify-between"><span className="text-muted-foreground">Taxable:</span><span>{formatIndianCurrency(totals.taxable)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">GST:</span><span>{formatIndianCurrency(totals.gst)}</span></div>
                <div className="flex justify-between font-bold border-t pt-1"><span>Total:</span><span>{formatIndianCurrency(totals.taxable + totals.gst)}</span></div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button type="submit" disabled={saving}>{saving ? 'Creating...' : 'Create Sales Order'}</Button>
          <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
        </div>
      </form>
    </div>
  )
}

export default function NewSOPage() {
  return <QueryProvider><NewSOForm /></QueryProvider>
}
