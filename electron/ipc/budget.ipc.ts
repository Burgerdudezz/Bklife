import dayjs from 'dayjs'
import { ipcMain } from 'electron'
import { getDatabase } from '../db/client'
import {
  budgetGoalSchema,
  budgetTransactionSchema,
  channel,
  idSchema
} from './contracts'

export const registerBudgetIpc = () => {
  ipcMain.handle(channel.budgetListCategories, () => {
    const db = getDatabase()
    return db.prepare('SELECT * FROM budget_categories ORDER BY name ASC').all()
  })

  ipcMain.handle(channel.budgetListTransactions, () => {
    const db = getDatabase()
    return db
      .prepare(
        `SELECT bt.*, bc.name as category_name
         FROM budget_transactions bt
         LEFT JOIN budget_categories bc ON bc.id = bt.category_id
         ORDER BY bt.occurred_at DESC, bt.id DESC`
      )
      .all()
  })

  ipcMain.handle(channel.budgetCreateTransaction, (_, payload: unknown) => {
    const input = budgetTransactionSchema.parse(payload)
    const db = getDatabase()

    const result = db
      .prepare(
        `INSERT INTO budget_transactions(
          category_id, kind, amount_cents, occurred_at, note, payment_method, account_name, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
      )
      .run(
        input.categoryId ?? null,
        input.kind,
        input.amountCents,
        input.occurredAt,
        input.note ?? null,
        input.paymentMethod ?? null,
        input.accountName ?? null
      )

    return { id: Number(result.lastInsertRowid) }
  })

  ipcMain.handle(channel.budgetDeleteTransaction, (_, payload: unknown) => {
    const { id } = idSchema.parse(payload)
    const db = getDatabase()
    db.prepare('DELETE FROM budget_transactions WHERE id = ?').run(id)
    return { ok: true }
  })

  ipcMain.handle(channel.budgetSetGoal, (_, payload: unknown) => {
    const input = budgetGoalSchema.parse(payload)
    const db = getDatabase()

    db.prepare(
      `INSERT INTO budget_goals(category_id, goal_name, month_key, target_cents, updated_at)
       VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(category_id, month_key)
       DO UPDATE SET target_cents = excluded.target_cents, 
       goal_name = excluded.goal_name,
       updated_at = CURRENT_TIMESTAMP`
    ).run(input.categoryId, input.goalName, input.monthKey, input.targetCents)

    return { ok: true }
  })

  ipcMain.handle(channel.budgetSummary, () => {
    const db = getDatabase()
    const monthKey = dayjs().format('YYYY-MM')
    const monthStart = `${monthKey}-01`

    const totals = db
      .prepare(
        `SELECT
          COALESCE(SUM(CASE WHEN kind = 'income' THEN amount_cents END), 0) AS income,
          COALESCE(SUM(CASE WHEN kind = 'expense' THEN amount_cents END), 0) AS expenses
         FROM budget_transactions
         WHERE occurred_at >= ?`
      )
      .get(monthStart) as { income: number; expenses: number }

    const goals = db
      .prepare(
        `SELECT bg.category_id, bg.target_cents, COALESCE(SUM(bt.amount_cents), 0) AS spent_cents
         FROM budget_goals bg
         LEFT JOIN budget_transactions bt
           ON bt.category_id = bg.category_id
          AND bt.kind = 'expense'
          AND substr(bt.occurred_at, 1, 7) = bg.month_key
         WHERE bg.month_key = ?
         GROUP BY bg.category_id, bg.target_cents`
      )
      .all(monthKey)

    return {
      monthKey,
      income: totals.income,
      expenses: totals.expenses,
      net: totals.income - totals.expenses,
      goals
    }
  })
}
