import { emptySnapshot, type ListTable, type Prefs, type Profile, type RowOf, type Snapshot } from "../types";
import type { Store } from "./types";

const KEY = "dreamr:v1";
const LOCAL_USER = "local-user";

function read(): Snapshot {
  if (typeof window === "undefined") return emptySnapshot();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return emptySnapshot();
    return { ...emptySnapshot(), ...(JSON.parse(raw) as Partial<Snapshot>) };
  } catch {
    return emptySnapshot();
  }
}

function write(s: Snapshot) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s));
  } catch (e) {
    throw new Error(e instanceof DOMException && e.name === "QuotaExceededError" ? "This browser's storage is full. Export your data and create an account to keep going." : "Couldn't save in this browser.");
  }
}

export function localStore(): Store {
  return {
    mode: "local",
    userId: LOCAL_USER,
    email: null,
    async load() {
      return read();
    },
    async insert<T extends ListTable>(table: T, row: RowOf<T>) {
      const s = read();
      (s[table] as RowOf<T>[]).push(row);
      write(s);
    },
    async update<T extends ListTable>(table: T, id: string, patch: Partial<RowOf<T>>) {
      const s = read();
      const list = s[table] as (RowOf<T> & { id: string })[];
      const i = list.findIndex((r) => r.id === id);
      if (i < 0) throw new Error("That item no longer exists.");
      list[i] = { ...list[i]!, ...patch };
      write(s);
    },
    async remove(table, id) {
      const s = read();
      (s[table] as { id: string }[]) = (s[table] as { id: string }[]).filter((r) => r.id !== id);
      write(s);
    },
    async saveProfile(p: Profile) {
      const s = read();
      s.profile = p;
      write(s);
    },
    async savePrefs(p: Prefs) {
      const s = read();
      s.prefs = p;
      write(s);
    },
    async reset() {
      window.localStorage.removeItem(KEY);
    },
  };
}
