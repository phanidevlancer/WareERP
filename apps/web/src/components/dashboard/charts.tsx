'use client'
import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'

const STATUS_COLORS: Record<string, string> = {
  DRAFT: '#94a3b8',
  CONFIRMED: '#60a5fa',
  PICKING: '#f59e0b',
  PACKED: '#8b5cf6',
  DISPATCHED: '#10b981',
  DELIVERED: '#059669',
  CANCELLED: '#ef4444',
}

function formatINR(val: number) {
  if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`
  if (val >= 1000) return `₹${(val / 1000).toFixed(0)}K`
  return `₹${val}`
}

function CustomTooltipINR({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border rounded-lg shadow-sm px-3 py-2 text-xs">
      <p className="font-medium text-gray-700 mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} style={{ color: p.color }}>
          {p.name}: {p.dataKey.includes('revenue') || p.dataKey.includes('Tax') || p.dataKey.includes('value') || p.dataKey.includes('taxable')
            ? formatINR(p.value)
            : p.value}
        </p>
      ))}
    </div>
  )
}

export function DashboardCharts() {
  const { data: session } = useSession()
  const token = (session as any)?.accessToken
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!token) return
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/dashboard/charts`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.ok ? r.json() : null)
      .then(d => { setData(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [token])

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[1, 2, 3, 4].map(i => (
          <Card key={i}>
            <CardContent className="h-64 flex items-center justify-center text-muted-foreground text-sm">
              Loading chart...
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (!data) return null

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Revenue Trend */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Revenue Trend (Last 90 days)</CardTitle>
        </CardHeader>
        <CardContent>
          {data.revenueByWeek.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No dispatched orders yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={data.revenueByWeek} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="week" tick={{ fontSize: 10 }} />
                <YAxis tickFormatter={formatINR} tick={{ fontSize: 10 }} width={48} />
                <Tooltip content={<CustomTooltipINR />} />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#10b981" fill="url(#revenueGrad)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Order Status Mix */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Order Status Mix (Last 90 days)</CardTitle>
        </CardHeader>
        <CardContent>
          {data.orderStatusMix.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No orders yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={data.orderStatusMix}
                  dataKey="count"
                  nameKey="status"
                  cx="40%"
                  cy="50%"
                  outerRadius={75}
                  label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {data.orderStatusMix.map((entry: any) => (
                    <Cell key={entry.status} fill={STATUS_COLORS[entry.status] ?? '#94a3b8'} />
                  ))}
                </Pie>
                <Tooltip formatter={(val, name) => [val, name]} />
                <Legend layout="vertical" align="right" verticalAlign="middle" iconSize={10} iconType="circle"
                  formatter={(value) => <span style={{ fontSize: 11 }}>{value}</span>} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Top Moving Items */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Top 5 Items by Outbound Qty (90 days)</CardTitle>
        </CardHeader>
        <CardContent>
          {data.topItems.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No stock movements yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={data.topItems} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} width={90} />
                <Tooltip content={<CustomTooltipINR />} />
                <Bar dataKey="qty" name="Qty Out" fill="#6366f1" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* GST Liability Trend */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">GST Output Tax (Last 6 months)</CardTitle>
        </CardHeader>
        <CardContent>
          {data.gstByMonth.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No invoices yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={data.gstByMonth} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                <YAxis tickFormatter={formatINR} tick={{ fontSize: 10 }} width={48} />
                <Tooltip content={<CustomTooltipINR />} />
                <Bar dataKey="taxable" name="Taxable" fill="#bfdbfe" radius={[2, 2, 0, 0]} />
                <Bar dataKey="outputTax" name="Output Tax" fill="#3b82f6" radius={[2, 2, 0, 0]} />
                <Legend iconSize={10} iconType="circle" formatter={(value) => <span style={{ fontSize: 11 }}>{value}</span>} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
