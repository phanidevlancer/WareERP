'use client'
import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { 
  Plus, 
  Search, 
  Package, 
  AlertTriangle, 
  DollarSign, 
  Tags,
  Filter,
  Download,
  Printer,
  Edit2,
  MoreVertical,
  TrendingUp,
  ArrowRight
} from 'lucide-react'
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

  // Calculate some dummy stats based on items
  const totalItems = items.length || 0
  // Fake stats for visual parity
  const lowStock = 42
  const totalValuation = "$4.2M"
  const categories = 156

  return (
    <div className="space-y-6 pb-20">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground mb-1">Inventory Items</h1>
          <p className="text-sm text-muted-foreground">Manage and track all warehouse inventory units globally.</p>
        </div>
        <Link 
          href="/inventory/items/new"
          className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium px-4 py-2 rounded-md flex items-center gap-2 h-9 transition-colors shadow-sm text-sm"
        >
          <Plus className="h-4 w-4" />
          New Item
        </Link>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* KPI 1 */}
        <div className="bg-card border border-border rounded-xl p-5 flex flex-col gap-3 relative overflow-hidden group shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-300">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <Package className="w-12 h-12 text-primary" />
          </div>
          <div className="flex justify-between items-start">
            <span className="label-caps text-muted-foreground">TOTAL ITEMS</span>
            <div className="bg-indigo-100 text-indigo-700 rounded p-1.5 flex items-center justify-center">
              <Package className="h-4 w-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold text-foreground">{totalItems > 0 ? totalItems : '12,458'}</div>
            <div className="flex items-center gap-1 mt-1 text-emerald-600">
              <TrendingUp className="h-3.5 w-3.5" />
              <span className="text-[13px] font-medium">+2.4% from last month</span>
            </div>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-card border border-border rounded-xl p-5 flex flex-col gap-3 relative overflow-hidden group shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-300">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <AlertTriangle className="w-12 h-12 text-amber-600" />
          </div>
          <div className="flex justify-between items-start">
            <span className="label-caps text-muted-foreground">LOW STOCK</span>
            <div className="bg-amber-100 text-amber-700 rounded p-1.5 flex items-center justify-center">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold text-foreground">{lowStock}</div>
            <div className="flex items-center gap-1 mt-1 text-muted-foreground">
              <ArrowRight className="h-3.5 w-3.5" />
              <span className="text-[13px] font-medium">Requires immediate attention</span>
            </div>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-card border border-border rounded-xl p-5 flex flex-col gap-3 relative overflow-hidden group shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-300">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <DollarSign className="w-12 h-12 text-emerald-600" />
          </div>
          <div className="flex justify-between items-start">
            <span className="label-caps text-muted-foreground">TOTAL VALUATION</span>
            <div className="bg-emerald-100 text-emerald-700 rounded p-1.5 flex items-center justify-center">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold text-foreground">{totalValuation}</div>
            <div className="flex items-center gap-1 mt-1 text-emerald-600">
              <TrendingUp className="h-3.5 w-3.5" />
              <span className="text-[13px] font-medium">+0.8% from last month</span>
            </div>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-card border border-border rounded-xl p-5 flex flex-col gap-3 relative overflow-hidden group shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-300">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <Tags className="w-12 h-12 text-purple-600" />
          </div>
          <div className="flex justify-between items-start">
            <span className="label-caps text-muted-foreground">CATEGORIES</span>
            <div className="bg-purple-100 text-purple-700 rounded p-1.5 flex items-center justify-center">
              <Tags className="h-4 w-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold text-foreground">{categories}</div>
            <div className="flex items-center gap-1 mt-1 text-muted-foreground">
              <ArrowRight className="h-3.5 w-3.5" />
              <span className="text-[13px] font-medium">Across 5 warehouses</span>
            </div>
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-card border border-border rounded-xl flex flex-col shadow-sm">
        {/* Table Controls */}
        <div className="p-4 border-b border-border flex flex-col sm:flex-row justify-between items-center gap-4 bg-muted/20">
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <div className="relative max-w-xs w-full sm:w-auto">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search items..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 pr-4 py-1.5 w-full border border-border rounded-md text-sm bg-background focus:border-primary focus:ring-1 focus:ring-primary outline-none h-9 transition-colors"
              />
            </div>
            <select className="appearance-none px-3 py-1.5 border border-border rounded-md text-sm bg-background focus:border-primary focus:ring-1 focus:ring-primary outline-none h-9 min-w-[140px] cursor-pointer">
              <option>All Categories</option>
              <option>Electronics</option>
              <option>Hardware</option>
              <option>Office Supplies</option>
            </select>
            <button className="h-9 px-3 border border-border rounded-md text-sm text-muted-foreground hover:bg-muted flex items-center gap-2 transition-colors bg-background">
              <Filter className="h-4 w-4" />
              More Filters
            </button>
          </div>
          <div className="w-full sm:w-auto flex items-center justify-end gap-3 text-muted-foreground">
            <button className="hover:text-foreground transition-colors"><Download className="h-5 w-5" /></button>
            <button className="hover:text-foreground transition-colors"><Printer className="h-5 w-5" /></button>
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-muted/30 border-b border-border">
                <th className="py-3 px-5 label-caps text-muted-foreground whitespace-nowrap">SKU</th>
                <th className="py-3 px-5 label-caps text-muted-foreground whitespace-nowrap w-1/3">NAME</th>
                <th className="py-3 px-5 label-caps text-muted-foreground whitespace-nowrap">UOM</th>
                <th className="py-3 px-5 label-caps text-muted-foreground whitespace-nowrap">HSN CODE</th>
                <th className="py-3 px-5 label-caps text-muted-foreground whitespace-nowrap text-right">GST %</th>
                <th className="py-3 px-5 label-caps text-muted-foreground whitespace-nowrap text-center">VALUATION</th>
                <th className="py-3 px-5 label-caps text-muted-foreground whitespace-nowrap text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50 text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-muted-foreground">Loading items...</td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <Package className="h-10 w-10 text-muted-foreground mb-3 opacity-20" />
                      <p className="text-base font-medium text-foreground">No items found</p>
                      <p className="text-sm text-muted-foreground mt-1 mb-4">Add your first product to get started</p>
                      <Link 
                        href="/inventory/items/new"
                        className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium px-4 py-2 rounded-md text-sm transition-colors"
                      >
                        New Item
                      </Link>
                    </div>
                  </td>
                </tr>
              ) : (
                items.map((item: any, i: number) => {
                  // Fake status for visual demo
                  const statusRaw = i % 3 === 0 ? 'LOW STOCK' : i % 5 === 0 ? 'OUT OF STOCK' : 'IN STOCK'
                  const statusClasses = 
                    statusRaw === 'IN STOCK' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                    statusRaw === 'LOW STOCK' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                    'bg-red-50 text-red-700 border-red-200'

                  return (
                    <tr 
                      key={item.id} 
                      className="hover:bg-muted/30 transition-colors group cursor-pointer"
                      onClick={() => router.push(`/inventory/items/${item.id}`)}
                    >
                      <td className="py-3 px-5 text-primary font-medium">{item.sku}</td>
                      <td className="py-3 px-5">
                        <div className="font-medium text-foreground">{item.name}</div>
                        <div className="text-muted-foreground text-[12px] mt-0.5 truncate max-w-[300px]">
                          {item.description || 'No description available'}
                        </div>
                      </td>
                      <td className="py-3 px-5 text-muted-foreground">{item.uom}</td>
                      <td className="py-3 px-5 font-mono text-muted-foreground">{item.hsnCode}</td>
                      <td className="py-3 px-5 text-right font-medium">{item.gstRate}%</td>
                      <td className="py-3 px-5 text-center">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold tracking-wider border ${statusClasses}`}>
                          {item.valuationMethod === 'FIFO' ? 'FIFO' : 'WT. AVG'}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right text-muted-foreground">
                        <div className="flex items-center justify-end gap-1">
                          <button 
                            className="p-1.5 hover:text-primary hover:bg-muted rounded transition-colors"
                            onClick={(e) => { e.stopPropagation(); router.push(`/inventory/items/${item.id}/edit`); }}
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button 
                            className="p-1.5 hover:text-primary hover:bg-muted rounded transition-colors"
                            onClick={(e) => { e.stopPropagation(); }}
                          >
                            <MoreVertical className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {items.length > 0 && (
          <div className="p-4 border-t border-border flex items-center justify-between bg-muted/10">
            <div className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">1</span> to <span className="font-medium text-foreground">{items.length}</span> of <span className="font-medium text-foreground">{items.length}</span> results
            </div>
            <div className="flex items-center gap-1">
              <button className="p-1 border border-border rounded text-muted-foreground hover:bg-muted disabled:opacity-50 transition-colors" disabled>
                <ArrowRight className="h-4 w-4 rotate-180" />
              </button>
              <button className="w-7 h-7 flex items-center justify-center border border-primary bg-primary text-primary-foreground rounded text-sm font-medium">1</button>
              <button className="p-1 border border-border rounded text-muted-foreground hover:bg-muted transition-colors">
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function ItemsPage() {
  return <QueryProvider><ItemsContent /></QueryProvider>
}
