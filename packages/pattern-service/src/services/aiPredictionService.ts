import aiplatform from '@google-cloud/aiplatform';
import { Result, wrapAsync, Archetype } from '@moodbite/shared';
import { UserTriplet } from './bigQueryService.js';

const { PredictionServiceClient } = aiplatform.v1;
const helpers = aiplatform.helpers;

export class AiPredictionService {
  private client: aiplatform.v1.PredictionServiceClient;

  constructor(
    private projectId: string,
    private location: string,
    private endpointId: string
  ) {
    this.client = new PredictionServiceClient({
      apiEndpoint: `${location}-aiplatform.googleapis.com`,
    });
  }

  async predictBadOutcomeProbability(currentContext: any): Promise<Result<number>> {
    return wrapAsync(
      (async () => {
        if (!this.endpointId || this.endpointId === 'MOCK') {
            // For environments without full model setup yet
            return 0.75;
        }

        const endpoint = `projects/${this.projectId}/locations/${this.location}/endpoints/${this.endpointId}`;
        const instanceValue = helpers.toValue(currentContext) as Record<string, any>;

        const request = {
          endpoint,
          instances: [instanceValue],
        };

        const [response] = await this.client.predict(request);
        const predictions = response.predictions;
        if (!predictions || predictions.length === 0) return 0;
        
        // Assume the output is a set of probabilities, getting the positive class probability
        const prob = predictions[0].structValue?.fields?.['probabilities']?.listValue?.values?.[1]?.numberValue;
        return prob || 0;
      })()
    );
  }

  determineArchetype(triplets: UserTriplet[]): Archetype {
    // Basic logic to cluster user into archetype based on requirements
    let avgMood = 0;
    if (triplets.length > 0) {
      avgMood = triplets.reduce((acc, current) => acc + current.preMoodScore, 0) / triplets.length;
    }

    if (avgMood >= 4) {
      return "StressSnacker"; // High mood score roughly equates to high stress based on our 1-5 scale mapped assumption
    } else if (triplets.some(t => t.foodLabel.toLowerCase().includes('cake') || t.foodLabel.toLowerCase().includes('party'))) {
      return "CelebrationSplurger";
    }
    
    return "BoredomBrowser";
  }
}
