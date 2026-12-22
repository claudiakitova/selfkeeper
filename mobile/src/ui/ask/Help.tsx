// How to reach a person now, for words that may mean someone is in danger (core/danger.ts): one calm sentence, my own
// people whose number I typed, the emergency numbers, and lines to talk with someone. It stands by itself, with no
// search, no photo and nothing an AI wrote beside it. The phone's dialer, its messages or the browser open only when I
// tap a row; the app sends nothing anywhere. The numbers, the countries they are for and where each was checked are in
// core/danger.ts.
//
// <Help> is the whole of it, for Ask and for any other screen: it works out by itself who I can call.

import { useMemo } from 'react';
import { Linking, View } from 'react-native';

import { helpWords, type Way } from '../../core/danger.ts';
import { telLink } from '../../core/call.ts';
import { help } from '../../core/lead.ts';
import { marksOf } from '../../core/mywords.ts';
import { Button, Card, Group, Label, Row, T } from '../kit';
import { useLife } from '../LifeContext';
import type { Lang } from './say.ts';

const open = (link: string) => void Linking.openURL(link).catch(() => undefined);
const NO_PEOPLE: never[] = [];

/** `worried`: someone else wrote it to me. `calm` is left out where the screen has said something of its own. */
export function Help({ lang = 'en', worried = false, calm = true, who = null }: { lang?: Lang; worried?: boolean; calm?: boolean; /** who wrote the message I'm worried about: their number comes first */ who?: string | null }) {
  const { life, mine, today } = useLife();
  const say = helpWords(lang === 'ru');
  const { call: known, near } = useMemo(() => help({ people: life?.people ?? NO_PEOPLE, months: life?.months, mine, today }, marksOf(mine)), [life, mine, today]);
  const call = who ? [...known].sort((a, b) => Number(b.name === who) - Number(a.name === who)) : known;
  return (
    <View style={{ gap: 14 }}>
      {calm ? (
        <Card>
          <T kind="heading" header>
            {worried ? say.worried : say.calm}
          </T>
        </Card>
      ) : null}
      {call.length ? (
        <View style={{ gap: 8 }}>
          <Label>{say.people}</Label>
          {call.map(({ name, number }) => (
            <Button key={name} title={say.call(name)} icon="phone" onPress={() => open(telLink(number) ?? '')} />
          ))}
        </View>
      ) : null}
      <Ways title={say.now} ways={say.emergency} />
      <Ways title={say.talk} ways={say.lines} />
      <T kind="small" soft>
        {[near.length ? say.near(near) : '', worried ? '' : say.other, say.quiet].filter(Boolean).join(' ')}
      </T>
    </View>
  );
}

function Ways({ title, ways }: { title: string; ways: Way[] }) {
  return (
    <View style={{ gap: 8 }}>
      <Label>{title}</Label>
      <Group>
        {ways.map((way, i) => (
          <Row key={way.link} title={way.title} detail={way.detail} icon={way.icon} tint="people" last={i === ways.length - 1} onPress={() => open(way.link)} />
        ))}
      </Group>
    </View>
  );
}
