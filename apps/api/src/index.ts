import 'dotenv/config'
import Fastify from 'fastify'
import cors from '@fastify/cors'
import jwt from '@fastify/jwt'
import { authRoutes } from './routes/auth.js'
import { dashboardRoutes } from './routes/dashboard.js'
import { itemRoutes } from './routes/items.js'
import { vendorRoutes } from './routes/vendors.js'
import { customerRoutes } from './routes/customers.js'
import { purchaseOrderRoutes } from './routes/purchase-orders.js'
import { salesOrderRoutes } from './routes/sales-orders.js'
import { warehouseRoutes } from './routes/warehouses.js'
import { reportRoutes } from './routes/reports.js'
import { invoiceRoutes } from './routes/invoices.js'

export async function buildApp() {
  const app = Fastify({
    logger: process.env.NODE_ENV !== 'test'
  })

  await app.register(cors, {
    origin: process.env.WEB_URL || 'http://localhost:3000',
    credentials: true,
  })

  await app.register(jwt, {
    secret: process.env.JWT_SECRET || 'dev-secret-change-in-prod',
  })

  // Auth middleware — skip public routes
  app.addHook('onRequest', async (request, reply) => {
    const publicPaths = ['/auth/login', '/health']
    if (publicPaths.some(p => request.url.startsWith(p))) return
    try {
      await request.jwtVerify()
    } catch {
      reply.status(401).send({ error: 'Unauthorized' })
    }
  })

  // Routes
  await app.register(authRoutes, { prefix: '/auth' })
  await app.register(dashboardRoutes, { prefix: '/dashboard' })
  await app.register(itemRoutes, { prefix: '/items' })
  await app.register(vendorRoutes, { prefix: '/vendors' })
  await app.register(customerRoutes, { prefix: '/customers' })
  await app.register(purchaseOrderRoutes, { prefix: '/purchase-orders' })
  await app.register(salesOrderRoutes, { prefix: '/sales-orders' })
  await app.register(warehouseRoutes, { prefix: '/warehouses' })
  await app.register(reportRoutes, { prefix: '/reports' })
  await app.register(invoiceRoutes, { prefix: '/invoices' })

  app.get('/health', async () => ({ status: 'ok', time: new Date().toISOString() }))

  return app
}

if (process.env.NODE_ENV !== 'test') {
  buildApp().then(app => {
    app.listen({ port: 3001, host: '0.0.0.0' }, (err) => {
      if (err) { console.error(err); process.exit(1) }
      console.log('🚀 API running on http://localhost:3001')
    })
  })
}
