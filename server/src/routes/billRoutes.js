import { Router } from 'express';
import { findOrFail } from '../errors.js';
import { validate } from '../middleware/validate.js';
import { Bill } from '../models/Bill.js';
import { billSchema } from '../schemas/bills.js';
import { BILL_NAMES, createBill, payBill } from '../services/billing.js';

export const billRoutes = Router();

billRoutes.post('/', validate(billSchema), async (req, res) => {
  const bill = await createBill(req.body.job, req.body.discount);
  res.status(201).json(await bill.populate(BILL_NAMES));
});

// ?status=UNPAID shows who still has to pay. Newest first.
billRoutes.get('/', async (req, res) => {
  const filter = req.query.status ? { status: String(req.query.status) } : {};
  const items = await Bill.find(filter).sort({ billNumber: -1 }).populate(BILL_NAMES);
  res.json({ items });
});

billRoutes.get('/:id', async (req, res) => {
  const bill = await findOrFail(Bill, req.params.id, 'Bill');
  res.json(await bill.populate(BILL_NAMES));
});

billRoutes.post('/:id/pay', async (req, res) => {
  const bill = await payBill(req.params.id, new Date());
  res.json(await bill.populate(BILL_NAMES));
});
