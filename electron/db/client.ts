import fs from 'node:fs'
import path from 'node:path'
import Database from 'better-sqlite3'

let db: Database.Database | null = null

const migrationsDir = path.resolve(process.cwd(), 'electron/db/migrations')

const ensureDatabase = () => {
  if (!db) {
    throw new Error('Database is not initialized')
  }

  return db
}

const runMigrations = (database: Database.Database) => {
  database.exec('CREATE TABLE IF NOT EXISTS migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)')

  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b))

  const hasMigration = database.prepare('SELECT 1 FROM migrations WHERE name = ?').pluck()
  const insertMigration = database.prepare('INSERT INTO migrations(name) VALUES (?)')

  for (const file of files) {
    if (hasMigration.get(file)) {
      continue
    }

    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8')

    database.exec('BEGIN')
    try {
      database.exec(sql)
      insertMigration.run(file)
      database.exec('COMMIT')
    } catch (error) {
      database.exec('ROLLBACK')
      throw error
    }
  }
}

export const initializeDatabase = (dbFilePath: string) => {
  db = new Database(dbFilePath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  runMigrations(db)

  const defaultCategories = [
    ['Food', 'expense', '#f97316'],
    ['Rent', 'expense', '#7c3aed'],
    ['Transport', 'expense', '#0ea5e9'],
    ['Salary', 'income', '#22c55e'],
    ['Other', 'expense', '#64748b']
  ] as const

  const statement = db.prepare(
    'INSERT OR IGNORE INTO budget_categories(name, kind, color) VALUES (?, ?, ?)'
  )

  for (const category of defaultCategories) {
    statement.run(...category)
  }
}

export const getDatabase = () => ensureDatabase()
