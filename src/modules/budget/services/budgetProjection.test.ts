import { describe, expect, it } from 'vitest'
import type { BudgetTransaction } from '../../../shared/types/models'
import { calculateMonthlyProjection, summarizeTransactionsForMonth } from './budgetProjection'

const transaction = (
  id: number,
  kind: BudgetTransaction['kind'],
  amountVnd: number,
  occurredAt: string
): BudgetTransaction => ({
  id,
  category_id: null,
  category_name: null,
  kind,
  amount_vnd: amountVnd,
  occurred_at: occurredAt,
  note: null,
  payment_method: null,
  account_name: null
})

describe('summarizeTransactionsForMonth', () => {
  it('sums income and expenses only within the requested month', () => {
    const result = summarizeTransactionsForMonth(
      [
        transaction(1, 'income', 5_000_000, '2026-07-05T12:00:00.000Z'),
        transaction(2, 'expense', 800_000, '2026-07-10T12:00:00.000Z'),
        transaction(3, 'expense', 200_000, '2026-07-20T12:00:00.000Z'),
        transaction(4, 'income', 9_000_000, '2026-08-01T12:00:00.000Z')
      ],
      '2026-07'
    )

    expect(result).toEqual({
      incomeVnd: 5_000_000,
      expensesVnd: 1_000_000,
      netVnd: 4_000_000,
      transactionCount: 3
    })
  })

  it('returns zero totals when the month has no transactions', () => {
    const result = summarizeTransactionsForMonth([], '2026-07')

    expect(result).toEqual({
      incomeVnd: 0,
      expensesVnd: 0,
      netVnd: 0,
      transactionCount: 0
    })
  })
})

describe('calculateMonthlyProjection', () => {
  it('projects monthly spending and progress toward a savings goal', () => {
    const result = calculateMonthlyProjection({
      expectedMonthlyIncomeVnd: 10_000_000,
      desiredMoneyBufferVnd: 1_000_000,
      currentSavingsVnd: 4_000_000,
      savingsGoalVnd: 10_000_000,
      currentExpensesVnd: 2_000_000,
      elapsedDays: 10,
      daysInMonth: 30
    })

    expect(result).toEqual({
      averageDailySpendingVnd: 200_000,
      projectedSpendingVnd: 6_000_000,
      projectedBalanceVnd: 4_000_000,
      projectedSurplusVnd: 3_000_000,
      distanceToGoalVnd: 6_000_000,
      estimatedMonthsToGoal: 2,
      safeDailyExpenditureVnd: 350_000
    })
  })

  it('does not estimate a goal date when there is no projected surplus', () => {
    const result = calculateMonthlyProjection({
      expectedMonthlyIncomeVnd: 3_000_000,
      currentSavingsVnd: 0,
      savingsGoalVnd: 5_000_000,
      currentExpensesVnd: 2_000_000,
      elapsedDays: 10,
      daysInMonth: 30
    })

    expect(result.projectedSurplusVnd).toBe(-3_000_000)
    expect(result.estimatedMonthsToGoal).toBeNull()
    expect(result.safeDailyExpenditureVnd).toBe(50_000)
  })
})
