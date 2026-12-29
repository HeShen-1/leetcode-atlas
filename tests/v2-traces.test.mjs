// Node 22.18+ — node --test tests/v2-traces.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CODE_SPECS_1, PRESETS_1, generateTrace1 } from '../src/lib/traces/trace1.ts';
import { CODE_SPECS_3, PRESETS_3, generateTrace3 } from '../src/lib/traces/trace3.ts';
import { CODE_SPECS_209, PRESETS_209, generateTrace209 } from '../src/lib/traces/trace209.ts';
import { CODE_SPECS_1658, PRESETS_1658, generateTrace1658 } from '../src/lib/traces/trace1658.ts';
import { CODE_SPECS_32, PRESETS_32, generateTrace32 } from '../src/lib/traces/trace32.ts';
import { CODE_SPECS_2104, PRESETS_2104, generateTrace2104 } from '../src/lib/traces/trace2104.ts';
import { CODE_SPECS_704, PRESETS_704, generateTrace704 } from '../src/lib/traces/trace704.ts';
import { CODE_SPECS_115, PRESETS_115, generateTrace115 } from '../src/lib/traces/trace115.ts';
import { CODE_SPECS_1202, PRESETS_1202, generateTrace1202 } from '../src/lib/traces/trace1202.ts';
import { CODE_SPECS_3530, PRESETS_3530, generateTrace3530 } from '../src/lib/traces/trace3530.ts';
import { CODE_SPECS_2262, generateTrace2262 } from '../src/lib/traces/trace2262.ts';
import { CODE_SPECS_1254, PRESETS_1254, generateTrace1254 } from '../src/lib/traces/trace1254.ts';
import { CODE_SPECS_1140, PRESETS_1140, generateTrace1140 } from '../src/lib/traces/trace1140.ts';
import { listDeclarativeV2Specs } from '../src/lib/v2/registry.ts';

const REQUIRED_LANGS = ['go', 'python', 'cpp', 'java'];
const VALID_ENGINES = new Set([
  'array-linear',
  'hash-lookup',
  'sliding-window',
  'stack',
  'monotonic-stack',
  'binary-search',
  'grid-2d',
  'dp-2d',
  'interval-game',
  'graph-dsu',
  'dag-topo',
  'tree-heap',
  'math-state',
]);

function assertCodeSpecs(problemId, specs) {
  assert.equal(specs.length, 4, `#${problemId} must define 4 languages`);
  assert.equal(specs[0].lang, 'go', `#${problemId} default first language must be go`);
  const langs = specs.map((s) => s.lang);
  for (const lang of REQUIRED_LANGS) {
    assert.ok(langs.includes(lang), `#${problemId} missing language ${lang}`);
  }
  for (const spec of specs) {
    const totalLines = spec.code.split('\n').length;
    for (const bp of spec.breakpoints) {
      assert.ok(
        bp >= 1 && bp <= totalLines,
        `#${problemId} (${spec.lang}) breakpoint line ${bp} out of range 1..${totalLines}`
      );
    }
    for (const [key, lineNo] of Object.entries(spec.lineMap)) {
      assert.ok(
        lineNo >= 1 && lineNo <= totalLines,
        `#${problemId} (${spec.lang}) lineMap.${key}=${lineNo} out of range 1..${totalLines}`
      );
    }
  }
}

function assertTraceLifecycle(problemId, label, specs, steps, expectedReturn) {
  assert.ok(steps.length >= 2, `#${problemId} (${label}) trace must have >= 2 steps`);
  const firstStage = steps[0].debug.stage;
  assert.ok(
    firstStage === 'ENTRY' || firstStage === 'INIT',
    `#${problemId} (${label}) first stage must be ENTRY or INIT, got ${firstStage}`
  );
  const last = steps[steps.length - 1].debug;
  assert.equal(last.stage, 'RETURN', `#${problemId} (${label}) final stage must be RETURN`);
  assert.equal(
    last.returnValue,
    expectedReturn,
    `#${problemId} (${label}) returnValue mismatch`
  );

  for (let i = 0; i < steps.length; i++) {
    const key = steps[i].debug.lineKey;
    assert.ok(steps[i].visual !== null, `#${problemId} (${label}) step ${i} visual is null`);
    for (const spec of specs) {
      const lineNo = spec.lineMap[key];
      const totalLines = spec.code.split('\n').length;
      assert.ok(
        typeof lineNo === 'number' && lineNo >= 1 && lineNo <= totalLines,
        `#${problemId} (${label}) step ${i} lineKey="${key}" invalid in ${spec.lang}`
      );
    }
  }
}

const BUILTIN_CASES = [
  {
    id: 1,
    specs: CODE_SPECS_1,
    cases: [
      { label: PRESETS_1[0].label, run: () => generateTrace1(PRESETS_1[0].numsText, PRESETS_1[0].targetText), expected: '[0, 1]' },
      { label: PRESETS_1[1].label, run: () => generateTrace1(PRESETS_1[1].numsText, PRESETS_1[1].targetText), expected: '[1, 2]' },
      { label: PRESETS_1[2].label, run: () => generateTrace1(PRESETS_1[2].numsText, PRESETS_1[2].targetText), expected: '[0, 1]' },
      { label: PRESETS_1[3].label, run: () => generateTrace1(PRESETS_1[3].numsText, PRESETS_1[3].targetText), expected: '[0, 2]' },
    ],
  },
  {
    id: 3,
    specs: CODE_SPECS_3,
    cases: [
      { label: PRESETS_3[0], run: () => generateTrace3(PRESETS_3[0]), expected: '3' },
      { label: PRESETS_3[1], run: () => generateTrace3(PRESETS_3[1]), expected: '2' },
      { label: PRESETS_3[2], run: () => generateTrace3(PRESETS_3[2]), expected: '3' },
      { label: PRESETS_3[3], run: () => generateTrace3(PRESETS_3[3]), expected: '1' },
    ],
  },
  {
    id: 209,
    specs: CODE_SPECS_209,
    cases: [
      { label: PRESETS_209[0].label, run: () => generateTrace209(PRESETS_209[0].numsText, PRESETS_209[0].targetText), expected: '2' },
      { label: PRESETS_209[1].label, run: () => generateTrace209(PRESETS_209[1].numsText, PRESETS_209[1].targetText), expected: '1' },
      { label: PRESETS_209[2].label, run: () => generateTrace209(PRESETS_209[2].numsText, PRESETS_209[2].targetText), expected: '0' },
    ],
  },
  {
    id: 1658,
    specs: CODE_SPECS_1658,
    cases: [
      { label: PRESETS_1658[0].label, run: () => generateTrace1658(PRESETS_1658[0].numsText, PRESETS_1658[0].xText), expected: '2' },
      { label: PRESETS_1658[1].label, run: () => generateTrace1658(PRESETS_1658[1].numsText, PRESETS_1658[1].xText), expected: '5' },
      { label: PRESETS_1658[2].label, run: () => generateTrace1658(PRESETS_1658[2].numsText, PRESETS_1658[2].xText), expected: '-1' },
    ],
  },
  {
    id: 32,
    specs: CODE_SPECS_32,
    cases: [
      { label: PRESETS_32[0], run: () => generateTrace32(PRESETS_32[0]), expected: '4' },
      { label: PRESETS_32[1], run: () => generateTrace32(PRESETS_32[1]), expected: '2' },
      { label: PRESETS_32[2], run: () => generateTrace32(PRESETS_32[2]), expected: '6' },
      { label: PRESETS_32[3], run: () => generateTrace32(PRESETS_32[3]), expected: '6' },
    ],
  },
  {
    id: 2104,
    specs: CODE_SPECS_2104,
    cases: [
      { label: PRESETS_2104[0].label, run: () => generateTrace2104(PRESETS_2104[0].numsText), expected: '4' },
      { label: PRESETS_2104[1].label, run: () => generateTrace2104(PRESETS_2104[1].numsText), expected: '4' },
      { label: PRESETS_2104[2].label, run: () => generateTrace2104(PRESETS_2104[2].numsText), expected: '59' },
    ],
  },
  {
    id: 704,
    specs: CODE_SPECS_704,
    cases: [
      { label: PRESETS_704[0].label, run: () => generateTrace704(PRESETS_704[0].numsText, PRESETS_704[0].targetText), expected: '4' },
      { label: PRESETS_704[1].label, run: () => generateTrace704(PRESETS_704[1].numsText, PRESETS_704[1].targetText), expected: '-1' },
      { label: PRESETS_704[2].label, run: () => generateTrace704(PRESETS_704[2].numsText, PRESETS_704[2].targetText), expected: '6' },
    ],
  },
  {
    id: 115,
    specs: CODE_SPECS_115,
    cases: [
      { label: PRESETS_115[0].label, run: () => generateTrace115(PRESETS_115[0].s, PRESETS_115[0].t), expected: '3' },
      { label: PRESETS_115[1].label, run: () => generateTrace115(PRESETS_115[1].s, PRESETS_115[1].t), expected: '5' },
      { label: PRESETS_115[2].label, run: () => generateTrace115(PRESETS_115[2].s, PRESETS_115[2].t), expected: '2' },
    ],
  },
  {
    id: 1202,
    specs: CODE_SPECS_1202,
    cases: [
      { label: PRESETS_1202[0].label, run: () => generateTrace1202(PRESETS_1202[0].s, PRESETS_1202[0].pairsText), expected: '"bacd"' },
      { label: PRESETS_1202[1].label, run: () => generateTrace1202(PRESETS_1202[1].s, PRESETS_1202[1].pairsText), expected: '"abcd"' },
      { label: PRESETS_1202[2].label, run: () => generateTrace1202(PRESETS_1202[2].s, PRESETS_1202[2].pairsText), expected: '"abc"' },
    ],
  },
  {
    id: 3530,
    specs: CODE_SPECS_3530,
    cases: [
      { label: PRESETS_3530[0].label, run: () => generateTrace3530(PRESETS_3530[0], PRESETS_3530[0].scoreText), expected: '25' },
      { label: PRESETS_3530[1].label, run: () => generateTrace3530(PRESETS_3530[1], PRESETS_3530[1].scoreText), expected: '52' },
      { label: PRESETS_3530[2].label, run: () => generateTrace3530(PRESETS_3530[2], PRESETS_3530[2].scoreText), expected: '8' },
    ],
  },
  {
    id: 2262,
    specs: CODE_SPECS_2262,
    cases: [
      { label: 'abbca', run: () => generateTrace2262('abbca'), expected: '28' },
      { label: 'code', run: () => generateTrace2262('code'), expected: '20' },
      { label: 'aaa', run: () => generateTrace2262('aaa'), expected: '6' },
    ],
  },
  {
    id: 1254,
    specs: CODE_SPECS_1254,
    cases: [
      { label: PRESETS_1254[0].label, run: () => generateTrace1254(PRESETS_1254[0].grid), expected: '2' },
      { label: PRESETS_1254[1].label, run: () => generateTrace1254(PRESETS_1254[1].grid), expected: '1' },
      { label: PRESETS_1254[2].label, run: () => generateTrace1254(PRESETS_1254[2].grid), expected: '2' },
    ],
  },
  {
    id: 1140,
    specs: CODE_SPECS_1140,
    cases: [
      { label: PRESETS_1140[0].label, run: () => generateTrace1140(PRESETS_1140[0].piles), expected: '10' },
      { label: PRESETS_1140[1].label, run: () => generateTrace1140(PRESETS_1140[1].piles), expected: '104' },
      { label: PRESETS_1140[2].label, run: () => generateTrace1140(PRESETS_1140[2].piles), expected: '10' },
    ],
  },
];

for (const entry of BUILTIN_CASES) {
  test(`v2 trace #${entry.id}: 4 languages, valid lineMap, Entry -> Return expected values`, () => {
    assertCodeSpecs(entry.id, entry.specs);
    for (const c of entry.cases) {
      const steps = c.run();
      assertTraceLifecycle(entry.id, c.label, entry.specs, steps, c.expected);
    }
  });
}

test('declarative v2 registry + built-ins achieve 162/162 (100%) full v2 coverage', () => {
  const problems = JSON.parse(
    fs.readFileSync(new URL('../src/data/problems.json', import.meta.url), 'utf8')
  );
  const builtinIds = new Set(BUILTIN_CASES.map((c) => c.id));
  const specs = listDeclarativeV2Specs();
  assert.equal(specs.length, 149, `expected 149 declarative specs (batches 1..8), got ${specs.length}`);

  const coveredIds = new Set(builtinIds);
  for (const spec of specs) {
    assert.ok(!builtinIds.has(spec.id), `duplicate id #${spec.id} between built-in and declarative v2 registry`);
    coveredIds.add(spec.id);
    assertCodeSpecs(spec.id, spec.codeSpecs);
    assert.ok(spec.presets.length >= 2, `#${spec.id} must define >= 2 presets`);
    for (const preset of spec.presets) {
      const steps = spec.generateTrace(preset.inputs);
      assertTraceLifecycle(spec.id, preset.label, spec.codeSpecs, steps, preset.expectedReturn);
    }
  }

  assert.equal(coveredIds.size, problems.length, `expected 100% coverage (${problems.length}), got ${coveredIds.size}`);
  for (const p of problems) {
    assert.ok(coveredIds.has(p.id), `problem #${p.id} missing v2 coverage`);
  }
});

test('v2-migration-plan.json covers all 162 problems with zero duplicates or leaks', () => {
  const rawPlan = fs.readFileSync(new URL('../src/data/v2-migration-plan.json', import.meta.url), 'utf8');
  assert.ok(!rawPlan.includes('/home/river'), 'migration manifest must not contain local home paths');
  const plan = JSON.parse(rawPlan);
  const problems = JSON.parse(
    fs.readFileSync(new URL('../src/data/problems.json', import.meta.url), 'utf8')
  );
  const problemIds = new Set(problems.map((p) => p.id));

  const seen = new Set();
  for (const id of plan.migratedIds) {
    assert.ok(problemIds.has(id), `migrated id ${id} missing from problems.json`);
    assert.ok(!seen.has(id), `duplicate migrated id ${id}`);
    seen.add(id);
  }

  let plannedTotal = 0;
  for (const batch of plan.batches) {
    assert.equal(batch.count, batch.problems.length, `${batch.id} count mismatch`);
    for (const item of batch.problems) {
      assert.ok(problemIds.has(item.id), `planned id ${item.id} missing from problems.json`);
      assert.ok(!seen.has(item.id), `duplicate planned id ${item.id}`);
      assert.ok(VALID_ENGINES.has(item.engine), `invalid engine ${item.engine} on #${item.id}`);
      seen.add(item.id);
      plannedTotal++;
    }
  }

  assert.equal(plan.migratedIds.length, 13);
  assert.equal(plannedTotal, 149);
  assert.equal(plan.migratedIds.length + plannedTotal, problems.length);
  assert.equal(seen.size, problems.length);
});
