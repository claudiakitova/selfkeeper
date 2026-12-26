// A link to a page that isn't here, an old or a mistyped one, opens Me.

import { Redirect } from 'expo-router';

export default function NotFound() {
  return <Redirect href="/" />;
}
