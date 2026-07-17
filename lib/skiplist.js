'use strict';

const DEFAULT_P = 0.5;
const DEFAULT_MAX_LEVEL = 16;

class Node {
  constructor(key, value, level) {
    this.key = key;
    this.value = value;
    // forward[i] = next node at level i. Node lives on levels 0..level.
    this.forward = new Array(level + 1).fill(null);
  }
  get level() {
    return this.forward.length - 1;
  }
}

/**
 * A classic randomized skip list: a sorted linked structure where each node
 * is promoted to higher "express lane" levels by independent coin flips.
 * Expected O(log n) search/insert/delete without any rebalancing.
 */
class SkipList {
  constructor({ p = DEFAULT_P, maxLevel = DEFAULT_MAX_LEVEL, rng = Math.random } = {}) {
    this.p = p;
    this.maxLevel = maxLevel;
    this.rng = rng; // injectable so callers can get reproducible level shapes
    this.level = 0; // highest level currently in use
    this.head = new Node(null, null, maxLevel);
    this.size = 0;
  }

  _randomLevel() {
    let lvl = 0;
    while (this.rng() < this.p && lvl < this.maxLevel) lvl++;
    return lvl;
  }

  // Walk from the top level down, collecting the rightmost node at each
  // level whose key is still < target. That trail is what insert/delete
  // need to splice pointers, and its base gives us the search result.
  _trail(key) {
    const update = new Array(this.maxLevel + 1).fill(this.head);
    let x = this.head;
    for (let i = this.level; i >= 0; i--) {
      while (x.forward[i] !== null && x.forward[i].key < key) {
        x = x.forward[i];
      }
      update[i] = x;
    }
    return update;
  }

  search(key) {
    const update = this._trail(key);
    const candidate = update[0].forward[0];
    if (candidate !== null && candidate.key === key) return candidate.value;
    return undefined;
  }

  has(key) {
    const update = this._trail(key);
    const candidate = update[0].forward[0];
    return candidate !== null && candidate.key === key;
  }

  insert(key, value) {
    const update = this._trail(key);
    const existing = update[0].forward[0];
    if (existing !== null && existing.key === key) {
      existing.value = value;
      return this;
    }

    const lvl = this._randomLevel();
    if (lvl > this.level) {
      for (let i = this.level + 1; i <= lvl; i++) update[i] = this.head;
      this.level = lvl;
    }

    const node = new Node(key, value, lvl);
    for (let i = 0; i <= lvl; i++) {
      node.forward[i] = update[i].forward[i];
      update[i].forward[i] = node;
    }
    this.size++;
    return this;
  }

  delete(key) {
    const update = this._trail(key);
    const target = update[0].forward[0];
    if (target === null || target.key !== key) return false;

    for (let i = 0; i <= this.level; i++) {
      if (update[i].forward[i] !== target) continue;
      update[i].forward[i] = target.forward[i];
    }
    while (this.level > 0 && this.head.forward[this.level] === null) {
      this.level--;
    }
    this.size--;
    return true;
  }

  /** Sorted [key, value] pairs, read off the base (level 0) lane. */
  toArray() {
    const out = [];
    let x = this.head.forward[0];
    while (x !== null) {
      out.push([x.key, x.value]);
      x = x.forward[0];
    }
    return out;
  }

  /** How many nodes live on each level, top to bottom. */
  levelHistogram() {
    const counts = new Array(this.level + 1).fill(0);
    let x = this.head.forward[0];
    while (x !== null) {
      for (let i = 0; i <= x.level; i++) counts[i]++;
      x = x.forward[0];
    }
    return counts.reverse().map((count, idx) => ({ level: this.level - idx, count }));
  }

  /**
   * Render the classic skip-list diagram: one row per level, keys aligned
   * into columns by their position in the base list, dashes standing in
   * for nodes that were skipped at that level.
   */
  render() {
    const keys = this.toArray().map(([k]) => k);
    if (keys.length === 0) return '(empty skip list)';

    const colWidth = Math.max(4, ...keys.map((k) => String(k).length));
    const pad = (s) => String(s).padStart(colWidth, ' ');
    const dashes = '-'.repeat(colWidth);

    const lines = [];
    for (let lvl = this.level; lvl >= 0; lvl--) {
      let x = this.head.forward[0];
      const cells = [];
      while (x !== null) {
        cells.push(x.level >= lvl ? pad(x.key) : dashes);
        x = x.forward[0];
      }
      lines.push(`L${lvl}  HEAD -> ${cells.join(' -> ')} -> NIL`);
    }
    return lines.join('\n');
  }
}

module.exports = { SkipList };
