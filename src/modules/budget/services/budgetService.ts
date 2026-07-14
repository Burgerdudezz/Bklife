import dayjs from 'dayjs'
import type { BudgetCategory, BudgetTransaction } from '../../../shared/types/models'

export const budgetService = {
  async listTransactions() {
    return (await window.bklife.budget.listTransactions()) as BudgetTransaction[]
  },
  async listCategories() {
    return (await window.bklife.budget.listCategories()) as BudgetCategory[]
  },
  async createTransaction(payload: {
    categoryId: number
    kind: 'income' | 'expense'
    amountDollars: number
    note?: string
  }) {
    return window.bklife.budget.createTransaction({
      categoryId: payload.categoryId,
      kind: payload.kind,
      amountCents: Math.round(payload.amountDollars * 100),
      occurredAt: dayjs().toISOString(),
      note: payload.note ?? null,
      paymentMethod: null,
      accountName: null
    })
  },
  async deleteTransaction(id: number) {
    return window.bklife.budget.deleteTransaction(id)
  },
  async setGoal(categoryId: number, targetDollars: number, goalName: string) {
    return window.bklife.budget.setGoal({
      categoryId,
      monthKey: dayjs().format('YYYY-MM'),
      targetCents: Math.round(targetDollars * 100),
      goalName
    })
  },
  async summary() {
    return window.bklife.budget.summary()
  }
}
