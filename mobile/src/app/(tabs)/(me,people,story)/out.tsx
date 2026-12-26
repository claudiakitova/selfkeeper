// Take out one chat, or everything from one service, without deleting the rest: what I took out stands on top with the way back, then my
// chats with a search, then the services something of is here. A tap opens one in its place and says what goes. core/without.ts does it.
// Opened from What's kept, from a person's page (`chat`), from Ask and from Settings.

import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { count } from '../../../core/dates.ts';
import { chatName } from '../../../core/me.ts';
import { mineKey } from '../../../core/mine.ts';
import { chatIn, outOn, servicesIn, stillHere } from '../../../core/out.ts';
import { SAMPLE_PERSON } from '../../../core/sample.ts';
import { casefold } from '../../../core/text.ts';
import { outs, serviceBy } from '../../../core/without.ts';
import { ReadingNow } from '../../../ui/add/service';
import { BackRow } from '../../../ui/ahead/parts';
import { OpenRow, ShowAll } from '../../../ui/ahead/writing';
import { goTo } from '../../../ui/go';
import { Button, Card, Group, MadeUp, Row, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { FindField, Section } from '../../../ui/me/parts';

const FIRST = 5;

export default function TakeOut() {
  const { files, fromFiles, mine, takeOut, importing, source, downloads } = useLife();
  const { chat: cameFor } = useLocalSearchParams<{ chat?: string }>();
  const [query, setQuery] = useState('');
  const [every, setEvery] = useState(false);
  const [said, setSaid] = useState('');
  const out = useMemo(() => outs(mine), [mine]);
  const gone = useMemo(() => new Set(out.map(({ key }) => key)), [out]);
  const services = useMemo(() => servicesIn(fromFiles).filter(({ service }) => !gone.has(mineKey.out('service', service.id))), [fromFiles, gone]);
  const chats = useMemo(
    () =>
      [...files.people]
        .map(([name, { messages }]) => ({ name, shown: chatName({ name, group: name.endsWith(' (group)') }), messages }))
        .sort((a, b) => Number(b.name === cameFor) - Number(a.name === cameFor) || b.messages - a.messages || a.name.localeCompare(b.name)),
    [files, cameFor],
  );
  const found = query.trim() ? chats.filter(({ shown }) => casefold(shown).includes(casefold(query.trim()))) : chats;
  const listed = every || query.trim() ? found : found.slice(0, FIRST);
  const take = (what: 'chat' | 'service', id: string, name: string) => {
    takeOut(mineKey.out(what, id), true);
    setSaid(`${name} is taken out.`);
    setQuery('');
  };
  return (
    <Screen padTop={false}>
      <T>What I take out is gone from every page and from Ask. The files I added stay as they are, so I can bring it back.</T>
      {source === 'sample' ? <MadeUp>{`${SAMPLE_PERSON} is made up. What I take out here is back when the app closes.`}</MadeUp> : null}
      {importing ? (
        <Card>
          <ReadingNow />
        </Card>
      ) : null}
      {said ? (
        <View accessibilityLiveRegion="polite">
          <T kind="small">{said}</T>
        </View>
      ) : null}

      {out.length ? (
        <>
          <Section>Taken out</Section>
          <Group>
            {out.map((one, i) => {
              const service = one.what === 'service' ? serviceBy(one.id) : null;
              const still = service && !importing ? stillHere({ held: files.held, read: fromFiles.read, computer: files.computer }, service) : null;
              const shown = service ? one.name : chatName({ name: one.name, group: one.name.endsWith(' (group)') });
              return (
                <BackRow
                  key={one.key}
                  title={shown}
                  detail={[outOn(one), still?.words].filter(Boolean).join('. ')}
                  back="Bring it back"
                  last={i === out.length - 1}
                  onPress={() => (takeOut(one.key, false), setSaid(`${shown} is back.`))}
                />
              );
            })}
          </Group>
        </>
      ) : null}

      {chats.length ? (
        <>
          <Section>A chat</Section>
          {chats.length > FIRST ? <FindField value={query} onChange={setQuery} placeholder="Find a chat" /> : null}
          {found.length ? (
            <Group>
              {listed.map(({ name, shown, messages }, i) => (
                <OpenRow key={name} title={shown} line={[count(messages, 'message'), chatIn(files, name)].filter(Boolean).join(', ')} last={i === listed.length - 1} startOpen={name === cameFor}>
                  <T kind="small">
                    {name.endsWith(' (group)')
                      ? 'Everything we wrote there goes from every page and from Ask. What I wrote here myself stays.'
                      : `Our messages go from every page and from Ask, wherever we wrote them. What I wrote here about ${shown} myself stays.`}
                  </T>
                  <Button title="Take this chat out" label={`Take out my chat with ${shown}`} kind="outline" onPress={() => take('chat', name, shown)} />
                </OpenRow>
              ))}
            </Group>
          ) : (
            <T kind="small" soft>Nobody by that name</T>
          )}
          {query.trim() ? null : <ShowAll all={found.length} shown={FIRST} every={every} words="chats" onChange={setEvery} />}
        </>
      ) : null}

      {services.length && !cameFor ? (
        <>
          <Section>A service</Section>
          <Group>
            {services.map(({ service, has }, i) => (
              <OpenRow key={service.id} title={service.name} line={has} last={i === services.length - 1}>
                <T kind="small">All of it goes from every page and from Ask. What I wrote here myself stays.</T>
                <Button title={`Take out ${service.name}`} kind="outline" onPress={() => take('service', service.id, service.name)} />
              </OpenRow>
            ))}
          </Group>
        </>
      ) : null}

      {source === 'mine' && downloads.length ? (
        <Group>
          <Row icon="archive" tint="plain" title="Files I added" detail="To delete a whole file from this phone" onPress={() => goTo('/more')} last />
        </Group>
      ) : null}
    </Screen>
  );
}
