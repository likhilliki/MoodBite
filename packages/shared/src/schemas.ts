import { z } from 'zod';

export const mealLogRequestSchema = z
  .object({
    userId: z.string(),
    photoBase64: z.string().optional(),
    foodName: z.string().optional(),
    preMoodScore: z.number().int().min(1).max(5),
  })
  .refine((data) => data.photoBase64 || data.foodName, {
    message: 'Either photoBase64 or foodName must be provided',
    path: ['photoBase64'],
  });

export const macrosSchema = z.object({
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
});

export const mealDocumentSchema = z.object({
  mealId: z.string(),
  userId: z.string(),
  foodLabel: z.string(),
  calories: z.number(),
  macros: macrosSchema,
  preMoodScore: z.number().int().min(1).max(5),
  timestamp: z.string(),
});

export const outcomeRequestSchema = z.object({
  mealId: z.string(),
  userId: z.string(),
  energy: z.number().int().min(1).max(5),
  focus: z.number().int().min(1).max(5),
  digestion: z.number().int().min(1).max(5),
});

export const mealOutcomeSchema = outcomeRequestSchema.extend({
  timestamp: z.string(),
});

export const archetypeSchema = z.enum(["StressSnacker", "BoredomBrowser", "CelebrationSplurger"]);

export type MealLogRequest = z.infer<typeof mealLogRequestSchema>;
export type MealDocument = z.infer<typeof mealDocumentSchema>;
export type OutcomeRequest = z.infer<typeof outcomeRequestSchema>;
export type MealOutcome = z.infer<typeof mealOutcomeSchema>;
export type Archetype = z.infer<typeof archetypeSchema>;
