// What Selfkeeper says of itself to the questions people ask of any new app: is somebody there, who sees this, what if the phone breaks, how do
// the letters get bigger. The first sentence is the answer, for the page shows it large; then the first thing I can do. "I" is me, and the
// Russian ones don't show who asks. Every sentence was checked against docs/iphone-app.md, docs/android-app.md and store/privacy-policy.md:
// change it here when the app changes. What of it is a setting of the phone is said to be one. appasked.ts knows which question gets which.
//
// Phone-only.

import type { Page } from './lead.ts';

type Words = { en: string; ru: string; /** where an Android phone differs */ android?: { en: string; ru: string }; open?: Page; /** questions to try follow */ offer?: true };

export const SAYS = {
  nobody: {
    en: 'There is no person here. This is an app on my phone: it looks for the answer in my own messages, photos and notes. I can ask about my past, my life now and the year ahead.',
    ru: 'Живого человека здесь нет. Это приложение на моём телефоне: оно ищет ответ в моих сообщениях, фото и заметках. Можно спросить про прошлое, мою жизнь сейчас и год впереди.',
    offer: true,
  },
  seen: {
    en: 'Not from another phone: Selfkeeper sends nothing to anyone. Only somebody who opens this phone can read it, and a lock I can turn on in Settings asks for my face, my fingerprint or the phone’s passcode first.',
    ru: 'С другого телефона не видно: Selfkeeper никому ничего не отправляет. Прочитать это можно, только открыв этот телефон, а замок, который включается в настройках, сначала проверит лицо, отпечаток или код-пароль.',
    open: 'settings',
  },
  lost: {
    en: 'Without a backup, yes: what’s here is only on this phone. If the phone’s iCloud backup is on, a new iPhone gets it back from there. What I typed here can also be saved as a file.',
    ru: 'Без резервной копии да: всё, что здесь есть, лежит только на этом телефоне. Если на телефоне включена резервная копия iCloud, новый iPhone получит всё это из неё. То, что записано здесь, можно ещё сохранить файлом.',
    android: {
      en: 'Without a backup, yes: what’s here is only on this phone. If the phone’s Google backup is on, Google keeps a copy of it. What I typed here can also be saved as a file.',
      ru: 'Без резервной копии да: всё, что здесь есть, лежит только на этом телефоне. Если на телефоне включена резервная копия Google, копия есть у Google. То, что записано здесь, можно ещё сохранить файлом.',
    },
    open: 'kept',
  },
  removed: {
    en: 'Deleting the app deletes what it keeps on this phone. My photos stay, and so do my chats in their own apps. What I typed here can be saved as a file first.',
    ru: 'Вместе с приложением удалится всё, что оно хранит на этом телефоне. Мои фото останутся, и переписки в своих приложениях тоже. То, что записано здесь, можно сначала сохранить файлом.',
    open: 'kept',
  },
  letters: {
    en: 'In the phone’s own Settings: Display & Brightness, then Text Size. The letters here follow it.',
    ru: 'В настройках самого телефона: «Экран и яркость», потом «Размер текста». Буквы здесь станут такими же.',
    android: { en: 'In the phone’s own Settings, under Display: the size of the text. The letters here follow it.', ru: 'В настройках самого телефона, в разделе «Экран»: размер шрифта. Буквы здесь станут такими же.' },
  },
  speak: {
    en: 'With the microphone in the question field: I tap it and talk. If there is none, the phone’s keyboard usually has one.',
    ru: 'Микрофоном в поле вопроса: нажать и говорить. Если его там нет, он обычно есть на клавиатуре телефона.',
  },
  aloud: {
    en: 'Selfkeeper doesn’t read out loud, but the phone can. That is in the phone’s own Settings, under Accessibility.',
    ru: 'Selfkeeper вслух не читает, но это умеет сам телефон. Включается в настройках телефона, в разделе «Универсальный доступ».',
    android: { en: 'Selfkeeper doesn’t read out loud, but the phone can. That is in the phone’s own Settings, under Accessibility.', ru: 'Selfkeeper вслух не читает, но это умеет сам телефон. Включается в настройках телефона, в разделе «Специальные возможности».' },
  },
  listens: {
    en: 'Only after I tap the microphone, and until I stop talking. My voice isn’t saved or sent anywhere.',
    ru: 'Только после нажатия на микрофон и пока я говорю. Голос не сохраняется и никуда не отправляется.',
  },
  missing: {
    en: 'Here is only what I have added. The rest can be added on the page Add to my digital self, and each service has its steps there.',
    ru: 'Здесь есть только то, что добавлено. Остальное можно добавить на странице «Добавить мои данные», у каждого сервиса там свои шаги.',
    open: 'more',
  },
  whatsapp: {
    en: 'WhatsApp gives its chats one at a time, so only the ones I added are here. How to add the others is on the page Add to my digital self.',
    ru: 'WhatsApp отдаёт переписки по одной, поэтому здесь только те, что добавлены. Как добавить остальные, сказано на странице «Добавить мои данные».',
    open: 'more',
  },
  knows: {
    en: 'Selfkeeper knows only what I have added to it. With more of my chats and notes here it can tell me more, and a name or a year in the question helps.',
    ru: 'Selfkeeper знает только то, что здесь добавлено. Чем больше здесь моих переписок и заметок, тем больше он расскажет, а ещё помогает имя или год в вопросе.',
    open: 'more',
  },
  talk: {
    en: 'This page starts empty each time I open it. Only the questions where I answered “Is this it?” are kept, in Everything I wrote.',
    ru: 'Эта страница каждый раз открывается пустой. Хранятся только вопросы, под которыми был мой ответ на «Это оно?»: они на странице «Всё, что написано мной».',
    open: 'wrote',
  },
  call: {
    en: 'From that person’s page in People. Once their number is there, a Call button opens the phone’s own dialer.',
    ru: 'Со страницы этого человека в People. Когда там есть номер, кнопка «Call» открывает набор номера на телефоне.',
  },
  send: {
    en: 'No, Selfkeeper sends nothing by itself. It can draft my reply to a message, and I send it myself.',
    ru: 'Нет, сам Selfkeeper ничего не отправляет. Он может набросать ответ на сообщение, а отправка остаётся за мной.',
  },
  online: {
    en: 'No, Selfkeeper looks nothing up on the internet. It answers from what I have added here.',
    ru: 'Нет, в интернете Selfkeeper ничего не ищет. Он отвечает по тому, что здесь добавлено.',
  },
  deleted: {
    en: 'Only what was still there when I made the copy. Selfkeeper reads the copies I add, and it can’t bring back what was deleted before.',
    ru: 'Только то, что ещё не было удалено, когда делалась копия. Selfkeeper читает копии, которые здесь добавлены, а удалённое раньше вернуть не может.',
  },
  twice: {
    en: 'No, what is in both copies counts once. A newer copy adds only what is new.',
    ru: 'Нет, то, что есть в обеих копиях, считается один раз. Новая копия добавляет только новое.',
  },
  answers: {
    en: 'An answer can’t be saved as a file, but a screenshot keeps it. What I typed here, like notes and names, can be saved as a file that opens in any browser.',
    ru: 'Ответ файлом не сохранить, но подойдёт снимок экрана. То, что записано здесь, например заметки и имена, можно сохранить файлом, который открывается в любом браузере.',
    open: 'kept',
  },
  mixed: {
    en: 'In English or in Russian, but better not both in one question. The next one can be in the other language.',
    ru: 'На русском или на английском, но лучше не вперемешку в одном вопросе. Следующий можно задать на другом языке.',
  },
  invents: {
    en: 'Nothing is made up: an answer is a line from my own life with its day, or a count of such lines. It can still be the wrong line, and then there is “This isn’t right” under it. What may happen next is only a guess.',
    ru: 'Ничего не придумывается: ответ берётся из строки моих данных с её днём или из подсчёта таких строк. Строка может оказаться не той, и тогда под ответом есть «Это не так». А то, что может случиться дальше, только предположение.',
  },
  pictures: {
    en: 'Selfkeeper knows the day and the place of each photo, not who or what is in it. I can ask where I was, and when.',
    ru: 'Selfkeeper знает день и место каждого фото, а не кто или что на нём. Можно спросить, где и когда это было.',
  },
  moves: {
    en: 'When a new iPhone is set up from this one or from its backup, everything here comes along by itself. What I typed here can also be saved as a file.',
    ru: 'Если настроить новый iPhone с этого или из его резервной копии, всё, что здесь есть, перейдёт само. То, что записано здесь, можно ещё сохранить файлом.',
    android: {
      en: 'What I typed here can be saved as a file, and Selfkeeper on the new phone reads it back. My chats are added there again, the way I added them here.',
      ru: 'То, что записано здесь, можно сохранить файлом, и Selfkeeper на новом телефоне его прочитает. Переписки добавляются там заново, так же, как здесь.',
    },
    open: 'kept',
  },
  phones: {
    en: 'Each phone keeps its own, and nothing goes from one to another by itself. What I typed here can be saved as a file, and Selfkeeper on the other phone reads it back.',
    ru: 'У каждого телефона всё своё, само ничего не переходит с одного на другой. То, что записано здесь, можно сохранить файлом, и Selfkeeper на другом телефоне его прочитает.',
    open: 'kept',
  },
  support: {
    en: 'In Settings there is “Write to Claudia”, and my mail app opens with the address. Claudia Kitova makes Selfkeeper.',
    ru: 'В настройках есть «Write to Claudia»: откроется письмо в моей почте. Selfkeeper делает Клавдия Китова.',
    open: 'settings',
  },
} satisfies Record<string, Words>;

export type About = keyof typeof SAYS;
/** What is said of it on this phone, in the question's language. */
export function sayOf(what: About, russian: boolean, android: boolean): { say: string; open?: Page; offer?: true } {
  const words: Words = SAYS[what];
  const said = (android && words.android) || words;
  return { say: russian ? said.ru : said.en, ...(words.open ? { open: words.open } : {}), ...(words.offer ? { offer: true as const } : {}) };
}
