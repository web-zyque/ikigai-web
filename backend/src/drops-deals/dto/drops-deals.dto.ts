import { z } from 'zod';

export const DealTypeSchema = z.enum(['NEW_DROP', 'BEST_SELLING', 'HOT_DEAL']);
export type DealType = z.infer<typeof DealTypeSchema>;

export const CreateDropDealSchema = z.object({
  productId: z.string().uuid(),
  dealType: DealTypeSchema,
  isActive: z.boolean().optional().default(true),
});
export type CreateDropDealDto = z.infer<typeof CreateDropDealSchema>;

export const UpdateDropDealSchema = z.object({
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});
export type UpdateDropDealDto = z.infer<typeof UpdateDropDealSchema>;
