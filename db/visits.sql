CREATE TABLE IF NOT EXISTS visit_totals (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  visits INTEGER NOT NULL DEFAULT 0
);

INSERT OR IGNORE INTO visit_totals (id) VALUES (1);

CREATE TABLE IF NOT EXISTS visit_sessions (
  session_id TEXT PRIMARY KEY
) WITHOUT ROWID;

CREATE TRIGGER IF NOT EXISTS count_new_session
AFTER INSERT ON visit_sessions
BEGIN
  UPDATE visit_totals SET visits = visits + 1 WHERE id = 1;
END;