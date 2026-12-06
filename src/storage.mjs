export const STORAGE_KEY = 'founderline.workspace.v2';
export const LEGACY_STORAGE_KEYS = ['founderline.workspace.v1'];
export const SCHEMA_VERSION = 2;

const ALLOWED_PAGES = new Set(['overview', 'matches', 'profile', 'pipeline', 'methodology', 'compose']);
const ALLOWED_STAGES = new Set(['Saved', 'Draft', 'Ready for review', 'Test sent', 'Contacted', 'Replied', 'Follow-up required', 'Closed', 'Meeting', 'Paused']);
const STAGE_MIGRATION = { 'Draft ready': 'Draft', 'Test opened': 'Ready for review' };

function safeObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function safeString(value, limit = 1000) {
  return typeof value === 'string' ? value.slice(0, limit) : '';
}

function dateOrNow(value) {
  const date = typeof value === 'string' ? new Date(value) : null;
  return date && Number.isFinite(date.getTime()) ? date.toISOString() : new Date().toISOString();
}

function founderIndex(startups) {
  const index = new Map();
  for (const startup of Array.isArray(startups) ? startups : []) {
    for (const founder of Array.isArray(startup.founders) ? startup.founders : []) {
      index.set(`${startup.id}::${founder.id}`, { startup, founder });
      index.set(`${startup.id}::name::${founder.name}`, { startup, founder });
    }
  }
  return index;
}

function normalizePipeline(items, startups, warnings, recoveryRecords) {
  const index = founderIndex(startups);
  const contacts = new Map();
  for (const [position, raw] of (Array.isArray(items) ? items : []).entries()) {
    if (!raw || typeof raw !== 'object') {
      recoveryRecords.push({ kind: 'invalid-contact', position, value: raw });
      continue;
    }
    const found = index.get(`${raw.candidateId}::${raw.founderId}`)
      || index.get(`${raw.candidateId}::name::${raw.founderName}`);
    if (!found) {
      recoveryRecords.push({ kind: 'unmatched-contact', value: raw });
      continue;
    }
    const pairKey = `${found.startup.id}::${found.founder.id}`;
    const stage = STAGE_MIGRATION[raw.stage] || raw.stage;
    if (stage !== raw.stage && raw.stage === 'Test opened') {
      warnings.push(`The old “Test opened” status for ${found.founder.name} was changed to “Ready for review”; opening a mail app did not confirm sending.`);
    }
    if (!ALLOWED_STAGES.has(stage)) {
      recoveryRecords.push({ kind: 'unknown-stage', founder: found.founder.name, value: raw.stage });
      warnings.push(`An unknown outreach stage for ${found.founder.name} was preserved in recovery data and reset to Saved.`);
    }
    const normalized = {
      id: safeString(raw.id, 100) || `contact-${pairKey}`,
      candidateId: found.startup.id,
      founderId: found.founder.id,
      founderName: found.founder.name,
      stage: ALLOWED_STAGES.has(stage) ? stage : 'Saved',
      createdAt: dateOrNow(raw.createdAt),
      updatedAt: dateOrNow(raw.updatedAt),
      note: [safeString(raw.note, 900), raw.stage === 'Test opened' ? 'Legacy status recorded that the test email app hand-off was requested; sending was not confirmed.' : ''].filter(Boolean).join('\n').slice(0, 1000),
      ...((raw.testHandoffAt || raw.testOpenedAt || raw.stage === 'Test opened') ? { testHandoffAt: dateOrNow(raw.testHandoffAt || raw.testOpenedAt || raw.updatedAt) } : {})
    };
    const previous = contacts.get(pairKey);
    if (previous) {
      warnings.push(`Duplicate saved records for ${found.founder.name} were combined; their notes were retained.`);
      const [latest, earlier] = new Date(previous.updatedAt) > new Date(normalized.updatedAt) ? [previous, normalized] : [normalized, previous];
      contacts.set(pairKey, {
        ...earlier,
        ...latest,
        createdAt: new Date(previous.createdAt) <= new Date(normalized.createdAt) ? previous.createdAt : normalized.createdAt,
        note: [previous.note, normalized.note].filter(Boolean).join('\n\n').slice(0, 1000),
        testOpenedAt: previous.testOpenedAt || normalized.testOpenedAt
      });
    } else {
      contacts.set(pairKey, normalized);
    }
  }
  if (recoveryRecords.length) warnings.push(`${recoveryRecords.length} outreach record(s) could not be linked to the current founder list and are preserved in recovery data.`);
  return [...contacts.values()];
}

function normalizeDrafts(rawDrafts, startups, warnings, recoveryRecords) {
  const aliases = new Map();
  for (const startup of startups) for (const founder of startup.founders || []) {
    const key = `${startup.id}::${founder.id}`;
    aliases.set(key, key);
    aliases.set(`${startup.id}::${founder.name}`, key);
  }
  const result = {};
  for (const [key, value] of Object.entries(safeObject(rawDrafts))) {
    const canonicalKey = aliases.get(key);
    if (!canonicalKey || !value || typeof value !== 'object') {
      recoveryRecords.push({ kind: 'unmatched-draft', key, value });
      continue;
    }
    result[canonicalKey] = {
      subject: safeString(value.subject, 150),
      body: safeString(value.body, 4000),
      updatedAt: dateOrNow(value.updatedAt),
      sourceUrl: safeString(value.sourceUrl, 500)
    };
  }
  if (recoveryRecords.some((record) => record.kind === 'unmatched-draft')) warnings.push('One or more saved drafts could not be linked to a current founder and are preserved in recovery data.');
  return result;
}

function normalizeProfile(value, defaults) {
  const profile = safeObject(value);
  const limits = { name: 100, role: 120, city: 80, education: 140, experience: 200, skills: 260, interests: 260, project: 600, target: 180, testEmail: 254 };
  const normalized = {};
  for (const [field, limit] of Object.entries(limits)) normalized[field] = safeString(profile[field], limit).trim();
  if (!value || typeof value !== 'object') Object.assign(normalized, defaults.profile);
  normalized.isDemo = Boolean(profile.isDemo ?? (!value || typeof value !== 'object' ? defaults.profile.isDemo : false));
  return normalized;
}

function normalizeWorkspace(parsed, defaults, startups, warnings) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Workspace must be a JSON object.');
  if (Number.isInteger(parsed.schemaVersion) && parsed.schemaVersion > SCHEMA_VERSION) {
    throw new Error(`This workspace was saved by a newer Founderline version (schema ${parsed.schemaVersion}).`);
  }
  const recoveryRecords = [];
  const state = {
    page: ALLOWED_PAGES.has(parsed.page) ? parsed.page : 'overview',
    profile: normalizeProfile(parsed.profile, defaults),
    pipeline: normalizePipeline(parsed.pipeline, startups, warnings, recoveryRecords),
    drafts: normalizeDrafts(parsed.drafts, startups, warnings, recoveryRecords),
    selected: null,
    matchFilter: safeString(parsed.matchFilter || 'All', 100) || 'All',
    toast: '',
    recoveryRecords: [
      ...(Array.isArray(parsed.recoveryRecords) ? parsed.recoveryRecords.filter((record) => record && typeof record === 'object').slice(0, 500) : []),
      ...recoveryRecords
    ]
  };
  if (parsed.schemaVersion !== SCHEMA_VERSION) warnings.push(`Workspace schema ${parsed.schemaVersion || 'legacy'} was migrated to version ${SCHEMA_VERSION}.`);
  return state;
}

/** Read and migrate without deleting the old value. The original bytes are retained for recovery on parse errors. */
export function loadWorkspace(storage, defaults, startups) {
  if (!storage) return { state: structuredClone(defaults), sourceKey: null, recoveryRaw: '', warnings: ['Browser storage is unavailable; changes remain in memory until this page closes.'], storageAvailable: false };
  let sourceKey = STORAGE_KEY;
  let raw;
  try {
    raw = storage.getItem(STORAGE_KEY);
    if (raw == null) {
      for (const key of LEGACY_STORAGE_KEYS) {
        raw = storage.getItem(key);
        if (raw != null) { sourceKey = key; break; }
      }
    }
  } catch {
    return { state: structuredClone(defaults), sourceKey: null, recoveryRaw: '', warnings: ['Browser storage could not be read; changes remain in memory.'], storageAvailable: false };
  }
  if (raw == null) return { state: structuredClone(defaults), sourceKey: null, recoveryRaw: '', warnings: [], storageAvailable: true };
  try {
    const warnings = [];
    const state = normalizeWorkspace(JSON.parse(raw), defaults, startups, warnings);
    return { state, sourceKey, recoveryRaw: '', warnings, storageAvailable: true, needsMigration: sourceKey !== STORAGE_KEY || warnings.length > 0 };
  } catch (error) {
    return {
      state: structuredClone(defaults), sourceKey, recoveryRaw: raw,
      warnings: [`${error?.message?.startsWith('This workspace was saved by a newer') ? error.message : 'Saved workspace data could not be read.'} Its original contents are available in a recovery export; new edits will not replace it until a recovery copy is saved.`],
      storageAvailable: true
    };
  }
}

export function saveWorkspace(storage, state, { recoveryRaw = '', oldSourceKey = null } = {}) {
  if (!storage) return { ok: false, reason: 'unavailable' };
  let recoveryKey = null;
  let recoverySaved = false;
  try {
    if (recoveryRaw) {
      recoveryKey = `${STORAGE_KEY}.recovery.${Date.now()}`;
      storage.setItem(recoveryKey, recoveryRaw);
      recoverySaved = true;
    }
    const payload = {
      schemaVersion: SCHEMA_VERSION,
      page: ALLOWED_PAGES.has(state.page) ? state.page : 'overview',
      profile: state.profile,
      pipeline: state.pipeline,
      drafts: state.drafts,
      matchFilter: state.matchFilter || 'All',
      recoveryRecords: state.recoveryRecords || []
    };
    storage.setItem(STORAGE_KEY, JSON.stringify(payload));
    if (oldSourceKey && oldSourceKey !== STORAGE_KEY) {
      try { storage.removeItem(oldSourceKey); } catch { /* The versioned copy is already safely saved. */ }
    }
    return { ok: true, recoveryKey };
  } catch (error) {
    return { ok: false, reason: error?.name === 'QuotaExceededError' ? 'quota' : 'write-failed', recoveryKey: recoverySaved ? recoveryKey : null };
  }
}

export function getBrowserStorage(windowObject = globalThis.window) {
  try { return windowObject?.localStorage || null; } catch { return null; }
}
