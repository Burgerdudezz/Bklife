import dayjs from 'dayjs'
import type { BudgetCategory, BudgetTransaction } from '../../../shared/types/models'
import type {SavingGoal} from '../types/budget.types'

export const budgetService = {
  async listTransactions() {
    return (await window.bklife.budget.listTransactions()) as BudgetTransaction[]
  },
  async listCategories() {
    return (await window.bklife.budget.listCategories()) as BudgetCategory[]
  },
  async listSavingGoals() {
    return (await window.bklife.budget.listSavingGoals()) as SavingGoal[]
  },
  async createSavingGoal(payload: {
    name: string
    targetVnd: number
    targetDate?: string | null
    priority?: number
  }) {
    return window.bklife.budget.createSavingGoal({
      name: payload.name.trim(),
      targetVnd: Math.round(payload.targetVnd),
      targetDate: payload.targetDate || null,
      priority: payload.priority ?? 0
    })
  },
  async createSavingContribution(payload: {
    goalId: number
    action: 'contribute' | 'withdraw'
    amountVnd: number
    note?: string
  }) {
    return window.bklife.budget.createSavingContribution({
      goalId: payload.goalId,
      action: payload.action,
      amountVnd: Math.round(payload.amountVnd),
      occurredAt: dayjs().toISOString(),
      note: payload.note?.trim() || null
    })
  },
  async createTransaction(payload: {
    categoryId: number
    kind: 'income' | 'expense'
    amountVnd: number
    note?: string
  }) {
    return window.bklife.budget.createTransaction({
      categoryId: payload.categoryId,
      kind: payload.kind,
      amountVnd: Math.round(payload.amountVnd),
      occurredAt: dayjs().toISOString(),
      note: payload.note ?? null,
      paymentMethod: null,
      accountName: null
    })
  },
  
  async deleteTransaction(id: number) {
    return window.bklife.budget.deleteTransaction(id)
  },
  async setGoal(categoryId: number, targetVnd: number, goalName: string) {
    return window.bklife.budget.setGoal({
      categoryId,
      monthKey: dayjs().format('YYYY-MM'),
      targetVnd: Math.round(targetVnd),
      goalName
    })
  },
  async summary() {
    return window.bklife.budget.summary()
  }
}
