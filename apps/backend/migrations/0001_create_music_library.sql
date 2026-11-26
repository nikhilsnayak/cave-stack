CREATE TABLE tracks (id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL, artist TEXT NOT NULL);
CREATE TABLE playlists (id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL);
CREATE TABLE playlist_tracks (
  position INTEGER PRIMARY KEY,
  playlist_id TEXT NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,
  track_id TEXT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
  UNIQUE (playlist_id, track_id)
);
INSERT INTO tracks VALUES
  ('after-hours', 'After Hours', 'Low Orbit'),
  ('coast-road', 'Coast Road', 'June Signal'),
  ('soft-focus', 'Soft Focus', 'Room Tone');
INSERT INTO playlists VALUES ('road-trip', 'Road Trip'), ('late-night', 'Late Night');
INSERT INTO playlist_tracks (playlist_id, track_id) VALUES ('road-trip', 'coast-road'), ('late-night', 'soft-focus');
