# WareSmart ERP — Demo Design Spec

**Version:** 1.0  
**Date:** 2026-04-22  
**Scope:** Solo developer + Claude sessions, demo-first delivery  
**Source PRD:** `PRD/WMS_ERP_PRD_v2_Complete.pdf` (v2.0, April 2026)

---

## 1. Demo Goal

Build a **functional, end-to-end web application** (no mocks, real backend + database) that demonstrates:

1. **Inventory Management** — item master, stock levels, warehouses
2. **Order Management** — Purchase Orders (PO → GRN → stock in), Sales Orders (SO → dispatch → invoice)
3. **Warehouse Operations** — receive goods, pick/pack, dispatch
4. **Finance & Compliance** — GST-compliant invoice generation, basic GL, dashboard KPIs
5. **Reporting** — inventory valuation, order fulfillment, executive dashboard

AI features (Zia demand forecasting, NLP query, agentic workflows) are **excluded from demo scope**.  
Mobile app is **excluded from demo scope** (Phase 2).

---

## 2. Tech Stack

### Frontend
| Concern | Choice |
|---|---|
| Framework | Next.js 15 (App Router, React Server Components) |
| UI Components | shadcn/ui + Radix UI |
| State (server) | TanStack Query v5 |
| State (client) | Zustand |
| Forms | React Hook Form + Zod |
| Tables | TanStack Table v8 (virtual scroll) |
| Charts | Recharts + Tremor |
| Styling | Tailwind CSS v4 |
| Icons | Lucide React |

### Backend
| Concern | Choice |
|---|---|
| Runtime | Node.js 22 (LTS) |
| Framework | Fastify 5 |
| Language | TypeScript 5 throughout |
| API Style | REST (primary) + tRPC (type-safe internal) |
| Auth | NextAuth.js v5 (credentials + JWT, RBAC middleware) |
| Background Jobs | BullMQ + Redis |
| File/PDF | @react-pdf/renderer (GST invoices) |
| Validation | Zod (shared frontend/backend schemas) |

### Database
| Layer | Technology | Purpose |
|---|---|---|
| Primary OLTP | PostgreSQL 16 | All transactional data — ACID, row-level security |
| Cache + Jobs | Redis 7 | Session store, BullMQ job queues, rate limiting |
| Search | PostgreSQL full-text search (pg_trgm) | Item search, order search — no Elasticsearch for demo |

> **Why PostgreSQL only for demo:** Eliminates ClickHouse/Elasticsearch operational overhead for demo. Full-text search via `pg_trgm` is sufficient for demo data volumes. ClickHouse added in Phase 3 for production scale.

### Infrastructure (Demo)
| Concern | Choice |
|---|---|
| Local Dev | Docker Compose (PostgreSQL + Redis) |
| Deployment | Vercel (Next.js) + Railway/Render (Fastify API + PostgreSQL + Redis) |
| ORM | Drizzle ORM (type-safe, lightweight, PostgreSQL-native) |
| Migrations | Drizzle Kit |

---

## 3. Architecture

```
Browser
  └── Next.js 15 (App Router)
        ├── Server Components → direct DB queries via Drizzle (read-heavy pages)
        ├── Client Components → TanStack Query → Fastify REST API
        └── API Routes → NextAuth (session management)

Fastify API (separate service)
  ├── /inventory  — items, warehouses, stock
  ├── /orders     — SO, PO, GRN
  ├── /warehouse  — pick lists, dispatch, putaway
  ├── /finance    — GL entries, invoices, GST
  └── /reports    — dashboard KPIs, inventory valuation

PostgreSQL 16
  ├── Core schema (items, warehouses, orders, finance)
  └── Audit log table (immutable append-only)

Redis 7
  ├── BullMQ (async jobs: PDF generation, GST filing queue)
  └── Session cache
```

---

## 4. Database Schema (Core Tables)

### Tenant & Users
- `organizations` — multi-tenant root (single org for demo)
- `users` — id, name, email, password_hash, role (ADMIN | WAREHOUSE_STAFF | FINANCE | COMPLIANCE | AUDITOR)
- `warehouses` — id, name, address, gstin, org_id

### Inventory
- `item_groups` — parent SKU groups (Cotton T-Shirt → variants)
- `items` — id, sku, name, item_group_id, uom, hsn_code, gst_rate, dimensions, weight, valuation_method (FIFO|WA)
- `item_variants` — color, size, material attributes per item
- `stock_ledger_entries` — immutable append-only stock movements (item_id, warehouse_id, qty, type, ref_id, created_at)
- `stock_summary` — materialized view of current stock per item per warehouse
- `bin_locations` — zone, rack, bin per warehouse

### Orders
- `vendors` — id, name, gstin, contact, payment_terms
- `customers` — id, name, gstin, contact, credit_limit
- `purchase_orders` — id, vendor_id, warehouse_id, status (DRAFT|APPROVED|RECEIVED|CLOSED)
- `po_line_items` — po_id, item_id, qty_ordered, rate, gst_rate
- `goods_receipt_notes` — id, po_id, warehouse_id, received_by, received_at
- `grn_line_items` — grn_id, item_id, qty_received, qty_accepted, qty_rejected
- `sales_orders` — id, customer_id, warehouse_id, status (DRAFT|CONFIRMED|PICKING|PACKED|DISPATCHED|DELIVERED|CANCELLED)
- `so_line_items` — so_id, item_id, qty, rate, discount, gst_rate

### Warehouse Ops
- `pick_lists` — id, so_id, assigned_to, status, created_at
- `pick_list_items` — pick_list_id, item_id, bin_location_id, qty_to_pick, qty_picked
- `shipments` — id, so_id, carrier, tracking_number, status, dispatched_at
- `shipment_packages` — shipment_id, package_no, weight, dimensions, items_json

### Finance
- `invoices` — id, so_id, invoice_number, gstin_seller, gstin_buyer, invoice_date, irn (e-invoice ref)
- `invoice_line_items` — invoice_id, item_id, qty, rate, taxable_value, cgst, sgst, igst, total
- `gl_entries` — id, account_code, debit, credit, ref_type, ref_id, narration, created_at
- `chart_of_accounts` — code, name, type (ASSET|LIABILITY|EQUITY|INCOME|EXPENSE)
- `tds_entries` — ref_id, vendor_id, section (194C|194Q), amount, deducted_at

### Audit
- `audit_log` — id, user_id, action (CREATE|UPDATE|DELETE), table_name, record_id, old_data, new_data, ip_address, created_at

---

## 5. Module Breakdown

### Module 1: Auth & Shell
- Login / logout with RBAC
- Sidebar navigation (role-filtered)
- Dashboard shell with compliance calendar widget

### Module 2: Item Master & Inventory
- Item Groups + variants CRUD
- Stock level view per warehouse
- Stock adjustment with reason codes
- Inventory valuation report (FIFO/Weighted Average)
- Inventory ageing report

### Module 3: Purchase Orders & GRN
- PO creation with line items (HSN, GST rate auto-fill from item master)
- PO approval workflow (dual approval for >INR 50L)
- GRN creation against PO — qty accepted/rejected
- 3-way matching status (PO ↔ GRN ↔ Vendor Bill)
- Stock auto-incremented on GRN save

### Module 4: Sales Orders & Fulfillment
- SO creation with customer, line items, pricing
- Proforma invoice generation (PDF)
- Pick list auto-generation from SO
- Pick list execution screen (item → bin → qty picked)
- Packing station — package creation
- Dispatch — shipment creation, tracking number entry
- Stock auto-decremented on dispatch
- GST Tax Invoice PDF (CGST/SGST/IGST logic based on inter/intra state)

### Module 5: Warehouse Operations
- Warehouse setup (zones, racks, bins)
- Putaway rules (item category → zone mapping)
- Inbound dashboard (ASN / pending GRNs)
- Outbound dashboard (pending pick lists, dispatch queue)
- Bin-to-bin transfer
- Cycle count workflow

### Module 6: Finance & GST
- Chart of accounts (Ind AS format)
- GL entries auto-posted on PO/GRN/SO/Invoice
- Accounts Payable aging
- Accounts Receivable aging
- GST summary (output tax, input ITC, net liability)
- GSTR-1 data extract (B2B invoice list)
- GSTR-3B summary auto-calculation
- TDS tracking (194C/194Q)

### Module 7: Reports & Dashboard
- Executive dashboard — revenue, EBITDA proxy, stock value, pending orders
- Inventory valuation report (Ind AS 2 — FIFO/WA)
- Stock movement ledger
- Order fulfillment rate KPI
- Vendor performance (lead time, fill rate)
- Compliance calendar (GST, TDS deadlines with countdown)

---

## 6. RBAC Matrix

| Feature | Admin | Finance | Warehouse Staff | Compliance | Auditor |
|---|---|---|---|---|---|
| Item Master | RW | R | R | R | R |
| Stock Adjustment | RW | — | RW | — | R |
| Purchase Orders | RW | RW | R | R | R |
| GRN | RW | R | RW | — | R |
| Sales Orders | RW | R | R | — | R |
| Dispatch | RW | — | RW | — | R |
| Invoices | RW | RW | — | R | R |
| GL Entries | R | RW | — | R | R |
| GST Reports | R | RW | — | RW | R |
| Audit Log | — | — | — | RW | R |
| User Management | RW | — | — | — | — |

---

## 7. GST Logic

- **Intra-state** (seller GSTIN state = buyer GSTIN state): CGST + SGST (each = GST rate / 2)
- **Inter-state** (different states): IGST (= full GST rate)
- HSN code mandatory on all invoice line items
- e-Invoice (IRN) — stub integration for demo (mock IRP response, real API in production)
- e-Way Bill — generated for orders >INR 50,000 (stub for demo)

---

## 8. Key UX Patterns

- **Sidebar navigation** — collapsible, role-filtered, active state
- **Data tables** — sortable, filterable, paginated (TanStack Table)
- **Forms** — inline validation (Zod), auto-save drafts
- **Status badges** — colour-coded (DRAFT=grey, CONFIRMED=blue, DISPATCHED=green, CANCELLED=red)
- **Audit trail** — every record has a "History" panel showing all changes
- **PDF preview** — GST invoice previewed in modal before download
- **Toast notifications** — all async actions (stock updated, PO approved, invoice generated)
- **Compliance calendar** — dashboard widget, countdown to GST/TDS deadlines

---

## 9. Demo Flow (End-to-End Walkthrough)

```
1. Login as Admin
2. Setup: Create warehouse → Add zones/bins → Create vendor → Create customer
3. Inventory: Create item group → Add item variants → Set reorder points
4. Purchase: Create PO → Approve → Create GRN → Stock increases → Vendor bill posted
5. Sales: Create SO → Pick list generated → Execute pick → Pack → Dispatch
6. Finance: GST invoice auto-generated → GL entries posted → AR updated
7. Reports: Dashboard shows updated KPIs → Inventory valuation → GST summary
```

This walkthrough covers all 3 demo pillars end-to-end in one session.

---

## 10. Out of Scope (Demo)

- Zia AI (demand forecasting, NLP, agentic workflows)
- Mobile app (React Native)
- Real e-Invoice IRP API (mocked)
- Real e-Way Bill API (mocked)
- Multi-tenancy (single org for demo)
- XBRL generation
- IoT / cold-chain
- Marketplace connectors (Amazon, Flipkart, etc.)
- AfterShip real integration (UI stub only)
- Deluge/Node-RED workflow builder

All above items move to **Phase 3 / Phase 4** post-demo.
