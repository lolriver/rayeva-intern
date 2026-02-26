import { createClient, Client } from '@libsql/client';
import path from 'path';
import fs from 'fs';

const dbPath = process.env.DATABASE_PATH || './data/rayeva.db';
const dbDir = path.dirname(dbPath);

// Ensure the data directory exists
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// @libsql/client uses a file: URL — no native compilation needed
export const db: Client = createClient({
  url: `file:${dbPath}`,
});

/**
 * Initialize all database tables required by the application.
 * Uses @libsql/client (pure TypeScript, no node-gyp needed).
 */
export async function initializeDatabase(): Promise<void> {
  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS products (
      id                    INTEGER PRIMARY KEY AUTOINCREMENT,
      name                  TEXT NOT NULL,
      description           TEXT NOT NULL,
      materials             TEXT,
      category              TEXT NOT NULL,
      sub_category          TEXT NOT NULL,
      seo_tags              TEXT NOT NULL,
      sustainability_filters TEXT NOT NULL,
      created_at            TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS proposals (
      id                   INTEGER PRIMARY KEY AUTOINCREMENT,
      client_name          TEXT NOT NULL,
      budget_limit         REAL NOT NULL,
      requirements         TEXT NOT NULL,
      product_mix          TEXT NOT NULL,
      budget_allocation    TEXT NOT NULL,
      cost_breakdown       TEXT NOT NULL,
      impact_summary       TEXT NOT NULL,
      total_estimated_cost REAL NOT NULL,
      created_at           TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ai_logs (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      module        TEXT NOT NULL,
      prompt        TEXT NOT NULL,
      raw_response  TEXT NOT NULL,
      tokens_used   INTEGER,
      latency_ms    INTEGER,
      status        TEXT NOT NULL DEFAULT 'success',
      error_message TEXT,
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  console.log('✅ Database initialized successfully at:', dbPath);
}

export default db;
