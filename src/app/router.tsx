import { createHashRouter } from 'react-router-dom'
import { AppLayout } from './layout/AppLayout'
import { BudgetPage } from '../modules/budget/pages/BudgetPage'
import { CalendarPage } from '../modules/calendar/pages/CalendarPage'
import { CaloriesPage } from '../modules/calories/pages/CaloriesPage'
import { DashboardPage } from '../modules/dashboard/pages/DashboardPage'
import { SettingsPage } from '../modules/settings/pages/SettingsPage'

export const router = createHashRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'calendar', element: <CalendarPage /> },
      { path: 'budget', element: <BudgetPage /> },
      { path: 'calories', element: <CaloriesPage /> },
      { path: 'settings', element: <SettingsPage /> }
    ]
  }
])
