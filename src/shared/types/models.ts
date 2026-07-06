export type CalendarEvent = {
  id: number
  title: string
  description: string | null
  location: string | null
  startAt: string
  endAt: string
  allDay: boolean
  timezone: string
  reminders: number[]
  colorTag: string | null
  eventType: string
  syncStatus: string
}

export type BudgetCategory = {
  id: number
  name: string
  kind: 'income' | 'expense'
  color: string | null
}

export type BudgetTransaction = {
  id: number
  category_id: number | null
  category_name: string | null
  kind: 'income' | 'expense'
  amount_cents: number
  occurred_at: string
  note: string | null
  payment_method: string | null
  account_name: string | null
}

export type CalorieEntry = {
  id: number
  food_name: string
  consumed_at: string
  calories: number
  protein: number | null
  carbs: number | null
  fat: number | null
  serving_size: string | null
  meal_type: string | null
}
