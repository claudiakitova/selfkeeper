// The last word of a button or a line, whole on Android 15 and later. Since then a text gets extra room where letters stick
// out past their width ("k", "f", italics), but React Native measures it without that room (setUseBoundsForWidth is never
// called in its TextLayoutManager.kt). A text exactly as wide as its words then breaks into a second line nobody made room
// for: "Start the clock" said "Start the", and with large text "Add Leo's birthday" said "Add Leo's". Android's own switch
// for it, in the style of every text, turns the extra room off. Older phones don't know the switch and pass it by.
const { withAndroidStyles } = require('expo/config-plugins');

const NAME = 'Text.WholeWords';

module.exports = function withWholeWords(config) {
  return withAndroidStyles(config, (c) => {
    const styles = c.modResults.resources.style ?? [];
    const theme = styles.find((one) => one.$.name === 'AppTheme');
    if (!theme) throw new Error('with-whole-words: no AppTheme in styles.xml, so the last words would be cut off');
    theme.item = [...(theme.item ?? []).filter((one) => one.$.name !== 'android:textViewStyle'), { $: { name: 'android:textViewStyle' }, _: `@style/${NAME}` }];
    c.modResults.resources.style = [
      ...styles.filter((one) => one.$.name !== NAME),
      { $: { name: NAME, parent: 'android:Widget.Material.TextView' }, item: [{ $: { name: 'android:useBoundsForWidth' }, _: 'false' }] },
    ];
    return c;
  });
};
