import { FastifyInstance } from 'fastify'
import { db } from '../db/index.js'
import {
  invoices, invoiceLineItems, salesOrders, customers, organizations,
} from '../db/schema/index.js'
import { eq } from 'drizzle-orm'
import { buildInvoicePdf } from '../lib/pdf/invoice.js'

// pdfmake's server-side Printer class — @types/pdfmake covers the browser build only
// so we declare the shape we need and load via require
// eslint-disable-next-line @typescript-eslint/no-var-requires
const PdfPrinter = require('pdfmake/js/Printer').default as new (
  fonts: Record<string, unknown>,
) => {
  createPdfKitDocument(docDef: unknown): NodeJS.EventEmitter & { end(): void }
}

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

    const invoice = await db.query.invoices.findFirst({ where: eq(invoices.id, id) })
    if (!invoice) return reply.status(404).send({ error: 'Invoice not found' })

    const lineItems = await db.query.invoiceLineItems.findMany({
      where: eq(invoiceLineItems.invoiceId, invoice.id),
    })

    const so = invoice.soId
      ? await db.query.salesOrders.findFirst({ where: eq(salesOrders.id, invoice.soId) })
      : null

    const customer = so
      ? await db.query.customers.findFirst({ where: eq(customers.id, so.customerId) })
      : null

    const org = await db.query.organizations.findFirst({
      where: eq(organizations.id, requestUser.orgId),
    })

    const docDef = buildInvoicePdf({
      invoice: {
        ...invoice,
        cgst: invoice.cgst ?? '0',
        sgst: invoice.sgst ?? '0',
        igst: invoice.igst ?? '0',
      },
      lineItems: lineItems.map(li => ({
        ...li,
        cgst: li.cgst ?? '0',
        sgst: li.sgst ?? '0',
        igst: li.igst ?? '0',
      })),
      soNumber: so?.soNumber ?? '—',
      seller: {
        name: org?.name ?? 'WareSmart ERP',
        gstin: invoice.gstinSeller,
        pan: org?.pan ?? '—',
        address: org?.address ?? '—',
        state: invoice.sellerState,
      },
      buyer: {
        name: customer?.name ?? '—',
        gstin: customer?.gstin,
        address: customer?.address,
        state: customer?.state,
      },
    })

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

    reply
      .header('Content-Type', 'application/pdf')
      .header('Content-Disposition', `attachment; filename="INV-${invoice.invoiceNumber}.pdf"`)
      .header('Content-Length', pdfBuffer.length)
      .send(pdfBuffer)
  })
}
