import { FastifyInstance } from 'fastify'
import { db } from '../db/index.js'
import { vendors } from '../db/schema/index.js'
import { eq, desc } from 'drizzle-orm'
import { createVendorSchema } from '@waresmart/shared'

export async function vendorRoutes(app: FastifyInstance) {
  app.get('/', async () => {
    return db.select().from(vendors).where(eq(vendors.isActive, 'true')).orderBy(vendors.name)
  })

  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const vendor = await db.query.vendors.findFirst({ where: eq(vendors.id, id) })
    if (!vendor) return reply.status(404).send({ error: 'Vendor not found' })
    return vendor
  })

  app.post('/', async (request, reply) => {
    const parsed = createVendorSchema.safeParse(request.body)
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() })
    const data = parsed.data
    const [vendor] = await db.insert(vendors).values({
      ...data,
      tdsApplicable: data.tdsApplicable ? 'true' : 'false',
      paymentTermsDays: data.paymentTermsDays,
    }).returning()
    reply.status(201).send(vendor)
  })

  app.put('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const parsed = createVendorSchema.partial().safeParse(request.body)
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() })
    const [updated] = await db.update(vendors).set(parsed.data as any).where(eq(vendors.id, id)).returning()
    if (!updated) return reply.status(404).send({ error: 'Vendor not found' })
    return updated
  })
}
