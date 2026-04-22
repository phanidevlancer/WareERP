# WareSmart ERP Demo — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a functional, end-to-end WMS ERP demo covering Inventory + Orders + Warehouse Ops + Finance/GST + Reports with real backend and database.

**Architecture:** Next.js 15 App Router frontend + Fastify REST API backend + PostgreSQL 16 (Drizzle ORM) + Redis 7 (BullMQ). Monorepo structure with shared TypeScript/Zod schemas.

**Tech Stack:** Next.js 15, Fastify 5, TypeScript 5, PostgreSQL 16, Drizzle ORM, Redis 7, BullMQ, shadcn/ui, TanStack Query v5, TanStack Table v8, React Hook Form, Zod, Recharts, Tailwind CSS v4, NextAuth.js v5, @react-pdf/renderer, Docker Compose

**Session Resume:** At the start of any new Claude session, run:
```bash
cat docs/superpowers/plans/PLAN_STATUS.md && git log --oneline -10
```
Then continue from the next unchecked task.

---

## Phase 0 — Project Foundation

### Task 0.1: Monorepo Setup

**Files:**
- Create: `package.json` (root)
- Create: `apps/web/` (Next.js app)
- Create: `apps/api/` (Fastify app)
- Create: `packages/shared/` (shared Zod schemas + types)
- Create: `docker-compose.yml`
- Create: `.env.example`

- [ ] **Step 1: Initialize monorepo with pnpm workspaces**

```bash
cd /Users/phanindradurga/Desktop/WorkSpace/Nextjs/ERP
pnpm init
```

Create `package.json`:
```json
{
  "name": "waresmart-erp",
  "private": true,
  "scripts": {
    "dev": "turbo dev",
    "build": "turbo build",
    "db:push": "pnpm --filter @waresmart/api db:push",
    "db:migrate": "pnpm --filter @waresmart/api db:migrate",
    "db:studio": "pnpm --filter @waresmart/api db:studio"
  },
  "devDependencies": {
    "turbo": "^2.0.0",
    "typescript": "^5.5.0"
  },
  "workspaces": ["apps/*", "packages/*"]
}
```

- [ ] **Step 2: Create turbo.json**

```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": { "dependsOn": ["^build"], "outputs": [".next/**", "dist/**"] },
    "dev": { "cache": false, "persistent": true },
    "lint": {}
  }
}
```

- [ ] **Step 3: Scaffold Next.js app**

```bash
cd apps
pnpm create next-app@latest web --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --no-git
cd web
pnpm add @tanstack/react-query @tanstack/react-table zustand react-hook-form zod @hookform/resolvers recharts
pnpm add -D @types/node
```

Update `apps/web/package.json` name to `"@waresmart/web"`.

- [ ] **Step 4: Scaffold Fastify API**

```bash
mkdir -p apps/api/src
cd apps/api
pnpm init
pnpm add fastify @fastify/cors @fastify/jwt @fastify/multipart fastify-plugin
pnpm add drizzle-orm postgres redis bullmq zod
pnpm add -D typescript @types/node drizzle-kit tsx nodemon
```

Create `apps/api/package.json`:
```json
{
  "name": "@waresmart/api",
  "scripts": {
    "dev": "nodemon --watch src -e ts --exec tsx src/index.ts",
    "build": "tsc",
    "db:push": "drizzle-kit push",
    "db:migrate": "drizzle-kit migrate",
    "db:studio": "drizzle-kit studio"
  }
}
```

- [ ] **Step 5: Create shared package**

```bash
mkdir -p packages/shared/src
cd packages/shared
pnpm init
pnpm add zod
pnpm add -D typescript
```

Create `packages/shared/package.json`:
```json
{
  "name": "@waresmart/shared",
  "main": "./src/index.ts",
  "exports": { ".": "./src/index.ts" }
}
```

Create `packages/shared/src/index.ts`:
```typescript
export * from './schemas/item'
export * from './schemas/order'
export * from './schemas/warehouse'
export * from './schemas/user'
export * from './types'
```

- [ ] **Step 6: Create docker-compose.yml**

```yaml
version: '3.9'
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: waresmart
      POSTGRES_USER: waresmart
      POSTGRES_PASSWORD: waresmart_dev
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

volumes:
  postgres_data:
  redis_data:
```

- [ ] **Step 7: Create .env.example**

```bash
# Database
DATABASE_URL=postgresql://waresmart:waresmart_dev@localhost:5432/waresmart

# Redis
REDIS_URL=redis://localhost:6379

# Auth
NEXTAUTH_SECRET=your-secret-here-min-32-chars
NEXTAUTH_URL=http://localhost:3000
JWT_SECRET=your-jwt-secret-here

# API
API_URL=http://localhost:3001
NEXT_PUBLIC_API_URL=http://localhost:3001
```

Copy to `.env` and fill in values.

- [ ] **Step 8: Start Docker services and verify**

```bash
docker compose up -d
docker compose ps
```
Expected: both `postgres` and `redis` show `running`.

- [ ] **Step 9: Commit**

```bash
git init
git add .
git commit -m "feat: monorepo scaffold — Next.js + Fastify + PostgreSQL + Redis"
```

---

### Task 0.2: Database Schema

**Files:**
- Create: `apps/api/src/db/index.ts`
- Create: `apps/api/src/db/schema/index.ts`
- Create: `apps/api/src/db/schema/users.ts`
- Create: `apps/api/src/db/schema/warehouses.ts`
- Create: `apps/api/src/db/schema/items.ts`
- Create: `apps/api/src/db/schema/orders.ts`
- Create: `apps/api/src/db/schema/finance.ts`
- Create: `apps/api/src/db/schema/audit.ts`
- Create: `apps/api/drizzle.config.ts`

- [ ] **Step 1: Create Drizzle config**

Create `apps/api/drizzle.config.ts`:
```typescript
import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: './src/db/schema/index.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
})
```

- [ ] **Step 2: Create users schema**

Create `apps/api/src/db/schema/users.ts`:
```typescript
import { pgTable, uuid, varchar, text, timestamp, pgEnum } from 'drizzle-orm/pg-core'

export const userRoleEnum = pgEnum('user_role', [
  'ADMIN', 'FINANCE', 'WAREHOUSE_STAFF', 'COMPLIANCE', 'AUDITOR'
])

export const organizations = pgTable('organizations', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  gstin: varchar('gstin', { length: 15 }),
  pan: varchar('pan', { length: 10 }),
  address: text('address'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  orgId: uuid('org_id').references(() => organizations.id).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  role: userRoleEnum('role').notNull().default('WAREHOUSE_STAFF'),
  isActive: text('is_active').notNull().default('true'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})
```

- [ ] **Step 3: Create warehouses schema**

Create `apps/api/src/db/schema/warehouses.ts`:
```typescript
import { pgTable, uuid, varchar, text, timestamp } from 'drizzle-orm/pg-core'
import { organizations } from './users'

export const warehouses = pgTable('warehouses', {
  id: uuid('id').primaryKey().defaultRandom(),
  orgId: uuid('org_id').references(() => organizations.id).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  gstin: varchar('gstin', { length: 15 }),
  address: text('address'),
  state: varchar('state', { length: 2 }).notNull(), // 2-char state code for GST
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
```

- [ ] **Step 4: Create items schema**

Create `apps/api/src/db/schema/items.ts`:
```typescript
import { pgTable, uuid, varchar, text, numeric, integer, timestamp, pgEnum, jsonb } from 'drizzle-orm/pg-core'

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
  attributes: jsonb('attributes'), // variant attributes (color, size, etc.)
  isActive: text('is_active').notNull().default('true'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const stockLedgerEntries = pgTable('stock_ledger_entries', {
  id: uuid('id').primaryKey().defaultRandom(),
  itemId: uuid('item_id').references(() => items.id).notNull(),
  warehouseId: uuid('warehouse_id').notNull(),
  binLocationId: uuid('bin_location_id'),
  qty: numeric('qty', { precision: 12, scale: 3 }).notNull(), // positive = in, negative = out
  rate: numeric('rate', { precision: 12, scale: 2 }), // cost rate at time of entry
  entryType: varchar('entry_type', { length: 50 }).notNull(), // GRN | DISPATCH | ADJUSTMENT | TRANSFER_IN | TRANSFER_OUT
  refType: varchar('ref_type', { length: 50 }), // PO | SO | ADJUSTMENT
  refId: uuid('ref_id'),
  narration: text('narration'),
  createdBy: uuid('created_by').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})
```

- [ ] **Step 5: Create orders schema**

Create `apps/api/src/db/schema/orders.ts`:
```typescript
import { pgTable, uuid, varchar, text, numeric, integer, timestamp, pgEnum, boolean } from 'drizzle-orm/pg-core'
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
  status: varchar('status', { length: 20 }).notNull().default('PENDING'), // PENDING | IN_PROGRESS | COMPLETED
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
  status: varchar('status', { length: 30 }).notNull().default('PACKED'), // PACKED | DISPATCHED | IN_TRANSIT | DELIVERED
  dispatchedAt: timestamp('dispatched_at'),
  deliveredAt: timestamp('delivered_at'),
  eWayBillNumber: varchar('e_way_bill_number', { length: 20 }),
})
```

- [ ] **Step 6: Create finance schema**

Create `apps/api/src/db/schema/finance.ts`:
```typescript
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
  refType: varchar('ref_type', { length: 50 }), // GRN | INVOICE | PAYMENT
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
  irn: varchar('irn', { length: 100 }), // e-Invoice reference number (mock for demo)
  status: varchar('status', { length: 20 }).notNull().default('DRAFT'), // DRAFT | ISSUED | CANCELLED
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
```

- [ ] **Step 7: Create audit schema**

Create `apps/api/src/db/schema/audit.ts`:
```typescript
import { pgTable, uuid, varchar, text, timestamp, jsonb } from 'drizzle-orm/pg-core'

export const auditLog = pgTable('audit_log', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull(),
  action: varchar('action', { length: 20 }).notNull(), // CREATE | UPDATE | DELETE
  tableName: varchar('table_name', { length: 100 }).notNull(),
  recordId: uuid('record_id').notNull(),
  oldData: jsonb('old_data'),
  newData: jsonb('new_data'),
  ipAddress: varchar('ip_address', { length: 45 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})
```

- [ ] **Step 8: Create schema index**

Create `apps/api/src/db/schema/index.ts`:
```typescript
export * from './users'
export * from './warehouses'
export * from './items'
export * from './orders'
export * from './finance'
export * from './audit'
```

- [ ] **Step 9: Create Drizzle DB client**

Create `apps/api/src/db/index.ts`:
```typescript
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

const connectionString = process.env.DATABASE_URL!
const client = postgres(connectionString)
export const db = drizzle(client, { schema })
export type DB = typeof db
```

- [ ] **Step 10: Push schema to database**

```bash
cd apps/api
DATABASE_URL=postgresql://waresmart:waresmart_dev@localhost:5432/waresmart pnpm db:push
```
Expected: all tables created, no errors.

- [ ] **Step 11: Commit**

```bash
git add .
git commit -m "feat: database schema — all core tables via Drizzle ORM"
```

---

### Task 0.3: Auth & API Foundation

**Files:**
- Create: `apps/api/src/index.ts`
- Create: `apps/api/src/plugins/auth.ts`
- Create: `apps/api/src/routes/auth.ts`
- Create: `apps/web/src/lib/auth.ts` (NextAuth config)
- Create: `apps/web/src/app/api/auth/[...nextauth]/route.ts`
- Create: `apps/web/src/middleware.ts`

- [ ] **Step 1: Write failing test for login endpoint**

Create `apps/api/src/routes/auth.test.ts`:
```typescript
import { describe, it, expect, beforeAll } from 'vitest'
import { buildApp } from '../index'

describe('POST /auth/login', () => {
  let app: Awaited<ReturnType<typeof buildApp>>

  beforeAll(async () => {
    app = await buildApp()
    await app.ready()
  })

  it('returns 401 for invalid credentials', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'bad@test.com', password: 'wrong' }
    })
    expect(res.statusCode).toBe(401)
  })

  it('returns token for valid credentials', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'admin@waresmart.com', password: 'admin123' }
    })
    expect(res.statusCode).toBe(200)
    const body = JSON.parse(res.body)
    expect(body.token).toBeDefined()
    expect(body.user.role).toBe('ADMIN')
  })
})
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
cd apps/api
pnpm add -D vitest
pnpm vitest run src/routes/auth.test.ts
```
Expected: FAIL — `buildApp` not found.

- [ ] **Step 3: Create Fastify app entry point**

Create `apps/api/src/index.ts`:
```typescript
import Fastify from 'fastify'
import cors from '@fastify/cors'
import jwt from '@fastify/jwt'
import { authRoutes } from './routes/auth'

export async function buildApp() {
  const app = Fastify({ logger: process.env.NODE_ENV !== 'test' })

  await app.register(cors, {
    origin: process.env.WEB_URL || 'http://localhost:3000',
    credentials: true,
  })

  await app.register(jwt, {
    secret: process.env.JWT_SECRET || 'dev-secret-change-in-prod',
  })

  app.addHook('onRequest', async (request, reply) => {
    const publicRoutes = ['/auth/login', '/health']
    if (publicRoutes.includes(request.url)) return
    try {
      await request.jwtVerify()
    } catch {
      reply.status(401).send({ error: 'Unauthorized' })
    }
  })

  await app.register(authRoutes, { prefix: '/auth' })

  app.get('/health', async () => ({ status: 'ok' }))

  return app
}

if (process.env.NODE_ENV !== 'test') {
  buildApp().then(app => {
    app.listen({ port: 3001, host: '0.0.0.0' }, (err) => {
      if (err) { console.error(err); process.exit(1) }
      console.log('API running on http://localhost:3001')
    })
  })
}
```

- [ ] **Step 4: Create auth routes with seed admin user**

Create `apps/api/src/routes/auth.ts`:
```typescript
import { FastifyInstance } from 'fastify'
import { db } from '../db'
import { users, organizations } from '../db/schema'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import bcrypt from 'bcrypt'

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
})

export async function authRoutes(app: FastifyInstance) {
  // Seed admin user on first run
  app.addHook('onReady', async () => {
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
    }
  })

  app.post('/login', async (request, reply) => {
    const { email, password } = loginSchema.parse(request.body)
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
    })
    return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } }
  })

  app.get('/me', async (request) => {
    const payload = request.user as { id: string; email: string; role: string; orgId: string }
    return payload
  })
}
```

```bash
cd apps/api && pnpm add bcrypt @types/bcrypt
```

- [ ] **Step 5: Run test to confirm it passes**

```bash
pnpm vitest run src/routes/auth.test.ts
```
Expected: 2 PASS.

- [ ] **Step 6: Configure NextAuth in web app**

```bash
cd apps/web && pnpm add next-auth@beta
```

Create `apps/web/src/lib/auth.ts`:
```typescript
import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const res = await fetch(`${process.env.API_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(credentials),
        })
        if (!res.ok) return null
        const data = await res.json()
        return { ...data.user, accessToken: data.token }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.accessToken = (user as any).accessToken
        token.role = (user as any).role
      }
      return token
    },
    async session({ session, token }) {
      session.user = { ...session.user, role: token.role as string }
      ;(session as any).accessToken = token.accessToken
      return session
    },
  },
  pages: { signIn: '/login' },
})
```

Create `apps/web/src/app/api/auth/[...nextauth]/route.ts`:
```typescript
import { handlers } from '@/lib/auth'
export const { GET, POST } = handlers
```

Create `apps/web/src/middleware.ts`:
```typescript
export { auth as middleware } from '@/lib/auth'
export const config = {
  matcher: ['/((?!api|_next/static|_next/image|login|favicon.ico).*)'],
}
```

- [ ] **Step 7: Commit**

```bash
git add .
git commit -m "feat: auth — Fastify JWT + NextAuth credentials provider + RBAC middleware"
```

---

## Phase 1 — Core UI Shell & Navigation

### Task 1.1: Layout, Sidebar & Login Page

**Files:**
- Create: `apps/web/src/app/(auth)/login/page.tsx`
- Create: `apps/web/src/app/(dashboard)/layout.tsx`
- Create: `apps/web/src/components/layout/sidebar.tsx`
- Create: `apps/web/src/components/layout/header.tsx`
- Create: `apps/web/src/components/layout/nav-items.ts`
- Modify: `apps/web/src/app/globals.css`

- [ ] **Step 1: Install shadcn/ui and components**

```bash
cd apps/web
npx shadcn@latest init
# Choose: Default style, Zinc base color, CSS variables yes
npx shadcn@latest add button input label card badge toast dropdown-menu separator sheet dialog table form select
```

- [ ] **Step 2: Create login page**

Create `apps/web/src/app/(auth)/login/page.tsx`:
```tsx
'use client'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function LoginPage() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const form = new FormData(e.currentTarget)
    const result = await signIn('credentials', {
      email: form.get('email'),
      password: form.get('password'),
      redirect: false,
    })
    if (result?.error) {
      setError('Invalid email or password')
      setLoading(false)
    } else {
      router.push('/dashboard')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-center">WareSmart ERP</CardTitle>
          <p className="text-center text-muted-foreground text-sm">Sign in to your account</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required placeholder="admin@waresmart.com" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" required placeholder="••••••••" />
            </div>
            {error && <p className="text-sm text-red-500">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
```

- [ ] **Step 3: Create nav items config**

Create `apps/web/src/components/layout/nav-items.ts`:
```typescript
import {
  LayoutDashboard, Package, ShoppingCart, Truck, Factory,
  Receipt, BarChart3, Users, Settings, FileText
} from 'lucide-react'

export type NavItem = {
  label: string
  href: string
  icon: any
  roles?: string[]
  children?: NavItem[]
}

export const navItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  {
    label: 'Inventory', href: '/inventory', icon: Package,
    children: [
      { label: 'Items', href: '/inventory/items', icon: Package },
      { label: 'Stock Levels', href: '/inventory/stock', icon: BarChart3 },
      { label: 'Adjustments', href: '/inventory/adjustments', icon: FileText },
    ]
  },
  {
    label: 'Purchases', href: '/purchases', icon: ShoppingCart,
    children: [
      { label: 'Purchase Orders', href: '/purchases/orders', icon: ShoppingCart },
      { label: 'Vendors', href: '/purchases/vendors', icon: Users },
      { label: 'GRN', href: '/purchases/grn', icon: FileText },
    ]
  },
  {
    label: 'Sales', href: '/sales', icon: Receipt,
    children: [
      { label: 'Sales Orders', href: '/sales/orders', icon: Receipt },
      { label: 'Customers', href: '/sales/customers', icon: Users },
      { label: 'Invoices', href: '/sales/invoices', icon: FileText },
    ]
  },
  {
    label: 'Warehouse', href: '/warehouse', icon: Factory,
    children: [
      { label: 'Pick Lists', href: '/warehouse/picklists', icon: FileText },
      { label: 'Dispatch', href: '/warehouse/dispatch', icon: Truck },
      { label: 'Locations', href: '/warehouse/locations', icon: Factory },
    ]
  },
  {
    label: 'Finance', href: '/finance', icon: Receipt,
    roles: ['ADMIN', 'FINANCE'],
    children: [
      { label: 'General Ledger', href: '/finance/gl', icon: FileText },
      { label: 'GST Reports', href: '/finance/gst', icon: BarChart3 },
      { label: 'AR Aging', href: '/finance/ar', icon: FileText },
      { label: 'AP Aging', href: '/finance/ap', icon: FileText },
    ]
  },
  {
    label: 'Reports', href: '/reports', icon: BarChart3,
    children: [
      { label: 'Inventory Valuation', href: '/reports/valuation', icon: BarChart3 },
      { label: 'Stock Movement', href: '/reports/movement', icon: FileText },
      { label: 'Order Fulfillment', href: '/reports/fulfillment', icon: FileText },
    ]
  },
  { label: 'Settings', href: '/settings', icon: Settings, roles: ['ADMIN'] },
]
```

- [ ] **Step 4: Create sidebar component**

Create `apps/web/src/components/layout/sidebar.tsx`:
```tsx
'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { ChevronDown, ChevronRight, Warehouse } from 'lucide-react'
import { navItems, type NavItem } from './nav-items'
import { cn } from '@/lib/utils'
import { useSession } from 'next-auth/react'

function NavItemComponent({ item, depth = 0 }: { item: NavItem; depth?: number }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(pathname.startsWith(item.href))
  const { data: session } = useSession()
  const role = (session?.user as any)?.role

  if (item.roles && !item.roles.includes(role)) return null

  const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
  const Icon = item.icon

  if (item.children) {
    return (
      <div>
        <button
          onClick={() => setOpen(!open)}
          className={cn(
            'w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md hover:bg-accent transition-colors',
            isActive && 'bg-accent font-medium',
            depth > 0 && 'pl-6'
          )}
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span className="flex-1 text-left">{item.label}</span>
          {open ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
        </button>
        {open && (
          <div className="mt-1">
            {item.children.map(child => (
              <NavItemComponent key={child.href} item={child} depth={depth + 1} />
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <Link
      href={item.href}
      className={cn(
        'flex items-center gap-2 px-3 py-2 text-sm rounded-md hover:bg-accent transition-colors',
        isActive && 'bg-accent font-medium',
        depth > 0 && 'pl-8'
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {item.label}
    </Link>
  )
}

export function Sidebar() {
  return (
    <aside className="w-60 border-r bg-background flex flex-col h-screen fixed left-0 top-0">
      <div className="p-4 border-b flex items-center gap-2">
        <Warehouse className="h-6 w-6 text-primary" />
        <span className="font-bold text-lg">WareSmart</span>
      </div>
      <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {navItems.map(item => (
          <NavItemComponent key={item.href} item={item} />
        ))}
      </nav>
    </aside>
  )
}
```

- [ ] **Step 5: Create dashboard layout**

Create `apps/web/src/app/(dashboard)/layout.tsx`:
```tsx
import { Sidebar } from '@/components/layout/sidebar'
import { Header } from '@/components/layout/header'
import { SessionProvider } from 'next-auth/react'
import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session) redirect('/login')

  return (
    <SessionProvider session={session}>
      <div className="flex h-screen">
        <Sidebar />
        <div className="flex-1 ml-60 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto p-6 bg-gray-50">
            {children}
          </main>
        </div>
      </div>
    </SessionProvider>
  )
}
```

Create `apps/web/src/components/layout/header.tsx`:
```tsx
'use client'
import { signOut, useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export function Header() {
  const { data: session } = useSession()
  const user = session?.user as any

  return (
    <header className="border-b bg-background px-6 py-3 flex items-center justify-between">
      <div />
      <div className="flex items-center gap-3">
        <Badge variant="outline">{user?.role}</Badge>
        <span className="text-sm text-muted-foreground">{user?.name || user?.email}</span>
        <Button variant="ghost" size="sm" onClick={() => signOut({ callbackUrl: '/login' })}>
          Sign out
        </Button>
      </div>
    </header>
  )
}
```

- [ ] **Step 6: Start dev servers and verify login works**

```bash
# Terminal 1
cd apps/api && pnpm dev

# Terminal 2
cd apps/web && pnpm dev
```

Open http://localhost:3000 → should redirect to /login → login with admin@waresmart.com / admin123 → should show dashboard shell with sidebar.

- [ ] **Step 7: Commit**

```bash
git add .
git commit -m "feat: dashboard shell — sidebar navigation, login page, RBAC-filtered nav"
```

---

### Task 1.2: Dashboard Home Page

**Files:**
- Create: `apps/web/src/app/(dashboard)/dashboard/page.tsx`
- Create: `apps/api/src/routes/dashboard.ts`
- Create: `apps/web/src/lib/api-client.ts`

- [ ] **Step 1: Create API client utility**

Create `apps/web/src/lib/api-client.ts`:
```typescript
import { auth } from './auth'

const API_URL = process.env.API_URL || 'http://localhost:3001'

export async function apiGet<T>(path: string): Promise<T> {
  const session = await auth()
  const token = (session as any)?.accessToken
  const res = await fetch(`${API_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    next: { revalidate: 30 },
  })
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}
```

- [ ] **Step 2: Create dashboard stats API endpoint**

In `apps/api/src/routes/dashboard.ts`:
```typescript
import { FastifyInstance } from 'fastify'
import { db } from '../db'
import { salesOrders, purchaseOrders, stockLedgerEntries, items } from '../db/schema'
import { sql, eq, gte } from 'drizzle-orm'

export async function dashboardRoutes(app: FastifyInstance) {
  app.get('/stats', async () => {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)

    const [soCount] = await db.select({ count: sql<number>`count(*)` })
      .from(salesOrders)
      .where(gte(salesOrders.createdAt, thirtyDaysAgo))

    const [poCount] = await db.select({ count: sql<number>`count(*)` })
      .from(purchaseOrders)
      .where(gte(purchaseOrders.createdAt, thirtyDaysAgo))

    const [totalRevenue] = await db.select({ total: sql<number>`coalesce(sum(total_amount), 0)` })
      .from(salesOrders)
      .where(eq(salesOrders.status, 'DISPATCHED'))

    const [itemCount] = await db.select({ count: sql<number>`count(*)` }).from(items)

    return {
      salesOrdersThisMonth: Number(soCount.count),
      purchaseOrdersThisMonth: Number(poCount.count),
      totalRevenue: Number(totalRevenue.total),
      totalItems: Number(itemCount.count),
    }
  })
}
```

Register in `apps/api/src/index.ts`:
```typescript
import { dashboardRoutes } from './routes/dashboard'
// add inside buildApp():
await app.register(dashboardRoutes, { prefix: '/dashboard' })
```

- [ ] **Step 3: Create dashboard page**

Create `apps/web/src/app/(dashboard)/dashboard/page.tsx`:
```tsx
import { apiGet } from '@/lib/api-client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ShoppingCart, Receipt, Package, TrendingUp } from 'lucide-react'

type DashboardStats = {
  salesOrdersThisMonth: number
  purchaseOrdersThisMonth: number
  totalRevenue: number
  totalItems: number
}

export default async function DashboardPage() {
  let stats: DashboardStats
  try {
    stats = await apiGet<DashboardStats>('/dashboard/stats')
  } catch {
    stats = { salesOrdersThisMonth: 0, purchaseOrdersThisMonth: 0, totalRevenue: 0, totalItems: 0 }
  }

  const cards = [
    { title: 'Sales Orders (30d)', value: stats.salesOrdersThisMonth, icon: Receipt, color: 'text-blue-600' },
    { title: 'Purchase Orders (30d)', value: stats.purchaseOrdersThisMonth, icon: ShoppingCart, color: 'text-purple-600' },
    { title: 'Total Revenue', value: `₹${stats.totalRevenue.toLocaleString('en-IN')}`, icon: TrendingUp, color: 'text-green-600' },
    { title: 'Total Items', value: stats.totalItems, icon: Package, color: 'text-orange-600' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Welcome to WareSmart ERP</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(card => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{card.title}</CardTitle>
              <card.icon className={`h-5 w-5 ${card.color}`} />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{card.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Compliance Calendar</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            {[
              { label: 'GSTR-1 Filing', date: '11 May 2026', daysLeft: 19, color: 'text-yellow-600' },
              { label: 'GSTR-3B Filing', date: '20 May 2026', daysLeft: 28, color: 'text-green-600' },
              { label: 'TDS Deposit (194C)', date: '7 May 2026', daysLeft: 15, color: 'text-yellow-600' },
              { label: 'SEBI Quarterly Results', date: '30 May 2026', daysLeft: 38, color: 'text-green-600' },
            ].map(d => (
              <div key={d.label} className="flex items-center justify-between py-1 border-b last:border-0">
                <span>{d.label}</span>
                <div className="flex items-center gap-3">
                  <span className="text-muted-foreground">{d.date}</span>
                  <span className={`font-medium ${d.color}`}>{d.daysLeft}d left</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
```

- [ ] **Step 4: Verify dashboard loads with stats**

Open http://localhost:3000/dashboard — should show 4 KPI cards + compliance calendar.

- [ ] **Step 5: Commit**

```bash
git add .
git commit -m "feat: dashboard home — KPI cards, compliance calendar widget"
```

---

## Phase 2 — Inventory Module

### Task 2.1: Item Master CRUD

**Files:**
- Create: `apps/api/src/routes/items.ts`
- Create: `apps/web/src/app/(dashboard)/inventory/items/page.tsx`
- Create: `apps/web/src/app/(dashboard)/inventory/items/new/page.tsx`
- Create: `apps/web/src/app/(dashboard)/inventory/items/[id]/page.tsx`
- Create: `apps/web/src/components/items/item-form.tsx`
- Create: `apps/web/src/components/items/items-table.tsx`
- Create: `packages/shared/src/schemas/item.ts`

- [ ] **Step 1: Create shared item schema**

Create `packages/shared/src/schemas/item.ts`:
```typescript
import { z } from 'zod'

export const createItemSchema = z.object({
  sku: z.string().min(1).max(100),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  itemGroupId: z.string().uuid().optional(),
  uom: z.enum(['PCS', 'KG', 'LTR', 'MTR', 'BOX', 'CARTON', 'PALLET']).default('PCS'),
  hsnCode: z.string().length(8, 'HSN code must be 8 digits'),
  gstRate: z.number().min(0).max(28),
  valuationMethod: z.enum(['FIFO', 'WEIGHTED_AVERAGE']).default('WEIGHTED_AVERAGE'),
  reorderPoint: z.number().min(0).default(0),
  safetyStock: z.number().min(0).default(0),
  lengthCm: z.number().optional(),
  widthCm: z.number().optional(),
  heightCm: z.number().optional(),
  weightKg: z.number().optional(),
})

export type CreateItemInput = z.infer<typeof createItemSchema>
```

- [ ] **Step 2: Create items API routes**

Create `apps/api/src/routes/items.ts`:
```typescript
import { FastifyInstance } from 'fastify'
import { db } from '../db'
import { items, itemGroups } from '../db/schema'
import { eq, ilike, desc } from 'drizzle-orm'
import { createItemSchema } from '@waresmart/shared'

export async function itemRoutes(app: FastifyInstance) {
  // List items with search
  app.get('/', async (request) => {
    const { search, page = 1, limit = 50 } = request.query as any
    const offset = (Number(page) - 1) * Number(limit)

    let query = db.select().from(items)
    if (search) {
      return db.select().from(items).where(ilike(items.name, `%${search}%`)).limit(Number(limit)).offset(offset)
    }
    return db.select().from(items).orderBy(desc(items.createdAt)).limit(Number(limit)).offset(offset)
  })

  // Get single item
  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const item = await db.query.items.findFirst({ where: eq(items.id, id) })
    if (!item) return reply.status(404).send({ error: 'Item not found' })
    return item
  })

  // Create item
  app.post('/', async (request, reply) => {
    const user = request.user as { id: string; role: string }
    if (!['ADMIN', 'WAREHOUSE_STAFF'].includes(user.role)) {
      return reply.status(403).send({ error: 'Forbidden' })
    }
    const data = createItemSchema.parse(request.body)
    const [item] = await db.insert(items).values({
      ...data,
      gstRate: String(data.gstRate),
      reorderPoint: String(data.reorderPoint),
      safetyStock: String(data.safetyStock),
      lengthCm: data.lengthCm ? String(data.lengthCm) : null,
      widthCm: data.widthCm ? String(data.widthCm) : null,
      heightCm: data.heightCm ? String(data.heightCm) : null,
      weightKg: data.weightKg ? String(data.weightKg) : null,
    }).returning()
    reply.status(201).send(item)
  })

  // Update item
  app.put('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const data = createItemSchema.partial().parse(request.body)
    const [updated] = await db.update(items)
      .set({ ...data, gstRate: data.gstRate ? String(data.gstRate) : undefined })
      .where(eq(items.id, id)).returning()
    if (!updated) return reply.status(404).send({ error: 'Item not found' })
    return updated
  })

  // List item groups
  app.get('/groups/list', async () => {
    return db.select().from(itemGroups).orderBy(itemGroups.name)
  })

  // Create item group
  app.post('/groups', async (request, reply) => {
    const { name, description } = request.body as { name: string; description?: string }
    const [group] = await db.insert(itemGroups).values({ name, description }).returning()
    reply.status(201).send(group)
  })
}
```

Register in `apps/api/src/index.ts`:
```typescript
import { itemRoutes } from './routes/items'
await app.register(itemRoutes, { prefix: '/items' })
```

- [ ] **Step 3: Create items table component**

Create `apps/web/src/components/items/items-table.tsx`:
```tsx
'use client'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import {
  createColumnHelper, flexRender, getCoreRowModel, useReactTable,
  getPaginationRowModel, getFilteredRowModel,
} from '@tanstack/react-table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useState } from 'react'
import { useSession } from 'next-auth/react'

type Item = {
  id: string; sku: string; name: string; uom: string;
  hsnCode: string; gstRate: string; valuationMethod: string; isActive: string
}

const col = createColumnHelper<Item>()

const columns = [
  col.accessor('sku', { header: 'SKU' }),
  col.accessor('name', { header: 'Name' }),
  col.accessor('uom', { header: 'UoM' }),
  col.accessor('hsnCode', { header: 'HSN Code' }),
  col.accessor('gstRate', { header: 'GST %', cell: info => `${info.getValue()}%` }),
  col.accessor('valuationMethod', { header: 'Valuation', cell: info =>
    <Badge variant="outline">{info.getValue()}</Badge>
  }),
  col.accessor('isActive', { header: 'Status', cell: info =>
    <Badge variant={info.getValue() === 'true' ? 'default' : 'secondary'}>
      {info.getValue() === 'true' ? 'Active' : 'Inactive'}
    </Badge>
  }),
]

export function ItemsTable() {
  const router = useRouter()
  const { data: session } = useSession()
  const [search, setSearch] = useState('')

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['items', search],
    queryFn: async () => {
      const token = (session as any)?.accessToken
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/items?search=${search}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      return res.json()
    },
    enabled: !!session,
  })

  const table = useReactTable({
    data: items,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })

  if (isLoading) return <div className="p-4 text-muted-foreground">Loading items...</div>

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Input
          placeholder="Search items..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="max-w-xs"
        />
      </div>
      <div className="border rounded-md">
        <table className="w-full text-sm">
          <thead>
            {table.getHeaderGroups().map(hg => (
              <tr key={hg.id} className="border-b bg-muted/50">
                {hg.headers.map(h => (
                  <th key={h.id} className="px-4 py-3 text-left font-medium text-muted-foreground">
                    {flexRender(h.column.columnDef.header, h.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map(row => (
              <tr
                key={row.id}
                className="border-b hover:bg-muted/30 cursor-pointer"
                onClick={() => router.push(`/inventory/items/${row.original.id}`)}
              >
                {row.getVisibleCells().map(cell => (
                  <td key={cell.id} className="px-4 py-3">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">No items found</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{items.length} items</p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Previous</Button>
          <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Next</Button>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Create item form component**

Create `apps/web/src/components/items/item-form.tsx`:
```tsx
'use client'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createItemSchema, type CreateItemInput } from '@waresmart/shared'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

const GST_RATES = [0, 5, 12, 18, 28]

export function ItemForm({ defaultValues }: { defaultValues?: Partial<CreateItemInput> }) {
  const { data: session } = useSession()
  const router = useRouter()
  const [saving, setSaving] = useState(false)

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<CreateItemInput>({
    resolver: zodResolver(createItemSchema),
    defaultValues: { uom: 'PCS', valuationMethod: 'WEIGHTED_AVERAGE', gstRate: 18, ...defaultValues },
  })

  async function onSubmit(data: CreateItemInput) {
    setSaving(true)
    const token = (session as any)?.accessToken
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    })
    if (res.ok) {
      router.push('/inventory/items')
      router.refresh()
    }
    setSaving(false)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-2xl">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>SKU *</Label>
          <Input {...register('sku')} placeholder="SKU-001" />
          {errors.sku && <p className="text-xs text-red-500">{errors.sku.message}</p>}
        </div>
        <div className="space-y-1">
          <Label>Item Name *</Label>
          <Input {...register('name')} placeholder="Cotton T-Shirt" />
          {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
        </div>
        <div className="space-y-1">
          <Label>HSN Code * (8 digits)</Label>
          <Input {...register('hsnCode')} placeholder="61091000" maxLength={8} />
          {errors.hsnCode && <p className="text-xs text-red-500">{errors.hsnCode.message}</p>}
        </div>
        <div className="space-y-1">
          <Label>GST Rate *</Label>
          <Select onValueChange={v => setValue('gstRate', Number(v))} defaultValue="18">
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {GST_RATES.map(r => <SelectItem key={r} value={String(r)}>{r}%</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Unit of Measure</Label>
          <Select onValueChange={v => setValue('uom', v as any)} defaultValue="PCS">
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {['PCS', 'KG', 'LTR', 'MTR', 'BOX', 'CARTON', 'PALLET'].map(u =>
                <SelectItem key={u} value={u}>{u}</SelectItem>
              )}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Valuation Method</Label>
          <Select onValueChange={v => setValue('valuationMethod', v as any)} defaultValue="WEIGHTED_AVERAGE">
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="FIFO">FIFO (Ind AS 2)</SelectItem>
              <SelectItem value="WEIGHTED_AVERAGE">Weighted Average</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Reorder Point</Label>
          <Input type="number" {...register('reorderPoint', { valueAsNumber: true })} placeholder="10" />
        </div>
        <div className="space-y-1">
          <Label>Safety Stock</Label>
          <Input type="number" {...register('safetyStock', { valueAsNumber: true })} placeholder="5" />
        </div>
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Item'}</Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
      </div>
    </form>
  )
}
```

- [ ] **Step 5: Create items list page**

Create `apps/web/src/app/(dashboard)/inventory/items/page.tsx`:
```tsx
import { Button } from '@/components/ui/button'
import { ItemsTable } from '@/components/items/items-table'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { QueryProvider } from '@/components/providers/query-provider'

export default function ItemsPage() {
  return (
    <QueryProvider>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Items</h1>
            <p className="text-muted-foreground text-sm">Manage your product catalog</p>
          </div>
          <Button asChild>
            <Link href="/inventory/items/new"><Plus className="h-4 w-4 mr-1" /> New Item</Link>
          </Button>
        </div>
        <ItemsTable />
      </div>
    </QueryProvider>
  )
}
```

Create `apps/web/src/app/(dashboard)/inventory/items/new/page.tsx`:
```tsx
import { ItemForm } from '@/components/items/item-form'
import { QueryProvider } from '@/components/providers/query-provider'

export default function NewItemPage() {
  return (
    <QueryProvider>
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">New Item</h1>
        <ItemForm />
      </div>
    </QueryProvider>
  )
}
```

Create `apps/web/src/components/providers/query-provider.tsx`:
```tsx
'use client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient())
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
```

- [ ] **Step 6: Verify items CRUD works end-to-end**

1. Navigate to /inventory/items — should show empty table
2. Click "New Item" → fill form → save → redirects to list → item appears
3. Click item → detail page shows

- [ ] **Step 7: Commit**

```bash
git add .
git commit -m "feat: item master CRUD — item groups, variants, HSN/GST, valuation method"
```

---

## Phase 3 — Purchase Orders & GRN

### Task 3.1: Vendor Management + Purchase Orders

*(Plan continues with same pattern — vendors CRUD, PO creation form, PO approval workflow, GRN creation, 3-way matching, stock ledger auto-update on GRN save)*

See `PLAN_STATUS.md` for current task checkpoint.

---

## Phase 4 — Sales Orders & Dispatch

### Task 4.1: Customer Management + Sales Orders

*(SO creation, pick list auto-generation, pick execution screen, packing station, dispatch, stock decremented on dispatch)*

---

## Phase 5 — Finance & GST

### Task 5.1: GST Invoice Generation

*(Auto-generated GST invoice on SO dispatch, CGST/SGST/IGST logic, PDF via @react-pdf/renderer, GL entries auto-posted, e-Invoice IRN mock)*

### Task 5.2: GST Reports

*(GSTR-1 data extract, GSTR-3B summary, AR/AP aging tables)*

---

## Phase 6 — Reports & Demo Polish

### Task 6.1: Inventory Valuation Report

*(FIFO/WA valuation report, stock movement ledger, inventory ageing)*

### Task 6.2: Executive Dashboard Charts

*(Revenue trend chart with Recharts, order fulfillment rate, top items by stock value)*

### Task 6.3: Seed Data & Demo Script

*(Realistic seed data: 3 warehouses, 50 items, 10 vendors, 10 customers, 20 POs, 30 SOs in various statuses)*

---

## Session Resume Protocol

At the start of each new Claude session:

```bash
cat /Users/phanindradurga/Desktop/WorkSpace/Nextjs/ERP/docs/superpowers/plans/PLAN_STATUS.md
git log --oneline -15
```

Then say: **"Continue the WareSmart ERP build from where we left off."**

Claude will read the status file and resume from the next unchecked task.
