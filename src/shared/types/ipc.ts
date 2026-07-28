export type BklifeApi = {
  calendar: {
    list: () => Promise<unknown[]>
    create: (payload: unknown) => Promise<{ id: number }>
    update: (payload: unknown) => Promise<{ ok: boolean }>
    delete: (id: number) => Promise<{ ok: boolean }>
    clear: () => Promise<{ ok: boolean; deletedCount: number }>
  }
  budget: {
    summary: () => Promise<unknown>
    listTransactions: () => Promise<unknown[]>
    createTransaction: (payload: unknown) => Promise<{ id: number }>
    deleteTransaction: (id: number) => Promise<{ ok: boolean }>
    listCategories: () => Promise<unknown[]>
    listSavingGoals: () => Promise<unknown[]>
    createSavingGoal: (payload: unknown) => Promise<{ id: number }>
    updateSavingGoal: (payload: unknown) => Promise<{ id: number }>
    deleteSavingGoal: (id: number) => Promise<{ ok: boolean }>
    createSavingContribution: (payload: unknown) => Promise<{ id: number }>
    setGoal: (payload: unknown) => Promise<{ ok: boolean }>
  }
  calories: {
    summary: () => Promise<unknown>
    listEntries: () => Promise<unknown[]>
    createEntry: (payload: unknown) => Promise<{ id: number }>
    deleteEntry: (id: number) => Promise<{ ok: boolean }>
    setGoal: (payload: unknown) => Promise<{ ok: boolean }>
  }
  settings: {
    get: () => Promise<unknown>
    set: (payload: unknown) => Promise<{ ok: boolean }>
  }
  google: {
    connect: () => Promise<unknown>
    disconnect: () => Promise<{ ok: boolean }>
    sync: () => Promise<unknown>
  }
  dashboard: {
    summary: () => Promise<unknown>
  }
}
