// The model on the phone that writes Ask's answers: Apple Intelligence on an iPhone with iOS 26 or later
// (ios/OnDeviceModelModule.swift), and Gemini Nano on Android phones that have it (android/.../OnDeviceModelModule.kt).
// Both run on the phone. It needs a build of the app: in Expo Go, in a browser and on phones without either model there
// is none, and Ask shows the records that match instead.

import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

/** The model on a phone reads about 4,000 tokens at once, its answer included: the instructions, the records and the
 * question stay under 7,000 characters, which leaves room for the answer in any language. */
export const PHONE_CHARS = 7000;

/** What the phone's model is called where people see it. */
export const MODEL_NAME = Platform.OS === 'android' ? 'Gemini Nano' : 'Apple Intelligence';

/**
 * "ready"; "off" (Apple Intelligence is turned off in Settings); "downloadable" (Android can get Gemini Nano);
 * "downloading" (the model isn't on the phone yet); or "none" (this phone, or Expo Go, has no model to write answers).
 */
export type ModelStatus = 'ready' | 'off' | 'downloadable' | 'downloading' | 'none';

type OnDeviceModel = {
  status(): Promise<ModelStatus>;
  write(instructions: string, prompt: string): Promise<string>;
  download?(): Promise<boolean>;
};

const native = requireOptionalNativeModule<OnDeviceModel>('OnDeviceModel');

export async function modelStatus(): Promise<ModelStatus> {
  if (!native) return 'none';
  try {
    return await native.status();
  } catch {
    return 'none';
  }
}

/** The model's answer: the instructions and a prompt in, text out. Fails where there's no model. */
export async function writeOnPhone(instructions: string, prompt: string): Promise<string> {
  if (!native) throw new Error('This phone has no model to write answers.');
  return native.write(instructions, prompt);
}

/** Android only: asks the phone to download Gemini Nano, and resolves when it's there. */
export async function downloadModel(): Promise<void> {
  if (!native?.download) throw new Error('This phone has no model to download.');
  await native.download();
}
