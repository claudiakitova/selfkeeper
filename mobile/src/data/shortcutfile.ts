// The shortcut as a file (assets/shortcut/bring.shortcut), for the days when Apple's server behind the link doesn't
// answer: from March 24 to 25, 2021, and again on December 24, 2026, no shared shortcut could be added by its link. This is the same shortcut, the
// signed file Apple keeps behind the link, so Shortcuts opens it with the same page and the same button.

import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform, Share } from 'react-native';

import { NAME } from '../core/bring.ts';

/** Opens the share sheet with the file; there I tap Shortcuts. It is called what the shortcut is called, since a shortcut
 * from a file takes the file's name. It stays in the cache: Shortcuts may still be reading it when the sheet is gone. */
export async function handShortcut(): Promise<void> {
  if (Platform.OS !== 'ios') return;
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- Metro bundles assets only through require()
  const asset = Asset.fromModule(require('../../assets/shortcut/bring.shortcut'));
  await asset.downloadAsync();
  const dir = new Directory(Paths.cache, 'shortcut');
  dir.create({ intermediates: true, idempotent: true });
  const file = new File(dir, `${NAME}.shortcut`);
  await file.write(await new File(asset.localUri ?? asset.uri).bytes());
  await Share.share({ url: file.uri });
}
