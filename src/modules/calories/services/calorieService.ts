import dayjs from 'dayjs'
import type { CalorieEntry } from '../../../shared/types/models'

export const calorieService = {
  async listEntries() {
    return (await window.bklife.calories.listEntries()) as CalorieEntry[]
  },
  async createEntry(payload: {
    foodName: string
    calories: number
    protein?: number
    carbs?: number
    fat?: number
    servingSize?: string
    mealType?: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  }) {
    return window.bklife.calories.createEntry({
      ...payload,
      consumedAt: dayjs().toISOString()
    })
  },
  async deleteEntry(id: number) {
    return window.bklife.calories.deleteEntry(id)
  },
  async setDailyGoal(calorieTarget: number) {
    return window.bklife.calories.setGoal({
      dayKey: dayjs().format('YYYY-MM-DD'),
      calorieTarget
    })
  },
  async summary() {
    return window.bklife.calories.summary()
  }
}
