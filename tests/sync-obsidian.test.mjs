import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

// The script derives its output root from import.meta.url. Always run a copy
// and give the child a synthetic HOME, even when testing malformed arguments.
function project(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-sync-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const at = (...parts) => path.join(root, ...parts);
  for (const dir of ['scripts', 'node_modules', 'input', 'empty']) fs.mkdirSync(at(dir));
  const script = 'scripts/sync-obsidian.mjs';
  fs.copyFileSync(new URL('../scripts/sync-obsidian.mjs', import.meta.url), at(script));
  fs.symlinkSync(fs.realpathSync(new URL('../node_modules/yaml', import.meta.url)), at('node_modules/yaml'), 'dir');

  function sync(args = [], preload = false) {
    const nodeArgs = preload ? ['--require', './fault.cjs'] : [];
    const result = spawnSync(process.execPath, [...nodeArgs, script, '--', '--source', 'input', ...args], {
      cwd: root, env: { HOME: root }, encoding: 'utf8',
    });
    assert.ifError(result.error);
    assert.equal(result.signal, null);
    return result;
  }

  function put(id, text = '题解', tag = '堆') {
    const dir = at('input', `${id}-sample`);
    fs.mkdirSync(path.join(dir, 'assets', 'img'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'note.md'), `---\ntitle: 题目${id}\ntags: [${tag}]\n---\n${text}\n`);
    fs.writeFileSync(path.join(dir, 'demo.html'), `<p>${text}</p>`);
    fs.writeFileSync(path.join(dir, 'assets', 'img', 'a.svg'), `<svg>${text}</svg>`);
  }

  function snapshot() {
    const files = {};
    for (const dir of ['src', 'public']) {
      for (const item of fs.readdirSync(at(dir), { recursive: true }).sort()) {
        const file = at(dir, item);
        files[path.join(dir, item)] = fs.statSync(file).isFile() ? fs.readFileSync(file) : null;
      }
    }
    return files;
  }

  function seed(count = 2) {
    for (let id = 1; id <= count; id++) put(id);
    const result = sync();
    assert.equal(result.status, 0, result.stderr);
    return snapshot();
  }

  function blocked(before, args = [], preload = false) {
    const result = sync(args, preload);
    assert.equal(result.status, 1, result.stdout);
    assert.doesNotMatch(result.stdout, /Sync Complete/);
    assert.deepEqual(snapshot(), before);
    assert.equal(fs.existsSync(at('.sync-obsidian')), false);
    return result.stderr;
  }
  return { at, put, sync, seed, snapshot, blocked };
}

test('空源、全部跳过或空参数均失败，即使传入删除确认也不能清库', (t) => {
  const { at, seed, blocked } = project(t);
  const before = seed();
  assert.match(blocked(before, ['--source=empty']), /没有可同步/);
  fs.mkdirSync(at('empty/nowcoder'));
  fs.mkdirSync(at('empty/1-no-note'));
  assert.match(blocked(before, ['--source', 'empty', '--allow-delete=123']), /没有可同步/);
  assert.match(blocked(before, ['--source']), /需要指定源目录/);
  assert.match(blocked(before, ['--source=']), /需要指定源目录/);
});

test('156 题少一题、等量替换或仅剩一题都不能默认删除；确认仅适用于已核对的清单', (t) => {
  const { at, put, seed, blocked, sync } = project(t);
  const before = seed(156);
  fs.rmSync(at('input/10-sample'), { recursive: true });
  const report = blocked(before);
  assert.match(report, /156 → 155/);
  assert.match(report, /题目 #10\b/);
  assert.match(report, /src\/content\/problems\/10\.md/);
  assert.match(report, /public\/demos\/10\/index\.html/);
  assert.match(report, /public\/assets\/problems\/10\/img\/a\.svg/);
  const token = report.match(/--allow-delete=[a-f0-9]+/)?.[0];
  assert.ok(token);
  put(157);
  assert.match(blocked(before), /156 → 156/);
  for (const dir of fs.readdirSync(at('input'))) {
    if (dir !== '157-sample') fs.rmSync(at('input', dir), { recursive: true });
  }
  assert.match(blocked(before, [token]), /156 → 1/);
  const current = blocked(before).match(/--allow-delete=[a-f0-9]+/)[0];
  const result = sync([current]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(fs.readdirSync(at('src/content/problems')), ['157.md']);
  assert.deepEqual(fs.readdirSync(at('public/demos')), ['157']);
  assert.deepEqual(fs.readdirSync(at('public/assets/problems')), ['157']);
  assert.deepEqual(JSON.parse(fs.readFileSync(at('src/data/problems.json'))).map((p) => p.id), [157]);
  assert.deepEqual(JSON.parse(fs.readFileSync(at('src/data/tags.json')))[0].problemIds, [157]);
});

test('笔记、演示和嵌套配图分别受保护，包括演示中的镜像文件', (t) => {
  const { at, seed, put, blocked, sync } = project(t);
  const before = seed();
  fs.unlinkSync(at('input/1-sample/note.md'));
  assert.match(blocked(before), /题目 #1/);
  put(1);
  fs.unlinkSync(at('input/1-sample/demo.html'));
  assert.match(blocked(before), /演示 #1/);
  put(1);
  fs.unlinkSync(at('input/1-sample/assets/img/a.svg'));
  const report = blocked(before);
  assert.match(report, /public\/assets\/problems\/1\/img\/a\.svg/);
  assert.match(report, /public\/demos\/1\/assets\/img\/a\.svg/);
  const result = sync([report.match(/--allow-delete=[a-f0-9]+/)[0]]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.existsSync(at('public/assets/problems/1/img/a.svg')), false);
  assert.equal(fs.existsSync(at('public/demos/1/assets/img/a.svg')), false);
  assert.equal(fs.existsSync(at('public/demos/1/index.html')), true);
});

test('仅在问题或标签索引中出现的旧题仍需确认删除', (t) => {
  const { at, seed, snapshot, blocked } = project(t);
  seed();
  fs.writeFileSync(at('src/data/problems.json'), '[{"id":3}]');
  fs.writeFileSync(at('src/data/tags.json'), '[{"problemIds":[4]}]');
  const report = blocked(snapshot());
  assert.match(report, /题目 #3/);
  assert.match(report, /题目 #4/);
});

test('新增、原位修订和标签重算可直接同步，重复运行产物一致，不覆盖无关文件', (t) => {
  const { at, seed, put, sync, snapshot } = project(t);
  seed(1);
  fs.mkdirSync(at('input/nowcoder'));
  fs.mkdirSync(at('src/data/flagships'));
  const keep = ['src/data/flagships/index.ts', 'public/demos/1/helper.js', 'src/content/problems/README.txt'];
  for (const file of keep) fs.writeFileSync(at(file), 'keep');
  put(1, '修订', '数组');
  put(2, '新增', '数组');
  const result = sync();
  assert.equal(result.status, 0, result.stderr);
  assert.match(fs.readFileSync(at('src/content/problems/1.md'), 'utf8'), /修订/);
  assert.match(fs.readFileSync(at('public/demos/1/index.html'), 'utf8'), /修订/);
  for (const dir of ['public/demos/1/assets', 'public/assets/problems/1']) {
    assert.match(fs.readFileSync(at(dir, 'img/a.svg'), 'utf8'), /修订/);
  }
  const tags = JSON.parse(fs.readFileSync(at('src/data/tags.json')));
  assert.deepEqual(tags.map((tag) => tag.name), ['数组']);
  assert.deepEqual(tags[0].problemIds, [1, 2]);
  for (const file of keep) assert.equal(fs.readFileSync(at(file), 'utf8'), 'keep');
  const after = snapshot();
  assert.equal(sync().status, 0);
  assert.deepEqual(snapshot(), after);
});

test('重复题号、解析错误、生成到半途出错或校验失败均不改旧产物', (t) => {
  const { at, seed, put, blocked } = project(t);
  const before = seed();
  put('01');
  assert.match(blocked(before), /重复题号/);
  fs.rmSync(at('input/01-sample'), { recursive: true });
  put(1, '待更新');
  fs.writeFileSync(at('input/2-sample/note.md'), 'bad');
  assert.match(blocked(before), /Missing YAML/);
  put(2, ' ');
  assert.match(blocked(before), /正文为空/);
  put(2);
  fs.writeFileSync(at('input/2-sample/demo.html'), '  \n');
  assert.match(blocked(before), /文件为空/);
  put(2);
  fs.writeFileSync(at('input/2-sample/assets/img/a.svg'), '');
  assert.match(blocked(before), /配图文件为空/);
});

test('第二题深层配图无法读取时，已生成的第一题也不会提前写入', {
  skip: process.getuid?.() === 0 || process.platform === 'win32',
}, (t) => {
  const { at, seed, put, blocked } = project(t);
  const before = seed();
  put(1, '待更新');
  put(2, '另一道题');
  fs.chmodSync(at('input/2-sample/assets/img/a.svg'), 0o000);
  assert.match(blocked(before), /EACCES/);
});

test('配图从文件变成同名目录仍需确认，不能用过期清单删除已改动的文件', (t) => {
  const { at, seed, blocked, snapshot } = project(t);
  const before = seed();
  const asset = at('input/1-sample/assets/img/a.svg');
  fs.unlinkSync(asset);
  fs.mkdirSync(asset);
  const report = blocked(before);
  const token = report.match(/--allow-delete=[a-f0-9]+/)[0];
  fs.writeFileSync(at('public/assets/problems/1/img/a.svg'), 'new bytes');
  assert.match(blocked(snapshot(), [token]), /已阻止删除/);
});

test('不允许通过链接把输出写到项目外部', (t) => {
  const { at, seed, sync } = project(t);
  seed();
  fs.renameSync(at('src/data'), at('other'));
  fs.symlinkSync(at('other'), at('src/data'), 'dir');
  fs.writeFileSync(at('other/tags.json'), '[]');
  const result = sync();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /src\/data/);
  assert.equal(fs.readFileSync(at('other/tags.json'), 'utf8'), '[]');
});

test('替换索引时故障可逆序回滚，若回滚也失败则保留备份并禁止覆盖', (t) => {
  const { at, seed, put, blocked, sync } = project(t);
  const before = seed();
  put(1, '新题解', '数组');
  fs.writeFileSync(at('fault.cjs'), `
    const fs = require('node:fs');
    const rename = fs.renameSync;
    fs.renameSync = (from, to) => {
      if (from.endsWith('/next/src/data/tags.json')) throw Error('injected publish failure');
      if (from.endsWith('/previous/src/data/problems.json') && fs.existsSync('fail-restore')) {
        throw Error('injected restore failure');
      }
      return rename(from, to);
    };
  `);
  assert.match(blocked(before, [], true), /injected publish failure/);
  fs.writeFileSync(at('fail-restore'), '');
  const failed = sync([], true);
  assert.equal(failed.status, 1);
  assert.match(failed.stderr, /回滚失败/);
  const backup = at('.sync-obsidian/previous/src/data/problems.json');
  assert.deepEqual(fs.readFileSync(backup), before['src/data/problems.json']);
  assert.equal(sync().status, 1);
  assert.deepEqual(fs.readFileSync(backup), before['src/data/problems.json']);
});
