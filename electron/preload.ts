import { contextBridge, ipcRenderer } from 'electron'
import { channel } from './ipc/channels'

const api = {
  calendar: {
    list: () => ipcRenderer.invoke(channel.calendarList),
    create: (payload: unknown) => ipcRenderer.invoke(channel.calendarCreate, payload),
    update: (payload: unknown) => ipcRenderer.invoke(channel.calendarUpdate, payload),
    delete: (id: number) => ipcRenderer.invoke(channel.calendarDelete, { id }),
    clear: () => ipcRenderer.invoke(channel.calendarClear)
  },
  budget: {
    summary: () => ipcRenderer.invoke(channel.budgetSummary),
    listTransactions: () => ipcRenderer.invoke(channel.budgetListTransactions),
    createTransaction: (payload: unknown) =>
      ipcRenderer.invoke(channel.budgetCreateTransaction, payload),
    deleteTransaction: (id: number) =>
      ipcRenderer.invoke(channel.budgetDeleteTransaction, { id }),
    listCategories: () => ipcRenderer.invoke(channel.budgetListCategories),
    setGoal: (payload: unknown) => ipcRenderer.invoke(channel.budgetSetGoal, payload),
    listSavingGoals: () => ipcRenderer.invoke(channel.budgetListSavingGoals),
    createSavingGoal: (payload: unknown) =>
      ipcRenderer.invoke(channel.budgetCreateSavingGoal, payload),
    updateSavingGoal: (payload: unknown) =>
      ipcRenderer.invoke(channel.budgetUpdateSavingGoal, payload),
    deleteSavingGoal: (id: number) =>
      ipcRenderer.invoke(channel.budgetDeleteSavingGoal, { id }),
    createSavingContribution: (payload: unknown) =>
      ipcRenderer.invoke(channel.budgetCreateSavingContribution, payload)
  },
  calories: {
    summary: () => ipcRenderer.invoke(channel.caloriesSummary),
    listEntries: () => ipcRenderer.invoke(channel.caloriesListEntries),
    createEntry: (payload: unknown) => ipcRenderer.invoke(channel.caloriesCreateEntry, payload),
    deleteEntry: (id: number) => ipcRenderer.invoke(channel.caloriesDeleteEntry, { id }),
    setGoal: (payload: unknown) => ipcRenderer.invoke(channel.caloriesSetGoal, payload)
  },
  settings: {
    get: () => ipcRenderer.invoke(channel.settingsGet),
    set: (payload: unknown) => ipcRenderer.invoke(channel.settingsSet, payload)
  },
  google: {
    connect: () => ipcRenderer.invoke(channel.googleConnect),
    disconnect: () => ipcRenderer.invoke(channel.googleDisconnect),
    sync: () => ipcRenderer.invoke(channel.googleSync)
  },
  dashboard: {
    summary: () => ipcRenderer.invoke(channel.dashboardSummary)
  }
}

contextBridge.exposeInMainWorld('bklife', api)
