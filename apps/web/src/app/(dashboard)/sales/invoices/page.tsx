'use client'
import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/shared/status-badge'
import { EmptyState } from '@/components/shared/empty-state'
import { QueryProvider } from '@/components/providers/query-provider'
import { formatIndianCurrency, formatDate } from '@/lib/format'
import { Download, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { downloadInvoicePdf } from '@/lib/download-pdf'
import { toast } from 'sonner'

function InvoicesList() {
  const { data: session } = useSession()
  const router = useRouter()
  const token = (session as any)?.accessToken
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  // Fetch dispatched SOs and their invoices
  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ['invoices'],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/sales-orders`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const orders = await res.json()
      const dispatched = orders.filter((so: any) => ['DISPATCHED', 'DELIVERED'].includes(so.status))
      const invList: any[] = []
      for (const so of dispatched) {
        const invRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/sales-orders/${so.id}/invoice`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (invRes.ok) {
          const inv = await invRes.json()
          if (inv) invList.push({ ...inv, soNumber: so.soNumber, customerName: so.customerName })
        }
      }
      return invList
    },
    enabled: !!token,
  })

  async function handleDownload(inv: any) {
    setDownloadingId(inv.id)
    try {
      await downloadInvoicePdf(inv.id, token, inv.invoiceNumber)
      toast.success(`Invoice ${inv.invoiceNumber} downloaded`)
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to download invoice')
    } finally {
      setDownloadingId(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Sales Invoices</h1>
          <p className="text-sm text-muted-foreground">GST tax invoices generated on dispatch</p>
        </div>
      </div>

      <div className="border rounded-lg bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              {['Invoice No.', 'SO Number', 'Customer', 'Type', 'Taxable', 'Tax', 'Total', 'Date', 'Status', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={10} className="px-4 py-8 text-center text-muted-foreground">Loading...</td></tr>
            ) : invoices.length === 0 ? (
              <tr><td colSpan={10}><EmptyState title="No invoices yet" description="Invoices are auto-generated when a Sales Order is dispatched" /></td></tr>
            ) : (
              invoices.map((inv: any) => (
                <tr key={inv.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs font-medium">{inv.invoiceNumber}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{inv.soNumber}</td>
                  <td className="px-4 py-3">{inv.customerName || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded ${inv.invoiceType === 'IGST' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                      {inv.invoiceType || 'GST'}
                    </span>
                  </td>
                  <td className="px-4 py-3">{formatIndianCurrency(inv.taxableAmount)}</td>
                  <td className="px-4 py-3">{formatIndianCurrency(inv.totalTax)}</td>
                  <td className="px-4 py-3 font-medium">{formatIndianCurrency(inv.totalAmount)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(inv.createdAt)}</td>
                  <td className="px-4 py-3"><StatusBadge status={inv.status || 'ISSUED'} /></td>
                  <td className="px-4 py-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={downloadingId === inv.id}
                      onClick={() => handleDownload(inv)}
                    >
                      {downloadingId === inv.id
                        ? <Loader2 className="h-4 w-4 animate-spin" />
                        : <Download className="h-4 w-4" />}
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {invoices.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-700">
          <strong>GSTR-1 Tip:</strong> All invoices above are auto-populated in the GST Summary report under Finance → GST Returns.
        </div>
      )}
    </div>
  )
}

export default function InvoicesPage() {
  return <QueryProvider><InvoicesList /></QueryProvider>
}
