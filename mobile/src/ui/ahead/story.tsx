// On My story, over my years: what changed while I wasn't looking, a big theme that went quiet, and the stories I named.
// The years are the heart of that page, so these are a few short rows, and none when there is nothing to say: the offer to
// name a first story stands under the years.

import { View } from 'react-native';

import { againLine, BIG_LINE, DONE_LINE, markOf, oneQuiet, quietTitle } from '../../core/quiet.ts';
import { hasWords, timesWords } from '../../core/retold.ts';
import { inShort } from '../../core/shifted.ts';
import { goTo } from '../go';
import { Group, Row } from '../kit';
import { useLife } from '../LifeContext';
import { SectionLabel } from '../story/rows';
import { useQuiet, useShifts, useStories } from './looking';

const STORIES = 2; // as many stand here; the others are behind "All our stories"

export function LookingBack() {
  const { mine, today } = useLife();
  const { found } = useShifts();
  const { all } = useQuiet();
  const { stories } = useStories();
  const quiet = all ? oneQuiet(all, mine, today) : null;
  const mark = quiet ? markOf(mine, quiet, today) : null;

  const back: Line[] = [];
  if (found?.length) back.push({ key: 'shifted', title: "What changed while I wasn't looking", detail: inShort(found), open: () => goTo('/shifted') });
  if (quiet && mark) {
    const detail = mark.state === 'again' ? againLine(mark.day!) : mark.state === 'done' ? DONE_LINE : BIG_LINE;
    back.push({ key: 'quiet', title: quietTitle(quiet, today), detail, open: () => goTo({ pathname: '/quiet/[theme]', params: { theme: quiet.theme.id } }) });
  }

  const told: Line[] = (stories ?? []).slice(0, STORIES).map(({ story, times }) => ({ key: story.id, title: story.name, detail: timesWords(times), open: () => goTo({ pathname: '/told/[story]', params: { story: story.id } }) }));
  if (stories && stories.length > STORIES) told.push({ key: 'all', title: 'All our stories', open: nameOne });

  return (
    <>
      <Lines label="Looking back" lines={back} />
      <Lines label="Stories we tell" lines={told} />
    </>
  );
}

const nameOne = () => goTo({ pathname: '/told/[story]', params: { story: 'new' } });
/** Under the years, until I have named one. */
export function NameAStory() {
  const { files } = useLife();
  const { stories } = useStories();
  if (!stories || stories.length || !hasWords(files)) return null;
  return <Lines label="Stories we tell" lines={[{ key: 'new', title: 'Name a story we tell', detail: 'The phone finds every day it was told', open: nameOne }]} />;
}

type Line = { key: string; title: string; detail?: string; open: () => void };
function Lines({ label, lines }: { label: string; lines: Line[] }) {
  if (!lines.length) return null;
  return (
    <View style={{ gap: 6 }}>
      <SectionLabel label={label} />
      <Group>
        {lines.map(({ key, title, detail, open }, i) => (
          <Row key={key} title={title} detail={detail} last={i === lines.length - 1} onPress={open} />
        ))}
      </Group>
    </View>
  );
}
