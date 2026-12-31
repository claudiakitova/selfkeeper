// The quick look before the patterns for passwords and codes (src/core/maysecret.ts), and the one before the names a message ends with
// (src/core/lastword.ts): neither may ever say no where the full look would say yes.

import assert from 'node:assert/strict';
import test from 'node:test';

import { mayEndWith } from '../src/core/lastword.ts';
import { maySecret } from '../src/core/maysecret.ts';
import { hasCode, holdsSecret, secret } from '../src/core/secret.ts';

/** One of each kind that secret.ts knows. */
const HOLD = ['password', 'my Passwords', 'passcode', 'PASSPHRASE', 'cvv', 'CVC', 'pin code', 'the pin is', 'pin\u2002number', 'пароль', 'Паролем', 'пинкод', 'пин-код', '4111 1111 1111 1111', '4111-1111-1111-1111', 'pass: heron', 'pw=tulips', 'psw: heron', 'passwd: heron',
  'пасс: ромашка', 'пороль: ромашка', 'праоль', 'pasword', 'passwrods', 'contraseña', 'Passwort', 'Kennwort', 'mot de passe', 'şifre', 'гасло', 'hasło', 'HASŁO', 'senha', 'pass heron22', 'see https://a.example/x?pwd=heron', 'WWW.a.example/?password=heron', 'vless://abc', 'PrivateKey = abc',
  'sk-abcdefgh12345', 'AKIAABCDEFGHIJKLMNOP1', 'AIzaabcdefghijklmnopqrstuv1', 'ya29.abcdefghijkl', 'eyJabcdefgh1.abc', 'AB1C-D2EF-3GHI-JK4L', '-----BEGIN PRIVATE KEY 1', 'abc1def2ghi3jkl4mno5pqr6stu', '123-45-6789', '123-456-789 01', 'EIN 12-3456789', 'ИНН 123456789012', 'passport A1b2c3d45',
  '1234.1234.1234.1234', 'account number 123456', 'GB82 WEST 1234 5698 7654 32', 'pin 4815', 'the code is 4815', 'код от карты 4815', 'use 4815 to log in', 'Login code: 12345', '123-456 is your verification code', 'код для входа: 12345', 'gate code', 'wifi', 'Wi-Fi', 'код домофона', 'вай-фай', 'x\u2002pass: heron', '😀password', '(wifi)'];

test('whatever holds a secret is looked at in full', () => {
  for (const text of HOLD) for (const said of [text, `well, ${text}`, `${text}! ok`, text.toUpperCase(), `Mom: “${text}” Me: “ok”`]) if (secret(said) || holdsSecret(said) || hasCode(said)) assert.ok(maySecret(said), said);
  assert.ok(HOLD.filter((text) => holdsSecret(text)).length > HOLD.length - 6, 'most of them hold one');
});

test('most messages have nothing of the kind', () => {
  for (const text of ['good night, kiddo', 'спасибо, доброе утро', 'the ferry leaves at 7:30', 'Understanding is everything', 'see you at 10 or 11', 'Mom: “has she spun the wheel” Me: “опять опоздал”']) assert.ok(!maySecret(text) && !holdsSecret(text), text);
});

test('a name with only a mark after it', () => {
  const may = mayEndWith(['dear', 'солнышко', 'bee'], ['mi']);
  for (const text of ['hi dear', 'Dear, come', 'dear 😀', 'my deeear!', 'привет, Солнышко)', 'солнышко-то', 'night Beee', 'mi vida come', 'a. dear? b', 'dear\u2002']) assert.ok(may(text), text);
  for (const text of ['that ring is dear to me', 'dearest friend', 'a bee in the garden', 'солнышко светит', '']) assert.ok(!may(text), text);
  assert.ok(mayEndWith(['bébé'], [])('anything'), 'a name with a letter it does not know');
});
