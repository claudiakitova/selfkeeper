// Whether the app runs on Android, for the few steps that differ from an iPhone's. The screens say "phone" on both.
import { Platform } from 'react-native';

export const android = Platform.OS === 'android';
