import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { PatternController } from '../src/controllers/patternController.js';
import { AiPredictionService } from '../src/services/aiPredictionService.js';
import { DbService } from '../src/services/dbService.js';
import { BigQueryService, UserTriplet } from '../src/services/bigQueryService.js';
import { success, failure } from '@moodbite/shared';

describe('PatternController', () => {
  let app: express.Express;
  let mockBigQueryService: Partial<BigQueryService>;
  let mockAiPredictionService: Partial<AiPredictionService>;
  let mockDbService: Partial<DbService>;

  beforeEach(() => {
    mockBigQueryService = {
      getLast30DaysTriplets: vi.fn(),
    };
    mockAiPredictionService = {
      predictBadOutcomeProbability: vi.fn(),
      determineArchetype: vi.fn().mockReturnValue('StressSnacker'),
    };
    mockDbService = {
      flagDangerWindow: vi.fn().mockResolvedValue(success(undefined)),
      updateUserArchetype: vi.fn().mockResolvedValue(success(undefined)),
    };

    const patternController = new PatternController(
      mockBigQueryService as BigQueryService,
      mockAiPredictionService as AiPredictionService,
      mockDbService as DbService
    );

    app = express();
    app.use(express.json());
    app.post('/', patternController.handlePubsubPush);
  });

  it('should process push correctly and write danger window when P > 0.72', async () => {
    mockBigQueryService.getLast30DaysTriplets = vi.fn().mockResolvedValue(success([]));
    mockAiPredictionService.predictBadOutcomeProbability = vi.fn().mockResolvedValue(success(0.80));

    const payload = Buffer.from(JSON.stringify({ userId: 'test-user' })).toString('base64');

    const res = await request(app).post('/').send({
      message: { data: payload }
    });

    expect(res.status).toBe(204);
    expect(mockBigQueryService.getLast30DaysTriplets).toHaveBeenCalledWith('test-user');
    expect(mockAiPredictionService.determineArchetype).toHaveBeenCalled();
    expect(mockDbService.updateUserArchetype).toHaveBeenCalled();
    expect(mockAiPredictionService.predictBadOutcomeProbability).toHaveBeenCalled();
    expect(mockDbService.flagDangerWindow).toHaveBeenCalledWith('test-user', 0.80, 'StressSnacker');
  });

  it('should not write danger window when P <= 0.72', async () => {
    mockBigQueryService.getLast30DaysTriplets = vi.fn().mockResolvedValue(success([]));
    mockAiPredictionService.predictBadOutcomeProbability = vi.fn().mockResolvedValue(success(0.50));

    const payload = Buffer.from(JSON.stringify({ userId: 'test-user' })).toString('base64');

    const res = await request(app).post('/').send({
      message: { data: payload }
    });

    expect(res.status).toBe(204);
    expect(mockDbService.flagDangerWindow).not.toHaveBeenCalled();
  });
  
  it('should handle cluster logic via archetype unit test style directly on AiPrediction', () => {
    // Basic demonstration of testing logic separately 
    const aiPredictionService = new AiPredictionService('proj', 'loc', 'end');
    
    const triplets = [
      { mealId: '1', preMoodScore: 5, foodLabel: 'Cake', energy: 1, focus: 1, digestion: 1, timestamp: '123' },
      { mealId: '2', preMoodScore: 5, foodLabel: 'Candy', energy: 1, focus: 1, digestion: 1, timestamp: '123' }
    ] as UserTriplet[];
    
    const archetype = aiPredictionService.determineArchetype(triplets);
    // Since avg mood is 5 which is >= 4, it should be StressSnacker based on our dummy logic
    expect(archetype).toBe('StressSnacker');
  });
});
