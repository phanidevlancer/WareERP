import { FastifyInstance } from 'fastify'
import { db } from '../db/index.js'
import { users, organizations } from '../db/schema/index.js'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import bcrypt from 'bcrypt'

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
})

async function seedAdmin() {
  try {
    let org = await db.query.organizations.findFirst()
    if (!org) {
      const [newOrg] = await db.insert(organizations).values({
        name: 'WareSmart Demo Co.',
        gstin: '27AABCU9603R1ZX',
      }).returning()
      org = newOrg
    }
    const existing = await db.query.users.findFirst({
      where: eq(users.email, 'admin@waresmart.com')
    })
    if (!existing) {
      const hash = await bcrypt.hash('admin123', 10)
      await db.insert(users).values({
        orgId: org.id,
        name: 'Admin User',
        email: 'admin@waresmart.com',
        passwordHash: hash,
        role: 'ADMIN',
      })
      console.log('✅ Admin user seeded: admin@waresmart.com / admin123')
    }
  } catch (e) {
    console.error('Seed error (DB may not be ready):', e)
  }
}

export async function authRoutes(app: FastifyInstance) {
  app.addHook('onReady', seedAdmin)

  app.post('/login', async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid request' })
    }
    const { email, password } = parsed.data
    const user = await db.query.users.findFirst({
      where: eq(users.email, email)
    })
    if (!user) return reply.status(401).send({ error: 'Invalid credentials' })
    const valid = await bcrypt.compare(password, user.passwordHash)
    if (!valid) return reply.status(401).send({ error: 'Invalid credentials' })
    const token = app.jwt.sign({
      id: user.id,
      email: user.email,
      role: user.role,
      orgId: user.orgId,
      name: user.name,
    })
    return {
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    }
  })

  app.get('/me', async (request) => {
    return request.user
  })
}
