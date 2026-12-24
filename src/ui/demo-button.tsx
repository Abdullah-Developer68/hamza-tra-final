import { useMutation } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { Button, ErrorText } from './kit';

export function DemoButton({ onDark }: { onDark?: boolean }) {
  const { start } = useSession();
  const demo = useMutation({
    mutationFn: async () => start((await api<{ token: string }>('POST', '/auth/demo')).token),
  });
  return (
    <>
      <Button
        title="Try the demo account"
        kind={onDark ? 'primary' : 'secondary'}
        busy={demo.isPending}
        onPress={() => demo.mutate()}
        style={onDark ? { borderColor: '#4F756E' } : undefined}
      />
      <ErrorText>{demo.error?.message}</ErrorText>
    </>
  );
}
