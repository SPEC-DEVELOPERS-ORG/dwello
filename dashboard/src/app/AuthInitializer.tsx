import { useEffect } from 'react';
import { useAuthStore } from '../stores/auth-store.ts';

export function AuthInitializer() {
  const restoreSession = useAuthStore((state) => state.restoreSession);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  return null;
}
