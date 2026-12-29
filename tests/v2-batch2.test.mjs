// Node 22.18+ — node --test tests/v2-batch2.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { batch2Specs } from '../src/lib/v2/batches/batch2.ts';

const REQUIRED_LANGS = ['go', 'python', 'cpp', 'java'];
const SUPERSCRIPT_RE = /[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]/;
const HOME_LEAK_RE = /\/home\/river/;

const plan = JSON.parse(
  fs.readFileSync(new URL('../src/data/v2-migration-plan.json', import.meta.url), 'utf8')
);
const batch2Plan = plan.batches.find((b) => b.id === 'batch-2');
assert.ok(batch2Plan, 'batch-2 entry must exist in v2-migration-plan.json');
const EXPECTED_IDS = batch2Plan.problems.map((p) => p.id);

function assertNoSuperscriptsOrLeaks(label, text) {
  assert.ok(
    !SUPERSCRIPT_RE.test(text),
    `${label} contains raw unicode superscript: ${text}`
  );
  assert.ok(
    !HOME_LEAK_RE.test(text),
    `${label} contains local home path leak: ${text}`
  );
}

function isExecutableLine(line) {
  const t = line.trim();
  if (!t) return false;
  if (t === '{' || t === '}' || t === '};' || t === 'public:' || t === 'private:') return false;
  return true;
}

function hasNonEmptyVisualState(visual) {
  if (!visual || typeof visual !== 'object') return false;
  if (visual.engine === 'hash-lookup') {
    return Array.isArray(visual.props.nums) && visual.props.nums.length > 0;
  }
  const p = visual.props;
  return Boolean(
    (p.equationTex && p.equationTex.length > 0) ||
      (Array.isArray(p.sequence) && p.sequence.length > 0) ||
      (Array.isArray(p.bitRows) && p.bitRows.length > 0) ||
      (Array.isArray(p.cards) && p.cards.length > 0)
  );
}

test('batch2Specs covers exact 19 problem IDs from v2-migration-plan.json', () => {
  assert.equal(EXPECTED_IDS.length, 19, 'v2-migration-plan batch-2 must list 19 problems');
  const actualIds = Object.keys(batch2Specs)
    .map((k) => Number(k))
    .sort((a, b) => a - b);
  const expectedSorted = [...EXPECTED_IDS].sort((a, b) => a - b);

  assert.equal(actualIds.length, 19, 'batch2Specs must export exactly 19 problems');
  assert.deepEqual(actualIds, expectedSorted, 'batch2Specs IDs must match batch-2 manifest exactly');

  for (const item of batch2Plan.problems) {
    const spec = batch2Specs[item.id];
    assert.ok(spec, `Missing spec for #${item.id}`);
    assert.equal(spec.id, item.id, `Spec id mismatch for #${item.id}`);
    assert.equal(spec.engine, item.engine, `Engine mismatch for #${item.id}`);
  }
});

test('zero unicode superscripts or /home/river leaks in batch-2 source files and metadata', () => {
  const sourceFiles = [
    '../src/lib/v2/batches/batch2.ts',
    '../src/lib/v2/batches/batch2/shared.ts',
    '../src/lib/v2/batches/batch2/part1.ts',
    '../src/lib/v2/batches/batch2/part2.ts',
    '../src/lib/v2/batches/batch2/part3.ts',
    '../src/lib/v2/batches/batch2/part4.ts',
  ];
  for (const rel of sourceFiles) {
    const content = fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
    assert.ok(!HOME_LEAK_RE.test(content), `${rel} must not contain /home/river`);
  }

  for (const id of EXPECTED_IDS) {
    const spec = batch2Specs[id];
    assertNoSuperscriptsOrLeaks(`#${id} triggerCue`, spec.triggerCue);
    assertNoSuperscriptsOrLeaks(`#${id} summary`, spec.summary);
    assertNoSuperscriptsOrLeaks(`#${id} timeTex`, spec.timeTex);
    assertNoSuperscriptsOrLeaks(`#${id} spaceTex`, spec.spaceTex);
    assert.equal(spec.ladder.length, 3, `#${id} ladder must have exactly 3 steps`);
    assert.deepEqual(
      spec.ladder.map((s) => s.number),
      ['01', '02', '03'],
      `#${id} ladder numbers must be 01, 02, 03`
    );
    for (const step of spec.ladder) {
      assertNoSuperscriptsOrLeaks(`#${id} ladder ${step.number} tag`, step.tag);
      assertNoSuperscriptsOrLeaks(`#${id} ladder ${step.number} title`, step.title);
      assertNoSuperscriptsOrLeaks(`#${id} ladder ${step.number} lead`, step.lead);
      if (step.formula) assertNoSuperscriptsOrLeaks(`#${id} ladder ${step.number} formula`, step.formula);
      if (step.formulaCaption) {
        assertNoSuperscriptsOrLeaks(`#${id} ladder ${step.number} formulaCaption`, step.formulaCaption);
      }
      for (const b of step.bullets) {
        assertNoSuperscriptsOrLeaks(`#${id} ladder ${step.number} bullet`, b);
      }
    }
    for (const pf of spec.pitfalls) {
      assertNoSuperscriptsOrLeaks(`#${id} pitfall label`, pf.label);
      assertNoSuperscriptsOrLeaks(`#${id} pitfall detail`, pf.detail);
    }
    for (const c of spec.statement.constraints) {
      assertNoSuperscriptsOrLeaks(`#${id} constraint`, c);
    }
  }
});

for (const id of EXPECTED_IDS) {
  test(`batch-2 #${id}: 4-language alignment, executable lineMap, full lifecycle & verified presets`, () => {
    const spec = batch2Specs[id];
    assert.equal(spec.codeSpecs.length, 4, `#${id} must define 4 languages`);
    assert.equal(spec.codeSpecs[0].lang, 'go', `#${id} primary language must be go`);

    const langs = spec.codeSpecs.map((c) => c.lang);
    for (const lang of REQUIRED_LANGS) {
      assert.ok(langs.includes(lang), `#${id} missing language ${lang}`);
    }

    const baseKeys = Object.keys(spec.codeSpecs[0].lineMap).sort();
    for (const cs of spec.codeSpecs) {
      const lines = cs.code.split('\n');
      assert.deepEqual(
        Object.keys(cs.lineMap).sort(),
        baseKeys,
        `#${id} (${cs.lang}) lineMap keys must match Go`
      );
      for (const bp of cs.breakpoints) {
        assert.ok(
          bp >= 1 && bp <= lines.length,
          `#${id} (${cs.lang}) breakpoint ${bp} out of range 1..${lines.length}`
        );
        assert.ok(
          isExecutableLine(lines[bp - 1]),
          `#${id} (${cs.lang}) breakpoint ${bp} points to non-executable line "${lines[bp - 1]}"`
        );
      }
      for (const [key, lineNo] of Object.entries(cs.lineMap)) {
        assert.ok(
          lineNo >= 1 && lineNo <= lines.length,
          `#${id} (${cs.lang}) lineMap.${key}=${lineNo} out of range 1..${lines.length}`
        );
        assert.ok(
          isExecutableLine(lines[lineNo - 1]),
          `#${id} (${cs.lang}) lineMap.${key}=${lineNo} points to non-executable line "${lines[lineNo - 1]}"`
        );
      }
    }

    assert.ok(spec.presets.length >= 2, `#${id} must define >= 2 presets`);
    assert.ok(spec.inputFields.length >= 1, `#${id} must define >= 1 inputField`);

    for (const preset of spec.presets) {
      const frames = spec.generateTrace(preset.inputs);
      assert.ok(
        frames.length >= 2,
        `#${id} (${preset.label}) trace must have >= 2 steps, got ${frames.length}`
      );
      assert.equal(
        frames[0].debug.stage,
        'ENTRY',
        `#${id} (${preset.label}) first stage must be ENTRY`
      );
      const last = frames[frames.length - 1].debug;
      assert.equal(
        last.stage,
        'RETURN',
        `#${id} (${preset.label}) final stage must be RETURN`
      );
      assert.equal(
        last.returnValue,
        preset.expectedReturn,
        `#${id} (${preset.label}) returnValue mismatch`
      );

      for (let idx = 0; idx < frames.length; idx++) {
        const frame = frames[idx];
        assert.ok(
          hasNonEmptyVisualState(frame.visual),
          `#${id} (${preset.label}) step ${idx} must populate non-empty visual state`
        );
        assert.ok(
          frame.debug.caption.trim().length > 0,
          `#${id} (${preset.label}) step ${idx} caption must be non-empty`
        );
        for (const cs of spec.codeSpecs) {
          const lineNo = cs.lineMap[frame.debug.lineKey];
          assert.ok(
            typeof lineNo === 'number' && lineNo >= 1 && lineNo <= cs.code.split('\n').length,
            `#${id} (${preset.label}) step ${idx} lineKey="${frame.debug.lineKey}" invalid in ${cs.lang}`
          );
        }
      }
    }

    // Invalid input must safely return []
    const invalidInputs = Object.fromEntries(spec.inputFields.map((f) => [f.key, '###INVALID###']));
    assert.deepEqual(
      spec.generateTrace(invalidInputs),
      [],
      `#${id} must return [] on invalid inputs`
    );
  });
}

test('independent algorithmic oracle spot-checks on custom non-preset inputs', () => {
  // #202: 7 is happy (7 -> 49 -> 97 -> 130 -> 10 -> 1), 4 is unhappy
  const t202a = batch2Specs[202].generateTrace({ n: '7' });
  assert.equal(t202a.at(-1).debug.returnValue, 'true');
  const t202b = batch2Specs[202].generateTrace({ n: '4' });
  assert.equal(t202b.at(-1).debug.returnValue, 'false');

  // #454: no solution case
  const t454 = batch2Specs[454].generateTrace({ nums1: '1, 2', nums2: '3, 4', nums3: '5, 6', nums4: '7, 8' });
  assert.equal(t454.at(-1).debug.returnValue, '0');

  // #1520: all unique chars -> 5 single-char substrings
  const t1520 = batch2Specs[1520].generateTrace({ s: 'abcde' });
  assert.equal(t1520.at(-1).debug.returnValue, '["a", "b", "c", "d", "e"]');

  // #2301: empty mappings exact substring match
  const t2301 = batch2Specs[2301].generateTrace({ s: 'abcdef', sub: 'cde', mappings: '' });
  assert.equal(t2301.at(-1).debug.returnValue, 'true');

  // #2913: single element -> 1
  const t2913 = batch2Specs[2913].generateTrace({ nums: '42' });
  assert.equal(t2913.at(-1).debug.returnValue, '1');

  // #3471: k == n with 0s -> 0
  const t3471 = batch2Specs[3471].generateTrace({ nums: '0, 0', k: '2' });
  assert.equal(t3471.at(-1).debug.returnValue, '0');

  // #3551: 3-cycle [9, 10, 2] -> ds=[9, 1, 2], sorted=[10, 2, 9], 1 cycle of length 3 => 2 swaps
  const t3551 = batch2Specs[3551].generateTrace({ nums: '9, 10, 2' });
  assert.equal(t3551.at(-1).debug.returnValue, '2');

  // #3718: k=1 -> smallest missing positive integer
  const t3718 = batch2Specs[3718].generateTrace({ nums: '1, 2, 4', k: '1' });
  assert.equal(t3718.at(-1).debug.returnValue, '3');

  // #3720: single-char strictly greater vs impossible
  const t3720a = batch2Specs[3720].generateTrace({ s: 'z', target: 'a' });
  assert.equal(t3720a.at(-1).debug.returnValue, '"z"');
  const t3720b = batch2Specs[3720].generateTrace({ s: 'a', target: 'a' });
  assert.equal(t3720b.at(-1).debug.returnValue, '""');

  // #3842: single bulb toggled once
  const t3842 = batch2Specs[3842].generateTrace({ bulbs: '42' });
  assert.equal(t3842.at(-1).debug.returnValue, '[42]');
});
