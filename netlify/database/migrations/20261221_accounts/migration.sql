CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  name_key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'player' CHECK (role IN ('player', 'admin')),
  recovery_hash TEXT NOT NULL,
  profile JSONB NOT NULL,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  CHECK ((role = 'admin' AND name_key = 'dark silver') OR (role = 'player' AND name_key <> 'dark silver'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  expires_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_player ON sessions(player_id);
CREATE TABLE IF NOT EXISTS operations (
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  operation_id TEXT NOT NULL,
  action TEXT NOT NULL,
  result JSONB NOT NULL,
  created_at BIGINT NOT NULL,
  PRIMARY KEY (player_id, operation_id)
);
CREATE TABLE IF NOT EXISTS rate_limits (
  bucket TEXT PRIMARY KEY,
  hits INTEGER NOT NULL,
  expires_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS rates_expiry ON rate_limits(expires_at);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
