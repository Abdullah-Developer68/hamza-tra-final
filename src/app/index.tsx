import { Redirect } from 'expo-router';

import { useMe, useSession } from '@/lib/session';

/** Entry point: sends people to the right place for their account state. */
export default function Index() {
  const { signedIn } = useSession();
  const me = useMe().data;
  if (!signedIn) return <Redirect href="/welcome" />;
  return <Redirect href={me?.profile ? '/home' : '/onboarding'} />;
}
