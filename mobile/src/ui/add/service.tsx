// Adding data: one service's card, its steps and its row, with the button to where the steps start, "Add the file", and
// what I can say about it. After I went to a service's page from here to ask for my copy, "Did I ask for the copy?" is
// asked once when I come back. The steps for a newer copy, shorter, are in again.tsx.

import * as WebBrowser from 'expo-web-browser';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Pressable, StyleSheet, View } from 'react-native';

import { count, localDay, thousands } from '../../core/dates.ts';
import type { Part } from '../../core/progress.ts';
import { ALL_SOURCES, asksForIt, waitingLine, type Opener, type Source } from '../../core/sources.ts';
import { android } from '../device';
import { goTo } from '../go';
import { Button, Card, Chip, Icon, IconTile, T, type IconName } from '../kit';
import { useLife } from '../LifeContext';
import { hue, useColors, type Hue } from '../theme';

/** The service I just came back from, if I am to say whether I asked it for a copy. `answer` is my answer. */
export const Asking = createContext<{ id: string; answer: (asked: boolean) => void } | null>(null);

/** Who wants to know that I closed a service's page opened inside the app: the phone never left the app for it. */
const onClosed = new Set<() => void>();

/**
 * Which service to ask about, once: when I come back to the app after a button here opened its page. `away` is true when
 * I came back to this screen anew (the phone had closed the app meanwhile), so the question goes on top of the page.
 */
export function useAsking(on: boolean): { id: string; away: boolean; answer: (asked: boolean) => void } | null {
  const { takeOpened, mark } = useLife();
  const [asking, setAsking] = useState<{ id: string; away: boolean } | null>(null);
  useEffect(() => {
    if (!on) return undefined;
    const ask = (away: boolean) => {
      const id = takeOpened();
      if (id) setAsking({ id, away });
    };
    let left = false; // a question of the phone's own ("Open WhatsApp?") also takes the app from the front, but not away
    const first = setTimeout(() => (left ? undefined : ask(true)), 0);
    const watch = AppState.addEventListener('change', (state) => {
      if (state === 'background') left = true;
      if (state !== 'active' || !left) return;
      left = false;
      ask(false);
    });
    const closed = () => ask(false);
    onClosed.add(closed);
    return () => {
      clearTimeout(first);
      watch.remove();
      onClosed.delete(closed);
    };
  }, [on, takeOpened]);
  const answer = useCallback(
    (asked: boolean) => {
      if (asked && asking) mark(asking.id, { status: 'asked', on: localDay(Date.now()) });
      setAsking(null);
    },
    [asking, mark],
  );
  return asking && { ...asking, answer };
}

/** Where a service's steps start, on this phone. */
export const openerOf = (source: Source): Opener | undefined => (android && source.androidOpen ? source.androidOpen : source.open);

/** Opens where a service's steps start, and remembers it when that is a page where I ask for a copy. */
export function useOpenSource(): (source: Source, straight?: boolean) => void {
  const { source: life, setOpened } = useLife();
  const busy = useRef(false);
  return useCallback(
    (source: Source, straight = false) => {
      const where = openerOf(source);
      if (!where || busy.current) return;
      // straight to the page where the copy is made: past the app, and here in Selfkeeper, so the app doesn't take it
      const opener = straight ? { title: where.title, url: where.url } : where;
      busy.current = true;
      const asks = life === 'mine' && asksForIt(source);
      if (asks) setOpened(source.id); // before I leave: afterwards the app may no longer be running
      void openIt(opener).then((there) => {
        busy.current = false;
        if (asks && !there) setOpened(null);
      });
    },
    [life, setOpened],
  );
}

/** The second button of a service whose app makes the copy: straight to that page, and which step I go on from there. */
export function Straight({ source, step, onPress }: { source: Source; step: number; onPress: () => void }) {
  return (
    <View style={{ gap: 4 }}>
      <Button title="Go straight to the download page" kind="plain" onPress={onPress} />
      <T kind="tiny" soft>
        {`It's ${source.name} on the web, so it may ask me to sign in. There I go on from step ${step}.`}
      </T>
    </View>
  );
}

/** "Did I ask for the copy?", over the steps: they stay, because I may have come back to read the next one. */
export function DidIAsk() {
  const asking = useContext(Asking);
  if (!asking) return null;
  return (
    <View style={{ gap: 10 }} accessibilityLiveRegion="polite">
      <T kind="subheading">Did I ask for the copy?</T>
      <Button title="Yes, I asked" onPress={() => asking.answer(true)} />
      <Button title="Not yet" kind="plain" onPress={() => asking.answer(false)} />
    </View>
  );
}

/** Small letters under the steps: what else to know there. */
export function Notes({ notes }: { notes?: string[] }) {
  return (notes ?? []).map((note) => (
    <T key={note} kind="tiny" soft>
      {note}
    </T>
  ));
}

/** The service's own page about what the notes say. */
export function Help({ help }: { help?: Opener }) {
  return help ? <Button title={help.title} kind="quiet" onPress={() => void openIt(help)} /> : null;
}

/** Folded: how to have new copies come by themselves, for a service that offers it. The file is picked from Google Drive then. */
export function ByItself({ source }: { source: Source }) {
  const [open, setOpen] = useState(false);
  const { itself, name } = source;
  if (!itself) return null;
  return (
    <>
      <Button title={open ? 'Hide this' : 'Let new copies come by themselves'} label={open ? 'Hide how new copies come by themselves' : undefined} kind="quiet" onPress={() => setOpen(!open)} />
      {open ? (
        <View style={{ gap: 10 }}>
          <T kind="subheading">{itself.line}</T>
          {[...itself.steps, `When a new one is there, I tap "Add the file" and pick it from Google Drive${android ? '' : '. For that the Google Drive app has to be on this phone'}.`].map((step, i) => (
            <Numbered key={step} n={i + 1} step={step} />
          ))}
          <Notes notes={[`What ${name} has about me is then in my Google Drive too, and takes up room there. Selfkeeper itself sends nothing there.${itself.also ? ` ${itself.also}` : ''}`]} />
        </View>
      ) : null}
    </>
  );
}

/** One step with its number. */
function Numbered({ n, step }: { n: number; step: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <T kind="small" soft style={{ minWidth: 18 }}>
        {n}.
      </T>
      <T kind="small" style={{ flex: 1 }}>
        {step}
      </T>
    </View>
  );
}

/** What is being read, in place of the button that adds files. */
export function ReadingNow() {
  const { importing } = useLife();
  if (!importing) return null;
  return (
    <T kind="small">
      Reading {importing.label}
      {importing.total ? ` · ${thousands(importing.done)} of ${thousands(importing.total)} files` : '…'}
    </T>
  );
}

/** My photos as a part: in, with how many were read, or the button that reads them. */
export function PhotosCard({ part, photos, onRead }: { part: Part; photos: number; onRead?: () => void }) {
  const isIn = part.state === 'in';
  return (
    <Card>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
        <IconTile name="photo" tint="photo" size={36} />
        <View style={{ flex: 1, gap: 3 }}>
          <T kind="subheading">Photos</T>
          <T kind="small">Where and when I was, from the day and place of each photo</T>
          <Status tone={isIn ? 'book' : null}>{isIn ? (photos ? `In: ${count(photos, 'photo')}` : 'In my digital self') : part.state === 'skip' ? 'I said no to my photos' : 'Ready right away, on this phone'}</Status>
        </View>
      </View>
      {!isIn && onRead ? <Button title="Read my photos" icon="camera" onPress={onRead} /> : null}
    </Card>
  );
}

function Status({ tone, children }: { tone: Hue | null; children: string }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      {tone ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: hue[tone] }} /> : null}
      <T kind="tiny" style={tone ? { flex: 1, color: tone === 'trip' ? c.ink : hue[tone], fontWeight: '600' } : undefined} soft={!tone}>
        {children}
      </T>
    </View>
  );
}

/** Each service's icon and color on its card. */
export const LOOK: Record<string, [IconName, Hue]> = {
  google: ['globe', 'place'],
  instagram: ['camera', 'mood'],
  facebook: ['post', 'post'],
  spotify: ['music', 'book'],
  netflix: ['watch', 'watch'],
  linkedin: ['work', 'work'],
  x: ['post', 'plain'],
  whatsapp: ['message', 'book'],
  timeline: ['map', 'place'],
  chatgpt: ['ai', 'time'],
  goodreads: ['book', 'trip'],
  telegram: ['message', 'post'],
  journal: ['diary', 'note'],
  dayone: ['diary', 'post'],
  journey: ['diary', 'book'],
  claude: ['ai', 'trip'],
  signal: ['message', 'calendar'],
  snapchat: ['message', 'time'],
  tiktok: ['message', 'plain'],
  letterboxd: ['watch', 'book'],
  storygraph: ['book', 'work'],
};

/** Where the steps start: the app or settings screen the button names, if the phone has it, else the page. */
export async function openIt(opener: Opener): Promise<boolean> {
  try {
    if (android && opener.settings) {
      await Linking.sendIntent(opener.settings);
      return true;
    }
    if (opener.app) {
      await Linking.openURL(opener.app);
      return true;
    }
  } catch {
    // the app isn't on this phone: the page has the same steps
  }
  try {
    if (!android && !opener.outside) {
      // inside the app, over this screen: Apple's own Safari page, whose passwords and pages Selfkeeper can't see
      await WebBrowser.openBrowserAsync(opener.url, { dismissButtonStyle: 'done', presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET });
      onClosed.forEach((closed) => closed());
      return true;
    }
  } catch {
    // it couldn't open here: the browser can
  }
  try {
    await Linking.openURL(opener.url);
    return true;
  } catch {
    return false; // no browser to open it in: nothing more to try
  }
}

export function SourceCard({
  source,
  read,
  add,
  last,
  startOpen = false,
}: {
  source: Source;
  read: boolean;
  add?: () => void;
  /** the step after the service's own: adding the file here */
  last: string;
  startOpen?: boolean;
}) {
  const { checklist, today } = useLife();
  const [open, setOpen] = useState(startOpen);
  const asking = useContext(Asking)?.id === source.id;
  const state = checklist[source.id];
  const status = read
    ? 'In my digital self'
    : state?.status === 'asked'
      ? waitingLine(source, state.on, today)
      : state?.status === 'have'
        ? 'Downloaded: add the file'
        : state?.out
          ? 'I took it out'
          : state?.status === 'skip'
          ? "I don't use it"
          : source.wait;
  const [icon, tint] = LOOK[source.id] ?? (['download', 'plain'] as [IconName, Hue]);
  const tone: Hue | null = read ? 'book' : state?.status === 'asked' ? 'trip' : state?.status === 'have' ? 'place' : null;
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}
      >
        <IconTile name={icon} tint={tint} size={36} />
        <View style={{ flex: 1, gap: 3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <T kind="subheading" style={{ flex: 1 }}>
              {source.name}
            </T>
            <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
              <Icon name="chevron" size={13} color={hue.plain} />
            </View>
          </View>
          <T kind="small">{source.gives}</T>
          <Status tone={tone}>{status}</Status>
        </View>
      </Pressable>
      {open || asking ? <Steps source={source} read={read} add={add} last={last} /> : null}
    </Card>
  );
}

/** A service's steps, the button to where they start, "Add the file", and the marks I can set. Asking starts the count of
 * days. `noted` when the notes are above already. */
export function Steps({ source, read, add, last, noted }: { source: Source; read: boolean; add?: () => void; last: string; noted?: boolean }) {
  const { checklist, mark, importing } = useLife();
  const open = useOpenSource();
  const asking = useContext(Asking);
  const state = checklist[source.id];
  const today = () => localDay(Date.now()); // read when a chip is pressed, not while drawing
  const opener = openerOf(source);
  const own = android && source.android ? source.android : source.steps;
  // a service whose own steps already end with adding the file doesn't say it twice
  const every = own.some((step) => /\badd it here\b/i.test(step)) ? own : [...own, last];
  // once I've asked, what is left to do is the last step; how to ask is a tap away
  const [all, setAll] = useState(false);
  const back = asking?.id === source.id; // I just came back from there: every step stays in sight
  const short = !read && state?.status === 'asked' && !all && !back;
  const steps = short ? [last] : every;
  return (
    <View style={{ gap: 10 }}>
      {back ? <DidIAsk /> : null}
      {opener ? <Button title={opener.title} kind="plain" onPress={() => open(source)} /> : null}
      {opener?.straight && !short ? <Straight source={source} step={opener.straight.step} onPress={() => open(source, true)} /> : null}
      {steps.map((step, i) => (
        <View key={step} style={{ flexDirection: 'row', gap: 8 }}>
          {short ? null : (
            <T kind="small" soft style={{ width: 18 }}>
              {i + 1}.
            </T>
          )}
          <T kind="small" style={{ flex: 1 }}>
            {step}
          </T>
        </View>
      ))}
      {short || noted ? null : <Notes notes={source.notes} />}
      {short || noted ? null : <Help help={source.help} />}
      {short ? null : <ByItself source={source} />}
      {short ? <Button title="How to ask again" kind="quiet" onPress={() => setAll(true)} /> : null}
      {importing && add ? <ReadingNow /> : <Button title="Add the file" onPress={add ?? (() => undefined)} disabled={!add} />}
      {state?.out ? <Button title="Bring it back" kind="plain" onPress={() => goTo('/out')} /> : null}
      {!read && !state?.out ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {!source.computer && !source.now ? (
            <Chip
              title="I asked for it"
              on={state?.status === 'asked'}
              onPress={() => mark(source.id, state?.status === 'asked' ? null : { status: 'asked', on: today() })}
            />
          ) : null}
          <Chip
            title="I don't use it"
            on={state?.status === 'skip'}
            onPress={() => mark(source.id, state?.status === 'skip' ? null : { status: 'skip', on: today() })}
          />
        </View>
      ) : null}
    </View>
  );
}

/** A part that's in, as one line: a tap opens its steps, to add a newer copy. */
export function InRow({ part, photos, add, then, last }: { part: Part; photos: number; add?: () => void; then: string; last?: boolean }) {
  const c = useColors();
  const { checklist, ends, mark, today, source: whose } = useLife();
  const [open, setOpen] = useState(false);
  const source = ALL_SOURCES.find((s) => s.id === part.id);
  const going = part.id === 'facebook' && ends?.goOn?.size ? `${count(ends.goOn.size, 'chat')} may go on in a second file` : null;
  const stopped = checklist[part.id]?.status === 'skip';
  const [icon, tint] = source ? (LOOK[source.id] ?? (['download', 'plain'] as [IconName, Hue])) : (['photo', 'photo'] as [IconName, Hue]);
  const detail = source ? source.gives : photos ? count(photos, 'photo') : 'Where and when I was';
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={source ? { expanded: open } : undefined}
        disabled={!source}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => [styles.inRow, { backgroundColor: pressed ? c.field : 'transparent' }]}
      >
        <IconTile name={icon} tint={tint} />
        <View style={[styles.inBody, { borderBottomWidth: last && !open ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}>
          <View style={{ flex: 1, gap: 1 }}>
            <T>{part.name}</T>
            <T kind="tiny" soft={!going} lines={2} style={going ? { color: c.accent } : undefined}>
              {going ?? detail}
            </T>
          </View>
          <Icon name="check" size={16} color={hue.book} />
          {source ? (
            <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
              <Icon name="chevron" size={13} color={c.faint} />
            </View>
          ) : null}
        </View>
      </Pressable>
      {open && source ? (
        <View style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 10, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }}>
          {going ? (
            // what is missing is the second file: how to get it comes before the steps for the first one
            <>
              {(source.notes ?? []).map((note) => (
                <T key={note} kind="small">
                  {note}
                </T>
              ))}
              <Help help={source.help} />
              <T kind="subheading">For a newer first file</T>
            </>
          ) : null}
          <Steps source={source} read add={add} last={then} noted={!!going} />
          {whose === 'sample' ? null : (
            <View style={{ flexDirection: 'row' }}>
              <Chip title="I don't use it anymore" on={stopped} onPress={() => mark(source.id, stopped ? null : { status: 'skip', on: today })} />
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  inRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 16 },
  inBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, paddingRight: 16 },
});
