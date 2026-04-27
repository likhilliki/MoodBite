import { Request, Response } from 'express';
import { logger, outcomeRequestSchema } from '@moodbite/shared';
import crypto from 'crypto';
import { DbService } from '../services/dbService.js';
import { AiService } from '../services/aiService.js';
import { FcmService } from '../services/fcmService.js';
import { BigQueryService } from '../services/bigQueryService.js';

export class NudgeController {
  constructor(
    private dbService: DbService,
    private aiService: AiService,
    private fcmService: FcmService,
    private bigQueryService: BigQueryService
  ) {}

  sendNudge = async (req: Request, res: Response) => {
    try {
      const traceId = req.headers['x-cloud-trace-context'] as string || crypto.randomUUID();
      const { userId, mealId } = req.body;

      if (!userId || !mealId) {
        return res.status(400).json({ error: 'Missing userId or mealId' });
      }

      logger.info('Checking for danger windows to trigger nudge', { traceId, userId });

      const dangerRes = await this.dbService.getActiveDangerWindow(userId);
      if (!dangerRes.ok) throw dangerRes.error;

      if (dangerRes.value) {
        const { archetype, docId } = dangerRes.value;

        const tokenRes = await this.dbService.getUserToken(userId);
        if (!tokenRes.ok) throw tokenRes.error;
        
        if (tokenRes.value) {
          const aiRes = await this.aiService.generatePersonalisedNudge(archetype);
          if (!aiRes.ok) throw aiRes.error;
          
          const fcmRes = await this.fcmService.sendNudge(userId, tokenRes.value, aiRes.value, mealId);
          if (!fcmRes.ok) throw fcmRes.error;
          
          await this.dbService.clearDangerWindow(docId);
          logger.info('Personalised nudge sent', { traceId, userId, mealId });
        }
      }

      res.status(200).send({ success: true });
    } catch (error) {
      logger.error('Unhandled error in sendNudge', { error });
      return res.status(500).json({ error: 'Internal Server Error' });
    }
  };

  checkinCallback = async (req: Request, res: Response) => {
    try {
      const traceId = req.headers['x-cloud-trace-context'] as string || crypto.randomUUID();
      const parsed = outcomeRequestSchema.safeParse(req.body);

      if (!parsed.success) {
        logger.warn('Invalid checkin request', { traceId, errors: parsed.error });
        return res.status(400).json({ error: parsed.error });
      }

      const { mealId, userId, energy, focus, digestion } = parsed.data;

      const completionRes = await this.dbService.completeTriplet(mealId, energy, focus, digestion);
      if (!completionRes.ok) {
        logger.error('Failed to complete triplet in Firestore', { traceId, error: completionRes.error });
        return res.status(500).json({ error: 'Failed to complete triplet' });
      }

      const streamRes = await this.bigQueryService.streamTripletToBigQuery(parsed.data);
      if (!streamRes.ok) {
        logger.error('Failed to stream triplet to BigQuery', { traceId, error: streamRes.error });
      }

      logger.info('Check-in processed successfully', { traceId, userId, mealId });
      return res.status(200).json({ success: true });
    } catch (error) {
      logger.error('Unhandled error in checkinCallback', { error });
      return res.status(500).json({ error: 'Internal Server Error' });
    }
  };
}
