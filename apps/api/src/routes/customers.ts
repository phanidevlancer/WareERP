import { FastifyInstance } from 'fastify'
import { db } from '../db/index.js'
import { customers } from '../db/schema/index.js'
import { eq } from 'drizzle-orm'
import { createCustomerSchema } from '@waresmart/shared'

export async function customerRoutes(app: FastifyInstance) {
  app.get('/', async () => {
    return db.select().from(customers).where(eq(customers.isActive, 'true')).orderBy(customers.name)
  })

  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const customer = await db.query.customers.findFirst({ where: eq(customers.id, id) })
    if (!customer) return reply.status(404).send({ error: 'Customer not found' })
    return customer
  })

  app.post('/', async (request, reply) => {
    const parsed = createCustomerSchema.safeParse(request.body)
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() })
    const data = parsed.data
    const [customer] = await db.insert(customers).values({
      ...data,
      creditLimit: String(data.creditLimit),
    }).returning()
    reply.status(201).send(customer)
  })

  app.put('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const parsed = createCustomerSchema.partial().safeParse(request.body)
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() })
    const [updated] = await db.update(customers).set(parsed.data as any).where(eq(customers.id, id)).returning()
    if (!updated) return reply.status(404).send({ error: 'Customer not found' })
    return updated
  })
}
