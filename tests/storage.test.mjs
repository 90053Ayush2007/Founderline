import test from 'node:test';
import assert from 'node:assert/strict';
import { loadWorkspace, saveWorkspace, STORAGE_KEY } from '../src/storage.mjs';

class MemoryStorage {
  values = new Map();
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

const defaults = { page: 'overview', profile: { name: 'Sample', testEmail: '' }, pipeline: [], drafts: {}, matchFilter: 'All', selected: null, recoveryRecords: [] };
const startups = [{ id: 'postman', founders: [{ id: 'abhinav-asthana', name: 'Abhinav Asthana' }] }];

test('legacy v1 data migrates to stable founder IDs without losing edits', () => {
  const storage = new MemoryStorage();
  storage.setItem('founderline.workspace.v1', JSON.stringify({
    page: 'pipeline', profile: { name: 'Aditi', project: 'Built an API tool', testEmail: 'candidate@example.com' },
    pipeline: [{ id: 'old-1', candidateId: 'postman', founderName: 'Abhinav Asthana', stage: 'Test opened', note: 'Follow up', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z' }],
    drafts: { 'postman::Abhinav Asthana': { subject: 'A question', body: 'My edited note', updatedAt: '2026-01-02T00:00:00.000Z', sourceUrl: 'https://example.com' } }
  }));
  const loaded = loadWorkspace(storage, defaults, startups);
  assert.equal(loaded.state.profile.project, 'Built an API tool');
  assert.equal(loaded.state.pipeline[0].founderId, 'abhinav-asthana');
  assert.equal(loaded.state.pipeline[0].stage, 'Ready for review');
  assert.ok(loaded.state.pipeline[0].testHandoffAt);
  assert.match(loaded.state.pipeline[0].note, /not confirmed/);
  assert.equal(loaded.state.drafts['postman::abhinav-asthana'].body, 'My edited note');
  assert.equal(loaded.needsMigration, true);
  const saved = saveWorkspace(storage, loaded.state, { oldSourceKey: loaded.sourceKey });
  assert.equal(saved.ok, true);
  assert.equal(JSON.parse(storage.getItem(STORAGE_KEY)).schemaVersion, 2);
  assert.equal(storage.getItem('founderline.workspace.v1'), null);
});

test('duplicate and unmatched records are reported and preserved in recovery records', () => {
  const storage = new MemoryStorage();
  storage.setItem(STORAGE_KEY, JSON.stringify({
    schemaVersion: 2, profile: {}, pipeline: [
      { id: 'one', candidateId: 'postman', founderName: 'Abhinav Asthana', stage: 'Saved', note: 'one' },
      { id: 'two', candidateId: 'postman', founderId: 'abhinav-asthana', stage: 'Replied', note: 'two' },
      { id: 'orphan', candidateId: 'missing-company', founderName: 'Unknown', stage: 'Saved' }
    ], drafts: {}
  }));
  const loaded = loadWorkspace(storage, defaults, startups);
  assert.equal(loaded.state.pipeline.length, 1);
  assert.match(loaded.state.pipeline[0].note, /one[\s\S]*two/);
  assert.equal(loaded.state.pipeline[0].stage, 'Replied');
  assert.equal(loaded.state.recoveryRecords.length, 1);
  assert.ok(loaded.warnings.some((warning) => /Duplicate/.test(warning)));
});

test('corrupt storage stays recoverable and is backed up before replacement', () => {
  const storage = new MemoryStorage();
  const raw = '{broken user data';
  storage.setItem(STORAGE_KEY, raw);
  const loaded = loadWorkspace(storage, defaults, startups);
  assert.equal(loaded.recoveryRaw, raw);
  const saved = saveWorkspace(storage, loaded.state, { recoveryRaw: loaded.recoveryRaw, oldSourceKey: loaded.sourceKey });
  assert.equal(saved.ok, true);
  assert.equal(storage.getItem(saved.recoveryKey), raw);
  assert.equal(JSON.parse(storage.getItem(STORAGE_KEY)).schemaVersion, 2);
});

test('a workspace from a newer schema is preserved instead of downgraded', () => {
  const storage = new MemoryStorage();
  const raw = JSON.stringify({ schemaVersion: 3, profile: { name: 'Newer data' }, pipeline: [], drafts: {} });
  storage.setItem(STORAGE_KEY, raw);
  const loaded = loadWorkspace(storage, defaults, startups);
  assert.equal(loaded.state.profile.name, defaults.profile.name);
  assert.equal(loaded.recoveryRaw, raw);
  assert.match(loaded.warnings[0], /newer Founderline version/);
  const saved = saveWorkspace(storage, loaded.state, { recoveryRaw: raw, oldSourceKey: STORAGE_KEY });
  assert.equal(saved.ok, true);
  assert.equal(storage.getItem(saved.recoveryKey), raw);
  assert.equal(JSON.parse(storage.getItem(STORAGE_KEY)).schemaVersion, 2);
});

test('storage read, write, and quota failures do not throw or overwrite the last good value', () => {
  const unreadable = { getItem() { throw new Error('blocked'); } };
  assert.equal(loadWorkspace(unreadable, defaults, startups).storageAvailable, false);
  const unwritable = { getItem() { return null; }, setItem() { const error = new Error('full'); error.name = 'QuotaExceededError'; throw error; } };
  assert.equal(saveWorkspace(unwritable, defaults).reason, 'quota');
  const storage = new MemoryStorage();
  const original = '{corrupt}';
  storage.setItem(STORAGE_KEY, original);
  storage.setItem = function(key, value) {
    if (key.startsWith(`${STORAGE_KEY}.recovery.`)) { this.values.set(key, String(value)); return; }
    const error = new Error('full'); error.name = 'QuotaExceededError'; throw error;
  };
  const result = saveWorkspace(storage, defaults, { recoveryRaw: original });
  assert.equal(result.ok, false);
  assert.equal(storage.getItem(STORAGE_KEY), original);
  assert.equal(storage.getItem(result.recoveryKey), original);
});
