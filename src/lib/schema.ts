import {
  LAYOUT_SCHEMA_VERSION,
  type Layout,
  type LayoutSchemaVersion
} from '../types';

export type LayoutV0 = Omit<Layout, 'schemaVersion'> & { schemaVersion?: LayoutSchemaVersion };

export function migrateLayout(input: LayoutV0): Layout {
  return {
    ...input,
    schemaVersion: LAYOUT_SCHEMA_VERSION,
    lastModified: input.lastModified ?? new Date().toISOString()
  };
}
