// Node 22.18+ — node --test tests/v2-batch4.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { batch4Specs } from '../src/lib/v2/batches/batch4.ts';

const REQUIRED_LANGS = ['go', 'python', 'cpp', 'java'];
const FORBIDDEN_SUPERSCRIPTS = /[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]/;
const HOME_LEAK = /\/home\/river/i;

const plan = JSON.parse(
  fs.readFileSync(new URL('../src/data/v2-migration-plan.json', import.meta.url), 'utf8')
);
const batch4Plan = plan.batches.find((b) => b.id === 'batch-4');
assert.ok(batch4Plan, 'batch-4 must exist in v2-migration-plan.json');

function collectSpecTexts(spec) {
  const texts = [
    spec.archetype,
    spec.triggerCue,
    spec.summary,
    spec.timeTex,
    spec.spaceTex,
    spec.invalidMessage,
  ];
  for (const step of spec.ladder) {
    texts.push(step.tag, step.title, step.lead, ...(step.bullets ?? []));
    if (step.formula) texts.push(step.formula);
    if (step.formulaCaption) texts.push(step.formulaCaption);
  }
  for (const pf of spec.pitfalls) {
    texts.push(pf.label, pf.detail);
  }
  texts.push(...spec.statement.description, ...spec.statement.constraints);
  for (const ex of spec.statement.examples) {
    texts.push(ex.input, ex.output);
    if (ex.explanation) texts.push(ex.explanation);
  }
  return texts;
}

test('batch4Specs covers exact 20 problem IDs from v2-migration-plan.json', () => {
  const expectedIds = batch4Plan.problems.map((p) => p.id).sort((a, b) => a - b);
  const actualIds = Object.keys(batch4Specs)
    .map(Number)
    .sort((a, b) => a - b);

  assert.equal(expectedIds.length, 20, 'batch-4 plan must have 20 problems');
  assert.equal(actualIds.length, 20, 'batch4Specs must export exactly 20 specs');
  assert.deepEqual(actualIds, expectedIds, 'batch4Specs IDs must match batch-4 manifest exactly');

  for (const item of batch4Plan.problems) {
    const spec = batch4Specs[item.id];
    assert.ok(spec, `missing spec for #${item.id}`);
    assert.equal(spec.id, item.id, `spec.id mismatch for #${item.id}`);
    assert.equal(spec.engine, item.engine, `engine mismatch for #${item.id}`);
  }
});

for (const item of batch4Plan.problems) {
  test(`batch-4 #${item.id} (${item.title}): schema, 4-lang code alignment, visual trace & presets`, () => {
    const spec = batch4Specs[item.id];
    assert.ok(spec, `missing spec #${item.id}`);

    // 1. Ladder & text hygiene
    assert.equal(spec.ladder.length, 3, `#${item.id} ladder must have 3 steps`);
    assert.deepEqual(
      spec.ladder.map((s) => s.number),
      ['01', '02', '03'],
      `#${item.id} ladder numbers must be 01 -> 03`
    );
    assert.ok(spec.pitfalls.length >= 2, `#${item.id} should document pitfalls`);
    assert.ok(spec.statement.examples.length >= 2, `#${item.id} should include >= 2 examples`);

    for (const txt of collectSpecTexts(spec)) {
      assert.ok(
        !FORBIDDEN_SUPERSCRIPTS.test(txt),
        `#${item.id} contains raw unicode superscript in: ${txt}`
      );
      assert.ok(!HOME_LEAK.test(txt), `#${item.id} leaks /home/river in: ${txt}`);
    }

    // 2. 4-language code specs
    assert.equal(spec.codeSpecs.length, 4, `#${item.id} must have 4 languages`);
    assert.equal(spec.codeSpecs[0].lang, 'go', `#${item.id} default language must be go`);
    for (const lang of REQUIRED_LANGS) {
      assert.ok(
        spec.codeSpecs.some((c) => c.lang === lang),
        `#${item.id} missing language ${lang}`
      );
    }
    for (const codeSpec of spec.codeSpecs) {
      const lines = codeSpec.code.split('\n');
      assert.ok(codeSpec.breakpoints.length >= 1, `#${item.id} (${codeSpec.lang}) needs breakpoints`);
      for (const bp of codeSpec.breakpoints) {
        assert.ok(
          bp >= 1 && bp <= lines.length,
          `#${item.id} (${codeSpec.lang}) breakpoint ${bp} out of range 1..${lines.length}`
        );
      }
      for (const [key, lineNo] of Object.entries(codeSpec.lineMap)) {
        assert.ok(
          Number.isInteger(lineNo) && lineNo >= 1 && lineNo <= lines.length,
          `#${item.id} (${codeSpec.lang}) lineMap.${key}=${lineNo} out of range 1..${lines.length}`
        );
        assert.ok(
          lines[lineNo - 1].trim().length > 0,
          `#${item.id} (${codeSpec.lang}) lineMap.${key}=${lineNo} points to blank line`
        );
      }
    }

    // 3. Presets & Full-Lifecycle Trace Verification
    assert.ok(spec.presets.length >= 2, `#${item.id} must define >= 2 presets`);
    for (const preset of spec.presets) {
      const trace = spec.generateTrace(preset.inputs);
      assert.ok(trace.length >= 2, `#${item.id} (${preset.label}) trace must have >= 2 steps`);
      assert.equal(
        trace[0].debug.stage,
        'ENTRY',
        `#${item.id} (${preset.label}) first stage must be ENTRY`
      );
      const last = trace[trace.length - 1];
      assert.equal(
        last.debug.stage,
        'RETURN',
        `#${item.id} (${preset.label}) final stage must be RETURN`
      );
      assert.equal(
        last.debug.returnValue,
        preset.expectedReturn,
        `#${item.id} (${preset.label}) expected return ${preset.expectedReturn}, got ${last.debug.returnValue}`
      );
      assert.equal(
        last.visual?.props?.isReturn,
        true,
        `#${item.id} (${preset.label}) final visual frame must set isReturn=true`
      );

      for (let i = 0; i < trace.length; i++) {
        const frame = trace[i];
        assert.ok(frame.visual !== null, `#${item.id} (${preset.label}) step ${i} visual is null`);
        assert.equal(
          frame.visual.engine,
          spec.engine,
          `#${item.id} (${preset.label}) step ${i} visual engine mismatch`
        );
        const props = frame.visual.props;
        assert.ok(
          (props.sequence && props.sequence.length > 0) || (props.cards && props.cards.length > 0),
          `#${item.id} (${preset.label}) step ${i} visual payload must populate sequence or cards`
        );
        assert.ok(
          !FORBIDDEN_SUPERSCRIPTS.test(frame.debug.caption),
          `#${item.id} (${preset.label}) step ${i} caption contains unicode superscript`
        );
        assert.ok(
          !HOME_LEAK.test(frame.debug.caption),
          `#${item.id} (${preset.label}) step ${i} caption leaks /home/river`
        );

        const key = frame.debug.lineKey;
        for (const codeSpec of spec.codeSpecs) {
          const lineNo = codeSpec.lineMap[key];
          const totalLines = codeSpec.code.split('\n').length;
          assert.ok(
            typeof lineNo === 'number' && lineNo >= 1 && lineNo <= totalLines,
            `#${item.id} (${preset.label}) step ${i} lineKey="${key}" invalid in ${codeSpec.lang}`
          );
        }
      }
    }

    // 4. Invalid inputs fail gracefully with empty trace
    const emptyInputs = Object.fromEntries(spec.inputFields.map((f) => [f.key, '']));
    assert.deepEqual(
      spec.generateTrace(emptyInputs),
      [],
      `#${item.id} empty input should return []`
    );
  });
}

test('batch-4 additional algorithmic edge cases return exact LeetCode answers', () => {
  const extraCases = [
    { id: 3105, inputs: { nums: '7' }, expected: '1' },
    { id: 3105, inputs: { nums: '1,2,3,2,1' }, expected: '3' },
    { id: 3302, inputs: { word1: 'abc', word2: 'ab' }, expected: '[0, 1]' },
    { id: 3303, inputs: { s: 'dde', pattern: 'd' }, expected: '0' },
    { id: 3499, inputs: { s: '01010' }, expected: '4' },
    { id: 3734, inputs: { s: 'baba', target: 'bbaa' }, expected: '""' },
    { id: 3738, inputs: { nums: '9' }, expected: '1' },
    { id: 3863, inputs: { s: 'abc' }, expected: '0' },
    { id: 3863, inputs: { s: 'cba' }, expected: '3' },
    { id: 3884, inputs: { s: 'a' }, expected: '0' },
    { id: 3886, inputs: { nums: '1,3,2' }, expected: '0' },
    { id: 3942, inputs: { nums: '0' }, expected: '0' },
    { id: 3942, inputs: { nums: '1,0' }, expected: '1' },
    { id: 3942, inputs: { nums: '1,2,3,4,0' }, expected: '3' },
    { id: 3964, inputs: { lights: '0' }, expected: '1' },
    { id: 3983, inputs: { s: 'abc', t: 'ab' }, expected: 'false' },
  ];

  for (const tc of extraCases) {
    const trace = batch4Specs[tc.id].generateTrace(tc.inputs);
    assert.ok(trace.length >= 2, `extra case #${tc.id} produced empty trace`);
    const last = trace[trace.length - 1];
    assert.equal(last.debug.stage, 'RETURN');
    assert.equal(last.debug.returnValue, tc.expected, `extra case #${tc.id} mismatch`);
  }
});
