import { z } from 'zod'

export const createItemSchema = z.object({
  sku: z.string().min(1).max(100),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  itemGroupId: z.string().uuid().optional(),
  uom: z.enum(['PCS', 'KG', 'LTR', 'MTR', 'BOX', 'CARTON', 'PALLET']).default('PCS'),
  hsnCode: z.string().min(4).max(8),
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
