// My twin drafts my replies inside Ask. Old links (selfkeeper://twin?say=See you at 7?, &reply=Leo Hart) still work:
// they open Ask on Draft my reply to a message, with the same message, or on Write first with &first=1.

import { Redirect, useLocalSearchParams } from 'expo-router';

export default function Twin() {
  const { say, reply, first } = useLocalSearchParams<{ say?: string; reply?: string; first?: string }>();
  const params: Record<string, string> = { reply: reply ?? '' };
  if (say !== undefined) params.say = say;
  if (first !== undefined) params.first = first;
  return <Redirect href={{ pathname: '/(home)/ask', params }} />;
}
