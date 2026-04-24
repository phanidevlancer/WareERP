import 'dotenv/config'
import { db } from './db/index.js'
import {
  organizations, users, warehouses, binLocations,
  itemGroups, items, vendors, customers
} from './db/schema/index.js'
import bcrypt from 'bcrypt'
import { eq } from 'drizzle-orm'

async function seed() {
  console.log('🌱 Seeding demo data...')

  // 1. Organization
  let [org] = await db.select().from(organizations).limit(1)
  if (!org) {
    ;[org] = await db.insert(organizations).values({
      name: 'WareSmart Technologies Pvt. Ltd.',
      gstin: '27AABCW1234A1Z5',
      pan: 'AABCW1234A',
      address: '101, Tech Park, Pune, Maharashtra 411001',
    }).returning()
  }
  const orgId = org.id
  console.log(`  ✓ Organization: ${org.name}`)

  // 2. Users (skip if email exists)
  const adminHash = await bcrypt.hash('admin123', 10)
  await db.insert(users).values({
    email: 'admin@waresmart.com',
    passwordHash: adminHash,
    name: 'Admin User',
    role: 'ADMIN',
    orgId,
  }).onConflictDoNothing()

  const financeHash = await bcrypt.hash('finance123', 10)
  await db.insert(users).values({
    email: 'finance@waresmart.com',
    passwordHash: financeHash,
    name: 'Priya Sharma',
    role: 'FINANCE',
    orgId,
  }).onConflictDoNothing()

  const staffHash = await bcrypt.hash('staff123', 10)
  await db.insert(users).values({
    email: 'warehouse@waresmart.com',
    passwordHash: staffHash,
    name: 'Ravi Kumar',
    role: 'WAREHOUSE_STAFF',
    orgId,
  }).onConflictDoNothing()
  console.log('  ✓ Users: admin, finance, warehouse staff')

  // 3. Warehouses
  let [wh1] = await db.select().from(warehouses).where(eq(warehouses.name, 'Pune Central Warehouse'))
  if (!wh1) {
    ;[wh1] = await db.insert(warehouses).values({
      name: 'Pune Central Warehouse',
      orgId,
      address: 'Plot 45, MIDC Bhosari, Pune, MH 411026',
      state: 'MH',
    }).returning()
  }

  let [wh2] = await db.select().from(warehouses).where(eq(warehouses.name, 'Mumbai Distribution Center'))
  if (!wh2) {
    ;[wh2] = await db.insert(warehouses).values({
      name: 'Mumbai Distribution Center',
      orgId,
      address: 'Bhiwandi Logistics Park, Thane, MH 421302',
      state: 'MH',
    }).returning()
  }
  console.log('  ✓ Warehouses: Pune, Mumbai')

  // 4. Bin locations (Pune warehouse)
  const existingBins = await db.select().from(binLocations).where(eq(binLocations.warehouseId, wh1.id))
  if (existingBins.length === 0) {
    await db.insert(binLocations).values([
      { warehouseId: wh1.id, zone: 'A', rack: 'R1', bin: 'B1' },
      { warehouseId: wh1.id, zone: 'A', rack: 'R1', bin: 'B2' },
      { warehouseId: wh1.id, zone: 'B', rack: 'R2', bin: 'B1' },
      { warehouseId: wh1.id, zone: 'B', rack: 'R2', bin: 'B2' },
      { warehouseId: wh1.id, zone: 'C', rack: 'R3', bin: 'B1' },
    ])
  }
  console.log('  ✓ Bin locations: 5 bins in Pune warehouse')

  // 5. Item Groups
  let [ig1] = await db.select().from(itemGroups).where(eq(itemGroups.name, 'Electronics'))
  if (!ig1) {
    ;[ig1] = await db.insert(itemGroups).values({ name: 'Electronics', description: 'Electronic components and devices' }).returning()
  }

  let [ig2] = await db.select().from(itemGroups).where(eq(itemGroups.name, 'Packaging'))
  if (!ig2) {
    ;[ig2] = await db.insert(itemGroups).values({ name: 'Packaging', description: 'Packing materials' }).returning()
  }

  let [ig3] = await db.select().from(itemGroups).where(eq(itemGroups.name, 'Mechanical'))
  if (!ig3) {
    ;[ig3] = await db.insert(itemGroups).values({ name: 'Mechanical', description: 'Mechanical parts and assemblies' }).returning()
  }
  console.log('  ✓ Item groups: Electronics, Packaging, Mechanical')

  // 6. Items
  const itemSeed = [
    { sku: 'ELEC-MCB-32A', name: 'MCB 32A Single Pole', hsnCode: '85362000', gstRate: '18', uom: 'PCS' as const, itemGroupId: ig1.id, reorderPoint: '50', safetyStock: '20' },
    { sku: 'ELEC-MCB-16A', name: 'MCB 16A Single Pole', hsnCode: '85362000', gstRate: '18', uom: 'PCS' as const, itemGroupId: ig1.id, reorderPoint: '100', safetyStock: '40' },
    { sku: 'ELEC-WIRE-6SQ', name: 'Copper Wire 6sq mm (per mtr)', hsnCode: '85442000', gstRate: '18', uom: 'MTR' as const, itemGroupId: ig1.id, reorderPoint: '500', safetyStock: '100' },
    { sku: 'ELEC-WIRE-4SQ', name: 'Copper Wire 4sq mm (per mtr)', hsnCode: '85442000', gstRate: '18', uom: 'MTR' as const, itemGroupId: ig1.id, reorderPoint: '300', safetyStock: '50' },
    { sku: 'MECH-BOLT-M8', name: 'Bolt M8x50 Stainless Steel', hsnCode: '73181500', gstRate: '18', uom: 'PCS' as const, itemGroupId: ig3.id, reorderPoint: '200', safetyStock: '50' },
    { sku: 'MECH-NUT-M8', name: 'Nut M8 Stainless Steel', hsnCode: '73181600', gstRate: '18', uom: 'PCS' as const, itemGroupId: ig3.id, reorderPoint: '200', safetyStock: '50' },
    { sku: 'PACK-BOX-SM', name: 'Corrugated Box 30x20x15 cm', hsnCode: '48191000', gstRate: '12', uom: 'PCS' as const, itemGroupId: ig2.id, reorderPoint: '100', safetyStock: '50' },
    { sku: 'PACK-BOX-LG', name: 'Corrugated Box 60x40x30 cm', hsnCode: '48191000', gstRate: '12', uom: 'PCS' as const, itemGroupId: ig2.id, reorderPoint: '50', safetyStock: '20' },
    { sku: 'ELEC-SWITCH-1WAY', name: 'Modular Switch 6A 1-Way', hsnCode: '85363000', gstRate: '18', uom: 'PCS' as const, itemGroupId: ig1.id, reorderPoint: '150', safetyStock: '50' },
    { sku: 'ELEC-SOCKET-5PIN', name: 'Modular Socket 5-Pin 16A', hsnCode: '85369010', gstRate: '18', uom: 'PCS' as const, itemGroupId: ig1.id, reorderPoint: '100', safetyStock: '30' },
  ]

  for (const item of itemSeed) {
    await db.insert(items).values(item).onConflictDoNothing()
  }
  console.log('  ✓ Items: 10 SKUs seeded')

  // 7. Vendors
  await db.insert(vendors).values([
    { name: 'Havells India Ltd.', gstin: '07AAACH4618L1ZM', email: 'procurement@havells.com', phone: '01204537000', state: 'DL', paymentTermsDays: 30 },
    { name: 'Polycab Wires Pvt. Ltd.', gstin: '24AAACP3793Q1ZE', email: 'supply@polycab.com', phone: '07925507000', state: 'GJ', paymentTermsDays: 45 },
    { name: 'Ambika Steel Industries', gstin: '27AABCA1234B1Z1', email: 'orders@ambikasteel.com', phone: '02224321000', state: 'MH', paymentTermsDays: 30 },
  ]).onConflictDoNothing()
  console.log('  ✓ Vendors: Havells, Polycab, Ambika Steel')

  // 8. Customers
  await db.insert(customers).values([
    { name: 'Larsen & Toubro Ltd.', gstin: '27AAACL0109R1ZM', email: 'purchase@lnt.com', phone: '02267520000', state: 'MH', creditLimit: '5000000', paymentTermsDays: 60 },
    { name: 'Tata Projects Ltd.', gstin: '27AAACT2537R1Z5', email: 'proc@tataprojects.com', phone: '02266657000', state: 'MH', creditLimit: '3000000', paymentTermsDays: 45 },
    { name: 'ABB India Ltd.', gstin: '29AAACA0095B1ZX', email: 'ap@in.abb.com', phone: '08067681600', state: 'KA', creditLimit: '2000000', paymentTermsDays: 30 },
  ]).onConflictDoNothing()
  console.log('  ✓ Customers: L&T, Tata Projects, ABB India')

  console.log('')
  console.log('✅ Seed complete!')
  console.log('')
  console.log('Demo login credentials:')
  console.log('  Admin:     admin@waresmart.com    / admin123')
  console.log('  Finance:   finance@waresmart.com  / finance123')
  console.log('  Warehouse: warehouse@waresmart.com / staff123')
  process.exit(0)
}

seed().catch(err => {
  console.error('❌ Seed failed:', err)
  process.exit(1)
})
