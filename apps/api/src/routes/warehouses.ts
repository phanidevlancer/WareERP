import { FastifyInstance } from 'fastify'
import { db } from '../db/index.js'
import { warehouses, binLocations, organizations } from '../db/schema/index.js'
import { eq } from 'drizzle-orm'

export async function warehouseRoutes(app: FastifyInstance) {
  app.get('/', async (request) => {
    const user = request.user as { orgId: string }
    return db.select().from(warehouses)
      .where(eq(warehouses.orgId, user.orgId))
      .orderBy(warehouses.name)
  })

  app.post('/', async (request, reply) => {
    const user = request.user as { orgId: string; role: string }
    if (user.role !== 'ADMIN') return reply.status(403).send({ error: 'Forbidden' })
    const { name, gstin, address, state } = request.body as any
    const [wh] = await db.insert(warehouses).values({
      orgId: user.orgId,
      name,
      gstin,
      address,
      state: state || 'MH',
    }).returning()
    reply.status(201).send(wh)
  })

  app.get('/:id/bins', async (request) => {
    const { id } = request.params as { id: string }
    return db.select().from(binLocations).where(eq(binLocations.warehouseId, id))
  })

  app.post('/:id/bins', async (request, reply) => {
    const { id } = request.params as { id: string }
    const { zone, rack, bin } = request.body as { zone: string; rack?: string; bin?: string }
    const [bl] = await db.insert(binLocations).values({
      warehouseId: id, zone, rack, bin
    }).returning()
    reply.status(201).send(bl)
  })
}
