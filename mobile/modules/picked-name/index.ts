// What a file is called that came from Android's picker (android/.../PickedNameModule.kt says why it has to be asked for).
// On an iPhone the picked file has its name already, and there is no such part.

import { requireOptionalNativeModule } from 'expo';

const native = requireOptionalNativeModule<{ nameOf(uri: string): Promise<string | null> }>('PickedName');

/** The file's own name, or null where the phone doesn't say. */
export async function pickedName(uri: string): Promise<string | null> {
  try {
    return (await native?.nameOf(uri)) || null;
  } catch {
    return null;
  }
}
