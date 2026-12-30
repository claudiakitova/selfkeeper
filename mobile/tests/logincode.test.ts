// A code that a service sends to let somebody in is a secret like a password: it stands on no page and comes up only when it is asked
// for. The messages are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { holdsSecret, noSearch, secret } from '../src/core/secret.ts';

test('a login code is a secret', () => {
  for (const text of ['Login code: 40917. Do not give this code to anyone, even if they say they are from Telegram!', '408-215 is your verification code', 'Your WhatsApp code: 408-215', 'Your confirmation code is 4082', 'Код для входа в Telegram: 40917. Не давайте код никому', 'Код подтверждения 4082', '4082 – ваш код', 'Одноразовый пароль: 408215']) {
    assert.equal(secret(text), true, text);
    assert.equal(holdsSecret(text), true, text);
  }
});

test('talk about a code is no secret', () => {
  for (const text of ['I never got the verification code', 'the signal code was fun to read in 2019', 'my code is finally working, 300 tests pass', 'писала код до трёх ночи', 'код из смс так и не пришёл', 'в 2019 году я учила код Морзе', 'The Da Vinci Code, 2006', 'my-2024-boat-song-list', 'the pin’s head is bent']) assert.equal(secret(text), false, text);
});

// Invented: none of these opens anything.
const KEYS = ['-----BEGIN OPENSSH PRIVATE KEY----- b3Bl', 'Piano program XK4F9-2JQ7M-88VTR-Q3LZP-7N2WD', 'the key is sk-proj-4fJ9xQ2mV7bT1zR8', 'AIzaSyD3fakeFAKE9xQ2mV7bT1zR8pL6', 'ghp_9xQ2mV7bT1zR8pL6fakefake', 'a81f03bc94de72510c6fa8e3', 'my ssn is 219 09 9999', '219-09-9999', 'passport number 540123987', 'ИНН 770401234567', 'паспорт 4509 123456',
  'паспорт серия 4509 номер 123456', 'github_pat_11ABCDE0Y0fakeFAKE9xQ2mV7b', 'DE89 3704 0044 0532 0130 00', 'счет 40817810099910004312', '123-456-789 01', 'EIN 12-3456789'];
/** What opens something, beside its word. */
const SAID = ['pin 4815', 'the pin’s 4815 for the blue card', 'my pasword is heron', 'праоль от почты heron22', 'пин 4815', 'the code is 4815', 'код от домофона 4815', 'pass: heron22', 'mot de passe : heron22', 'Passwort: heron22', 'use 408215 to log in', 'https://meet.example.com/j/123?pwd=heron22', 'join at https://example.com/a?token=9xQ2mV7bT1zR8pL6'];

test('the key of a program and the number of a person are secrets', () => {
  for (const text of [...KEYS, ...SAID]) assert.equal(secret(text), true, text);
  for (const text of ['паспорт 12 05 2026', 'passport 2026-05-12', 'ein 200 300 400 Gramm', 'key-west-2026-with-ana', 'token-2049-singapore', 'sk-learn-tutorial-2024', 'api-documentation-v2', '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7',
    'pin it to the wall', 'area code 415', 'zip code 90210', 'error code 1603', 'mountain pass: open until May', 'https://example.com/trip?page=2', 'covid-19-vaccine-2021-facts', 'IMG_20260304_101112', 'flight TK1234 at 8', 'internationalization', 'C6H12O6', 'the api key ring from the museum', 'my passport is ready', 'паспорт готов, заберу 12 мая', 'see you 2026-02-03', 'room 12-34'])
    assert.equal(secret(text), false, text);
});

test('what was pasted into a search is no search', () => {
  for (const text of [...KEYS, '+1 555 010 0199', '15550100199 who called', '9400 1000 0000 0000 0000 00', 'irene@example.com']) assert.equal(noSearch(text), true, text);
  for (const text of ['best films 2019 2020', 'world cup 2018-2022', '100 grams in cups', 'how to bake rye bread', 'boeing 737 800', 'фильмы 1995-2005']) assert.equal(noSearch(text), false, text);
});
