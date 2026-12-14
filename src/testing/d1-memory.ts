import { readFileSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  D1Database,
  D1ExecResult,
  D1PreparedStatement,
  D1Result,
} from '../worker/types.ts';

export interface QueryTelemetryEntry {
  sql: string;
  mode: 'batch' | 'direct';
  changes: number;
  rowsReturned: number;
}

export interface MemoryD1Telemetry {
  batchCalls: number;
  directCalls: number;
  totalStatements: number;
  rowsWritten: number;
  rowsRead: number;
  queries: QueryTelemetryEntry[];
}

const DEFAULT_MIGRATION_PATH = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../migrations/0001_init.sql',
);

function normalizeParam(value: unknown): SQLInputValue {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint') {
    return value;
  }
  if (value instanceof Uint8Array) return value;
  if (typeof value === 'boolean') return value ? 1 : 0;
  return String(value);
}

function toPlainObject<T>(row: unknown): T {
  if (!row || typeof row !== 'object') return row as T;
  return { ...(row as Record<string, unknown>) } as T;
}

function returnsRows(sql: string): boolean {
  const cleaned = sql
    .replace(/--.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .trim();
  return /^(SELECT|WITH|PRAGMA|EXPLAIN)\b/i.test(cleaned) || /\bRETURNING\b/i.test(cleaned);
}

class MemoryPreparedStatement implements D1PreparedStatement {
  readonly #db: DatabaseSync;
  readonly #sql: string;
  readonly #params: SQLInputValue[];
  readonly #telemetry: MemoryD1Telemetry;

  constructor(
    db: DatabaseSync,
    sql: string,
    telemetry: MemoryD1Telemetry,
    params: SQLInputValue[] = [],
  ) {
    this.#db = db;
    this.#sql = sql;
    this.#telemetry = telemetry;
    this.#params = params;
  }

  bind(...values: unknown[]): D1PreparedStatement {
    return new MemoryPreparedStatement(
      this.#db,
      this.#sql,
      this.#telemetry,
      values.map(normalizeParam),
    );
  }

  async first<T = Record<string, unknown>>(colName?: string): Promise<T | null> {
    this.#telemetry.directCalls += 1;
    this.#telemetry.totalStatements += 1;
    const stmt = this.#db.prepare(this.#sql);
    const row = stmt.get(...this.#params) as Record<string, unknown> | undefined;
    this.#telemetry.rowsRead += row ? 1 : 0;
    this.#telemetry.queries.push({
      sql: this.#sql,
      mode: 'direct',
      changes: 0,
      rowsReturned: row ? 1 : 0,
    });
    if (!row) return null;
    if (colName !== undefined) {
      return (row[colName] ?? null) as T | null;
    }
    return toPlainObject<T>(row);
  }

  async run<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    this.#telemetry.directCalls += 1;
    this.#telemetry.totalStatements += 1;
    const result = this.executeSync<T>('direct');
    return result;
  }

  async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    this.#telemetry.directCalls += 1;
    this.#telemetry.totalStatements += 1;
    return this.executeSync<T>('direct');
  }

  executeSync<T>(mode: 'batch' | 'direct'): D1Result<T> {
    const start = performance.now();
    const stmt = this.#db.prepare(this.#sql);

    if (returnsRows(this.#sql)) {
      const rawRows = stmt.all(...this.#params);
      const results = rawRows.map((row) => toPlainObject<T>(row));
      this.#telemetry.rowsRead += results.length;
      this.#telemetry.queries.push({
        sql: this.#sql,
        mode,
        changes: 0,
        rowsReturned: results.length,
      });
      return {
        results,
        success: true,
        meta: {
          duration: performance.now() - start,
          changes: 0,
          last_row_id: 0,
          rows_read: results.length,
          rows_written: 0,
        },
      };
    }

    const res = stmt.run(...this.#params);
    const changes = Number(res.changes ?? 0);
    const lastRowId = Number(res.lastInsertRowid ?? 0);
    this.#telemetry.rowsWritten += changes;
    this.#telemetry.queries.push({
      sql: this.#sql,
      mode,
      changes,
      rowsReturned: 0,
    });
    return {
      results: [],
      success: true,
      meta: {
        duration: performance.now() - start,
        changes,
        last_row_id: lastRowId,
        rows_read: 0,
        rows_written: changes,
      },
    };
  }
}

export interface MemoryD1Database extends D1Database {
  readonly raw: DatabaseSync;
  readonly telemetry: MemoryD1Telemetry;
  resetTelemetry(): void;
  close(): void;
}

export interface MemoryD1Options {
  applyMigrations?: boolean;
  migrationSql?: string;
}

/**
 * In-memory Cloudflare D1 adapter backed by Node 24 built-in `node:sqlite`.
 * Enforces real SQLite foreign keys (`ON DELETE CASCADE`), triggers, composite indexes,
 * and atomic `batch([...])` transaction semantics while recording statement telemetry.
 */
export function createMemoryD1(options: MemoryD1Options = {}): MemoryD1Database {
  const raw = new DatabaseSync(':memory:');
  // Match Cloudflare D1 defaults: foreign keys enforced, recursive triggers disabled.
  raw.exec('PRAGMA foreign_keys = ON;');
  raw.exec('PRAGMA recursive_triggers = OFF;');

  const telemetry: MemoryD1Telemetry = {
    batchCalls: 0,
    directCalls: 0,
    totalStatements: 0,
    rowsWritten: 0,
    rowsRead: 0,
    queries: [],
  };

  if (options.applyMigrations !== false) {
    const sql = options.migrationSql ?? readFileSync(DEFAULT_MIGRATION_PATH, 'utf8');
    raw.exec(sql);
  }

  return {
    raw,
    telemetry,
    resetTelemetry(): void {
      telemetry.batchCalls = 0;
      telemetry.directCalls = 0;
      telemetry.totalStatements = 0;
      telemetry.rowsWritten = 0;
      telemetry.rowsRead = 0;
      telemetry.queries.length = 0;
    },
    close(): void {
      raw.close();
    },
    prepare(query: string): D1PreparedStatement {
      return new MemoryPreparedStatement(raw, query, telemetry);
    },
    async batch<T = Record<string, unknown>>(
      statements: D1PreparedStatement[],
    ): Promise<D1Result<T>[]> {
      telemetry.batchCalls += 1;
      telemetry.totalStatements += statements.length;
      const results: D1Result<T>[] = [];
      raw.exec('BEGIN IMMEDIATE;');
      try {
        for (const statement of statements) {
          if (!(statement instanceof MemoryPreparedStatement)) {
            throw new Error('Foreign D1PreparedStatement cannot run on MemoryD1.');
          }
          results.push(statement.executeSync<T>('batch'));
        }
        raw.exec('COMMIT;');
        return results;
      } catch (err) {
        raw.exec('ROLLBACK;');
        throw err;
      }
    },
    async exec(query: string): Promise<D1ExecResult> {
      const start = performance.now();
      raw.exec(query);
      return {
        count: 1,
        duration: performance.now() - start,
      };
    },
  };
}
