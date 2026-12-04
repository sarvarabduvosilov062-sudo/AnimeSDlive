import { createClient } from '@libsql/client';

let client = null;
let initPromise = null;

export function getDb() {
  if (!client) {
    const url = process.env.TURSO_DATABASE_URL;
    const authToken = process.env.TURSO_AUTH_TOKEN;
    if (!url) {
      throw new Error('TURSO_DATABASE_URL sozlanmagan (.env faylni tekshiring)');
    }
    client = createClient({ url, authToken });
  }
  return client;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    telegram_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS animes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    poster_url TEXT NOT NULL,
    genre TEXT NOT NULL DEFAULT 'Action',
    release_year INTEGER DEFAULT 2026,
    rating REAL NOT NULL DEFAULT 8.5,
    views INTEGER NOT NULL DEFAULT 0,
    description TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS episodes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    anime_id INTEGER NOT NULL,
    episode_number INTEGER NOT NULL,
    title TEXT NOT NULL,
    embed_url TEXT NOT NULL,
    views INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (anime_id) REFERENCES animes(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    anime_id INTEGER NOT NULL,
    user_id INTEGER,
    username TEXT NOT NULL,
    rating REAL DEFAULT 9.0,
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (anime_id) REFERENCES animes(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS favorites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    anime_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, anime_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (anime_id) REFERENCES animes(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS anime_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    requester TEXT NOT NULL,
    anime_name TEXT NOT NULL,
    note TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  'CREATE INDEX IF NOT EXISTS idx_episodes_anime ON episodes(anime_id, episode_number)',
  'CREATE INDEX IF NOT EXISTS idx_comments_anime ON comments(anime_id, id)',
];

// Schema is created once per server instance instead of on every request.
export function initDb() {
  if (!initPromise) {
    const db = getDb();
    initPromise = db.batch(SCHEMA, 'write').catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

// Deleting an anime must also remove its episodes and comments because SQLite
// only enforces ON DELETE CASCADE when foreign_keys pragma is enabled.
export async function deleteAnimeCascade(id) {
  const db = getDb();
  await db.batch(
    [
      { sql: 'DELETE FROM episodes WHERE anime_id = ?', args: [id] },
      { sql: 'DELETE FROM comments WHERE anime_id = ?', args: [id] },
      { sql: 'DELETE FROM favorites WHERE anime_id = ?', args: [id] },
      { sql: 'DELETE FROM animes WHERE id = ?', args: [id] },
    ],
    'write'
  );
}

export function normalizeArchiveEmbedUrl(rawUrl = '') {
  const trimmed = String(rawUrl).trim();
  if (!trimmed) return '';

  const iframeMatch = trimmed.match(/src=["']([^"']+)["']/i);
  const candidate = iframeMatch ? iframeMatch[1].trim() : trimmed;

  const detailsMatch = candidate.match(/archive\.org\/details\/([^?#]+)/i);
  if (detailsMatch) {
    return `https://archive.org/embed/${detailsMatch[1].replace(/\/$/, '')}`;
  }

  try {
    const url = new URL(candidate);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    return url.toString();
  } catch {
    return '';
  }
}

export function isHttpUrl(value) {
  try {
    const url = new URL(String(value));
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}
