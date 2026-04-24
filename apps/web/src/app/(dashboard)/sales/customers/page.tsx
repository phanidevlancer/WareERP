'use client'
import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/shared/empty-state'
import { Plus } from 'lucide-react'
import { QueryProvider } from '@/components/providers/query-provider'
import { useState } from 'react'
import { toast } from 'sonner'
import { formatIndianCurrency } from '@/lib/format'

function CustomerForm({ onSave }: { onSave: () => void }) {
  const { data: session } = useSession()
  const token = (session as any)?.accessToken
  const [form, setForm] = useState({ name: '', gstin: '', email: '', phone: '', state: 'MH', creditLimit: 0, paymentTermsDays: 30 })
  const [saving, setSaving] = useState(false)
  function set(k: string, v: any) { setForm(f => ({ ...f, [k]: v })) }
  async function save() {
    setSaving(true)
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/customers`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(form)
    })
    if (res.ok) { toast.success('Customer added'); onSave() }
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
        <div><label className="text-xs font-medium">Credit Limit (₹)</label><input type="number" className="mt-1 w-full border rounded px-2 py-1.5" value={form.creditLimit} onChange={e => set('creditLimit', Number(e.target.value))} /></div>
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={save} disabled={saving || !form.name}>{saving ? 'Saving...' : 'Add Customer'}</Button>
        <Button size="sm" variant="outline" onClick={onSave}>Cancel</Button>
      </div>
    </div>
  )
}

function CustomersList() {
  const { data: session } = useSession()
  const token = (session as any)?.accessToken
  const [showForm, setShowForm] = useState(false)
  const { data: customers = [], isLoading, refetch } = useQuery({
    queryKey: ['customers'],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/customers`, { headers: { Authorization: `Bearer ${token}` } })
      return res.json()
    },
    enabled: !!token,
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold">Customers</h1><p className="text-sm text-muted-foreground">Manage your customer list</p></div>
        <Button onClick={() => setShowForm(true)}><Plus className="h-4 w-4 mr-1" />New Customer</Button>
      </div>
      {showForm && <CustomerForm onSave={() => { setShowForm(false); refetch() }} />}
      <div className="border rounded-lg bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead><tr className="border-b bg-gray-50">{['Name', 'GSTIN', 'Email', 'State', 'Credit Limit', 'Terms'].map(h => <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground">{h}</th>)}</tr></thead>
          <tbody>
            {isLoading ? <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Loading...</td></tr>
              : customers.length === 0 ? <tr><td colSpan={6}><EmptyState title="No customers yet" /></td></tr>
              : customers.map((c: any) => (
                <tr key={c.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3 font-mono text-xs">{c.gstin || '—'}</td>
                  <td className="px-4 py-3 text-muted-foreground">{c.email || '—'}</td>
                  <td className="px-4 py-3">{c.state || '—'}</td>
                  <td className="px-4 py-3">{formatIndianCurrency(c.creditLimit)}</td>
                  <td className="px-4 py-3">{c.paymentTermsDays}d</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function CustomersPage() {
  return <QueryProvider><CustomersList /></QueryProvider>
}
