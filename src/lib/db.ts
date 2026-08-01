import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import path from "node:path";
import fs from "node:fs";

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_PATH = path.join(DATA_DIR, "relayo.db");
export const RESUME_DIR = path.join(DATA_DIR, "resumes");

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(RESUME_DIR)) fs.mkdirSync(RESUME_DIR, { recursive: true });

/* Lazy DB initialization: Next.js build workers import API route modules
   in parallel, and opening a single SQLite file at the top level causes
   "database is locked" errors. We open the DB only when a route is actually
   called at runtime. */
let db: DatabaseSync | null = null;

function getDb(): DatabaseSync {
  if (db) return db;
  db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA busy_timeout = 5000;");
  try {
    db.exec("ALTER TABLE users ADD COLUMN name TEXT;");
  } catch {
    // Column already exists in databases created before this migration.
  }
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT,
      email TEXT,
      github TEXT,
      portfolio TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS missions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      run_id TEXT,
      mode TEXT NOT NULL,
      status TEXT,
      steps INTEGER,
      summary TEXT,
      timeline TEXT,
      created_at INTEGER NOT NULL,
      completed_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS discoveries (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      url TEXT,
      prize TEXT,
      deadline TEXT,
      status TEXT,
      reason TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS resumes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      filename TEXT NOT NULL,
      path TEXT NOT NULL,
      size INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );
  `);
  return db;
}

export interface UserProfile {
  id: string;
  name?: string;
  email?: string;
  github?: string;
  portfolio?: string;
  createdAt: number;
  updatedAt: number;
}

export interface MissionRow {
  id: string;
  userId: string;
  runId?: string;
  mode: "discover" | "apply";
  status?: string;
  steps?: number;
  summary?: string;
  timeline?: string;
  createdAt: number;
  completedAt?: number;
}

export interface DiscoveryRow {
  id: string;
  userId: string;
  name: string;
  url?: string;
  prize?: string;
  deadline?: string;
  status?: string;
  reason?: string;
  createdAt: number;
}

export interface ResumeRow {
  id: string;
  userId: string;
  filename: string;
  path: string;
  size: number;
  createdAt: number;
}

export function getOrCreateUser(userId: string): UserProfile {
  const d = getDb();
  const existing = d.prepare("SELECT * FROM users WHERE id = ?").get(userId) as UserProfile | undefined;
  if (existing) return existing;
  const now = Date.now();
  d.prepare("INSERT INTO users (id, name, email, github, portfolio, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(userId, null, null, null, null, now, now);
  return { id: userId, createdAt: now, updatedAt: now };
}

export function updateUser(userId: string, patch: Partial<Pick<UserProfile, "name" | "email" | "github" | "portfolio">>) {
  const d = getDb();
  getOrCreateUser(userId);
  const now = Date.now();
  d.prepare(
    "UPDATE users SET name = COALESCE(?, name), email = COALESCE(?, email), github = COALESCE(?, github), portfolio = COALESCE(?, portfolio), updated_at = ? WHERE id = ?"
  ).run(patch.name ?? null, patch.email ?? null, patch.github ?? null, patch.portfolio ?? null, now, userId);
}

export function saveMission(userId: string, mission: Omit<MissionRow, "id" | "userId" | "createdAt">) {
  const d = getDb();
  const id = randomUUID();
  const now = Date.now();
  d.prepare(
    "INSERT INTO missions (id, user_id, run_id, mode, status, steps, summary, timeline, created_at, completed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(
    id,
    userId,
    mission.runId ?? null,
    mission.mode,
    mission.status ?? null,
    mission.steps ?? null,
    mission.summary ?? null,
    mission.timeline ?? null,
    now,
    mission.completedAt ?? null
  );
  return id;
}

export function listMissions(userId: string): MissionRow[] {
  return getDb().prepare("SELECT * FROM missions WHERE user_id = ? ORDER BY created_at DESC").all(userId) as MissionRow[];
}

export function saveDiscoveries(userId: string, discoveries: Omit<DiscoveryRow, "id" | "userId" | "createdAt">[]) {
  const d = getDb();
  const insert = d.prepare(
    "INSERT INTO discoveries (id, user_id, name, url, prize, deadline, status, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
  );
  const now = Date.now();
  for (const discovery of discoveries) {
    insert.run(randomUUID(), userId, discovery.name, discovery.url ?? null, discovery.prize ?? null, discovery.deadline ?? null, discovery.status ?? null, discovery.reason ?? null, now);
  }
}

export function listDiscoveries(userId: string): DiscoveryRow[] {
  return getDb().prepare("SELECT * FROM discoveries WHERE user_id = ? ORDER BY created_at DESC").all(userId) as DiscoveryRow[];
}

export function clearDiscoveries(userId: string) {
  getDb().prepare("DELETE FROM discoveries WHERE user_id = ?").run(userId);
}

export function saveResume(userId: string, filename: string, buffer: Buffer): ResumeRow {
  const d = getDb();
  const id = randomUUID();
  const safeName = `${Date.now()}_${filename.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const filePath = path.join(RESUME_DIR, safeName);
  fs.writeFileSync(filePath, buffer);
  const now = Date.now();
  d.prepare("INSERT INTO resumes (id, user_id, filename, path, size, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(
    id,
    userId,
    filename,
    filePath,
    buffer.length,
    now
  );
  return { id, userId, filename, path: filePath, size: buffer.length, createdAt: now };
}

export function getResume(id: string, userId: string): ResumeRow | undefined {
  return getDb().prepare("SELECT * FROM resumes WHERE id = ? AND user_id = ?").get(id, userId) as ResumeRow | undefined;
}

export function getResumeById(id: string): ResumeRow | undefined {
  return getDb().prepare("SELECT * FROM resumes WHERE id = ?").get(id) as ResumeRow | undefined;
}

export function listResumes(userId: string): ResumeRow[] {
  return getDb().prepare("SELECT * FROM resumes WHERE user_id = ? ORDER BY created_at DESC").all(userId) as ResumeRow[];
}

export function getResumeBuffer(row: ResumeRow): Buffer {
  return fs.readFileSync(row.path);
}
