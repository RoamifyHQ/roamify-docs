import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apiDescriptions } from '../lib/api-descriptions.ts';
import { documentTitle, tightenMetaDescription } from '../lib/meta-description.ts';

test('short descriptions are unchanged', () => {
  const text = 'Returns an eSIM and the install profile for that eSIM.';
  assert.equal(tightenMetaDescription(text), text);
});

test('keeps a complete sentence that is already in range', () => {
  const first = `${'A'.repeat(117)}.`;
  const second = ' This second sentence would push the description well past the snippet limit for search results.';
  const out = tightenMetaDescription(`${first}${second}`);
  assert.equal(out, first);
  assert.ok(out.length <= 160);
});

test('does not keep a tiny false sentence when a later clause fits', () => {
  const text = `Short bit. ${'Word, '.repeat(40)}and the rest of the list keeps going past the limit.`;
  const out = tightenMetaDescription(text);
  assert.ok(out.length >= 80 && out.length <= 160, `${out.length}: ${out}`);
  assert.ok(out.length > 40, out);
});

test('cuts on a word when there is no clause boundary', () => {
  const text = `${'word '.repeat(50)}end`;
  const out = tightenMetaDescription(text);
  assert.ok(out.length <= 160, String(out.length));
  assert.match(out, /\.$/);
  assert.equal(out.includes('end'), false);
});

test('short titles use an absolute brand suffix', () => {
  const title = documentTitle('認証');
  assert.equal(typeof title, 'object');
  if (typeof title === 'string') return;
  assert.ok(title.absolute.length >= 15 && title.absolute.length <= 60);
  assert.equal(documentTitle('Authentication'), 'Authentication');
});

test('every API reference description is in the snippet range', () => {
  assert.equal(Object.keys(apiDescriptions).length, 47);
  for (const [route, text] of Object.entries(apiDescriptions)) {
    assert.ok(text.length >= 110 && text.length <= 155, `${route} is ${text.length}`);
    assert.equal(text.includes('\u2014') || text.includes('\u2013'), false);
  }
});
