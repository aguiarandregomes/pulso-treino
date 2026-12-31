import { APP_CONFIG } from '../config/app';
import { getExerciseById } from '../data/exercises';
import { getStarterWeight } from './programGenerator';
import type {
  CompletedExerciseLog,
  CompletedSet,
  EffortFeedback,
  ExerciseProgress,
  PlannedExercise,
  TrainingProgram,
  UserProfile,
  WorkoutSession,
} from '../types/workout';

/** Fórmula de Epley para força estimada (usada internamente para medir evolução em %) */
export function estimate1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0) return reps;
  if (reps <= 1) return weightKg;
  return Number((weightKg * (1 + reps / 30)).toFixed(2));
}

function roundToStep(value: number, step: number): number {
  if (step <= 0) return 0;
  return Math.max(step, Number((Math.round(value / step) * step).toFixed(1)));
}

export interface CycleStatus {
  cycleNumber: number;
  currentWeek: number;
  totalWeeks: number;
  isDeloadWeek: boolean;
  progressPercent: number;
  sessionsPerCycle: number;
}

/**
 * Calcula em qual semana do ciclo automático de 8 semanas o usuário está
 * (baseado em treinos realizados — fila inteligente sem punir faltas).
 */
export function getCycleStatus(
  program: TrainingProgram,
  daysPerWeek: number
): CycleStatus {
  const totalWeeks = APP_CONFIG.cycleWeeks;
  const sessionsPerCycle = daysPerWeek * totalWeeks;
  const currentWeek = Math.min(
    totalWeeks,
    Math.floor(program.completedInCycle / Math.max(1, daysPerWeek)) + 1
  );
  const isDeloadWeek =
    program.deloadActive || currentWeek >= APP_CONFIG.deloadWeek;
  const progressPercent = Math.min(
    100,
    Math.round((program.completedInCycle / Math.max(1, sessionsPerCycle)) * 100)
  );

  return {
    cycleNumber: program.cycleNumber,
    currentWeek,
    totalWeeks,
    isDeloadWeek,
    progressPercent,
    sessionsPerCycle,
  };
}

export interface PrescribedTarget {
  weightKg: number;
  targetReps: number;
  sets: number;
  isCalibration: boolean;
  isDeload: boolean;
}

/**
 * Retorna peso, repetições e séries já prontos para a tela do Modo GPS.
 * O usuário não precisa calcular nada.
 */
export function getPrescribedTarget(
  planned: PlannedExercise,
  progress: ExerciseProgress | undefined,
  user: UserProfile,
  isDeload: boolean
): PrescribedTarget {
  const exercise = getExerciseById(planned.exerciseId);
  const trackingUnit =
    exercise.trackingUnit ?? (exercise.weightStep === 0 ? 'seconds' : 'reps');

  if (trackingUnit === 'minutes') {
    return {
      weightKg: 0,
      targetReps: Math.round((planned.minReps + planned.maxReps) / 2),
      sets: planned.sets,
      isCalibration: false,
      isDeload: false,
    };
  }

  const isCalibration = !progress || !progress.calibrated;

  const baseWeight = progress
    ? progress.currentWeightKg
    : getStarterWeight(exercise, user);

  const baseReps = progress
    ? Math.max(planned.minReps, Math.min(planned.maxReps, progress.targetReps))
    : planned.minReps;

  if (isDeload) {
    const deloadWeight =
      exercise.weightStep > 0 && baseWeight > 0
        ? roundToStep(baseWeight * 0.85, exercise.weightStep)
        : 0;
    return {
      weightKg: deloadWeight,
      targetReps: planned.minReps,
      sets: planned.sets <= 1 ? 1 : Math.max(2, planned.sets - 1),
      isCalibration: false,
      isDeload: true,
    };
  }

  return {
    weightKg: baseWeight,
    targetReps: baseReps,
    sets: planned.sets,
    isCalibration,
    isDeload: false,
  };
}

export interface ProgressionOutcome {
  nextWeightKg: number;
  nextTargetReps: number;
  hitPR: boolean;
  newBestWeightKg: number;
  newBest1RM: number;
  progressionLabel: string;
  updatedProgress: ExerciseProgress;
}

/**
 * Motor de Dupla Progressão Invisível:
 * Combina o desempenho real nas séries + o feedback de 1 toque ("Sobrou" / "No limite" / "Pesado demais")
 * para entregar peso e reps exatos no próximo treino.
 */
export function calculateNextProgression(params: {
  exerciseId: string;
  sets: CompletedSet[];
  feedback: EffortFeedback;
  previousProgress?: ExerciseProgress;
  wasDeload: boolean;
  minReps?: number;
  maxReps?: number;
}): ProgressionOutcome {
  const { exerciseId, sets, feedback, previousProgress, wasDeload } = params;
  const exercise = getExerciseById(exerciseId);
  const minReps = params.minReps ?? exercise.minReps;
  const maxReps = params.maxReps ?? exercise.maxReps;
  const trackingUnit =
    exercise.trackingUnit ?? (exercise.weightStep === 0 ? 'seconds' : 'reps');
  const now = new Date().toISOString();

  const workingSets =
    sets.length > 0
      ? sets
      : [{ setNumber: 1, weightKg: 0, reps: minReps, completedAt: now }];

  // Peso predominante (maior peso usado nas séries válidas)
  const topWeight = Math.max(...workingSets.map((s) => s.weightKg));
  const minRepsDone = Math.min(...workingSets.map((s) => s.reps));
  const avgRepsDone =
    workingSets.reduce((acc, s) => acc + s.reps, 0) / workingSets.length;

  // Atividades de recuperação ativa em minutos não disputam PR nem progressão de carga
  if (trackingUnit === 'minutes') {
    const mins = Math.max(1, Math.round(avgRepsDone));
    return {
      nextWeightKg: 0,
      nextTargetReps: mins,
      hitPR: false,
      newBestWeightKg: previousProgress?.bestWeightKg ?? 0,
      newBest1RM: previousProgress?.bestEstimated1RM ?? 0,
      progressionLabel: 'Recuperação ativa concluída',
      updatedProgress: {
        exerciseId,
        currentWeightKg: 0,
        targetReps: mins,
        calibrated: true,
        bestWeightKg: previousProgress?.bestWeightKg ?? 0,
        bestEstimated1RM: previousProgress?.bestEstimated1RM ?? 0,
        lastFeedback: feedback,
        lastTrainedAt: now,
        sessionsCount: (previousProgress?.sessionsCount ?? 0) + 1,
      },
    };
  }

  const bestSet1RM = Math.max(
    ...workingSets.map((s) => estimate1RM(s.weightKg, s.reps))
  );

  const prevBest1RM = previousProgress?.bestEstimated1RM ?? 0;
  const prevBestWeight = previousProgress?.bestWeightKg ?? 0;
  const hitPR =
    Boolean(previousProgress?.calibrated) &&
    !wasDeload &&
    (bestSet1RM > prevBest1RM * 1.01 || topWeight > prevBestWeight);

  const newBest1RM = Math.max(prevBest1RM, bestSet1RM);
  const newBestWeightKg = Math.max(prevBestWeight, topWeight);

  // Em semana de deload, preservamos a referência de carga normal para voltar forte no novo ciclo
  if (wasDeload && previousProgress) {
    const keptWeight = previousProgress.currentWeightKg;
    const keptReps = previousProgress.targetReps;
    return {
      nextWeightKg: keptWeight,
      nextTargetReps: keptReps,
      hitPR: false,
      newBestWeightKg,
      newBest1RM,
      progressionLabel: `Recuperação feita · volta firme com ${keptWeight} kg`,
      updatedProgress: {
        ...previousProgress,
        lastFeedback: feedback,
        lastTrainedAt: now,
        sessionsCount: previousProgress.sessionsCount + 1,
      },
    };
  }

  let nextWeightKg = topWeight;
  let nextTargetReps = Math.max(
    minReps,
    Math.min(maxReps, Math.round(avgRepsDone))
  );
  let progressionLabel = '';

  const isSeconds = trackingUnit === 'seconds' || exercise.weightStep === 0;
  const isBodyweightWithOptionalLoad =
    !isSeconds && topWeight === 0 && exercise.weightStep > 0;
  const hitCeiling = minRepsDone >= maxReps;
  const midPoint = Math.ceil((minReps + maxReps) / 2);

  if (isSeconds) {
    if (feedback === 'sobrou') {
      nextTargetReps = Math.min(maxReps + 15, Math.round(avgRepsDone) + 5);
      progressionLabel = `Ótimo! Próxima meta: ${nextTargetReps}s`;
    } else if (feedback === 'no_limite') {
      nextTargetReps = Math.min(maxReps + 10, Math.round(avgRepsDone) + 3);
      progressionLabel = `No ponto! Próxima meta: ${nextTargetReps}s`;
    } else {
      nextTargetReps = Math.max(minReps, Math.round(avgRepsDone));
      progressionLabel = `Mantém ${nextTargetReps}s para consolidar`;
    }
  } else if (isBodyweightWithOptionalLoad) {
    nextWeightKg = 0;
    if (feedback === 'pesado') {
      nextTargetReps = Math.max(minReps, Math.round(avgRepsDone));
      progressionLabel = `Mantém ${nextTargetReps} reps (use assistência se precisar)`;
    } else if (hitCeiling && feedback === 'sobrou') {
      nextTargetReps = Math.min(maxReps + 2, Math.round(avgRepsDone) + 1);
      progressionLabel = `Ótimo! Próxima meta: +1 rep ou adicionar ${exercise.weightStep} kg`;
    } else if (feedback === 'sobrou') {
      nextTargetReps = Math.min(maxReps, Math.round(avgRepsDone) + 2);
      progressionLabel = `Ótimo! Próxima meta: ${nextTargetReps} reps`;
    } else {
      nextTargetReps = Math.min(maxReps, Math.round(avgRepsDone) + 1);
      progressionLabel = `No ponto! Próxima meta: ${nextTargetReps} reps`;
    }
  } else if (feedback === 'pesado' || avgRepsDone < minReps) {
    // Pesado demais: reduz um degrau se ficou abaixo do piso, ou mantém para consolidar
    if (
      avgRepsDone < minReps - 1 ||
      (feedback === 'pesado' && minRepsDone < minReps)
    ) {
      nextWeightKg = roundToStep(
        Math.max(exercise.weightStep, topWeight - exercise.weightStep),
        exercise.weightStep
      );
      nextTargetReps = minReps;
      progressionLabel = `Ajustado para ${nextWeightKg} kg (foco na execução perfeita)`;
    } else {
      nextWeightKg = topWeight;
      nextTargetReps = minReps;
      progressionLabel = `Mantém ${nextWeightKg} kg até dominar ${minReps} reps`;
    }
  } else if (hitCeiling) {
    // Bateu o teto da faixa com boa técnica -> SOBE CARGA!
    const bump = feedback === 'sobrou' ? exercise.weightStep * 1 : exercise.weightStep;
    nextWeightKg = roundToStep(topWeight + bump, exercise.weightStep);
    nextTargetReps = minReps;
    progressionLabel = `Sobe para ${nextWeightKg} kg × ${nextTargetReps} na próxima`;
  } else if (feedback === 'sobrou') {
    if (avgRepsDone >= midPoint) {
      nextWeightKg = roundToStep(topWeight + exercise.weightStep, exercise.weightStep);
      nextTargetReps = minReps;
      progressionLabel = `Fácil demais! Sobe para ${nextWeightKg} kg na próxima`;
    } else {
      nextWeightKg = topWeight;
      nextTargetReps = Math.min(maxReps, Math.round(avgRepsDone) + 2);
      progressionLabel = `Meta sobe para ${nextWeightKg} kg × ${nextTargetReps} reps`;
    }
  } else {
    // feedback === 'no_limite' dentro da faixa -> +1 rep na próxima sessão
    nextWeightKg = topWeight;
    nextTargetReps = Math.min(maxReps, Math.round(avgRepsDone) + 1);
    progressionLabel = `No limite ideal! Próxima meta: ${nextWeightKg} kg × ${nextTargetReps} reps`;
  }

  const updatedProgress: ExerciseProgress = {
    exerciseId,
    currentWeightKg: nextWeightKg,
    targetReps: nextTargetReps,
    calibrated: true,
    bestWeightKg: newBestWeightKg,
    bestEstimated1RM: newBest1RM,
    lastFeedback: feedback,
    lastTrainedAt: now,
    sessionsCount: (previousProgress?.sessionsCount ?? 0) + 1,
  };

  return {
    nextWeightKg,
    nextTargetReps,
    hitPR,
    newBestWeightKg,
    newBest1RM,
    progressionLabel,
    updatedProgress,
  };
}

/**
 * Avança a fila inteligente do programa ao finalizar uma sessão,
 * gerenciando ciclos de 8 semanas e deload automático por fadiga.
 * Avança sempre a partir do treino efetivamente realizado (mesmo se o usuário
 * escolheu outro treino manualmente na aba Plano).
 */
export function advanceProgramAfterSession(
  program: TrainingProgram,
  daysPerWeek: number,
  completedExercises: CompletedExerciseLog[],
  wasDeload: boolean,
  completedTemplateId?: string,
  wasRecovery = false
): TrainingProgram {
  const now = new Date().toISOString();
  const completedIdx = completedTemplateId
    ? program.templates.findIndex((t) => t.id === completedTemplateId)
    : -1;
  const baseIndex = completedIdx >= 0 ? completedIdx : program.nextTemplateIndex;
  const nextTemplateIndex =
    (baseIndex + 1) % Math.max(1, program.templates.length);

  const sessionsPerCycle = daysPerWeek * APP_CONFIG.cycleWeeks;
  let completedInCycle = program.completedInCycle + 1;
  let cycleNumber = program.cycleNumber;
  let deloadActive = program.deloadActive;
  let consecutiveFatigueSessions = program.consecutiveFatigueSessions;

  const heavyCount = completedExercises.filter((e) => e.feedback === 'pesado').length;
  const heavyRatio =
    completedExercises.length > 0 ? heavyCount / completedExercises.length : 0;

  if (wasRecovery) {
    // Dia de recuperação ativa avança a fila normalmente sem acumular fadiga nem alterar deload
  } else if (wasDeload) {
    // Se fechou uma semana inteira de deload (ou final do ciclo), inicia próximo ciclo renovado
    const finishedDeloadWeek =
      completedInCycle >= sessionsPerCycle ||
      (program.deloadActive && completedInCycle % daysPerWeek === 0);

    if (finishedDeloadWeek) {
      cycleNumber += 1;
      completedInCycle = 0;
      deloadActive = false;
      consecutiveFatigueSessions = 0;
    }
  } else {
    if (heavyRatio >= 0.4) {
      consecutiveFatigueSessions += 1;
    } else {
      consecutiveFatigueSessions = 0;
    }

    const currentWeek = Math.floor(completedInCycle / Math.max(1, daysPerWeek)) + 1;
    // Detecta fadiga acumulada a partir da semana 4 e ativa deload inteligente
    if (currentWeek >= 4 && consecutiveFatigueSessions >= 2) {
      deloadActive = true;
    }
  }

  return {
    ...program,
    nextTemplateIndex,
    completedInCycle,
    cycleNumber,
    deloadActive,
    consecutiveFatigueSessions,
    updatedAt: now,
  };
}

/**
 * Conta quantos treinos o usuário concluiu na semana atual (segunda a domingo).
 */
export function getWorkoutsThisWeek(sessions: WorkoutSession[], now = new Date()): number {
  const day = now.getDay(); // 0=Dom, 1=Seg...
  const diffToMonday = day === 0 ? 6 : day - 1;
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - diffToMonday);

  return sessions.filter((s) => new Date(s.finishedAt) >= monday).length;
}

/**
 * Calcula um indicador simples de evolução de força ("% mais forte") comparando
 * o primeiro registro com o melhor registro recente nos exercícios já treinados 2+ vezes.
 */
export function computeStrengthGainPercent(sessions: WorkoutSession[]): number {
  if (sessions.length < 2) return 0;

  const ordered = [...sessions].sort(
    (a, b) => new Date(a.finishedAt).getTime() - new Date(b.finishedAt).getTime()
  );

  const firstByExercise = new Map<string, number>();
  const latestByExercise = new Map<string, number>();

  for (const session of ordered) {
    if (session.wasDeload || session.wasRecovery) continue;
    for (const ex of session.exercises) {
      if (ex.sets.length === 0) continue;
      const best = Math.max(...ex.sets.map((s) => estimate1RM(s.weightKg, s.reps)));
      if (best <= 0) continue;
      if (!firstByExercise.has(ex.exerciseId)) {
        firstByExercise.set(ex.exerciseId, best);
      }
      latestByExercise.set(ex.exerciseId, best);
    }
  }

  let totalGainPct = 0;
  let count = 0;
  for (const [exerciseId, firstVal] of firstByExercise.entries()) {
    const latestVal = latestByExercise.get(exerciseId);
    if (latestVal && latestVal !== firstVal && firstVal > 0) {
      totalGainPct += ((latestVal - firstVal) / firstVal) * 100;
      count += 1;
    }
  }

  if (count === 0) return 0;
  return Math.max(0, Math.round(totalGainPct / count));
}
