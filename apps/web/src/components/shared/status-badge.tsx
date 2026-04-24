import { Badge } from '@/components/ui/badge'

const statusConfig: Record<string, { label: string; className: string }> = {
  DRAFT: { label: 'Draft', className: 'bg-gray-100 text-gray-800 border-gray-300 hover:bg-gray-100' },
  APPROVED: { label: 'Approved', className: 'bg-blue-100 text-blue-800 border-blue-300 hover:bg-blue-100' },
  CONFIRMED: { label: 'Confirmed', className: 'bg-blue-100 text-blue-800 border-blue-300 hover:bg-blue-100' },
  PARTIALLY_RECEIVED: { label: 'Part. Received', className: 'bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-100' },
  PICKING: { label: 'Picking', className: 'bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-100' },
  IN_PROGRESS: { label: 'In Progress', className: 'bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-100' },
  RECEIVED: { label: 'Received', className: 'bg-purple-100 text-purple-800 border-purple-300 hover:bg-purple-100' },
  PACKED: { label: 'Packed', className: 'bg-purple-100 text-purple-800 border-purple-300 hover:bg-purple-100' },
  DISPATCHED: { label: 'Dispatched', className: 'bg-green-100 text-green-800 border-green-300 hover:bg-green-100' },
  DELIVERED: { label: 'Delivered', className: 'bg-teal-100 text-teal-800 border-teal-300 hover:bg-teal-100' },
  CLOSED: { label: 'Closed', className: 'bg-green-100 text-green-800 border-green-300 hover:bg-green-100' },
  CANCELLED: { label: 'Cancelled', className: 'bg-red-100 text-red-800 border-red-300 hover:bg-red-100' },
  ISSUED: { label: 'Issued', className: 'bg-green-100 text-green-800 border-green-300 hover:bg-green-100' },
  PENDING: { label: 'Pending', className: 'bg-gray-100 text-gray-800 border-gray-300 hover:bg-gray-100' },
  COMPLETED: { label: 'Completed', className: 'bg-green-100 text-green-800 border-green-300 hover:bg-green-100' },
}

export function StatusBadge({ status }: { status: string }) {
  const config = statusConfig[status] || { label: status, className: 'bg-gray-100 text-gray-800 border-gray-300' }
  return (
    <Badge variant="outline" className={`border font-medium text-xs ${config.className}`}>
      {config.label}
    </Badge>
  )
}
