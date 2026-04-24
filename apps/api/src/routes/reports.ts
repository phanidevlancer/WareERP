import { FastifyInstance } from 'fastify'
import { db } from '../db/index.js'
import { items, stockLedgerEntries, salesOrders, customers, invoices } from '../db/schema/index.js'
import { eq, sql, desc, gte, inArray } from 'drizzle-orm'

export async function reportRoutes(app: FastifyInstance) {
  // Inventory valuation report
  app.get('/inventory-valuation', async () => {
    const stock = await db.select({
      itemId: stockLedgerEntries.itemId,
      totalQty: sql<number>`sum(${stockLedgerEntries.qty}::numeric)`,
      totalCost: sql<number>`sum(case when ${stockLedgerEntries.qty}::numeric > 0 and ${stockLedgerEntries.rate} is not null then ${stockLedgerEntries.qty}::numeric * ${stockLedgerEntries.rate}::numeric else 0 end)`,
      inboundQty: sql<number>`sum(case when ${stockLedgerEntries.qty}::numeric > 0 then ${stockLedgerEntries.qty}::numeric else 0 end)`,
    }).from(stockLedgerEntries)
      .groupBy(stockLedgerEntries.itemId)

    const allItems = await db.select().from(items)
    const itemMap = Object.fromEntries(allItems.map(i => [i.id, i]))

    const result = stock
      .filter(s => Number(s.totalQty) > 0)
      .map(s => {
        const item = itemMap[s.itemId]
        const qty = Number(s.totalQty)
        const inboundQty = Number(s.inboundQty) || 1
        const avgCost = Number(s.totalCost) / inboundQty
        return {
          id: s.itemId,
          sku: item?.sku || '',
          name: item?.name || 'Unknown',
          uom: item?.uom || 'PCS',
          valuationMethod: item?.valuationMethod || 'WEIGHTED_AVERAGE',
          qtyOnHand: qty,
          avgCost: avgCost,
          totalValue: qty * avgCost,
          reorderPoint: Number(item?.reorderPoint || 0),
          safetyStock: Number(item?.safetyStock || 0),
        }
      })

    return { items: result }
  })

  // Stock movement ledger
  app.get('/stock-movement', async (request) => {
    const { itemId, days = '30' } = request.query as { itemId?: string; days?: string }
    const since = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000)

    const entries = await db.select({
      id: stockLedgerEntries.id,
      itemId: stockLedgerEntries.itemId,
      warehouseId: stockLedgerEntries.warehouseId,
      qty: stockLedgerEntries.qty,
      entryType: stockLedgerEntries.entryType,
      refType: stockLedgerEntries.refType,
      narration: stockLedgerEntries.narration,
      createdAt: stockLedgerEntries.createdAt,
      itemName: items.name,
      itemSku: items.sku,
    }).from(stockLedgerEntries)
      .leftJoin(items, eq(stockLedgerEntries.itemId, items.id))
      .where(gte(stockLedgerEntries.createdAt, since))
      .orderBy(desc(stockLedgerEntries.createdAt))
      .limit(500)

    return entries
  })

  // Order fulfillment KPIs
  app.get('/fulfillment', async () => {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)

    const allOrders = await db.select({
      id: salesOrders.id,
      soNumber: salesOrders.soNumber,
      status: salesOrders.status,
      totalAmount: salesOrders.totalAmount,
      orderDate: salesOrders.orderDate,
      updatedAt: salesOrders.updatedAt,
      customerId: salesOrders.customerId,
    }).from(salesOrders)
      .where(gte(salesOrders.createdAt, thirtyDaysAgo))
      .orderBy(desc(salesOrders.createdAt))

    // Get customer names
    const customerIds = [...new Set(allOrders.map(o => o.customerId))]
    const customerList = customerIds.length > 0
      ? await db.select({ id: customers.id, name: customers.name }).from(customers).where(inArray(customers.id, customerIds))
      : []
    const customerMap = Object.fromEntries(customerList.map(c => [c.id, c.name]))

    const byStatus: Record<string, number> = {}
    let totalRevenue = 0
    let pendingRevenue = 0
    let inProgress = 0

    for (const so of allOrders) {
      byStatus[so.status] = (byStatus[so.status] || 0) + 1
      const amt = Number(so.totalAmount || 0)
      if (['DISPATCHED', 'DELIVERED'].includes(so.status)) totalRevenue += amt
      else if (!['CANCELLED'].includes(so.status)) pendingRevenue += amt
      if (!['DISPATCHED', 'DELIVERED', 'CANCELLED'].includes(so.status)) inProgress++
    }

    const total = allOrders.length
    const dispatched = (byStatus['DISPATCHED'] || 0) + (byStatus['DELIVERED'] || 0)

    return {
      stats: {
        totalOrders: total,
        dispatched,
        inProgress,
        fulfillmentRate: total > 0 ? Math.round((dispatched / total) * 100) : 0,
        totalRevenue,
        pendingRevenue,
        avgOrderValue: dispatched > 0 ? Math.round(totalRevenue / dispatched) : 0,
        byStatus,
      },
      orders: allOrders.map(so => ({ ...so, customerName: customerMap[so.customerId] || '—' })),
    }
  })

  // GST summary
  app.get('/gst-summary', async (request) => {
    const { month, year } = request.query as { month?: string; year?: string }
    const now = new Date()
    const m = Number(month || now.getMonth() + 1)
    const y = Number(year || now.getFullYear())
    const start = new Date(y, m - 1, 1)
    const end = new Date(y, m, 1)

    const invList = await db.select({
      id: invoices.id,
      invoiceNumber: invoices.invoiceNumber,
      soId: invoices.soId,
      invoiceDate: invoices.invoiceDate,
      taxableAmount: invoices.taxableAmount,
      cgstAmount: invoices.cgst,
      sgstAmount: invoices.sgst,
      igstAmount: invoices.igst,
      totalAmount: invoices.totalAmount,
      invoiceType: sql<string>`case when ${invoices.igst}::numeric > 0 then 'IGST' else 'CGST_SGST' end`,
      sellerState: invoices.sellerState,
      buyerState: invoices.buyerState,
      status: invoices.status,
      createdAt: invoices.createdAt,
    }).from(invoices)
      .where(sql`${invoices.invoiceDate} >= ${start} AND ${invoices.invoiceDate} < ${end}`)
      .orderBy(desc(invoices.invoiceDate))

    // Attach customer names from SO join
    const soIds = invList.filter(i => i.soId).map(i => i.soId!)
    const soList = soIds.length > 0
      ? await db.select({
          id: salesOrders.id,
          customerId: salesOrders.customerId,
        }).from(salesOrders).where(inArray(salesOrders.id, soIds))
      : []
    const soCustomerIds = soList.map(s => s.customerId)
    const custList = soCustomerIds.length > 0
      ? await db.select({ id: customers.id, name: customers.name }).from(customers).where(inArray(customers.id, soCustomerIds))
      : []
    const custMap = Object.fromEntries(custList.map(c => [c.id, c.name]))
    const soMap = Object.fromEntries(soList.map(s => [s.id, custMap[s.customerId] || '—']))

    const enriched = invList.map(inv => ({
      ...inv,
      customerName: inv.soId ? soMap[inv.soId] || '—' : '—',
    }))

    const totals = enriched.reduce((acc, inv) => ({
      taxable: acc.taxable + Number(inv.taxableAmount),
      cgst: acc.cgst + Number(inv.cgstAmount),
      sgst: acc.sgst + Number(inv.sgstAmount),
      igst: acc.igst + Number(inv.igstAmount),
    }), { taxable: 0, cgst: 0, sgst: 0, igst: 0 })

    return {
      period: `${m}/${y}`,
      invoices: enriched,
      summary: {
        taxableAmount: totals.taxable,
        cgst: totals.cgst,
        sgst: totals.sgst,
        igst: totals.igst,
        outputTax: totals.cgst + totals.sgst + totals.igst,
        netLiability: totals.cgst + totals.sgst + totals.igst,
      },
    }
  })
}
