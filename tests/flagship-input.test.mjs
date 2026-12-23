// Node 22.18+ — node --test tests/flagship-input.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateTrace1140, parsePilesInput1140, PRESETS_1140 } from '../src/lib/traces/trace1140.ts';
import { generateTrace2262 } from '../src/lib/traces/trace2262.ts';

test('#1140 rejects the entire input instead of filtering, truncating or substituting piles', () => {
  for (const text of [
    '1,1,1,1,1,1,1,100', '', '  ', ',', '1,', ',2', '1,,2', '1， ，2',
    '1,foo,2', '1,2foo', '1.5', '2e3', '0x10', '+2', '-1,2', '0,1', '1,10001',
  ]) {
    assert.deepEqual(parsePilesInput1140(text), [], text);
  }
});

test('#1140 does not generate steps for invalid direct calls', () => {
  for (const piles of [[], [1,1,1,1,1,1,1,100], [0], [-1], [10001], [1.5], [NaN], [Infinity]]) {
    assert.deepEqual(generateTrace1140(piles), [], String(piles));
  }
});

test('#1140 preserves all piles across presets, separators and valid limits', () => {
  const cases = [
    ...PRESETS_1140.map(({ piles }) => [piles.join(', '), piles]),
    ['  1，2  3 , 4\t5\n6 7 ', [1, 2, 3, 4, 5, 6, 7]],
    ['10000', [10000]],
  ];
  for (const [text, expected] of cases) {
    const piles = parsePilesInput1140(text);
    assert.deepEqual(piles, expected);
    const trace = generateTrace1140(piles);
    assert.ok(trace.length > 0);
    for (const step of trace) assert.deepEqual(step.visual.piles, expected);
  }
  assert.equal(generateTrace1140([1,1,1,1,1,1,1]).at(-1).debug.returnValue, '4');
});

test('#2262 rejects empty, mixed, non-lowercase or oversized text without rewriting', () => {
  for (const text of ['', ' ', 'aB1', 'Abc', '中文', 'a b', 'a\nb', 'a!', 'abc ', 'abcdefghij']) {
    assert.deepEqual(generateTrace2262(text), [], text);
  }
});

test('#2262 keeps valid strings unchanged through the return step', () => {
  for (const s of ['a', 'abbca', 'ababa', 'code', 'aaa', 'abcdefghi']) {
    const trace = generateTrace2262(s);
    assert.ok(trace.length > 0);
    for (const step of trace) assert.equal(step.visual.s, s);
  }
  assert.equal(generateTrace2262('abbca').at(-1).debug.returnValue, '28');
});
