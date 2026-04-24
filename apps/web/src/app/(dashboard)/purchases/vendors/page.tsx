'use client'
import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/shared/empty-state'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { QueryProvider } from '@/components/providers/query-provider'
import { useState } from 'react'
import { toast } from 'sonner'

function VendorForm({ onSave }: { onSave: () => void }) {
  const { data: session } = useSession()
  const token = (session as any)?.accessToken
  const [form, setForm] = useState({ name: '', gstin: '', email: '', phone: '', state: 'MH', paymentTermsDays: 30 })
  const [saving, setSaving] = useState(false)
  function set(k: string, v: any) { setForm(f => ({ ...f, [k]: v })) }
  async function save() {
    setSaving(true)
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/vendors`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(form)
    })
    if (res.ok) { toast.success('Vendor added'); onSave() }
    else toast.error('Failed')
    setSaving(false)
  }
  return (
    <div className="border rounded-lg p-4 bg-blue-50 space-y-3">
      <div className="grid grid-cols-3 gap-3 text-sm">
        <div><label className="text-xs font-medium">Name *</label><input className="mt-1 w-full border rounded px-2 py-1.5" value={form.name} onChange={e => set('name', e.target.value)} /></div>
        <div><label className="text-xs font-medium">GSTIN</label><input className="mt-1 w-full border rounded px-2 py-1.5 font-mono" value={form.gstin} onChange={e => set('gstin', e.target.value)} /></div>
        <div><label className="text-xs font-medium">Email</label><input className="mt-1 w-full border rounded px-2 py-1.5" value={form.email} onChange={e => set('email', e.target.value)} /></div>
        <div><label className="text-xs font-medium">Phone</label><input className="mt-1 w-full border rounded px-2 py-1.5" value={form.phone} onChange={e => set('phone', e.target.value)} /></div>
        <div><label className="text-xs font-medium">State</label><input className="mt-1 w-full border rounded px-2 py-1.5" value={form.state} onChange={e => set('state', e.target.value)} maxLength={2} /></div>
        <div><label className="text-xs font-medium">Payment Terms (days)</label><input type="number" className="mt-1 w-full border rounded px-2 py-1.5" value={form.paymentTermsDays} onChange={e => set('paymentTermsDays', Number(e.target.value))} /></div>
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={save} disabled={saving || !form.name}>{saving ? 'Saving...' : 'Add Vendor'}</Button>
        <Button size="sm" variant="outline" onClick={onSave}>Cancel</Button>
      </div>
    </div>
  )
}

function VendorsList() {
  const { data: session } = useSession()
  const token = (session as any)?.accessToken
  const [showForm, setShowForm] = useState(false)
  const { data: vendors = [], isLoading, refetch } = useQuery({
    queryKey: ['vendors'],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/vendors`, { headers: { Authorization: `Bearer ${token}` } })
      return res.json()
    },
    enabled: !!token,
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold">Vendors</h1><p className="text-sm text-muted-foreground">Manage your supplier list</p></div>
        <Button onClick={() => setShowForm(true)}><Plus className="h-4 w-4 mr-1" />New Vendor</Button>
      </div>
      {showForm && <VendorForm onSave={() => { setShowForm(false); refetch() }} />}
      <div className="border rounded-lg bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead><tr className="border-b bg-gray-50">{['Name', 'GSTIN', 'Email', 'Phone', 'State', 'Terms'].map(h => <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground">{h}</th>)}</tr></thead>
          <tbody>
            {isLoading ? <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Loading...</td></tr>
              : vendors.length === 0 ? <tr><td colSpan={6}><EmptyState title="No vendors yet" actionLabel="New Vendor" actionHref="#" /></td></tr>
              : vendors.map((v: any) => (
                <tr key={v.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{v.name}</td>
                  <td className="px-4 py-3 font-mono text-xs">{v.gstin || '—'}</td>
                  <td className="px-4 py-3 text-muted-foreground">{v.email || '—'}</td>
                  <td className="px-4 py-3 text-muted-foreground">{v.phone || '—'}</td>
                  <td className="px-4 py-3">{v.state || '—'}</td>
                  <td className="px-4 py-3">{v.paymentTermsDays}d</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function VendorsPage() {
  return <QueryProvider><VendorsList /></QueryProvider>
}
