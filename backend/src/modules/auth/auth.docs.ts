import { bearerAuth, errorResponse, registry } from '../../docs/registry.js';
import {
  LoginBodySchema,
  LoginResponseSchema,
  MeResponseSchema,
  RefreshBodySchema,
  RegisterBodySchema,
  RegisterResponseSchema,
} from './auth.schemas.js';

const json = <T>(schema: T) => ({ content: { 'application/json': { schema } } });
const secured = [{ [bearerAuth.name]: [] }];

registry.registerPath({
  method: 'post',
  path: '/auth/register',
  tags: ['Auth'],
  summary: 'Register a renter or owner account',
  description:
    'Creates the account and profile. If email confirmation is enabled in Supabase, ' +
    'no session is returned until the user confirms their email.',
  request: { body: json(RegisterBodySchema) },
  responses: {
    201: { description: 'Account created', ...json(RegisterResponseSchema) },
    400: errorResponse('Validation error'),
    403: errorResponse('Phone number belongs to a removed account (ACCOUNT_REMOVED)'),
    409: errorResponse('Email or phone already in use'),
    429: errorResponse('Too many requests'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/auth/login',
  tags: ['Auth'],
  summary: 'Log in with email and password',
  request: { body: json(LoginBodySchema) },
  responses: {
    200: { description: 'Logged in', ...json(LoginResponseSchema) },
    400: errorResponse('Validation error'),
    401: errorResponse('Invalid email or password (INVALID_CREDENTIALS)'),
    403: errorResponse('Email not confirmed (EMAIL_NOT_CONFIRMED) or account removed (ACCOUNT_REMOVED)'),
    429: errorResponse('Too many requests'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/auth/refresh',
  tags: ['Auth'],
  summary: 'Get a new access token using a refresh token',
  request: { body: json(RefreshBodySchema) },
  responses: {
    200: { description: 'New session', ...json(LoginResponseSchema) },
    401: errorResponse('Refresh token invalid or expired'),
    403: errorResponse('Account removed (ACCOUNT_REMOVED)'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/auth/logout',
  tags: ['Auth'],
  summary: 'Log out (revokes all sessions of the user)',
  security: secured,
  responses: {
    204: { description: 'Logged out' },
    401: errorResponse('Not authenticated'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/auth/me',
  tags: ['Auth'],
  summary: 'Get the current user profile',
  security: secured,
  responses: {
    200: { description: 'Current user', ...json(MeResponseSchema) },
    401: errorResponse('Not authenticated'),
    403: errorResponse('Account removed (ACCOUNT_REMOVED)'),
  },
});
