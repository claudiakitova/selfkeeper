// Calling someone from the app: I type the number myself, and the phone's own dialer opens with it. Pure.

/** The link that opens the phone's dialer, or null when what I typed isn't a number: "+49 (30) 123-45-67" →
 * "tel:+49301234567". Codes that start with * or # are left out: they can change a phone's settings. */
export function telLink(typed: string | null | undefined): string | null {
  const text = (typed ?? '').trim();
  if (!/^\+?[\d\s().\-\u00A0\u2010-\u2015/]+$/.test(text)) return null;
  const digits = text.replace(/\D/g, '');
  if (digits.length < 3 || digits.length > 15) return null;
  return `tel:${text.startsWith('+') ? '+' : ''}${digits}`;
}
