import dayjs from 'dayjs'
import { ipcMain } from 'electron'
import { getDatabase } from '../db/client'
import { googleCalendarService } from '../services/googleCalendar'
import { googleOAuthService } from '../services/googleOAuth'
import { secureStore } from '../services/secureStore'
import { channel, settingsSchema } from './contracts'

export const registerSystemIpc = () => {
  ipcMain.handle(channel.settingsGet, () => {
    const db = getDatabase()

    const settingsRows = db.prepare('SELECT key, value FROM app_settings ORDER BY key ASC').all() as {
      key: string
      value: string
    }[]

    const settings = settingsRows.reduce<Record<string, string>>((acc, row) => {
      acc[row.key] = row.value
      return acc
    }, {})

    const account = db
      .prepare(
        `SELECT provider, account_email, expires_at, status
         FROM connected_accounts
         WHERE provider = 'google'
         ORDER BY updated_at DESC
         LIMIT 1`
      )
      .get() as
      | {
          provider: string
          account_email: string | null
          expires_at: string | null
          status: string
        }
      | undefined

    return {
      settings,
      google: {
        connected: account?.status === 'connected',
        accountEmail: account?.account_email ?? null,
        expiresAt: account?.expires_at ?? null
      }
    }
  })

  ipcMain.handle(channel.settingsSet, (_, payload: unknown) => {
    const input = settingsSchema.parse(payload)
    secureStore.set(input.key, input.value)
    return { ok: true }
  })

  ipcMain.handle(channel.googleConnect, async () => {
    const status = await googleOAuthService.connect()
    const db = getDatabase()

    db.prepare(
      `INSERT INTO connected_accounts(provider, account_email, status, expires_at, updated_at)
       VALUES ('google', ?, ?, ?, CURRENT_TIMESTAMP)`
    ).run(status.accountEmail, status.connected ? 'connected' : 'disconnected', status.expiresAt)

    return status
  })

  ipcMain.handle(channel.googleDisconnect, async () => {
    await googleOAuthService.disconnect()
    const db = getDatabase()

    db.prepare(
      `UPDATE connected_accounts
       SET status = 'disconnected', access_token = NULL, refresh_token = NULL, expires_at = NULL, updated_at = CURRENT_TIMESTAMP
       WHERE provider = 'google'`
    ).run()

    return { ok: true }
  })

  ipcMain.handle(channel.googleSync, async () => {
    return googleCalendarService.syncNow()
  })

  ipcMain.handle(channel.dashboardSummary, () => {
    const db = getDatabase()

    const now = dayjs()
    const today = now.format('YYYY-MM-DD')
    const monthKey = now.format('YYYY-MM')

    const upcomingEvents = db
      .prepare(
        `SELECT id, title, start_at, end_at, sync_status
         FROM calendar_events
         WHERE start_at >= ?
         ORDER BY start_at ASC
         LIMIT 5`
      )
      .all(now.toISOString())

    const budgetSnapshot = db
      .prepare(
        `SELECT
          COALESCE(SUM(CASE WHEN kind = 'expense' THEN amount_cents END), 0) AS spent,
          COALESCE(SUM(CASE WHEN kind = 'income' THEN amount_cents END), 0) AS income
         FROM budget_transactions
         WHERE substr(occurred_at, 1, 7) = ?`
      )
      .get(monthKey)

    const calorieSnapshot = db
      .prepare('SELECT COALESCE(SUM(calories), 0) AS calories FROM calorie_entries WHERE substr(consumed_at, 1, 10) = ?')
      .get(today)

    const calorieGoal = db
      .prepare('SELECT calorie_target FROM calorie_goals WHERE day_key = ?')
      .get(today) as { calorie_target?: number } | undefined

    return {
      today,
      upcomingEvents,
      budget: {
        spent: Number((budgetSnapshot as { spent: number }).spent),
        income: Number((budgetSnapshot as { income: number }).income)
      },
      calories: {
        consumed: Number((calorieSnapshot as { calories: number }).calories),
        goal: calorieGoal?.calorie_target ?? 2000
      }
    }
  })
}
