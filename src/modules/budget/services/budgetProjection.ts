export type BudgetDetailsInput = {
    expectedIncome: number
    desiredMoneyBuffer?: number
    savingsGoal: number
    fixedExpenditures: number
    remainingBalance: number
    plannedDailyExpenditure: number
    elapsedDays: number
    daysInMonth: number
}
export type MonthlyBudgetProjection = {
    AverageDailySpending: number
    ProjectedSpending: number
    ProjectedBalance: number
    ProjectedSurplus: number
    DistanceToGoal: number
    EstimatedDaysToGoal: number
    SafeDailyExpenditure: number
}
const currentExpensesVnd = transactions.reduce((total, transaction) => {
  if (transaction.kind === 'expense') {
    return total + transaction.amount_vnd
  }

  return total
}, 0)
export const calculateMonthlyProjection = (input: BudgetDetailsInput): MonthlyBudgetProjection => {
    const averageDailySpending = currentExpensesVnd / input.elapsedDays
    const projectedSpending = averageDailySpending * input.daysInMonth
    const projectedBalance = input.expectedIncome - projectedSpending
    const projectedSurplus = projectedBalance - input.plannedDailyExpenditure*input.daysInMonth
    const distanceToGoal = input.savingsGoal - projectedSurplus
    const estimatedDaysToGoal = distanceToGoal / input.plannedDailyExpenditure
    const safeDailyExpenditure = input.desiredMoneyBuffer !== undefined ? (projectedBalance - input.desiredMoneyBuffer) / input.daysInMonth : projectedBalance / input.daysInMonth
    return {
        AverageDailySpending: averageDailySpending,
        ProjectedSpending: projectedSpending,
        ProjectedBalance: projectedBalance,
        ProjectedSurplus: projectedSurplus,
        DistanceToGoal: distanceToGoal,
        EstimatedDaysToGoal: estimatedDaysToGoal,
        SafeDailyExpenditure: safeDailyExpenditure
    }
}
