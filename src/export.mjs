import { SCHEMA_VERSION } from './storage.mjs';

export function buildWorkspaceExport({
  profile = {}, pipeline = [], drafts = {}, startups = [], recoveryRecords = [], recoveryRaw = '', exportedAt = new Date().toISOString()
} = {}) {
  return {
    product: 'Founderline',
    schemaVersion: SCHEMA_VERSION,
    exportedAt,
    profile,
    pipeline,
    drafts,
    recoveryRecords,
    ...(recoveryRaw ? { recoveryData: { format: 'raw saved workspace text', value: recoveryRaw } } : {}),
    startupSources: startups
  };
}
