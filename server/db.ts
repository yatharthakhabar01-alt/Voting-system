/**
 * Database Layer using sql.js (SQLite WebAssembly) with disk persistence & Mutex Locking
 */

import initSqlJs, { Database } from 'sql.js';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

const DB_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DB_DIR, 'voting.sqlite');

let db: Database;

// Simple Mutex lock to serialize critical database write transactions
class Mutex {
  private queue: Array<() => void> = [];
  private locked = false;

  async lock(): Promise<void> {
    if (!this.locked) {
      this.locked = true;
      return;
    }
    return new Promise((resolve) => {
      this.queue.push(resolve);
    });
  }

  unlock(): void {
    if (this.queue.length > 0) {
      const next = this.queue.shift();
      if (next) next();
    } else {
      this.locked = false;
    }
  }
}

export const dbMutex = new Mutex();

/**
 * Execute a database operation inside the Mutex lock for atomic race-condition safety
 */
export async function runInLock<T>(fn: () => T): Promise<T> {
  await dbMutex.lock();
  try {
    const result = fn();
    saveDatabaseToDisk();
    return result;
  } finally {
    dbMutex.unlock();
  }
}

export function saveDatabaseToDisk() {
  if (!db) return;
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_FILE, buffer);
  } catch (err) {
    console.error('Failed to save SQLite database to disk:', err);
  }
}

export async function initDatabase(): Promise<Database> {
  if (db) return db;

  const SQL = await initSqlJs();

  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  if (fs.existsSync(DB_FILE)) {
    const fileBuffer = fs.readFileSync(DB_FILE);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  // Enable foreign keys
  db.run('PRAGMA foreign_keys = ON;');

  // Create Schemas
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      meta_facebook_id TEXT UNIQUE NOT NULL,
      facebook_name TEXT NOT NULL,
      email TEXT,
      eligibility_status TEXT NOT NULL DEFAULT 'VERIFIED',
      has_voted INTEGER NOT NULL DEFAULT 0,
      blocked_status INTEGER NOT NULL DEFAULT 0,
      verification_method TEXT DEFAULT 'META_OAUTH',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contestants (
      id TEXT PRIMARY KEY,
      contestant_number INTEGER UNIQUE NOT NULL,
      name TEXT NOT NULL,
      photo TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      display_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS votes (
      id TEXT PRIMARY KEY,
      voter_id TEXT NOT NULL UNIQUE,
      contestant_id TEXT NOT NULL,
      terms_version TEXT NOT NULL,
      terms_accepted_at TEXT NOT NULL,
      voted_at TEXT NOT NULL,
      reference_code TEXT UNIQUE NOT NULL,
      FOREIGN KEY (voter_id) REFERENCES users(id),
      FOREIGN KEY (contestant_id) REFERENCES contestants(id)
    );

    CREATE TABLE IF NOT EXISTS admins (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS terms (
      id TEXT PRIMARY KEY,
      content TEXT NOT NULL,
      version TEXT UNIQUE NOT NULL,
      active_status INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT NOT NULL,
      actor_type TEXT NOT NULL,
      actor_name TEXT,
      action TEXT NOT NULL,
      target TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      ip_address TEXT,
      user_agent TEXT,
      details TEXT
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      description TEXT,
      updated_at TEXT NOT NULL
    );
  `);

  // Seed default data if empty
  seedDatabaseDefaults();

  saveDatabaseToDisk();
  return db;
}

function seedDatabaseDefaults() {
  const now = new Date().toISOString();

  // 1. Seed Terms
  const termsCount = dbGet<{ count: number }>('SELECT COUNT(*) as count FROM terms');
  if (!termsCount || termsCount.count === 0) {
    const termsId = 'terms_v1_0';
    const termsContent = `OFFICIAL VOTING TERMS & CONDITIONS - PROGRAM & CONTEST 2026

1. ELIGIBILITY & ONE VOTE REQUIREMENT
1.1 Each natural person is limited to exactly ONE (1) vote during the official voting period.
1.2 You must authenticate using your verified Meta/Facebook account.
1.3 Fraudulent accounts, bots, automated scripts, multiple accounts per person, or voting manipulation attempts will result in immediate disqualification of all associated votes.

2. VOTING PROCESS & IMMUTABILITY
2.1 All votes are final upon submission. Once recorded, a vote CANNOT be changed, edited, transferred, or revoked.
2.2 The system enforces database-level unique constraints and atomic transaction locking to prevent duplicate votes.

3. PRIVACY & DATA SECURITY
3.1 Individual voting choices, voter identity, Facebook names, and Facebook IDs are kept strictly private.
3.2 Public displays will NEVER publish voter identities or individual vote logs.

4. ORGANIZER RIGHTS
4.1 The contest organizers reserve the right to audit votes, extend or close voting periods, and disqualify any contestant or voter attempting to bypass system integrity.`;

    db.run(
      `INSERT INTO terms (id, content, version, active_status, created_at) VALUES (?, ?, ?, ?, ?)`,
      [termsId, termsContent, 'v1.0', 1, now]
    );
  }

  // 2. Seed Super Admin
  const adminCount = dbGet<{ count: number }>('SELECT COUNT(*) as count FROM admins');
  if (!adminCount || adminCount.count === 0) {
    const adminEmail = process.env.INITIAL_ADMIN_EMAIL || 'admin@voting.local';
    const adminPassword = process.env.INITIAL_ADMIN_PASSWORD || 'AdminPass123!';
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(adminPassword, salt);

    db.run(
      `INSERT INTO admins (id, name, email, password_hash, role, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ['admin_super_1', 'System Administrator', adminEmail, hash, 'SUPER_ADMIN', 'ACTIVE', now]
    );
  }

  // 3. Seed Contestants
  const contestantCount = dbGet<{ count: number }>('SELECT COUNT(*) as count FROM contestants');
  if (!contestantCount || contestantCount.count === 0) {
    const defaultContestants = [
      {
        id: 'c_101',
        number: 101,
        name: 'Elena Rostova',
        photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80',
        description: 'Classical Violinist & Innovation Ambassador representing Youth Arts & Culture.',
        category: 'Performing Arts',
        order: 1,
      },
      {
        id: 'c_102',
        number: 102,
        name: 'Marcus Vance',
        photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&auto=format&fit=crop&q=80',
        description: 'Tech Entrepreneur & Community Leader pioneering urban sustainability initiatives.',
        category: 'Community Leadership',
        order: 2,
      },
      {
        id: 'c_103',
        number: 103,
        name: 'Aria Chen',
        photo: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=600&auto=format&fit=crop&q=80',
        description: 'Digital Illustrator & UX Designer championing creative accessibility for all.',
        category: 'Digital Design',
        order: 3,
      },
      {
        id: 'c_104',
        number: 104,
        name: 'David K. Osei',
        photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=600&auto=format&fit=crop&q=80',
        description: 'Environmental Scientist & Youth Mentor leading clean ocean energy projects.',
        category: 'Environmental Science',
        order: 4,
      },
      {
        id: 'c_105',
        number: 105,
        name: 'Sophia Sterling',
        photo: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=600&auto=format&fit=crop&q=80',
        description: 'Architect & Civic Advocate building sustainable community centers.',
        category: 'Civic Architecture',
        order: 5,
      },
    ];

    for (const c of defaultContestants) {
      db.run(
        `INSERT INTO contestants (id, contestant_number, name, photo, description, category, status, display_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [c.id, c.number, c.name, c.photo, c.description, c.category, 'ACTIVE', c.order, now, now]
      );
    }
  }

  // 4. Seed Settings
  const defaultSettings: [string, string, string][] = [
    ['programTitle', 'National Public Excellence Contest 2026', 'Name of the public contest'],
    ['programSubtitle', 'Honoring Outstanding Talent & Community Leadership', 'Subtitle displayed on public portal'],
    ['votingStatus', 'OPEN', 'Current voting period state: SCHEDULED, OPEN, PAUSED, CLOSED'],
    ['startDate', new Date().toISOString().split('T')[0] + 'T00:00:00.000Z', 'Start timestamp for voting'],
    ['endDate', new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0] + 'T23:59:59.000Z', 'End timestamp for voting'],
    ['timezone', 'UTC', 'Display timezone'],
    ['metaAppId', process.env.META_APP_ID || '123456789012345', 'Meta/Facebook Application ID'],
    ['requireFollowerVerification', 'true', 'Require voters to follow the official Meta/Facebook Page'],
    ['verificationWorkflow', 'META_API_WITH_FALLBACK', 'Workflow: META_OAUTH_DIRECT, META_API_WITH_FALLBACK, ALTERNATIVE_VERIFICATION'],
    ['allowSelfVerification', 'true', 'Allow users to complete alternative page-follow confirmation if Meta API returns sandbox restriction'],
    ['maxVotesTotal', '100000', 'Maximum capacity limit'],
  ];

  for (const [key, val, desc] of defaultSettings) {
    const existing = dbGet<{ key: string }>('SELECT key FROM settings WHERE key = ?', [key]);
    if (!existing) {
      db.run('INSERT INTO settings (key, value, description, updated_at) VALUES (?, ?, ?, ?)', [key, val, desc, now]);
    }
  }
}

// Database helper functions
export function dbGet<T>(sql: string, params: any[] = []): T | undefined {
  if (!db) throw new Error('Database not initialized');
  const stmt = db.prepare(sql);
  stmt.bind(params);
  if (stmt.step()) {
    const row = stmt.getAsObject() as unknown as T;
    stmt.free();
    return row;
  }
  stmt.free();
  return undefined;
}

export function dbAll<T>(sql: string, params: any[] = []): T[] {
  if (!db) throw new Error('Database not initialized');
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const results: T[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject() as unknown as T);
  }
  stmt.free();
  return results;
}

export function dbRun(sql: string, params: any[] = []): void {
  if (!db) throw new Error('Database not initialized');
  db.run(sql, params);
}
