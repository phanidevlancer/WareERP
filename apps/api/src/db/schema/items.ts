import { pgTable, uuid, varchar, text, numeric, timestamp, pgEnum, jsonb } from 'drizzle-orm/pg-core'

export const valuationMethodEnum = pgEnum('valuation_method', ['FIFO', 'WEIGHTED_AVERAGE'])
export const uomEnum = pgEnum('uom', ['PCS', 'KG', 'LTR', 'MTR', 'BOX', 'CARTON', 'PALLET'])

export const itemGroups = pgTable('item_groups', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const items = pgTable('items', {
  id: uuid('id').primaryKey().defaultRandom(),
  sku: varchar('sku', { length: 100 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  itemGroupId: uuid('item_group_id').references(() => itemGroups.id),
  uom: uomEnum('uom').notNull().default('PCS'),
  hsnCode: varchar('hsn_code', { length: 8 }).notNull(),
  gstRate: numeric('gst_rate', { precision: 5, scale: 2 }).notNull().default('18'),
  valuationMethod: valuationMethodEnum('valuation_method').notNull().default('WEIGHTED_AVERAGE'),
  reorderPoint: numeric('reorder_point', { precision: 10, scale: 2 }).default('0'),
  safetyStock: numeric('safety_stock', { precision: 10, scale: 2 }).default('0'),
  lengthCm: numeric('length_cm', { precision: 8, scale: 2 }),
  widthCm: numeric('width_cm', { precision: 8, scale: 2 }),
  heightCm: numeric('height_cm', { precision: 8, scale: 2 }),
  weightKg: numeric('weight_kg', { precision: 8, scale: 3 }),
  attributes: jsonb('attributes'),
  isActive: text('is_active').notNull().default('true'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const stockLedgerEntries = pgTable('stock_ledger_entries', {
  id: uuid('id').primaryKey().defaultRandom(),
  itemId: uuid('item_id').references(() => items.id).notNull(),
  warehouseId: uuid('warehouse_id').notNull(),
  binLocationId: uuid('bin_location_id'),
  qty: numeric('qty', { precision: 12, scale: 3 }).notNull(),
  rate: numeric('rate', { precision: 12, scale: 2 }),
  entryType: varchar('entry_type', { length: 50 }).notNull(),
  refType: varchar('ref_type', { length: 50 }),
  refId: uuid('ref_id'),
  narration: text('narration'),
  createdBy: uuid('created_by').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})
