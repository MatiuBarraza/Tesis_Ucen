import { z } from 'zod';

export const updateProfileSchema = z.object({
  email: z.string().email('Email inválido'),
  display_name: z.string().max(100, 'Máximo 100 caracteres').optional().or(z.literal('')),
});
