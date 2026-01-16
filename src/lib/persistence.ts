import type { Layout } from '../types';
import { migrateLayout } from './schema';

export type LayoutRecordKind = 'layout' | 'template';

export interface LayoutStore {
  list(): Promise<Layout[]>;
  get(id: string): Promise<Layout | null>;
  save(layout: Layout): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface LocalStorageLayoutStoreOptions {
  kind: LayoutRecordKind;
  /** Defaults to `amazing:layout-manager` */
  namespace?: string;
}

function requireBrowserLocalStorage(): Storage {
  if (typeof window === 'undefined' || !window.localStorage) {
    throw new Error('LocalStorageLayoutStore can only be used in the browser.');
  }
  return window.localStorage;
}

function keyPrefix(opts: Required<Pick<LocalStorageLayoutStoreOptions, 'kind' | 'namespace'>>): string {
  return `${opts.namespace}:${opts.kind}:`;
}

export function createLocalStorageLayoutStore(options: LocalStorageLayoutStoreOptions): LayoutStore {
  const opts = {
    namespace: options.namespace ?? 'amazing:layout-manager',
    kind: options.kind
  };
  const prefix = keyPrefix(opts);

  return {
    async list() {
      const storage = requireBrowserLocalStorage();
      const items: Layout[] = [];
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key(i);
        if (!k || !k.startsWith(prefix)) continue;
        const raw = storage.getItem(k);
        if (!raw) continue;
        try {
          const parsed = JSON.parse(raw) as any;
          items.push(migrateLayout(parsed));
        } catch {
          // Ignore malformed entries.
        }
      }
      // Newest first
      items.sort((a, b) => (b.lastModified || '').localeCompare(a.lastModified || ''));
      return items;
    },

    async get(id: string) {
      const storage = requireBrowserLocalStorage();
      const raw = storage.getItem(`${prefix}${id}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as any;
      return migrateLayout(parsed);
    },

    async save(layout: Layout) {
      const storage = requireBrowserLocalStorage();
      storage.setItem(`${prefix}${layout.id}`, JSON.stringify(layout));
    },

    async remove(id: string) {
      const storage = requireBrowserLocalStorage();
      storage.removeItem(`${prefix}${id}`);
    }
  };
}

export function exportLayoutJson(layout: Layout): string {
  return JSON.stringify(layout, null, 2);
}

export function importLayoutJson(json: string): Layout {
  const parsed = JSON.parse(json) as any;
  return migrateLayout(parsed);
}
