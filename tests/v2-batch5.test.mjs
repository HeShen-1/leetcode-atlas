// Node 22.18+ — node --test tests/v2-batch5.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { batch5Specs } from '../src/lib/v2/batches/batch5.ts';

const REQUIRED_LANGS = ['go', 'python', 'cpp', 'java'];
const UNICODE_SUPERSCRIPT_RE = /[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]/;
const LEAK_RE = new RegExp(['', 'home', 'river'].join('/'));

const plan = JSON.parse(
  fs.readFileSync(new URL('../src/data/v2-migration-plan.json', import.meta.url), 'utf8')
);
const batch5Plan = plan.batches.find((b) => b.id === 'batch-5');
assert.ok(batch5Plan, 'batch-5 must exist in v2-migration-plan.json');

test('batch5Specs matches all 19 problem IDs and engines from v2-migration-plan.json', () => {
  const expectedIds = batch5Plan.problems.map((p) => p.id).sort((a, b) => a - b);
  const actualIds = Object.keys(batch5Specs)
    .map((k) => Number(k))
    .sort((a, b) => a - b);

  assert.equal(expectedIds.length, 19, 'batch-5 plan must contain 19 problems');
  assert.equal(actualIds.length, 19, 'batch5Specs must contain 19 problems');
  assert.deepEqual(actualIds, expectedIds, 'batch5Specs IDs must exactly match batch-5 plan');

  for (const item of batch5Plan.problems) {
    const spec = batch5Specs[item.id];
    assert.ok(spec, `Missing spec for #${item.id}`);
    assert.equal(spec.id, item.id, `Spec id field mismatch on #${item.id}`);
    assert.equal(spec.engine, item.engine, `Engine mismatch on #${item.id}`);
  }
});

function collectPedagogyStrings(spec) {
  const texts = [
    spec.archetype,
    spec.triggerCue,
    spec.summary,
    spec.timeTex,
    spec.spaceTex,
    spec.invalidMessage,
    ...spec.statement.description,
    ...spec.statement.constraints,
    ...spec.statement.examples.flatMap((e) => [e.input, e.output, e.explanation ?? '']),
    ...spec.pitfalls.flatMap((p) => [p.label, p.detail]),
    ...spec.ladder.flatMap((s) => [
      s.tag,
      s.title,
      s.lead,
      s.formula ?? '',
      s.formulaCaption ?? '',
      ...s.bullets,
    ]),
  ];
  return texts;
}

for (const item of batch5Plan.problems) {
  test(`batch-5 #${item.id} (${item.title}): pedagogy, 4-lang code alignment, presets & visual trace`, () => {
    const spec = batch5Specs[item.id];
    assert.ok(spec, `Missing spec for #${item.id}`);

    // 1. Pedagogy quality: no unicode superscripts, no local home path leaks, crisp 01->03 ladder
    assert.equal(spec.ladder.length, 3, `#${item.id} must have 3 ladder steps`);
    assert.deepEqual(
      spec.ladder.map((s) => s.number),
      ['01', '02', '03'],
      `#${item.id} ladder numbers must be 01, 02, 03`
    );
    assert.ok(spec.triggerCue.trim().length >= 15, `#${item.id} triggerCue too short`);
    for (const txt of collectPedagogyStrings(spec)) {
      assert.ok(
        !UNICODE_SUPERSCRIPT_RE.test(txt),
        `#${item.id} contains raw unicode superscript in: ${txt}`
      );
      assert.ok(!LEAK_RE.test(txt), `#${item.id} contains local path leak in: ${txt}`);
    }

    // 2. 4-language code specs with Go primary and valid 1-based breakpoints & lineMap
    assert.equal(spec.codeSpecs.length, 4, `#${item.id} must define 4 languages`);
    assert.equal(spec.codeSpecs[0].lang, 'go', `#${item.id} first language must be go`);
    const langs = spec.codeSpecs.map((c) => c.lang);
    for (const lang of REQUIRED_LANGS) {
      assert.ok(langs.includes(lang), `#${item.id} missing language ${lang}`);
    }
    for (const cs of spec.codeSpecs) {
      const totalLines = cs.code.split('\n').length;
      assert.ok(totalLines >= 5, `#${item.id} (${cs.lang}) code too short`);
      for (const bp of cs.breakpoints) {
        assert.ok(
          bp >= 1 && bp <= totalLines,
          `#${item.id} (${cs.lang}) breakpoint ${bp} out of range 1..${totalLines}`
        );
      }
      for (const [key, lineNo] of Object.entries(cs.lineMap)) {
        assert.ok(
          lineNo >= 1 && lineNo <= totalLines,
          `#${item.id} (${cs.lang}) lineMap.${key}=${lineNo} out of range 1..${totalLines}`
        );
      }
    }

    // 3. Presets & Full-Lifecycle Trace verification
    assert.ok(spec.presets.length >= 2, `#${item.id} must define >= 2 presets`);
    for (const preset of spec.presets) {
      const steps = spec.generateTrace(preset.inputs);
      assert.ok(
        steps.length >= 3,
        `#${item.id} (${preset.label}) must produce >= 3 trace frames, got ${steps.length}`
      );
      assert.equal(
        steps[0].debug.stage,
        'ENTRY',
        `#${item.id} (${preset.label}) first stage must be ENTRY`
      );
      const last = steps[steps.length - 1].debug;
      assert.equal(
        last.stage,
        'RETURN',
        `#${item.id} (${preset.label}) final stage must be RETURN`
      );
      assert.equal(
        last.returnValue,
        preset.expectedReturn,
        `#${item.id} (${preset.label}) returnValue mismatch`
      );

      for (let i = 0; i < steps.length; i++) {
        const frame = steps[i];
        assert.ok(
          !UNICODE_SUPERSCRIPT_RE.test(frame.debug.caption),
          `#${item.id} (${preset.label}) step ${i} caption has unicode superscript`
        );
        assert.ok(
          !LEAK_RE.test(frame.debug.caption),
          `#${item.id} (${preset.label}) step ${i} caption leaks local path`
        );

        // Verify lineKey in all 4 languages
        for (const cs of spec.codeSpecs) {
          const lineNo = cs.lineMap[frame.debug.lineKey];
          const totalLines = cs.code.split('\n').length;
          assert.ok(
            typeof lineNo === 'number' && lineNo >= 1 && lineNo <= totalLines,
            `#${item.id} (${preset.label}) step ${i} lineKey="${frame.debug.lineKey}" invalid in ${cs.lang}`
          );
        }

        // Verify non-empty engine visual payload
        assert.ok(frame.visual !== null, `#${item.id} (${preset.label}) step ${i} visual is null`);
        assert.equal(
          frame.visual.engine,
          spec.engine,
          `#${item.id} (${preset.label}) step ${i} visual engine mismatch`
        );
        if (frame.visual.engine === 'binary-search') {
          const p = frame.visual.props;
          assert.ok(p.nums.length > 0, `#${item.id} step ${i} binary-search nums empty`);
          if (p.mid !== null) {
            assert.ok(
              p.mid >= 0 && p.mid < p.nums.length,
              `#${item.id} step ${i} mid=${p.mid} out of bounds 0..${p.nums.length - 1}`
            );
          }
          if (p.foundIdx !== null) {
            assert.ok(
              p.foundIdx >= 0 && p.foundIdx < p.nums.length,
              `#${item.id} step ${i} foundIdx=${p.foundIdx} out of bounds`
            );
          }
        } else if (frame.visual.engine === 'tree-heap') {
          const p = frame.visual.props;
          assert.ok(p.nodes.length > 0, `#${item.id} step ${i} tree-heap nodes empty`);
          const idSet = new Set(p.nodes.map((nd) => nd.id));
          assert.equal(idSet.size, p.nodes.length, `#${item.id} step ${i} duplicate node ids`);
          for (const nd of p.nodes) {
            if (nd.parentId) {
              assert.ok(
                idSet.has(nd.parentId),
                `#${item.id} step ${i} dangling parentId="${nd.parentId}"`
              );
            }
          }
        }
      }
    }

    // 4. Invalid inputs fail gracefully by returning []
    const badInputs = Object.fromEntries(spec.inputFields.map((f) => [f.key, '@@@']));
    assert.deepEqual(
      spec.generateTrace(badInputs),
      [],
      `#${item.id} invalid input should return []`
    );
  });
}

test('dynamic non-preset inputs compute exact LeetCode answers', () => {
  // #1201: n=10, a=2, b=3, c=5 -> 2,3,4,5,6,8,9,10,12,14 -> 14
  const t1201 = batch5Specs[1201].generateTrace({ n: '10', a: '2', b: '3', c: '5' });
  assert.equal(t1201[t1201.length - 1].debug.returnValue, '14');

  // #2333: diffs=[5,5], k=3 -> [4,3] -> 16+9 = 25
  const t2333 = batch5Specs[2333].generateTrace({ nums1: '10, 10', nums2: '5, 5', k1: '2', k2: '1' });
  assert.equal(t2333[t2333.length - 1].debug.returnValue, '25');

  // #3116: coins=[4,6], k=5 -> 4,6,8,12,16 -> 16
  const t3116 = batch5Specs[3116].generateTrace({ coins: '4, 6', k: '5' });
  assert.equal(t3116[t3116.length - 1].debug.returnValue, '16');

  // #1569: [3,1,2,5,4,6] -> root 3, L=[1,2] (1), R=[5,4,6] (C(2,1)=2) -> C(5,2)*1*2 - 1 = 19
  const t1569 = batch5Specs[1569].generateTrace({ nums: '3, 1, 2, 5, 4, 6' });
  assert.equal(t1569[t1569.length - 1].debug.returnValue, '19');

  // #2916: [1, 1, 2] -> [1]:1, [1]:1, [1,1]:1, [2]:1, [1,2]:2, [1,1,2]:2 -> 1+1+1+1+4+4 = 12
  const t2916 = batch5Specs[2916].generateTrace({ nums: '1, 1, 2' });
  assert.equal(t2916[t2916.length - 1].debug.returnValue, '12');

  // #3947: [[1,5],[1,3]], budget=8 -> pMin=3, 2*pMin=6; buy 1 of #1(p=3,g=1 -> rem=5), buy 1 of #0(p=5,g=1 -> rem=0) -> 4
  const t3947 = batch5Specs[3947].generateTrace({ items: '[1,5],[1,3]', budget: '8' });
  assert.equal(t3947[t3947.length - 1].debug.returnValue, '4');
});
