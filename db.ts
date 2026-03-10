import { Database } from "bun:sqlite";

const db = new Database("urls.db", { create: true });

db.run("PRAGMA journal_mode = WAL");
db.run("PRAGMA foreign_keys = ON");

db.run(`
  CREATE TABLE IF NOT EXISTS urls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    short_code TEXT UNIQUE NOT NULL,
    original_url TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    expires_at DATETIME,
    is_active BOOLEAN DEFAULT 1,
    clicks INTEGER DEFAULT 0
  )
`);

export interface UrlRecord {
  id: number;
  short_code: string;
  original_url: string;
  created_at: string;
  expires_at: string | null;
  is_active: number;
  clicks: number;
}

export default db;
