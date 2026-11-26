/**
 * A connector pulls raw records from one system and writes them into the
 * Supabase tables in supabase/schema.sql. The dashboard never talks to a
 * connector directly; it reads the rollup views.
 */
export interface SyncResult {
  connector: string;
  rowsWritten: number;
  startedAt: string;
  finishedAt: string;
  notes?: string;
}

export interface ConnectorImpl {
  id: string;
  name: string;
  /** Tables this connector writes to */
  writes: string[];
  /** Pull everything changed since `since` for one org and upsert it. */
  sync(orgId: string, since: Date): Promise<SyncResult>;
}
