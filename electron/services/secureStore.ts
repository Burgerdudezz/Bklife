import { getDatabase } from '../db/client'

export const secureStore = {
  set(key: string, value: string) {
    const db = getDatabase()

    db.prepare(
      `INSERT INTO app_settings(key, value, updated_at)
       VALUES (?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP`
    ).run(key, value)
  },
  get(key: string) {
    const db = getDatabase()
    const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key) as
      | { value: string }
      | undefined

    return row?.value ?? null
  },
  delete(key: string) {
    const db = getDatabase()
    db.prepare('DELETE FROM app_settings WHERE key = ?').run(key)
  }
}
