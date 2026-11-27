import { z } from 'zod';
import { passwordSchema } from './password.schema';

export const createUserSchema = z.object({
  username: z.string().min(3, 'Mínimo 3 caracteres').max(50, 'Máximo 50 caracteres'),
  email: z.string().email('Email inválido'),
  password: passwordSchema,
  display_name: z.string().optional(),
  role: z.enum(['admin', 'resident', 'viewer']),
});

export const updateUserSchema = z.object({
  username: z.string().min(3).max(50),
  email: z.string().email('Email inválido'),
  display_name: z.string().optional().nullable(),
});
