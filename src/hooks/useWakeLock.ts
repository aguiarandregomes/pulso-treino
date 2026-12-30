import { useEffect } from 'react';

/**
 * Mantém a tela do celular acesa durante o treino ativo na academia
 * usando a Screen Wake Lock API (com fallback silencioso em navegadores sem suporte).
 */
export function useWakeLock(enabled: boolean) {
  useEffect(() => {
    if (!enabled || typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
      return;
    }

    let active = true;
    let sentinel: WakeLockSentinel | null = null;

    const requestLock = async () => {
      if (!active || document.visibilityState !== 'visible') return;
      try {
        sentinel = await navigator.wakeLock.request('screen');
      } catch {
        // Alguns navegadores bloqueiam em modo economia de bateria — ignoramos silenciosamente
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void requestLock();
      }
    };

    void requestLock();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibility);
      if (sentinel && !sentinel.released) {
        void sentinel.release().catch(() => {});
      }
    };
  }, [enabled]);
}
