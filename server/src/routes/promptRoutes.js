import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { viewMyWork } from '../scheduler/garageView.js';
import { answerPrompt } from '../scheduler/pauseAndResume.js';
import { promptAnswerSchema } from '../schemas/scheduling.js';

export const promptRoutes = Router();

promptRoutes.post('/:id/answer', validate(promptAnswerSchema), async (req, res) => {
  const now = new Date();
  await answerPrompt(req.params.id, req.user._id, req.body.answer, now);
  res.json(await viewMyWork(req.user._id, now));
});
