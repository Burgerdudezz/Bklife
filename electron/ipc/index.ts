import { registerBudgetIpc } from './budget.ipc'
import { registerCalendarIpc } from './calendar.ipc'
import { registerCaloriesIpc } from './calories.ipc'
import { registerSystemIpc } from './system.ipc'

let registered = false

export const registerIpcHandlers = () => {
  if (registered) {
    return
  }

  registerCalendarIpc()
  registerBudgetIpc()
  registerCaloriesIpc()
  registerSystemIpc()

  registered = true
}
