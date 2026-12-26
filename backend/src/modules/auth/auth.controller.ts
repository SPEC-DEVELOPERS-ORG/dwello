import type { RequestHandler } from 'express';
import { AppError } from '../../shared/errors/AppError.js';
import { currentUser } from '../../shared/http/request.js';
import type {
  ChangePasswordBody,
  ForgotPasswordBody,
  LoginBody,
  RefreshBody,
  RegisterBody,
  ResetPasswordBody,
  UpdateProfileBody,
} from './auth.schemas.js';
import * as authService from './auth.service.js';

export const register: RequestHandler = async (req, res) => {
  const result = await authService.register(req.validated?.body as RegisterBody, req.ip);
  res.status(201).json(result);
};

export const login: RequestHandler = async (req, res) => {
  res.json(await authService.login(req.validated?.body as LoginBody, req.ip));
};

export const refresh: RequestHandler = async (req, res) => {
  res.json(await authService.refresh(req.validated?.body as RefreshBody, req.ip));
};

export const logout: RequestHandler = async (req, res) => {
  if (!req.accessToken) throw AppError.unauthorized();
  await authService.logout(req.accessToken);
  res.status(204).end();
};

export const me: RequestHandler = (req, res) => {
  res.json({ user: req.user });
};

export const updateMe: RequestHandler = async (req, res) => {
  res.json({ user: await authService.updateProfile(currentUser(req), req.validated?.body as UpdateProfileBody) });
};

export const changePassword: RequestHandler = async (req, res) => {
  res.json(await authService.changePassword(currentUser(req), req.validated?.body as ChangePasswordBody, req.ip));
};

export const forgotPassword: RequestHandler = (req, res) => {
  authService.forgotPassword(req.validated?.body as ForgotPasswordBody, req.ip);
  res.status(202).json({ message: 'If an account uses this email, a reset link is on its way.' });
};

export const resetPassword: RequestHandler = async (req, res) => {
  res.json(await authService.resetPassword(req.validated?.body as ResetPasswordBody, req.ip));
};
