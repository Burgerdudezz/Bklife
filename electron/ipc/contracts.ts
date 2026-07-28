import { z } from 'zod'
export { channel } from './channels'

export const calendarEventSchema = z.object({
  title: z.string().min(1),
  description: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  startAt: z.string(),
  endAt: z.string(),
  allDay: z.boolean().default(false),
  timezone: z.string().default('UTC'),
  reminders: z.array(z.number().int().nonnegative()).default([]),
  colorTag: z.string().nullable().optional(),
  eventType: z.string().default('general')
})

export const idSchema = z.object({
  id: z.number().int().positive()
})

export const budgetTransactionSchema = z.object({
  categoryId: z.number().int().positive().nullable().optional(),
  kind: z.enum(['income', 'expense']),
  amountVnd: z.number().int().positive(),
  occurredAt: z.string(),
  note: z.string().nullable().optional(),
  paymentMethod: z.string().nullable().optional(),
  accountName: z.string().nullable().optional()
})

export const budgetGoalSchema = z.object({
  categoryId: z.number().int().positive(),
  goalName: z.string().trim().min(1).max(100),
  monthKey: z.string().regex(/^\d{4}-\d{2}$/),
  targetVnd: z.number().int().positive()
})

export const savingGoalSchema = z.object({
  name: z.string().trim().min(1).max(100),
  targetVnd: z.number().int().positive(),
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  priority: z.number().int().nonnegative().optional().default(0),
})

export const savingGoalUpdateID = savingGoalSchema.extend({
  id: z.number().int().positive()
})

export const savingContributionSchema = z.object({
  goalId: z.number().int().positive(),
  action: z.enum(['contribute', 'withdraw']),
  amountVnd: z.number().int().positive(),
  occurredAt: z.string(),
  note: z.string().trim().max(500).nullable().optional()
})

export const calorieEntrySchema = z.object({
  foodName: z.string().min(1),
  consumedAt: z.string(),
  calories: z.number().int().positive(),
  protein: z.number().nonnegative().nullable().optional(),
  carbs: z.number().nonnegative().nullable().optional(),
  fat: z.number().nonnegative().nullable().optional(),
  servingSize: z.string().nullable().optional(),
  mealType: z.enum(['breakfast', 'lunch', 'dinner', 'snack']).nullable().optional()
})

export const calorieGoalSchema = z.object({
  dayKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  calorieTarget: z.number().int().positive()
})

export const settingsSchema = z.object({
  key: z.string().min(1),
  value: z.string()
})
