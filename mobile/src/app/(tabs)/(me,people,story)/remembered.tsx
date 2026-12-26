// People I remember: the one place where I say that someone has died (Settings). No page of anyone living asks it, so I
// never meet it by scrolling. I look for the person, say when if I want to, and they are kept here; a tap opens their
// page. Someone my calendar knows and my chats don't can be here too, and so can any name I type.

import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { mineKey, said } from '../../../core/mine.ts';
import { goneProblem, namesToRemember } from '../../../core/mypeople.ts';
import { diedWords, goneLine, goneWhen, remembered } from '../../../core/people.ts';
import { myMessages } from '../../../core/said.ts';
import { yearlyDates } from '../../../core/today.ts';
import { DoneLine } from '../../../ui/ahead/parts';
import { goTo } from '../../../ui/go';
import { Card, Group, Row, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { FindField, Section } from '../../../ui/me/parts';
import { WordsField } from '../../../ui/people/parts';

const FEW = 8;

export default function Remembered() {
  const { life, files, mine, setMine, today } = useLife();
  const words = diedWords();
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [when, setWhen] = useState('');
  // whom I took off just now, with what I had said, so one tap puts them back
  const [off, setOff] = useState<{ name: string; said: string } | null>(null);
  // whom only my calendar knows, a moment after the page shows: it reads every line
  const [dated, setDated] = useState<string[]>([]);
  useEffect(() => {
    if (!life) return undefined;
    const wait = setTimeout(() => setDated([...new Set(yearlyDates(life, today, myMessages(files), files.me).flatMap((item) => (item.who ? [item.who] : [])))]), 50);
    return () => clearTimeout(wait);
  }, [life, files, today]);
  const kept = useMemo(() => remembered(mine), [mine]);
  const typed = query.trim();
  const found = useMemo(() => {
    if (typed.length < 2) return [];
    const low = typed.toLocaleLowerCase();
    const names = namesToRemember(life?.people ?? [], dated, typed, mine).filter((name) => !kept.includes(name));
    const same = [...names, ...kept].some((name) => name.toLocaleLowerCase() === low);
    return [...names.slice(0, FEW), ...(same ? [] : [typed])];
  }, [typed, life, mine, dated, kept]);
  const inChats = useMemo(() => new Set((life?.people ?? []).map((person) => person.name)), [life]);
  const done = () => {
    setPicked(null);
    setQuery('');
    setWhen('');
  };

  return (
    <Screen padTop={false}>
      <T soft>For someone who has passed away. Their words and photos stay. Selfkeeper never suggests writing to them, and never brings up their birthday.</T>
      {kept.length ? (
        <Group>
          {kept.map((name, i) => (
            <Row
              key={name}
              title={name}
              detail={goneLine({ name, group: false }, goneWhen(mine, name))}
              last={i === kept.length - 1}
              onPress={() => {
                if (inChats.has(name)) return goTo({ pathname: '/person/[name]', params: { name } });
                setOff({ name, said: said(mine, mineKey.personGone(name)) ?? 'yes' });
                setMine(mineKey.personGone(name), null);
              }}
              right={inChats.has(name) ? undefined : <T kind="small" soft>Take off</T>}
            />
          ))}
        </Group>
      ) : null}
      {off && !kept.includes(off.name) ? (
        <DoneLine
          title={`I took ${off.name} off this page`}
          onUndo={() => {
            setMine(mineKey.personGone(off.name), off.said);
            setOff(null);
          }}
        />
      ) : null}
      {picked ? (
        <Card style={{ gap: 10 }}>
          <T kind="subheading">{picked}</T>
          <T>{words.ask}</T>
          <T kind="small" soft>
            {words.back}
          </T>
          <WordsField
            label={words.field}
            value={when}
            onChange={setWhen}
            returned={false}
            onClear={() => setWhen('')}
            placeholder={words.example}
            action={words.save}
            problem={(typed_) => goneProblem(typed_, today)}
            onKeep={(typed_) => {
              setMine(mineKey.personGone(picked), typed_.trim() || 'yes');
              AccessibilityInfo.announceForAccessibility('Kept');
              done();
            }}
            onCancel={done}
          />
        </Card>
      ) : (
        <>
          <Section>Add someone</Section>
          <FindField value={query} onChange={setQuery} placeholder="Their name" />
          <T kind="small" soft>
            For someone living whom I’d rather not see here, their own page has “Don’t bring them up”.
          </T>
          {found.length ? (
            <Group>
              {found.map((name, i) => (
                <Row key={name} title={name === typed && found.length > 1 ? `Someone else: ${name}` : name} onPress={() => setPicked(name)} last={i === found.length - 1} />
              ))}
            </Group>
          ) : null}
        </>
      )}
    </Screen>
  );
}
