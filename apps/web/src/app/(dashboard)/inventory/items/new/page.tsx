'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { QueryProvider } from '@/components/providers/query-provider'

const GST_RATES = [0, 5, 12, 18, 28]
const UOMS = ['PCS', 'KG', 'LTR', 'MTR', 'BOX', 'CARTON', 'PALLET']

function NewItemForm() {
  const router = useRouter()
  const { data: session } = useSession()
  const token = (session as any)?.accessToken
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    sku: '', name: '', description: '', hsnCode: '',
    gstRate: '18', uom: 'PCS', valuationMethod: 'WEIGHTED_AVERAGE',
    reorderPoint: '0', safetyStock: '0',
  })

  function set(key: string, value: string) {
    setForm(f => ({ ...f, [key]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          ...form,
          gstRate: Number(form.gstRate),
          reorderPoint: Number(form.reorderPoint),
          safetyStock: Number(form.safetyStock),
        }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error?.fieldErrors ? Object.values(err.error.fieldErrors).flat().join(', ') : 'Failed to save item')
      }
      toast.success('Item created successfully')
      router.push('/inventory/items')
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">New Item</h1>
        <p className="text-sm text-muted-foreground">Add a product to your catalog</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Basic Details</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>SKU *</Label>
              <Input placeholder="CT-001" value={form.sku} onChange={e => set('sku', e.target.value)} required />
            </div>
            <div className="space-y-1">
              <Label>Item Name *</Label>
              <Input placeholder="Cotton T-Shirt" value={form.name} onChange={e => set('name', e.target.value)} required />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Description</Label>
              <Input placeholder="Optional description" value={form.description} onChange={e => set('description', e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">GST & Compliance</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>HSN Code * (4-8 digits)</Label>
              <Input placeholder="61091000" value={form.hsnCode} onChange={e => set('hsnCode', e.target.value)} required maxLength={8} />
            </div>
            <div className="space-y-1">
              <Label>GST Rate *</Label>
              <Select value={form.gstRate} onValueChange={v => set('gstRate', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {GST_RATES.map(r => <SelectItem key={r} value={String(r)}>{r}%</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Inventory Settings</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Unit of Measure</Label>
              <Select value={form.uom} onValueChange={v => set('uom', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {UOMS.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Valuation Method</Label>
              <Select value={form.valuationMethod} onValueChange={v => set('valuationMethod', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="WEIGHTED_AVERAGE">Weighted Average (Ind AS 2)</SelectItem>
                  <SelectItem value="FIFO">FIFO (Ind AS 2)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Reorder Point</Label>
              <Input type="number" value={form.reorderPoint} onChange={e => set('reorderPoint', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Safety Stock</Label>
              <Input type="number" value={form.safetyStock} onChange={e => set('safetyStock', e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Item'}</Button>
          <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
        </div>
      </form>
    </div>
  )
}

export default function NewItemPage() {
  return <QueryProvider><NewItemForm /></QueryProvider>
}
