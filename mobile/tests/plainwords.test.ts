// Words Claudia asked to change after looking at every page (Dec 26, 2026): nobody dreads, nobody knows who "we" is, and Irene writes English.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const SRC = new URL('../src/', import.meta.url);
const files = (readdirSync(SRC, { recursive: true }) as string[]).filter((name) => /\.tsx?$/u.test(name));
/** The code without its comments and without the patterns that read what somebody typed. */
const shown = (name: string) => readFileSync(new URL(name.replaceAll('\\', '/').split('/').map(encodeURIComponent).join('/'), SRC), 'utf8')
  .replace(/\/\*[\s\S]*?\*\/|(?<=^|\s)\/\/.*$/gmu, '').split('\n').filter((line) => !/\bre\(|\(\?[:<!=]|RegExp/u.test(line));

test('no page says dread, or a story we tell', () => {
  assert.ok(files.length > 200, `${files.length} files`);
  for (const name of files) for (const line of shown(name)) {
    assert.doesNotMatch(line, /\b(?:I|you|Irene|things|something) (?:am |was |'m )?dread(?:s|ed|ing)?\b|\bam I dreading|\bdread something/iu, `${name}: ${line.trim().slice(0, 160)}`);
    assert.doesNotMatch(line, /\bstor(?:y|ies) we tell|what we wrote in my chats/iu, `${name}: ${line.trim().slice(0, 160)}`);
  }
});

test('Irene writes no Russian', () => {
  assert.doesNotMatch(readFileSync(new URL('data/sample-life.json', SRC), 'utf8'), /\p{Script=Cyrillic}/u);
});
