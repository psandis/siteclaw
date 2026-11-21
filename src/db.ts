import Database from "better-sqlite3";
import type { Device, Diagnostics, LighthouseResult, Run, SecurityFindings } from "./types.js";

// Rows written before the device column existed have device NULL; they were all mobile runs
// (Lighthouse's default at the time), so every device-aware query treats NULL as "mobile",
// matching rowToRun's fallback below.
const DEVICE_SQL = "COALESCE(device, 'mobile')";

const EMPTY_CORE_METRICS = { fcp: 0, lcp: 0, speedIndex: 0, tti: 0, tbt: 0, cls: 0 };
const EMPTY_DIAGNOSTICS: Diagnostics = {
  domElementCount: 0,
  totalRequests: 0,
  totalTransferBytes: 0,
  thirdParty: [],
  serverResponseTimeMs: null,
  legacyJavascriptWastedBytes: 0,
  duplicatedJavascriptWastedBytes: 0,
  legacyHttpRequestCount: 0,
};
const EMPTY_SECURITY: SecurityFindings = {
  onHttps: true,
  hasHsts: true,
  hasCspAgainstXss: true,
  deprecatedApiUsages: [],
};

// Adds a column to an existing table if it isn't already there, so older local databases pick
// up new fields in place instead of needing a manual migration step or losing history.
function ensureColumn(db: Database.Database, table: string, column: string, type: string): void {
  const exists = db.prepare(`SELECT 1 FROM pragma_table_info('${table}') WHERE name = ?`).get(column);
  if (!exists) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
  }
}

// Opens (and initializes, if needed) the SQLite history store.
// WAL mode is used so `check` (writer) and `list`/`history` (readers) don't lock each other out.
export function openDb(path = "siteclaw.db") {
  const db = new Database(path);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      site_name TEXT NOT NULL,
      url TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      performance_score REAL NOT NULL,
      device TEXT,
      core_metrics TEXT,
      render_blocking_resources TEXT NOT NULL,
      opportunities TEXT NOT NULL,
      diagnostics TEXT,
      security TEXT,
      note TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_runs_site_name ON runs (site_name);
  `);
  ensureColumn(db, "runs", "device", "TEXT");
  ensureColumn(db, "runs", "core_metrics", "TEXT");
  ensureColumn(db, "runs", "diagnostics", "TEXT");
  ensureColumn(db, "runs", "security", "TEXT");
  return db;
}

// Records one Lighthouse run. Runs are append-only: history is never overwritten or deleted here,
// so `siteclaw history` always reflects every check that was ever made, even after a site
// is later removed from sites.json (list/correlate filter it out separately, the row stays).
export function insertRun(
  db: ReturnType<typeof openDb>,
  siteName: string,
  url: string,
  result: LighthouseResult,
  note: string | null,
): void {
  db.prepare(
    `INSERT INTO runs (site_name, url, timestamp, performance_score, device, core_metrics, render_blocking_resources, opportunities, diagnostics, security, note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    siteName,
    url,
    new Date().toISOString(),
    result.performanceScore,
    result.device,
    JSON.stringify(result.coreMetrics),
    JSON.stringify(result.renderBlockingResources),
    JSON.stringify(result.opportunities),
    JSON.stringify(result.diagnostics),
    JSON.stringify(result.security),
    note,
  );
}

// better-sqlite3 returns plain rows with snake_case columns and JSON-as-text fields;
// this maps a row back to the typed, camelCase Run shape used everywhere else in the app.
// device/core_metrics/diagnostics/security can be null for rows written before those columns
// existed; those fall back to empty/neutral defaults (device to "mobile", Lighthouse's own
// default at the time) rather than crashing on JSON.parse(null).
// Mirrors the `runs` table created in openDb. Columns added later by ensureColumn are nullable.
interface RunRow {
  id: number;
  site_name: string;
  url: string;
  timestamp: string;
  performance_score: number;
  device: Device | null;
  core_metrics: string | null;
  render_blocking_resources: string;
  opportunities: string;
  diagnostics: string | null;
  security: string | null;
  note: string | null;
}

function rowToRun(row: RunRow): Run {
  return {
    id: row.id,
    siteName: row.site_name,
    url: row.url,
    timestamp: row.timestamp,
    performanceScore: row.performance_score,
    device: row.device ?? "mobile",
    coreMetrics: row.core_metrics ? JSON.parse(row.core_metrics) : EMPTY_CORE_METRICS,
    renderBlockingResources: JSON.parse(row.render_blocking_resources),
    opportunities: JSON.parse(row.opportunities),
    diagnostics: row.diagnostics ? JSON.parse(row.diagnostics) : EMPTY_DIAGNOSTICS,
    security: row.security ? JSON.parse(row.security) : EMPTY_SECURITY,
    note: row.note,
  };
}

// One row per site per device: the most recent run only. Used by `list` and `correlate`, which
// only care about current state, not full history. Mobile and desktop are kept apart because
// their scores aren't comparable (different throttling and emulation). Optional `device`
// narrows the result to one device.
export function getLatestRunPerSite(db: ReturnType<typeof openDb>, device?: Device): Run[] {
  const rows = db
    .prepare(
      `SELECT r.* FROM runs r
       WHERE r.id = (
         SELECT MAX(id) FROM runs
         WHERE site_name = r.site_name AND ${DEVICE_SQL} = COALESCE(r.device, 'mobile')
       )
       ${device ? `AND COALESCE(r.device, 'mobile') = ?` : ""}
       ORDER BY r.site_name, COALESCE(r.device, 'mobile')`,
    )
    .all(...(device ? [device] : [])) as RunRow[];
  return rows.map(rowToRun);
}

// Full run history for one site, oldest first, so trend/diff logic can compare consecutive runs.
// Optional `device` narrows it to one device, so trends never compare mobile against desktop.
export function getHistoryForSite(db: ReturnType<typeof openDb>, siteName: string, device?: Device): Run[] {
  const rows = db
    .prepare(`SELECT * FROM runs WHERE site_name = ? ${device ? `AND ${DEVICE_SQL} = ?` : ""} ORDER BY timestamp ASC`)
    .all(...(device ? [siteName, device] : [siteName])) as RunRow[];
  return rows.map(rowToRun);
}
