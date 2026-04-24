import { pgTable, uuid, varchar, text, numeric, integer, timestamp, pgEnum } from 'drizzle-orm/pg-core'
import { items } from './items'
import { warehouses } from './warehouses'

export const poStatusEnum = pgEnum('po_status', ['DRAFT', 'APPROVED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CLOSED', 'CANCELLED'])
export const soStatusEnum = pgEnum('so_status', ['DRAFT', 'CONFIRMED', 'PICKING', 'PACKED', 'DISPATCHED', 'DELIVERED', 'CANCELLED'])

export const vendors = pgTable('vendors', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  gstin: varchar('gstin', { length: 15 }),
  pan: varchar('pan', { length: 10 }),
  email: varchar('email', { length: 255 }),
  phone: varchar('phone', { length: 20 }),
  address: text('address'),
  state: varchar('state', { length: 2 }),
  paymentTermsDays: integer('payment_terms_days').default(30),
  tdsApplicable: text('tds_applicable').default('false'),
  tdsSection: varchar('tds_section', { length: 10 }),
  isActive: text('is_active').notNull().default('true'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const customers = pgTable('customers', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  gstin: varchar('gstin', { length: 15 }),
  pan: varchar('pan', { length: 10 }),
  email: varchar('email', { length: 255 }),
  phone: varchar('phone', { length: 20 }),
  address: text('address'),
  state: varchar('state', { length: 2 }),
  creditLimit: numeric('credit_limit', { precision: 12, scale: 2 }).default('0'),
  paymentTermsDays: integer('payment_terms_days').default(30),
  isActive: text('is_active').notNull().default('true'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const purchaseOrders = pgTable('purchase_orders', {
  id: uuid('id').primaryKey().defaultRandom(),
  poNumber: varchar('po_number', { length: 50 }).notNull().unique(),
  vendorId: uuid('vendor_id').references(() => vendors.id).notNull(),
  warehouseId: uuid('warehouse_id').references(() => warehouses.id).notNull(),
  status: poStatusEnum('status').notNull().default('DRAFT'),
  expectedDeliveryDate: timestamp('expected_delivery_date'),
  totalAmount: numeric('total_amount', { precision: 14, scale: 2 }),
  notes: text('notes'),
  approvedBy: uuid('approved_by'),
  approvedAt: timestamp('approved_at'),
  createdBy: uuid('created_by').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

export const poLineItems = pgTable('po_line_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  poId: uuid('po_id').references(() => purchaseOrders.id).notNull(),
  itemId: uuid('item_id').references(() => items.id).notNull(),
  qtyOrdered: numeric('qty_ordered', { precision: 10, scale: 3 }).notNull(),
  qtyReceived: numeric('qty_received', { precision: 10, scale: 3 }).default('0'),
  rate: numeric('rate', { precision: 12, scale: 2 }).notNull(),
  gstRate: numeric('gst_rate', { precision: 5, scale: 2 }).notNull(),
  taxableValue: numeric('taxable_value', { precision: 14, scale: 2 }),
})

export const goodsReceiptNotes = pgTable('goods_receipt_notes', {
  id: uuid('id').primaryKey().defaultRandom(),
  grnNumber: varchar('grn_number', { length: 50 }).notNull().unique(),
  poId: uuid('po_id').references(() => purchaseOrders.id).notNull(),
  warehouseId: uuid('warehouse_id').references(() => warehouses.id).notNull(),
  receivedBy: uuid('received_by').notNull(),
  receivedAt: timestamp('received_at').defaultNow().notNull(),
  notes: text('notes'),
})

export const grnLineItems = pgTable('grn_line_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  grnId: uuid('grn_id').references(() => goodsReceiptNotes.id).notNull(),
  poLineItemId: uuid('po_line_item_id').references(() => poLineItems.id).notNull(),
  itemId: uuid('item_id').references(() => items.id).notNull(),
  binLocationId: uuid('bin_location_id'),
  qtyReceived: numeric('qty_received', { precision: 10, scale: 3 }).notNull(),
  qtyAccepted: numeric('qty_accepted', { precision: 10, scale: 3 }).notNull(),
  qtyRejected: numeric('qty_rejected', { precision: 10, scale: 3 }).default('0'),
  costRate: numeric('cost_rate', { precision: 12, scale: 2 }),
})

export const salesOrders = pgTable('sales_orders', {
  id: uuid('id').primaryKey().defaultRandom(),
  soNumber: varchar('so_number', { length: 50 }).notNull().unique(),
  customerId: uuid('customer_id').references(() => customers.id).notNull(),
  warehouseId: uuid('warehouse_id').references(() => warehouses.id).notNull(),
  status: soStatusEnum('status').notNull().default('DRAFT'),
  orderDate: timestamp('order_date').defaultNow().notNull(),
  expectedDeliveryDate: timestamp('expected_delivery_date'),
  totalAmount: numeric('total_amount', { precision: 14, scale: 2 }),
  notes: text('notes'),
  createdBy: uuid('created_by').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

export const soLineItems = pgTable('so_line_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  soId: uuid('so_id').references(() => salesOrders.id).notNull(),
  itemId: uuid('item_id').references(() => items.id).notNull(),
  qty: numeric('qty', { precision: 10, scale: 3 }).notNull(),
  rate: numeric('rate', { precision: 12, scale: 2 }).notNull(),
  discountPct: numeric('discount_pct', { precision: 5, scale: 2 }).default('0'),
  gstRate: numeric('gst_rate', { precision: 5, scale: 2 }).notNull(),
  taxableValue: numeric('taxable_value', { precision: 14, scale: 2 }),
})

export const pickLists = pgTable('pick_lists', {
  id: uuid('id').primaryKey().defaultRandom(),
  soId: uuid('so_id').references(() => salesOrders.id).notNull(),
  assignedTo: uuid('assigned_to'),
  status: varchar('status', { length: 20 }).notNull().default('PENDING'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
})

export const pickListItems = pgTable('pick_list_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  pickListId: uuid('pick_list_id').references(() => pickLists.id).notNull(),
  soLineItemId: uuid('so_line_item_id').references(() => soLineItems.id).notNull(),
  itemId: uuid('item_id').references(() => items.id).notNull(),
  binLocationId: uuid('bin_location_id'),
  qtyToPick: numeric('qty_to_pick', { precision: 10, scale: 3 }).notNull(),
  qtyPicked: numeric('qty_picked', { precision: 10, scale: 3 }).default('0'),
  isPicked: text('is_picked').default('false'),
})

export const shipments = pgTable('shipments', {
  id: uuid('id').primaryKey().defaultRandom(),
  soId: uuid('so_id').references(() => salesOrders.id).notNull(),
  carrier: varchar('carrier', { length: 100 }),
  trackingNumber: varchar('tracking_number', { length: 100 }),
  status: varchar('status', { length: 30 }).notNull().default('PACKED'),
  dispatchedAt: timestamp('dispatched_at'),
  deliveredAt: timestamp('delivered_at'),
  eWayBillNumber: varchar('e_way_bill_number', { length: 20 }),
})
