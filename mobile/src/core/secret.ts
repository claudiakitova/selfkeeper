// What I wrote or was sent that never stands on a page by itself: a password or the number of a card, where somebody may look over my
// shoulder, and a link with nothing of mine beside it, which is no memory.
//
// Phone only, so there is no Python twin.

export const LINK = /https?:\/\/|www\./i;
export const wordCount = (text: string) => text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;

const withoutLinks = (text: string): string => (LINK.test(text) ? text.replace(/(?:https?:\/\/|www\.)\S+/giu, '') : text);
/** How many words stand beside the links in what I wrote; null when it has no link. */
export const besideLinks = (text: string): number | null => (LINK.test(text) ? wordCount(withoutLinks(text)) : null);

/** A password, a PIN or the number of a card: never on a page that opens by itself, where somebody may look over my shoulder. */
const SECRET = /(?<!\p{L})(?:passwords?|passcodes?|passphrases?|cvv|cvc|pin (?:code|number|is)|парол\p{L}*|пин-?код\p{L}*)(?!\p{L})|(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/iu;
export const secret = (text: string): boolean => SECRET.test(withoutLinks(text));
