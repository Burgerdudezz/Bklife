import { create } from 'zustand'
import type { BudgetCategory, BudgetTransaction } from '../../../shared/types/models'
import { budgetService } from '../services/budgetService'

type BudgetState = {
  transactions: BudgetTransaction[]
  categories: BudgetCategory[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export const useBudgetStore = create<BudgetState>((set) => ({
  transactions: [],
  categories: [],
  loading: false,
  error: null,
  refresh: async () => {
    set({ loading: true, error: null })
    try {
      const [transactions, categories] = await Promise.all([
        budgetService.listTransactions(),
        budgetService.listCategories()
      ])
      set({ transactions, categories, loading: false })
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to load budget data', loading: false })
    }
  }
}))
