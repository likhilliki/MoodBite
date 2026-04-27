import { Request, Response } from 'express';
import { mealLogRequestSchema, MealDocument, logger } from '@moodbite/shared';
import crypto from 'crypto';
import { AiService } from '../services/aiService.js';
import { DbService } from '../services/dbService.js';
import { PubsubService } from '../services/pubsubService.js';
import { TaskService } from '../services/taskService.js';

export class MealController {
  constructor(
    private aiService: AiService,
    private dbService: DbService,
    private pubsubService: PubsubService,
    private taskService: TaskService
  ) {}

  logMeal = async (req: Request, res: Response) => {
    try {
      const traceId = req.headers['x-cloud-trace-context'] as string || crypto.randomUUID();
      const rawData = req.body;
      
      const parsed = mealLogRequestSchema.safeParse(rawData);
      if (!parsed.success) {
        logger.warn('Invalid meal log request', { traceId, errors: parsed.error });
        return res.status(400).json({ error: parsed.error });
      }

      const data = parsed.data;
      // Ensure the token's UID matches the requested userId for security
      if ((req as any).user.uid !== data.userId) {
        logger.warn('UID mismatch', { traceId, userId: data.userId });
        return res.status(403).json({ error: 'Forbidden' });
      }

      let analysis;
      if (data.photoBase64) {
        const cachedRes = await this.dbService.checkPhotoCache(data.photoBase64);
        if (cachedRes.ok && cachedRes.value) {
          analysis = cachedRes.value;
          logger.info('Cache hit for photo', { traceId, userId: data.userId });
        }
      }

      if (!analysis) {
        const identifyRes = await this.aiService.identifyFood(data.photoBase64, data.foodName);
        if (!identifyRes.ok) {
          logger.error('AI identification failed', { traceId, error: identifyRes.error });
          return res.status(500).json({ error: 'Failed to identify food' });
        }
        analysis = identifyRes.value;

        if (data.photoBase64) {
          await this.dbService.savePhotoCache(data.photoBase64, analysis);
        }
      }

      const mealDocument: MealDocument = {
        mealId: crypto.randomUUID(),
        userId: data.userId,
        foodLabel: analysis.foodLabel,
        calories: analysis.calories,
        macros: analysis.macros,
        preMoodScore: data.preMoodScore,
        timestamp: new Date().toISOString(),
      };

      const saveRes = await this.dbService.saveMeal(mealDocument);
      if (!saveRes.ok) {
        logger.error('Firestore save failed', { traceId, error: saveRes.error });
        return res.status(500).json({ error: 'Failed to save meal' });
      }

      const pubsubRes = await this.pubsubService.publishMealLogged(mealDocument.mealId, data.userId);
      if (!pubsubRes.ok) {
        logger.error('Pubsub event config failed to publish', { traceId, error: pubsubRes.error });
      }

      const taskRes = await this.taskService.enqueueCheckinNudge(mealDocument.mealId, data.userId);
      if (!taskRes.ok) {
        logger.error('Tasks enqueue failed', { traceId, error: taskRes.error });
      }

      logger.info('Meal logged successfully', { traceId, userId: data.userId, mealId: mealDocument.mealId });
      return res.status(200).json(mealDocument);
    } catch (error) {
      logger.error('Unhandled error in logMeal', { error });
      return res.status(500).json({ error: 'Internal Server Error' });
    }
  };
}
