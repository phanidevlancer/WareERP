import { FastifyInstance } from 'fastify'
import { db } from '../db/index.js'
import { salesOrders, purchaseOrders, items, stockLedgerEntries, invoices } from '../db/schema/index.js'
import { sql, eq, gte, desc } from 'drizzle-orm'

export async function dashboardRoutes(app: FastifyInstance) {
  app.get('/stats', async () => {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)

    const [soCount] = await db.select({ count: sql<number>`count(*)` })
      .from(salesOrders).where(gte(salesOrders.createdAt, thirtyDaysAgo))

    const [poCount] = await db.select({ count: sql<number>`count(*)` })
      .from(purchaseOrders).where(gte(purchaseOrders.createdAt, thirtyDaysAgo))

    const [totalRevenue] = await db.select({ total: sql<number>`coalesce(sum(total_amount), 0)` })
      .from(salesOrders).where(eq(salesOrders.status, 'DISPATCHED'))

    const [itemCount] = await db.select({ count: sql<number>`count(*)` }).from(items)

    return {
      salesOrdersThisMonth: Number(soCount.count),
      purchaseOrdersThisMonth: Number(poCount.count),
      totalRevenue: Number(totalRevenue.total),
      totalItems: Number(itemCount.count),
    }
  })

  app.get('/charts', async () => {
    const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)

    // Revenue by week (last 12 weeks) from dispatched SOs
    const revenueByWeek = await db.select({
      week: sql<string>`to_char(date_trunc('week', ${salesOrders.orderDate}), 'DD Mon')`,
      revenue: sql<number>`coalesce(sum(${salesOrders.totalAmount}::numeric), 0)`,
      orders: sql<number>`count(*)`,
    }).from(salesOrders)
      .where(sql`${salesOrders.status} IN ('DISPATCHED', 'DELIVERED') AND ${salesOrders.orderDate} >= ${ninetyDaysAgo}`)
      .groupBy(sql`date_trunc('week', ${salesOrders.orderDate})`)
      .orderBy(sql`date_trunc('week', ${salesOrders.orderDate})`)

    // Order status distribution
    const orderStatusMix = await db.select({
      status: salesOrders.status,
      count: sql<number>`count(*)`,
    }).from(salesOrders)
      .where(gte(salesOrders.createdAt, ninetyDaysAgo))
      .groupBy(salesOrders.status)

    // Top 5 items by outbound qty (stock ledger)
    const topItems = await db.select({
      itemId: stockLedgerEntries.itemId,
      itemName: items.name,
      itemSku: items.sku,
      outboundQty: sql<number>`sum(abs(${stockLedgerEntries.qty}::numeric))`,
    }).from(stockLedgerEntries)
      .leftJoin(items, eq(stockLedgerEntries.itemId, items.id))
      .where(sql`${stockLedgerEntries.qty}::numeric < 0 AND ${stockLedgerEntries.createdAt} >= ${ninetyDaysAgo}`)
      .groupBy(stockLedgerEntries.itemId, items.name, items.sku)
      .orderBy(desc(sql`sum(abs(${stockLedgerEntries.qty}::numeric))`))
      .limit(5)

    // GST liability last 6 months
    const gstByMonth = await db.select({
      month: sql<string>`to_char(date_trunc('month', ${invoices.invoiceDate}), 'Mon YY')`,
      outputTax: sql<number>`coalesce(sum(${invoices.cgst}::numeric + ${invoices.sgst}::numeric + ${invoices.igst}::numeric), 0)`,
      taxable: sql<number>`coalesce(sum(${invoices.taxableAmount}::numeric), 0)`,
    }).from(invoices)
      .where(gte(invoices.invoiceDate, new Date(Date.now() - 180 * 24 * 60 * 60 * 1000)))
      .groupBy(sql`date_trunc('month', ${invoices.invoiceDate})`)
      .orderBy(sql`date_trunc('month', ${invoices.invoiceDate})`)

    // Inventory value summary (top 5 by value)
    const inventoryValues = await db.select({
      itemId: stockLedgerEntries.itemId,
      itemName: items.name,
      totalQty: sql<number>`sum(${stockLedgerEntries.qty}::numeric)`,
      totalValue: sql<number>`coalesce(sum(case when ${stockLedgerEntries.qty}::numeric > 0 and ${stockLedgerEntries.rate} is not null then ${stockLedgerEntries.qty}::numeric * ${stockLedgerEntries.rate}::numeric else 0 end), 0)`,
    }).from(stockLedgerEntries)
      .leftJoin(items, eq(stockLedgerEntries.itemId, items.id))
      .groupBy(stockLedgerEntries.itemId, items.name)
      .having(sql`sum(${stockLedgerEntries.qty}::numeric) > 0`)
      .orderBy(desc(sql`sum(case when ${stockLedgerEntries.qty}::numeric > 0 and ${stockLedgerEntries.rate} is not null then ${stockLedgerEntries.qty}::numeric * ${stockLedgerEntries.rate}::numeric else 0 end)`))
      .limit(5)

    return {
      revenueByWeek: revenueByWeek.map(r => ({
        week: r.week,
        revenue: Number(r.revenue),
        orders: Number(r.orders),
      })),
      orderStatusMix: orderStatusMix.map(o => ({
        status: o.status,
        count: Number(o.count),
      })),
      topItems: topItems.map(t => ({
        name: t.itemName || t.itemSku || 'Unknown',
        qty: Number(t.outboundQty),
      })),
      gstByMonth: gstByMonth.map(g => ({
        month: g.month,
        outputTax: Number(g.outputTax),
        taxable: Number(g.taxable),
      })),
      inventoryValues: inventoryValues.map(v => ({
        name: v.itemName || 'Unknown',
        value: Number(v.totalValue),
        qty: Number(v.totalQty),
      })),
    }
  })
}
