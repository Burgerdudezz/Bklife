import { z } from 'zod'

export const channel = {
  calendarList: 'calendar:list',
  calendarCreate: 'calendar:create',
  calendarUpdate: 'calendar:update',
  calendarDelete: 'calendar:delete',
  budgetSummary: 'budget:summary',
  budgetListTransactions: 'budget:list-transactions',
  budgetCreateTransaction: 'budget:create-transaction',
  budgetDeleteTransaction: 'budget:delete-transaction',
  budgetListCategories: 'budget:list-categories',
  budgetSetGoal: 'budget:set-goal',
  caloriesSummary: 'calories:summary',
  caloriesListEntries: 'calories:list-entries',
  caloriesCreateEntry: 'calories:create-entry',
  caloriesDeleteEntry: 'calories:delete-entry',
  caloriesSetGoal: 'calories:set-goal',
  settingsGet: 'settings:get',
  settingsSet: 'settings:set',
  googleConnect: 'google:connect',
  googleDisconnect: 'google:disconnect',
  googleSync: 'google:sync',
  dashboardSummary: 'dashboard:summary'
} as const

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
  amountCents: z.number().int().positive(),
  occurredAt: z.string(),
  note: z.string().nullable().optional(),
  paymentMethod: z.string().nullable().optional(),
  accountName: z.string().nullable().optional()
})

export const budgetGoalSchema = z.object({
  categoryId: z.number().int().positive(),
  monthKey: z.string().regex(/^\d{4}-\d{2}$/),
  targetCents: z.number().int().positive()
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
