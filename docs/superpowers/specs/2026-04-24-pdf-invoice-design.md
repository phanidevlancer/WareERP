# PDF Invoice Download — Design Spec

**Date:** 2026-04-24
**PRD Reference:** §4.2 — Proforma Invoice, Tax Invoice, Credit/Debit Note (GST)
**Status:** Approved

---

## Overview

Server-side GST Tax Invoice PDF generation for WareSmart ERP. A new Fastify endpoint generates a branded, GST Rule 46-compliant PDF using `pdfmake` and streams it to the browser. Download buttons are added to the Invoice List page and the SO Detail page.

---

## Scope

**In scope:**
- `GET /invoices/:id/pdf` — Fastify endpoint streaming a PDF
- Branded PDF layout: company header, buyer/seller details, line items table, GST breakdown, amount in words, IRN placeholder, QR placeholder, copy labels
- `downloadInvoicePdf()` shared helper in the web app
- Download button on `/sales/invoices` (per-row)
- Download button on `/sales/orders/:id` (after dispatch, next to invoice section)

**Out of scope:**
- Actual IRN generation (separate e-Invoice feature)
- QR code generation (depends on IRN)
- Email delivery of PDF
- Credit/Debit Note PDF (future)
- Proforma Invoice PDF (future)

---

## Architecture

### Backend

**New file:** `apps/api/src/routes/invoices.ts`
**New file:** `apps/api/src/lib/pdf/invoice.ts`
**Package:** `pdfmake` installed in `apps/api`

#### Route registration

Registered in `apps/api/src/index.ts`:
```ts
await app.register(invoiceRoutes, { prefix: '/invoices' })
```

Covered by the existing `onRequest` JWT hook — no auth changes needed.

#### Endpoint

```
GET /invoices/:id/pdf
```

**Handler steps:**
1. Fetch `invoices` row by `id` — 404 if not found
2. Fetch all `invoiceLineItems` for that invoice
3. Fetch `salesOrders` row via `invoice.soId` (SO number)
4. Fetch `customers` row via `salesOrder.customerId` (buyer details)
5. Fetch `organizations` row via `user.orgId` (seller details)
6. Call `buildInvoicePdf(data)` → returns pdfmake `TDocumentDefinitions`
7. Generate PDF buffer via `pdfmake.createPdf(docDef).getBuffer()`
8. Reply with:
   - `Content-Type: application/pdf`
   - `Content-Disposition: attachment; filename="INV-{invoiceNumber}.pdf"`
   - PDF buffer as body

#### PDF builder module

`apps/api/src/lib/pdf/invoice.ts` exports:
```ts
export function buildInvoicePdf(data: InvoicePdfData): TDocumentDefinitions
```

`InvoicePdfData` type:
```ts
{
  invoice: Invoice
  lineItems: InvoiceLineItem[]
  soNumber: string
  seller: { name: string; gstin: string; pan: string; address: string; state: string }
  buyer: { name: string; gstin?: string; address?: string; state?: string }
}
```

Isolated from HTTP — testable independently.

---

### PDF Document Layout

GST Rule 46 compliant. Top-to-bottom structure:

```
┌─────────────────────────────────────────────────────┐
│  [WARESMART BLUE HEADER BAR — #1e3a5f background]   │
│  WareSmart ERP (white, bold)    TAX INVOICE (right) │
│  GSTIN: XX  PAN: XX             Original for Buyer  │
├────────────────────────┬────────────────────────────┤
│ BILL FROM              │ BILL TO                    │
│ Org name               │ Customer name              │
│ Address                │ GSTIN (if present)         │
│ State, GSTIN           │ Address, State             │
├────────────────────────┴────────────────────────────┤
│ Invoice No: INV-XXXX        Date: DD/MM/YYYY        │
│ SO Number:  SO-XXXX         IRN: [value or pending] │
├─────┬────────────┬───────┬─────┬──────┬─────┬───────┤
│  #  │ Description│  HSN  │ Qty │ Rate │Taxbl│ Total │
├─────┴────────────┴───────┴─────┴──────┴─────┴───────┤
│                   [line items rows]                 │
├─────────────────────────────────────────────────────┤
│  GST BREAKDOWN (intra-state: CGST+SGST, inter: IGST)│
│                          Taxable:    ₹X,XX,XXX      │
│                          CGST X%:   ₹XX,XXX         │
│                          SGST X%:   ₹XX,XXX         │
│                     ─────────────────────────────   │
│                          Grand Total: ₹X,XX,XXX     │
├─────────────────────────────────────────────────────┤
│ Amount in Words: Rupees One Lakh Twenty Thousand... │
├─────────────────────────────────────────────────────┤
│ IRN: [64-char value] OR                             │
│      "Pending — e-Invoice not yet registered" (grey)│
│ [QR CODE PLACEHOLDER — grey box, labelled]          │
├─────────────────────────────────────────────────────┤
│ Original for Buyer  |  Duplicate for Transporter    │
├─────────────────────────────────────────────────────┤
│ "This is a computer generated invoice"              │
│ WareSmart ERP  •  Generated: DD/MM/YYYY HH:MM IST  │
└─────────────────────────────────────────────────────┘
```

**GST logic:**
- `sellerState === buyerState` → show CGST + SGST columns/rows
- `sellerState !== buyerState` → show IGST column/row only
- Matches what the API already stores in `invoices.cgst / sgst / igst`

**Amount in words:**
- Computed server-side in the PDF builder
- Format: "Rupees [X] and [Y] Paise Only"
- Handles lakhs/crores (Indian numbering)

**IRN field:**
- If `invoice.irn` is set: show the value in monospace
- If null: show "Pending — e-Invoice not yet registered" in grey italics

**QR code:**
- Grey bordered rectangle placeholder (40×40pt)
- Label: "QR Code (e-Invoice)" centred below
- No actual QR generation — hooks ready for future IRN feature

**Copy labels:**
- Row at bottom: "Original for Buyer" | "Duplicate for Transporter"
- Separated by a vertical line

**Filename:** `INV-{invoiceNumber}.pdf`

---

### Frontend

#### Shared helper

**New file:** `apps/web/src/lib/download-pdf.ts`

```ts
export async function downloadInvoicePdf(
  invoiceId: string,
  token: string,
  invoiceNumber: string
): Promise<void>
```

Steps:
1. `fetch(`${NEXT_PUBLIC_API_URL}/invoices/${invoiceId}/pdf`, { headers: { Authorization: `Bearer ${token}` } })`
2. Check `res.ok` — throw on error
3. `res.blob()` → `URL.createObjectURL(blob)`
4. Create `<a>` with `download="INV-{invoiceNumber}.pdf"`, click, `revokeObjectURL`

#### Invoice List page (`/sales/invoices`)

- Add `Download` column header (last column)
- Each row: `<Button variant="ghost" size="sm">` with `Download` icon (`lucide-react`)
- `onClick`: call `downloadInvoicePdf`, show loading state on button, toast error on failure
- Loading state: spinner replaces icon, button disabled

#### SO Detail page (`/sales/orders/:id`)

- Invoice section already rendered after dispatch
- Add "Download Invoice PDF" button next to invoice number
- Same loading/error pattern as invoice list

---

## Error Handling

| Scenario | Behaviour |
|---|---|
| Invoice not found | API returns 404 → toast "Invoice not found" |
| PDF generation error | API returns 500 → toast "Failed to generate PDF" |
| Network error | `fetch` rejects → toast "Network error — try again" |
| Invoice exists but no SO/customer | PDF renders with "—" for missing fields, does not fail |

---

## Dependencies

| Package | Location | Purpose |
|---|---|---|
| `pdfmake` | `apps/api` | PDF generation |
| `@types/pdfmake` | `apps/api` (devDep) | TypeScript types |

No new frontend dependencies.

---

## Files Touched

### New files
- `apps/api/src/routes/invoices.ts` — Fastify route
- `apps/api/src/lib/pdf/invoice.ts` — pdfmake document builder
- `apps/web/src/lib/download-pdf.ts` — browser download helper

### Modified files
- `apps/api/src/index.ts` — register invoiceRoutes
- `apps/api/package.json` — add pdfmake dependency
- `apps/web/src/app/(dashboard)/sales/invoices/page.tsx` — add download button per row
- `apps/web/src/app/(dashboard)/sales/orders/[id]/page.tsx` — add download button after dispatch

---

## Acceptance Criteria

- [ ] `GET /invoices/:id/pdf` returns `application/pdf` with correct filename
- [ ] PDF contains all GST Rule 46 mandatory fields: seller GSTIN, buyer GSTIN, HSN codes, tax amounts, invoice number, date
- [ ] Intra-state invoices show CGST + SGST; inter-state show IGST
- [ ] IRN field shows value if present, placeholder text if null
- [ ] QR code placeholder renders without error
- [ ] Amount in words is correct for amounts up to ₹99,99,999
- [ ] Download button on invoice list triggers file download
- [ ] Download button on SO detail visible only after dispatch
- [ ] Loading state shown during generation
- [ ] Toast error shown on failure
- [ ] 401 returned if request is unauthenticated
