import dayjs from 'dayjs'
import type { BudgetTransaction } from '../../../shared/types/models'
import type {
    BudgetProjectionInput,
    MonthlyBudgetProjection,
    MonthlyTransactionSummary
} from '../types/budget.types'

export const summarizeTransactionsForMonth = (
    transactions: BudgetTransaction[],
    monthKey: string
): MonthlyTransactionSummary => {
    return transactions.reduce<MonthlyTransactionSummary>(
        (summary, transaction) => {
            if (dayjs(transaction.occurred_at).format('YYYY-MM') !== monthKey) {
                return summary
            }

            if (transaction.kind === 'income') {
                summary.incomeVnd += transaction.amount_vnd
            } else {
                summary.expensesVnd += transaction.amount_vnd
            }

            summary.netVnd = summary.incomeVnd - summary.expensesVnd
            summary.transactionCount += 1
            return summary
        },
        {
            incomeVnd: 0,
            expensesVnd: 0,
            netVnd: 0,
            transactionCount: 0
        }
    )
}


export const calculateMonthlyProjection = (
    input: BudgetProjectionInput
): MonthlyBudgetProjection => {
    const elapsedDays = Math.min(Math.max(1, input.elapsedDays), input.daysInMonth)
    const remainingDays = Math.max(1, input.daysInMonth - elapsedDays)
    const desiredMoneyBufferVnd = Math.max(0, input.desiredMoneyBufferVnd ?? 0)
    const averageDailySpendingVnd = input.currentExpensesVnd / elapsedDays
    const projectedSpendingVnd = averageDailySpendingVnd * input.daysInMonth
    const projectedBalanceVnd = input.expectedMonthlyIncomeVnd - projectedSpendingVnd
    const projectedSurplusVnd = projectedBalanceVnd - desiredMoneyBufferVnd
    const distanceToGoalVnd = Math.max(0, input.savingsGoalVnd - input.currentSavingsVnd)
    const estimatedMonthsToGoal =
        distanceToGoalVnd === 0
            ? 0
            : projectedSurplusVnd > 0
              ? Math.ceil(distanceToGoalVnd / projectedSurplusVnd)
              : null
    const safeDailyExpenditureVnd = Math.max(
        0,
        (input.expectedMonthlyIncomeVnd - input.currentExpensesVnd - desiredMoneyBufferVnd) /
            remainingDays
    )

    return {
        averageDailySpendingVnd,
        projectedSpendingVnd,
        projectedBalanceVnd,
        projectedSurplusVnd,
        distanceToGoalVnd,
        estimatedMonthsToGoal,
        safeDailyExpenditureVnd
    }
}
