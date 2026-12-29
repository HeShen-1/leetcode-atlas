// Node 22.18+ — node --test tests/v2-batch7.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { batch7Specs } from '../src/lib/v2/batches/batch7.ts';

const REQUIRED_LANGS = ['go', 'python', 'cpp', 'java'];
const RAW_SUPERSCRIPT_RE = /[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]/;

const plan = JSON.parse(
  fs.readFileSync(new URL('../src/data/v2-migration-plan.json', import.meta.url), 'utf8')
);
const batch7Plan = plan.batches.find((b) => b.id === 'batch-7');
assert.ok(batch7Plan, 'batch-7 must exist in v2-migration-plan.json');

const LOCAL_HOME_LEAK_RE = new RegExp(`/${'home'}/${'river'}`, 'i');

function assertCleanText(label, text) {
  assert.ok(typeof text === 'string' && text.trim().length > 0, `${label} must be non-empty string`);
  assert.ok(!RAW_SUPERSCRIPT_RE.test(text), `${label} contains raw unicode superscript: ${text}`);
  assert.ok(!LOCAL_HOME_LEAK_RE.test(text), `${label} leaks local home path`);
}

function assertNonEmptyVisual(problemId, presetLabel, stepIdx, visual) {
  assert.ok(visual !== null && typeof visual === 'object', `#${problemId} (${presetLabel}) step ${stepIdx} visual is null`);
  const { engine, props } = visual;
  assert.ok(typeof engine === 'string' && engine.length > 0, `#${problemId} step ${stepIdx} missing visual.engine`);
  assert.ok(props && typeof props === 'object', `#${problemId} step ${stepIdx} missing visual.props`);

  if (engine === 'dp-2d') {
    assert.ok(Array.isArray(props.dp) && props.dp.length > 0, `#${problemId} step ${stepIdx} empty dp matrix`);
  } else {
    const hasEquation = typeof props.equationTex === 'string' && props.equationTex.trim().length > 0;
    const hasSeq = Array.isArray(props.sequence) && props.sequence.length > 0;
    const hasCards = Array.isArray(props.cards) && props.cards.length > 0;
    const hasBits = Array.isArray(props.bitRows) && props.bitRows.length > 0;
    assert.ok(
      hasEquation || hasSeq || hasCards || hasBits,
      `#${problemId} (${presetLabel}) step ${stepIdx} visual props must populate non-empty stage content`
    );
  }
}

test('batch7Specs matches all 16 problems and engines in v2-migration-plan.json', () => {
  const expectedIds = batch7Plan.problems.map((p) => p.id).sort((a, b) => a - b);
  const actualIds = Object.keys(batch7Specs)
    .map(Number)
    .sort((a, b) => a - b);

  assert.equal(expectedIds.length, 16, 'batch-7 plan must contain 16 problems');
  assert.equal(actualIds.length, 16, 'batch7Specs must export exact 16 problems');
  assert.deepEqual(actualIds, expectedIds, 'batch7Specs IDs must exactly match batch-7 plan');

  for (const item of batch7Plan.problems) {
    const spec = batch7Specs[item.id];
    assert.ok(spec, `missing spec for #${item.id}`);
    assert.equal(spec.id, item.id, `spec.id mismatch for #${item.id}`);
    assert.equal(spec.engine, item.engine, `spec.engine mismatch for #${item.id}`);
  }
});

for (const item of batch7Plan.problems) {
  test(`batch-7 #${item.id} (${item.title}): metadata, 4-lang code alignment, full lifecycle traces`, () => {
    const spec = batch7Specs[item.id];
    assert.ok(spec, `spec #${item.id} must be defined`);

    // 1. Metadata & Pedagogy hygiene
    assertCleanText(`#${item.id}.triggerCue`, spec.triggerCue);
    assertCleanText(`#${item.id}.summary`, spec.summary);
    assertCleanText(`#${item.id}.archetype`, spec.archetype);
    assertCleanText(`#${item.id}.timeTex`, spec.timeTex);
    assertCleanText(`#${item.id}.spaceTex`, spec.spaceTex);

    assert.equal(spec.ladder.length, 3, `#${item.id} ladder must have 3 steps`);
    const expectedNums = ['01', '02', '03'];
    const expectedTags = ['暴力直觉', '定位瓶颈', '核心洞察'];
    spec.ladder.forEach((step, idx) => {
      assert.equal(step.number, expectedNums[idx], `#${item.id} ladder[${idx}].number`);
      assert.equal(step.tag, expectedTags[idx], `#${item.id} ladder[${idx}].tag`);
      assertCleanText(`#${item.id}.ladder[${idx}].title`, step.title);
      assertCleanText(`#${item.id}.ladder[${idx}].lead`, step.lead);
      assert.ok(step.bullets.length >= 1, `#${item.id} ladder[${idx}] must have >= 1 bullet`);
      for (const b of step.bullets) assertCleanText(`#${item.id}.ladder[${idx}].bullet`, b);
      if (step.formula) assertCleanText(`#${item.id}.ladder[${idx}].formula`, step.formula);
      if (step.formulaCaption) assertCleanText(`#${item.id}.ladder[${idx}].formulaCaption`, step.formulaCaption);
    });

    assert.ok(spec.pitfalls.length >= 2, `#${item.id} should document >= 2 pitfalls`);
    for (const pf of spec.pitfalls) {
      assertCleanText(`#${item.id}.pitfall.label`, pf.label);
      assertCleanText(`#${item.id}.pitfall.detail`, pf.detail);
    }

    assert.ok(spec.statement.description.length >= 1, `#${item.id} statement description required`);
    assert.ok(spec.statement.examples.length >= 2, `#${item.id} statement examples >= 2`);
    assert.ok(spec.statement.constraints.length >= 1, `#${item.id} statement constraints >= 1`);
    for (const p of spec.statement.description) assertCleanText(`#${item.id}.statement.desc`, p);
    for (const c of spec.statement.constraints) assertCleanText(`#${item.id}.statement.constraint`, c);

    // 2. 4-language code alignment
    assert.equal(spec.codeSpecs.length, 4, `#${item.id} must have 4 language specs`);
    assert.equal(spec.codeSpecs[0].lang, 'go', `#${item.id} Go must be primary first language`);
    const langs = spec.codeSpecs.map((cs) => cs.lang);
    for (const lang of REQUIRED_LANGS) {
      assert.ok(langs.includes(lang), `#${item.id} missing language ${lang}`);
    }
    for (const cs of spec.codeSpecs) {
      const lines = cs.code.split('\n');
      assert.ok(!LOCAL_HOME_LEAK_RE.test(cs.code), `#${item.id} (${cs.lang}) leaks home path`);
      for (const bp of cs.breakpoints) {
        assert.ok(bp >= 1 && bp <= lines.length, `#${item.id} (${cs.lang}) bp ${bp} out of 1..${lines.length}`);
        const text = lines[bp - 1].trim();
        assert.ok(text.length > 0 && text !== '}' && text !== '};', `#${item.id} (${cs.lang}) bp ${bp} points to non-executable line "${text}"`);
      }
      for (const [key, lineNo] of Object.entries(cs.lineMap)) {
        assert.ok(lineNo >= 1 && lineNo <= lines.length, `#${item.id} (${cs.lang}) lineMap.${key}=${lineNo} out of 1..${lines.length}`);
        const text = lines[lineNo - 1].trim();
        assert.ok(text.length > 0 && text !== '}' && text !== '};', `#${item.id} (${cs.lang}) lineMap.${key}=${lineNo} points to non-executable line "${text}"`);
      }
    }

    // 3. Presets & Full-Lifecycle Trace Verification
    assert.ok(spec.presets.length >= 2, `#${item.id} must define >= 2 presets`);
    for (const preset of spec.presets) {
      const steps = spec.generateTrace(preset.inputs);
      assert.ok(steps.length >= 3, `#${item.id} (${preset.label}) trace must have >= 3 steps, got ${steps.length}`);
      assert.equal(steps[0].debug.stage, 'ENTRY', `#${item.id} (${preset.label}) must start at ENTRY`);
      const last = steps[steps.length - 1].debug;
      assert.equal(last.stage, 'RETURN', `#${item.id} (${preset.label}) must end at RETURN`);
      assert.equal(
        last.returnValue,
        preset.expectedReturn,
        `#${item.id} (${preset.label}) expected ${preset.expectedReturn}, got ${last.returnValue}`
      );

      for (let i = 0; i < steps.length; i++) {
        const frame = steps[i];
        assertCleanText(`#${item.id}(${preset.label}).step[${i}].caption`, frame.debug.caption);
        assertNonEmptyVisual(item.id, preset.label, i, frame.visual);
        for (const cs of spec.codeSpecs) {
          const lineNo = cs.lineMap[frame.debug.lineKey];
          const totalLines = cs.code.split('\n').length;
          assert.ok(
            typeof lineNo === 'number' && lineNo >= 1 && lineNo <= totalLines,
            `#${item.id} (${preset.label}) step ${i} lineKey="${frame.debug.lineKey}" invalid in ${cs.lang}`
          );
        }
      }
    }

    // 4. Invalid input guard
    const invalidInputs = Object.fromEntries(spec.inputFields.map((f) => [f.key, '@@@invalid@@@']));
    const invalidSteps = spec.generateTrace(invalidInputs);
    assert.equal(invalidSteps.length, 1, `#${item.id} invalid input should return 1 validation frame`);
    assert.equal(invalidSteps[0].visual, null, `#${item.id} invalid input visual must be null`);
  });
}
