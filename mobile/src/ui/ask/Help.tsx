// How to reach a person now, for words that may mean someone is in danger (core/danger.ts): one calm sentence, my own
// people with a number I typed or have in my contacts, the emergency numbers, and lines to talk with someone. It stands
// by itself, with no search, no photo and nothing an AI wrote beside it. The phone's dialer, its messages or the browser
// open only when I tap a row; the app sends nothing anywhere. The numbers, the countries they are for and where each was
// checked are in core/danger.ts.
//
// <Help> is the whole of it, for Ask and for any other screen: it works out by itself who I can call.

import { useMemo } from 'react';
import { Linking, View } from 'react-native';

import { helpWords, nearestFirst, regionOf, type Way } from '../../core/danger.ts';
import { telLink } from '../../core/call.ts';
import { parted } from '../../core/lastwords.ts';
import { young } from '../../core/young.ts';
import { help } from '../../core/lead.ts';
import { marksOf } from '../../core/mywords.ts';
import { goTo } from '../go';
import { asHeader, Button, Card, Group, Label, Row, T } from '../kit';
import { useLife } from '../LifeContext';
import { Reach } from './Reach';
import type { Lang } from './say.ts';

const open = (link: string) => void Linking.openURL(link).catch(() => undefined);
const NO_PEOPLE: never[] = [];

/** `worried`: someone else wrote it to me. `calm` is left out where the screen has said something of its own. `came`: I
 * opened it myself, with a button, so it doesn't answer words I never said. `hurt`: someone hurts me, so the lines are the
 * ones for that, and nobody of mine is offered to call: it may be the one who does it. `now`: a heart attack or a fire can't
 * wait, so the emergency numbers come before everyone. */
export function Help({ lang = 'en', worried = false, calm = true, came = false, hurt = false, now = false, writing = false, who = null }: { lang?: Lang; worried?: boolean; calm?: boolean; came?: boolean; /** someone hurts me */ hurt?: boolean; /** it can't wait */ now?: boolean; /** I'm writing to someone right here */ writing?: boolean; /** who wrote the message I'm worried about: their number comes first */ who?: string | null }) {
  const { life, files, mine, today } = useLife();
  const say = helpWords(lang === 'ru');
  const { call, near } = useMemo(() => help({ people: life?.people ?? NO_PEOPLE, months: life?.months, mine, today, phones: files.phones, parted: (name) => parted(files, name, today), young: (name) => young(files, name) }, marksOf(mine), hurt && !worried, who), [life, files, mine, today, hurt, worried, who]);
  const region = useMemo(() => regionOf(Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''), []);
  return (
    <View style={{ gap: 14 }}>
      {calm ? (
        <Card>
          <T kind="heading" header>
            {asHeader(now ? say.urgent : worried ? say.worried : came ? say.alone : say.calm)}
          </T>
        </Card>
      ) : null}
      {now ? <Ways title={say.now} ways={nearestFirst(say.emergency, region)} /> : null}
      {call.length ? (
        <View style={{ gap: 8 }}>
          <Label>{say.people}</Label>
          {call.map(({ name, number }) => (
            <Button key={name} title={say.call(name)} icon="phone" onPress={() => open(telLink(number) ?? '')} />
          ))}
        </View>
      ) : near.length ? (
        <View style={{ gap: 8 }}>
          <Label>{say.people}</Label>
          <Group>
            {near.map((name, i) => (
              <Row key={name} title={name} detail={say.open} face={name} last={i === near.length - 1} onPress={() => goTo({ pathname: '/person/[name]', params: { name } })} />
            ))}
          </Group>
        </View>
      ) : null}
      {now || hurt || worried || writing ? null : <Reach lang={lang} />}
      {now ? null : <Ways title={say.now} ways={nearestFirst(say.emergency, region)} />}
      <Ways title={say.talk} ways={nearestFirst(hurt ? say.hurt : say.lines, region)} />
      <T kind="small" soft>
        {[worried ? '' : say.other, say.quiet].filter(Boolean).join(' ')}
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
