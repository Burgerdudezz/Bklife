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
export type MonthlyTransactionSummary = {
  incomeVnd: number
  expensesVnd: number
  netVnd: number
  transactionCount: number
}
export type BudgetProjectionInput = {
  expectedMonthlyIncomeVnd: number
  desiredMoneyBufferVnd?: number
  currentSavingsVnd: number
  savingsGoalVnd: number
  currentExpensesVnd: number
  elapsedDays: number
  daysInMonth: number
}
export type MonthlyBudgetProjection = {
  averageDailySpendingVnd: number
  projectedSpendingVnd: number
  projectedBalanceVnd: number
  projectedSurplusVnd: number
  distanceToGoalVnd: number
  estimatedMonthsToGoal: number | null
  safeDailyExpenditureVnd: number
}
