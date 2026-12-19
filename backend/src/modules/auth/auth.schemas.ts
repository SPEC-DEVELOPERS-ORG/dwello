import { z } from 'zod';
import { registry } from '../../docs/registry.js';

const email = z.email().max(254).openapi({ example: 'abebe@example.com' });

// Same format as the database check on profiles.phone (e.g. +251911223344).
export const phone = z
  .string()
  .regex(/^\+?[0-9]{9,15}$/, 'Phone must be 9-15 digits, optionally starting with +')
  .openapi({ example: '+251911223344' });

export const RegisterBodySchema = registry.register(
  'RegisterRequest',
  z.object({
    email,
    password: z.string().min(8).max(72).openapi({ example: 'a-strong-password' }),
    fullName: z.string().trim().min(2).max(120).openapi({ example: 'Abebe Kebede' }),
    phone: phone.optional(),
    role: z
      .enum(['renter', 'owner'])
      .default('renter')
      .openapi({ description: 'Admins cannot be registered through the API' }),
  }),
);

export const LoginBodySchema = registry.register(
  'LoginRequest',
  z.object({
    email,
    password: z.string().min(1).max(72),
  }),
);

export const RefreshBodySchema = registry.register(
  'RefreshRequest',
  z.object({ refreshToken: z.string().min(1) }),
);

export const UserProfileSchema = registry.register(
  'UserProfile',
  z.object({
    id: z.uuid(),
    email: z.email().nullable(),
    fullName: z.string(),
    phone: z.string().nullable(),
    role: z.enum(['renter', 'owner', 'admin']),
    isVerified: z.boolean().openapi({ description: 'Owner identity verified by an admin' }),
    avatarPath: z.string().nullable(),
    createdAt: z.string(),
  }),
);

export const AuthSessionSchema = registry.register(
  'AuthSession',
  z.object({
    accessToken: z.string().openapi({ description: 'Send as `Authorization: Bearer <accessToken>`' }),
    refreshToken: z.string().openapi({ description: 'Use with POST /auth/refresh to get a new access token' }),
    expiresAt: z.number().int().openapi({ description: 'Unix timestamp (seconds) when the access token expires' }),
    tokenType: z.literal('bearer'),
  }),
);

export const LoginResponseSchema = registry.register(
  'LoginResponse',
  z.object({ user: UserProfileSchema, session: AuthSessionSchema }),
);

export const RegisterResponseSchema = registry.register(
  'RegisterResponse',
  z.object({
    emailConfirmationRequired: z
      .boolean()
      .openapi({ description: 'If true, the user must confirm their email before logging in' }),
    user: UserProfileSchema.nullable(),
    session: AuthSessionSchema.nullable(),
  }),
);

export const MeResponseSchema = registry.register('MeResponse', z.object({ user: UserProfileSchema }));

export type RegisterBody = z.infer<typeof RegisterBodySchema>;
export type LoginBody = z.infer<typeof LoginBodySchema>;
export type RefreshBody = z.infer<typeof RefreshBodySchema>;
export type AuthSession = z.infer<typeof AuthSessionSchema>;
export type LoginResponse = z.infer<typeof LoginResponseSchema>;
export type RegisterResponse = z.infer<typeof RegisterResponseSchema>;
