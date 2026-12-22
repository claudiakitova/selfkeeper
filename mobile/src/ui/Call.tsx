// "Call Leo": opens the phone's own dialer with the number I typed on that person's page. The app itself calls no one
// and asks for no contacts.

import { Linking } from 'react-native';

import { telLink } from '../core/call.ts';
import { Button } from './kit';

/** Nothing when there's no number, so a screen can put it anywhere. */
export function CallButton({ name, number, kind = 'primary' }: { name: string; number: string | null; kind?: 'primary' | 'plain' }) {
  const link = telLink(number);
  if (!link) return null;
  return <Button title={`Call ${name}`} icon="phone" kind={kind} onPress={() => void Linking.openURL(link).catch(() => undefined)} />;
}
