import dayjs from 'dayjs'
import { ipcMain } from 'electron'
import { getDatabase } from '../db/client'
import { calorieEntrySchema, calorieGoalSchema, channel, idSchema } from './contracts'

export const registerCaloriesIpc = () => {
  ipcMain.handle(channel.caloriesListEntries, () => {
    const db = getDatabase()
    return db
      .prepare('SELECT * FROM calorie_entries ORDER BY consumed_at DESC, id DESC')
      .all()
  })

  ipcMain.handle(channel.caloriesCreateEntry, (_, payload: unknown) => {
    const input = calorieEntrySchema.parse(payload)
    const db = getDatabase()

    const result = db
      .prepare(
        `INSERT INTO calorie_entries(
          food_name, consumed_at, calories, protein, carbs, fat, serving_size, meal_type, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
      )
      .run(
        input.foodName,
        input.consumedAt,
        input.calories,
        input.protein ?? null,
        input.carbs ?? null,
        input.fat ?? null,
        input.servingSize ?? null,
        input.mealType ?? null
      )

    return { id: Number(result.lastInsertRowid) }
  })

  ipcMain.handle(channel.caloriesDeleteEntry, (_, payload: unknown) => {
    const { id } = idSchema.parse(payload)
    const db = getDatabase()
    db.prepare('DELETE FROM calorie_entries WHERE id = ?').run(id)
    return { ok: true }
  })

  ipcMain.handle(channel.caloriesSetGoal, (_, payload: unknown) => {
    const input = calorieGoalSchema.parse(payload)
    const db = getDatabase()

    db.prepare(
      `INSERT INTO calorie_goals(day_key, calorie_target, updated_at)
       VALUES (?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(day_key)
       DO UPDATE SET calorie_target = excluded.calorie_target, updated_at = CURRENT_TIMESTAMP`
    ).run(input.dayKey, input.calorieTarget)

    return { ok: true }
  })

  ipcMain.handle(channel.caloriesSummary, () => {
    const db = getDatabase()
    const today = dayjs().format('YYYY-MM-DD')
    const weekStart = dayjs().subtract(6, 'day').format('YYYY-MM-DD')

    const todaySummary = db
      .prepare(
        `SELECT
          COALESCE(SUM(calories), 0) AS calories,
          COALESCE(SUM(protein), 0) AS protein,
          COALESCE(SUM(carbs), 0) AS carbs,
          COALESCE(SUM(fat), 0) AS fat
         FROM calorie_entries
         WHERE substr(consumed_at, 1, 10) = ?`
      )
      .get(today)

    const goal = db
      .prepare('SELECT calorie_target FROM calorie_goals WHERE day_key = ?')
      .get(today) as { calorie_target?: number } | undefined

    const weekly = db
      .prepare(
        `SELECT substr(consumed_at, 1, 10) AS day_key, COALESCE(SUM(calories), 0) AS calories
         FROM calorie_entries
         WHERE substr(consumed_at, 1, 10) >= ?
         GROUP BY substr(consumed_at, 1, 10)
         ORDER BY day_key ASC`
      )
      .all(weekStart)

    return {
      today,
      dailyGoal: goal?.calorie_target ?? 2000,
      todaySummary,
      weekly
    }
  })
}
