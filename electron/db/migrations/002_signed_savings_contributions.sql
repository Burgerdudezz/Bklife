ALTER TABLE savings_contributions RENAME TO savings_contributions_old;

CREATE TABLE savings_contributions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  goal_id INTEGER NOT NULL,
  amount_vnd INTEGER NOT NULL CHECK(amount_vnd != 0),
  occurred_at TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(goal_id) REFERENCES savings_goals(id) ON DELETE CASCADE
);

INSERT INTO savings_contributions(id, goal_id, amount_vnd, occurred_at, note, created_at)
SELECT id, goal_id, amount_vnd, occurred_at, note, created_at
FROM savings_contributions_old;

DROP TABLE savings_contributions_old;

CREATE INDEX idx_savings_contributions_goal_id ON savings_contributions(goal_id);
