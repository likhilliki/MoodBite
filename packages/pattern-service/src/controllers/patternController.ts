import { Request, Response } from 'express';
import { logger } from '@moodbite/shared';
import crypto from 'crypto';
import { BigQueryService } from '../services/bigQueryService.js';
import { AiPredictionService } from '../services/aiPredictionService.js';
import { DbService } from '../services/dbService.js';

export class PatternController {
  constructor(
    private bigQueryService: BigQueryService,
    private aiPredictionService: AiPredictionService,
    private dbService: DbService
  ) {}

  handlePubsubPush = async (req: Request, res: Response) => {
    try {
      const traceId = req.headers['x-cloud-trace-context'] as string || crypto.randomUUID();
      const pubsubMessage = req.body.message;
      
      if (!pubsubMessage || !pubsubMessage.data) {
        logger.warn('Missing Pub/Sub message data', { traceId });
        return res.status(400).send('Bad Request');
      }

      const payload = JSON.parse(Buffer.from(pubsubMessage.data, 'base64').toString('utf-8'));
      const userId = payload.userId;
      
      if (!userId) {
        logger.warn('Missing userId in payload', { traceId });
        return res.status(400).send('Bad Request');
      }

      logger.info('Pattern check started', { traceId, userId });

      const tripletsRes = await this.bigQueryService.getLast30DaysTriplets(userId);
      if (!tripletsRes.ok) {
        logger.error('Failed to get triplets from BigQuery', { traceId, error: tripletsRes.error });
        return res.status(500).send('Internal Server Error');
      }
      
      const archetype = this.aiPredictionService.determineArchetype(tripletsRes.value);
      await this.dbService.updateUserArchetype(userId, archetype);

      const predictionRes = await this.aiPredictionService.predictBadOutcomeProbability({ recentMealsCount: tripletsRes.value.length });
      
      if (!predictionRes.ok) {
        logger.error('Failed to predict bad outcome', { traceId, error: predictionRes.error });
        return res.status(500).send('Internal Server Error');
      }
      
      const probability = predictionRes.value;
      
      // If probability > 0.72 as per requirements
      if (probability > 0.72) {
        logger.info('Danger window detected', { traceId, userId, probability, archetype });
        await this.dbService.flagDangerWindow(userId, probability, archetype);
      } else {
        logger.info('No danger window detected', { traceId, userId, probability, archetype });
      }

      res.status(204).send();
    } catch (error) {
      logger.error('Unhandled error in handlePubsubPush', { error });
      return res.status(500).send('Internal Server Error');
    }
  };
}
