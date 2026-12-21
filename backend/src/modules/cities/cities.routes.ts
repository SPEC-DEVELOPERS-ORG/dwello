import { Router } from 'express';
import { listCities } from './cities.controller.js';

export const citiesRouter = Router();

citiesRouter.get('/', listCities);
