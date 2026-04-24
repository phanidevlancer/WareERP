'use client'
import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { QueryProvider } from '@/components/providers/query-provider'
import { formatIndianCurrency, formatDate } from '@/lib/format'

function GSTSummary() {
  const { data: session } = useSession()
  const token = (session as any)?.accessToken

  const { data: gst, isLoading } = useQuery({
    queryKey: ['gst-summary'],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/reports/gst-summary`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      return res.json()
    },
    enabled: !!token,
  })

  if (isLoading) return <div className="p-4 text-muted-foreground">Loading GST data...</div>

  const invoices = gst?.invoices || []
  const totals = invoices.reduce((acc: any, inv: any) => ({
    taxable: acc.taxable + Number(inv.taxableAmount || 0),
    cgst: acc.cgst + Number(inv.cgstAmount || 0),
    sgst: acc.sgst + Number(inv.sgstAmount || 0),
    igst: acc.igst + Number(inv.igstAmount || 0),
    total: acc.total + Number(inv.totalAmount || 0),
  }), { taxable: 0, cgst: 0, sgst: 0, igst: 0, total: 0 })

  const intraState = invoices.filter((i: any) => i.invoiceType !== 'IGST')
  const interState = invoices.filter((i: any) => i.invoiceType === 'IGST')

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">GST Returns</h1>
        <p className="text-sm text-muted-foreground">GSTR-1 outward supplies summary</p>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Taxable', value: formatIndianCurrency(totals.taxable) },
          { label: 'CGST', value: formatIndianCurrency(totals.cgst), color: 'text-blue-700' },
          { label: 'SGST', value: formatIndianCurrency(totals.sgst), color: 'text-green-700' },
          { label: 'IGST', value: formatIndianCurrency(totals.igst), color: 'text-purple-700' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white border rounded-lg p-4">
            <div className="text-xs text-muted-foreground">{label}</div>
            <div className={`text-xl font-bold mt-1 ${color || ''}`}>{value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-blue-700">Intra-State (CGST + SGST) — {intraState.length} invoices</CardTitle></CardHeader>
          <CardContent>
            {intraState.length === 0 ? <p className="text-sm text-muted-foreground">No intra-state invoices</p> : (
              <table className="w-full text-xs">
                <thead><tr className="border-b">{['Invoice No.', 'Taxable', 'CGST', 'SGST', 'Total'].map(h => <th key={h} className="pb-2 text-left font-medium text-muted-foreground pr-2">{h}</th>)}</tr></thead>
                <tbody>
                  {intraState.map((inv: any) => (
                    <tr key={inv.id} className="border-b last:border-0">
                      <td className="py-1.5 pr-2 font-mono">{inv.invoiceNumber}</td>
                      <td className="py-1.5 pr-2">{formatIndianCurrency(inv.taxableAmount)}</td>
                      <td className="py-1.5 pr-2">{formatIndianCurrency(inv.cgstAmount)}</td>
                      <td className="py-1.5 pr-2">{formatIndianCurrency(inv.sgstAmount)}</td>
                      <td className="py-1.5 font-medium">{formatIndianCurrency(inv.totalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-purple-700">Inter-State (IGST) — {interState.length} invoices</CardTitle></CardHeader>
          <CardContent>
            {interState.length === 0 ? <p className="text-sm text-muted-foreground">No inter-state invoices</p> : (
              <table className="w-full text-xs">
                <thead><tr className="border-b">{['Invoice No.', 'Taxable', 'IGST', 'Total'].map(h => <th key={h} className="pb-2 text-left font-medium text-muted-foreground pr-2">{h}</th>)}</tr></thead>
                <tbody>
                  {interState.map((inv: any) => (
                    <tr key={inv.id} className="border-b last:border-0">
                      <td className="py-1.5 pr-2 font-mono">{inv.invoiceNumber}</td>
                      <td className="py-1.5 pr-2">{formatIndianCurrency(inv.taxableAmount)}</td>
                      <td className="py-1.5 pr-2">{formatIndianCurrency(inv.igstAmount)}</td>
                      <td className="py-1.5 font-medium">{formatIndianCurrency(inv.totalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">All Invoices</CardTitle></CardHeader>
        <CardContent>
          {invoices.length === 0 ? (
            <p className="text-sm text-muted-foreground">No invoices found. Dispatch a Sales Order to generate invoices.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  {['Invoice No.', 'Customer', 'Type', 'Taxable', 'CGST', 'SGST', 'IGST', 'Total', 'Date'].map(h => (
                    <th key={h} className="pb-2 text-left font-medium text-muted-foreground pr-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv: any) => (
                  <tr key={inv.id} className="border-b last:border-0">
                    <td className="py-2 pr-3 font-mono text-xs">{inv.invoiceNumber}</td>
                    <td className="py-2 pr-3">{inv.customerName || '—'}</td>
                    <td className="py-2 pr-3">
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${inv.invoiceType === 'IGST' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                        {inv.invoiceType === 'IGST' ? 'IGST' : 'CGST+SGST'}
                      </span>
                    </td>
                    <td className="py-2 pr-3">{formatIndianCurrency(inv.taxableAmount)}</td>
                    <td className="py-2 pr-3">{formatIndianCurrency(inv.cgstAmount)}</td>
                    <td className="py-2 pr-3">{formatIndianCurrency(inv.sgstAmount)}</td>
                    <td className="py-2 pr-3">{formatIndianCurrency(inv.igstAmount)}</td>
                    <td className="py-2 pr-3 font-medium">{formatIndianCurrency(inv.totalAmount)}</td>
                    <td className="py-2 text-muted-foreground text-xs">{formatDate(inv.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default function GSTPage() {
  return <QueryProvider><GSTSummary /></QueryProvider>
}
