import type { RequestHandler } from 'express';
import { currentUser, idParam } from '../../shared/http/request.js';
import type {
  CreateInquiryBody,
  ReceivedInquiriesQuery,
  SentInquiriesQuery,
  UpdateInquiryStatusBody,
} from './inquiries.schemas.js';
import * as service from './inquiries.service.js';

export const getContact: RequestHandler = async (req, res) => {
  res.json({ data: await service.getOwnerContact(idParam(req)) });
};

export const create: RequestHandler = async (req, res) => {
  const { message } = req.validated?.body as CreateInquiryBody;
  res.status(201).json({ data: await service.create(currentUser(req), idParam(req), message) });
};

export const listSent: RequestHandler = async (req, res) => {
  res.json(await service.listSent(currentUser(req), req.validated?.query as SentInquiriesQuery));
};

export const listReceived: RequestHandler = async (req, res) => {
  res.json(await service.listReceived(currentUser(req), req.validated?.query as ReceivedInquiriesQuery));
};

export const updateStatus: RequestHandler = async (req, res) => {
  const { status } = req.validated?.body as UpdateInquiryStatusBody;
  res.json({ data: await service.updateStatus(currentUser(req), idParam(req), status) });
};
