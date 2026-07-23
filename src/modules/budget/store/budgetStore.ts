import { create } from 'zustand'
import type { BudgetCategory, BudgetTransaction } from '../../../shared/types/models'
import { budgetService } from '../services/budgetService'
import type {SavingGoal} from '../types/budget.types'

type BudgetState = {
  transactions: BudgetTransaction[]
  categories: BudgetCategory[]
  savingGoals: SavingGoal[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export const useBudgetStore = create<BudgetState>((set) => ({
  transactions: [],
  categories: [],
  savingGoals: [],
  loading: false,
  error: null,
  refresh: async () => {
    set({ loading: true, error: null })
    try {
      const [transactions, categories, savingGoals] = await Promise.all([
        budgetService.listTransactions(),
        budgetService.listCategories(),
        budgetService.listSavingGoals()
      ])
      set({ transactions, categories, savingGoals, loading: false })
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to load budget data', loading: false })
    }
  }
}))
