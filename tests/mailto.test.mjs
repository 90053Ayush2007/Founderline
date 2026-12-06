import test from 'node:test';
import assert from 'node:assert/strict';
import { createSelfTestMailto, isValidEmailAddress } from '../src/mailto.mjs';

test('self-test recipient is a required, validated explicit address', () => {
  assert.equal(isValidEmailAddress('candidate@example.com'), true);
  assert.equal(isValidEmailAddress(''), false);
  assert.equal(isValidEmailAddress('founder@localhost'), false);
  assert.throws(() => createSelfTestMailto('', '[TEST] hello', 'body'), /valid address/);
});

test('mailto contains only the provided test recipient and encodes content', () => {
  const href = createSelfTestMailto('candidate+test@example.com', '[TEST] hello', 'A line\nA & B');
  assert.match(href, /^mailto:candidate%2Btest@example\.com\?/);
  assert.doesNotMatch(href, /founder@example\.com/);
  const url = new URL(href);
  assert.equal(url.protocol, 'mailto:');
  assert.equal(url.searchParams.get('subject'), '[TEST] hello');
  assert.equal(url.searchParams.get('body'), 'A line\nA & B');
});

test('reserved characters in the local part cannot add another recipient query', () => {
  const href = createSelfTestMailto('person?cc=other@example.com', '[TEST] hello', 'body');
  assert.match(href, /^mailto:person%3Fcc%3Dother@example\.com\?/);
  assert.equal(new URL(href).searchParams.get('cc'), null);
});
