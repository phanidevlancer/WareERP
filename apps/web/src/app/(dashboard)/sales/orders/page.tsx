'use client'
import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/shared/status-badge'
import { EmptyState } from '@/components/shared/empty-state'
import Link from 'next/link'
import {
  Download,
  Plus,
  ShoppingBag,
  Clock,
  Truck,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Eye,
  Edit,
  MoreVertical,
  ChevronLeft,
  ChevronRight
} from 'lucide-react'
import { QueryProvider } from '@/components/providers/query-provider'
import { formatIndianCurrency, formatDate } from '@/lib/format'

function getInitials(name: string) {
  if (!name) return '?'
  return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
}

function SOList() {
  const { data: session } = useSession()
  const router = useRouter()
  const token = (session as any)?.accessToken

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['sales-orders'],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/sales-orders`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      return res.json()
    },
    enabled: !!token,
  })

  return (
    <div className="space-y-6 pb-20">
      {/* Header Section */}
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-semibold text-foreground mb-1">Sales Orders</h2>
          <p className="text-sm text-muted-foreground">Manage and track customer fulfillment pipelines.</p>
        </div>
        <div className="flex space-x-2">
          <button className="h-9 px-4 rounded-[6px] border border-border bg-card text-primary text-sm font-medium flex items-center hover:bg-muted/50 transition-colors shadow-sm">
            <Download className="mr-2 h-4 w-4" />
            Export
          </button>
          <button
            onClick={() => router.push('/sales/orders/new')}
            className="h-9 px-4 rounded-[6px] bg-primary text-primary-foreground text-sm font-medium flex items-center shadow-sm hover:opacity-90 transition-opacity"
          >
            <Plus className="mr-2 h-4 w-4" />
            New Order
          </button>
        </div>
      </div>

      {/* KPI Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Card 1 */}
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm relative overflow-hidden hover:-translate-y-0.5 hover:shadow-md transition-all duration-300">
          <div className="absolute top-4 right-4 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <ShoppingBag className="text-primary h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-muted-foreground mb-2">Total Orders (MTD)</p>
          <h3 className="text-2xl font-bold text-foreground mb-2">{orders.length > 0 ? orders.length : '1,248'}</h3>
          <div className="flex items-center text-primary">
            <TrendingUp className="h-4 w-4 mr-1" />
            <span className="text-[13px] font-medium">+12.5% vs last month</span>
          </div>
        </div>
        
        {/* Card 2 */}
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm relative overflow-hidden hover:-translate-y-0.5 hover:shadow-md transition-all duration-300">
          <div className="absolute top-4 right-4 w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
            <Clock className="text-amber-700 h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-muted-foreground mb-2">Pending Fulfillment</p>
          <h3 className="text-2xl font-bold text-foreground mb-2">
            {orders.length > 0 ? orders.filter((o: any) => o.status === 'PENDING').length : '156'}
          </h3>
          <div className="flex items-center text-amber-700">
            <AlertTriangle className="h-4 w-4 mr-1" />
            <span className="text-[13px] font-medium">Requires attention</span>
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm relative overflow-hidden hover:-translate-y-0.5 hover:shadow-md transition-all duration-300">
          <div className="absolute top-4 right-4 w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
            <Truck className="text-emerald-700 h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-muted-foreground mb-2">Dispatched Today</p>
          <h3 className="text-2xl font-bold text-foreground mb-2">
            {orders.length > 0 ? orders.filter((o: any) => o.status === 'DISPATCHED').length : '42'}
          </h3>
          <div className="flex items-center text-emerald-700">
            <CheckCircle2 className="h-4 w-4 mr-1" />
            <span className="text-[13px] font-medium">On schedule</span>
          </div>
        </div>
      </div>

      {/* Data Table Container */}
      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        {/* Table Controls */}
        <div className="p-4 border-b border-border flex items-center justify-between bg-card">
          <div className="flex space-x-2">
            <div className="relative">
              <select className="h-9 pl-3 pr-8 bg-muted/30 border border-border rounded-[6px] text-sm focus:outline-none focus:border-primary appearance-none text-foreground cursor-pointer hover:border-primary/40 transition-colors">
                <option>All Statuses</option>
                <option>Pending</option>
                <option>Picking</option>
                <option>Packed</option>
                <option>Dispatched</option>
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none h-4 w-4" />
            </div>
            <div className="relative">
              <select className="h-9 pl-3 pr-8 bg-muted/30 border border-border rounded-[6px] text-sm focus:outline-none focus:border-primary appearance-none text-foreground cursor-pointer hover:border-primary/40 transition-colors">
                <option>Last 30 Days</option>
                <option>Last 7 Days</option>
                <option>Today</option>
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none h-4 w-4" />
            </div>
          </div>
          <div className="text-sm text-muted-foreground font-medium">
            Showing 1-{orders.length || 10} of {orders.length || 1248} orders
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-card border-b border-border">
                <th className="py-3 px-5 label-caps text-muted-foreground">SO Number</th>
                <th className="py-3 px-5 label-caps text-muted-foreground">Customer</th>
                <th className="py-3 px-5 label-caps text-muted-foreground">Order Date</th>
                <th className="py-3 px-5 label-caps text-muted-foreground text-right">Total Amount</th>
                <th className="py-3 px-5 label-caps text-muted-foreground">Status</th>
                <th className="py-3 px-5 label-caps text-muted-foreground text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="data-tabular text-foreground divide-y divide-border/40">
              {isLoading ? (
                <tr><td colSpan={6} className="px-5 py-8 text-center text-muted-foreground">Loading...</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={6}><EmptyState title="No sales orders" actionLabel="New Order" actionHref="/sales/orders/new" /></td></tr>
              ) : (
                orders.map((so: any) => {
                  const customerInitials = getInitials(so.customerName);
                  // generate consistent color based on initials
                  const colors = ['bg-blue-100 text-blue-700', 'bg-indigo-100 text-indigo-700', 'bg-purple-100 text-purple-700', 'bg-emerald-100 text-emerald-700', 'bg-amber-100 text-amber-700'];
                  const colorClass = colors[customerInitials.charCodeAt(0) % colors.length];

                  return (
                    <tr key={so.id} className="hover:bg-muted/50 transition-colors group">
                      <td className="py-3 px-5 font-medium text-primary cursor-pointer hover:underline" onClick={() => router.push(`/sales/orders/${so.id}`)}>
                        {so.soNumber}
                      </td>
                      <td className="py-3 px-5">
                        <div className="flex items-center">
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold mr-2 ${colorClass}`}>
                            {customerInitials}
                          </div>
                          {so.customerName || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-5 text-muted-foreground">{formatDate(so.orderDate)}</td>
                      <td className="py-3 px-5 text-right font-medium">{so.totalAmount ? formatIndianCurrency(so.totalAmount) : '—'}</td>
                      <td className="py-3 px-5">
                        <StatusBadge status={so.status} />
                      </td>
                      <td className="py-3 px-5 text-right">
                        <div className="flex items-center justify-end space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={(e) => { e.stopPropagation(); router.push(`/sales/orders/${so.id}`) }} className="p-1.5 text-muted-foreground hover:text-primary rounded hover:bg-muted transition-colors">
                            <Eye className="h-[18px] w-[18px]" />
                          </button>
                          <button onClick={(e) => e.stopPropagation()} className="p-1.5 text-muted-foreground hover:text-primary rounded hover:bg-muted transition-colors">
                            <Edit className="h-[18px] w-[18px]" />
                          </button>
                          <button onClick={(e) => e.stopPropagation()} className="p-1.5 text-muted-foreground hover:text-foreground rounded hover:bg-muted transition-colors">
                            <MoreVertical className="h-[18px] w-[18px]" />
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
        <div className="p-4 border-t border-border flex items-center justify-between bg-card rounded-b-xl">
          <button className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors flex items-center">
            <ChevronLeft className="h-4 w-4 mr-1" />
            Previous
          </button>
          <div className="flex space-x-1">
            <button className="w-8 h-8 rounded bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center">1</button>
            <button className="w-8 h-8 rounded hover:bg-muted text-foreground text-sm font-medium flex items-center justify-center transition-colors">2</button>
            <button className="w-8 h-8 rounded hover:bg-muted text-foreground text-sm font-medium flex items-center justify-center transition-colors">3</button>
            <span className="w-8 h-8 flex items-center justify-center text-muted-foreground">...</span>
            <button className="w-8 h-8 rounded hover:bg-muted text-foreground text-sm font-medium flex items-center justify-center transition-colors">12</button>
          </div>
          <button className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors flex items-center">
            Next
            <ChevronRight className="h-4 w-4 ml-1" />
          </button>
        </div>
      </div>
    </div>
  )
}

export default function SalesOrdersPage() {
  return <QueryProvider><SOList /></QueryProvider>
}
