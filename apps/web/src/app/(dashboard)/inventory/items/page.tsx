'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { StatusBadge } from '@/components/shared/status-badge'
import { EmptyState } from '@/components/shared/empty-state'
import Link from 'next/link'
import { Plus, Search } from 'lucide-react'
import { QueryProvider } from '@/components/providers/query-provider'

function ItemsContent() {
  const { data: session } = useSession()
  const router = useRouter()
  const [search, setSearch] = useState('')
  const token = (session as any)?.accessToken

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['items', search],
    queryFn: async () => {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/items?search=${encodeURIComponent(search)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      return res.json()
    },
    enabled: !!token,
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Items</h1>
          <p className="text-sm text-muted-foreground">Manage your product catalog</p>
        </div>
        <Button asChild>
          <Link href="/inventory/items/new"><Plus className="h-4 w-4 mr-1" />New Item</Link>
        </Button>
      </div>

      <div className="relative max-w-xs">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search items..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="border rounded-lg bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              {['SKU', 'Name', 'UoM', 'HSN Code', 'GST %', 'Valuation'].map(h => (
                <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Loading...</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={6}><EmptyState title="No items yet" description="Add your first product to get started" actionLabel="New Item" actionHref="/inventory/items/new" /></td></tr>
            ) : items.map((item: any) => (
              <tr
                key={item.id}
                className="border-b last:border-0 hover:bg-gray-50 cursor-pointer"
                onClick={() => router.push(`/inventory/items/${item.id}`)}
              >
                <td className="px-4 py-3 font-mono text-xs">{item.sku}</td>
                <td className="px-4 py-3 font-medium">{item.name}</td>
                <td className="px-4 py-3 text-muted-foreground">{item.uom}</td>
                <td className="px-4 py-3 font-mono text-xs">{item.hsnCode}</td>
                <td className="px-4 py-3">{item.gstRate}%</td>
                <td className="px-4 py-3">
                  <Badge variant="outline" className="text-xs">{item.valuationMethod === 'FIFO' ? 'FIFO' : 'WA'}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length > 0 && (
          <div className="px-4 py-2 border-t text-xs text-muted-foreground">{items.length} items</div>
        )}
      </div>
    </div>
  )
}

export default function ItemsPage() {
  return <QueryProvider><ItemsContent /></QueryProvider>
}
