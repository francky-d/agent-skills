import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStorage } from '../shared/js/storage.js';
import { siteUrl, SITE_ROOT } from '../shared/js/site-config.js';

function memory() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
}

test('sites on one origin keep progress, preferences and lists separate', () => {
  const backend = memory();
  const a = createStorage('site-a', false, () => backend);
  const b = createStorage('site-b', false, () => backend);
  for (const key of ['courses-theme', 'courses-lang', 'courses-custom-lists', 'course-finished-demo', 'course-sidebar-width']) {
    a.setItem(key, 'a');
    assert.equal(b.getItem(key), null);
    b.setItem(key, 'b');
    assert.equal(a.getItem(key), 'a');
    assert.equal(b.getItem(key), 'b');
  }
});

test('legacy migration is opt-in and clearing progress cannot resurrect it', () => {
  const backend = memory();
  backend.setItem('course-finished-demo', '["intro"]');
  const fresh = createStorage('new-site', false, () => backend);
  assert.equal(fresh.getItem('course-finished-demo'), null);
  const existing = createStorage('original-site', true, () => backend);
  assert.equal(existing.getItem('course-finished-demo'), '["intro"]');
  assert.equal(backend.getItem('course-finished-demo'), null);
  existing.removeItem('course-finished-demo');
  assert.equal(existing.getItem('course-finished-demo'), null);
});

test('blocked storage degrades without interrupting navigation', () => {
  const storage = createStorage('blocked', true, () => { throw new Error('denied'); });
  assert.equal(storage.getItem('courses-theme'), null);
  assert.equal(storage.setItem('courses-theme', 'light'), false);
  assert.doesNotThrow(() => storage.removeItem('course-finished-demo'));
});

test('site links resolve from the installation root, and a standalone course has no catalogue URL', () => {
  assert.equal(siteUrl(null), null);
  assert.equal(siteUrl('courses.html'), new URL('courses.html', SITE_ROOT).href);
  assert.equal(new URL('projects/demo/#m1', 'https://example.test/academy/').href,
    'https://example.test/academy/projects/demo/#m1');
});
