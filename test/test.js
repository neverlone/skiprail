'use strict';

const assert = require('node:assert');
const { SkipList } = require('../lib/skiplist.js');

function testInsertSearchSortedOrder() {
  const list = new SkipList({ p: 0.5, maxLevel: 8 });
  const keys = [50, 10, 40, 20, 30, 5, 45, 25];
  for (const k of keys) list.insert(k, `v${k}`);

  assert.strictEqual(list.size, keys.length);
  for (const k of keys) assert.strictEqual(list.search(k), `v${k}`);
  assert.strictEqual(list.search(999), undefined);

  const sortedKeys = list.toArray().map(([k]) => k);
  const expected = [...keys].sort((a, b) => a - b);
  assert.deepStrictEqual(sortedKeys, expected, 'toArray must be sorted ascending');
}

function testUpdateExistingKeyDoesNotGrow() {
  const list = new SkipList();
  list.insert(1, 'a');
  list.insert(1, 'b');
  assert.strictEqual(list.size, 1);
  assert.strictEqual(list.search(1), 'b');
}

function testDelete() {
  const list = new SkipList();
  for (const k of [1, 2, 3, 4, 5]) list.insert(k, k);

  assert.strictEqual(list.delete(3), true);
  assert.strictEqual(list.search(3), undefined);
  assert.strictEqual(list.size, 4);
  assert.deepStrictEqual(list.toArray().map(([k]) => k), [1, 2, 4, 5]);

  assert.strictEqual(list.delete(999), false, 'deleting a missing key returns false');
}

function testEmptyList() {
  const list = new SkipList();
  assert.strictEqual(list.search(1), undefined);
  assert.strictEqual(list.delete(1), false);
  assert.deepStrictEqual(list.toArray(), []);
  assert.strictEqual(list.render(), '(empty skip list)');
}

function testLargeRandomizedAgainstReferenceMap() {
  const list = new SkipList();
  const reference = new Map();
  let seed = 42;
  const rand = () => {
    // deterministic LCG so failures are reproducible
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  };

  for (let i = 0; i < 2000; i++) {
    const key = rand() % 500;
    const op = rand() % 3;
    if (op === 0) {
      reference.delete(key);
      list.delete(key);
    } else {
      reference.set(key, key * 2);
      list.insert(key, key * 2);
    }
  }

  assert.strictEqual(list.size, reference.size);
  const expectedSorted = [...reference.keys()].sort((a, b) => a - b);
  assert.deepStrictEqual(list.toArray().map(([k]) => k), expectedSorted);
  for (const [k, v] of reference) assert.strictEqual(list.search(k), v);
}

function testRenderColumnsLineUpWithBaseLevel() {
  const list = new SkipList({ p: 0.5, maxLevel: 8 });
  for (const k of [1, 4, 7, 9, 12, 17, 19]) list.insert(k, k);

  const lines = list.render().split('\n');
  const baseLine = lines[lines.length - 1];
  for (const k of [1, 4, 7, 9, 12, 17, 19]) {
    assert.ok(baseLine.includes(String(k)), `base level must show key ${k}`);
  }
  // every rendered row must be the same length (columns line up)
  const lengths = new Set(lines.map((l) => l.length));
  assert.strictEqual(lengths.size, 1, 'all rendered rows must have equal width');
}

const tests = [
  testInsertSearchSortedOrder,
  testUpdateExistingKeyDoesNotGrow,
  testDelete,
  testEmptyList,
  testLargeRandomizedAgainstReferenceMap,
  testRenderColumnsLineUpWithBaseLevel,
];

let failed = 0;
for (const t of tests) {
  try {
    t();
    console.log(`ok - ${t.name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL - ${t.name}`);
    console.error(err);
  }
}

if (failed > 0) {
  console.error(`\n${failed}/${tests.length} tests failed`);
  process.exit(1);
} else {
  console.log(`\nall ${tests.length} tests passed`);
}
