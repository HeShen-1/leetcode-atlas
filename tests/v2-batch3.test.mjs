// Node 22.18+ — node --test tests/v2-batch3.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { batch3Specs } from '../src/lib/v2/batches/batch3.ts';

const REQUIRED_LANGS = ['go', 'python', 'cpp', 'java'];
const UNICODE_SUPERSCRIPT_RE = /[⁰¹²³⁴⁵⁶⁷⁸⁹]/;
const HOME_LEAK_RE = /\/(?:home|Users)\/[A-Za-z0-9_.-]+/;

const plan = JSON.parse(
  fs.readFileSync(new URL('../src/data/v2-migration-plan.json', import.meta.url), 'utf8')
);
const batch3Plan = plan.batches.find((b) => b.id === 'batch-3');
assert.ok(batch3Plan, 'batch-3 must exist in src/data/v2-migration-plan.json');

test('batch3Specs covers all 19 batch-3 problem IDs with exact count and engine match', () => {
  const expectedIds = batch3Plan.problems.map((p) => p.id).sort((a, b) => a - b);
  const actualIds = Object.values(batch3Specs)
    .map((s) => s.id)
    .sort((a, b) => a - b);

  assert.equal(expectedIds.length, 19, 'batch-3 plan must have 19 problems');
  assert.equal(actualIds.length, 19, 'batch3Specs must export exactly 19 specs');
  assert.deepEqual(actualIds, expectedIds, 'batch3Specs IDs must exactly match batch-3 plan');

  for (const item of batch3Plan.problems) {
    const spec = batch3Specs[item.id];
    assert.ok(spec, `Missing spec for #${item.id}`);
    assert.equal(spec.id, item.id, `Key/id mismatch for #${item.id}`);
    assert.equal(spec.engine, item.engine, `#${item.id} engine mismatch`);
  }
});

for (const item of batch3Plan.problems) {
  test(`batch-3 #${item.id} (${item.title}): schema, ladder hygiene, 4-lang alignment, full lifecycle & presets`, () => {
    const spec = batch3Specs[item.id];
    assert.ok(spec, `Spec #${item.id} missing`);

    // 1. Trigger cue, ladder (01 -> 03), pitfalls, statement hygiene
    assert.ok(spec.triggerCue.trim().length >= 12, `#${item.id} triggerCue too short`);
    assert.equal(spec.ladder.length, 3, `#${item.id} ladder must have 3 steps`);
    assert.deepEqual(
      spec.ladder.map((s) => s.number),
      ['01', '02', '03'],
      `#${item.id} ladder numbers must be 01, 02, 03`
    );
    assert.ok(spec.pitfalls.length >= 2, `#${item.id} must define >= 2 pitfalls`);
    assert.ok(spec.statement.description.length >= 1, `#${item.id} missing statement description`);
    assert.ok(spec.statement.examples.length >= 2, `#${item.id} must define >= 2 examples`);
    assert.ok(spec.statement.constraints.length >= 1, `#${item.id} missing constraints`);

    const proseTexts = [
      spec.archetype,
      spec.triggerCue,
      spec.summary,
      spec.timeTex,
      spec.spaceTex,
      spec.invalidMessage,
      ...spec.ladder.flatMap((s) => [
        s.tag,
        s.title,
        s.lead,
        ...s.bullets,
        s.formula ?? '',
        s.formulaCaption ?? '',
      ]),
      ...spec.pitfalls.flatMap((p) => [p.label, p.detail]),
      ...spec.statement.description,
      ...spec.statement.constraints,
      ...spec.statement.examples.flatMap((e) => [e.input, e.output, e.explanation ?? '']),
    ];
    for (const txt of proseTexts) {
      assert.ok(
        !UNICODE_SUPERSCRIPT_RE.test(txt),
        `#${item.id} contains raw unicode superscript in: ${txt}`
      );
      assert.ok(
        !HOME_LEAK_RE.test(txt),
        `#${item.id} contains local home path leak in: ${txt}`
      );
    }

    // 2. 4-language code specs & strict 1-based lineMap / breakpoint validation
    assert.equal(spec.codeSpecs.length, 4, `#${item.id} must have 4 language codeSpecs`);
    assert.equal(spec.codeSpecs[0].lang, 'go', `#${item.id} first language must be go`);
    const langs = spec.codeSpecs.map((c) => c.lang);
    for (const lang of REQUIRED_LANGS) {
      assert.ok(langs.includes(lang), `#${item.id} missing language ${lang}`);
    }
    for (const cs of spec.codeSpecs) {
      const lines = cs.code.split('\n');
      assert.ok(!HOME_LEAK_RE.test(cs.code), `#${item.id} (${cs.lang}) contains home path leak`);
      for (const bp of cs.breakpoints) {
        assert.ok(
          bp >= 1 && bp <= lines.length,
          `#${item.id} (${cs.lang}) breakpoint ${bp} out of range 1..${lines.length}`
        );
        const trimmed = lines[bp - 1].trim();
        assert.ok(
          trimmed.length > 0 && trimmed !== '}' && trimmed !== '};',
          `#${item.id} (${cs.lang}) breakpoint line ${bp} points to non-statement: "${trimmed}"`
        );
      }
      for (const [key, lineNo] of Object.entries(cs.lineMap)) {
        assert.ok(
          lineNo >= 1 && lineNo <= lines.length,
          `#${item.id} (${cs.lang}) lineMap.${key}=${lineNo} out of range 1..${lines.length}`
        );
        const trimmed = lines[lineNo - 1].trim();
        assert.ok(
          trimmed.length > 0 && trimmed !== '}' && trimmed !== '};',
          `#${item.id} (${cs.lang}) lineMap.${key}=${lineNo} points to non-statement: "${trimmed}"`
        );
      }
    }

    // 3. Presets & Full-Lifecycle Trace Verification
    assert.ok(spec.presets.length >= 2 && spec.presets.length <= 4, `#${item.id} must have 2..4 presets`);
    assert.ok(spec.inputFields.length >= 1, `#${item.id} must define >= 1 inputField`);

    // Invalid empty input must cleanly return []
    const invalidInput = Object.fromEntries(spec.inputFields.map((f) => [f.key, '']));
    assert.deepEqual(
      spec.generateTrace(invalidInput),
      [],
      `#${item.id} invalid empty input must return []`
    );

    for (const preset of spec.presets) {
      const frames = spec.generateTrace(preset.inputs);
      assert.ok(
        frames.length >= 3,
        `#${item.id} (${preset.label}) trace must have >= 3 steps, got ${frames.length}`
      );
      assert.equal(
        frames[0].debug.stage,
        'ENTRY',
        `#${item.id} (${preset.label}) first stage must be ENTRY`
      );
      const last = frames[frames.length - 1];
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
      assert.equal(
        last.visual?.engine === 'array-linear' && last.visual.props.isReturn,
        true,
        `#${item.id} (${preset.label}) final visual frame must set isReturn=true`
      );

      for (let i = 0; i < frames.length; i++) {
        const frame = frames[i];
        assert.ok(frame.visual !== null, `#${item.id} (${preset.label}) step ${i} visual is null`);
        assert.equal(
          frame.visual.engine,
          spec.engine,
          `#${item.id} (${preset.label}) step ${i} engine mismatch`
        );
        const props = frame.visual.props;
        const hasVisualData =
          Boolean(props.equationTex) ||
          (Array.isArray(props.sequence) && props.sequence.length > 0) ||
          (Array.isArray(props.cards) && props.cards.length > 0);
        assert.ok(hasVisualData, `#${item.id} (${preset.label}) step ${i} has empty visual payload`);
        assert.ok(
          !UNICODE_SUPERSCRIPT_RE.test(frame.debug.caption),
          `#${item.id} (${preset.label}) step ${i} caption has unicode superscript`
        );
        assert.ok(
          !HOME_LEAK_RE.test(frame.debug.caption),
          `#${item.id} (${preset.label}) step ${i} caption has home path leak`
        );

        const key = frame.debug.lineKey;
        for (const cs of spec.codeSpecs) {
          const lineNo = cs.lineMap[key];
          const totalLines = cs.code.split('\n').length;
          assert.ok(
            typeof lineNo === 'number' && lineNo >= 1 && lineNo <= totalLines,
            `#${item.id} (${preset.label}) step ${i} lineKey="${key}" invalid in ${cs.lang}`
          );
        }
      }
    }
  });
}
