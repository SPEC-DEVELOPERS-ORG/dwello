import type { Request, RequestHandler } from 'express';
import { AppError } from '../../shared/errors/AppError.js';
import type {
  AdminPropertiesQuery,
  AdminUsersQuery,
  ApprovePropertyBody,
  RejectPropertyBody,
  RemoveUserBody,
  VerificationBody,
} from './admin.schemas.js';
import * as service from './admin.service.js';

const idParam = (req: Request) => (req.validated?.params as { id: string }).id;
const currentAdmin = (req: Request) => {
  if (!req.user) throw AppError.unauthorized();
  return req.user;
};

export const overview: RequestHandler = async (_req, res) => {
  res.json({ data: await service.getOverview() });
};

export const listProperties: RequestHandler = async (req, res) => {
  res.json(await service.listProperties(req.validated?.query as AdminPropertiesQuery));
};

export const getProperty: RequestHandler = async (req, res) => {
  res.json({ data: await service.getProperty(idParam(req)) });
};

export const approveProperty: RequestHandler = async (req, res) => {
  const { updatedAt } = req.validated?.body as ApprovePropertyBody;
  res.json({ data: await service.approveProperty(currentAdmin(req), idParam(req), updatedAt) });
};

export const rejectProperty: RequestHandler = async (req, res) => {
  const { reason } = req.validated?.body as RejectPropertyBody;
  res.json({ data: await service.rejectProperty(currentAdmin(req), idParam(req), reason) });
};

export const listUsers: RequestHandler = async (req, res) => {
  res.json(await service.listUsers(req.validated?.query as AdminUsersQuery));
};

export const getUser: RequestHandler = async (req, res) => {
  res.json({ data: await service.getUser(idParam(req)) });
};

export const setVerification: RequestHandler = async (req, res) => {
  const { isVerified } = req.validated?.body as VerificationBody;
  res.json({ data: await service.setVerification(currentAdmin(req), idParam(req), isVerified) });
};

export const removeUser: RequestHandler = async (req, res) => {
  const { reason } = req.validated?.body as RemoveUserBody;
  res.json({ data: await service.removeUser(currentAdmin(req), idParam(req), reason) });
};
