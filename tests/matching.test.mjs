import test from 'node:test';
import assert from 'node:assert/strict';
import { MATCH_WEIGHTS, matchCandidateFounder } from '../src/matching.mjs';

const startup = {
  sector: 'Developer tools & APIs',
  city: 'Bengaluru',
  focus: 'An API platform for designing and testing software interfaces.',
  emailSignal: 'API development and collaboration for software teams',
  matchTags: ['developer tools', 'apis', 'software engineering']
};
const founder = { role: 'Co-founder & CTO', background: 'He began Postman as a side project to simplify API testing; he holds a B.E. from BITS Pilani.' };

test('matching is deterministic, explainable, and never starts from an artificial base score', () => {
  const blank = matchCandidateFounder({}, startup, founder);
  assert.equal(blank.score, 0);
  assert.deepEqual(blank.signals, []);
  const profile = { skills: 'TypeScript, API', interests: 'developer tools', city: 'Bengaluru, India' };
  const first = matchCandidateFounder(profile, startup, founder);
  const second = matchCandidateFounder(profile, startup, founder);
  assert.deepEqual(first, second);
  assert.ok(first.score > 0 && first.score <= 100);
  assert.deepEqual(first.signals.map((signal) => signal.key), ['interests', 'skills', 'location']);
  assert.equal(Object.values(MATCH_WEIGHTS).reduce((sum, weight) => sum + weight, 0), 100);
});

test('education, project and experience, role, and location contribute only on direct matches', () => {
  const profile = {
    education: 'BITS Pilani, computer engineering',
    project: 'Built an API testing toolkit',
    experience: 'Software engineering internship',
    target: 'CTO',
    city: 'Bengaluru'
  };
  const result = matchCandidateFounder(profile, startup, founder);
  assert.deepEqual(result.signals.map((signal) => signal.key), ['experienceAndProjects', 'education', 'targetRole', 'location']);
  assert.ok(result.signals.find((signal) => signal.key === 'education').matches.includes('bits'));
  assert.ok(result.signals.find((signal) => signal.key === 'targetRole').matches.includes('CTO'));
});

test('word boundaries avoid accidental short-substring matches', () => {
  const short = matchCandidateFounder({ interests: 'AI' }, {
    sector: 'Email services', focus: 'An email inbox', emailSignal: 'Email tools', matchTags: ['email']
  }, {});
  assert.equal(short.score, 0);
});

test('incomplete candidate and founder profiles return a safe zero score', () => {
  assert.doesNotThrow(() => matchCandidateFounder({}, {}, {}));
  assert.equal(matchCandidateFounder({}, {}, {}).score, 0);
});
