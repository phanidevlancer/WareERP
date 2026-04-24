'use client'
import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { QueryProvider } from '@/components/providers/query-provider'
import { EmptyState } from '@/components/shared/empty-state'
import { ChevronDown, ChevronRight, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { useQueryClient } from '@tanstack/react-query'

function LocationsPage() {
  const { data: session } = useSession()
  const token = (session as any)?.accessToken
  const qc = useQueryClient()
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [addingBin, setAddingBin] = useState<string | null>(null)
  const [binForm, setBinForm] = useState({ zone: '', rack: '', bin: '' })

  const { data: warehouses = [], isLoading } = useQuery({
    queryKey: ['warehouses'],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/warehouses`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      return res.json()
    },
    enabled: !!token,
  })

  const { data: binsMap = {} } = useQuery({
    queryKey: ['all-bins', warehouses.map((w: any) => w.id).join(',')],
    queryFn: async () => {
      const map: Record<string, any[]> = {}
      for (const wh of warehouses) {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/warehouses/${wh.id}/bins`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        map[wh.id] = await res.json()
      }
      return map
    },
    enabled: !!token && warehouses.length > 0,
  })

  async function addBin(warehouseId: string) {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/warehouses/${warehouseId}/bins`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(binForm),
    })
    if (res.ok) {
      toast.success('Bin location added')
      setBinForm({ zone: '', rack: '', bin: '' })
      setAddingBin(null)
      qc.invalidateQueries({ queryKey: ['all-bins'] })
    } else {
      toast.error('Failed to add bin')
    }
  }

  if (isLoading) return <div className="p-4 text-muted-foreground">Loading warehouses...</div>

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Warehouse Locations</h1>
        <p className="text-sm text-muted-foreground">Zones, racks and bin locations per warehouse</p>
      </div>

      {warehouses.length === 0 ? (
        <EmptyState title="No warehouses" description="Add a warehouse first from Settings" />
      ) : (
        warehouses.map((wh: any) => {
          const bins = binsMap[wh.id] || []
          const isOpen = expanded[wh.id]
          return (
            <div key={wh.id} className="border rounded-lg bg-white overflow-hidden">
              <button
                className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50 text-left"
                onClick={() => setExpanded(p => ({ ...p, [wh.id]: !p[wh.id] }))}
              >
                <div className="flex items-center gap-2">
                  {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  <span className="font-medium">{wh.name}</span>
                  <span className="text-xs text-muted-foreground ml-1">({bins.length} bins)</span>
                </div>
                <span className="text-xs text-muted-foreground">{wh.state}</span>
              </button>

              {isOpen && (
                <div className="border-t px-4 pb-4">
                  <table className="w-full text-sm mt-3">
                    <thead>
                      <tr className="border-b">
                        {['Zone', 'Rack', 'Bin', 'Status'].map(h => (
                          <th key={h} className="pb-2 text-left font-medium text-muted-foreground pr-4">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {bins.length === 0 ? (
                        <tr><td colSpan={4} className="py-4 text-muted-foreground text-xs">No bins defined yet.</td></tr>
                      ) : (
                        bins.map((b: any) => (
                          <tr key={b.id} className="border-b last:border-0">
                            <td className="py-2 pr-4 font-medium">{b.zone}</td>
                            <td className="py-2 pr-4">{b.rack || '—'}</td>
                            <td className="py-2 pr-4">{b.bin || '—'}</td>
                            <td className="py-2">
                              <span className={`text-xs font-medium px-2 py-0.5 rounded ${b.isActive === 'false' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                {b.isActive === 'false' ? 'Inactive' : 'Active'}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>

                  {addingBin === wh.id ? (
                    <div className="flex gap-2 mt-3 items-end">
                      <div>
                        <label className="text-xs text-muted-foreground">Zone *</label>
                        <Input className="w-20 mt-1" value={binForm.zone} onChange={e => setBinForm(p => ({ ...p, zone: e.target.value }))} placeholder="A" />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Rack</label>
                        <Input className="w-20 mt-1" value={binForm.rack} onChange={e => setBinForm(p => ({ ...p, rack: e.target.value }))} placeholder="R1" />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Bin</label>
                        <Input className="w-20 mt-1" value={binForm.bin} onChange={e => setBinForm(p => ({ ...p, bin: e.target.value }))} placeholder="B1" />
                      </div>
                      <Button size="sm" onClick={() => addBin(wh.id)} disabled={!binForm.zone}>Add</Button>
                      <Button size="sm" variant="ghost" onClick={() => setAddingBin(null)}>Cancel</Button>
                    </div>
                  ) : (
                    <Button size="sm" variant="outline" className="mt-3" onClick={() => setAddingBin(wh.id)}>
                      <Plus className="h-3 w-3 mr-1" /> Add Bin
                    </Button>
                  )}
                </div>
              )}
            </div>
          )
        })
      )}
    </div>
  )
}

export default function WarehouseLocationsPage() {
  return <QueryProvider><LocationsPage /></QueryProvider>
}
