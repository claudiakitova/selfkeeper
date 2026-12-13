// My twin lives in Ask now, as As me. Old links (selfkeeper://twin?say=See you at 7?, &reply=Leo Hart) still work: they
// open Ask with the same message.

import { Redirect, useLocalSearchParams } from 'expo-router';

export default function Twin() {
  const { say, reply } = useLocalSearchParams<{ say?: string; reply?: string }>();
  const params: Record<string, string> = { mode: 'twin' };
  if (say !== undefined) params.say = say;
  if (reply !== undefined) params.reply = reply;
  return <Redirect href={{ pathname: '/ask', params }} />;
}
