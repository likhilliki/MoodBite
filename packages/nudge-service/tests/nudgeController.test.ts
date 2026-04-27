import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { NudgeController } from '../src/controllers/nudgeController.js';
import { AiService } from '../src/services/aiService.js';
import { DbService } from '../src/services/dbService.js';
import { FcmService } from '../src/services/fcmService.js';
import { BigQueryService } from '../src/services/bigQueryService.js';
import { success, failure } from '@moodbite/shared';

describe('NudgeController', () => {
  let app: express.Express;
  let mockDbService: Partial<DbService>;
  let mockAiService: Partial<AiService>;
  let mockFcmService: Partial<FcmService>;
  let mockBigQueryService: Partial<BigQueryService>;

  beforeEach(() => {
    mockDbService = {
      getActiveDangerWindow: vi.fn(),
      clearDangerWindow: vi.fn().mockResolvedValue(success(undefined)),
      completeTriplet: vi.fn().mockResolvedValue(success(undefined)),
      getUserToken: vi.fn().mockResolvedValue(success('mock-token')),
    };
    mockAiService = {
      generatePersonalisedNudge: vi.fn().mockResolvedValue(success('Take it easy!')),
    };
    mockFcmService = {
      sendNudge: vi.fn().mockResolvedValue(success('msg-id')),
    };
    mockBigQueryService = {
      streamTripletToBigQuery: vi.fn().mockResolvedValue(success(undefined)),
    };

    const nudgeController = new NudgeController(
      mockDbService as DbService,
      mockAiService as AiService,
      mockFcmService as FcmService,
      mockBigQueryService as BigQueryService
    );

    app = express();
    app.use(express.json());
    app.post('/send-nudge', nudgeController.sendNudge);
    app.post('/checkin-callback', nudgeController.checkinCallback);
  });

  it('should send nudge if danger window is found', async () => {
    mockDbService.getActiveDangerWindow = vi.fn().mockResolvedValue(success({ archetype: 'BoredomBrowser', docId: '123' }));
    
    const res = await request(app).post('/send-nudge').send({
      userId: 'test-user',
      mealId: 'meal-123'
    });

    expect(res.status).toBe(200);
    expect(mockAiService.generatePersonalisedNudge).toHaveBeenCalledWith('BoredomBrowser');
    expect(mockFcmService.sendNudge).toHaveBeenCalledWith('test-user', 'mock-token', 'Take it easy!', 'meal-123');
    expect(mockDbService.clearDangerWindow).toHaveBeenCalledWith('123');
  });

  it('should process checkin and stream to BigQuery', async () => {
    const payload = {
      mealId: 'm123',
      userId: 'test-user',
      energy: 4,
      focus: 5,
      digestion: 3
    };

    const res = await request(app).post('/checkin-callback').send(payload);

    expect(res.status).toBe(200);
    expect(mockDbService.completeTriplet).toHaveBeenCalledWith('m123', 4, 5, 3);
    expect(mockBigQueryService.streamTripletToBigQuery).toHaveBeenCalledWith(payload);
  });

  it('should fail checkin if payload invalid', async () => {
    const res = await request(app).post('/checkin-callback').send({ energy: 6 }); // invalid
    expect(res.status).toBe(400);
  });
});
