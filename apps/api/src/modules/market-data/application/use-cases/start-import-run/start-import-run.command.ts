import type { UpdateSourceGroup } from './import-run-task.js';

export type StartImportRunCommand =
  | { readonly kind: 'update'; readonly groups: readonly UpdateSourceGroup[] }
  | { readonly kind: 'upload-confirmation'; readonly previewIds: readonly string[] };
