import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readDelimited, cleanRows, writeCsv } from '../../src/core/clean-data.js';

test('parses BOM, CRLF, embedded lines, escaped quotes and trailing empty cells', () => {
  assert.deepEqual(readDelimited('\uFEFFName,Note,\r\nA,"line\nwith ""quotes""",\r\n'), [
    ['Name', 'Note', ''], ['A', 'line\nwith "quotes"', ''],
  ]);
  assert.deepEqual(readDelimited('one;two\n00;3', ';'), [['one', 'two'], ['00', '3']]);
  assert.deepEqual(readDelimited('a\tb', '\t'), [['a', 'b']]);
  assert.throws(() => readDelimited('"broken'), /unclosed/);
  assert.throws(() => readDelimited('"a"bad'), /Unexpected/);
});

test('cleans consistently without mutating sources or converting identifiers', () => {
  const input = [['Id', ' Name '], ['001', ' A '], [' ', ' '], ['001', 'A'], ['002']];
  const { rows, stats } = cleanRows(input, { duplicates: true });
  assert.deepEqual(rows, [['Id', 'Name'], ['001', 'A'], ['002', '']]);
  assert.deepEqual(stats, { input: 4, output: 2, blank: 1, duplicates: 1, trimmed: 4 });
  assert.equal(input[1][1], ' A ');
  assert.deepEqual(cleanRows([['a'], ['a'], ['A']], { headers: false, duplicates: true }).rows, [['a'], ['A']]);
});

test('CSV export escapes data and makes formula-like cells safe by default', () => {
  assert.equal(writeCsv([['=SUM(A1)', 'line\nnew', '"', '-12', ' +command']]), `'=SUM(A1),"line\nnew","""",-12,' +command`);
  assert.deepEqual(readDelimited(writeCsv([['A,B', 'he said "yes"']])), [['A,B', 'he said "yes"']]);
});
