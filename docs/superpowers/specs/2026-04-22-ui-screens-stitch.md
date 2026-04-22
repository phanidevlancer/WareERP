# WareSmart ERP — Complete UI Screens & Navigation Spec
# (For Google Stitch / Figma UI Design)

**Date:** 2026-04-22  
**Purpose:** Complete screen-by-screen requirement for UI design  
**Design Tool:** Google Stitch  
**Style:** Professional B2B SaaS — clean, data-dense, Zoho Finance aesthetic

---

## Design System

### Colors
- **Primary:** Indigo-600 (#4F46E5)
- **Background:** Gray-50 (#F9FAFB)
- **Surface (cards):** White (#FFFFFF)
- **Border:** Gray-200 (#E5E7EB)
- **Text primary:** Gray-900 (#111827)
- **Text secondary:** Gray-500 (#6B7280)
- **Success:** Green-600 (#16A34A)
- **Warning:** Amber-500 (#F59E0B)
- **Danger:** Red-600 (#DC2626)
- **Info:** Blue-600 (#2563EB)

### Status Badge Colors
| Status | Color |
|---|---|
| DRAFT | Gray |
| CONFIRMED / APPROVED | Blue |
| IN PROGRESS / PICKING | Amber |
| PACKED / RECEIVED | Purple |
| DISPATCHED / CLOSED | Green |
| DELIVERED | Teal |
| CANCELLED | Red |

### Typography
- **Headings:** Inter Bold, 24px (page title), 18px (section), 14px (card title)
- **Body:** Inter Regular, 14px
- **Labels:** Inter Medium, 12px, uppercase, letter-spacing 0.05em
- **Monospace (SKU, invoice no):** JetBrains Mono, 13px

### Layout Grid
- **Sidebar width:** 240px (fixed left)
- **Header height:** 56px (fixed top)
- **Content area:** full width minus sidebar, scrollable
- **Content padding:** 24px
- **Card gap:** 16px
- **Table row height:** 48px

---

## Global Shell (Persistent Across All Screens)

### Left Sidebar
```
┌─────────────────────┐
│ 🏭 WareSmart ERP    │  ← Logo + brand name
├─────────────────────┤
│ 📊 Dashboard        │
│                     │
│ 📦 Inventory      ▼ │  ← Expandable group
│   Items             │
│   Stock Levels      │
│   Adjustments       │
│                     │
│ 🛒 Purchases      ▼ │
│   Purchase Orders   │
│   Vendors           │
│   GRN               │
│                     │
│ 🧾 Sales          ▼ │
│   Sales Orders      │
│   Customers         │
│   Invoices          │
│                     │
│ 🏗️ Warehouse      ▼ │
│   Pick Lists        │
│   Dispatch          │
│   Locations         │
│                     │
│ 💰 Finance        ▼ │  ← ADMIN/FINANCE only
│   General Ledger    │
│   GST Reports       │
│   AR Aging          │
│   AP Aging          │
│                     │
│ 📈 Reports        ▼ │
│   Inv. Valuation    │
│   Stock Movement    │
│   Order Fulfillment │
│                     │
│ ⚙️ Settings         │  ← ADMIN only
└─────────────────────┘
```

**Sidebar states:**
- Default: groups collapsed, active page highlighted with indigo background
- Hover: gray-100 background
- Active group: auto-expanded, active item has indigo-600 left border + indigo-50 bg

### Top Header
```
┌──────────────────────────────────────────────────────────────┐
│ [Page breadcrumb]              [ADMIN badge] John Doe [Logout]│
└──────────────────────────────────────────────────────────────┘
```
- Left: Breadcrumb (e.g. "Inventory > Items > New Item")
- Right: Role badge (colored by role) + user name + Sign Out button

---

## Screen 1: Login Page

**Route:** `/login`  
**Access:** Public (unauthenticated)

```
┌─────────────────────────────────────────────┐
│                                             │
│         🏭 WareSmart ERP                    │
│         Warehouse Management Platform       │
│                                             │
│  ┌──────────────────────────────────────┐   │
│  │         Sign in to your account      │   │
│  ├──────────────────────────────────────┤   │
│  │  Email                               │   │
│  │  [admin@waresmart.com              ] │   │
│  │                                      │   │
│  │  Password                            │   │
│  │  [••••••••••••••                   ] │   │
│  │                                      │   │
│  │  [⚠ Invalid email or password]       │   │← Error state
│  │                                      │   │
│  │  [      Sign In      ]               │   │← Primary button, full width
│  └──────────────────────────────────────┘   │
│                                             │
│  Demo credentials: admin@waresmart.com      │
│  Password: admin123                         │
│                                             │
└─────────────────────────────────────────────┘
```

**Elements:**
- Card centered on gray-50 background
- Email input with placeholder
- Password input (masked)
- Error message in red below password (conditional)
- Sign In button (indigo, disabled + spinner during loading)
- Demo credentials hint below card

---

## Screen 2: Dashboard

**Route:** `/dashboard`  
**Access:** All roles

```
┌─────────────────────────────────────────────────────────────────┐
│ Dashboard                                                        │
│ Welcome to WareSmart ERP                                        │
├──────────────┬──────────────┬──────────────┬────────────────────┤
│ Sales Orders │ Purchase Ord │ Total Revenue│ Total Items        │
│ (30 days)    │ (30 days)    │              │                    │
│              │              │              │                    │
│    24        │    18        │  ₹42,50,000  │    247             │
│  🧾 blue     │  🛒 purple   │  📈 green    │  📦 orange         │
└──────────────┴──────────────┴──────────────┴────────────────────┘

┌─────────────────────────────────┐  ┌──────────────────────────────┐
│ Recent Sales Orders             │  │ Compliance Calendar          │
├─────────────────────────────────┤  ├──────────────────────────────┤
│ SO-2026-001  Tata Steel  DISP.. │  │ GSTR-1 Filing    11 May  19d │
│ SO-2026-002  HDFC Bank   CONF.. │  │ GSTR-3B Filing   20 May  28d │
│ SO-2026-003  Infosys Ltd PICK.. │  │ TDS Deposit      7 May   15d │
│ SO-2026-004  Wipro Ltd   DRAFT  │  │ TDS Return Q4    31 May  39d │
│             [View all →]        │  │ SEBI Results     30 May  38d │
└─────────────────────────────────┘  └──────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│ Revenue Trend (Last 6 Months)                                   │
│  ₹50L ┤                                    ●                    │
│  ₹40L ┤               ●          ●──────●  │                    │
│  ₹30L ┤       ●──── ●                      │                    │
│  ₹20L ┤  ●────                             │                    │
│       └──────────────────────────────────── │                   │
│        Nov   Dec   Jan   Feb   Mar   Apr    │                   │
└─────────────────────────────────────────────────────────────────┘
```

**Elements:**
- 4 KPI stat cards (icon + number + label)
- Recent Sales Orders table (6 rows, status badges, "View all" link)
- Compliance Calendar (deadline name, date, countdown in amber/green)
- Revenue trend line chart (Recharts, 6-month rolling)

---

## Screen 3: Items List

**Route:** `/inventory/items`  
**Access:** All roles (read), Admin/Warehouse Staff (create)

```
┌─────────────────────────────────────────────────────────────────┐
│ Items                          [🔍 Search items...] [+ New Item]│
│ Manage your product catalog                                      │
├──────┬──────────────────┬──────┬──────────┬──────┬─────────────┤
│ SKU  │ Name             │ UoM  │ HSN Code │ GST% │ Valuation   │
├──────┼──────────────────┼──────┼──────────┼──────┼─────────────┤
│ CT01 │ Cotton T-Shirt   │ PCS  │ 61091000 │ 5%   │ [FIFO]      │
│ JN02 │ Denim Jeans      │ PCS  │ 62034200 │ 12%  │ [WA]        │
│ EL03 │ USB-C Cable 2m   │ PCS  │ 85444290 │ 18%  │ [WA]        │
│ PR04 │ Protein Powder   │ KG   │ 21069099 │ 18%  │ [FIFO]      │
│ BX05 │ Cardboard Box L  │ PCS  │ 48191000 │ 18%  │ [WA]        │
├──────┴──────────────────┴──────┴──────────┴──────┴─────────────┤
│ 247 items                    [← Previous]  Page 1 of 5  [Next →]│
└─────────────────────────────────────────────────────────────────┘
```

**Elements:**
- Page header with title + search input + "New Item" button
- Sortable data table with 6 columns
- Valuation method shown as badge (FIFO = blue outline, WA = gray outline)
- Clickable rows → navigate to item detail
- Pagination controls

---

## Screen 4: New Item Form

**Route:** `/inventory/items/new`  
**Access:** Admin, Warehouse Staff

```
┌─────────────────────────────────────────────────────────────────┐
│ New Item                                                         │
│ Add a new product to your catalog                               │
├─────────────────────────────────────────────────────────────────┤
│ Basic Details                                                    │
│                                                                  │
│  SKU *                    Item Name *                            │
│  [CT-001-BLU-M          ] [Cotton T-Shirt Blue Medium         ] │
│                                                                  │
│  Item Group               Description                           │
│  [Apparel              ▼] [100% cotton, pre-shrunk             ]│
│                                                                  │
│ GST & Compliance                                                 │
│                                                                  │
│  HSN Code * (8 digits)    GST Rate *                            │
│  [61091000              ] [18%                               ▼] │
│  ⚠ Must match GST tariff  Options: 0%, 5%, 12%, 18%, 28%       │
│                                                                  │
│ Inventory Settings                                               │
│                                                                  │
│  Unit of Measure          Valuation Method                       │
│  [PCS                  ▼] [Weighted Average (Ind AS 2)        ▼]│
│                                                                  │
│  Reorder Point            Safety Stock                          │
│  [50                   ]  [20                                 ] │
│                                                                  │
│ Dimensions (for cartonization)                                   │
│                                                                  │
│  Length (cm)  Width (cm)  Height (cm)  Weight (kg)              │
│  [30        ] [25       ] [5         ] [0.250    ]               │
│                                                                  │
│  [Save Item]  [Cancel]                                           │
└─────────────────────────────────────────────────────────────────┘
```

**Elements:**
- 3 form sections: Basic Details, GST & Compliance, Inventory Settings, Dimensions
- Inline validation errors below each field
- HSN code tooltip: "8-digit code from GST tariff schedule"
- GST rate dropdown (0, 5, 12, 18, 28%)
- Valuation method dropdown with Ind AS 2 note
- Save (primary) + Cancel (secondary) buttons

---

## Screen 5: Stock Levels

**Route:** `/inventory/stock`  
**Access:** All roles

```
┌─────────────────────────────────────────────────────────────────┐
│ Stock Levels                  [Warehouse: All ▼] [🔍 Search]    │
├──────────────┬──────────────┬──────────────┬────────────────────┤
│ Item         │ Warehouse    │ Current Stock│ Reorder Status     │
├──────────────┼──────────────┼──────────────┼────────────────────┤
│ Cotton T-Sh..│ Mumbai WH-1  │ 842 PCS      │ ✅ Healthy         │
│ Denim Jeans  │ Mumbai WH-1  │ 12 PCS       │ 🔴 Below Reorder   │
│ USB-C Cable  │ Delhi WH-2   │ 350 PCS      │ ✅ Healthy         │
│ Protein Pwd  │ Mumbai WH-1  │ 45 KG        │ ⚠️ Near Reorder    │
│ Cardboard Bx │ Delhi WH-2   │ 0 PCS        │ 🔴 Out of Stock    │
├──────────────┴──────────────┴──────────────┴────────────────────┤
│ Filter: [All ▼]  [🔴 Low Stock: 8 items]  [📥 Export CSV]       │
└─────────────────────────────────────────────────────────────────┘
```

**Elements:**
- Warehouse filter dropdown
- Color-coded reorder status (green/amber/red)
- "Low Stock" count badge as a filter shortcut
- Export to CSV button

---

## Screen 6: Purchase Orders List

**Route:** `/purchases/orders`  
**Access:** All roles

```
┌─────────────────────────────────────────────────────────────────┐
│ Purchase Orders           [Status: All ▼] [🔍 Search] [+ New PO]│
├────────────┬────────────┬──────────┬──────────────┬─────────────┤
│ PO Number  │ Vendor     │ Amount   │ Expected     │ Status      │
├────────────┼────────────┼──────────┼──────────────┼─────────────┤
│ PO-2026-001│ Reliance   │₹2,45,000 │ 25 Apr 2026  │ [APPROVED]  │
│ PO-2026-002│ Tata Comm. │₹85,500   │ 28 Apr 2026  │ [RECEIVED]  │
│ PO-2026-003│ HDFC Supp. │₹3,10,000 │ 30 Apr 2026  │ [DRAFT]     │
│ PO-2026-004│ ITC Ltd    │₹1,22,000 │ 2 May 2026   │ [PART RCVD] │
├────────────┴────────────┴──────────┴──────────────┴─────────────┤
│ 42 orders                          [← Prev]  Page 1/2  [Next →] │
└─────────────────────────────────────────────────────────────────┘
```

---

## Screen 7: New Purchase Order

**Route:** `/purchases/orders/new`  
**Access:** Admin, Finance

```
┌─────────────────────────────────────────────────────────────────┐
│ New Purchase Order                                               │
├─────────────────────────────────────────────────────────────────┤
│ Vendor *              Warehouse *       Expected Delivery        │
│ [Select vendor...  ▼] [Mumbai WH-1  ▼] [DD/MM/YYYY          ]  │
│                                                                  │
│ ── Line Items ────────────────────────────────────────────────  │
│ Item          UoM  Qty    Rate (₹)  GST%  Taxable    Total      │
│ [Select... ▼] PCS  [100]  [250.00]  18%   ₹25,000   ₹29,500    │
│ [Select... ▼] PCS  [50 ]  [180.00]  12%   ₹9,000    ₹10,080    │
│ [+ Add Line Item]                                               │
│                                                                  │
│ ── Summary ───────────────────────────────────────────────────  │
│                            Taxable Amount:   ₹34,000            │
│                            CGST (9%):         ₹2,250            │
│                            SGST (9%):         ₹2,250            │
│                            IGST (18%):        ₹1,620            │
│                            Total:            ₹40,120            │
│                                                                  │
│  Notes: [Urgent order - festival season stock               ]   │
│                                                                  │
│  [Save as Draft]  [Submit for Approval]  [Cancel]               │
└─────────────────────────────────────────────────────────────────┘
```

**Elements:**
- Vendor dropdown (searchable)
- Warehouse dropdown
- Dynamic line items table — add/remove rows
- Auto-calculated: taxable value, CGST/SGST (intra-state) or IGST (inter-state) per line
- Running summary totals panel (right-aligned)
- Dual CTA: "Save Draft" + "Submit for Approval"

---

## Screen 8: Purchase Order Detail

**Route:** `/purchases/orders/[id]`  
**Access:** All roles

```
┌─────────────────────────────────────────────────────────────────┐
│ ← Purchase Orders   PO-2026-001                    [APPROVED]   │
│                                                                  │
│ Reliance Industries Ltd                    Expected: 25 Apr 2026│
│ GSTIN: 27AAACR5055K1ZB                    Mumbai WH-1           │
│                                                                  │
│ ── Line Items ───────────────────────────────────────────────   │
│ Item           Qty Ord  Qty Rcvd  Rate    Total                  │
│ Cotton T-Shirt   500      500    ₹250   ₹1,25,000               │
│ Denim Jeans      200      150    ₹450     ₹90,000               │
│                                          ──────────             │
│                            Taxable:    ₹2,15,000                │
│                            GST Total:    ₹30,000                │
│                            Total:      ₹2,45,000                │
│                                                                  │
│ ── 3-Way Match ──────────────────────────────────────────────   │
│ ✅ PO Created       ✅ GRN Received     ⏳ Vendor Bill Pending   │
│                                                                  │
│ ── GRNs Against This PO ─────────────────────────────────────   │
│ GRN-2026-001   22 Apr 2026   650 units   ✅ Completed            │
│                                                                  │
│ [Create GRN]  [Approve PO]  [Cancel PO]                         │
│                                                                  │
│ ── Audit History ────────────────────────────────────────────   │
│ 22 Apr 10:32  admin@ws.com  Status → APPROVED                   │
│ 21 Apr 15:10  admin@ws.com  PO Created                          │
└─────────────────────────────────────────────────────────────────┘
```

**Elements:**
- Back breadcrumb + PO number + status badge
- Vendor info + warehouse + expected date
- Line items with ordered vs received quantities
- 3-way matching progress indicator (PO ✅ → GRN ✅ → Bill ⏳)
- GRNs list linked to this PO
- Action buttons (context-sensitive: shown based on current status)
- Audit history (collapsible)

---

## Screen 9: Create GRN

**Route:** `/purchases/grn/new?poId=[id]`  
**Access:** Admin, Warehouse Staff

```
┌─────────────────────────────────────────────────────────────────┐
│ Goods Receipt Note — GRN-2026-002                               │
│ Against PO-2026-001 (Reliance Industries)                       │
├─────────────────────────────────────────────────────────────────┤
│ Received Date *        Received By          Bin Location        │
│ [22/04/2026         ] [John Doe (Staff)  ] [Zone A, Rack 3   ▼]│
│                                                                  │
│ ── Quality Inspection ───────────────────────────────────────   │
│ Item           Ordered  Received  Accepted  Rejected  Reason    │
│ Cotton T-Shirt   500    [500    ] [498    ] [2      ] [Damaged]  │
│ Denim Jeans      200    [150    ] [150    ] [0      ] [       ]  │
│                                                                  │
│ Notes: [Box 3 had water damage — 2 units rejected           ]   │
│                                                                  │
│ [Save GRN & Update Stock]   [Cancel]                            │
│                                                                  │
│ ℹ️ Saving GRN will automatically:                                │
│    • Increment stock for accepted quantities                     │
│    • Post stock ledger entry                                     │
│    • Update PO received quantities                               │
└─────────────────────────────────────────────────────────────────┘
```

**Elements:**
- Header links back to parent PO
- Date + received by + bin location inputs
- Table pre-filled from PO with editable Received/Accepted/Rejected/Reason per line
- Info panel explaining automatic stock update on save
- Save (primary) + Cancel buttons

---

## Screen 10: Sales Orders List

**Route:** `/sales/orders`  
**Access:** All roles

```
┌─────────────────────────────────────────────────────────────────┐
│ Sales Orders         [Status: All ▼] [🔍 Search] [+ New Order]  │
├────────────┬────────────┬──────────┬──────────────┬─────────────┤
│ SO Number  │ Customer   │ Amount   │ Order Date   │ Status      │
├────────────┼────────────┼──────────┼──────────────┼─────────────┤
│ SO-2026-001│ Tata Steel │₹1,85,000 │ 20 Apr 2026  │ [DISPATCHED]│
│ SO-2026-002│ HDFC Bank  │₹62,500   │ 21 Apr 2026  │ [CONFIRMED] │
│ SO-2026-003│ Infosys    │₹94,000   │ 22 Apr 2026  │ [PICKING]   │
│ SO-2026-004│ Wipro Ltd  │₹28,000   │ 22 Apr 2026  │ [DRAFT]     │
│ SO-2026-005│ Reliance   │₹3,42,000 │ 22 Apr 2026  │ [PACKED]    │
└────────────┴────────────┴──────────┴──────────────┴─────────────┘
```

---

## Screen 11: New Sales Order

**Route:** `/sales/orders/new`  
**Access:** Admin, Finance

```
┌─────────────────────────────────────────────────────────────────┐
│ New Sales Order                                                  │
├─────────────────────────────────────────────────────────────────┤
│ Customer *             Warehouse *       Expected Delivery       │
│ [Select customer... ▼] [Mumbai WH-1  ▼] [DD/MM/YYYY          ] │
│                                                                  │
│ Customer Credit: ₹5,00,000 available   ← green if within limit  │
│                                                                  │
│ ── Line Items ────────────────────────────────────────────────  │
│ Item          UoM  Qty   Rate(₹)  Disc%  GST%  Taxable  Total   │
│ [Select... ▼] PCS  [50]  [350]    [5]    18%   ₹16,625 ₹19,617  │
│ [+ Add Line Item]                                               │
│                                                                  │
│ ── Summary ───────────────────────────────────────────────────  │
│                            Subtotal:       ₹16,625              │
│                            Discount:         -₹875              │
│                            Taxable:        ₹15,750              │
│                            CGST (9%):       ₹1,418              │
│                            SGST (9%):       ₹1,418              │
│                            Total:          ₹18,585              │
│                                                                  │
│  [Save Draft]   [Confirm Order]   [Generate Proforma]  [Cancel] │
└─────────────────────────────────────────────────────────────────┘
```

---

## Screen 12: Sales Order Detail

**Route:** `/sales/orders/[id]`

```
┌─────────────────────────────────────────────────────────────────┐
│ ← Sales Orders   SO-2026-003                      [PICKING]     │
│ Infosys Ltd — GSTIN: 29AABCI1681G1ZB                           │
│                                                                  │
│ ── Fulfillment Progress ─────────────────────────────────────   │
│ [CONFIRMED] → [PICKING] → [ PACKED ] → [DISPATCHED] → [DELIVER] │
│                ████████████░░░░░░░░░░░░░░░░░░░░░░  45%          │
│                                                                  │
│ ── Line Items ────────────────────────────────────────────────  │
│ Item           Qty    Rate     Taxable   GST     Total           │
│ USB-C Cable     100   ₹350   ₹35,000   ₹6,300  ₹41,300          │
│ HDMI Cable       50   ₹180    ₹9,000   ₹1,620  ₹10,620          │
│                                Total:          ₹51,920          │
│                                                                  │
│ ── Actions ──────────────────────────────────────────────────   │
│ [View Pick List]  [Generate Invoice]  [Cancel Order]            │
│                                                                  │
│ ── Shipments ─────────────────────────────────────────────────  │
│ No shipments yet                                                 │
│                                                                  │
│ ── Audit History ─────────────────────────────────────────────  │
│ 22 Apr 11:45  admin@ws.com  Status → PICKING                    │
│ 22 Apr 10:22  admin@ws.com  Order Confirmed                     │
└─────────────────────────────────────────────────────────────────┘
```

**Key element:** Fulfillment progress stepper bar (horizontal, 5 steps, filled up to current status)

---

## Screen 13: Pick List

**Route:** `/warehouse/picklists/[id]`  
**Access:** Admin, Warehouse Staff

```
┌─────────────────────────────────────────────────────────────────┐
│ Pick List — PL-2026-015                  [IN PROGRESS]          │
│ For SO-2026-003 (Infosys Ltd)            Assigned: John Doe     │
├──────────────────────┬──────────┬───────────┬───────────────────┤
│ Item                 │ Location │ Qty Needed│ Qty Picked        │
├──────────────────────┼──────────┼───────────┼───────────────────┤
│ ✅ USB-C Cable 2m    │ A-3-B12  │ 100 PCS   │ [100] ✅           │
│ ⬜ HDMI Cable 2m     │ A-3-B15  │ 50 PCS    │ [  ] ← input      │
├──────────────────────┴──────────┴───────────┴───────────────────┤
│ Progress: 1/2 items picked                                      │
│                                                                  │
│ [Mark Pick Complete]    [← Back to Warehouse]                   │
└─────────────────────────────────────────────────────────────────┘
```

**Elements:**
- Item rows with bin location (zone-rack-bin format)
- Checkbox + qty input per row
- Completed rows show green check + locked quantity
- Progress bar / count
- "Mark Complete" button (enabled when all items picked)

---

## Screen 14: Dispatch / Shipment Creation

**Route:** `/warehouse/dispatch`  
**Access:** Admin, Warehouse Staff

```
┌─────────────────────────────────────────────────────────────────┐
│ Ready to Dispatch                                                │
├────────────┬────────────┬──────────────────┬────────────────────┤
│ SO Number  │ Customer   │ Items            │ Action             │
├────────────┼────────────┼──────────────────┼────────────────────┤
│ SO-2026-005│ Reliance   │ 5 items (3 pkgs) │ [Create Shipment]  │
│ SO-2026-002│ HDFC Bank  │ 2 items (1 pkg)  │ [Create Shipment]  │
└────────────┴────────────┴──────────────────┴────────────────────┘

── Create Shipment Modal ──────────────────────────────────────────
│ Sales Order: SO-2026-002                                        │
│                                                                  │
│ Carrier *           Tracking Number *                           │
│ [Delhivery        ▼][DEL2026042200123              ]            │
│                                                                  │
│ e-Way Bill No.      (required if order > ₹50,000)               │
│ [EWB-2026-00451   ]                                             │
│                                                                  │
│ Packages:                                                       │
│ Package 1: USB-C Cable (100 PCS), Weight: 3kg                   │
│                                                                  │
│ [Confirm Dispatch]   [Cancel]                                   │
│                                                                  │
│ ℹ️ Confirming will:                                              │
│    • Decrement stock for dispatched items                        │
│    • Generate GST Tax Invoice                                    │
│    • Post GL entries (Revenue + COGS)                           │
└─────────────────────────────────────────────────────────────────┘
```

---

## Screen 15: GST Invoice

**Route:** `/sales/invoices/[id]`  
**Access:** Admin, Finance

```
┌─────────────────────────────────────────────────────────────────┐
│ TAX INVOICE                              [ISSUED]  [📄 PDF] [✉️]│
│                                                                  │
│ WareSmart Demo Co.                  Invoice No: WS/2026-27/0042 │
│ GSTIN: 27AABCU9603R1ZX              Date: 22/04/2026            │
│ Mumbai, Maharashtra                 IRN: mock-irn-a1b2c3...     │
│                                                                  │
│ Bill To:                            Ship To:                    │
│ HDFC Bank Ltd                       HDFC Bank Ltd               │
│ GSTIN: 26AAHCH0992A1ZX              Mumbai - 400013             │
│ Mumbai, Maharashtra                                             │
│                                                                  │
│ ┌──────┬────────────┬──────┬──────┬──────┬──────┬──────┬──────┐ │
│ │ #    │ Item       │ HSN  │ Qty  │ Rate │Taxbl │ CGST │ SGST │ │
│ ├──────┼────────────┼──────┼──────┼──────┼──────┼──────┼──────┤ │
│ │ 1    │ USB-C 2m   │85444 │ 50   │₹350  │₹17.5K│₹1575 │₹1575 │ │
│ │      │            │      │      │      │      │ @9%  │ @9%  │ │
│ └──────┴────────────┴──────┴──────┴──────┴──────┴──────┴──────┘ │
│                                                                  │
│                         Taxable Amount:   ₹17,500               │
│                         CGST (9%):         ₹1,575               │
│                         SGST (9%):         ₹1,575               │
│                         Round Off:            -₹0               │
│                         Total Amount:    ₹20,650                │
│                         Amount in Words: Rupees Twenty Thousand │
│                                          Six Hundred Fifty Only │
│                                                                  │
│ This is a computer-generated invoice.                           │
└─────────────────────────────────────────────────────────────────┘
```

**Elements:**
- Standard GST invoice layout (IRN from e-Invoice mock)
- CGST+SGST for intra-state, IGST for inter-state (auto-determined)
- "Amount in Words" in Indian numbering format
- PDF download button + Email button
- IRN field (mock for demo, real IRP API in production)

---

## Screen 16: GST Reports

**Route:** `/finance/gst`  
**Access:** Admin, Finance, Compliance

```
┌─────────────────────────────────────────────────────────────────┐
│ GST Reports                          Period: [Apr 2026        ▼]│
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ Output Tax   │  │ Input Tax    │  │ Net GST Liability     │  │
│  │ (Sales)      │  │ Credit (ITC) │  │                       │  │
│  │ ₹3,85,000    │  │ ₹1,24,500    │  │ ₹2,60,500             │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
│                                                                  │
│ ── GSTR-1 Summary (B2B Invoices) ───────────────────────────   │
│ Invoice No        GSTIN Buyer      Taxable     CGST   SGST  IGST│
│ WS/2026-27/0042  26AAHCH0992A1ZX  ₹17,500   ₹1,575 ₹1,575    – │
│ WS/2026-27/0041  27AAACR5055K1ZB  ₹42,000        –      – ₹7,560│
│                                                                  │
│ [📥 Export GSTR-1 JSON]  [📥 Export GSTR-3B Summary]           │
│                                                                  │
│ ── ITC Reconciliation ───────────────────────────────────────   │
│ Purchase bills with eligible ITC: 18 bills, ₹1,24,500           │
│ GSTR-2B auto-match status: ✅ 15 matched  ⚠️ 3 pending          │
└─────────────────────────────────────────────────────────────────┘
```

---

## Screen 17: Inventory Valuation Report

**Route:** `/reports/valuation`  
**Access:** Admin, Finance

```
┌─────────────────────────────────────────────────────────────────┐
│ Inventory Valuation Report              [As of: 22 Apr 2026]    │
│ Ind AS 2 Compliant (FIFO / Weighted Average)                    │
├──────────────────┬──────┬────────────────┬────────────────┬─────┤
│ Item             │ UoM  │ Qty on Hand    │ Valuation Rate │Value│
├──────────────────┼──────┼────────────────┼────────────────┼─────┤
│ Cotton T-Shirt   │ PCS  │ 842            │ ₹248.50 (WA)   │₹2.09L│
│ Denim Jeans      │ PCS  │ 12             │ ₹432.00 (WA)   │₹0.05L│
│ USB-C Cable      │ PCS  │ 350            │ ₹175.25 (WA)   │₹0.61L│
│ Protein Powder   │ KG   │ 45             │ ₹380.00 (FIFO) │₹0.17L│
├──────────────────┴──────┴────────────────┴────────────────┴─────┤
│ Total Inventory Value:  ₹12,45,680                              │
│                                                                  │
│ [📥 Export PDF (Ind AS 2 Schedule)]  [📥 Export Excel]          │
└─────────────────────────────────────────────────────────────────┘
```

---

## Screen 18: Vendors List & Form

**Route:** `/purchases/vendors` and `/purchases/vendors/new`

**Vendors List:**
- Table: Name, GSTIN, Phone, State, Payment Terms, Status
- "New Vendor" button

**New Vendor Form fields:**
- Vendor Name * 
- GSTIN (with live validation format check: 15-char alphanumeric)
- PAN
- Email, Phone
- Address (multi-line)
- State * (2-char dropdown: MH, DL, KA, TN etc.)
- Payment Terms (days: 15, 30, 45, 60, 90)
- TDS Applicable? (toggle) → if yes: TDS Section (194C / 194Q)

---

## Screen 19: Customers List & Form

**Route:** `/sales/customers` and `/sales/customers/new`

**Same structure as vendors** with additional fields:
- Credit Limit (₹)

---

## Screen 20: Warehouse Setup

**Route:** `/warehouse/locations`  
**Access:** Admin

```
┌─────────────────────────────────────────────────────────────────┐
│ Warehouse Locations                    [+ Add Warehouse]        │
├──────────────────────┬──────────────────┬───────────────────────┤
│ Warehouse            │ GSTIN            │ Bins                  │
├──────────────────────┼──────────────────┼───────────────────────┤
│ Mumbai WH-1          │ 27AABCU9603R1ZX  │ 48 bins configured    │
│ Delhi WH-2           │ 07AABCU9603R1ZN  │ 32 bins configured    │
└──────────────────────┴──────────────────┴───────────────────────┘

── Bin Locations for Mumbai WH-1 ─────────────────────────────────
Zone A: [A-1-B1] [A-1-B2] [A-2-B1] ... (16 bins)
Zone B: [B-1-B1] [B-1-B2] ... (16 bins)
Zone C (Cold): [C-1-B1] ... (16 bins)

[+ Add Zone]  [+ Add Bin]
```

---

## Screen 21: Settings

**Route:** `/settings`  
**Access:** Admin only

```
┌─────────────────────────────────────────────────────────────────┐
│ Settings                                                         │
├────────────────────┬────────────────────────────────────────────┤
│ Organization       │ Organization Details                        │
│ Users              │                                            │
│ Warehouses         │ Company Name: WareSmart Demo Co.           │
│ Chart of Accounts  │ GSTIN: 27AABCU9603R1ZX                     │
│ Tax Configuration  │ PAN: AABCU9603R                            │
│ Number Series      │ Address: Mumbai, Maharashtra               │
│                    │                                            │
│                    │ [Save Changes]                             │
└────────────────────┴────────────────────────────────────────────┘
```

Sub-pages:
- **Users:** Table of users + invite user form (name, email, role)
- **Chart of Accounts:** Ind AS-formatted GL account tree
- **Number Series:** Configure auto-numbering format (PO-YYYY-###, SO-YYYY-###, etc.)

---

## Navigation Flow Map

```
/login
  └── (success) → /dashboard

/dashboard
  ├── KPI card click → relevant list page
  └── Compliance item click → /finance/gst

/inventory
  ├── /inventory/items
  │   ├── /inventory/items/new
  │   └── /inventory/items/[id]
  ├── /inventory/stock
  └── /inventory/adjustments

/purchases
  ├── /purchases/orders
  │   ├── /purchases/orders/new
  │   └── /purchases/orders/[id]
  │       └── → /purchases/grn/new?poId=[id]
  ├── /purchases/vendors
  │   ├── /purchases/vendors/new
  │   └── /purchases/vendors/[id]
  └── /purchases/grn
      └── /purchases/grn/[id]

/sales
  ├── /sales/orders
  │   ├── /sales/orders/new
  │   └── /sales/orders/[id]
  │       ├── → /warehouse/picklists/[id]
  │       └── → /sales/invoices/[id]
  ├── /sales/customers
  │   ├── /sales/customers/new
  │   └── /sales/customers/[id]
  └── /sales/invoices
      └── /sales/invoices/[id]

/warehouse
  ├── /warehouse/picklists
  │   └── /warehouse/picklists/[id]
  ├── /warehouse/dispatch
  └── /warehouse/locations

/finance
  ├── /finance/gl
  ├── /finance/gst
  ├── /finance/ar
  └── /finance/ap

/reports
  ├── /reports/valuation
  ├── /reports/movement
  └── /reports/fulfillment

/settings
  ├── /settings (org details)
  ├── /settings/users
  ├── /settings/warehouses
  ├── /settings/accounts
  └── /settings/numbering
```

---

## Key UX Patterns for Stitch

### 1. Status Flow Indicators
Use a horizontal stepper on all detail pages:
```
[DRAFT] → [CONFIRMED] → [PICKING] → [PACKED] → [DISPATCHED] → [DELIVERED]
```
Filled circles for completed, current step highlighted, future steps grayed.

### 2. Action Buttons by Status
Buttons shown on detail pages are context-sensitive:
| SO Status | Buttons shown |
|---|---|
| DRAFT | Edit, Confirm, Cancel |
| CONFIRMED | View Pick List, Cancel |
| PICKING | View Pick List |
| PACKED | Create Shipment |
| DISPATCHED | View Invoice, Track Shipment |

### 3. GST Auto-Calculation
All order forms auto-calculate taxes with a live summary panel. When seller state ≠ buyer state → show IGST. Same state → show CGST + SGST.

### 4. Audit Trail
Every detail page has a collapsible "History" section at the bottom showing timestamped changes.

### 5. Empty States
All list pages show a helpful empty state:
```
📦 No items yet
Add your first item to get started
[+ New Item]
```

### 6. Confirmation Modals
Destructive actions (Cancel PO, Cancel SO, Delete item) always show a confirmation modal with the action description and consequences.

### 7. Toast Notifications
- Success: green toast bottom-right, 3s auto-dismiss
- Error: red toast, stays until dismissed
- Loading: spinner in the action button (not a separate toast)
