import { VertexAI } from '@google-cloud/vertexai';
import sharp from 'sharp';
import { Result, wrapAsync, failure, success, logger } from '@moodbite/shared';

export interface FoodAnalysis {
  foodLabel: string;
  calories: number;
  macros: { protein: number; carbs: number; fat: number };
}

export class AiService {
  constructor(private vertexAi: VertexAI, private projectId: string) {}

  async compressImage(photoBase64: string): Promise<Result<string>> {
    return wrapAsync(
      (async () => {
        const buffer = Buffer.from(photoBase64, 'base64');
        logger.info('Compressing image...', { sizeBefore: buffer.length });
        
        let quality = 80;
        let compressed = await sharp(buffer).jpeg({ quality }).toBuffer();
        
        // Loop to ensure image is <= 200KB as per constraints
        while (compressed.length > 200 * 1024 && quality > 10) {
          quality -= 10;
          compressed = await sharp(buffer).jpeg({ quality }).toBuffer();
        }

        if (compressed.length > 200 * 1024) {
          throw new Error('Could not compress image below 200KB');
        }

        logger.info('Image compressed', { sizeAfter: compressed.length });
        return compressed.toString('base64');
      })()
    );
  }

  async identifyFood(photoBase64?: string, foodName?: string): Promise<Result<FoodAnalysis>> {
    return wrapAsync(
      (async () => {
        const generativeModel = this.vertexAi.preview.getGenerativeModel({
          model: 'gemini-1.5-flash-preview-0409',
        });

        let prompt = "Identify the main food in this image and estimate the calories and macros. Respond strictly in JSON format matching this structure: {\"foodLabel\": \"...\", \"calories\": 0, \"macros\": {\"protein\": 0, \"carbs\": 0, \"fat\": 0}}";
        let requestContent: any[] = [{ text: prompt }];

        if (photoBase64) {
          const compressRes = await this.compressImage(photoBase64);
          if (!compressRes.ok) throw compressRes.error;
          
          requestContent.push({
            inlineData: {
              data: compressRes.value,
              mimeType: 'image/jpeg',
            },
          });
        } else if (foodName) {
          prompt = `Estimate the calories and macros for a typical serving of ${foodName}. Respond strictly in JSON format matching this structure: {\"foodLabel\": \"${foodName}\", \"calories\": 0, \"macros\": {\"protein\": 0, \"carbs\": 0, \"fat\": 0}}`;
          requestContent = [{ text: prompt }];
        } else {
          throw new Error('Must provide photoBase64 or foodName');
        }

        const res = await generativeModel.generateContent({ contents: [{ role: 'user', parts: requestContent }] });
        const responseText = res.response.candidates?.[0]?.content?.parts?.[0]?.text;
        
        if (!responseText) throw new Error('Empty response from Vertex AI');

        const cleanedJson = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleanedJson) as FoodAnalysis;
        return parsed;
      })()
    );
  }
}
