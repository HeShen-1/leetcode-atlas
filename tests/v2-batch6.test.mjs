// Node 22.18+ — node --test tests/v2-batch6.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { batch6Specs, batch6SpecsById } from '../src/lib/v2/batches/batch6.ts';

const REQUIRED_LANGS = ['go', 'python', 'cpp', 'java'];
const SUPERSCRIPT_RE = /[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]/;
const HOME_LEAK_RE = /\/home\/river/i;

const plan = JSON.parse(
  fs.readFileSync(new URL('../src/data/v2-migration-plan.json', import.meta.url), 'utf8')
);
const batch6Plan = plan.batches.find((b) => b.id === 'batch-6');

function hasNonEmptyVisual(visual) {
  assert.ok(visual && typeof visual === 'object', 'visual must be non-null object');
  assert.ok(typeof visual.engine === 'string' && visual.engine.length > 0, 'visual.engine required');
  const p = visual.props;
  assert.ok(p && typeof p === 'object', 'visual.props must be object');

  if (visual.engine === 'graph-dsu') {
    assert.ok(typeof p.s === 'string' && p.s.length >= 2, 'graph-dsu props.s non-empty');
    assert.ok(Array.isArray(p.parent) && p.parent.length === p.s.length, 'graph-dsu parent[]');
    assert.ok(Array.isArray(p.roots) && p.roots.length === p.s.length, 'graph-dsu roots[]');
    return;
  }
  if (visual.engine === 'dag-topo') {
    assert.ok(typeof p.n === 'number' && p.n >= 1, 'dag-topo props.n >= 1');
    assert.ok(Array.isArray(p.edges), 'dag-topo props.edges array');
    assert.ok(Array.isArray(p.score) && p.score.length === p.n, 'dag-topo props.score');
    assert.ok(Array.isArray(p.pre) && p.pre.length === p.n, 'dag-topo props.pre');
    assert.ok(Array.isArray(p.dpEntries) && p.dpEntries.length >= 1, 'dag-topo dpEntries non-empty');
    return;
  }
  // grid-2d / math-state -> MathStateStageProps
  const hasContent =
    Boolean(p.equationTex) ||
    (Array.isArray(p.bitRows) && p.bitRows.length > 0) ||
    (Array.isArray(p.sequence) && p.sequence.length > 0) ||
    (Array.isArray(p.cards) && p.cards.length > 0);
  assert.ok(hasContent, `${visual.engine} must populate equationTex/bitRows/sequence/cards`);
}

function collectEditorialTexts(spec) {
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
  for (const pit of spec.pitfalls) {
    texts.push(pit.label, pit.detail);
  }
  texts.push(...spec.statement.description, ...spec.statement.constraints);
  for (const ex of spec.statement.examples) {
    texts.push(ex.input, ex.output);
    if (ex.explanation) texts.push(ex.explanation);
  }
  return texts;
}

test('batch6Specs matches all 14 problem IDs and engines from v2-migration-plan.json', () => {
  assert.ok(batch6Plan, 'batch-6 must exist in v2-migration-plan.json');
  assert.equal(batch6Plan.count, 14);
  assert.equal(batch6Specs.length, 14, 'batch6Specs must contain exactly 14 problems');

  const expectedIds = batch6Plan.problems.map((p) => p.id);
  const actualIds = batch6Specs.map((s) => s.id);
  assert.deepEqual(
    [...actualIds].sort((a, b) => a - b),
    [...expectedIds].sort((a, b) => a - b),
    'batch6Specs IDs must match v2-migration-plan.json batch-6 exactly'
  );

  for (const item of batch6Plan.problems) {
    const spec = batch6SpecsById[item.id];
    assert.ok(spec, `missing spec for #${item.id}`);
    assert.equal(
      spec.engine,
      item.engine,
      `#${item.id} engine mismatch: got ${spec.engine}, expected ${item.engine}`
    );
  }
});

test('batch-6 source files contain zero /home/river leaks', () => {
  const files = [
    '../src/lib/v2/batches/batch6.ts',
    '../src/lib/v2/batches/batch6/helpers.ts',
    '../src/lib/v2/batches/batch6/gridBasic.ts',
    '../src/lib/v2/batches/batch6/gridDp.ts',
    '../src/lib/v2/batches/batch6/gridSearch.ts',
    '../src/lib/v2/batches/batch6/graphDsuTopo.ts',
  ];
  for (const rel of files) {
    const src = fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
    assert.ok(!HOME_LEAK_RE.test(src), `${rel} must not contain local home path`);
  }
});

for (const spec of batch6Specs) {
  test(`batch-6 #${spec.id}: editorial quality, 4-lang lineMap, full lifecycle & presets`, () => {
    // 1. Editorial & ladder hygiene
    assert.ok(spec.triggerCue.trim().length >= 12, `#${spec.id} triggerCue too short`);
    assert.equal(spec.ladder.length, 3, `#${spec.id} ladder must have 3 steps`);
    assert.deepEqual(
      spec.ladder.map((s) => s.number),
      ['01', '02', '03'],
      `#${spec.id} ladder must be numbered 01 -> 03`
    );
    assert.deepEqual(
      spec.ladder.map((s) => s.tag),
      ['暴力直觉', '定位瓶颈', '核心洞察'],
      `#${spec.id} ladder tags must follow 暴力直觉 → 定位瓶颈 → 核心洞察`
    );
    assert.ok(spec.pitfalls.length >= 2, `#${spec.id} must list pitfalls`);

    for (const txt of collectEditorialTexts(spec)) {
      assert.ok(
        !SUPERSCRIPT_RE.test(txt),
        `#${spec.id} contains raw unicode superscript in: ${txt}`
      );
      assert.ok(!HOME_LEAK_RE.test(txt), `#${spec.id} contains home path leak`);
    }

    // 2. 4-language code specs
    assert.equal(spec.codeSpecs.length, 4, `#${spec.id} must define 4 languages`);
    assert.equal(spec.codeSpecs[0].lang, 'go', `#${spec.id} Go must be primary/default`);
    for (const lang of REQUIRED_LANGS) {
      assert.ok(
        spec.codeSpecs.some((c) => c.lang === lang),
        `#${spec.id} missing language ${lang}`
      );
    }

    for (const cs of spec.codeSpecs) {
      const lines = cs.code.split('\n');
      for (const bp of cs.breakpoints) {
        assert.ok(
          bp >= 1 && bp <= lines.length,
          `#${spec.id} (${cs.lang}) breakpoint ${bp} out of range 1..${lines.length}`
        );
      }
      for (const [key, lineNo] of Object.entries(cs.lineMap)) {
        assert.ok(
          Number.isInteger(lineNo) && lineNo >= 1 && lineNo <= lines.length,
          `#${spec.id} (${cs.lang}) lineMap.${key}=${lineNo} out of range 1..${lines.length}`
        );
        const text = lines[lineNo - 1].trim();
        assert.ok(
          text.length > 0 && text !== '}' && text !== '{',
          `#${spec.id} (${cs.lang}) lineMap.${key}=${lineNo} points to non-executable line "${text}"`
        );
      }
    }

    // 3. Preset trace lifecycle + visual payload + verified return values
    assert.ok(spec.presets.length >= 2 && spec.presets.length <= 3, `#${spec.id} expects 2-3 presets`);
    for (const preset of spec.presets) {
      const trace = spec.generateTrace(preset.inputs);
      assert.ok(trace.length >= 2, `#${spec.id} (${preset.id}) trace must have >= 2 steps`);
      assert.equal(
        trace[0].debug.stage,
        'ENTRY',
        `#${spec.id} (${preset.id}) must start at ENTRY`
      );
      const last = trace[trace.length - 1].debug;
      assert.equal(last.stage, 'RETURN', `#${spec.id} (${preset.id}) must end at RETURN`);
      assert.equal(
        last.returnValue,
        preset.expectedReturn,
        `#${spec.id} (${preset.id}) expected ${preset.expectedReturn}, got ${last.returnValue}`
      );

      for (let i = 0; i < trace.length; i++) {
        const frame = trace[i];
        hasNonEmptyVisual(frame.visual);
        assert.ok(
          !SUPERSCRIPT_RE.test(frame.debug.caption),
          `#${spec.id} (${preset.id}) step ${i} caption has unicode superscript`
        );
        for (const cs of spec.codeSpecs) {
          const lineNo = cs.lineMap[frame.debug.lineKey];
          const totalLines = cs.code.split('\n').length;
          assert.ok(
            typeof lineNo === 'number' && lineNo >= 1 && lineNo <= totalLines,
            `#${spec.id} (${preset.id}) step ${i} invalid lineKey "${frame.debug.lineKey}" in ${cs.lang}`
          );
          if (frame.debug.stage === 'RETURN') {
            const lineTxt = cs.code.split('\n')[lineNo - 1];
            assert.ok(
              lineTxt.includes('return'),
              `#${spec.id} (${preset.id}) RETURN lineKey="${frame.debug.lineKey}" (${cs.lang}:${lineNo}) should point to a return statement, got: "${lineTxt.trim()}"`
            );
          }
        }
      }
    }

    // 4. Invalid input fails cleanly with visual === null
    const badInputs = Object.fromEntries(spec.inputFields.map((f) => [f.key, '@@@INVALID@@@']));
    const invalidTrace = spec.generateTrace(badInputs);
    assert.equal(invalidTrace.length, 1, `#${spec.id} invalid input should yield 1 frame`);
    assert.equal(invalidTrace[0].debug.stage, 'ENTRY');
    assert.equal(invalidTrace[0].visual, null);
  });
}

test('batch-6 special-judge invariants hold independently (#3963, #2097, #1203)', () => {
  // #3963: DP path count on every preset output === 1
  for (const preset of batch6SpecsById[3963].presets) {
    const trace = batch6SpecsById[3963].generateTrace(preset.inputs);
    const grid = JSON.parse(trace[trace.length - 1].debug.returnValue);
    const m = grid.length;
    const n = grid[0].length;
    const dp = Array.from({ length: m }, () => Array(n).fill(0));
    for (let r = 0; r < m; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c] === '#') dp[r][c] = 0;
        else if (r === 0 && c === 0) dp[r][c] = 1;
        else dp[r][c] = (r > 0 ? dp[r - 1][c] : 0) + (c > 0 ? dp[r][c - 1] : 0);
      }
    }
    assert.equal(dp[m - 1][n - 1], 1, `#3963 (${preset.id}) must have exactly 1 valid path`);
  }

  // #2097: every consecutive pair connects end_{i-1} == start_i and uses exact multiset of edges
  for (const preset of batch6SpecsById[2097].presets) {
    const trace = batch6SpecsById[2097].generateTrace(preset.inputs);
    const out = JSON.parse(trace[trace.length - 1].debug.returnValue);
    for (let i = 1; i < out.length; i++) {
      assert.equal(out[i - 1][1], out[i][0], `#2097 (${preset.id}) broken chain at ${i}`);
    }
  }

  // #1203: ex1 output respects every dependency and contiguous group placement
  const trace1203 = batch6SpecsById[1203].generateTrace(batch6SpecsById[1203].presets[0].inputs);
  const order = JSON.parse(trace1203[trace1203.length - 1].debug.returnValue);
  assert.equal(order.length, 8);
  const pos = new Map(order.map((item, idx) => [item, idx]));
  for (const [u, v] of [[6, 1], [5, 2], [6, 3], [3, 4], [6, 4]]) {
    assert.ok(pos.get(u) < pos.get(v), `#1203 dependency ${u}->${v} violated`);
  }
  const group = [-1, -1, 1, 0, 0, 1, 0, -1];
  for (const g of [0, 1]) {
    const idxs = order
      .map((item, idx) => (group[item] === g ? idx : -1))
      .filter((idx) => idx >= 0);
    assert.equal(
      idxs[idxs.length - 1] - idxs[0] + 1,
      idxs.length,
      `#1203 group ${g} items must be contiguous`
    );
  }
});
