// What I can say about someone my calendar knows and my chats don't (a parent who was never in them): that they have
// died, or that I don't want to see this again. Kept under the name with the same marks a person's page uses
// (mineKey.personGone, personQuiet), so it holds everywhere. Right on the birthday's row, and on the page of the day
// the birthday is from, where I can also take it back.

import { AccessibilityInfo, View } from 'react-native';

import { marked, mineKey } from '../../core/mine.ts';
import { calledIn } from '../../core/today.ts';
import { T } from '../kit';
import { useLife } from '../LifeContext';
import { Link } from './Memory';

export function NameMarks({ who }: { who: string }) {
  const { mine, setMine } = useLife();
  const name = calledIn(who);
  const gone = marked(mine, mineKey.personGone(who));
  const quiet = marked(mine, mineKey.personQuiet(who));
  if (gone || quiet) {
    const line = gone ? `I said that ${name} has passed away. This birthday won’t come up as one to celebrate.` : `Selfkeeper won’t bring ${name} up again.`;
    return (
      <View style={{ gap: 2 }}>
        <T kind="small">{line}</T>
        <Link
          title="Undo"
          hint={gone ? `Takes back that ${name} has passed away` : `Lets Selfkeeper bring ${name} up again`}
          onPress={() => {
            setMine(mineKey.personGone(who), null);
            setMine(mineKey.personQuiet(who), null);
          }}
        />
      </View>
    );
  }
  const say = (key: string, words: string) => {
    setMine(key, 'yes');
    AccessibilityInfo.announceForAccessibility(words);
  };
  return (
    <View>
      <Link title="If they have passed away" hint="Marks it. I can take it back right here" onPress={() => say(mineKey.personGone(who), 'Kept')} />
      <Link title="Don’t show this again" hint={`Keeps ${name} out of Today`} onPress={() => say(mineKey.personQuiet(who), 'Kept')} />
    </View>
  );
}
