import { pgTable, uuid, varchar, text, timestamp } from 'drizzle-orm/pg-core'
import { organizations } from './users'

export const warehouses = pgTable('warehouses', {
  id: uuid('id').primaryKey().defaultRandom(),
  orgId: uuid('org_id').references(() => organizations.id).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  gstin: varchar('gstin', { length: 15 }),
  address: text('address'),
  state: varchar('state', { length: 2 }).notNull().default('MH'),
  isActive: text('is_active').notNull().default('true'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const binLocations = pgTable('bin_locations', {
  id: uuid('id').primaryKey().defaultRandom(),
  warehouseId: uuid('warehouse_id').references(() => warehouses.id).notNull(),
  zone: varchar('zone', { length: 50 }).notNull(),
  rack: varchar('rack', { length: 50 }),
  bin: varchar('bin', { length: 50 }),
  isActive: text('is_active').notNull().default('true'),
})
