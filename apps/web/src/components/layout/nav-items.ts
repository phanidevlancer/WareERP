import {
  LayoutDashboard, Package, ShoppingCart, Truck, Factory,
  Receipt, BarChart3, Users, Settings, FileText, Warehouse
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
    ]
  },
  {
    label: 'Purchases', href: '/purchases', icon: ShoppingCart,
    children: [
      { label: 'Purchase Orders', href: '/purchases/orders', icon: ShoppingCart },
      { label: 'Vendors', href: '/purchases/vendors', icon: Users },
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
      { label: 'Locations', href: '/warehouse/locations', icon: Warehouse },
    ]
  },
  {
    label: 'Finance', href: '/finance', icon: Receipt,
    roles: ['ADMIN', 'FINANCE', 'COMPLIANCE'],
    children: [
      { label: 'GST Reports', href: '/finance/gst', icon: BarChart3 },
      { label: 'AR Aging', href: '/finance/ar', icon: FileText },
    ]
  },
  {
    label: 'Reports', href: '/reports', icon: BarChart3,
    children: [
      { label: 'Inv. Valuation', href: '/reports/valuation', icon: BarChart3 },
      { label: 'Stock Movement', href: '/reports/movement', icon: FileText },
      { label: 'Fulfillment', href: '/reports/fulfillment', icon: FileText },
    ]
  },
  { label: 'Settings', href: '/settings', icon: Settings, roles: ['ADMIN'] },
]
