import { FastifyInstance } from 'fastify'
import { db } from '../db/index.js'
import {
  purchaseOrders, poLineItems, goodsReceiptNotes, grnLineItems,
  stockLedgerEntries, items, vendors, warehouses
} from '../db/schema/index.js'
import { eq, desc, and } from 'drizzle-orm'
import { createPOSchema } from '@waresmart/shared'

let poCounter = 1

function generatePONumber() {
  const year = new Date().getFullYear()
  return `PO-${year}-${String(poCounter++).padStart(3, '0')}`
}

function generateGRNNumber() {
  const year = new Date().getFullYear()
  return `GRN-${year}-${String(Date.now()).slice(-4)}`
}

export async function purchaseOrderRoutes(app: FastifyInstance) {
  // Initialize counter from DB
  app.addHook('onReady', async () => {
    const [latest] = await db.select().from(purchaseOrders).orderBy(desc(purchaseOrders.createdAt)).limit(1)
    if (latest) {
      const num = parseInt(latest.poNumber.split('-')[2] || '0')
      if (!isNaN(num)) poCounter = num + 1
    }
  })

  app.get('/', async (request) => {
    const { status } = request.query as { status?: string }
    const query = db.select({
      id: purchaseOrders.id,
      poNumber: purchaseOrders.poNumber,
      status: purchaseOrders.status,
      totalAmount: purchaseOrders.totalAmount,
      expectedDeliveryDate: purchaseOrders.expectedDeliveryDate,
      createdAt: purchaseOrders.createdAt,
      vendorName: vendors.name,
      warehouseName: warehouses.name,
    }).from(purchaseOrders)
      .leftJoin(vendors, eq(purchaseOrders.vendorId, vendors.id))
      .leftJoin(warehouses, eq(purchaseOrders.warehouseId, warehouses.id))
      .orderBy(desc(purchaseOrders.createdAt))

    return query
  })

  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const po = await db.query.purchaseOrders.findFirst({ where: eq(purchaseOrders.id, id) })
    if (!po) return reply.status(404).send({ error: 'PO not found' })

    const lineItems = await db.select({
      id: poLineItems.id,
      itemId: poLineItems.itemId,
      qtyOrdered: poLineItems.qtyOrdered,
      qtyReceived: poLineItems.qtyReceived,
      rate: poLineItems.rate,
      gstRate: poLineItems.gstRate,
      taxableValue: poLineItems.taxableValue,
      itemName: items.name,
      itemSku: items.sku,
      hsnCode: items.hsnCode,
    }).from(poLineItems)
      .leftJoin(items, eq(poLineItems.itemId, items.id))
      .where(eq(poLineItems.poId, id))

    const grns = await db.select().from(goodsReceiptNotes).where(eq(goodsReceiptNotes.poId, id))
    const vendor = await db.query.vendors.findFirst({ where: eq(vendors.id, po.vendorId) })
    const warehouse = await db.query.warehouses.findFirst({ where: eq(warehouses.id, po.warehouseId) })

    return { ...po, lineItems, grns, vendor, warehouse }
  })

  app.post('/', async (request, reply) => {
    const user = request.user as { id: string; role: string }
    const parsed = createPOSchema.safeParse(request.body)
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() })
    const data = parsed.data

    // Calculate total
    const total = data.lineItems.reduce((sum, li) => {
      const taxable = li.qtyOrdered * li.rate
      const gst = taxable * (li.gstRate / 100)
      return sum + taxable + gst
    }, 0)

    const [po] = await db.insert(purchaseOrders).values({
      poNumber: generatePONumber(),
      vendorId: data.vendorId,
      warehouseId: data.warehouseId,
      expectedDeliveryDate: data.expectedDeliveryDate ? new Date(data.expectedDeliveryDate) : null,
      notes: data.notes,
      totalAmount: String(total.toFixed(2)),
      createdBy: user.id,
    }).returning()

    for (const li of data.lineItems) {
      const taxable = li.qtyOrdered * li.rate
      await db.insert(poLineItems).values({
        poId: po.id,
        itemId: li.itemId,
        qtyOrdered: String(li.qtyOrdered),
        rate: String(li.rate),
        gstRate: String(li.gstRate),
        taxableValue: String(taxable.toFixed(2)),
      })
    }

    reply.status(201).send(po)
  })

  app.patch('/:id/approve', async (request, reply) => {
    const { id } = request.params as { id: string }
    const user = request.user as { id: string; role: string }
    if (!['ADMIN', 'FINANCE'].includes(user.role)) {
      return reply.status(403).send({ error: 'Only Admin/Finance can approve POs' })
    }
    const [updated] = await db.update(purchaseOrders).set({
      status: 'APPROVED',
      approvedBy: user.id,
      approvedAt: new Date(),
    }).where(and(eq(purchaseOrders.id, id), eq(purchaseOrders.status, 'DRAFT'))).returning()

    if (!updated) return reply.status(400).send({ error: 'PO not found or not in DRAFT status' })
    return updated
  })

  app.patch('/:id/cancel', async (request, reply) => {
    const { id } = request.params as { id: string }
    const [updated] = await db.update(purchaseOrders).set({ status: 'CANCELLED' })
      .where(eq(purchaseOrders.id, id)).returning()
    if (!updated) return reply.status(404).send({ error: 'PO not found' })
    return updated
  })

  // Create GRN
  app.post('/:id/grn', async (request, reply) => {
    const { id: poId } = request.params as { id: string }
    const user = request.user as { id: string }
    const { lineItems, notes } = request.body as {
      lineItems: Array<{
        poLineItemId: string
        itemId: string
        binLocationId?: string
        qtyReceived: number
        qtyAccepted: number
        qtyRejected: number
        costRate?: number
      }>
      notes?: string
    }

    const po = await db.query.purchaseOrders.findFirst({ where: eq(purchaseOrders.id, poId) })
    if (!po) return reply.status(404).send({ error: 'PO not found' })

    const [grn] = await db.insert(goodsReceiptNotes).values({
      grnNumber: generateGRNNumber(),
      poId,
      warehouseId: po.warehouseId,
      receivedBy: user.id,
      notes,
    }).returning()

    for (const li of lineItems) {
      await db.insert(grnLineItems).values({
        grnId: grn.id,
        poLineItemId: li.poLineItemId,
        itemId: li.itemId,
        binLocationId: li.binLocationId,
        qtyReceived: String(li.qtyReceived),
        qtyAccepted: String(li.qtyAccepted),
        qtyRejected: String(li.qtyRejected),
        costRate: li.costRate ? String(li.costRate) : null,
      })

      // Update stock ledger
      if (li.qtyAccepted > 0) {
        await db.insert(stockLedgerEntries).values({
          itemId: li.itemId,
          warehouseId: po.warehouseId,
          binLocationId: li.binLocationId,
          qty: String(li.qtyAccepted),
          rate: li.costRate ? String(li.costRate) : null,
          entryType: 'GRN',
          refType: 'PO',
          refId: poId,
          narration: `GRN ${grn.grnNumber} - PO ${po.poNumber}`,
          createdBy: user.id,
        })
      }

      // Update PO line item qty received
      await db.update(poLineItems).set({
        qtyReceived: String(li.qtyAccepted),
      }).where(eq(poLineItems.id, li.poLineItemId))
    }

    // Update PO status
    await db.update(purchaseOrders).set({ status: 'RECEIVED' })
      .where(eq(purchaseOrders.id, poId))

    reply.status(201).send(grn)
  })
}
