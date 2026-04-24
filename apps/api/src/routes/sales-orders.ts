import { FastifyInstance } from 'fastify'
import { db } from '../db/index.js'
import {
  salesOrders, soLineItems, pickLists, pickListItems,
  shipments, stockLedgerEntries, items, customers, warehouses,
  invoices, invoiceLineItems
} from '../db/schema/index.js'
import { eq, desc, and, sql } from 'drizzle-orm'
import { createSOSchema } from '@waresmart/shared'

let soCounter = 1
let invCounter = 1

function generateSONumber() {
  const year = new Date().getFullYear()
  return `SO-${year}-${String(soCounter++).padStart(3, '0')}`
}

function generateInvoiceNumber() {
  const fy = `${new Date().getFullYear()}-${String(new Date().getFullYear() + 1).slice(2)}`
  return `WS/${fy}/${String(invCounter++).padStart(4, '0')}`
}

export async function salesOrderRoutes(app: FastifyInstance) {
  app.addHook('onReady', async () => {
    const [latest] = await db.select().from(salesOrders).orderBy(desc(salesOrders.createdAt)).limit(1)
    if (latest) {
      const num = parseInt(latest.soNumber.split('-')[2] || '0')
      if (!isNaN(num)) soCounter = num + 1
    }
  })

  app.get('/', async () => {
    return db.select({
      id: salesOrders.id,
      soNumber: salesOrders.soNumber,
      status: salesOrders.status,
      totalAmount: salesOrders.totalAmount,
      orderDate: salesOrders.orderDate,
      customerName: customers.name,
      warehouseName: warehouses.name,
    }).from(salesOrders)
      .leftJoin(customers, eq(salesOrders.customerId, customers.id))
      .leftJoin(warehouses, eq(salesOrders.warehouseId, warehouses.id))
      .orderBy(desc(salesOrders.createdAt))
  })

  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const so = await db.query.salesOrders.findFirst({ where: eq(salesOrders.id, id) })
    if (!so) return reply.status(404).send({ error: 'SO not found' })

    const lineItems = await db.select({
      id: soLineItems.id,
      itemId: soLineItems.itemId,
      qty: soLineItems.qty,
      rate: soLineItems.rate,
      discountPct: soLineItems.discountPct,
      gstRate: soLineItems.gstRate,
      taxableValue: soLineItems.taxableValue,
      itemName: items.name,
      itemSku: items.sku,
      hsnCode: items.hsnCode,
    }).from(soLineItems)
      .leftJoin(items, eq(soLineItems.itemId, items.id))
      .where(eq(soLineItems.soId, id))

    const customer = await db.query.customers.findFirst({ where: eq(customers.id, so.customerId) })
    const warehouse = await db.query.warehouses.findFirst({ where: eq(warehouses.id, so.warehouseId) })
    const picks = await db.query.pickLists.findMany({ where: eq(pickLists.soId, id) })
    const shipmentList = await db.query.shipments.findMany({ where: eq(shipments.soId, id) })

    return { ...so, lineItems, customer, warehouse, pickLists: picks, shipments: shipmentList }
  })

  app.post('/', async (request, reply) => {
    const user = request.user as { id: string }
    const parsed = createSOSchema.safeParse(request.body)
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() })
    const data = parsed.data

    const total = data.lineItems.reduce((sum, li) => {
      const discounted = li.qty * li.rate * (1 - (li.discountPct || 0) / 100)
      const gst = discounted * (li.gstRate / 100)
      return sum + discounted + gst
    }, 0)

    const [so] = await db.insert(salesOrders).values({
      soNumber: generateSONumber(),
      customerId: data.customerId,
      warehouseId: data.warehouseId,
      expectedDeliveryDate: data.expectedDeliveryDate ? new Date(data.expectedDeliveryDate) : null,
      notes: data.notes,
      totalAmount: String(total.toFixed(2)),
      createdBy: user.id,
    }).returning()

    for (const li of data.lineItems) {
      const taxable = li.qty * li.rate * (1 - (li.discountPct || 0) / 100)
      await db.insert(soLineItems).values({
        soId: so.id,
        itemId: li.itemId,
        qty: String(li.qty),
        rate: String(li.rate),
        discountPct: String(li.discountPct || 0),
        gstRate: String(li.gstRate),
        taxableValue: String(taxable.toFixed(2)),
      })
    }

    reply.status(201).send(so)
  })

  // Confirm SO and auto-generate pick list
  app.patch('/:id/confirm', async (request, reply) => {
    const { id } = request.params as { id: string }
    const user = request.user as { id: string }

    const [so] = await db.update(salesOrders).set({ status: 'CONFIRMED' })
      .where(and(eq(salesOrders.id, id), eq(salesOrders.status, 'DRAFT'))).returning()
    if (!so) return reply.status(400).send({ error: 'SO not found or not in DRAFT' })

    // Auto-generate pick list
    const [pickList] = await db.insert(pickLists).values({
      soId: id,
      status: 'PENDING',
    }).returning()

    const lineItems = await db.query.soLineItems.findMany({ where: eq(soLineItems.soId, id) })
    for (const li of lineItems) {
      await db.insert(pickListItems).values({
        pickListId: pickList.id,
        soLineItemId: li.id,
        itemId: li.itemId,
        qtyToPick: li.qty,
      })
    }

    // Update SO status to PICKING
    await db.update(salesOrders).set({ status: 'PICKING' }).where(eq(salesOrders.id, id))

    return { so, pickList }
  })

  // Get pick list items
  app.get('/:id/picklist', async (request, reply) => {
    const { id } = request.params as { id: string }
    const pickList = await db.query.pickLists.findFirst({ where: eq(pickLists.soId, id) })
    if (!pickList) return reply.status(404).send({ error: 'No pick list found' })

    const pItems = await db.select({
      id: pickListItems.id,
      itemId: pickListItems.itemId,
      qtyToPick: pickListItems.qtyToPick,
      qtyPicked: pickListItems.qtyPicked,
      isPicked: pickListItems.isPicked,
      binLocationId: pickListItems.binLocationId,
      itemName: items.name,
      itemSku: items.sku,
    }).from(pickListItems)
      .leftJoin(items, eq(pickListItems.itemId, items.id))
      .where(eq(pickListItems.pickListId, pickList.id))

    return { ...pickList, items: pItems }
  })

  // Update pick item
  app.patch('/picklist-items/:itemId/pick', async (request, reply) => {
    const { itemId } = request.params as { itemId: string }
    const { qtyPicked } = request.body as { qtyPicked: number }
    const [updated] = await db.update(pickListItems).set({
      qtyPicked: String(qtyPicked),
      isPicked: 'true',
    }).where(eq(pickListItems.id, itemId)).returning()
    if (!updated) return reply.status(404).send({ error: 'Pick item not found' })
    return updated
  })

  // Complete pick list and update SO to PACKED
  app.patch('/:id/pack', async (request, reply) => {
    const { id } = request.params as { id: string }
    const pickList = await db.query.pickLists.findFirst({ where: eq(pickLists.soId, id) })
    if (pickList) {
      await db.update(pickLists).set({ status: 'COMPLETED', completedAt: new Date() })
        .where(eq(pickLists.id, pickList.id))
    }
    const [so] = await db.update(salesOrders).set({ status: 'PACKED' })
      .where(eq(salesOrders.id, id)).returning()
    return so
  })

  // Dispatch — create shipment, decrement stock, generate invoice
  app.post('/:id/dispatch', async (request, reply) => {
    const { id } = request.params as { id: string }
    const user = request.user as { id: string }
    const { carrier, trackingNumber, eWayBillNumber } = request.body as {
      carrier: string; trackingNumber: string; eWayBillNumber?: string
    }

    const so = await db.query.salesOrders.findFirst({ where: eq(salesOrders.id, id) })
    if (!so) return reply.status(404).send({ error: 'SO not found' })

    const lineItems = await db.select({
      id: soLineItems.id,
      itemId: soLineItems.itemId,
      qty: soLineItems.qty,
      rate: soLineItems.rate,
      gstRate: soLineItems.gstRate,
      taxableValue: soLineItems.taxableValue,
      hsnCode: items.hsnCode,
      itemName: items.name,
    }).from(soLineItems)
      .leftJoin(items, eq(soLineItems.itemId, items.id))
      .where(eq(soLineItems.soId, id))

    // Create shipment
    const [shipment] = await db.insert(shipments).values({
      soId: id,
      carrier,
      trackingNumber,
      status: 'DISPATCHED',
      dispatchedAt: new Date(),
      eWayBillNumber,
    }).returning()

    // Decrement stock
    for (const li of lineItems) {
      await db.insert(stockLedgerEntries).values({
        itemId: li.itemId,
        warehouseId: so.warehouseId,
        qty: String(-Number(li.qty)),
        entryType: 'DISPATCH',
        refType: 'SO',
        refId: id,
        narration: `Dispatch against ${so.soNumber}`,
        createdBy: user.id,
      })
    }

    // Generate GST invoice
    const customer = await db.query.customers.findFirst({ where: eq(customers.id, so.customerId) })
    const warehouse = await db.query.warehouses.findFirst({ where: eq(warehouses.id, so.warehouseId) })
    const org = await db.query.organizations?.findFirst?.() as any

    const sellerState = warehouse?.state || 'MH'
    const buyerState = customer?.state || 'MH'
    const isInterState = sellerState !== buyerState

    let totalTaxable = 0, totalCgst = 0, totalSgst = 0, totalIgst = 0
    const invoiceLines = lineItems.map(li => {
      const taxable = Number(li.taxableValue) || (Number(li.qty) * Number(li.rate))
      const gstAmt = taxable * (Number(li.gstRate) / 100)
      const cgst = isInterState ? 0 : gstAmt / 2
      const sgst = isInterState ? 0 : gstAmt / 2
      const igst = isInterState ? gstAmt : 0
      totalTaxable += taxable
      totalCgst += cgst
      totalSgst += sgst
      totalIgst += igst
      return { li, taxable, cgst, sgst, igst }
    })

    const invoiceTotal = totalTaxable + totalCgst + totalSgst + totalIgst

    const [invoice] = await db.insert(invoices).values({
      invoiceNumber: generateInvoiceNumber(),
      soId: id,
      gstinSeller: warehouse?.gstin || org?.gstin || '27AABCU9603R1ZX',
      gstinBuyer: customer?.gstin || '',
      sellerState,
      buyerState,
      taxableAmount: String(totalTaxable.toFixed(2)),
      cgst: String(totalCgst.toFixed(2)),
      sgst: String(totalSgst.toFixed(2)),
      igst: String(totalIgst.toFixed(2)),
      totalAmount: String(invoiceTotal.toFixed(2)),
      irn: `IRN-MOCK-${Date.now()}`,
      status: 'ISSUED',
      createdBy: user.id,
    }).returning()

    for (const { li, taxable, cgst, sgst, igst } of invoiceLines) {
      await db.insert(invoiceLineItems).values({
        invoiceId: invoice.id,
        itemId: li.itemId,
        description: li.itemName || '',
        hsnCode: li.hsnCode || '00000000',
        qty: li.qty,
        rate: li.rate,
        taxableValue: String(taxable.toFixed(2)),
        gstRate: li.gstRate,
        cgst: String(cgst.toFixed(2)),
        sgst: String(sgst.toFixed(2)),
        igst: String(igst.toFixed(2)),
        total: String((taxable + cgst + sgst + igst).toFixed(2)),
      })
    }

    // Update SO to DISPATCHED
    await db.update(salesOrders).set({ status: 'DISPATCHED' }).where(eq(salesOrders.id, id))

    reply.status(201).send({ shipment, invoice })
  })

  app.get('/:id/invoice', async (request, reply) => {
    const { id } = request.params as { id: string }
    const invoice = await db.query.invoices.findFirst({ where: eq(invoices.soId, id) })
    if (!invoice) return reply.status(404).send({ error: 'Invoice not found' })
    const lines = await db.query.invoiceLineItems.findMany({ where: eq(invoiceLineItems.invoiceId, invoice.id) })
    return { ...invoice, lineItems: lines }
  })
}
