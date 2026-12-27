// The card on Me that asks for three birthdays when my life here begins (core/firstdays.ts). Whether it is needed is known only after every
// line was read for birthdays, so it comes a moment after Me, and once enough of them are known it never looks again.

import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { inCare } from '../../core/chapters.ts';
import { ASKED, FOR_GOOD, knownBirthdays, mayAsk, WANTED } from '../../core/firstdays.ts';
import { birthdaysFound } from '../../core/person.ts';
import { myMessages } from '../../core/said.ts';
import { goTo } from '../go';
import { Button, Card, Pill, T } from '../kit';
import { useLife } from '../LifeContext';

export function FirstBirthdays() {
  const { life, files, source, later, putOff, mine, today } = useLife();
  const [few, setFew] = useState(false);
  const may = !!life && source === 'mine' && mayAsk(later, today) && !inCare(mine, today);
  useEffect(() => {
    if (!life || !may) return undefined;
    const wait = setTimeout(() => {
      const known = knownBirthdays(birthdaysFound(life, myMessages(files)));
      setFew(known < WANTED);
      if (known >= WANTED) putOff(ASKED, FOR_GOOD);
    }, 80);
    return () => clearTimeout(wait);
  }, [life, files, may, putOff]);
  if (!may || !few) return null;
  return (
    <Card>
      <T kind="subheading">Three birthdays</T>
      <T kind="small" soft>
        Whose birthdays do I want to remember? They are the first dates of my year ahead.
      </T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 22 }}>
        <Pill title="Write them down" onPress={() => goTo('/birthdays')} />
        <Button title="Not now" kind="quiet" onPress={() => putOff(ASKED, FOR_GOOD)} />
      </View>
    </Card>
  );
}
