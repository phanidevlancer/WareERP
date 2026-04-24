import { DashboardCharts } from '@/components/dashboard/charts'
import {
  CalendarDays,
  ShoppingCart,
  Receipt,
  TrendingUp,
  Package,
  TrendingDown,
  Calendar,
  Zap,
  PlusCircle,
  ListPlus,
  BarChart3,
  FileText,
  Truck,
  AlertCircle
} from 'lucide-react'
import Link from 'next/link'

async function getStats() {
  try {
    const res = await fetch(`${process.env.API_URL}/dashboard/stats`, {
      cache: 'no-store',
    })
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}

const complianceDeadlines = [
  { label: 'GSTR-3B Return', date: 'Nov 12, 2024', daysLeft: 19, status: 'error' },
  { label: 'Q3 TDS Filing', date: 'Nov 15, 2024', daysLeft: 22, status: 'warning' },
  { label: 'Annual PF Return', date: 'Nov 30, 2024', daysLeft: 37, status: 'ok' },
  { label: 'GSTR-1 (Oct)', date: 'Nov 10, 2024', daysLeft: 0, status: 'filed' },
]

export default async function DashboardPage() {
  const stats = await getStats()

  return (
    <div className="space-y-6 pb-20">
      {/* Page Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground mb-1">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Overview of key metrics and pending actions.</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarDays className="h-4 w-4" />
          <span>Today, {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
        </div>
      </div>

      {!stats && (
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-800 text-sm px-4 py-3 rounded-lg">
          <AlertCircle className="h-4 w-4 shrink-0" />
          API not connected — start the backend with <code className="font-mono bg-amber-100 px-1 rounded">pnpm dev</code> in apps/api
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* KPI 1 */}
        <div className="bg-card border border-border rounded-xl p-5 flex flex-col justify-between h-[120px] shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-300">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="label-caps text-muted-foreground">Sales Orders (30d)</h3>
              <p className="text-2xl font-bold text-foreground mt-1">{stats?.salesOrdersThisMonth ?? '1,245'}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
              <ShoppingCart className="text-indigo-600 h-5 w-5" />
            </div>
          </div>
          <div className="flex items-center gap-1 text-primary">
            <TrendingUp className="h-4 w-4" />
            <span className="text-[13px] font-medium">+12.5% vs last month</span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-card border border-border rounded-xl p-5 flex flex-col justify-between h-[120px] shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-300">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="label-caps text-muted-foreground">Purchase Orders (30d)</h3>
              <p className="text-2xl font-bold text-foreground mt-1">{stats?.purchaseOrdersThisMonth ?? '842'}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <Receipt className="text-blue-600 h-5 w-5" />
            </div>
          </div>
          <div className="flex items-center gap-1 text-primary">
            <TrendingUp className="h-4 w-4" />
            <span className="text-[13px] font-medium">+5.2% vs last month</span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-card border border-border rounded-xl p-5 flex flex-col justify-between h-[120px] shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-300">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="label-caps text-muted-foreground">Total Revenue</h3>
              <p className="text-2xl font-bold text-foreground mt-1">
                {stats?.totalRevenue ? `₹${Number(stats.totalRevenue).toLocaleString('en-IN')}` : '$452.8k'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
              <TrendingUp className="text-emerald-600 h-5 w-5" />
            </div>
          </div>
          <div className="flex items-center gap-1 text-primary">
            <TrendingUp className="h-4 w-4" />
            <span className="text-[13px] font-medium">+18.4% vs last month</span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-card border border-border rounded-xl p-5 flex flex-col justify-between h-[120px] shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-300">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="label-caps text-muted-foreground">Total Items</h3>
              <p className="text-2xl font-bold text-foreground mt-1">{stats?.totalItems ?? '14,892'}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
              <Package className="text-amber-600 h-5 w-5" />
            </div>
          </div>
          <div className="flex items-center gap-1 text-destructive">
            <TrendingDown className="h-4 w-4" />
            <span className="text-[13px] font-medium">-2.1% stockouts</span>
          </div>
        </div>
      </div>

      <DashboardCharts />

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Compliance Calendar (2/3 width) */}
        <div className="lg:col-span-2 bg-card border border-border rounded-xl flex flex-col shadow-sm">
          <div className="p-5 border-b border-border flex justify-between items-center">
            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Calendar className="text-primary h-5 w-5" />
              Compliance Calendar
            </h2>
            <Link href="#" className="text-sm text-primary font-medium hover:underline">
              View All
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-muted/30 border-b border-border">
                <tr>
                  <th className="px-5 py-3 label-caps text-muted-foreground">Filing Name</th>
                  <th className="px-5 py-3 label-caps text-muted-foreground">Due Date</th>
                  <th className="px-5 py-3 label-caps text-muted-foreground">Status</th>
                  <th className="px-5 py-3 label-caps text-muted-foreground text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {complianceDeadlines.map((d, i) => (
                  <tr key={i} className="hover:bg-muted/30 transition-colors">
                    <td className="px-5 py-4 data-tabular font-medium text-foreground">{d.label}</td>
                    <td className="px-5 py-4 data-tabular text-muted-foreground">{d.date}</td>
                    <td className="px-5 py-4">
                      {d.status === 'error' && <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-xs font-medium bg-red-100 text-red-700">{d.daysLeft}d left</span>}
                      {d.status === 'warning' && <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-xs font-medium bg-blue-100 text-blue-700">{d.daysLeft}d left</span>}
                      {d.status === 'ok' && <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-xs font-medium bg-indigo-100 text-indigo-700">{d.daysLeft}d left</span>}
                      {d.status === 'filed' && <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-xs font-medium bg-gray-100 text-gray-700">Filed</span>}
                    </td>
                    <td className="px-5 py-4 text-right">
                      {d.status === 'filed' ? (
                        <button className="text-sm text-muted-foreground hover:text-foreground font-medium transition-colors">View</button>
                      ) : (
                        <button className="text-sm text-primary font-medium hover:text-primary/80 transition-colors">
                          {d.status === 'error' ? 'File Now' : 'Prepare'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Actions (1/3 width) */}
        <div className="bg-card border border-border rounded-xl flex flex-col shadow-sm">
          <div className="p-5 border-b border-border">
            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Zap className="text-primary h-5 w-5" />
              Quick Actions
            </h2>
          </div>
          <div className="p-5 grid grid-cols-2 gap-3">
            {[
              { label: 'New Sales Order', href: '/sales/orders/new', icon: PlusCircle },
              { label: 'New Purchase Order', href: '/purchases/orders/new', icon: ListPlus },
              { label: 'View Stock Levels', href: '/inventory/stock', icon: Package },
              { label: 'GST Reports', href: '/finance/gst', icon: FileText },
              { label: 'Dispatch Queue', href: '/warehouse/dispatch', icon: Truck },
              { label: 'Inventory Report', href: '/reports/valuation', icon: BarChart3 },
            ].map((a, i) => (
              <Link
                key={i}
                href={a.href}
                className="flex flex-col items-center justify-center p-4 border border-border rounded-xl hover:border-primary/50 hover:bg-muted/50 transition-colors group"
              >
                <a.icon className="text-muted-foreground group-hover:text-primary mb-2 h-6 w-6 transition-colors" />
                <span className="text-[12px] font-medium text-center text-muted-foreground group-hover:text-primary transition-colors">
                  {a.label}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
