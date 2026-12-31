import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  FastForward,
  ListChecks,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import { ExerciseVisual } from '../components/ExerciseVisual';
import { SwapExerciseSheet } from '../components/SwapExerciseSheet';
import { getExerciseById, MUSCLE_LABELS } from '../data/exercises';
import {
  calculateNextProgression,
  getPrescribedTarget,
} from '../engine/progressionEngine';
import { useRestTimer } from '../hooks/useRestTimer';
import { useWakeLock } from '../hooks/useWakeLock';
import type {
  ActiveWorkoutDraft,
  CompletedExerciseLog,
  CompletedSet,
  EffortFeedback,
  ExerciseDefinition,
  ExerciseProgress,
  UserProfile,
} from '../types/workout';

interface ActiveWorkoutPageProps {
  draft: ActiveWorkoutDraft;
  user: UserProfile;
  progressMap: Record<string, ExerciseProgress>;
  onUpdateDraft: (draft: ActiveWorkoutDraft) => void;
  onPauseExit: () => void;
  onDiscardWorkout: () => void;
  onFinishWorkout: (params: {
    draft: ActiveWorkoutDraft;
    completedExercises: CompletedExerciseLog[];
    updatedProgressList: ExerciseProgress[];
  }) => void;
}

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ActiveWorkoutPage({
  draft,
  user,
  progressMap,
  onUpdateDraft,
  onPauseExit,
  onDiscardWorkout,
  onFinishWorkout,
}: ActiveWorkoutPageProps) {
  useWakeLock(true);

  const [swapOpen, setSwapOpen] = useState(false);
  const [queuePreviewOpen, setQueuePreviewOpen] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const [progressionToast, setProgressionToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [elapsedSeconds, setElapsedSeconds] = useState(() =>
    Math.max(0, Math.floor((Date.now() - new Date(draft.startedAt).getTime()) / 1000))
  );

  const restTimer = useRestTimer({
    soundEnabled: user.soundEnabled,
    vibrationEnabled: user.vibrationEnabled,
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      setElapsedSeconds(
        Math.max(0, Math.floor((Date.now() - new Date(draft.startedAt).getTime()) / 1000))
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [draft.startedAt]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const pendingProgressUpdates = draft.pendingProgressUpdates ?? {};
  const currentPlanned = draft.queue[draft.currentExerciseIndex];
  const exercise = getExerciseById(currentPlanned.exerciseId);
  const existingProgress =
    pendingProgressUpdates[exercise.id] ?? progressMap[exercise.id];

  const prescribed = useMemo(
    () =>
      getPrescribedTarget(currentPlanned, existingProgress, user, draft.wasDeload),
    [currentPlanned, existingProgress, user, draft.wasDeload]
  );

  const [weightKg, setWeightKg] = useState<number>(prescribed.weightKg);
  const [weightText, setWeightText] = useState<string>(String(prescribed.weightKg));
  const [reps, setReps] = useState<number>(prescribed.targetReps);

  // Sincroniza peso/reps sugeridos quando troca o exercício atual
  useEffect(() => {
    const lastSet = draft.currentExerciseSets[draft.currentExerciseSets.length - 1];
    const nextWeight = lastSet ? lastSet.weightKg : prescribed.weightKg;
    const nextReps = lastSet ? lastSet.reps : prescribed.targetReps;
    setWeightKg(nextWeight);
    setWeightText(String(nextWeight));
    setReps(nextReps);
  }, [
    currentPlanned.exerciseId,
    draft.currentExerciseIndex,
    prescribed.weightKg,
    prescribed.targetReps,
  ]);

  const completedSetCount = draft.currentExerciseSets.length;
  const totalSetsForExercise = prescribed.sets;
  const trackingUnit =
    exercise.trackingUnit ?? (exercise.weightStep === 0 ? 'seconds' : 'reps');
  const isMinutes = trackingUnit === 'minutes';
  const isSeconds = trackingUnit === 'seconds';
  const isRecoveryDay = Boolean(draft.wasRecovery) || isMinutes;
  const hideWeightInput = isMinutes || isSeconds || exercise.weightStep === 0;
  const isBodyweightWithOptionalLoad =
    !hideWeightInput && exercise.starterWeightKg === 0 && exercise.weightStep > 0;
  const awaitingFeedback =
    !isRecoveryDay && completedSetCount >= totalSetsForExercise;
  const weightStep = exercise.weightStep || 2.5;
  const repStep = isMinutes || isSeconds ? 5 : 1;
  const weightLabel = isBodyweightWithOptionalLoad
    ? 'Carga extra / Aparelho (kg)'
    : exercise.equipment === 'halteres'
      ? 'Peso por halter (kg)'
      : 'Peso (kg)';
  const metaLabel =
    currentPlanned.repGoalLabel ??
    `${currentPlanned.minReps}–${currentPlanned.maxReps} ${
      isMinutes ? 'min' : isSeconds ? 'seg' : 'reps'
    }`;

  const applyWeightStep = (delta: number) => {
    const next = Math.max(0, Number((weightKg + delta).toFixed(1)));
    setWeightKg(next);
    setWeightText(String(next));
  };

  const handleWeightTextChange = (raw: string) => {
    const cleaned = raw.replace(',', '.');
    if (cleaned === '' || /^\d{0,3}(\.\d?)?$/.test(cleaned)) {
      setWeightText(cleaned);
      const parsed = Number.parseFloat(cleaned);
      if (!Number.isNaN(parsed)) {
        setWeightKg(Math.max(0, Number(parsed.toFixed(1))));
      }
    }
  };

  const handleWeightBlur = () => {
    const parsed = Number.parseFloat(weightText.replace(',', '.'));
    const safe = Number.isNaN(parsed) ? 0 : Math.max(0, Number(parsed.toFixed(1)));
    setWeightKg(safe);
    setWeightText(String(safe));
  };

  const showToast = (message: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setProgressionToast(message);
    toastTimerRef.current = window.setTimeout(() => {
      setProgressionToast(null);
      toastTimerRef.current = null;
    }, 3200);
  };

  const handleCompleteSet = () => {
    const parsed = Number.parseFloat(weightText.replace(',', '.'));
    const safeWeight = Number.isNaN(parsed)
      ? weightKg
      : Math.max(0, Number(parsed.toFixed(1)));

    const newSet: CompletedSet = {
      setNumber: completedSetCount + 1,
      weightKg: hideWeightInput ? 0 : safeWeight,
      reps: Math.max(1, Math.round(reps)),
      completedAt: new Date().toISOString(),
    };

    const nextSets = [...draft.currentExerciseSets, newSet];

    // Em dia de recuperação ativa, conclui a atividade sem pedir esforço muscular
    if (isRecoveryDay && nextSets.length >= totalSetsForExercise) {
      restTimer.skip();
      const outcome = calculateNextProgression({
        exerciseId: exercise.id,
        sets: nextSets,
        feedback: 'no_limite',
        previousProgress: existingProgress,
        wasDeload: false,
        minReps: currentPlanned.minReps,
        maxReps: currentPlanned.maxReps,
      });

      const log: CompletedExerciseLog = {
        exerciseId: exercise.id,
        originalExerciseId:
          currentPlanned.originalExerciseId ??
          draft.swappedOriginals?.[draft.currentExerciseIndex],
        sets: nextSets,
        feedback: 'no_limite',
        wasCalibration: false,
        hitPR: false,
        nextWeightKg: 0,
        nextTargetReps: outcome.nextTargetReps,
        progressionLabel: outcome.progressionLabel,
      };

      const nextCompletedExercises = [...draft.completedExercises, log];
      const nextPendingProgress: Record<string, ExerciseProgress> = {
        ...pendingProgressUpdates,
        [exercise.id]: outcome.updatedProgress,
      };

      const isLastExercise = draft.currentExerciseIndex >= draft.queue.length - 1;
      if (isLastExercise) {
        onFinishWorkout({
          draft,
          completedExercises: nextCompletedExercises,
          updatedProgressList: Object.values(nextPendingProgress),
        });
        return;
      }

      showToast(`${exercise.shortName}: ${outcome.progressionLabel}`);
      onUpdateDraft({
        ...draft,
        currentExerciseIndex: draft.currentExerciseIndex + 1,
        currentExerciseSets: [],
        completedExercises: nextCompletedExercises,
        pendingProgressUpdates: nextPendingProgress,
        updatedAt: new Date().toISOString(),
      });
      return;
    }

    const nextDraft: ActiveWorkoutDraft = {
      ...draft,
      currentExerciseSets: nextSets,
      updatedAt: new Date().toISOString(),
    };
    onUpdateDraft(nextDraft);

    // Se ainda faltam séries deste exercício, inicia descanso automático
    if (nextSets.length < totalSetsForExercise) {
      restTimer.start(currentPlanned.restSeconds);
    } else {
      restTimer.skip();
    }
  };

  const handleUndoLastSet = () => {
    if (draft.currentExerciseSets.length === 0) return;
    restTimer.skip();
    const removed = draft.currentExerciseSets[draft.currentExerciseSets.length - 1];
    const nextSets = draft.currentExerciseSets.slice(0, -1);

    setWeightKg(removed.weightKg);
    setWeightText(String(removed.weightKg));
    setReps(removed.reps);

    onUpdateDraft({
      ...draft,
      currentExerciseSets: nextSets,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSelectFeedback = (feedback: EffortFeedback) => {
    restTimer.skip();

    const outcome = calculateNextProgression({
      exerciseId: exercise.id,
      sets: draft.currentExerciseSets,
      feedback,
      previousProgress: existingProgress,
      wasDeload: draft.wasDeload,
      minReps: currentPlanned.minReps,
      maxReps: currentPlanned.maxReps,
    });

    const log: CompletedExerciseLog = {
      exerciseId: exercise.id,
      originalExerciseId:
        currentPlanned.originalExerciseId ??
        draft.swappedOriginals?.[draft.currentExerciseIndex],
      sets: draft.currentExerciseSets,
      feedback,
      wasCalibration: prescribed.isCalibration,
      hitPR: outcome.hitPR,
      nextWeightKg: outcome.nextWeightKg,
      nextTargetReps: outcome.nextTargetReps,
      progressionLabel: outcome.progressionLabel,
    };

    const nextCompletedExercises = [...draft.completedExercises, log];
    const nextPendingProgress: Record<string, ExerciseProgress> = {
      ...pendingProgressUpdates,
      [exercise.id]: outcome.updatedProgress,
    };

    const isLastExercise = draft.currentExerciseIndex >= draft.queue.length - 1;
    if (isLastExercise) {
      onFinishWorkout({
        draft,
        completedExercises: nextCompletedExercises,
        updatedProgressList: Object.values(nextPendingProgress),
      });
      return;
    }

    showToast(`${exercise.shortName}: ${outcome.progressionLabel}`);

    const nextDraft: ActiveWorkoutDraft = {
      ...draft,
      currentExerciseIndex: draft.currentExerciseIndex + 1,
      currentExerciseSets: [],
      completedExercises: nextCompletedExercises,
      pendingProgressUpdates: nextPendingProgress,
      updatedAt: new Date().toISOString(),
    };
    onUpdateDraft(nextDraft);
  };

  const handleDeferToEnd = () => {
    restTimer.skip();
    const nextQueue = [...draft.queue];
    const [deferred] = nextQueue.splice(draft.currentExerciseIndex, 1);
    nextQueue.push(deferred);

    onUpdateDraft({
      ...draft,
      queue: nextQueue,
      currentExerciseSets: [],
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSwapTo = (replacement: ExerciseDefinition) => {
    restTimer.skip();
    const nextQueue = [...draft.queue];
    const originalId =
      currentPlanned.originalExerciseId ?? currentPlanned.exerciseId;

    nextQueue[draft.currentExerciseIndex] = {
      ...currentPlanned,
      exerciseId: replacement.id,
      minReps: replacement.minReps,
      maxReps: replacement.maxReps,
      restSeconds: replacement.restSeconds,
      originalExerciseId: originalId,
    };

    onUpdateDraft({
      ...draft,
      queue: nextQueue,
      currentExerciseSets: [],
      updatedAt: new Date().toISOString(),
    });
  };

  const handleFinishEarly = () => {
    if (draft.completedExercises.length === 0) return;
    restTimer.skip();
    setConfirmExitOpen(false);
    onFinishWorkout({
      draft,
      completedExercises: draft.completedExercises,
      updatedProgressList: Object.values(pendingProgressUpdates),
    });
  };

  const overallProgressPct = Math.round(
    ((draft.currentExerciseIndex + completedSetCount / Math.max(1, totalSetsForExercise)) /
      Math.max(1, draft.queue.length)) *
      100
  );

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-slate-50">
      {/* TOP BAR COMPACTA */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 px-4 pt-3 pb-3 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setConfirmExitOpen(true)}
            className="flex h-10 items-center gap-1 rounded-xl px-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
          >
            <ChevronLeft className="h-4 w-4" />
            Pausar
          </button>

          <button
            type="button"
            onClick={() => setQueuePreviewOpen(true)}
            className="flex flex-col items-center rounded-xl px-2.5 py-1 transition hover:bg-slate-100"
            aria-label="Ver lista de exercícios do treino"
          >
            <div className="flex items-center gap-1 text-[11px] font-bold tracking-wide text-slate-400 uppercase">
              <span>
                Exercício {draft.currentExerciseIndex + 1} de {draft.queue.length}
              </span>
              <ListChecks className="h-3.5 w-3.5 text-blue-600" />
            </div>
            <div className="text-xs font-bold text-slate-700 tabular-nums">
              {draft.wasRecovery ? 'Dia' : 'Treino'} {draft.templateCode} ·{' '}
              {formatClock(elapsedSeconds)}
            </div>
          </button>

          {isRecoveryDay ? (
            <div className="w-16" aria-hidden="true" />
          ) : (
            <button
              type="button"
              disabled={awaitingFeedback}
              onClick={() => setSwapOpen(true)}
              className="flex h-10 items-center gap-1.5 rounded-xl bg-amber-50 px-3 text-xs font-bold text-amber-800 ring-1 ring-amber-200 transition active:scale-95 disabled:opacity-40"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Ocupado
            </button>
          )}
        </div>

        {/* Barra de progresso do treino */}
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-blue-600 transition-all duration-300"
            style={{ width: `${Math.max(5, overallProgressPct)}%` }}
          />
        </div>
      </header>

      {/* MICRO-TOAST DE PROGRESSÃO AUTOMÁTICA */}
      {progressionToast && (
        <div className="px-4 pt-3">
          <div className="flex items-center gap-2 rounded-2xl bg-emerald-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-md">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>{progressionToast}</span>
          </div>
        </div>
      )}

      {/* CORPO PRINCIPAL */}
      <main className="flex-1 px-4 pt-4 pb-6">
        {/* Nome do exercício + tag contextual */}
        <div className="mb-3">
          <div className="flex flex-wrap items-center gap-2">
            {prescribed.isCalibration && (
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 ring-1 ring-blue-200/80">
                1ª vez · Calibração guiada
              </span>
            )}
            {prescribed.isDeload && (
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200/80">
                Semana Leve · Recuperação
              </span>
            )}
            {isRecoveryDay && (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/80">
                Recuperação ativa
              </span>
            )}
            <span className="text-xs font-semibold text-slate-400">
              Meta: {metaLabel}
            </span>
          </div>
          <h1 className="mt-1 text-2xl leading-tight font-extrabold tracking-tight text-slate-900">
            {exercise.name}
          </h1>
          {prescribed.isCalibration && !isRecoveryDay && (
            <p className="mt-1 text-xs font-medium text-blue-700">
              Ajuste o peso para que as últimas 2 repetições fiquem bem difíceis.
            </p>
          )}
        </div>

        {/* Loop visual animado + Mapa do músculo + 1 linha de Dica de Ouro */}
        <ExerciseVisual exercise={exercise} cueOverride={currentPlanned.cueOverride} />

        {/* Pílulas das séries deste exercício + Desfazer */}
        <div className="mt-4">
          <div className="flex items-center gap-2">
            {Array.from({ length: totalSetsForExercise }).map((_, idx) => {
              const doneSet = draft.currentExerciseSets[idx];
              const isCurrent = idx === completedSetCount && !awaitingFeedback;
              return (
                <div
                  key={idx}
                  className={`flex flex-1 flex-col items-center justify-center rounded-2xl py-2 text-xs font-bold tabular-nums transition ${
                    doneSet
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                      : isCurrent
                        ? isRecoveryDay
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-blue-600 text-white shadow-sm'
                        : 'bg-white text-slate-400 ring-1 ring-slate-200/80'
                  }`}
                >
                  <span className="text-[10px] opacity-80">
                    {isRecoveryDay ? 'Atividade' : `Série ${idx + 1}`}
                  </span>
                  <span>
                    {doneSet
                      ? isMinutes
                        ? `${doneSet.reps} min`
                        : isSeconds
                          ? `${doneSet.reps}s`
                          : doneSet.weightKg === 0
                            ? `${doneSet.reps} reps`
                            : `${doneSet.weightKg}×${doneSet.reps}`
                      : isCurrent
                        ? 'Agora'
                        : '—'}
                  </span>
                </div>
              );
            })}
          </div>

          {completedSetCount > 0 && (
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={handleUndoLastSet}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-700"
              >
                <RotateCcw className="h-3 w-3" />
                Desfazer última série
              </button>
            </div>
          )}
        </div>

        {/* TIMER DE DESCANSO AUTOMÁTICO */}
        {restTimer.isRunning && !awaitingFeedback && (
          <div className="mt-3 rounded-3xl bg-slate-900 p-4 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Timer className="h-5 w-5 text-blue-400" />
                <div>
                  <div className="text-[11px] font-bold tracking-wide text-slate-400 uppercase">
                    Descanso automático
                  </div>
                  <div className="text-3xl font-extrabold tabular-nums">
                    {formatClock(restTimer.remainingSeconds)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => restTimer.adjust(-15)}
                  className="h-10 rounded-xl bg-white/10 px-2.5 text-xs font-bold text-white active:scale-95"
                >
                  −15s
                </button>
                <button
                  type="button"
                  onClick={() => restTimer.adjust(30)}
                  className="h-10 rounded-xl bg-white/10 px-2.5 text-xs font-bold text-white active:scale-95"
                >
                  +30s
                </button>
                <button
                  type="button"
                  onClick={restTimer.skip}
                  className="flex h-10 items-center gap-1 rounded-xl bg-blue-600 px-3 text-xs font-bold text-white active:scale-95"
                >
                  <FastForward className="h-3.5 w-3.5" />
                  Pular
                </button>
              </div>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-blue-400 transition-all duration-300"
                style={{ width: `${Math.round(restTimer.progress * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* ÁREA DE AÇÃO: Controle da Série OU Feedback de 1 Toque */}
        {!awaitingFeedback ? (
          <section className="mt-3 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80">
            <div className={`grid gap-3 ${hideWeightInput ? 'grid-cols-1' : 'grid-cols-2'}`}>
              {!hideWeightInput && (
                <div className="rounded-2xl bg-slate-50 p-3 text-center ring-1 ring-slate-200/70">
                  <div className="text-[11px] font-bold tracking-wide text-slate-400 uppercase">
                    {weightLabel}
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <button
                      type="button"
                      aria-label="Diminuir peso"
                      onClick={() => applyWeightStep(-weightStep)}
                      className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-700 shadow-xs ring-1 ring-slate-200 active:scale-95"
                    >
                      <Minus className="h-5 w-5" />
                    </button>
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={weightLabel}
                      value={weightText}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) => handleWeightTextChange(e.target.value)}
                      onBlur={handleWeightBlur}
                      className="w-16 bg-transparent text-center text-2xl font-extrabold text-slate-900 tabular-nums outline-none"
                    />
                    <button
                      type="button"
                      aria-label="Aumentar peso"
                      onClick={() => applyWeightStep(weightStep)}
                      className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-700 shadow-xs ring-1 ring-slate-200 active:scale-95"
                    >
                      <Plus className="h-5 w-5" />
                    </button>
                  </div>
                  {isBodyweightWithOptionalLoad && weightKg === 0 && (
                    <div className="mt-1 text-[10px] font-semibold text-slate-400">
                      0 = peso do corpo
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-2xl bg-slate-50 p-3 text-center ring-1 ring-slate-200/70">
                <div className="text-[11px] font-bold tracking-wide text-slate-400 uppercase">
                  {isMinutes ? 'Minutos' : isSeconds ? 'Segundos' : 'Repetições'}
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <button
                    type="button"
                    aria-label={isMinutes ? 'Diminuir minutos' : isSeconds ? 'Diminuir segundos' : 'Diminuir repetições'}
                    onClick={() => setReps((r) => Math.max(1, r - repStep))}
                    className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-700 shadow-xs ring-1 ring-slate-200 active:scale-95"
                  >
                    <Minus className="h-5 w-5" />
                  </button>
                  <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
                    {reps}
                  </span>
                  <button
                    type="button"
                    aria-label={isMinutes ? 'Aumentar minutos' : isSeconds ? 'Aumentar segundos' : 'Aumentar repetições'}
                    onClick={() => setReps((r) => Math.min(240, r + repStep))}
                    className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-700 shadow-xs ring-1 ring-slate-200 active:scale-95"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCompleteSet}
              className={`mt-4 flex h-15 w-full items-center justify-center gap-2 rounded-2xl text-lg font-extrabold text-white shadow-lg transition active:scale-[0.98] ${
                isRecoveryDay
                  ? 'bg-emerald-600 shadow-emerald-600/25 hover:bg-emerald-700'
                  : 'bg-blue-600 shadow-blue-600/25 hover:bg-blue-700'
              }`}
            >
              <Check className="h-6 w-6" strokeWidth={3} />
              {isRecoveryDay
                ? 'Concluir atividade'
                : `Concluir Série ${completedSetCount + 1} de ${totalSetsForExercise}`}
            </button>
          </section>
        ) : (
          /* FEEDBACK DE 1 TOQUE — ALIMENTA A DUPLA PROGRESSÃO INVISÍVEL */
          <section className="mt-3 rounded-3xl bg-white p-5 shadow-md ring-2 ring-blue-500/20">
            <div className="text-center">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
                Exercício concluído!
              </span>
              <h2 className="mt-2 text-lg font-extrabold text-slate-900">
                Como foi o esforço neste exercício?
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                1 toque e nós calculamos automaticamente sua carga do próximo treino.
              </p>
            </div>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => handleSelectFeedback('sobrou')}
                className="flex w-full items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3.5 text-left transition hover:bg-emerald-100/70 active:scale-[0.99]"
              >
                <div>
                  <div className="text-sm font-extrabold text-emerald-900">
                    Sobrou energia
                  </div>
                  <div className="text-xs text-emerald-700">
                    Faria mais 3 ou mais repetições fáceis
                  </div>
                </div>
                <span className="rounded-xl bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white">
                  Subir
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectFeedback('no_limite')}
                className="flex w-full items-center justify-between rounded-2xl border border-blue-200 bg-blue-50/80 px-4 py-3.5 text-left transition hover:bg-blue-100/80 active:scale-[0.99]"
              >
                <div>
                  <div className="text-sm font-extrabold text-blue-950">
                    No limite ideal
                  </div>
                  <div className="text-xs text-blue-700">
                    Últimas repetições bem difíceis, mantendo boa técnica
                  </div>
                </div>
                <span className="rounded-xl bg-blue-600 px-2.5 py-1 text-xs font-bold text-white">
                  Perfeito
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectFeedback('pesado')}
                className="flex w-full items-center justify-between rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3.5 text-left transition hover:bg-amber-100/80 active:scale-[0.99]"
              >
                <div>
                  <div className="text-sm font-extrabold text-amber-950">
                    Pesado demais
                  </div>
                  <div className="text-xs text-amber-800">
                    Não completei bem ou precisei roubar o movimento
                  </div>
                </div>
                <span className="rounded-xl bg-amber-500 px-2.5 py-1 text-xs font-bold text-white">
                  Ajustar
                </span>
              </button>
            </div>
          </section>
        )}
      </main>

      {/* BOTTOM SHEET: Aparelho Ocupado */}
      <SwapExerciseSheet
        open={swapOpen}
        currentExerciseId={exercise.id}
        queueExerciseIds={draft.queue.map((q) => q.exerciseId)}
        canDefer={draft.currentExerciseIndex < draft.queue.length - 1}
        user={user}
        progressMap={{ ...progressMap, ...pendingProgressUpdates }}
        onClose={() => setSwapOpen(false)}
        onDeferToEnd={handleDeferToEnd}
        onSwapTo={handleSwapTo}
      />

      {/* BOTTOM SHEET: Visão Rápida da Fila do Treino de Hoje */}
      {queuePreviewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-xs"
          onClick={() => setQueuePreviewOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl bg-white px-5 pt-4 pb-6 shadow-2xl"
            style={{ paddingBottom: 'calc(1.5rem + var(--safe-bottom))' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200" />
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Treino {draft.templateCode} · {draft.templateTitle}
                </h2>
                <p className="text-xs text-slate-500">
                  {draft.completedExercises.length} de {draft.queue.length} concluídos
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQueuePreviewOpen(false)}
                aria-label="Fechar"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 max-h-72 space-y-2 overflow-y-auto">
              {draft.queue.map((item, idx) => {
                const def = getExerciseById(item.exerciseId);
                const isDone = idx < draft.currentExerciseIndex;
                const isNow = idx === draft.currentExerciseIndex;
                return (
                  <div
                    key={`${item.exerciseId}_${idx}`}
                    className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 ${
                      isNow
                        ? 'bg-blue-50 ring-1 ring-blue-300'
                        : isDone
                          ? 'bg-emerald-50/70'
                          : 'bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {isDone ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                            isNow
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {idx + 1}
                        </span>
                      )}
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {def.shortName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {MUSCLE_LABELS[def.muscle]} · {item.sets} séries
                        </div>
                      </div>
                    </div>
                    {isNow && (
                      <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        Agora
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL PAUSAR / FINALIZAR PARCIAL / DESCARTAR */}
      {confirmExitOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-5 backdrop-blur-xs"
          onClick={() => setConfirmExitOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                Pausar ou finalizar?
              </h3>
              <button
                type="button"
                onClick={() => setConfirmExitOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 text-sm text-slate-500">
              Seu progresso fica salvo automaticamente para continuar de onde parou.
            </p>
            <div className="mt-5 space-y-2">
              <button
                type="button"
                onClick={onPauseExit}
                className="h-12 w-full rounded-2xl bg-blue-600 text-sm font-bold text-white"
              >
                Pausar e voltar para o início
              </button>
              {draft.completedExercises.length > 0 && (
                <button
                  type="button"
                  onClick={handleFinishEarly}
                  className="h-12 w-full rounded-2xl bg-emerald-50 text-sm font-bold text-emerald-700 ring-1 ring-emerald-200"
                >
                  Finalizar agora (salvar {draft.completedExercises.length}{' '}
                  {draft.completedExercises.length === 1 ? 'exercício' : 'exercícios'})
                </button>
              )}
              <button
                type="button"
                onClick={onDiscardWorkout}
                className="h-11 w-full rounded-2xl bg-rose-50 text-sm font-bold text-rose-600"
              >
                Descartar treino de hoje
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
