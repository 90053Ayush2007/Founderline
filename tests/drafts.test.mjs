import test from 'node:test';
import assert from 'node:assert/strict';
import { generateDraft } from '../src/drafts.mjs';

const startup = {
  company: 'Postman',
  sector: 'Developer tools & APIs',
  emailSignal: 'API development and collaboration for software teams',
  sourceName: 'Postman, About Postman',
  focusSourceName: 'Postman, About Postman',
  sourceUrl: 'https://www.postman.com/company/about-postman/',
  focus: 'An API platform for designing and testing software interfaces.',
  matchTags: ['developer tools', 'apis']
};
const founder = {
  id: 'abhinav-asthana', name: 'Abhinav Asthana', firstName: 'Abhinav', role: 'Co-founder & CEO',
  background: 'He started Postman as a side project to simplify API testing.',
  backgroundSourceName: 'Postman, About Postman', backgroundSourceUrl: startup.sourceUrl
};

test('draft uses the selected founder, company source, and a real profile overlap', () => {
  const result = generateDraft({ name: 'Aditi Shah', role: 'software engineer', skills: 'API', interests: 'developer tools' }, startup, founder);
  assert.match(result.body, /^Hi Abhinav,/);
  assert.match(result.body, /Aditi Shah, a software engineer/);
  assert.match(result.body, /Postman’s public materials describe its work on API development/);
  assert.match(result.body, /developer tools/);
  assert.match(result.body, /API/);
  assert.match(result.body, /Would you be open to a short conversation\?/);
  assert.equal(result.subject, 'A question about Postman’s work');
  assert.doesNotMatch(result.body, /your work as your work as/i);
  assert.doesNotMatch(result.body, /how the team approaches this work.*how the team approaches this work/i);
  assert.ok(result.signals.some((signal) => signal.label === 'Founder background'));
  assert.equal(result.signals.find((signal) => signal.label === 'Company detail').evidence, 'Postman, About Postman');
  assert.doesNotMatch(result.body, /open position|we met|mutual|passionate about/i);
});

test('empty profile stays safe and does not claim invented interests or experience', () => {
  const result = generateDraft({}, startup, founder);
  assert.match(result.body, /\[Your name\]/);
  assert.match(result.body, /API development and collaboration/);
  assert.match(result.body, /As Co-founder & CEO/);
  assert.doesNotMatch(result.body, /Postman’s developer tools & apis/i);
  assert.doesNotMatch(result.body, /I have been exploring|my experience includes|my project/i);
});

test('a directly matched project is included without unsupported shared-history claims', () => {
  const result = generateDraft({
    name: 'Aditi',
    project: 'Built an API testing toolkit for student projects',
    interests: 'developer tools'
  }, startup, founder);
  assert.match(result.body, /My project includes work on APIs and testing, which got me curious about Postman/);
  assert.doesNotMatch(result.body, /we met|mutual connection|open role|job opening/i);
});

test('does not present an unrelated project as the reason for a match from experience', () => {
  const aerospace = {
    company: 'Skyroot Aerospace',
    sector: 'Aerospace & space systems',
    focus: 'Launch vehicles engineered in Hyderabad.',
    emailSignal: 'designing launch vehicles',
    sourceName: 'Skyroot, About Skyroot',
    sourceUrl: 'https://www.skyroot.in/about-skyroot',
    matchTags: ['engineering']
  };
  const aerospaceFounder = {
    name: 'Pawan Kumar Chandana',
    firstName: 'Pawan',
    role: 'Co-founder & CEO',
    background: 'A space scientist and entrepreneur.'
  };
  const result = generateDraft({
    name: 'Aditi',
    experience: 'Software engineering projects',
    project: 'Built an API testing toolkit for student projects'
  }, aerospace, aerospaceFounder);
  assert.match(result.body, /I’ve worked on software engineering projects, and I’m curious how that experience could apply to Skyroot Aerospace/);
  assert.doesNotMatch(result.body, /API testing toolkit/);
});

test('role introduction keeps capitalization natural for titles and acronyms', () => {
  const titleCase = generateDraft({ name: 'Aditi', role: 'Computer science student' }, startup, founder);
  const acronym = generateDraft({ name: 'Aditi', role: 'AI researcher' }, startup, founder);
  assert.match(titleCase.body, /I’m Aditi, a computer science student\./);
  assert.match(acronym.body, /I’m Aditi, an AI researcher\./);
});
