import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';

// Text that reads the same in both languages.
const sameInBoth = new Set(['6 V', 'DC', 'OL', 'V', 'W', 'A', 'Ω', 'C', 'L1', 'L2', 'Motor', '']);

async function sourceFiles(dir) {
  const entries = await readdir(new URL(dir, import.meta.url), {withFileTypes:true});
  const files = await Promise.all(entries.map(entry => entry.isDirectory() ? sourceFiles(dir + entry.name + '/') :
    /\.(js|jsx)$/.test(entry.name) ? [dir + entry.name] : []));
  return files.flat();
}

// Reads one quoted string literal starting at index, returning [text, end] or null.
function readString(source, index) {
  const quote = source[index];
  if (!['\'', '"', '`'].includes(quote)) return null;
  let text = '';
  for (let i = index + 1; i < source.length; i++) {
    const char = source[i];
    if (char === '\\') { text += source[i + 1]; i++; continue; }
    if (quote === '`' && char === '$' && source[i + 1] === '{') return null;
    if (char === quote) return [text, i + 1];
    text += char;
  }
  return null;
}

// Finds say('…','…') and pair('…','…') calls whose arguments are both plain string literals.
function literalPairs(source) {
  const found = [];
  for (const match of source.matchAll(/\b(say|pair)\(\s*/g)) {
    const first = readString(source, match.index + match[0].length);
    if (!first) continue;
    const comma = source.slice(first[1]).match(/^\s*,\s*/);
    if (!comma) continue;
    const second = readString(source, first[1] + comma[0].length);
    if (!second) continue;
    const line = source.slice(0, match.index).split('\n').length;
    found.push({en:first[0], hu:second[0], line});
  }
  return found;
}

test('every inline English text has a different, non-empty Hungarian text', async () => {
  const problems = [];
  let checked = 0;
  for (const file of await sourceFiles('../src/')) {
    const source = await readFile(new URL(file, import.meta.url), 'utf8');
    for (const {en, hu, line} of literalPairs(source)) {
      checked++;
      if (!hu.trim() && en.trim()) problems.push(`${file}:${line} has no Hungarian text for "${en}"`);
      else if (en === hu && !sameInBoth.has(en.trim()) && /[a-z]{3}/i.test(en)) problems.push(`${file}:${line} repeats "${en}" in Hungarian`);
    }
  }
  assert.ok(checked > 200, `only ${checked} translated strings found; the scanner may be broken`);
  assert.deepEqual(problems, []);
});

test('the scanner reads quoted pairs and skips template text it cannot check', () => {
  const found = literalPairs(`say('Wire','Vezeték') + pair("It's on", "Be") + say(\`Lamp \${id}\`,'x') + say('Same','Same')`);
  assert.deepEqual(found.map(({en, hu}) => [en, hu]), [['Wire','Vezeték'], ["It's on",'Be'], ['Same','Same']]);
});
