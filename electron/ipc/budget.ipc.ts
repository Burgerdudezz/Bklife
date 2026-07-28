import dayjs from 'dayjs'
import { ipcMain } from 'electron'
import { getDatabase } from '../db/client'
import {
  budgetGoalSchema,
  budgetTransactionSchema,
  channel,
  idSchema,
  savingContributionSchema,
  savingGoalSchema,
  savingGoalUpdateID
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

  ipcMain.handle(channel.budgetCreateSavingGoal, (_, payload: unknown) => {
    const input = savingGoalSchema.parse(payload)
    const db = getDatabase()

    const result= db
      .prepare(
        `INSERT INTO savings_goals(
          name, target_vnd, target_date, priority
        ) VALUES (?, ?, ?, ?)`
      )
      .run(
        input.name,
        input.targetVnd,
        input.targetDate ?? null,
        input.priority
      )

    return { id: Number(result.lastInsertRowid) }
  })
  
  ipcMain.handle(channel.budgetUpdateSavingGoal, (_, payload: unknown) => {
    const input = savingGoalUpdateID.parse(payload)
    const db = getDatabase()
    db.prepare(
      `UPDATE savings_goals
       SET name = ?, target_vnd = ?, target_date = ?, priority = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).run(
      input.name,
      input.targetVnd,
      input.targetDate ?? null,
      input.priority,
      input.id
    )

    return { id: input.id }
  })

  ipcMain.handle(channel.budgetDeleteSavingGoal, (_, payload: unknown) => {
    const { id } = idSchema.parse(payload)
    const db = getDatabase()
    db.prepare('DELETE FROM savings_goals WHERE id = ?').run(id)
    return { ok: true }
  })

  ipcMain.handle(channel.budgetCreateTransaction, (_, payload: unknown) => {
    const input = budgetTransactionSchema.parse(payload)
    const db = getDatabase()

    const result = db
      .prepare(
        `INSERT INTO budget_transactions(
          category_id, kind, amount_vnd, occurred_at, note, payment_method, account_name, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
      )
      .run(
        input.categoryId ?? null,
        input.kind,
        input.amountVnd,
        input.occurredAt,
        input.note ?? null,
        input.paymentMethod ?? null,
        input.accountName ?? null
      )

    return { id: Number(result.lastInsertRowid) }
  })
ipcMain.handle(channel.budgetListSavingGoals, () => {
  const db = getDatabase()

  return db.prepare(
    `SELECT
      sg.id,
      sg.name,
      sg.target_vnd AS targetVnd,
      sg.target_date AS targetDate,
      sg.priority,
      sg.status,
      sg.created_at AS createdAt,
      sg.updated_at AS updatedAt,
      COALESCE(SUM(sc.amount_vnd), 0) AS currentVnd
     FROM savings_goals sg
     LEFT JOIN savings_contributions sc
       ON sc.goal_id = sg.id
     GROUP BY
       sg.id,
       sg.name,
       sg.target_vnd,
       sg.target_date,
       sg.priority,
       sg.status,
       sg.created_at,
       sg.updated_at
     ORDER BY sg.priority DESC, sg.created_at ASC`
  ).all()
})

  ipcMain.handle(channel.budgetCreateSavingContribution, (_, payload: unknown) => {
    const input = savingContributionSchema.parse(payload)
    const db = getDatabase()

    const goal = db
      .prepare(
        `SELECT
           sg.id,
           COALESCE(SUM(sc.amount_vnd), 0) AS currentVnd
         FROM savings_goals sg
         LEFT JOIN savings_contributions sc ON sc.goal_id = sg.id
         WHERE sg.id = ?
         GROUP BY sg.id`
      )
      .get(input.goalId) as { id: number; currentVnd: number } | undefined

    if (!goal) {
      throw new Error('Savings goal not found')
    }

    if (input.action === 'withdraw' && input.amountVnd > goal.currentVnd) {
      throw new Error('Withdrawal cannot exceed the amount saved in this goal')
    }

    if (input.action === 'contribute') {
      const balance = db
        .prepare(
          `SELECT
             COALESCE(SUM(CASE WHEN kind = 'income' THEN amount_vnd ELSE -amount_vnd END), 0)
               AS netVnd
           FROM budget_transactions`
        )
        .get() as { netVnd: number }
      const allocated = db
        .prepare('SELECT COALESCE(SUM(amount_vnd), 0) AS allocatedVnd FROM savings_contributions')
        .get() as { allocatedVnd: number }

      if (input.amountVnd > balance.netVnd - allocated.allocatedVnd) {
        throw new Error('Contribution cannot exceed the available balance')
      }
    }

    const signedAmount = input.action === 'withdraw' ? -input.amountVnd : input.amountVnd
    const result = db
      .prepare(
        `INSERT INTO savings_contributions(goal_id, amount_vnd, occurred_at, note)
         VALUES (?, ?, ?, ?)`
      )
      .run(input.goalId, signedAmount, input.occurredAt, input.note ?? null)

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
      `INSERT INTO budget_goals(category_id, goal_name, month_key, target_vnd, updated_at)
       VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(category_id, month_key)
       DO UPDATE SET target_vnd = excluded.target_vnd, 
       goal_name = excluded.goal_name,
       updated_at = CURRENT_TIMESTAMP`
    ).run(input.categoryId, input.goalName, input.monthKey, input.targetVnd)

    return { ok: true }
  })

  ipcMain.handle(channel.budgetSummary, () => {
    const db = getDatabase()
    const monthKey = dayjs().format('YYYY-MM')
    const monthStart = `${monthKey}-01`

    const totals = db
      .prepare(
        `SELECT
          COALESCE(SUM(CASE WHEN kind = 'income' THEN amount_vnd END), 0) AS income,
          COALESCE(SUM(CASE WHEN kind = 'expense' THEN amount_vnd END), 0) AS expenses
         FROM budget_transactions
         WHERE occurred_at >= ?`
      )
      .get(monthStart) as { income: number; expenses: number }

    const goals = db
      .prepare(
        `SELECT bg.category_id, bg.target_vnd, COALESCE(SUM(bt.amount_vnd), 0) AS spent_vnd
         FROM budget_goals bg
         LEFT JOIN budget_transactions bt
           ON bt.category_id = bg.category_id
          AND bt.kind = 'expense'
          AND substr(bt.occurred_at, 1, 7) = bg.month_key
         WHERE bg.month_key = ?
         GROUP BY bg.category_id, bg.target_vnd`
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
