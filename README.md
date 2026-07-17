# skiprail

A skip list — the coin-flip alternative to balanced trees — with an ASCII
level-diagram renderer and a small interactive CLI, in dependency-free
Node.js.

## What it is / why it's interesting

A [skip list](https://en.wikipedia.org/wiki/Skip_list) is a sorted linked
list with extra "express lane" levels stacked on top of it. Each node is
promoted to a higher level by an independent coin flip (probability `p`,
default `0.5`), so on average level *k* has half as many nodes as level
*k-1*. Searching starts at the top lane and drops down a level every time
the next node would overshoot the target — no rotations, no rebalancing,
just probability doing the work a red-black tree does with bookkeeping.
Expected search/insert/delete is O(log n).

skiprail implements insert/search/delete/`toArray` from scratch (`lib/skiplist.js`,
~150 lines, zero dependencies) and adds a `render()` that draws the
structure the way textbooks do — one row per level, keys aligned into
columns, dashes where a level skips over a node:

```
L4  HEAD -> ---- -> ---- ->    7 -> ---- -> ---- -> ---- -> ---- -> NIL
L1  HEAD ->    1 ->    4 ->    7 -> ---- ->   12 -> ---- -> ---- -> NIL
L0  HEAD ->    1 ->    4 ->    7 ->    9 ->   12 ->   17 ->   19 -> NIL
```

The coin flips are driven by an injectable RNG (`lib/rng.js`, a seeded
mulberry32 generator), so the demo below — and any run started with
`--seed <n>` — produces the exact same level shape every time instead of a
different random diagram per run.

## Install / run

Requires Node.js 18+. No dependencies to install.

```bash
git clone https://github.com/neverlone/skiprail.git
cd skiprail
node bin/cli.js demo     # scripted walkthrough, seeded and reproducible
node bin/cli.js          # interactive REPL
node bin/cli.js --seed 7 # REPL with a fixed coin-flip seed
npm test                 # run the test suite
```

## Usage example

```
$ node bin/cli.js demo
# building a skip list by inserting: 1, 19, 4, 12, 9, 7, 17

# render() -- one lane per level, dashes mark skipped nodes
L1  HEAD -> ---- -> ---- -> ---- ->    9 -> ---- ->   17 ->   19 -> NIL
L0  HEAD ->    1 ->    4 ->    7 ->    9 ->   12 ->   17 ->   19 -> NIL

# search(9)  -> 81
# search(11) -> undefined

# delete(9)
L1  HEAD -> ---- -> ---- -> ---- -> ---- ->   17 ->   19 -> NIL
L0  HEAD ->    1 ->    4 ->    7 ->   12 ->   17 ->   19 -> NIL

# stats
size: 6
  L1: 2 nodes
  L0: 6 nodes
```

The REPL speaks the same commands (`insert`, `delete`, `search`, `list`,
`render`, `stats`, `demo`, `help`, `exit`) and also accepts them piped
over stdin:

```
$ printf 'insert 5 apple\ninsert 2 banana\nrender\nexit\n' | node bin/cli.js
inserted 5 -> apple
inserted 2 -> banana
L0  HEAD ->    2 ->    5 -> NIL
```

You can also use it as a library:

```js
const { SkipList } = require('./lib/skiplist.js');

const list = new SkipList();
list.insert(10, 'ten').insert(3, 'three').insert(7, 'seven');
list.search(7);        // 'seven'
list.toArray();         // [[3, 'three'], [7, 'seven'], [10, 'ten']]
console.log(list.render());
```

## How it works

- `Node` holds a key/value and a `forward` array — `forward[i]` is its
  successor at level `i`. A node that only exists on level 0 has
  `forward.length === 1`.
- `_trail(key)` walks from the current top level down to 0, at each level
  advancing while the next node's key is still less than the target, and
  recording the rightmost node visited at that level. That "update" trail
  is exactly what `insert`/`delete` need to splice pointers, and its
  level-0 successor is the search result.
- `insert` picks a random level via repeated coin flips (`p` chance to go
  one level higher, capped at `maxLevel`), grows the list's `level` if
  needed, then links the new node into every level from 0 up to its own.
- `delete` re-splices the same trail around the target node, then trims
  any now-empty top levels.
- `render()` reads the sorted key order off level 0, then for each level
  from the top down prints either the key (if that node reaches this
  level) or a dash placeholder, right-aligned into fixed-width columns so
  every row lines up.

## Tests

`test/test.js` checks: sorted iteration after mixed inserts, in-place
value updates, deletion (including deleting a missing key), the empty-list
edge case, `render()`'s column alignment, and a 2000-operation randomized
run cross-checked against a plain `Map` using a seeded LCG for
reproducible failures.

```bash
$ npm test
ok - testInsertSearchSortedOrder
ok - testUpdateExistingKeyDoesNotGrow
ok - testDelete
ok - testEmptyList
ok - testLargeRandomizedAgainstReferenceMap
ok - testRenderColumnsLineUpWithBaseLevel

all 6 tests passed
```

## License

MIT © neverlone
