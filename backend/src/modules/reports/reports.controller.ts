import type { RequestHandler } from 'express';
import { currentUser, idParam } from '../../shared/http/request.js';
import type { AdminReportsQuery, CreateReportBody, UpdateReportStatusBody } from './reports.schemas.js';
import * as service from './reports.service.js';

export const create: RequestHandler = async (req, res) => {
  const body = req.validated?.body as CreateReportBody;
  res.status(201).json({ data: await service.create(currentUser(req), idParam(req), body) });
};

export const list: RequestHandler = async (req, res) => {
  res.json(await service.list(req.validated?.query as AdminReportsQuery));
};

export const getById: RequestHandler = async (req, res) => {
  res.json({ data: await service.getById(idParam(req)) });
};

export const updateStatus: RequestHandler = async (req, res) => {
  const body = req.validated?.body as UpdateReportStatusBody;
  res.json({ data: await service.updateStatus(currentUser(req), idParam(req), body) });
};
