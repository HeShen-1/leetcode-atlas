// Node 22.18+ — node --test tests/v2-batch1.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { batch1Specs } from '../src/lib/v2/batches/batch1.ts';

const REQUIRED_LANGS = ['go', 'python', 'cpp', 'java'];
const UNICODE_SUPER_RE = /[⁰¹²³⁴⁵⁶⁷⁸⁹]/;
const LOCAL_HOME_PREFIX = '/' + 'home/' + 'river';

const plan = JSON.parse(
  fs.readFileSync(new URL('../src/data/v2-migration-plan.json', import.meta.url), 'utf8')
);
const batch1Plan = plan.batches.find((b) => b.id === 'batch-1');
assert.ok(batch1Plan, 'batch-1 entry must exist in v2-migration-plan.json');

function collectSpecTexts(spec) {
  const texts = [spec.archetype, spec.triggerCue, spec.summary, spec.invalidMessage];
  for (const step of spec.ladder) {
    texts.push(step.tag, step.title, step.lead, ...step.bullets);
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

function assertVisualState(problemId, engine, visual, stepIdx) {
  assert.ok(visual !== null, `#${problemId} step ${stepIdx} visual must not be null`);
  assert.equal(visual.engine, engine, `#${problemId} step ${stepIdx} visual.engine mismatch`);
  if (engine === 'stack') {
    assert.ok(typeof visual.props.s === 'string' && visual.props.s.length > 0, `#${problemId} stack s empty`);
    assert.ok(Array.isArray(visual.props.stack), `#${problemId} stack array missing`);
  } else if (engine === 'monotonic-stack') {
    assert.ok(Array.isArray(visual.props.nums) && visual.props.nums.length > 0, `#${problemId} monotonic-stack nums empty`);
    assert.ok(Array.isArray(visual.props.stack), `#${problemId} monotonic-stack stack missing`);
  } else if (engine === 'sliding-window') {
    assert.ok(Array.isArray(visual.props.items) && visual.props.items.length > 0, `#${problemId} sliding-window items empty`);
    assert.equal(typeof visual.props.left, 'number');
    assert.equal(typeof visual.props.right, 'number');
  } else {
    assert.fail(`Unexpected batch-1 engine: ${engine}`);
  }
}

test('batch1Specs matches all 20 batch-1 problem IDs and assigned engines in v2-migration-plan.json', () => {
  const specIds = Object.keys(batch1Specs)
    .map(Number)
    .sort((a, b) => a - b);
  const planIds = batch1Plan.problems.map((p) => p.id).sort((a, b) => a - b);

  assert.equal(specIds.length, 20, 'batch1Specs must contain exactly 20 problems');
  assert.deepEqual(specIds, planIds, 'batch1Specs IDs must exactly match batch-1 plan IDs');

  for (const item of batch1Plan.problems) {
    const spec = batch1Specs[item.id];
    assert.ok(spec, `Missing spec for #${item.id}`);
    assert.equal(spec.id, item.id, `Spec id property mismatch for #${item.id}`);
    assert.equal(spec.engine, item.engine, `#${item.id} engine must match migration plan (${item.engine})`);
  }
});

for (const item of batch1Plan.problems) {
  test(`batch-1 #${item.id} (${item.title}): schema, 4-lang lineMap, Entry->Return traces, presets, hygiene`, () => {
    const spec = batch1Specs[item.id];
    assert.ok(spec, `Spec #${item.id} missing`);

    // 1. Ladder & text hygiene (zero unicode superscripts, zero local home leaks)
    assert.equal(spec.ladder.length, 3, `#${item.id} ladder must have 3 steps`);
    assert.deepEqual(
      spec.ladder.map((s) => s.number),
      ['01', '02', '03'],
      `#${item.id} ladder numbering must be 01, 02, 03`
    );
    assert.ok(spec.pitfalls.length >= 2, `#${item.id} must define >= 2 pitfalls`);
    assert.ok(spec.statement.description.length >= 1, `#${item.id} statement description missing`);
    assert.ok(spec.statement.examples.length >= 2, `#${item.id} statement examples missing`);
    assert.ok(spec.statement.constraints.length >= 1, `#${item.id} statement constraints missing`);

    for (const text of collectSpecTexts(spec)) {
      assert.ok(
        !UNICODE_SUPER_RE.test(text),
        `#${item.id} contains raw unicode superscript in: ${text}`
      );
      assert.ok(
        !text.includes(LOCAL_HOME_PREFIX),
        `#${item.id} leaks local home path in: ${text}`
      );
    }

    // 2. 4-language codeSpecs & valid 1-based line numbers
    assert.equal(spec.codeSpecs.length, 4, `#${item.id} must define 4 languages`);
    assert.equal(spec.codeSpecs[0].lang, 'go', `#${item.id} default first language must be go`);
    const langs = spec.codeSpecs.map((c) => c.lang);
    for (const req of REQUIRED_LANGS) {
      assert.ok(langs.includes(req), `#${item.id} missing language ${req}`);
    }
    for (const codeSpec of spec.codeSpecs) {
      const lines = codeSpec.code.split('\n');
      for (const bp of codeSpec.breakpoints) {
        assert.ok(
          bp >= 1 && bp <= lines.length,
          `#${item.id} (${codeSpec.lang}) breakpoint ${bp} out of 1..${lines.length}`
        );
      }
      for (const [key, lineNo] of Object.entries(codeSpec.lineMap)) {
        assert.ok(
          Number.isInteger(lineNo) && lineNo >= 1 && lineNo <= lines.length,
          `#${item.id} (${codeSpec.lang}) lineMap.${key}=${lineNo} out of 1..${lines.length}`
        );
        assert.ok(
          lines[lineNo - 1].trim().length > 0,
          `#${item.id} (${codeSpec.lang}) lineMap.${key}=${lineNo} points to blank line`
        );
      }
    }

    // 3. Presets & full lifecycle Entry -> Return trace verification
    assert.ok(spec.presets.length >= 2, `#${item.id} must define >= 2 presets`);
    for (const preset of spec.presets) {
      const trace = spec.generateTrace(preset.inputs);
      assert.ok(trace.length >= 2, `#${item.id} (${preset.label}) trace too short`);
      assert.equal(
        trace[0].debug.stage,
        'ENTRY',
        `#${item.id} (${preset.label}) first stage must be ENTRY`
      );
      const last = trace[trace.length - 1];
      assert.equal(
        last.debug.stage,
        'RETURN',
        `#${item.id} (${preset.label}) last stage must be RETURN`
      );
      assert.equal(
        last.debug.returnValue,
        preset.expectedReturn,
        `#${item.id} (${preset.label}) returnValue mismatch`
      );

      for (let idx = 0; idx < trace.length; idx++) {
        const frame = trace[idx];
        assertVisualState(item.id, spec.engine, frame.visual, idx);
        assert.ok(frame.debug.caption.trim().length > 0, `#${item.id} step ${idx} caption empty`);
        assert.ok(
          !UNICODE_SUPER_RE.test(frame.debug.caption),
          `#${item.id} step ${idx} caption has unicode superscript: ${frame.debug.caption}`
        );
        assert.ok(
          !frame.debug.caption.includes(LOCAL_HOME_PREFIX),
          `#${item.id} step ${idx} caption leaks local home path`
        );
        for (const codeSpec of spec.codeSpecs) {
          const lineNo = codeSpec.lineMap[frame.debug.lineKey];
          const totalLines = codeSpec.code.split('\n').length;
          assert.ok(
            typeof lineNo === 'number' && lineNo >= 1 && lineNo <= totalLines,
            `#${item.id} (${preset.label}) step ${idx} lineKey="${frame.debug.lineKey}" missing/invalid in ${codeSpec.lang}`
          );
        }
      }
    }

    // 4. Invalid input fails gracefully with visual === null
    const badInputs = Object.fromEntries(spec.inputFields.map((f) => [f.key, '@@@INVALID@@@']));
    const badTrace = spec.generateTrace(badInputs);
    assert.ok(badTrace.length === 1 && badTrace[0].visual === null, `#${item.id} invalid input must return visual: null`);
  });
}

test('batch-1 additional algorithmic edge cases return exact LeetCode answers', () => {
  const extraCases = [
    { id: 20, inputs: { s: ']' }, expected: 'false' },
    { id: 20, inputs: { s: '((' }, expected: 'false' },
    { id: 301, inputs: { s: '(((k))' }, expected: '["((k))"]' },
    { id: 678, inputs: { s: '*)' }, expected: 'true' },
    { id: 678, inputs: { s: '(((*' }, expected: 'false' },
    { id: 856, inputs: { s: '()()' }, expected: '2' },
    { id: 921, inputs: { s: '()' }, expected: '0' },
    { id: 1021, inputs: { s: '()' }, expected: '""' },
    { id: 1111, inputs: { seq: '()' }, expected: '[0, 0]' },
    { id: 1541, inputs: { s: '()(' }, expected: '3' },
    { id: 1541, inputs: { s: ')))))))' }, expected: '5' },
    { id: 1614, inputs: { s: '()()()' }, expected: '1' },
    { id: 3561, inputs: { s: 'za' }, expected: '""' },
    { id: 3420, inputs: { nums: '1, 2, 3, 4', k: '0' }, expected: '10' },
    { id: 395, inputs: { s: 'ababacb', k: '3' }, expected: '0' },
    { id: 1477, inputs: { arr: '7, 3, 4, 7', target: '7' }, expected: '2' },
    { id: 2747, inputs: { n: '2', logs: '1:5, 1:5', x: '2', queries: '5, 8' }, expected: '[1, 2]' },
    { id: 2904, inputs: { s: '110011', k: '2' }, expected: '"11"' },
    { id: 2958, inputs: { nums: '1, 2, 3', k: '5' }, expected: '3' },
    { id: 3090, inputs: { s: 'aabbcc' }, expected: '6' },
    { id: 3364, inputs: { nums: '5, -5', l: '2', r: '2' }, expected: '-1' },
    { id: 3411, inputs: { nums: '1, 2, 3, 1, 4, 5, 1' }, expected: '5' },
  ];

  for (const tc of extraCases) {
    const spec = batch1Specs[tc.id];
    const trace = spec.generateTrace(tc.inputs);
    const last = trace[trace.length - 1];
    assert.equal(last.debug.stage, 'RETURN', `#${tc.id} edge case did not end in RETURN`);
    assert.equal(
      last.debug.returnValue,
      tc.expected,
      `#${tc.id} edge case ${JSON.stringify(tc.inputs)} mismatch`
    );
  }
});
