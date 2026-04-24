import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Receipt, ShoppingCart, TrendingUp, Package, AlertCircle } from 'lucide-react'
import { DashboardCharts } from '@/components/dashboard/charts'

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
  { label: 'GSTR-1 Filing', date: '11 May 2026', daysLeft: 19, status: 'warning' },
  { label: 'GSTR-3B Filing', date: '20 May 2026', daysLeft: 28, status: 'ok' },
  { label: 'TDS Deposit (194C)', date: '7 May 2026', daysLeft: 15, status: 'warning' },
  { label: 'TDS Return Q4', date: '31 May 2026', daysLeft: 39, status: 'ok' },
  { label: 'SEBI Quarterly Results', date: '30 May 2026', daysLeft: 38, status: 'ok' },
]

export default async function DashboardPage() {
  const stats = await getStats()

  const kpis = [
    {
      title: 'Sales Orders (30d)',
      value: stats?.salesOrdersThisMonth ?? '—',
      icon: Receipt,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      title: 'Purchase Orders (30d)',
      value: stats?.purchaseOrdersThisMonth ?? '—',
      icon: ShoppingCart,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
    },
    {
      title: 'Total Revenue',
      value: stats?.totalRevenue
        ? `₹${Number(stats.totalRevenue).toLocaleString('en-IN')}`
        : '₹0',
      icon: TrendingUp,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      title: 'Total Items',
      value: stats?.totalItems ?? '—',
      icon: Package,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Welcome to WareSmart ERP</p>
      </div>

      {!stats && (
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-800 text-sm px-4 py-3 rounded-lg">
          <AlertCircle className="h-4 w-4 shrink-0" />
          API not connected — start the backend with <code className="font-mono bg-amber-100 px-1 rounded">pnpm dev</code> in apps/api
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(kpi => (
          <Card key={kpi.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{kpi.title}</CardTitle>
              <div className={`${kpi.bg} p-2 rounded-lg`}>
                <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{kpi.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <DashboardCharts />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Compliance Calendar</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              {complianceDeadlines.map(d => (
                <div key={d.label} className="flex items-center justify-between py-2 border-b last:border-0">
                  <span className="text-sm">{d.label}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">{d.date}</span>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                      d.status === 'warning'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-green-100 text-green-700'
                    }`}>
                      {d.daysLeft}d left
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            {[
              { label: 'New Sales Order', href: '/sales/orders/new' },
              { label: 'New Purchase Order', href: '/purchases/orders/new' },
              { label: 'View Stock Levels', href: '/inventory/stock' },
              { label: 'GST Reports', href: '/finance/gst' },
              { label: 'Dispatch Queue', href: '/warehouse/dispatch' },
              { label: 'Inventory Report', href: '/reports/valuation' },
            ].map(a => (
              <a
                key={a.href}
                href={a.href}
                className="text-sm text-center border rounded-lg py-2 px-3 hover:bg-accent transition-colors"
              >
                {a.label}
              </a>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
