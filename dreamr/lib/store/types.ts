import type { ListTable, Prefs, Profile, RowOf, Snapshot } from "../types";

/**
 * One storage interface with two implementations:
 *  - local: this browser's localStorage, for trying Dreamr without an account
 *  - cloud: Supabase, protected by row-level security
 */
export interface Store {
  mode: "local" | "cloud";
  userId: string;
  email: string | null;
  load(): Promise<Snapshot>;
  insert<T extends ListTable>(table: T, row: RowOf<T>): Promise<void>;
  update<T extends ListTable>(table: T, id: string, patch: Partial<RowOf<T>>): Promise<void>;
  remove(table: ListTable, id: string): Promise<void>;
  saveProfile(p: Profile): Promise<void>;
  savePrefs(p: Prefs): Promise<void>;
  /** Wipe everything (local) or nothing (cloud: account deletion goes through the server). */
  reset(): Promise<void>;
}
