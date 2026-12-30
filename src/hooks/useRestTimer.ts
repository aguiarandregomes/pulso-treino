import { useCallback, useEffect, useRef, useState } from 'react';

interface UseRestTimerOptions {
  soundEnabled: boolean;
  vibrationEnabled: boolean;
}

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext ||
    null
  );
}

/**
 * Destrava o AudioContext dentro de um gesto explícito do usuário (ex: toque em "Concluir Série"),
 * garantindo que o aviso sonoro funcione no iOS Safari e Android Chrome quando o timer zerar.
 */
function unlockAudioContext(ctx: AudioContext) {
  try {
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // Ignora caso o dispositivo restrinja WebAudio
  }
}

function playSoftChime(ctx: AudioContext | null) {
  try {
    const AudioCtx = getAudioContextCtor();
    const activeCtx = ctx ?? (AudioCtx ? new AudioCtx() : null);
    if (!activeCtx) return;

    if (activeCtx.state === 'suspended') {
      void activeCtx.resume();
    }

    const now = activeCtx.currentTime;
    [587.33, 880].forEach((freq, idx) => {
      const osc = activeCtx.createOscillator();
      const gain = activeCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.2, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.36);
      osc.connect(gain);
      gain.connect(activeCtx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.4);
    });
  } catch {
    // Silencioso caso o navegador bloqueie áudio
  }
}

export function useRestTimer({ soundEnabled, vibrationEnabled }: UseRestTimerOptions) {
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const endTimeRef = useRef<number | null>(null);
  const notifiedRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const ensureAudioUnlocked = useCallback(() => {
    if (!soundEnabled) return;
    const AudioCtx = getAudioContextCtor();
    if (!AudioCtx) return;
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AudioCtx();
    }
    unlockAudioContext(audioCtxRef.current);
  }, [soundEnabled]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close();
      }
    };
  }, []);

  const triggerDoneFeedback = useCallback(() => {
    if (soundEnabled) playSoftChime(audioCtxRef.current);
    if (vibrationEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([120, 80, 120]);
      } catch {
        // Ignora dispositivos sem suporte
      }
    }
  }, [soundEnabled, vibrationEnabled]);

  useEffect(() => {
    if (!isRunning || endTimeRef.current === null) return;

    const tick = () => {
      if (endTimeRef.current === null) return;
      const diffMs = endTimeRef.current - Date.now();
      if (diffMs <= 0) {
        setRemainingSeconds(0);
        setIsRunning(false);
        endTimeRef.current = null;
        if (!notifiedRef.current) {
          notifiedRef.current = true;
          triggerDoneFeedback();
        }
      } else {
        setRemainingSeconds(Math.ceil(diffMs / 1000));
      }
    };

    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [isRunning, triggerDoneFeedback]);

  const start = useCallback(
    (seconds: number) => {
      ensureAudioUnlocked();
      const safe = Math.max(5, seconds);
      notifiedRef.current = false;
      setTotalSeconds(safe);
      setRemainingSeconds(safe);
      endTimeRef.current = Date.now() + safe * 1000;
      setIsRunning(true);
    },
    [ensureAudioUnlocked]
  );

  const adjust = useCallback(
    (deltaSeconds: number) => {
      ensureAudioUnlocked();
      if (endTimeRef.current === null) return;
      const newEnd = Math.max(
        Date.now() + 1000,
        endTimeRef.current + deltaSeconds * 1000
      );
      endTimeRef.current = newEnd;
      const nextRemaining = Math.ceil((newEnd - Date.now()) / 1000);
      setRemainingSeconds(nextRemaining);
      setTotalSeconds((prev) => Math.max(prev, nextRemaining));
    },
    [ensureAudioUnlocked]
  );

  const skip = useCallback(() => {
    endTimeRef.current = null;
    notifiedRef.current = true;
    setIsRunning(false);
    setRemainingSeconds(0);
  }, []);

  const progress =
    totalSeconds > 0 ? Math.max(0, Math.min(1, 1 - remainingSeconds / totalSeconds)) : 0;

  return {
    isRunning,
    remainingSeconds,
    totalSeconds,
    progress,
    start,
    adjust,
    skip,
  };
}
