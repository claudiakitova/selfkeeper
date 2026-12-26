// On My story, over my years: what changed while I wasn't looking, a big theme that went quiet, and the stories I named, as the
// rows of one card. The years are the heart of that page, so there are at most four of them, and none when there is nothing to say:
// the offer to name a first story stands under the years, and so does the way back to what I let rest. A story with a hard name never stands here (core/retold.ts: onlyHere).

import { changesOff } from '../../core/comesup.ts';
import { againLine, BIG_LINE, doneThemes, markOf, oneQuiet, quietTitle, REST, RESTING } from '../../core/quiet.ts';
import { hasWords, rowWords } from '../../core/retold.ts';
import { CHANGED, inShort } from '../../core/shifted.ts';
import { goTo } from '../go';
import { Group, Row } from '../kit';
import { useLife } from '../LifeContext';
import { useQuiet, useShifts, useStories } from './looking';

const STORIES = 2; // as many stand here; with more, one does, and "All our stories" has the others

export function LookingBack() {
  const { mine, today } = useLife();
  const { found } = useShifts();
  const { all } = useQuiet();
  const { stories = [] } = useStories();
  const quiet = all ? oneQuiet(all, mine, today) : null;
  const mark = quiet ? markOf(mine, quiet, today) : null;

  const rows: Line[] = [];
  if (found?.length && !changesOff(mine, found.map(({ id }) => id))) rows.push({ key: 'shifted', title: CHANGED, detail: inShort(found), open: () => goTo('/shifted') });
  if (quiet && mark) {
    const detail = mark.state === 'again' ? againLine(mark.day!) : mark.state === 'done' ? RESTING : BIG_LINE;
    rows.push({ key: 'quiet', title: quietTitle(quiet, today), detail, open: () => goTo({ pathname: '/quiet/[theme]', params: { theme: quiet.theme.id } }) });
  }
  const may = stories.filter(({ here }) => !here);
  const some = may.slice(0, may.length === stories.length && stories.length <= STORIES ? STORIES : 1);
  for (const { story, times } of some) rows.push({ key: story.id, title: story.name, detail: rowWords(times), open: () => goTo({ pathname: '/told/[story]', params: { story: story.id } }) });
  if (stories.length > some.length) rows.push({ key: 'all', title: 'All our stories', open: nameOne });
  return <Lines lines={rows} />;
}

const nameOne = () => goTo({ pathname: '/told/[story]', params: { story: 'new' } });
/** Under the years: the offer to name a story, until I have named one, and the themes I let rest. That row names none of them: I let
 * them rest so that they don't come up. */
export function NameAStory() {
  const { files, mine } = useLife();
  const { stories } = useStories();
  const rows: Line[] = [];
  if (stories && !stories.length && hasWords(files)) rows.push({ key: 'new', title: 'Name a story we tell', detail: 'The phone finds every day it was told', open: nameOne });
  if (doneThemes(mine).length) rows.push({ key: 'rest', title: 'What I let rest', detail: 'Here I can bring it back', open: () => goTo({ pathname: '/quiet/[theme]', params: { theme: REST } }) });
  return <Lines lines={rows} />;
}

type Line = { key: string; title: string; detail?: string; open: () => void };
function Lines({ lines }: { lines: Line[] }) {
  if (!lines.length) return null;
  return (
    <Group>
      {lines.map(({ key, title, detail, open }, i) => (
        <Row key={key} title={title} detail={detail} last={i === lines.length - 1} onPress={open} />
      ))}
    </Group>
  );
}
