import { VertexAI } from '@google-cloud/vertexai';
import { Result, wrapAsync, Archetype } from '@moodbite/shared';

export class AiService {
  constructor(private vertexAi: VertexAI) {}

  async generatePersonalisedNudge(archetype: Archetype): Promise<Result<string>> {
    return wrapAsync(
      (async () => {
        const generativeModel = this.vertexAi.preview.getGenerativeModel({
          model: 'gemini-1.5-pro-preview-0409',
        });

        const prompt = `You are a supportive AI coach. The user falls into the ${archetype} pattern. Write a short, empathetic push notification (under 100 characters) to help them make a better food choice right now.`;
        
        const res = await generativeModel.generateContent({ contents: [{ role: 'user', parts: [{ text: prompt }] }] });
        const text = res.response.candidates?.[0]?.content?.parts?.[0]?.text;
        
        return text ? text.trim() : 'Take a deep breath. You got this.';
      })()
    );
  }
}
