// The small model that comes with the app and checks an answer (src/core/smallcheck.ts). ONNX Runtime, Microsoft's free engine, runs it on
// the phone; nothing leaves the phone. It needs a build of the app: in Expo Go and in a browser there is none, and answers go unchecked.

import { requireOptionalNativeModule } from 'expo';

type SmallModel = { judge(pieces: number[]): Promise<number> };

const native = requireOptionalNativeModule<SmallModel>('SmallModel');

export const hasSmallModel = native !== null;

/** How well a text answers a question, both given as pieces of words (src/core/wordpieces.ts). */
export async function judge(pieces: number[]): Promise<number> {
  if (!native) throw new Error('This phone has no small model.');
  return native.judge(pieces);
}
