// Node 22.18+ — node --test tests/v2-batch8.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { batch8Specs } from '../src/lib/v2/batches/batch8.ts';

const REQUIRED_LANGS = ['go', 'python', 'cpp', 'java'];
const SUPERSCRIPT_RE = /[\u2070\u00b9\u00b2\u00b3\u2074-\u2079\u207f]/;
const LEAK_NEEDLE = ['', 'home', 'river'].join('/');

const plan = JSON.parse(
  fs.readFileSync(new URL('../src/data/v2-migration-plan.json', import.meta.url), 'utf8')
);
const batch8Plan = plan.batches.find((b) => b.id === 'batch-8');
assert.ok(batch8Plan, 'batch-8 must exist in v2-migration-plan.json');

const plannedIds = batch8Plan.problems.map((p) => p.id);
const specEntries = Object.values(batch8Specs).sort((a, b) => a.id - b.id);

function assertNoForbiddenText(problemId, fieldName, text) {
  assert.ok(
    !SUPERSCRIPT_RE.test(text),
    `#${problemId} ${fieldName} contains raw unicode superscript: ${text}`
  );
  assert.ok(
    !text.toLowerCase().includes(LEAK_NEEDLE),
    `#${problemId} ${fieldName} leaks local home path: ${text}`
  );
}

function assertVisualPopulated(problemId, label, stepIdx, visual) {
  assert.ok(visual !== null && visual !== undefined, `#${problemId} (${label}) step ${stepIdx} visual is null`);
  assert.equal(visual.engine, 'math-state', `#${problemId} (${label}) step ${stepIdx} engine must be math-state`);
  const p = visual.props;
  const hasContent =
    Boolean(p.equationTex && p.equationTex.trim().length > 0) ||
    (Array.isArray(p.bitRows) && p.bitRows.length > 0) ||
    (Array.isArray(p.sequence) && p.sequence.length > 0) ||
    (Array.isArray(p.cards) && p.cards.length > 0);
  assert.ok(hasContent, `#${problemId} (${label}) step ${stepIdx} math-state visual has no content`);
}

function assertCodeSpecs(problemId, codeSpecs) {
  assert.equal(codeSpecs.length, 4, `#${problemId} must define 4 languages`);
  assert.equal(codeSpecs[0].lang, 'go', `#${problemId} default first language must be go`);
  const langs = codeSpecs.map((s) => s.lang);
  for (const lang of REQUIRED_LANGS) {
    assert.ok(langs.includes(lang), `#${problemId} missing language ${lang}`);
  }
  for (const cs of codeSpecs) {
    const lines = cs.code.split('\n');
    const totalLines = lines.length;
    assert.ok(cs.breakpoints.length >= 1, `#${problemId} (${cs.lang}) must define breakpoints`);
    for (const bp of cs.breakpoints) {
      assert.ok(
        bp >= 1 && bp <= totalLines,
        `#${problemId} (${cs.lang}) breakpoint ${bp} out of range 1..${totalLines}`
      );
    }
    for (const [key, lineNo] of Object.entries(cs.lineMap)) {
      assert.ok(
        typeof lineNo === 'number' && lineNo >= 1 && lineNo <= totalLines,
        `#${problemId} (${cs.lang}) lineMap.${key}=${lineNo} out of range 1..${totalLines}`
      );
      const lineText = lines[lineNo - 1].trim();
      assert.ok(
        lineText.length > 0 && lineText !== '}' && lineText !== '};',
        `#${problemId} (${cs.lang}) lineMap.${key}=${lineNo} points to non-statement line "${lineText}"`
      );
    }
  }
}

function assertTraceLifecycle(problemId, label, codeSpecs, frames, expectedReturn) {
  assert.ok(frames.length >= 2, `#${problemId} (${label}) trace must have >= 2 steps`);
  assert.equal(
    frames[0].debug.stage,
    'ENTRY',
    `#${problemId} (${label}) first stage must be ENTRY`
  );
  const lastFrame = frames[frames.length - 1];
  assert.equal(
    lastFrame.debug.stage,
    'RETURN',
    `#${problemId} (${label}) last stage must be RETURN`
  );
  assert.equal(
    lastFrame.debug.returnValue,
    expectedReturn,
    `#${problemId} (${label}) returnValue mismatch`
  );
  assert.equal(
    lastFrame.visual?.props?.isReturn,
    true,
    `#${problemId} (${label}) final visual frame must set isReturn: true`
  );

  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    assertVisualPopulated(problemId, label, i, f.visual);
    assertNoForbiddenText(problemId, `trace[${i}].caption`, f.debug.caption);
    const key = f.debug.lineKey;
    for (const cs of codeSpecs) {
      const lineNo = cs.lineMap[key];
      const totalLines = cs.code.split('\n').length;
      assert.ok(
        typeof lineNo === 'number' && lineNo >= 1 && lineNo <= totalLines,
        `#${problemId} (${label}) step ${i} lineKey="${key}" invalid in ${cs.lang}`
      );
    }
  }
}

test('batch-8 manifest coverage: exact 22/22 problems present with matching engine', () => {
  assert.equal(plannedIds.length, 22, 'plan batch-8 must list 22 problems');
  assert.equal(specEntries.length, 22, 'batch8Specs must export exactly 22 problems');
  for (const item of batch8Plan.problems) {
    const spec = batch8Specs[item.id];
    assert.ok(spec, `missing spec for batch-8 problem #${item.id} (${item.title})`);
    assert.equal(spec.id, item.id, `spec.id mismatch for #${item.id}`);
    assert.equal(spec.engine, item.engine, `spec.engine mismatch for #${item.id}`);
  }
});

for (const item of batch8Plan.problems) {
  test(`batch-8 #${item.id} (${item.title}): schema, ladder, 4-lang code, and presets`, () => {
    const spec = batch8Specs[item.id];
    assert.ok(spec, `missing spec #${item.id}`);

    // Trigger cue & summary quality
    assert.ok(spec.triggerCue.trim().length >= 10, `#${item.id} triggerCue too short`);
    assertNoForbiddenText(item.id, 'triggerCue', spec.triggerCue);
    assertNoForbiddenText(item.id, 'summary', spec.summary);
    assertNoForbiddenText(item.id, 'timeTex', spec.timeTex);
    assertNoForbiddenText(item.id, 'spaceTex', spec.spaceTex);

    // 01 -> 03 Ladder
    assert.equal(spec.ladder.length, 3, `#${item.id} ladder must have 3 steps`);
    assert.deepEqual(
      spec.ladder.map((s) => s.number),
      ['01', '02', '03'],
      `#${item.id} ladder numbers must be 01, 02, 03`
    );
    assert.deepEqual(
      spec.ladder.map((s) => s.tag),
      ['暴力直觉', '定位瓶颈', '核心洞察'],
      `#${item.id} ladder tags must follow 暴力直觉 -> 定位瓶颈 -> 核心洞察`
    );
    for (const step of spec.ladder) {
      assertNoForbiddenText(item.id, `ladder[${step.number}].title`, step.title);
      assertNoForbiddenText(item.id, `ladder[${step.number}].lead`, step.lead);
      for (const b of step.bullets) {
        assertNoForbiddenText(item.id, `ladder[${step.number}].bullet`, b);
      }
      if (step.formula) assertNoForbiddenText(item.id, `ladder[${step.number}].formula`, step.formula);
      if (step.formulaCaption) {
        assertNoForbiddenText(item.id, `ladder[${step.number}].formulaCaption`, step.formulaCaption);
      }
    }

    for (const p of spec.pitfalls) {
      assertNoForbiddenText(item.id, 'pitfall.label', p.label);
      assertNoForbiddenText(item.id, 'pitfall.detail', p.detail);
    }

    // 4-language code specs
    assertCodeSpecs(item.id, spec.codeSpecs);

    // Presets & full-lifecycle traces
    assert.ok(spec.presets.length >= 2, `#${item.id} must define >= 2 presets`);
    assert.ok(spec.inputFields.length >= 1, `#${item.id} must define >= 1 input field`);
    for (const preset of spec.presets) {
      const frames = spec.generateTrace(preset.inputs);
      assertTraceLifecycle(item.id, preset.label, spec.codeSpecs, frames, preset.expectedReturn);
    }

    // Invalid input safely returns empty trace (triggers invalidMessage banner)
    const emptyInputs = Object.fromEntries(spec.inputFields.map((f) => [f.key, '@@@invalid@@@']));
    const invalidTrace = spec.generateTrace(emptyInputs);
    assert.equal(invalidTrace.length, 0, `#${item.id} invalid input should return empty trace`);
  });
}

test('batch-8 algorithmic edge cases cross-check', () => {
  // #672 presses=0 -> 1; n=3, presses=3 -> 8
  assert.equal(batch8Specs[672].generateTrace({ n: '3', presses: '0' }).at(-1).debug.returnValue, '1');
  assert.equal(batch8Specs[672].generateTrace({ n: '3', presses: '3' }).at(-1).debug.returnValue, '8');

  // #3348 length overflow: num="99", t=2 -> "112"
  assert.equal(batch8Specs[3348].generateTrace({ num: '99', t: '2' }).at(-1).debug.returnValue, '"112"');
  // #3348 num containing zero: num="10", t=6 -> "16"
  assert.equal(batch8Specs[3348].generateTrace({ num: '10', t: '6' }).at(-1).debug.returnValue, '"16"');

  // #3644 already sorted permutation -> 0
  assert.equal(batch8Specs[3644].generateTrace({ nums: '0,1,2,3' }).at(-1).debug.returnValue, '0');

  // #3789 64-bit overflow guard: 10^9 * 10^6 = 10^15
  assert.equal(
    batch8Specs[3789].generateTrace({ costs: '1000000,1000000,1000000', needs: '1000000000,1000000000' }).at(-1).debug.returnValue,
    '1000000000000000'
  );

  // #3871 upper bound 10^15 -> 3998998998999005
  assert.equal(
    batch8Specs[3871].generateTrace({ n: '1000000000000000' }).at(-1).debug.returnValue,
    '3998998998999005'
  );

  // #3894 boundary values: 0 -> Green, 29 -> Invalid, 31 -> Red, 90 -> Red, 91 -> Invalid
  assert.equal(batch8Specs[3894].generateTrace({ timer: '0' }).at(-1).debug.returnValue, '"Green"');
  assert.equal(batch8Specs[3894].generateTrace({ timer: '29' }).at(-1).debug.returnValue, '"Invalid"');
  assert.equal(batch8Specs[3894].generateTrace({ timer: '31' }).at(-1).debug.returnValue, '"Red"');
  assert.equal(batch8Specs[3894].generateTrace({ timer: '90' }).at(-1).debug.returnValue, '"Red"');
  assert.equal(batch8Specs[3894].generateTrace({ timer: '91' }).at(-1).debug.returnValue, '"Invalid"');
});
