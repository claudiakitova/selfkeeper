// No header ends with a period, and no line under a header either when it is one sentence. Two sentences or more are a paragraph and
// keep theirs. This reads the screens themselves (src), so a new one follows the rule too.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const ts = createRequire(import.meta.url)('typescript') as typeof import('typescript');
type Node = import('typescript').Node;
type Tag = import('typescript').JsxElement | import('typescript').JsxSelfClosingElement;

const src = new URL('../src/', import.meta.url);
const files = readdirSync(src, { recursive: true }).map((name) => String(name).replaceAll('\\', '/')).filter((name) => /\.tsx?$/u.test(name));

/** The words Ask's page takes from ui/ask/say.ts, by their name there, in both languages: a header there reads {say.unknown}, not its words. */
const SAID = new Map<string, string[]>();
(function read(node: Node): void {
  if (ts.isPropertyAssignment(node)) {
    // a text, a function that gives one, or a button's words with what a screen reader says for them
    const texts = (value: Node): string[] => (ts.isArrowFunction(value) ? texts(value.body) : ts.isArrayLiteralExpression(value) ? value.elements.slice(0, 1).flatMap(texts) : ends(value));
    const name = node.name.getText();
    SAID.set(name, [...(SAID.get(name) ?? []), ...texts(node.initializer)]);
  }
  ts.forEachChild(node, read);
})(ts.createSourceFile('say.ts', readFileSync(new URL('ui/ask/say.ts', src), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS));
/** Two sentences said in large letters are a paragraph, as anywhere else. */
function fromSay(node: Node): string[] {
  if (ts.isCallExpression(node)) return fromSay(node.expression);
  return ts.isPropertyAccessExpression(node) && /^(?:say|(?:reply|life|twin)Words\()/u.test(node.getText()) ? (SAID.get(node.name.text) ?? []).filter(oneSentence) : [];
}

/** The words a value can end with: both sides of a choice, the last part of a sum or a template. */
function ends(node?: Node): string[] {
  if (!node) return [];
  const said = fromSay(node);
  if (said.length) return said;
  if (ts.isJsxExpression(node) || ts.isParenthesizedExpression(node)) return ends(node.expression);
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return [node.text];
  if (ts.isTemplateExpression(node)) return [node.getText().slice(1, -1)];
  if (ts.isConditionalExpression(node)) return [...ends(node.whenTrue), ...ends(node.whenFalse)];
  if (ts.isBinaryExpression(node)) return ends(node.right);
  return ts.isJsxText(node) ? [node.text] : [];
}
const isTag = (node?: Node): node is Tag => !!node && (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node));
const opening = (tag: Tag) => (ts.isJsxElement(tag) ? tag.openingElement : tag);
const nameOf = (tag: Tag) => opening(tag).tagName.getText();
const attribute = (tag: Tag, name: string) => {
  const found = opening(tag).attributes.properties.find((one) => one.name?.getText() === name);
  return found && ts.isJsxAttribute(found) ? found.initializer : undefined;
};
const inside = (node: Node): Node[] => (ts.isJsxElement(node) || ts.isJsxFragment(node) ? node.children.filter((child) => !ts.isJsxText(child) || child.text.trim()) : []);
const plain = (text: string) => text.replaceAll('&apos;', "'").replaceAll('&quot;', '"').replace(/\s+/gu, ' ').trim();
const dot = (text: string) => /(?<!\.)\.$/u.test(plain(text));
// a sentence that a function gives, `${so} Then more`, counts as one before the next
const oneSentence = (text: string) => !/[.!?…]["”’')]*\s+\S|\}\s+\p{Lu}/u.test(plain(text));
const header = (tag: Tag) => ['Title', 'Heading', 'Top'].includes(nameOf(tag)) || (nameOf(tag) === 'T' && ends(attribute(tag, 'kind')).some((kind) => ['display', 'title', 'heading', 'subheading'].includes(kind)));

function wrong(file: string): string[] {
  const code = readFileSync(new URL(file, src), 'utf8');
  const tree = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const out: string[] = [];
  const headers = (texts: string[]) => out.push(...texts.filter(dot).map((text) => `${file}: ${plain(text)}`));
  const under = (node: Node) => {
    const all = inside(node);
    const before = all.at(-2);
    // {words()} The app is free: what a function says stands before a new sentence, so it is a paragraph
    if (before && ts.isJsxExpression(before) && before.expression && ts.isCallExpression(before.expression) && ends(all.at(-1)).every((text) => /^\p{Lu}/u.test(plain(text)))) return;
    if (all.slice(0, -1).some((part) => ends(part).some((text) => !oneSentence(`${text} x`)))) return;
    headers(ends(all.at(-1)).filter(oneSentence));
  };
  const walk = (node: Node) => {
    if (isTag(node)) {
      for (const name of ['title', 'heading']) headers(ends(attribute(node, name)));
      headers(ends(attribute(node, 'sub')).filter(oneSentence));
      // whatever has a title or a label may have one line under it: a row of a list, a switch, a point of the introduction
      if (['title', 'label', 'heading'].some((name) => attribute(node, name)) || ['DoneLine', 'RemovedRow', 'BackRow', 'Heading'].includes(nameOf(node))) {
        for (const name of ['detail', 'note', 'hint', 'text', 'body', 'words', 'worth', 'line', 'sub']) headers(ends(attribute(node, name)).filter(oneSentence));
        if (attribute(node, 'title') && !['Screen', 'Card', 'Section'].includes(nameOf(node)) && inside(node).every((one) => !isTag(one))) under(node);
      }
      if (nameOf(node) === 'T' && header(node)) headers(ends(inside(node).at(-1)));
      if (nameOf(node) === 'Top') under(node);
      if (nameOf(node) === 'Moment') headers(ends(attribute(node, 'small')).filter(oneSentence));
    }
    if (ts.isPropertyAssignment(node) && node.name.getText() === 'title') headers(ends(node.initializer));
    // { title, detail }: a row or a card whose words are put together away from the screen
    if (ts.isObjectLiteralExpression(node)) {
      const own = new Map(node.properties.filter(ts.isPropertyAssignment).map((one) => [one.name.getText(), one.initializer]));
      if (own.has('title') || own.has('label')) for (const name of ['detail', 'sub', 'small', 'hint']) headers(ends(own.get(name)).filter(oneSentence));
    }
    const all = inside(node);
    all.forEach((one, i) => {
      const next = all[i + 1];
      if (isTag(one) && header(one) && isTag(next) && nameOf(next) === 'T' && !header(next)) under(next);
    });
    ts.forEachChild(node, walk);
  };
  walk(tree);
  return out;
}

test('the words that Ask’s page takes from say.ts are read with it', () => {
  assert.ok((SAID.get('unknown') ?? []).length === 2 && (SAID.get('notRight') ?? []).length === 0 && (SAID.get('yesGone') ?? []).length === 2, JSON.stringify([...SAID].slice(0, 5)));
});

test('no header ends with a period, and no single line under one', () => {
  assert.ok(files.length > 100, `${files.length} files`);
  assert.deepEqual(files.flatMap(wrong), []);
});
