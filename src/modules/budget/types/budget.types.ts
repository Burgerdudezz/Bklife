export type BudgetGoalProgress = {
  categoryId: number
  targetVnd: number
  spentVnd: number
}
export type SavingGoal = {
  id: number
  name: string
  targetVnd: number
  targetDate: string | null
  priority: number
  status: 'active' | 'completed' | 'paused'
  currentVnd: number
  createdAt: string
  updatedAt: string
}
