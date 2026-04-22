import { z } from 'zod'

export const createVendorSchema = z.object({
  name: z.string().min(1).max(255),
  gstin: z.string().max(15).optional(),
  pan: z.string().max(10).optional(),
  email: z.string().email().optional(),
  phone: z.string().max(20).optional(),
  address: z.string().optional(),
  state: z.string().max(2).optional(),
  paymentTermsDays: z.number().default(30),
  tdsApplicable: z.boolean().default(false),
  tdsSection: z.string().optional(),
})

export const createCustomerSchema = z.object({
  name: z.string().min(1).max(255),
  gstin: z.string().max(15).optional(),
  pan: z.string().max(10).optional(),
  email: z.string().email().optional(),
  phone: z.string().max(20).optional(),
  address: z.string().optional(),
  state: z.string().max(2).optional(),
  creditLimit: z.number().min(0).default(0),
  paymentTermsDays: z.number().default(30),
})

export const createPOSchema = z.object({
  vendorId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  expectedDeliveryDate: z.string().optional(),
  notes: z.string().optional(),
  lineItems: z.array(z.object({
    itemId: z.string().uuid(),
    qtyOrdered: z.number().positive(),
    rate: z.number().positive(),
    gstRate: z.number().min(0).max(28),
  })).min(1),
})

export const createSOSchema = z.object({
  customerId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  expectedDeliveryDate: z.string().optional(),
  notes: z.string().optional(),
  lineItems: z.array(z.object({
    itemId: z.string().uuid(),
    qty: z.number().positive(),
    rate: z.number().positive(),
    discountPct: z.number().min(0).max(100).default(0),
    gstRate: z.number().min(0).max(28),
  })).min(1),
})

export type CreateVendorInput = z.infer<typeof createVendorSchema>
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>
export type CreatePOInput = z.infer<typeof createPOSchema>
export type CreateSOInput = z.infer<typeof createSOSchema>
