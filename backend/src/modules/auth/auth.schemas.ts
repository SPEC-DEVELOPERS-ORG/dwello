import { z } from 'zod';
import { registry } from '../../docs/registry.js';
import { normalizePhone } from '../../shared/phone.js';

const email = z.email().max(254).openapi({ example: 'abebe@example.com' });

// Any usual spelling is accepted; it is saved and returned as +251911223344.
export const phone = z
  .string()
  .max(25)
  .transform((value, ctx) => {
    const normalized = normalizePhone(value);
    if (normalized) return normalized;
    ctx.addIssue({ code: 'custom', message: 'Enter a phone number like 0911223344 or +251911223344' });
    return z.NEVER;
  })
  .openapi({ type: 'string', example: '0911223344', description: 'Saved and returned as +251911223344' });

const newPassword = z.string().min(8).max(72).openapi({ example: 'a-strong-password' });
const fullName = z.string().trim().min(2).max(120).openapi({ example: 'Abebe Kebede' });

export const RegisterBodySchema = registry.register(
  'RegisterRequest',
  z.object({
    email,
    password: newPassword,
    fullName,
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

export const UpdateProfileBodySchema = registry.register(
  'UpdateProfileRequest',
  z
    .strictObject({
      fullName: fullName.optional(),
      phone: phone.nullable().optional().openapi({ description: 'null removes the phone number' }),
    })
    .refine((body) => Object.values(body).some((value) => value !== undefined), { message: 'Send at least one field' }),
);

export const ChangePasswordBodySchema = registry.register(
  'ChangePasswordRequest',
  z
    .object({ currentPassword: z.string().min(1).max(72), newPassword })
    .refine((body) => body.currentPassword !== body.newPassword, {
      path: ['newPassword'],
      message: 'Choose a password different from the current one',
    }),
);

export const ForgotPasswordBodySchema = registry.register('ForgotPasswordRequest', z.object({ email }));

export const ResetPasswordBodySchema = registry.register(
  'ResetPasswordRequest',
  z.object({
    token: z.string().min(1).max(500).openapi({ description: 'The `token` in the link of the reset email' }),
    newPassword,
  }),
);

export const MessageResponseSchema = registry.register('MessageResponse', z.object({ message: z.string() }));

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
export type UpdateProfileBody = z.infer<typeof UpdateProfileBodySchema>;
export type ChangePasswordBody = z.infer<typeof ChangePasswordBodySchema>;
export type ForgotPasswordBody = z.infer<typeof ForgotPasswordBodySchema>;
export type ResetPasswordBody = z.infer<typeof ResetPasswordBodySchema>;
export type AuthSession = z.infer<typeof AuthSessionSchema>;
export type LoginResponse = z.infer<typeof LoginResponseSchema>;
export type RegisterResponse = z.infer<typeof RegisterResponseSchema>;
