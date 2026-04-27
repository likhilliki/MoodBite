import { BigQuery } from '@google-cloud/bigquery';
import { Result, wrapAsync } from '@moodbite/shared';

export type UserTriplet = {
  mealId: string;
  preMoodScore: number;
  foodLabel: string;
  energy: number;
  focus: number;
  digestion: number;
  timestamp: string;
};

export class BigQueryService {
  constructor(private bigquery: BigQuery) {}

  async getLast30DaysTriplets(userId: string): Promise<Result<UserTriplet[]>> {
    return wrapAsync(
      (async () => {
        // BigQuery is partitioned by userId and date, clustered by archetype as per requirements.
        // We use parameterized query to prevent SQL injection.
        const query = `
          SELECT mealId, preMoodScore, foodLabel, energy, focus, digestion, timestamp
          FROM \`moodbite-project.analytics.meal_mood_triplets\`
          WHERE userId = @userId
            AND DATE(timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
        `;

        const options = {
          query: query,
          params: { userId },
        };

        const [rows] = await this.bigquery.query(options);
        return rows as UserTriplet[];
      })()
    );
  }
}
