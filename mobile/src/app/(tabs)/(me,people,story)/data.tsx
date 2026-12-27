// My data: everything about what is in my digital self, on one page instead of at the end of Me. How much is in and the
// next step, what has grown old or may have come, another chat (which is never finished), and what is kept. Settings
// have their own button beside this one's on Me.

import { alsoIn, inWords } from '../../../core/progress.ts';
import { putOffUntil } from '../../../core/renew.ts';
import { goTo } from '../../../ui/go';
import { asHeader, Button, Group, Row, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { BuildingCard } from '../../../ui/me/building';
import { useNewer } from '../../../ui/me/newer';
import { AddNewer, AddPhotos, CopyReady, DataEnds, Importing, LimitedPhotos } from '../../../ui/me/notices';
import { Loading } from '../../../ui/start';

export default function MyData() {
  const { source, usesPhotos, life, access, today, importing, canReadPhotos, startWithPhotos, readAgain, putOff, checklist, mark } = useLife();
  const noPhotos = checklist.photos?.status === 'skip'; // also: the few I picked are enough
  const enough = () => mark('photos', { status: 'skip', on: today });
  const { now, copy, old, ends } = useNewer();
  if (!life || !now) return <Loading />;
  const sample = source === 'sample';
  const others = alsoIn(life.read, !now?.parts.some((part) => part.state === 'in'));
  const step = !sample && !!now.next; // the card with the next step has the one filled button of the page
  return (
    <Screen padTop={false}>
      <T kind="display">In my digital self</T>
      {importing ? <Importing {...importing} /> : null}
      {!step ? <T>{inWords(now)}</T> : <BuildingCard now={now} onPhotos={canReadPhotos ? startWithPhotos : null} onNoPhotos={enough} />}
      {others ? (
        <T kind="small" soft>
          {asHeader(others)}
        </T>
      ) : null}
      {!sample && !usesPhotos && canReadPhotos && !noPhotos && now.next?.why !== 'photos' ? <AddPhotos onAdd={startWithPhotos} onNo={enough} /> : null}
      {!sample && usesPhotos && access === 'limited' && !noPhotos ? <LimitedPhotos onPicked={readAgain} onEnough={enough} /> : null}
      {old ? <AddNewer {...old} onNotNow={() => putOff('today', putOffUntil(today))} /> : null}
      {/* the card above says it already when that copy is the next step */}
      {copy && !old && now.next?.why !== 'waiting' && !importing ? <CopyReady line={copy.line} /> : null}
      <Button title={life.people.length ? 'Bring in another chat' : 'Bring in a chat'} icon="message" kind={step ? 'plain' : 'primary'} onPress={() => goTo('/more?chat=1')} />
      <Button title="Add to my digital self" icon="plus" kind="plain" onPress={() => goTo('/more')} />
      {ends ? <DataEnds line={ends} /> : null}
      <Group>
        <Row icon="note" tint="photo" title="Everything I wrote" detail="My notes, lines and answers, to find, change or remove" onPress={() => goTo('/wrote')} />
        <Row icon="lock" tint="book" title="What's kept, and privacy" detail="Everything it read. Selfkeeper sends nothing" onPress={() => goTo('/kept')} last />
      </Group>
    </Screen>
  );
}
