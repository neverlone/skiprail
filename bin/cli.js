#!/usr/bin/env node
'use strict';

const readline = require('readline');
const { SkipList } = require('../lib/skiplist.js');
const { createRng } = require('../lib/rng.js');

const HELP = `commands:
  insert <key> [value]   insert or update a key (numeric keys are sorted numerically)
  delete <key>           remove a key
  search <key>           print the value for a key, or "not found"
  list                   print all entries in sorted order
  render                 draw the skip list's level diagram
  stats                  print size and per-level node counts
  demo                   run the scripted walkthrough (also: node bin/cli.js demo)
                          (start with "node bin/cli.js --seed <n>" for a reproducible shape)
  help                   show this message
  exit                   quit
`;

function coerceKey(raw) {
  const n = Number(raw);
  return Number.isNaN(n) ? raw : n;
}

function makeHandler(list, out) {
  return function handle(line) {
    const parts = line.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return;
    const [cmd, ...args] = parts;

    switch (cmd) {
      case 'insert': {
        if (args.length < 1) return out('usage: insert <key> [value]');
        const key = coerceKey(args[0]);
        const value = args.length > 1 ? args.slice(1).join(' ') : key;
        list.insert(key, value);
        out(`inserted ${key} -> ${value}`);
        break;
      }
      case 'delete': {
        if (args.length < 1) return out('usage: delete <key>');
        const key = coerceKey(args[0]);
        out(list.delete(key) ? `deleted ${key}` : `${key} not found`);
        break;
      }
      case 'search': {
        if (args.length < 1) return out('usage: search <key>');
        const key = coerceKey(args[0]);
        const value = list.search(key);
        out(value === undefined ? `${key} not found` : `${key} -> ${value}`);
        break;
      }
      case 'list': {
        const entries = list.toArray();
        out(entries.length === 0 ? '(empty)' : entries.map(([k, v]) => `${k} -> ${v}`).join('\n'));
        break;
      }
      case 'render':
        out(list.render());
        break;
      case 'stats': {
        const hist = list.levelHistogram();
        const rows = hist.map(({ level, count }) => `  L${level}: ${count} node${count === 1 ? '' : 's'}`);
        out(`size: ${list.size}\n${rows.join('\n')}`);
        break;
      }
      case 'demo':
        runDemo(out);
        break;
      case 'help':
        out(HELP.trimEnd());
        break;
      case 'exit':
      case 'quit':
        return 'exit';
      default:
        out(`unknown command: ${cmd} (try "help")`);
    }
    return undefined;
  };
}

function runDemo(out) {
  const list = new SkipList({ p: 0.5, maxLevel: 8, rng: createRng(1) });
  const seed = [1, 19, 4, 12, 9, 7, 17];
  out('# building a skip list by inserting: ' + seed.join(', '));
  for (const k of seed) list.insert(k, k * k);
  out('\n# render() -- one lane per level, dashes mark skipped nodes\n' + list.render());
  out('\n# search(9)  -> ' + list.search(9));
  out('# search(11) -> ' + list.search(11));
  out('\n# delete(9)');
  list.delete(9);
  out(list.render());
  out('\n# stats\nsize: ' + list.size);
  for (const { level, count } of list.levelHistogram()) out(`  L${level}: ${count} nodes`);
}

function main() {
  const out = (s) => process.stdout.write(s + '\n');

  if (process.argv[2] === 'demo') {
    runDemo(out);
    return;
  }

  const seedFlagIndex = process.argv.indexOf('--seed');
  const seed = seedFlagIndex !== -1 ? Number(process.argv[seedFlagIndex + 1]) : undefined;
  const list = new SkipList(Number.isInteger(seed) ? { rng: createRng(seed) } : {});
  const handle = makeHandler(list, out);

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
  if (process.stdin.isTTY) {
    out('skiprail REPL. Type "help" for commands, "exit" to quit.');
    rl.setPrompt('skiprail> ');
    rl.prompt();
  }

  rl.on('line', (line) => {
    if (handle(line) === 'exit') {
      rl.close();
      return;
    }
    if (process.stdin.isTTY) rl.prompt();
  });

  rl.on('close', () => process.exit(0));
}

main();
