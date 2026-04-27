import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { MealController } from '../src/controllers/mealController.js';
import { authMiddleware } from '../src/middleware/authMiddleware.js';
import { AiService } from '../src/services/aiService.js';
import { DbService } from '../src/services/dbService.js';
import { PubsubService } from '../src/services/pubsubService.js';
import { TaskService } from '../src/services/taskService.js';
import { success, failure } from '@moodbite/shared';

describe('MealController', () => {
  let app: express.Express;
  let mockAiService: Partial<AiService>;
  let mockDbService: Partial<DbService>;
  let mockPubsubService: Partial<PubsubService>;
  let mockTaskService: Partial<TaskService>;

  beforeEach(() => {
    mockAiService = {
      identifyFood: vi.fn(),
    };
    mockDbService = {
      checkPhotoCache: vi.fn().mockResolvedValue(success(null)),
      savePhotoCache: vi.fn().mockResolvedValue(success(undefined)),
      saveMeal: vi.fn().mockResolvedValue(success(undefined)),
    };
    mockPubsubService = {
      publishMealLogged: vi.fn().mockResolvedValue(success('msg-id')),
    };
    mockTaskService = {
      enqueueCheckinNudge: vi.fn().mockResolvedValue(success('task-id')),
    };

    const mealController = new MealController(
      mockAiService as AiService,
      mockDbService as DbService,
      mockPubsubService as PubsubService,
      mockTaskService as TaskService
    );

    app = express();
    app.use(express.json());
    app.post('/log-meal', authMiddleware, mealController.logMeal);
  });

  it('should validate zod schema and return 400 for bad input', async () => {
    const res = await request(app).post('/log-meal').send({
      userId: 'test-user',
      preMoodScore: 6, // Invalid max
    });
    expect(res.status).toBe(400);
  });

  it('should process a valid meal log using foodName', async () => {
    mockAiService.identifyFood = vi.fn().mockResolvedValue(success({
      foodLabel: 'Apple',
      calories: 95,
      macros: { protein: 0.5, carbs: 25, fat: 0.3 }
    }));

    const res = await request(app).post('/log-meal').send({
      userId: 'test-user',
      foodName: 'Apple',
      preMoodScore: 3,
    });

    expect(res.status).toBe(200);
    expect(res.body.foodLabel).toBe('Apple');
    expect(res.body.calories).toBe(95);
    expect(mockDbService.saveMeal).toHaveBeenCalled();
    expect(mockPubsubService.publishMealLogged).toHaveBeenCalled();
    expect(mockTaskService.enqueueCheckinNudge).toHaveBeenCalled();
  });
});
