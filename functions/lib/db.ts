export interface Env {
  DB: D1Database;
  RESUMES: R2Bucket;
}

export interface UserProfile {
  id: string;
  name?: string | null;
  email?: string | null;
  github?: string | null;
  portfolio?: string | null;
  created_at: number;
  updated_at: number;
}

export interface MissionRow {
  id: string;
  user_id: string;
  run_id?: string | null;
  mode: "discover" | "apply";
  status?: string | null;
  steps?: number | null;
  summary?: string | null;
  timeline?: string | null;
  created_at: number;
  completed_at?: number | null;
}

export interface DiscoveryRow {
  id: string;
  user_id: string;
  name: string;
  url?: string | null;
  prize?: string | null;
  deadline?: string | null;
  status?: string | null;
  reason?: string | null;
  created_at: number;
}

export interface ResumeRow {
  id: string;
  user_id: string;
  filename: string;
  path: string;
  size: number;
  created_at: number;
}

function now() {
  return Date.now();
}

export async function getOrCreateUser(db: D1Database, userId: string): Promise<UserProfile> {
  const existing = await db.prepare("SELECT * FROM users WHERE id = ?").bind(userId).first<UserProfile>();
  if (existing) return existing;
  const t = now();
  await db
    .prepare("INSERT INTO users (id, name, email, github, portfolio, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(userId, null, null, null, null, t, t)
    .run();
  return { id: userId, created_at: t, updated_at: t };
}

export async function updateUser(
  db: D1Database,
  userId: string,
  patch: Partial<Pick<UserProfile, "name" | "email" | "github" | "portfolio">>,
) {
  await getOrCreateUser(db, userId);
  const t = now();
  await db
    .prepare(
      "UPDATE users SET name = COALESCE(?, name), email = COALESCE(?, email), github = COALESCE(?, github), portfolio = COALESCE(?, portfolio), updated_at = ? WHERE id = ?",
    )
    .bind(patch.name ?? null, patch.email ?? null, patch.github ?? null, patch.portfolio ?? null, t, userId)
    .run();
}

export async function saveMission(
  db: D1Database,
  userId: string,
  mission: Omit<MissionRow, "id" | "user_id" | "created_at">,
): Promise<string> {
  const id = crypto.randomUUID();
  const t = now();
  await db
    .prepare(
      "INSERT INTO missions (id, user_id, run_id, mode, status, steps, summary, timeline, created_at, completed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(
      id,
      userId,
      mission.run_id ?? null,
      mission.mode,
      mission.status ?? null,
      mission.steps ?? null,
      mission.summary ?? null,
      mission.timeline ?? null,
      t,
      mission.completed_at ?? null,
    )
    .run();
  return id;
}

export async function listMissions(db: D1Database, userId: string): Promise<MissionRow[]> {
  const { results } = await db.prepare("SELECT * FROM missions WHERE user_id = ? ORDER BY created_at DESC").bind(userId).all<MissionRow>();
  return results ?? [];
}

export async function saveDiscoveries(
  db: D1Database,
  userId: string,
  discoveries: Omit<DiscoveryRow, "id" | "user_id" | "created_at">[],
) {
  const t = now();
  const stmt = db.prepare(
    "INSERT INTO discoveries (id, user_id, name, url, prize, deadline, status, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  for (const d of discoveries) {
    await stmt
      .bind(crypto.randomUUID(), userId, d.name, d.url ?? null, d.prize ?? null, d.deadline ?? null, d.status ?? null, d.reason ?? null, t)
      .run();
  }
}

export async function listDiscoveries(db: D1Database, userId: string): Promise<DiscoveryRow[]> {
  const { results } = await db
    .prepare("SELECT * FROM discoveries WHERE user_id = ? ORDER BY created_at DESC")
    .bind(userId)
    .all<DiscoveryRow>();
  return results ?? [];
}

export async function clearDiscoveries(db: D1Database, userId: string) {
  await db.prepare("DELETE FROM discoveries WHERE user_id = ?").bind(userId).run();
}

export async function saveResume(
  db: D1Database,
  env: Env,
  userId: string,
  filename: string,
  bytes: ArrayBuffer,
): Promise<ResumeRow> {
  const id = crypto.randomUUID();
  const safeName = `${now()}_${filename.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const key = `resumes/${safeName}`;
  await env.RESUMES.put(key, bytes, { httpMetadata: { contentType: "application/pdf" } });
  const t = now();
  await db
    .prepare("INSERT INTO resumes (id, user_id, filename, path, size, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(id, userId, filename, key, bytes.byteLength, t)
    .run();
  return { id, user_id: userId, filename, path: key, size: bytes.byteLength, created_at: t };
}

export async function getResume(db: D1Database, id: string, userId: string): Promise<ResumeRow | undefined> {
  return await db.prepare("SELECT * FROM resumes WHERE id = ? AND user_id = ?").bind(id, userId).first<ResumeRow>();
}

export async function getResumeById(db: D1Database, id: string): Promise<ResumeRow | undefined> {
  return await db.prepare("SELECT * FROM resumes WHERE id = ?").bind(id).first<ResumeRow>();
}

export async function listResumes(db: D1Database, userId: string): Promise<ResumeRow[]> {
  const { results } = await db.prepare("SELECT * FROM resumes WHERE user_id = ? ORDER BY created_at DESC").bind(userId).all<ResumeRow>();
  return results ?? [];
}

export async function getResumeBuffer(env: Env, row: ResumeRow): Promise<ArrayBuffer | null> {
  const object = await env.RESUMES.get(row.path);
  if (!object) return null;
  return await object.arrayBuffer();
}
