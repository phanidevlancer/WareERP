import { pgTable, uuid, varchar, text, numeric, timestamp, pgEnum } from 'drizzle-orm/pg-core'
import { salesOrders } from './orders'

export const accountTypeEnum = pgEnum('account_type', ['ASSET', 'LIABILITY', 'EQUITY', 'INCOME', 'EXPENSE'])

export const chartOfAccounts = pgTable('chart_of_accounts', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: varchar('code', { length: 20 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  type: accountTypeEnum('type').notNull(),
  parentCode: varchar('parent_code', { length: 20 }),
  isActive: text('is_active').notNull().default('true'),
})

export const glEntries = pgTable('gl_entries', {
  id: uuid('id').primaryKey().defaultRandom(),
  accountCode: varchar('account_code', { length: 20 }).notNull(),
  debit: numeric('debit', { precision: 14, scale: 2 }).default('0'),
  credit: numeric('credit', { precision: 14, scale: 2 }).default('0'),
  refType: varchar('ref_type', { length: 50 }),
  refId: uuid('ref_id'),
  narration: text('narration'),
  entryDate: timestamp('entry_date').defaultNow().notNull(),
  createdBy: uuid('created_by').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const invoices = pgTable('invoices', {
  id: uuid('id').primaryKey().defaultRandom(),
  invoiceNumber: varchar('invoice_number', { length: 50 }).notNull().unique(),
  soId: uuid('so_id').references(() => salesOrders.id),
  invoiceDate: timestamp('invoice_date').defaultNow().notNull(),
  gstinSeller: varchar('gstin_seller', { length: 15 }).notNull(),
  gstinBuyer: varchar('gstin_buyer', { length: 15 }),
  sellerState: varchar('seller_state', { length: 2 }).notNull(),
  buyerState: varchar('buyer_state', { length: 2 }),
  taxableAmount: numeric('taxable_amount', { precision: 14, scale: 2 }).notNull(),
  cgst: numeric('cgst', { precision: 12, scale: 2 }).default('0'),
  sgst: numeric('sgst', { precision: 12, scale: 2 }).default('0'),
  igst: numeric('igst', { precision: 12, scale: 2 }).default('0'),
  totalAmount: numeric('total_amount', { precision: 14, scale: 2 }).notNull(),
  irn: varchar('irn', { length: 100 }),
  status: varchar('status', { length: 20 }).notNull().default('DRAFT'),
  createdBy: uuid('created_by').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const invoiceLineItems = pgTable('invoice_line_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  invoiceId: uuid('invoice_id').references(() => invoices.id).notNull(),
  itemId: uuid('item_id').notNull(),
  description: varchar('description', { length: 255 }),
  hsnCode: varchar('hsn_code', { length: 8 }).notNull(),
  qty: numeric('qty', { precision: 10, scale: 3 }).notNull(),
  rate: numeric('rate', { precision: 12, scale: 2 }).notNull(),
  taxableValue: numeric('taxable_value', { precision: 14, scale: 2 }).notNull(),
  gstRate: numeric('gst_rate', { precision: 5, scale: 2 }).notNull(),
  cgst: numeric('cgst', { precision: 12, scale: 2 }).default('0'),
  sgst: numeric('sgst', { precision: 12, scale: 2 }).default('0'),
  igst: numeric('igst', { precision: 12, scale: 2 }).default('0'),
  total: numeric('total', { precision: 14, scale: 2 }).notNull(),
})
