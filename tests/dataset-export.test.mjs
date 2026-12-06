import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateStartupDataset } from '../src/data-validation.mjs';
import { buildWorkspaceExport } from '../src/export.mjs';

const startups = JSON.parse(await readFile(new URL('../data/startups.json', import.meta.url), 'utf8'));

test('startup dataset has unique stable IDs, credible source fields, and no guessed emails', () => {
  const result = validateStartupDataset(startups);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
  assert.equal(startups.length, 8);
  assert.equal(startups.reduce((total, company) => total + company.founders.length, 0), 16);
  assert.equal(startups.flatMap((company) => company.founders).filter((founder) => founder.professionalProfileUrl).length, 15);
  assert.equal(startups.find((company) => company.id === 'freshworks').founders[0].role, 'Founder (former Executive Chairman)');
  for (const startup of startups) for (const founder of startup.founders) {
    assert.equal(founder.email.value, null);
    assert.equal(founder.email.status, 'Not sourced');
  }
});

test('dataset validation rejects missing email status, any seed address, and non-LinkedIn profile hosts', () => {
  const copy = structuredClone(startups);
  copy[0].founders[0].professionalProfileUrl = 'https://linkedin.com.evil.example/profile';
  copy[0].founders[1].email.value = 'founder@example.com';
  copy[1].founders[0].email.status = 'Verified';
  const result = validateStartupDataset(copy);
  assert.equal(result.errors.length, 3);
  assert.ok(result.errors.some((error) => /must link to LinkedIn/.test(error)));
  assert.ok(result.errors.some((error) => /sample founder email must stay blank/.test(error)));
});

test('export is valid JSON and includes the complete workspace and source snapshot', () => {
  const data = buildWorkspaceExport({
    profile: { name: 'Aditi' }, pipeline: [{ candidateId: 'postman', founderId: 'abhinav-asthana' }],
    drafts: { 'postman::abhinav-asthana': { subject: 'Question', body: 'Hi' } }, startups,
    recoveryRecords: [{ kind: 'unmatched-contact' }], recoveryRaw: '{bad}', exportedAt: '2026-12-06T00:00:00.000Z'
  });
  const parsed = JSON.parse(JSON.stringify(data));
  assert.equal(parsed.product, 'Founderline');
  assert.equal(parsed.profile.name, 'Aditi');
  assert.equal(parsed.pipeline.length, 1);
  assert.equal(parsed.drafts['postman::abhinav-asthana'].body, 'Hi');
  assert.equal(parsed.startupSources.length, 8);
  assert.equal(parsed.recoveryRecords.length, 1);
  assert.equal(parsed.recoveryData.value, '{bad}');
});
