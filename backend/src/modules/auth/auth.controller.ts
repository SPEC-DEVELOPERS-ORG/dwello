import type { RequestHandler } from 'express';
import { AppError } from '../../shared/errors/AppError.js';
import type { LoginBody, RefreshBody, RegisterBody } from './auth.schemas.js';
import * as authService from './auth.service.js';

export const register: RequestHandler = async (req, res) => {
  const result = await authService.register(req.validated?.body as RegisterBody);
  res.status(201).json(result);
};

export const login: RequestHandler = async (req, res) => {
  res.json(await authService.login(req.validated?.body as LoginBody));
};

export const refresh: RequestHandler = async (req, res) => {
  res.json(await authService.refresh(req.validated?.body as RefreshBody));
};

export const logout: RequestHandler = async (req, res) => {
  if (!req.accessToken) throw AppError.unauthorized();
  await authService.logout(req.accessToken);
  res.status(204).end();
};

export const me: RequestHandler = (req, res) => {
  res.json({ user: req.user });
};
