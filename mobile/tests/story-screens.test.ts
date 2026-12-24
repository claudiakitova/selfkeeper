// My story's screens, read from their own code, since they can't be rendered in Node: every button is at least 44
// points to tap, a heading is never hidden inside a button, and nothing I type is lost if I leave before saving.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const src = new URL('../src/', import.meta.url);
const group = 'app/(tabs)/(home,story,people,me)/';
const files = [
  ...readdirSync(new URL('ui/story/', src)).filter((f) => f.endsWith('.tsx')).map((f) => `ui/story/${f}`),
  'ui/parts.tsx',
  'app/(tabs)/(story)/story.tsx',
  'app/photo/[id].tsx',
  `${group}homes.tsx`,
  `${group}undated.tsx`,
  ...['year/[year].tsx', 'month/[month].tsx', 'trip/[id].tsx', 'chapter/[from].tsx'].map((f) => group + f),
];
const code = (file: string) => readFileSync(new URL(file, src), 'utf8');

/** Each <Pressable ...> opening tag in a file, as text. */
function pressables(text: string): string[] {
  const out: string[] = [];
  for (let at = text.indexOf('<Pressable'); at >= 0; at = text.indexOf('<Pressable', at + 1)) {
    let depth = 0;
    let end = at;
    for (; end < text.length; end++) {
      const ch = text[end];
      if (ch === '{') depth++;
      else if (ch === '}') depth--;
      else if (ch === '>' && depth === 0 && text[end - 1] !== '=') break;
    }
    out.push(text.slice(at, end + 1));
  }
  return out;
}

/** What a Pressable shows: its children up to its own closing tag, without the tags. */
function body(text: string, tag: string): string {
  const at = text.indexOf(tag) + tag.length;
  return text.slice(at, text.indexOf('</Pressable>', at));
}

const TALL = /minHeight: (4[4-9]|[5-9]\d)|height: (4[4-9]|[5-9]\d)|paddingVertical: 1[2-9]|padding: 1[2-9]|styles\.(row|step)|<Thumb|size=\{size\}/;
const WIDE = /minWidth: (4[4-9]|[5-9]\d)|width: (4[4-9]|[5-9]\d)|paddingHorizontal: (1[2-9]|[2-9]\d)|padding: 1[2-9]|styles\.(row|step)|<Thumb/;

test('every button on My story is at least 44 points tall, and as wide when it shows only a name or a number', () => {
  const small: string[] = [];
  for (const file of files) {
    const text = code(file);
    for (const tag of pressables(text)) {
      if (tag.includes('accessible={false}') || !tag.includes('accessibilityRole="button"')) continue;
      const shows = body(text, tag);
      if (!TALL.test(tag + shows)) small.push(`short: ${file}: ${tag.slice(0, 90).replace(/\s+/g, ' ')}`);
      // a button that sits beside others in a row and shows only a value from the data (a name can be one letter, "Mom"
      // is narrow) needs its own width; words written out ("Show 3 more") or a whole-width row are wide enough
      const before = text.slice(Math.max(0, text.indexOf(tag) - 400), text.indexOf(tag));
      const inRow = /flexDirection: 'row'[^]*\.map\(/.test(before) && !/alignSelf: 'stretch'/.test(tag);
      const plain = shows.replace(/<[^>]*>/g, ' ');
      const words = /(^|\})[^{}]*[A-Za-z]{3,}/.test(plain) || /['"`][^'"`]*[A-Za-z]{3,}/.test(plain);
      if (inRow && !words && !WIDE.test(tag + shows)) small.push(`narrow: ${file}: ${tag.slice(0, 90).replace(/\s+/g, ' ')}`);
    }
  }
  assert.deepEqual(small, []);
});

test('a heading is never inside a button', () => {
  for (const file of files) {
    const text = code(file);
    for (const tag of pressables(text)) {
      if (tag.includes('accessible={false}') || !tag.includes('accessibilityRole="button"')) continue;
      const shows = body(text, tag);
      assert.ok(!/<Head>|accessibilityRole="header"/.test(shows), `${file}: ${tag.slice(0, 120)}`);
    }
  }
});

test('every field on My story keeps what I typed if I leave before saving', () => {
  const lost: string[] = [];
  for (const file of files) {
    const text = code(file);
    // the words that come from ui/me/typing.ts in this file
    const kept = new Set<string>();
    for (const m of text.matchAll(/const \{ words(?:: (\w+))?[^}]*\} = useTyping\(/g)) kept.add(m[1] ?? 'words');
    for (const m of text.matchAll(/const (\w+) = useTyping\(/g)) kept.add(`${m[1]}.words`);
    for (const m of text.matchAll(/const (\w+) = (?:\w+\()?(\w+)\.words\)?;/g)) if (kept.has(`${m[2]}.words`)) kept.add(m[1]);
    // a field's value is kept words, or a part of a kept form ("form.place", "form[year]")
    // YearField (ui/story/when.tsx) only draws what its screen keeps: its value is checked there
    for (const m of file === 'ui/story/when.tsx' ? [] : text.matchAll(/<(?:TextInput|YearField)[^]*?value=\{([\w.]+)(?:\[\w+\])?\}/g)) {
      const root = m[1].split('.')[0];
      if (!kept.has(m[1]) && !kept.has(root)) lost.push(`${file}: ${m[1]}`);
    }
  }
  assert.deepEqual(lost, []);
});

test('a chapter with no home known and a year with nothing in my words offer "Tell it"', () => {
  const tell = code('ui/story/remember.tsx');
  assert.match(tell, /export function TellIt[^]*goTo\('\/question'\)[^]*Tell it/);
  assert.match(code(`${group}chapter/[from].tsx`), /!chapter\.place && !chapter\.before \? <TellIt \/>/);
  assert.match(code(`${group}year/[year].tsx`), /Nothing in my own words for \{year\.year\} yet\.\s*<\/T>\s*<TellIt \/>/);
});

test('a day of 3,000 notes and a long year show a first part, then "Show more"', () => {
  assert.match(code('ui/story/more.tsx'), /items\.slice\(0, /);
  assert.match(code(`${group}day/[day].tsx`), /<More items=\{/);
  assert.match(code('ui/day/parts.tsx'), /<More items=\{/);
  assert.match(code('ui/parts.tsx'), /<More items=\{/);
});

test('"Say where I lived" opens the form itself, not a page with one more button', () => {
  assert.match(code('app/(tabs)/(story)/story.tsx') + code('ui/story/views.tsx') + code('ui/story/chapter.tsx') + code('ui/story/remember.tsx'), /\/homes\?say=1/);
});
