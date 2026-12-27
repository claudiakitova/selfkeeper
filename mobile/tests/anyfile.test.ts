// Files of services no reader knows: what comes out of each kind, and that what I say yes to is read like every other file (core/anyfile.ts).

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { deflateSync, strToU8, zipSync, zlibSync } from 'fflate';

import { dayAtStart, dayOfClock, orderOf, swapped } from '../src/core/anydate.ts';
import type { MonthView } from '../src/core/life.ts';
import { monthLine } from '../src/core/story.ts';
import { cantRead, cellsOf, cleanName, either, guessName, insideOf, keptLines, lookInto, otherWay, type AnyPart, type Looked } from '../src/core/anyfile.ts';
import { records } from '../src/core/ask.ts';
import { whatCame } from '../src/core/came.ts';
import { dayView, daysWithSomething } from '../src/core/day.ts';
import { fixKey, lineAt, sourceOf, sourceWords, withFixes } from '../src/core/fixes.ts';
import { buildLife } from '../src/core/life.ts';
import { keptKinds } from '../src/core/me.ts';
import { readableText } from '../src/core/pdf.ts';
import { FileLife, lifeFromJson, lifeToJson, readFiles } from '../src/core/readers.ts';
import { maybeUnknown } from '../src/core/reading.ts';

const TODAY = '2026-12-26';
const bytes = (text: string) => strToU8(text);
const look = async (name: string, content: string | Uint8Array, monthFirst = true): Promise<Looked> => {
  const data = typeof content === 'string' ? bytes(content) : content;
  return lookInto(name, name.endsWith('.zip') ? await insideOf(data) : [{ name, size: data.length, read: () => data }], TODAY, monthFirst);
};
const zip = (files: Record<string, string | Uint8Array>) => zipSync(Object.fromEntries(Object.entries(files).map(([name, text]) => [name, typeof text === 'string' ? bytes(text) : text])));
const lines = async (name: string, content: string | Uint8Array, monthFirst = true) => (await look(name, content, monthFirst)).parts.flatMap((part) => part.lines);

test('a day in every way services write it', () => {
  const day = (words: string, monthFirst = true) => dayAtStart(words, monthFirst, 2026)?.day ?? null;
  for (const words of ['2024-05-03T10:00:00Z', '2024/5/3 10:00', '2024.05.03', '20240503T100000Z', '20240503', 'May 3, 2024', 'May 3rd 2024', '3 May 2024', '3. Mai 2024', '3 мая 2024 г.', '3 de mayo de 2024', '03-May-2024', 'Friday, May 3, 2024', 'Fri, 03 May 2024 10:00:00 +0000', 'Fri May 03 10:00:00 +0000 2024', '05/03/2024', '5/3/24', '03.05.2024', '2024年5月3日']) {
    assert.equal(day(words), '2024-05-03', words);
  }
  assert.equal(day('Mar 5, 2024'), '2024-03-05'); // March, not a Tuesday in Spanish
  assert.equal(day('Mon 4 Mar 2024'), '2024-03-04');
  assert.equal(day('05/03/2024', false), '2024-03-05');
  assert.equal(day('25/03/2024'), '2024-03-25');
  for (const words of ['2024-02-30', '13/13/2024', '2031-01-01', '1024 beans', 'Maybe 3, 2024', '3 beans 2024', '192.168.1.10', '12:30', '']) assert.equal(day(words), null, words);
  assert.equal(dayOfClock('1714730400', 2026), '2024-05-03');
  assert.equal(dayOfClock('1714730400000', 2026), '2024-05-03');
  assert.equal(dayOfClock('1714730400000200', 2026), '2024-05-03');
  assert.equal(dayOfClock('1714730400.000200', 2026), '2024-05-03');
  assert.equal(dayOfClock('5551234567', 2026), null); // a phone number
  assert.equal(orderOf([dayAtStart('03/04/2024', true, 2026)!, dayAtStart('25/04/2024', true, 2026)!]), 'day');
  assert.equal(swapped('2024-03-05'), '2024-05-03');
  assert.equal(swapped('2024-03-25'), '2024-03-25');
});

test('a table: the day, what it says, and nothing of what only the service needs', async () => {
  const strava = ['Activity ID,Activity Date,Activity Name,Activity Type,Distance,Commute,Filename', ...Array.from({ length: 6 }, (_, i) => `10000${i}0,"Mar ${i + 1}, 2024, 7:12:03 AM",Morning Run,${i % 2 ? 'Run' : 'Walk'},5.0${i},false,activities/${i}.gpx`)].join('\n');
  assert.deepEqual((await lines('activities.csv', strava))[0], ['2024-03-01', 'Morning Run. Activity Type: Walk. Distance: 5.00']);
  // a bank's own lines above the table, semicolons, day first
  const bank = 'Account:;DE00 1234\n\n"Booked";"Payee";"Purpose";"Amount (EUR)"\n"25.03.2024";"Cafe Lind";"Coffee; and cake";"-4,20"\n"01.04.2024";"Green Grocer";"Beans";"-12,40"\n';
  assert.deepEqual(await lines('statement.csv', bank), [['2024-03-25', 'Cafe Lind: Coffee; and cake. Amount (EUR): -4,20'], ['2024-04-01', 'Green Grocer: Beans. Amount (EUR): -12,40']]);
  // no names over the columns, as in a Viber chat
  assert.deepEqual(await lines('leo.csv', '13/03/2024,10:00:00,Leo,+15550101,"Hi, are you home?"\n14/03/2024,10:01:00,Me,+15550102,"Yes, come over"\n'), [['2024-03-13', 'Leo: Hi, are you home?'], ['2024-03-14', 'Me: Yes, come over']]);
  // links, addresses, numbers of its own and devices say nothing to me
  const login = (await look('x.csv', 'date,url,ip,device,user_id\n2024-05-03,https://example.org/a,10.0.0.1,iPhone,123456789\n')).parts;
  assert.deepEqual(login, []);
  assert.deepEqual(cellsOf('a,"b ""c"", d"\r\ne,"f\ng"', ','), [['a', 'b "c", d'], ['e', 'f\ng']]);
  // a row without a day is counted, one of tomorrow is left out
  const [part] = (await look('mood.csv', 'Date,Note\n2024-05-03,Beans\n,Peas\n2026-12-30,Later\n2024-05-05,Soup')).parts;
  assert.deepEqual([part.lines.map(([, text]) => text), part.undated], [['Beans', 'Soup'], 1]);
});

test('days that can be read two ways are turned around', async () => {
  const text = 'Date,Note\n03/04/2024,Beans\n05/06/2024,Soup\n';
  const [us] = (await look('notes.csv', text, true)).parts;
  assert.equal(either(us), true);
  assert.deepEqual(us.lines.map(([day]) => day), ['2024-03-04', '2024-05-06']);
  assert.deepEqual(otherWay(us, TODAY).lines.map(([day]) => day), ['2024-04-03', '2024-06-05']);
  assert.deepEqual((await look('notes.csv', text, false)).parts[0].lines.map(([day]) => day), ['2024-04-03', '2024-06-05']);
  assert.equal(either((await look('notes.csv', `${text}25/06/2024,Rain\n`)).parts[0]), false); // one day settles all
});

test('data: lists inside a file, its own things left out', async () => {
  const daylio = JSON.stringify({ version: 3, dayEntries: [{ id: 1, datetime: 1714730400000, note: 'Planted <b>beans</b> &amp; peas', mood: 2 }, { id: 2, datetime: 1714816800000, note: 'Soup', mood: 1 }] });
  assert.deepEqual((await lines('backup.json', daylio)).map(([day, text]) => [day, text.replace(/ Mood.*/, '')]), [['2024-05-03', 'Planted beans & peas.'], ['2024-05-04', 'Soup.']]);
  assert.deepEqual(await lines('days.json', '{"2024-05-03":"Rain","2024-05-04":{"note":"Sun"}}'), [['2024-05-03', 'Rain'], ['2024-05-04', 'Sun']]);
  assert.deepEqual(await lines('log.jsonl', '{"at":"2024-05-03","title":"One"}\n{"at":"2024-05-04","title":"Two"}\n'), [['2024-05-03', 'One'], ['2024-05-04', 'Two']]);
  // a chat a day a file, as Slack gives it
  const slack = zip({ 'users.json': '[{"id":"U1","name":"irene"}]', 'garden/2024-05-03.json': '[{"type":"message","ts":"1714730400.0002","text":"hello"}]', 'garden/2024-05-04.json': '[{"type":"message","ts":"1714816800.0002","text":"beans?"}]' });
  const { parts, guess } = await look('Slack export.zip', slack);
  assert.deepEqual([guess, parts.map(({ name, lines: some }) => [name, some])], ['Slack', [['garden', [['2024-05-03', 'hello'], ['2024-05-04', 'beans?']]]]]);
});

test('XML: notes and a route', async () => {
  assert.deepEqual(await lines('mine.enex', '<en-export><note><title>Garden</title><content><![CDATA[<en-note><div>Beans &amp; peas</div></en-note>]]></content><created>20240503T100000Z</created></note><note><title>Soup</title><content><![CDATA[<en-note>Salt</en-note>]]></content><created>20240504T100000Z</created></note></en-export>'), [['2024-05-03', 'Garden: Beans & peas'], ['2024-05-04', 'Soup: Salt']]);
  const points = Array.from({ length: 11 }, (_, i) => `<trkpt lat="${51 + i * 0.002}" lon="0"><time>2024-05-03T06:${String(i * 3).padStart(2, '0')}:00Z</time></trkpt>`).join('');
  assert.deepEqual(await lines('a.gpx', `<gpx><trk><name>Along the river</name><type>running</type><trkseg>${points}</trkseg></trk></gpx>`), [['2024-05-03', 'Along the river, running, 2.2 km, 30 min']]);
});

test('words: a diary, a chat, a page, a letter', async () => {
  assert.deepEqual(await lines('дневник.txt', 'Мой дневник\n\n3 мая 2024 г.\nГуляли у реки.\nЧитала.\n\n4 мая 2024, суббота\nДождь.\n'), [['2024-05-03', 'Гуляли у реки. Читала.'], ['2024-05-04', 'Дождь.']]);
  assert.deepEqual(await lines('[LINE] Chat with Leo.txt', '2024/05/03(Fri)\n10:00\tLeo\tAre you home?\n10:02\tIrene\tYes\n\n2024/05/04(Sat)\n09:00\tLeo\tThanks\n'), [['2024-05-03', 'Leo: Are you home?'], ['2024-05-03', 'Irene: Yes'], ['2024-05-04', 'Leo: Thanks']]);
  assert.deepEqual(await lines('journal.md', '# 2024\n\n## Friday, May 3, 2024\n\nWalked\n\n- beans\n- soup\n\n## May 4, 2024\nRain.\n'), [['2024-05-03', 'Walked, beans, soup'], ['2024-05-04', 'Rain.']]);
  // Notion: its own number after the name, the day in a line of its own
  assert.deepEqual(await lines('Notion.zip', zip({ 'Trip ideas 3f2a9c1e5b7d4f60a1b2c3d4e5f60718.md': '# Trip ideas\n\nCreated: May 3, 2024 10:00 AM\nTags: travel\n\nLisbon in the fall.\n' })), [['2024-05-03', 'Trip ideas: Lisbon in the fall.']]);
  assert.deepEqual(await lines('2024-05-03.md', 'Planted beans.'), [['2024-05-03', 'Planted beans.']]);
  assert.equal((await look('recipes.txt', 'Soup\nWater, salt, 2 onions.\n')).why, 'no days');
  assert.deepEqual(await lines('orders.html', '<table><tr><th>Order date</th><th>Item</th></tr><tr><td>May 3, 2024</td><td>Basil &amp; pot</td></tr><tr><td>May 4, 2024</td><td>Mint</td></tr></table>'), [['2024-05-03', 'Basil & pot'], ['2024-05-04', 'Mint']]);
  assert.deepEqual(await lines('hello.eml', 'From: Leo Brooks <leo@example.org>\r\nSubject: =?utf-8?b?0J/RgNC40LLQtdGC?=\r\nDate: Fri, 03 May 2024 10:00:00 +0000\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\nCaf=C3=A9 at seven?\r\n'), [['2024-05-03', 'Leo Brooks, Привет: Café at seven?']]);
  // saved by an old Windows: every other byte is a letter
  const wide = Uint8Array.from([0xff, 0xfe, ...[...'May 3, 2024\nBeans.\nMay 4, 2024\nRain.'].flatMap((ch) => [ch.charCodeAt(0), 0])]);
  assert.deepEqual(await lines('old.txt', wide), [['2024-05-03', 'Beans.'], ['2024-05-04', 'Rain.']]);
});

test('Excel and Word', async () => {
  const sheet = '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c></row><row r="3"><c r="A3" t="s"><v>1</v></c><c r="B3" t="s"><v>2</v></c></row><row r="4"><c r="A4" s="1"><v>45415</v></c><c r="B4" t="inlineStr"><is><t>Beans</t></is></c></row><row r="5"><c r="A5" s="1"><v>45416.5</v></c><c r="B5" t="s"><v>3</v></c></row></sheetData></worksheet>';
  const book = zip({ 'xl/workbook.xml': '<workbook><sheets><sheet name="My garden" sheetId="1"/></sheets></workbook>', 'xl/sharedStrings.xml': '<sst><si><t>My log</t></si><si><t>Day</t></si><si><t>Note</t></si><si><r><t>Soup &amp; </t></r><r><t>bread</t></r></si></sst>', 'xl/styles.xml': '<styleSheet><cellXfs><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>', 'xl/worksheets/sheet1.xml': sheet });
  assert.deepEqual((await look('log.xlsx', book)).parts.map(({ name, lines: some }) => [name, some]), [['my garden', [['2024-05-03', 'Beans'], ['2024-05-04', 'Soup & bread']]]]);
  const doc = zip({ 'word/document.xml': '<w:document><w:body><w:p><w:r><w:t>May 3, 2024</w:t></w:r></w:p><w:p><w:r><w:t xml:space="preserve">Dear Leo, </w:t></w:r><w:r><w:t>it rained.</w:t></w:r></w:p></w:body></w:document>' });
  assert.deepEqual(await lines('letter.docx', doc), [['2024-05-03', 'letter: Dear Leo, it rained.']]);
});

/** A PDF with these pages, packed the way most are, each line in its place. */
function pdf(pages: string[], more = '', trailer = ''): Uint8Array {
  const parts: Uint8Array[] = [bytes(`%PDF-1.4\n1 0 obj <</Type/Catalog/Pages 2 0 R>> endobj\n2 0 obj <</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${10 + i * 2} 0 R`).join(' ')}]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>>> endobj\n3 0 obj <</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>> endobj\n4 0 obj <</Type/Font/Subtype/Type0/Encoding/Identity-H/ToUnicode 5 0 R/DescendantFonts[<</Type/Font/DW 500>>]>> endobj\n${more}`)];
  const stream = (n: number, content: string) => {
    const packed = zlibSync(bytes(content));
    parts.push(bytes(`${n} 0 obj <</Length ${packed.length}/Filter/FlateDecode>>\nstream\n`), packed, bytes('\nendstream endobj\n'));
  };
  stream(5, '1 begincodespacerange <0000> <FFFF> endcodespacerange 1 beginbfrange <0001> <0003> <0414> endbfrange 1 beginbfchar <0004> <0436> endbfchar');
  pages.forEach((content, i) => {
    parts.push(bytes(`${10 + i * 2} 0 obj <</Type/Page/Parent 2 0 R/Contents ${11 + i * 2} 0 R>> endobj\n`));
    stream(11 + i * 2, content);
  });
  parts.push(bytes(`trailer <</Root 1 0 R${trailer}>>\n%%EOF`));
  const out = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
  parts.reduce((at, part) => (out.set(part, at), at + part.length), 0);
  return out;
}

test('PDF: its lines by where they stand, a scan and a locked one said so', async () => {
  // the second column is written first, and one word is in two pieces
  const page = 'BT /F1 12 Tf 1 0 0 1 200 700 Tm (Beans \\(green\\)) Tj ET BT /F1 12 Tf 50 700 Td (05/25/2024) Tj 0 -20 Td (05/26/2024) Tj 150 0 Td [(So) 20 (up)] TJ ET';
  assert.equal(readableText(pdf([page])).text.trim(), '05/25/2024  Beans (green)\n05/26/2024  Soup');
  assert.deepEqual(await lines('statement.pdf', pdf([page])), [['2024-05-25', 'Beans (green)'], ['2024-05-26', 'Soup']]);
  assert.equal(readableText(pdf(['BT /F2 12 Tf 50 700 Td <00010004> Tj ET'])).text.trim(), 'Дж'); // letters the font has its own numbers for
  assert.equal((await look('scan.pdf', pdf(['q 100 0 0 100 0 0 cm /Im1 Do Q']))).why, 'pictures');
  assert.equal((await look('locked.pdf', pdf([page], '', '/Encrypt 9 0 R'))).why, 'locked');
  for (const broken of [bytes('%PDF-1.4'), bytes('%PDF-1.4\n1 0 obj <</Type/Catalog/Pages 1 0 R/Kids[1 0 R]>> endobj'), deflateSync(bytes(page))]) assert.equal((await look('broken.pdf', broken)).parts.length, 0);
  const whole = pdf([page, page]);
  for (let cut = 0; cut < whole.length; cut += 97) await look('cut.pdf', whole.subarray(0, cut)); // what is cut off is lost, and nothing throws
});

test('nothing to read is said in words, and why', async () => {
  const why = async (name: string, content: string | Uint8Array) => cantRead(await look(name, content));
  assert.equal(await why('voice.zip', zip({ 'a.m4a': 'x', 'b.jpg': 'y' })), "Selfkeeper can't read voice.zip yet. Nothing from it came in, and the file isn't kept on this phone.");
  assert.equal(await why('recipes.txt', 'Soup and beans\n'), "Selfkeeper found no dates in recipes.txt, so it can't tell where in my life it goes. Nothing from it came in, and the file isn't kept on this phone.");
  for (const [name, text] of [['a.json', '{"a": ['], ['b.csv', ''], ['c.xml', '<a><b'], ['d.xlsx', 'no'], ['e.docx', ''], ['f.json', 'null'], ['g.json', '[[[[]]]]'], ['h.html', '<table><tr>'], ['i.eml', ''], ['j', 'x']]) assert.equal((await look(name, text)).parts.length, 0, name);
  assert.equal(maybeUnknown([['pages in HTML (Selfkeeper reads the JSON version of a download)', 3]]), false);
  assert.equal(maybeUnknown([['photos, videos and other files Selfkeeper doesn’t read', 3]]), true);
});

test('where a file is from, as far as its name tells', () => {
  assert.deepEqual(['export_reddit_u.zip', 'strava.zip', 'export_123456.zip', 'my-garden log (2).csv', 'data.json', '[LINE] Chat with Leo.txt'].map((name) => guessName(name)), ['Reddit', 'Strava', '', 'Garden log', '', 'LINE']);
  assert.equal(cleanName('  My: old/diary, one '), 'My old diary one');
});

const said: AnyPart = { name: 'comments', lines: [['2024-05-03', 'Planted beans with Leo'], ['2024-05-03', 'Then it rained'], ['2024-06-01', 'First beans']], later: [], undated: 1, cut: 0, on: true };
const off: AnyPart = { name: 'logins', lines: [['2024-05-03', 'Berlin']], later: [], undated: 0, cut: 0, on: false };
const file = (name: string, from = 'Reddit', parts = [said, off]) => ({ name, read: () => bytes(JSON.stringify(keptLines(from, 'reddit.zip', parts))) });

test('what I say yes to is read like every other file', async () => {
  const life = await readFiles([file('Reddit.json')], [], {} as never);
  assert.deepEqual([...life.other], [['2024-05', [['2024-05-03', 'Reddit', 'Planted beans with Leo'], ['2024-05-03', 'Reddit', 'Then it rained']]], ['2024-06', [['2024-06-01', 'Reddit', 'First beans']]]]);
  assert.deepEqual([...life.read], [['lines from Reddit', 3]]);
  const came = whatCame(new FileLife(), life);
  assert.deepEqual([came.line, came.button], ['In: 3 lines from Reddit.', 'See my story']);
  // the same lines in two files count once, and a second service stays itself
  const both = await readFiles([file('Reddit.json'), file('Reddit (2).json'), file('Bank.json', 'My bank', [{ ...said, lines: said.lines.slice(0, 1) }])], [], {} as never);
  assert.deepEqual([...both.read], [['lines from Reddit', 3], ['lines from My bank', 1]]);
  assert.equal(whatCame(life, both).line, 'In: 1 line from My bank.');
  // kept and opened again
  assert.deepEqual(lifeToJson(lifeFromJson(JSON.parse(JSON.stringify(lifeToJson(both))))), lifeToJson(both));
  assert.equal('other' in (lifeToJson(new FileLife()) as object), false); // nothing changes for a life without any

  const whole = buildLife([], [], [], {} as never, life);
  assert.deepEqual([...whole.months.keys()], ['2024-05', '2024-06']);
  assert.deepEqual(dayView(whole, life, '2024-05-03', TODAY, () => null).wrote.map(({ from, text }) => [from, text]), [['from Reddit', 'Planted beans with Leo'], ['from Reddit', 'Then it rained']]);
  assert.deepEqual(daysWithSomething(whole, life, TODAY), ['2024-05-03', '2024-06-01']);
  assert.deepEqual(records(life, whole).map(({ kind, day, text }) => [kind, day, text]).slice(0, 1), [['from Reddit', '2024-05-03', 'Planted beans with Leo']]);
  assert.deepEqual(keptKinds(whole).map(({ line }) => line), ['3 lines from Reddit']);
});

test('a line of such a file can be put right, and says where it is from', async () => {
  const life = await readFiles([file('Reddit.json')], [], {} as never);
  const key = fixKey('from Reddit', '2024-06-01', 'First beans');
  assert.equal(lineAt(life, {}, key)?.words, 'First beans');
  assert.equal(sourceWords(sourceOf(life, 'from Reddit', '2024-06-01')), 'From Reddit, in Reddit.json');
  const fixed = withFixes(life, JSON.stringify([[key, '|First peas']]));
  assert.deepEqual(fixed.other.get('2024-06'), [['2024-06-01', 'Reddit', 'First peas']]);
  assert.equal(withFixes(life, JSON.stringify([[key, 'out']])).other.has('2024-06'), false);
});

test('a file no reader knows is told from the ones it knows', async () => {
  const taken = async (name: string, text: string) => (await readFiles([{ name, read: () => bytes(text) }], [], {} as never)).taken.size > 0;
  assert.equal(await taken('positions.csv', 'Company Name,Title,Started On\n'), true);
  assert.equal(await taken('daylio.csv', 'full_date,mood,note\n2024-05-03,good,Beans\n'), true);
  assert.equal(await taken('result.json', '{"chats":{"list":[]}}'), true);
  for (const [name, text] of [['activities.csv', 'Activity Date,Activity Name\n'], ['notes.txt', 'Beans'], ['x.json', '{"a":1}'], ['y.xml', '<a/>'], ['z.js', 'var a = 1'], ['damaged.json', '{']]) assert.equal(await taken(name, text), false, name);
});

test('the app is guessed from where the links go, when the name of the file says nothing', async () => {
  const table = (site: string) => ['date,permalink,body', ...Array.from({ length: 8 }, (_, i) => `2026-03-0${i + 1},https://www.${site}/r/x/${i},Line number ${i}`)].join('\n');
  const of = async (text: string) => (await lookInto('export_20261220.zip', [{ name: 'comments.csv', size: text.length, read: () => new TextEncoder().encode(text) }], '2026-12-26', true)).guess;
  assert.equal(await of(table('reddit.com')), 'Reddit');
  assert.equal(await of(table('example.org')), '');
});

test('a month that has only such lines says in its year where they are from', () => {
  const month = (more: object) => ({ month: '2026-07', notes: [], posts: [], trips: [], places: [], visited: [], talk: [], books: [], work: [], music: [], calendar: [], ...more }) as unknown as MonthView;
  const other = [['2026-07-06', 'Reddit', 'A kiln'], ['2026-07-07', 'Strava', 'Run'], ['2026-07-08', 'Reddit', 'Soup']];
  assert.equal(monthLine(month({ other })), 'From Reddit and Strava');
  assert.equal(monthLine(month({ other, notes: [{ id: 'n', date: '2026-07-01', title: 'Met Leo', note: '' }] })), 'Met Leo');
  assert.equal(monthLine(month({})), '');
});
