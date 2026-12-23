// Node 22.18+ 运行 node --test tests/progress.test.mjs
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import {
  PROGRESS_STORAGE_KEY, exportProgressJson, importProgressJson, loadProgress, setProblemStatusDirect,
} from '../src/lib/progress.ts';

const mastered = { status: 'mastered', bookmarked: false };
const review = { status: 'review', bookmarked: false };
const bookmark = { status: 'unstarted', bookmarked: true };
const exportedAt = '2026-01-01T00:00:00.000Z';
const backup = (progress) => ({ version: 1, exportedAt, progress });
const initial = JSON.stringify({ 1: mastered, 2: bookmark });
let stored, writes, events;

beforeEach(() => {
  stored = initial;
  writes = events = 0;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem(key) {
      assert.equal(key, PROGRESS_STORAGE_KEY);
      return stored;
    },
    setItem(key, value) {
      assert.equal(key, PROGRESS_STORAGE_KEY);
      writes++;
      stored = value;
    },
  } });
  globalThis.window = new EventTarget();
  window.addEventListener('lc-progress-change', () => events++);
});

function unchanged(expected = initial) {
  assert.equal(stored, expected);
  assert.equal(writes, 0);
  assert.equal(events, 0);
}

test('reject unrelated, empty, unsupported and partially damaged files without any write', () => {
  const invalid = [
    { hello: 'world' }, null, [], [mastered], {}, backup({}), backup([review]),
    { progress: { 3: mastered } }, { ...backup({ 3: mastered }), version: 2 },
    { ...backup({ 3: mastered }), exportedAt: 'invalid' },
    { ...backup({ 3: mastered }), other: 1 }, { 0: review }, { '01': mastered },
    { 3: { status: 'unstarted', bookmarked: false } },
    { 3: mastered, oops: review },
    ...[null, [], {}, { status: 'review' }, { bookmarked: true },
      { ...review, bookmarked: 'false' }, { ...mastered, status: 'bad' },
      { ...review, updatedAt: 1 }, { ...review, updatedAt: 'bad' },
      { ...review, extra: true }].map((bad) => backup({ 3: review, 4: bad })),
  ];
  for (const text of ['{', ...invalid.map((data) => JSON.stringify(data))]) {
    const result = importProgressJson(text);
    assert.equal(result.ok, false, text);
    assert.equal(result.count, 0);
    assert.ok(result.error);
    unchanged();
  }
});

test('merge legacy records, preserve local metadata and round-trip a v1 backup', () => {
  const result = importProgressJson(JSON.stringify({ 1: { ...mastered, updatedAt: exportedAt }, 3: review }));
  assert.equal(result.ok, true);
  assert.equal(result.count, 1);
  const merged = { 1: mastered, 2: bookmark, 3: review };
  assert.deepEqual(loadProgress(), merged);
  const file = exportProgressJson();
  assert.equal(JSON.parse(file).version, 1);
  stored = null;
  assert.equal(importProgressJson(file).count, 3);
  assert.deepEqual(loadProgress(), merged);
  assert.equal(importProgressJson(file).count, 0);
  assert.equal(writes, 2);
  assert.equal(events, 2);
});

const conflictFile = JSON.stringify(backup({ 1: review, 3: mastered }));
test('no write before choice, including bookmark-only conflicts', () => {
  const result = importProgressJson(JSON.stringify({ 1: { ...mastered, bookmarked: true }, 3: mastered }));
  assert.deepEqual(result.conflict.ids, ['1']);
  unchanged();
});

for (const choice of ['local', 'backup']) {
  test('merge conflict with ' + choice + ' priority, keeping local-only records', () => {
    const pending = importProgressJson(conflictFile);
    assert.equal(pending.ok, false);
    unchanged();
    const result = importProgressJson(conflictFile, { choice, snapshot: pending.conflict.snapshot });
    assert.equal(result.ok, true);
    assert.equal(result.count, choice === 'local' ? 1 : 2);
    assert.deepEqual(loadProgress(), { 1: choice === 'local' ? mastered : review, 2: bookmark, 3: mastered });
    assert.equal(writes, 1);
    assert.equal(events, 1);
  });
}

test('stale choice cannot overwrite newer records', () => {
  const { conflict } = importProgressJson(conflictFile);
  const newer = stored = JSON.stringify({ 1: bookmark, 4: mastered });
  assert.equal(importProgressJson(conflictFile, { choice: 'backup', snapshot: conflict.snapshot }).ok, false);
  unchanged(newer);
});

test('unreadable or corrupt local data blocks imports, edits and exports', () => {
  for (const raw of ['{', '', '[]', '{"hello":"world"}', initial]) {
    stored = raw;
    if (raw === initial) localStorage.getItem = () => { throw new Error('denied'); };
    assert.equal(importProgressJson(JSON.stringify({ 3: review })).ok, false);
    assert.throws(() => setProblemStatusDirect(3, 'mastered'));
    assert.throws(() => exportProgressJson());
    unchanged(raw);
  }
});

test('failed storage writes do not report success or dispatch an event', () => {
  localStorage.setItem = () => { throw new Error('quota'); };
  const result = importProgressJson(JSON.stringify({ 3: review }));
  assert.equal(result.ok, false);
  assert.equal(result.count, 0);
  assert.throws(() => setProblemStatusDirect(1, 'review'));
  unchanged();
});
