// My twin drafts my replies inside Ask. Old links (selfkeeper://twin?say=See you at 7?, &reply=Leo Hart) still work:
// they open Ask on Draft my reply to a message, with the same message.

import { Redirect, useLocalSearchParams } from 'expo-router';

export default function Twin() {
  const { say, reply } = useLocalSearchParams<{ say?: string; reply?: string }>();
  const params: Record<string, string> = { reply: reply ?? '' };
  if (say !== undefined) params.say = say;
  return <Redirect href={{ pathname: '/(home)/ask', params }} />;
}
