// Adding newer data, when what I have is months old (core/renew.ts has the rules and the words): which service to start
// with, how far each one goes, the short steps for a copy I have asked for before, what I wait for, the file being read,
// and the page once it's in.

import { router } from 'expo-router';
import { useContext, useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Newer } from '../../core/newer.ts';
import { againSteps, itsIn, lastChats, LOOK_AGAIN, nothingWords, readingWords, readyWords, stoppedLine, whyFirst, type CameRow, type Round, type Row as Service } from '../../core/renew.ts';
import { addDays } from '../../core/dates.ts';
import { asksForIt, waitingLine, type Source } from '../../core/sources.ts';
import { newMemories } from '../../core/thisday.ts';
import { android } from '../device';
import { goTo } from '../go';
import { Button, Card, Group, Icon, IconTile, Label, T, type IconName } from '../kit';
import { useLife } from '../LifeContext';
import { Bar, useLargeText } from '../me/parts';
import { hue, useColors, type Hue } from '../theme';
import { Link, Memory } from '../today/Memory';
import { ByItself, Asking, DidIAsk, Help, LOOK, Notes, openerOf, Steps, Straight, useOpenSource } from './service';

const look = (id: string): [IconName, Hue] => LOOK[id] ?? ['download', 'plain'];

/** The way to open or close something in place. */
function Arrow({ open }: { open: boolean }) {
  const c = useColors();
  return (
    <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
      <Icon name="chevron" size={13} color={c.faint} />
    </View>
  );
}

// ---------- the card on top ----------

/** What ends when, why a newer copy, and the one to start with. */
export function StartCard({ title, worth, going, onStart, onFile, onStop }: {
  title: string;
  worth: Service[];
  /** I've already asked for one of them: this is the next one */
  going: boolean;
  onStart: () => void;
  onFile?: () => void;
  onStop: () => void;
}) {
  const [{ source }] = worth;
  return (
    <Card tint="accent">
      <T kind="heading" header>
        {title}
      </T>
      <T kind="small">
        Each service can give me a copy of my data, as a file. I ask for new ones here. What I already have stays, and what is in both
        copies counts once.
      </T>
      <Button title={`${going ? 'Go on with' : 'Start with'} ${source.name}`} onPress={onStart} />
      <T kind="tiny" soft>
        {whyFirst(worth, going)}
      </T>
      {onFile ? <Link title="I have a file already" hint="Opens my files, to pick what I downloaded" onPress={onFile} /> : null}
      <Link title={`I don't use ${source.name} anymore`} hint="Keeps what I added and asks for no newer copy" onPress={onStop} />
    </Card>
  );
}

/** Nothing is worth a newer copy: said calmly, with what I'd still find below. */
export function NothingNow({ now, waiting }: { now: Round; waiting: boolean }) {
  const { title, text } = nothingWords(now, waiting);
  return (
    <Card tint="accent">
      <T kind="heading" header>
        {title}
      </T>
      <T kind="small">{text}</T>
    </Card>
  );
}

/** Right after "I don't use it anymore": what that means, and the way back. */
export function StoppedNow({ name, onUndo }: { name: string; onUndo: () => void }) {
  return (
    <View>
      <T kind="small" soft>
        {stoppedLine(name)}
      </T>
      <Link title="Undo" hint={`Asks for newer copies from ${name} again`} onPress={onUndo} />
    </View>
  );
}

/** A copy I asked for that may be here. */
export function ReadyCard({ asked, onAdd }: { asked: { source: Source; on: string }; onAdd?: () => void }) {
  const { today, putOff } = useLife();
  const { title, text, no } = readyWords(asked, today);
  return (
    <Card tint="accent">
      <T kind="heading" header>
        {title}
      </T>
      <T kind="small">{text}</T>
      <Button title="Add the file" icon="download" onPress={onAdd ?? (() => undefined)} disabled={!onAdd} />
      <View style={{ alignSelf: 'center' }}>
        <Link title={no} hint={`Puts ${asked.source.name} under Waiting for a copy`} onPress={() => putOff(`look:${asked.source.id}`, addDays(today, LOOK_AGAIN))} />
      </View>
    </Card>
  );
}

/** The file being read, in place of the card on top. */
export function ReadingCard() {
  const { importing } = useLife();
  const c = useColors();
  if (!importing) return null;
  const { title, text } = readingWords(importing);
  return (
    <Card tint="accent">
      <T kind="heading" header>
        {title}
      </T>
      {importing.total ? (
        <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: importing.total, now: importing.done }}>
          <Bar done={importing.done} total={importing.total} track={c.card} />
        </View>
      ) : null}
      <T kind="small">{text}</T>
    </Card>
  );
}

// ---------- one service ----------

/** The short steps for a newer copy; every step when I ask for them, or when the short ones wouldn't be enough. */
function AgainSteps({ service, plain, add, last, onSkip, onStop }: { service: Service; plain?: boolean; add?: () => void; last: string; onSkip?: () => void; onStop: () => void }) {
  const { mine, importing } = useLife();
  const asking = useContext(Asking);
  const open = useOpenSource();
  const [every, setEvery] = useState(false);
  const { source, holding } = service;
  const short = againSteps(source, holding, android);
  const skip = onSkip ? <Link title="Skip it this time" hint="Puts it under These can wait for three months" onPress={onSkip} /> : null;
  const stop = <Link title="I don't use it anymore" hint="Keeps what I added and asks for no newer copy" onPress={onStop} />;
  if (every || !short) {
    return (
      <View style={{ gap: 10 }}>
        <Steps source={source} read add={add} last={last} />
        <View style={styles.links}>
          {short ? <Link title="Show the short steps" onPress={() => setEvery(false)} /> : null}
          {skip}
          {stop}
        </View>
      </View>
    );
  }
  const opener = source.computer ? undefined : openerOf(source); // a page or an app of the computer opens there, not here
  const chats = source.id === 'whatsapp' ? lastChats(holding, mine) : '';
  const asks = asksForIt(source) && !source.computer;
  return (
    <View style={{ gap: 10 }}>
      {asking?.id === source.id ? <DidIAsk /> : null}
      <T kind="small">{`${chats || 'I did this before.'} ${short.where}:`}</T>
      {short.steps.map((step, i) => (
        <View key={step} style={{ flexDirection: 'row', gap: 8 }}>
          <T kind="small" soft style={{ minWidth: 18 }}>
            {i + 1}.
          </T>
          <T kind="small" style={{ flex: 1 }}>
            {step}
          </T>
        </View>
      ))}
      {opener ? <Button title={opener.title} kind={plain ? 'plain' : 'primary'} onPress={() => open(source)} /> : null}
      {opener?.straight ? <Straight source={source} step={opener.straight.again} onPress={() => open(source, true)} /> : null}
      {asks ? (
        <T kind="tiny" soft>{`${source.asked!.says} The file comes later${source.email ? ', by email' : ''}.`}</T>
      ) : (
        <Button title="Add the file" icon="download" kind="plain" onPress={add ?? (() => undefined)} disabled={!add || !!importing} />
      )}
      <Notes notes={source.notes?.slice(0, 1)} />
      <Help help={source.help} />
      <ByItself source={source} />
      <View style={styles.links}>
        <Link title="Show every step" onPress={() => setEvery(true)} />
        {skip}
        {stop}
      </View>
    </View>
  );
}

const subtitle = ({ detail, to }: Service) => `${detail.slice(0, detail.lastIndexOf('. '))}${to ? `, ${to}` : ''}`;

/** One service open on a card of its own: the one I start with, or one to do while I wait for another. */
export function ServiceCard({ service, plain, add, last, onSkip, onStop, onClose }: {
  service: Service;
  plain?: boolean;
  add?: () => void;
  last: string;
  onSkip?: () => void;
  onStop: () => void;
  onClose?: () => void;
}) {
  const { source } = service;
  const [closed, setClosed] = useState(false);
  const [icon, tint] = look(source.id);
  const large = useLargeText();
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: !closed }}
        onPress={onClose ?? (() => setClosed(!closed))}
        style={{ flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 44 }}
      >
        {large ? null : <IconTile name={icon} tint={tint} size={36} />}
        <View style={{ flex: 1, gap: 1 }}>
          <T kind="subheading">{source.name}</T>
          <T kind="small" soft>
            {subtitle(service)}
          </T>
        </View>
        <Arrow open={!closed} />
      </Pressable>
      {closed ? null : <AgainSteps service={service} plain={plain} add={add} last={last} onSkip={onSkip} onStop={onStop} />}
    </Card>
  );
}

/** A row with an icon, words, how far it goes on the right (under the name in large text), and what it opens in place. */
function OpenRow({ icon, tint, title, right, detail, last, done, children }: {
  icon: IconName;
  tint: Hue;
  title: string;
  right?: string;
  detail: string;
  last: boolean;
  /** up to date: a check instead of nothing */
  done?: boolean;
  children?: ReactNode;
}) {
  const c = useColors();
  const large = useLargeText();
  const [open, setOpen] = useState(false);
  const border = { borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line };
  return (
    <View>
      <Pressable
        accessibilityRole={children ? 'button' : undefined}
        accessible
        accessibilityLabel={[title, right, detail, done ? 'Up to date' : ''].filter(Boolean).join('. ')}
        accessibilityState={children ? { expanded: open } : undefined}
        disabled={!children}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => [styles.row, { backgroundColor: pressed ? c.field : 'transparent' }]}
      >
        {large ? null : <IconTile name={icon} tint={tint} />}
        <View style={[styles.body, open ? null : border]}>
          <View style={{ flex: 1, gap: 1 }}>
            <View style={large ? null : { flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
              <T style={large ? null : { flex: 1 }}>{title}</T>
              {right ? (
                <T kind="tiny" soft>
                  {right}
                </T>
              ) : null}
            </View>
            <T kind="tiny" soft>
              {detail}
            </T>
          </View>
          {done ? <Icon name="check" size={16} color={hue.book} /> : null}
          {children ? <Arrow open={open} /> : null}
        </View>
      </Pressable>
      {open ? <View style={[{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 12 }, border]}>{children}</View> : null}
    </View>
  );
}

/** Services as rows, each opening its short steps in place. */
export function ServiceRows({ services, done, add, last, onSkip, onStop }: {
  services: Service[];
  done?: boolean;
  add?: () => void;
  last: string;
  onSkip?: (id: string) => void;
  onStop: (id: string) => void;
}) {
  return services.map((service, i) => {
    const { source, to, detail } = service;
    const [icon, tint] = look(source.id);
    return (
      <OpenRow key={source.id} icon={icon} tint={tint} title={source.name} right={to} detail={detail} last={i === services.length - 1} done={done}>
        <AgainSteps service={service} add={add} last={last} onSkip={onSkip && (() => onSkip(source.id))} onStop={() => onStop(source.id)} />
      </OpenRow>
    );
  });
}

/** Services I no longer use, with what they brought: each opens the way back. */
export function StoppedRows({ services, onAgain }: { services: Service[]; onAgain: (id: string) => void }) {
  return services.map(({ source, to, detail }, i) => {
    const [icon, tint] = look(source.id);
    return (
      <OpenRow key={source.id} icon={icon} tint={tint} title={source.name} right={to} detail={detail} last={i === services.length - 1}>
        <Link title="I use it again" hint="Asks for newer copies again" onPress={() => onAgain(source.id)} />
      </OpenRow>
    );
  });
}

/** The copies I wait for: when I asked, what to expect, and adding the file when it comes. */
export function WaitingRows({ asked, add, last }: { asked: { source: Source; on: string }[]; add?: () => void; last: string }) {
  const { today } = useLife();
  return (
    <Group>
      {asked.map(({ source, on }, i) => {
        const [icon, tint] = look(source.id);
        return (
          <OpenRow key={source.id} icon={icon} tint={tint} title={source.name} detail={waitingLine(source, on, today)} last={i === asked.length - 1}>
            <Waiting source={source} add={add} last={last} />
          </OpenRow>
        );
      })}
    </Group>
  );
}

function Waiting({ source, add, last }: { source: Source; add?: () => void; last: string }) {
  const { mark, importing } = useLife();
  const [every, setEvery] = useState(false);
  return (
    <View style={{ gap: 10 }}>
      {every ? (
        <Steps source={source} read add={add} last={last} />
      ) : (
        <>
          <T kind="small">{last}</T>
          <Button title="Add the file" icon="download" onPress={add ?? (() => undefined)} disabled={!add || !!importing} />
        </>
      )}
      <View style={styles.links}>
        <Link title={every ? 'Hide the steps' : 'Show every step'} hint="How to ask for the copy again" onPress={() => setEvery(!every)} />
        <Link title="I didn't ask" hint="Takes it off this list" onPress={() => mark(source.id, null)} />
      </View>
    </View>
  );
}

// ---------- it's in ----------

const ROW_LOOK: Record<string, [IconName, Hue]> = {
  calendar: ['calendar', 'calendar'],
  seen: ['watch', 'watch'],
  searched: ['search', 'search'],
  kept: ['note', 'note'],
  texts: ['message', 'book'],
  email: ['message', 'plain'],
  moods: ['mood', 'mood'],
  hours: ['time', 'time'],
  cycle: ['cycle', 'people'],
  health: ['moon', 'time'],
};

const goRow = ({ go }: CameRow) =>
  go.to === 'person' ? goTo({ pathname: '/person/[name]', params: { name: go.name } }) : go.to === 'people' ? router.navigate('/(people)/people') : goTo(`/month/${go.month}`);

/** The page once a newer copy was read: how much more of my life is here, one moment of it, and each thing that came. */
export function ItsIn({ said, newer, problems }: { said: NonNullable<ReturnType<typeof itsIn>>; newer: Newer; problems: string[] }) {
  const { life, today, mine } = useLife();
  const cards = useMemo(() => (life ? newMemories(life, newer.told, today, mine) : []), [life, newer, today, mine]);
  const { title, span, rows, month } = said;
  return (
    <>
      <View style={{ gap: 2 }}>
        <T kind="display" header>
          {title}
        </T>
        {span ? (
          <T kind="small" soft>
            {span}
          </T>
        ) : null}
      </View>
      {problems.length ? (
        <Card tint="note">
          {problems.map((line) => (
            <T key={line} kind="small">
              {line}
            </T>
          ))}
        </Card>
      ) : null}
      {cards.length ? <Memory cards={cards} sample={false} placeOf={() => null} onAll={null} another={{ title: 'Another one', hint: 'Shows something else that is new' }} /> : null}
      {month ? <Button title="See these months in My story" onPress={() => goTo(`/month/${month}`)} /> : null}
      <Label>What came in</Label>
      <Group>
        {rows.map((row, i) => (
          <CameLine key={row.id} row={row} last={i === rows.length - 1} />
        ))}
      </Group>
      <T kind="small" soft>
        {newer.unsure ? 'Everything from before is still here.' : 'Everything from before is still here. What was in both copies counts once.'}
      </T>
    </>
  );
}

function CameLine({ row, last }: { row: CameRow; last: boolean }) {
  const c = useColors();
  const large = useLargeText();
  const [icon, tint] = ROW_LOOK[row.id] ?? look(row.id);
  return (
    <Pressable accessibilityRole="button" onPress={() => goRow(row)} style={({ pressed }) => [styles.row, { backgroundColor: pressed ? c.field : 'transparent' }]}>
      {large ? null : <IconTile name={icon} tint={tint} />}
      <View style={[styles.body, { borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}>
        <View style={{ flex: 1, gap: 1 }}>
          <T>{row.title}</T>
          <T kind="tiny" soft>
            {row.detail}
          </T>
        </View>
        <Icon name="chevron" size={14} color={c.faint} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 16 },
  body: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingRight: 16 },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 20 },
});
