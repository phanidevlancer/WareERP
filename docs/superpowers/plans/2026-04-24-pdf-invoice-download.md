# PDF Invoice Download Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a `GET /invoices/:id/pdf` Fastify endpoint that generates a branded, GST Rule 46-compliant Tax Invoice PDF using pdfmake, and wire up download buttons on the Invoice List and SO Detail pages.

**Architecture:** pdfmake runs server-side in `apps/api`. A pure builder function (`buildInvoicePdf`) assembles the document definition from typed data, keeping it isolated from HTTP. The frontend uses a shared `downloadInvoicePdf()` helper that fetches the PDF blob and triggers a browser download.

**Tech Stack:** pdfmake (server-side PDF), Fastify (API), Next.js 15 App Router (frontend), TanStack Query, next-auth session tokens, sonner toasts, lucide-react icons.

---

## File Map

| File | Status | Responsibility |
|---|---|---|
| `apps/api/src/lib/pdf/invoice.ts` | **Create** | Pure pdfmake document builder — no HTTP |
| `apps/api/src/routes/invoices.ts` | **Create** | Fastify route: fetch data, call builder, stream PDF |
| `apps/api/src/index.ts` | **Modify** | Register `invoiceRoutes` at `/invoices` |
| `apps/api/package.json` | **Modify** | Add `pdfmake` dependency |
| `apps/web/src/lib/download-pdf.ts` | **Create** | Browser blob download helper |
| `apps/web/src/app/(dashboard)/sales/invoices/page.tsx` | **Modify** | Add per-row download button |
| `apps/web/src/app/(dashboard)/sales/orders/[id]/page.tsx` | **Modify** | Add download button after dispatch |

---

## Task 1: Install pdfmake in the API

**Files:**
- Modify: `apps/api/package.json`

- [ ] **Step 1: Install pdfmake**

Run from repo root:
```bash
cd apps/api && pnpm add pdfmake && pnpm add -D @types/pdfmake
```

Expected output: pdfmake and @types/pdfmake added to `apps/api/package.json` dependencies/devDependencies.

- [ ] **Step 2: Verify TypeScript can find pdfmake types**

```bash
cd apps/api && npx tsc --noEmit 2>&1 | head -5
```

Expected: no errors about pdfmake (only existing pre-existing errors if any).

- [ ] **Step 3: Commit**

```bash
git add apps/api/package.json pnpm-lock.yaml
git commit -m "chore: add pdfmake to api dependencies"
```

---

## Task 2: Build the PDF document builder module

**Files:**
- Create: `apps/api/src/lib/pdf/invoice.ts`

This module is pure — no DB, no HTTP. It takes typed data and returns a pdfmake `TDocumentDefinitions` object.

- [ ] **Step 1: Create the directory**

```bash
mkdir -p apps/api/src/lib/pdf
```

- [ ] **Step 2: Create `apps/api/src/lib/pdf/invoice.ts`**

```typescript
import type { TDocumentDefinitions, Content, TableCell } from 'pdfmake/interfaces'

export interface InvoicePdfData {
  invoice: {
    id: string
    invoiceNumber: string
    invoiceDate: Date | string
    gstinSeller: string
    gstinBuyer?: string | null
    sellerState: string
    buyerState?: string | null
    taxableAmount: string | number
    cgst: string | number
    sgst: string | number
    igst: string | number
    totalAmount: string | number
    irn?: string | null
    status: string
  }
  lineItems: Array<{
    description?: string | null
    hsnCode: string
    qty: string | number
    rate: string | number
    taxableValue: string | number
    gstRate: string | number
    cgst: string | number
    sgst: string | number
    igst: string | number
    total: string | number
  }>
  soNumber: string
  seller: {
    name: string
    gstin: string
    pan: string
    address: string
    state: string
  }
  buyer: {
    name: string
    gstin?: string | null
    address?: string | null
    state?: string | null
  }
}

const BRAND_BLUE = '#1e3a5f'
const LIGHT_GREY = '#f5f5f5'
const MID_GREY = '#888888'

function formatINR(amount: string | number): string {
  const n = Number(amount)
  if (isNaN(n)) return '₹0.00'
  return '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatDate(d: Date | string): string {
  const date = d instanceof Date ? d : new Date(d)
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function amountInWords(amount: string | number): string {
  const n = Math.round(Number(amount) * 100)
  if (isNaN(n) || n < 0) return 'Zero Rupees Only'
  const rupees = Math.floor(n / 100)
  const paise = n % 100

  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

  function wordify(n: number): string {
    if (n === 0) return ''
    if (n < 20) return ones[n] + ' '
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '') + ' '
    if (n < 1000) return ones[Math.floor(n / 100)] + ' Hundred ' + wordify(n % 100)
    if (n < 100000) return wordify(Math.floor(n / 1000)) + 'Thousand ' + wordify(n % 1000)
    if (n < 10000000) return wordify(Math.floor(n / 100000)) + 'Lakh ' + wordify(n % 100000)
    return wordify(Math.floor(n / 10000000)) + 'Crore ' + wordify(n % 10000000)
  }

  const rupeesWords = wordify(rupees).trim() || 'Zero'
  const paisePart = paise > 0 ? ` and ${wordify(paise).trim()} Paise` : ''
  return `Rupees ${rupeesWords}${paisePart} Only`
}

export function buildInvoicePdf(data: InvoicePdfData): TDocumentDefinitions {
  const { invoice, lineItems, soNumber, seller, buyer } = data
  const isIntraState = invoice.sellerState === (invoice.buyerState || invoice.sellerState)
  const taxable = Number(invoice.taxableAmount)
  const cgst = Number(invoice.cgst)
  const sgst = Number(invoice.sgst)
  const igst = Number(invoice.igst)
  const total = Number(invoice.totalAmount)

  // Line items table columns differ by intra/inter state
  const lineItemHeaders: TableCell[] = [
    { text: '#', style: 'tableHeader', alignment: 'center' },
    { text: 'Description', style: 'tableHeader' },
    { text: 'HSN/SAC', style: 'tableHeader', alignment: 'center' },
    { text: 'Qty', style: 'tableHeader', alignment: 'right' },
    { text: 'Rate (₹)', style: 'tableHeader', alignment: 'right' },
    { text: 'Taxable (₹)', style: 'tableHeader', alignment: 'right' },
    ...(isIntraState
      ? [
          { text: 'CGST (₹)', style: 'tableHeader', alignment: 'right' } as TableCell,
          { text: 'SGST (₹)', style: 'tableHeader', alignment: 'right' } as TableCell,
        ]
      : [{ text: 'IGST (₹)', style: 'tableHeader', alignment: 'right' } as TableCell]),
    { text: 'Total (₹)', style: 'tableHeader', alignment: 'right' },
  ]

  const lineItemRows: TableCell[][] = lineItems.map((li, i) => [
    { text: String(i + 1), alignment: 'center' },
    { text: li.description || '—' },
    { text: li.hsnCode, alignment: 'center' },
    { text: Number(li.qty).toString(), alignment: 'right' },
    { text: formatINR(li.rate), alignment: 'right' },
    { text: formatINR(li.taxableValue), alignment: 'right' },
    ...(isIntraState
      ? [
          { text: formatINR(li.cgst), alignment: 'right' } as TableCell,
          { text: formatINR(li.sgst), alignment: 'right' } as TableCell,
        ]
      : [{ text: formatINR(li.igst), alignment: 'right' } as TableCell]),
    { text: formatINR(li.total), alignment: 'right' },
  ])

  const colCount = isIntraState ? 9 : 8
  const colWidths: (string | number)[] = isIntraState
    ? [20, '*', 55, 35, 60, 65, 55, 55, 65]
    : [20, '*', 55, 35, 60, 65, 65, 65]

  // GST summary rows
  const gstRows: Content[] = isIntraState
    ? [
        { columns: [{ text: '', width: '*' }, { text: `Taxable Amount:`, width: 120, alignment: 'right' }, { text: formatINR(taxable), width: 80, alignment: 'right' }], margin: [0, 2, 0, 0] },
        { columns: [{ text: '', width: '*' }, { text: `CGST:`, width: 120, alignment: 'right' }, { text: formatINR(cgst), width: 80, alignment: 'right' }] },
        { columns: [{ text: '', width: '*' }, { text: `SGST:`, width: 120, alignment: 'right' }, { text: formatINR(sgst), width: 80, alignment: 'right' }] },
      ]
    : [
        { columns: [{ text: '', width: '*' }, { text: `Taxable Amount:`, width: 120, alignment: 'right' }, { text: formatINR(taxable), width: 80, alignment: 'right' }], margin: [0, 2, 0, 0] },
        { columns: [{ text: '', width: '*' }, { text: `IGST:`, width: 120, alignment: 'right' }, { text: formatINR(igst), width: 80, alignment: 'right' }] },
      ]

  const irnSection: Content = invoice.irn
    ? { text: `IRN: ${invoice.irn}`, font: 'Courier', fontSize: 7, margin: [0, 4, 0, 2] }
    : { text: 'IRN: Pending — e-Invoice not yet registered', color: MID_GREY, italics: true, fontSize: 8, margin: [0, 4, 0, 2] }

  const docDef: TDocumentDefinitions = {
    pageSize: 'A4',
    pageMargins: [30, 30, 30, 40],
    defaultStyle: { fontSize: 9, font: 'Helvetica' },
    styles: {
      tableHeader: { bold: true, fontSize: 8, fillColor: LIGHT_GREY },
      sectionLabel: { fontSize: 7, color: MID_GREY, bold: true },
      bold: { bold: true },
    },
    footer: (currentPage, pageCount) => ({
      columns: [
        { text: 'This is a computer generated invoice', color: MID_GREY, fontSize: 7, margin: [30, 0, 0, 0] },
        { text: `WareSmart ERP  •  Generated: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST  •  Page ${currentPage}/${pageCount}`, alignment: 'right', color: MID_GREY, fontSize: 7, margin: [0, 0, 30, 0] },
      ],
    }),
    content: [
      // ── Header bar ──────────────────────────────────────────────────
      {
        table: {
          widths: ['*', 'auto'],
          body: [[
            {
              stack: [
                { text: 'WareSmart ERP', fontSize: 16, bold: true, color: 'white' },
                { text: `GSTIN: ${seller.gstin}  |  PAN: ${seller.pan}`, fontSize: 8, color: '#c8d8e8', margin: [0, 2, 0, 0] },
              ],
              fillColor: BRAND_BLUE,
              margin: [8, 8, 8, 8],
              border: [false, false, false, false],
            },
            {
              stack: [
                { text: 'TAX INVOICE', fontSize: 14, bold: true, color: 'white', alignment: 'right' },
                { text: 'Original for Buyer', fontSize: 8, color: '#c8d8e8', alignment: 'right', margin: [0, 2, 0, 0] },
              ],
              fillColor: BRAND_BLUE,
              margin: [8, 8, 8, 8],
              border: [false, false, false, false],
            },
          ]],
        },
        layout: 'noBorders',
        margin: [0, 0, 0, 8],
      },

      // ── Bill From / Bill To ─────────────────────────────────────────
      {
        columns: [
          {
            width: '50%',
            stack: [
              { text: 'BILL FROM', style: 'sectionLabel', margin: [0, 0, 0, 3] },
              { text: seller.name, bold: true },
              { text: seller.address || '—', color: MID_GREY },
              { text: `State: ${seller.state}  |  GSTIN: ${seller.gstin}`, color: MID_GREY },
            ],
            margin: [0, 0, 8, 0],
          },
          {
            width: '50%',
            stack: [
              { text: 'BILL TO', style: 'sectionLabel', margin: [0, 0, 0, 3] },
              { text: buyer.name, bold: true },
              ...(buyer.gstin ? [{ text: `GSTIN: ${buyer.gstin}`, color: MID_GREY }] : []),
              ...(buyer.address ? [{ text: buyer.address, color: MID_GREY }] : []),
              ...(buyer.state ? [{ text: `State: ${buyer.state}`, color: MID_GREY }] : []),
            ],
          },
        ],
        margin: [0, 0, 0, 8],
      },

      // ── Invoice meta ────────────────────────────────────────────────
      {
        table: {
          widths: ['*', '*', '*', '*'],
          body: [[
            { stack: [{ text: 'Invoice No.', style: 'sectionLabel' }, { text: invoice.invoiceNumber, bold: true }] },
            { stack: [{ text: 'Invoice Date', style: 'sectionLabel' }, { text: formatDate(invoice.invoiceDate) }] },
            { stack: [{ text: 'SO Number', style: 'sectionLabel' }, { text: soNumber }] },
            { stack: [{ text: 'Status', style: 'sectionLabel' }, { text: invoice.status }] },
          ]],
        },
        layout: { hLineWidth: () => 0.5, vLineWidth: () => 0, hLineColor: () => '#e2e8f0', paddingLeft: () => 6, paddingRight: () => 6, paddingTop: () => 4, paddingBottom: () => 4, fillColor: (i) => i === 0 ? LIGHT_GREY : null },
        margin: [0, 0, 0, 8],
      },

      // ── Line items table ────────────────────────────────────────────
      { text: 'LINE ITEMS', style: 'sectionLabel', margin: [0, 0, 0, 3] },
      {
        table: {
          headerRows: 1,
          widths: colWidths,
          body: [lineItemHeaders, ...lineItemRows],
        },
        layout: {
          hLineWidth: (i) => i === 0 || i === 1 ? 1 : 0.5,
          vLineWidth: () => 0,
          hLineColor: () => '#e2e8f0',
          paddingLeft: () => 4,
          paddingRight: () => 4,
          paddingTop: () => 3,
          paddingBottom: () => 3,
          fillColor: (i) => i === 0 ? LIGHT_GREY : i % 2 === 0 ? '#fafafa' : null,
        },
        margin: [0, 0, 0, 0],
      },

      // ── GST summary ─────────────────────────────────────────────────
      { canvas: [{ type: 'line', x1: 0, y1: 4, x2: 535, y2: 4, lineWidth: 0.5, lineColor: '#e2e8f0' }] },
      ...gstRows,
      {
        columns: [
          { text: '', width: '*' },
          {
            table: {
              widths: [120, 80],
              body: [[
                { text: 'GRAND TOTAL', bold: true, alignment: 'right', border: [false, true, false, false] },
                { text: formatINR(total), bold: true, alignment: 'right', border: [false, true, false, false] },
              ]],
            },
            layout: { hLineColor: () => BRAND_BLUE, hLineWidth: (i) => i === 0 ? 1 : 0, vLineWidth: () => 0, paddingLeft: () => 4, paddingRight: () => 0, paddingTop: () => 4, paddingBottom: () => 2 },
          },
        ],
        margin: [0, 2, 0, 6],
      },

      // ── Amount in words ─────────────────────────────────────────────
      {
        fillColor: LIGHT_GREY,
        table: {
          widths: ['*'],
          body: [[{ text: `Amount in Words: ${amountInWords(total)}`, italics: true, fontSize: 8, margin: [6, 4, 6, 4], border: [false, false, false, false] }]],
        },
        layout: 'noBorders',
        margin: [0, 0, 0, 8],
      },

      // ── IRN + QR placeholder ────────────────────────────────────────
      irnSection,
      {
        columns: [
          {
            stack: [
              {
                canvas: [{ type: 'rect', x: 0, y: 0, w: 60, h: 60, lineWidth: 1, lineColor: '#cccccc', color: '#f8f8f8' }],
              },
              { text: 'QR Code\n(e-Invoice)', alignment: 'center', color: MID_GREY, fontSize: 7, margin: [0, 2, 0, 0] },
            ],
            width: 70,
          },
          {
            text: 'QR code will be populated once e-Invoice IRN is registered with the NIC IRP portal.',
            color: MID_GREY,
            fontSize: 7,
            italics: true,
            margin: [8, 20, 0, 0],
          },
        ],
        margin: [0, 0, 0, 8],
      },

      // ── Copy labels ─────────────────────────────────────────────────
      { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 535, y2: 0, lineWidth: 0.5, lineColor: '#e2e8f0' }], margin: [0, 0, 0, 4] },
      {
        columns: [
          { text: 'Original for Buyer', alignment: 'center', bold: true, fontSize: 8 },
          { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 0, y2: 12, lineWidth: 0.5, lineColor: '#cccccc' }], width: 1 },
          { text: 'Duplicate for Transporter', alignment: 'center', bold: true, fontSize: 8 },
          { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 0, y2: 12, lineWidth: 0.5, lineColor: '#cccccc' }], width: 1 },
          { text: 'Triplicate for Supplier', alignment: 'center', bold: true, fontSize: 8 },
        ],
        margin: [0, 0, 0, 0],
      },
    ],
  }

  return docDef
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
cd /Users/phanindradurga/Desktop/WorkSpace/Nextjs/ERP && npx tsc --project apps/api/tsconfig.json --noEmit 2>&1 | grep "pdf/invoice"
```

Expected: no output (no errors in the new file).

- [ ] **Step 4: Commit**

```bash
git add apps/api/src/lib/pdf/invoice.ts
git commit -m "feat: add pdfmake invoice document builder"
```

---

## Task 3: Create the Fastify invoice route

**Files:**
- Create: `apps/api/src/routes/invoices.ts`
- Modify: `apps/api/src/index.ts`

- [ ] **Step 1: Create `apps/api/src/routes/invoices.ts`**

```typescript
import { FastifyInstance } from 'fastify'
import PdfPrinter from 'pdfmake'
import { db } from '../db/index.js'
import {
  invoices, invoiceLineItems, salesOrders, customers, organizations, users,
} from '../db/schema/index.js'
import { eq } from 'drizzle-orm'
import { buildInvoicePdf } from '../lib/pdf/invoice.js'

// pdfmake requires font descriptors — use built-in virtual filesystem fonts
const fonts = {
  Helvetica: {
    normal: 'Helvetica',
    bold: 'Helvetica-Bold',
    italics: 'Helvetica-Oblique',
    bolditalics: 'Helvetica-BoldOblique',
  },
  Courier: {
    normal: 'Courier',
    bold: 'Courier-Bold',
    italics: 'Courier-Oblique',
    bolditalics: 'Courier-BoldOblique',
  },
}

export async function invoiceRoutes(app: FastifyInstance) {
  app.get('/:id/pdf', async (request, reply) => {
    const { id } = request.params as { id: string }
    const requestUser = request.user as { id: string; orgId: string }

    // 1. Fetch invoice
    const invoice = await db.query.invoices.findFirst({ where: eq(invoices.id, id) })
    if (!invoice) return reply.status(404).send({ error: 'Invoice not found' })

    // 2. Fetch line items
    const lineItems = await db.query.invoiceLineItems.findMany({
      where: eq(invoiceLineItems.invoiceId, invoice.id),
    })

    // 3. Fetch SO for soNumber
    const so = invoice.soId
      ? await db.query.salesOrders.findFirst({ where: eq(salesOrders.id, invoice.soId) })
      : null

    // 4. Fetch customer (buyer)
    const customer = so
      ? await db.query.customers.findFirst({ where: eq(customers.id, so.customerId) })
      : null

    // 5. Fetch org (seller) via requesting user's orgId
    const org = await db.query.organizations.findFirst({
      where: eq(organizations.id, requestUser.orgId),
    })

    const sellerName = org?.name ?? 'WareSmart ERP'
    const sellerGstin = invoice.gstinSeller
    const sellerPan = org?.pan ?? '—'
    const sellerAddress = org?.address ?? '—'

    // 6. Build PDF document definition
    const docDef = buildInvoicePdf({
      invoice,
      lineItems,
      soNumber: so?.soNumber ?? '—',
      seller: {
        name: sellerName,
        gstin: sellerGstin,
        pan: sellerPan,
        address: sellerAddress,
        state: invoice.sellerState,
      },
      buyer: {
        name: customer?.name ?? '—',
        gstin: customer?.gstin,
        address: customer?.address,
        state: customer?.state,
      },
    })

    // 7. Generate PDF buffer
    const printer = new PdfPrinter(fonts)
    const pdfDoc = printer.createPdfKitDocument(docDef)
    const chunks: Buffer[] = []

    await new Promise<void>((resolve, reject) => {
      pdfDoc.on('data', (chunk: Buffer) => chunks.push(chunk))
      pdfDoc.on('end', resolve)
      pdfDoc.on('error', reject)
      pdfDoc.end()
    })

    const pdfBuffer = Buffer.concat(chunks)
    const filename = `INV-${invoice.invoiceNumber}.pdf`

    // 8. Stream response
    reply
      .header('Content-Type', 'application/pdf')
      .header('Content-Disposition', `attachment; filename="${filename}"`)
      .header('Content-Length', pdfBuffer.length)
      .send(pdfBuffer)
  })
}
```

- [ ] **Step 2: Register the route in `apps/api/src/index.ts`**

Add the import at the top with the other route imports:
```typescript
import { invoiceRoutes } from './routes/invoices.js'
```

Add the registration after the existing route registrations (before the `/health` route):
```typescript
await app.register(invoiceRoutes, { prefix: '/invoices' })
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
cd /Users/phanindradurga/Desktop/WorkSpace/Nextjs/ERP && npx tsc --project apps/api/tsconfig.json --noEmit 2>&1 | grep -v "^$"
```

Expected: no new errors.

- [ ] **Step 4: Commit**

```bash
git add apps/api/src/routes/invoices.ts apps/api/src/index.ts
git commit -m "feat: add GET /invoices/:id/pdf endpoint"
```

---

## Task 4: Create the frontend download helper

**Files:**
- Create: `apps/web/src/lib/download-pdf.ts`

- [ ] **Step 1: Check existing lib files for patterns**

```bash
ls apps/web/src/lib/
```

- [ ] **Step 2: Create `apps/web/src/lib/download-pdf.ts`**

```typescript
export async function downloadInvoicePdf(
  invoiceId: string,
  token: string,
  invoiceNumber: string,
): Promise<void> {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/invoices/${invoiceId}/pdf`,
    { headers: { Authorization: `Bearer ${token}` } },
  )

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body?.error ?? `Failed to generate PDF (${res.status})`)
  }

  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `INV-${invoiceNumber}.pdf`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
cd /Users/phanindradurga/Desktop/WorkSpace/Nextjs/ERP && npx tsc --project apps/web/tsconfig.json --noEmit 2>&1 | grep "download-pdf"
```

Expected: no output.

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/lib/download-pdf.ts
git commit -m "feat: add downloadInvoicePdf browser helper"
```

---

## Task 5: Add download button to the Invoice List page

**Files:**
- Modify: `apps/web/src/app/(dashboard)/sales/invoices/page.tsx`

The current page fetches invoices but has no download action. We add:
- A `Download` column header
- Per-row download button with loading state
- Error toast on failure

- [ ] **Step 1: Update `apps/web/src/app/(dashboard)/sales/invoices/page.tsx`**

Replace the entire file content with:

```typescript
'use client'
import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/shared/status-badge'
import { EmptyState } from '@/components/shared/empty-state'
import { QueryProvider } from '@/components/providers/query-provider'
import { formatIndianCurrency, formatDate } from '@/lib/format'
import { downloadInvoicePdf } from '@/lib/download-pdf'
import { toast } from 'sonner'
import { Download, Loader2 } from 'lucide-react'

function InvoicesList() {
  const { data: session } = useSession()
  const router = useRouter()
  const token = (session as any)?.accessToken
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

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
      toast.error(e.message ?? 'Failed to download invoice')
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
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd /Users/phanindradurga/Desktop/WorkSpace/Nextjs/ERP && npx tsc --project apps/web/tsconfig.json --noEmit 2>&1 | grep "invoices/page"
```

Expected: no output.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/sales/invoices/page.tsx
git commit -m "feat: add PDF download button to invoice list"
```

---

## Task 6: Add download button to the SO Detail page

**Files:**
- Modify: `apps/web/src/app/(dashboard)/sales/orders/[id]/page.tsx`

The SO detail page shows a "View Invoice" button when status is DISPATCHED. We need to:
1. Fetch the invoice data for the SO when dispatched
2. Add a "Download Invoice PDF" button alongside "View Invoice"

- [ ] **Step 1: Update `apps/web/src/app/(dashboard)/sales/orders/[id]/page.tsx`**

Add the following imports at the top (after existing imports):
```typescript
import { downloadInvoicePdf } from '@/lib/download-pdf'
import { toast } from 'sonner'
import { Download, Loader2 } from 'lucide-react'
```

Add a state variable for download loading (after the existing `useState` declarations):
```typescript
const [downloadingPdf, setDownloadingPdf] = useState(false)
```

Add a query to fetch the invoice when the SO is dispatched (after the existing `so` query):
```typescript
const { data: invoice } = useQuery({
  queryKey: ['so-invoice', id],
  queryFn: async () => {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/sales-orders/${id}/invoice`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) return null
    return res.json()
  },
  enabled: !!token && !!id && (so?.status === 'DISPATCHED' || so?.status === 'DELIVERED'),
})
```

Add a download handler function (after existing mutation declarations, before the `if (isLoading)` guard):
```typescript
async function handleDownloadPdf() {
  if (!invoice) return
  setDownloadingPdf(true)
  try {
    await downloadInvoicePdf(invoice.id, token, invoice.invoiceNumber)
    toast.success(`Invoice ${invoice.invoiceNumber} downloaded`)
  } catch (e: any) {
    toast.error(e.message ?? 'Failed to download invoice')
  } finally {
    setDownloadingPdf(false)
  }
}
```

Replace the existing dispatched-status button block:
```typescript
// BEFORE:
{so.status === 'DISPATCHED' && (
  <Button variant="outline" onClick={() => router.push(`/sales/invoices?soId=${id}`)}>View Invoice</Button>
)}

// AFTER:
{(so.status === 'DISPATCHED' || so.status === 'DELIVERED') && (
  <>
    <Button variant="outline" onClick={() => router.push(`/sales/invoices?soId=${id}`)}>View Invoice</Button>
    {invoice && (
      <Button variant="outline" disabled={downloadingPdf} onClick={handleDownloadPdf}>
        {downloadingPdf ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Download className="h-4 w-4 mr-1" />}
        Download PDF
      </Button>
    )}
  </>
)}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd /Users/phanindradurga/Desktop/WorkSpace/Nextjs/ERP && npx tsc --project apps/web/tsconfig.json --noEmit 2>&1 | grep "orders/\[id\]"
```

Expected: no output.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/sales/orders/\[id\]/page.tsx
git commit -m "feat: add Download Invoice PDF button to SO detail page"
```

---

## Task 7: Smoke test end-to-end

- [ ] **Step 1: Start the dev servers**

```bash
cd /Users/phanindradurga/Desktop/WorkSpace/Nextjs/ERP && pnpm dev
```

- [ ] **Step 2: Test the PDF endpoint directly**

Get a valid invoice ID from the database:
```bash
cd apps/api && pnpm db:studio
# Or: psql and run: SELECT id, invoice_number FROM invoices LIMIT 1;
```

Then test with curl (replace TOKEN and INVOICE_ID):
```bash
curl -H "Authorization: Bearer TOKEN" \
  http://localhost:3001/invoices/INVOICE_ID/pdf \
  --output test-invoice.pdf
```

Expected: `test-invoice.pdf` created, file size > 5KB.

- [ ] **Step 3: Open the PDF and verify**

```bash
open test-invoice.pdf
```

Verify visually:
- Blue header bar with "WareSmart ERP" and "TAX INVOICE"
- BILL FROM and BILL TO sections populated
- Line items table with HSN codes
- GST breakdown (CGST+SGST or IGST)
- Amount in words
- IRN placeholder text (grey italics)
- QR code grey placeholder box
- Copy labels at bottom
- Footer with generation timestamp

- [ ] **Step 4: Test from the UI**

1. Login at http://localhost:3000 as `admin@waresmart.com / admin123`
2. Go to Sales → Invoices
3. Click the download icon on any invoice row
4. Verify: loading spinner appears, PDF downloads, success toast shown
5. Go to Sales → Orders → click any DISPATCHED order
6. Verify: "Download PDF" button visible next to "View Invoice"
7. Click "Download PDF" — verify PDF downloads

- [ ] **Step 5: Test error handling**

```bash
curl -H "Authorization: Bearer TOKEN" \
  http://localhost:3001/invoices/00000000-0000-0000-0000-000000000000/pdf
```

Expected: `{"error":"Invoice not found"}` with HTTP 404.

- [ ] **Step 6: Final commit**

```bash
git add -p  # review any remaining unstaged changes
git commit -m "feat: PDF invoice download — server-side pdfmake generation

- GET /invoices/:id/pdf streams branded GST Tax Invoice PDF
- GST Rule 46 compliant: seller/buyer details, HSN codes, tax breakdown
- CGST+SGST (intra-state) or IGST (inter-state) auto-selected
- Amount in words in Indian numbering (lakhs/crores)
- IRN placeholder, QR code placeholder, copy labels
- Download button on Invoice List and SO Detail pages
- Loading state and error toasts on both touchpoints

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"
```

---

## Acceptance Criteria Checklist

- [ ] `GET /invoices/:id/pdf` returns `Content-Type: application/pdf`
- [ ] Filename is `INV-{invoiceNumber}.pdf`
- [ ] PDF contains seller GSTIN, buyer GSTIN, HSN codes, tax amounts, invoice number, date
- [ ] Intra-state (same sellerState/buyerState) shows CGST + SGST rows
- [ ] Inter-state (different states) shows IGST row only
- [ ] IRN field shows actual value if `invoice.irn` is set
- [ ] IRN field shows grey italic placeholder if `invoice.irn` is null
- [ ] QR code grey placeholder box renders
- [ ] Amount in words correct for amounts up to ₹99,99,999
- [ ] Download button on `/sales/invoices` triggers file download
- [ ] Download button on `/sales/orders/:id` visible only when DISPATCHED or DELIVERED
- [ ] Loading spinner shown during generation on both pages
- [ ] Success toast shown after download
- [ ] Error toast shown on failure
- [ ] Unauthenticated request returns HTTP 401
