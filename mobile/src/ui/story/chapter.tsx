// A chapter's heading on My story, which I can make mine: tap it, and right there give the years a name and a few lines
// of my own. Until I do, it is the town and the years. My lines open the chapter.

import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { chapterThere, chapterWords } from '../../core/chapters.ts';
import { mineKey } from '../../core/mine.ts';
import { chapterLine, chapterTitle, type Chapter } from '../../core/story.ts';
import { Button, Icon, T } from '../kit';
import { useLife } from '../LifeContext';
import { useTyping } from '../me/typing';
import { useColors } from '../theme';
import { useBook } from './book';
import { Head } from './rows';

/** The heading of a chapter, my lines under it, and `children` (who was there) under those. */
export function ChapterHead({ chapter, only, keys, children }: { chapter: Chapter; only: boolean; keys: string[]; children?: ReactNode }) {
  const { mine, setMine, source } = useLife();
  const c = useColors();
  const words = chapterWords(chapter, mine, keys);
  const sample = source === 'sample';
  // what I type is kept if I leave before saving, and comes back open the next time (ui/me/typing.ts)
  const typedName = useTyping('chapter-name-typing', words.key, words.name ?? '', sample);
  const typedText = useTyping('chapter-text-typing', words.key, words.text ?? '', sample);
  const [editing, setEditing] = useState(false);
  const [closed, setClosed] = useState(false); // saved or cancelled since what I typed came back
  const name = typedName.words;
  const text = typedText.words;
  const town = chapterTitle(chapter, only);
  const title = words.name ?? town;
  // once I name it, the town still says itself under my name, with the years
  const line = words.name && chapter.place ? `${town} · ${chapterLine(chapter)}` : chapterLine(chapter);

  const open = () => {
    typedName.setWords(words.name ?? '');
    typedText.setWords(words.text ?? '');
    setEditing(true);
  };
  const finish = () => {
    typedName.done();
    typedText.done();
    setEditing(false);
    setClosed(true);
  };
  const keep = () => {
    setMine(mineKey.chapterName(words.key), name);
    setMine(mineKey.chapterText(words.key), text);
    finish();
  };
  const cancel = () => {
    finish();
    typedName.setWords(words.name ?? '');
    typedText.setWords(words.text ?? '');
  };

  if (editing || ((typedName.cameBack || typedText.cameBack) && !closed)) {
    const field = [styles.field, { backgroundColor: c.field, color: c.ink }];
    return (
      <View style={{ gap: 10, paddingHorizontal: 4 }}>
        <T kind="small" soft>
          {line}
        </T>
        <Head>
          <T kind="subheading">What I call these years</T>
        </Head>
        <TextInput
          style={field}
          value={name}
          onChangeText={typedName.setWords}
          placeholder={chapter.place ?? 'A name for these years'}
          placeholderTextColor={c.soft}
          autoFocus
          returnKeyType="next"
          accessibilityLabel="What I call these years"
        />
        <Head>
          <T kind="subheading">A few lines about them</T>
        </Head>
        <TextInput
          style={[field, { minHeight: 96, textAlignVertical: 'top' }]}
          value={text}
          onChangeText={typedText.setWords}
          placeholder="If I want"
          placeholderTextColor={c.soft}
          multiline
          accessibilityLabel="A few lines about these years"
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <View style={{ flexGrow: 1 }}>
            <Button title="Save" onPress={keep} />
          </View>
          <View style={{ flexGrow: 1 }}>
            <Button title="Cancel" kind="plain" onPress={cancel} />
          </View>
        </View>
        {words.name ? (
          <T kind="tiny" soft>
            {`To call them "${town}" again, clear the name and save.`}
          </T>
        ) : null}
      </View>
    );
  }

  return (
    <View style={{ gap: 6, paddingHorizontal: 4 }}>
      {/* the whole heading takes a tap; a screen reader hears the heading, then the pencil as its own button */}
      <Pressable accessible={false} onPress={open} style={({ pressed }) => ({ gap: 2, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ flexShrink: 1 }}>
            <Head>
              <T kind="heading" style={{ fontSize: 23, lineHeight: 29 }}>
                {title}
              </T>
            </Head>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={words.name || words.text ? `Change what I wrote about ${title}` : `Give ${title} a name of my own`}
            onPress={open}
            hitSlop={6}
            style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name="note" size={16} color={c.accent} />
          </Pressable>
        </View>
        <T kind="small" soft>
          {line}
        </T>
      </Pressable>
      {words.text ? <T style={{ marginTop: 4 }}>{words.text}</T> : null}
      <WhoWasThere chapter={chapter} />
      {children}
    </View>
  );
}

/** Under a chapter's heading, the few people of that time by first name, each opening their page: "Leo, Anna, Grandpa". */
function WhoWasThere({ chapter }: { chapter: Chapter }) {
  const { mine } = useLife();
  const book = useBook();
  const c = useColors();
  // never counted from a time I handle with care, never someone I keep quiet
  const people = useMemo(() => (book ? chapterThere(chapter, book, mine) : []), [book, chapter, mine]);
  if (!people.length) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
      <View style={{ marginRight: 8 }} accessible accessibilityLabel="Who was there">
        <Icon name="people" size={15} color={c.soft} />
      </View>
      {people.map((person, i) => (
        <Pressable
          key={person.name}
          accessibilityRole="button"
          accessibilityLabel={person.name}
          accessibilityHint="Opens their page"
          onPress={() => router.push({ pathname: '/person/[name]', params: { name: person.name } })}
          hitSlop={{ left: 6, right: 6 }}
          style={{ minHeight: 44, justifyContent: 'center' }}
        >
          <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
            {person.shown}
            <T kind="small" soft>
              {i < people.length - 1 ? ',  ' : ''}
            </T>
          </T>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17 },
});
