CREATE TABLE todos (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 200 AND title = trim(title)),
  status TEXT NOT NULL CHECK (status IN ('Open', 'Done')),
  created_at INTEGER NOT NULL
);

CREATE TRIGGER todos_open_limit_on_insert BEFORE INSERT ON todos
WHEN new.status = 'Open' AND (SELECT count(*) FROM todos WHERE status = 'Open') >= 100
BEGIN
  SELECT RAISE(ABORT, 'todos_open_limit');
END;

CREATE TRIGGER todos_open_limit_on_update BEFORE UPDATE OF status ON todos
WHEN new.status = 'Open' AND old.status <> 'Open'
  AND (SELECT count(*) FROM todos WHERE status = 'Open') >= 100
BEGIN
  SELECT RAISE(ABORT, 'todos_open_limit');
END;

CREATE INDEX todos_created_at ON todos (created_at DESC);
