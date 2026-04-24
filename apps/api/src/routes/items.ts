import { FastifyInstance } from 'fastify'
import { db } from '../db/index.js'
import { items, itemGroups, stockLedgerEntries } from '../db/schema/index.js'
import { eq, ilike, desc, sql } from 'drizzle-orm'
import { createItemSchema } from '@waresmart/shared'

export async function itemRoutes(app: FastifyInstance) {
  app.get('/', async (request) => {
    const { search, page = '1', limit = '50' } = request.query as Record<string, string>
    const offset = (Number(page) - 1) * Number(limit)
    if (search) {
      return db.select().from(items)
        .where(ilike(items.name, `%${search}%`))
        .limit(Number(limit)).offset(offset)
    }
    return db.select().from(items)
      .orderBy(desc(items.createdAt))
      .limit(Number(limit)).offset(offset)
  })

  app.get('/groups', async () => {
    return db.select().from(itemGroups).orderBy(itemGroups.name)
  })

  app.post('/groups', async (request, reply) => {
    const { name, description } = request.body as { name: string; description?: string }
    if (!name) return reply.status(400).send({ error: 'Name required' })
    const [group] = await db.insert(itemGroups).values({ name, description }).returning()
    reply.status(201).send(group)
  })

  app.get('/stock', async () => {
    const stockData = await db.select({
      itemId: stockLedgerEntries.itemId,
      warehouseId: stockLedgerEntries.warehouseId,
      totalQty: sql<number>`sum(qty)`,
    }).from(stockLedgerEntries)
      .groupBy(stockLedgerEntries.itemId, stockLedgerEntries.warehouseId)

    // Enrich with item details
    const itemIds = [...new Set(stockData.map(s => s.itemId))]
    if (itemIds.length === 0) return []

    const itemDetails = await db.select().from(items).where(
      sql`${items.id} = ANY(${sql.raw(`ARRAY[${itemIds.map(id => `'${id}'`).join(',')}]::uuid[]`)})`
    )
    const itemMap = Object.fromEntries(itemDetails.map(i => [i.id, i]))

    return stockData.map(s => ({
      ...s,
      totalQty: Number(s.totalQty),
      item: itemMap[s.itemId],
    })).filter(s => s.item)
  })

  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const item = await db.query.items.findFirst({ where: eq(items.id, id) })
    if (!item) return reply.status(404).send({ error: 'Item not found' })
    return item
  })

  app.post('/', async (request, reply) => {
    const user = request.user as { id: string; role: string }
    if (!['ADMIN', 'WAREHOUSE_STAFF'].includes(user.role)) {
      return reply.status(403).send({ error: 'Forbidden' })
    }
    const parsed = createItemSchema.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() })
    }
    const data = parsed.data
    const [item] = await db.insert(items).values({
      sku: data.sku,
      name: data.name,
      description: data.description,
      itemGroupId: data.itemGroupId,
      uom: data.uom,
      hsnCode: data.hsnCode,
      gstRate: String(data.gstRate),
      valuationMethod: data.valuationMethod,
      reorderPoint: String(data.reorderPoint),
      safetyStock: String(data.safetyStock),
      lengthCm: data.lengthCm != null ? String(data.lengthCm) : null,
      widthCm: data.widthCm != null ? String(data.widthCm) : null,
      heightCm: data.heightCm != null ? String(data.heightCm) : null,
      weightKg: data.weightKg != null ? String(data.weightKg) : null,
    }).returning()
    reply.status(201).send(item)
  })

  app.put('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const parsed = createItemSchema.partial().safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() })
    }
    const data = parsed.data
    const updateData: Record<string, unknown> = {}
    if (data.sku !== undefined) updateData.sku = data.sku
    if (data.name !== undefined) updateData.name = data.name
    if (data.description !== undefined) updateData.description = data.description
    if (data.hsnCode !== undefined) updateData.hsnCode = data.hsnCode
    if (data.gstRate !== undefined) updateData.gstRate = String(data.gstRate)
    if (data.uom !== undefined) updateData.uom = data.uom
    if (data.valuationMethod !== undefined) updateData.valuationMethod = data.valuationMethod
    if (data.reorderPoint !== undefined) updateData.reorderPoint = String(data.reorderPoint)
    if (data.safetyStock !== undefined) updateData.safetyStock = String(data.safetyStock)

    const [updated] = await db.update(items).set(updateData).where(eq(items.id, id)).returning()
    if (!updated) return reply.status(404).send({ error: 'Item not found' })
    return updated
  })
}
