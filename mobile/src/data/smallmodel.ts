// The small model that comes with the app (modules/small-model) and its word list, for the check of an answer (src/core/smallcheck.ts). The
// list is read when an answer is first checked, and kept.

import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';

import { judge } from '../../modules/small-model';
import type { Marks } from '../core/ask.ts';
import type { LeadLife, Reply } from '../core/lead.ts';
import { smallCheck } from '../core/smallcheck.ts';
import { wordPiecesFrom, type WordPieces } from '../core/wordpieces.ts';

let loaded: Promise<WordPieces> | null = null;

function words(): Promise<WordPieces> {
  if (!loaded) {
    loaded = (async () => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- Metro bundles assets only through require()
      const asset = Asset.fromModule(require('../../assets/words.bin'));
      await asset.downloadAsync();
      return wordPiecesFrom(await new File(asset.localUri ?? asset.uri).bytes());
    })();
    loaded.catch(() => {
      loaded = null; // try again next time
    });
  }
  return loaded;
}

/** The answer taken back when the small model finds it poor; null when it stays, also when the model or its list can't be read. */
export async function checkSmall(question: string, reply: Reply, life: LeadLife, marks: Marks): Promise<Extract<Reply, { kind: 'unknown' }> | null> {
  try {
    return await smallCheck(question, reply, life, marks, await words(), judge);
  } catch {
    return null;
  }
}
